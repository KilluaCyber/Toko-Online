import express, { type Request, type Response } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { ENV } from '../config/env.ts';
import {
  addProductImage,
  addProductReview,
  adjustInventory,
  claimAdminAccount,
  clearCart,
  createAddress,
  createCategory,
  createCustomer,
  createOrder,
  createProduct,
  deleteAddress,
  deleteCategory,
  deleteCoupon,
  deleteOrArchiveProduct,
  findOrderByIdOrNumber,
  findProductByIdOrSlug,
  findUserByEmail,
  findUserById,
  getCart,
  getDashboardAnalytics,
  getDbMode,
  getStoreSettings,
  getWishlist,
  isAdminClaimed,
  listAddresses,
  listBanners,
  listCategories,
  listCoupons,
  listCustomersWithStats,
  listInventoryLogs,
  listOrders,
  listPromotions,
  listReviewsByProduct,
  queryProducts,
  removeCartItemById,
  removeProductImage,
  sanitizeUser,
  toggleWishlist,
  updateCartItemById,
  updateCategory,
  updateOrderStatus,
  updateProduct,
  updateStoreSettings,
  updateUserProfile,
  upsertBanner,
  upsertCartItem,
  upsertCoupon,
  validateCoupon,
} from '../data/store.ts';
import {
  authenticateToken,
  optionalAuth,
  requireAdmin,
  signAuthToken,
  type AuthenticatedRequest,
} from '../middleware/auth.ts';
import { uploadImage } from '../middleware/upload.ts';

const router = express.Router();

// ============================================================================
// VALIDATION SCHEMAS
// ============================================================================

const registerSchema = z.object({
  full_name: z.string().min(2).max(120),
  email: z.string().email().max(160),
  phone: z.string().min(6).max(30).optional().or(z.literal('')),
  password: z.string().min(8).max(100),
});

const loginSchema = z.object({
  email: z.string().email().max(160),
  password: z.string().min(1).max(100),
});

const adminSetupSchema = z.object({
  full_name: z.string().min(2).max(120).default('UrbanMart Administrator'),
  email: z.string().email().max(160),
  password: z.string().min(8).max(100),
});

const createOrderSchema = z.object({
  customer_name: z.string().min(2).max(120),
  customer_email: z.string().email().max(160),
  customer_phone: z.string().min(7).max(30),
  shipping_address: z.string().min(5).max(500),
  shipping_province: z.string().min(2).max(100),
  shipping_city: z.string().min(2).max(100),
  shipping_district: z.string().min(2).max(100),
  shipping_postal_code: z.string().min(3).max(20),
  notes: z.string().max(500).optional().nullable(),
  payment_method: z.enum(['cod', 'bank_transfer', 'ewallet']),
  coupon_code: z.string().max(50).optional().nullable(),
  items: z.array(z.object({
    product_id: z.number().int().positive(),
    quantity: z.number().int().min(1).max(999),
  })).min(1),
});

// ============================================================================
// HEALTH & PUBLIC STORE CONFIG
// ============================================================================

router.get('/health', (_req, res) => {
  res.json({ status: 'ok', database_mode: getDbMode(), timestamp: new Date().toISOString() });
});

router.get('/store/config', async (_req, res) => {
  try {
    const [settings, banners, categories] = await Promise.all([
      getStoreSettings(),
      listBanners(undefined, true),
      listCategories(false),
    ]);
    res.json({ settings, banners, categories, db_mode: getDbMode() });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

// ============================================================================
// AUTHENTICATION ROUTES
// ============================================================================

router.get('/auth/admin-setup-status', async (_req, res) => {
  try {
    const claimed = await isAdminClaimed();
    const envConfigured = Boolean(ENV.ADMIN_INITIAL_PASSWORD && ENV.ADMIN_INITIAL_PASSWORD.length >= 6);
    res.json({
      setup_required: !claimed && !envConfigured,
      env_configured: envConfigured,
      suggested_email: ENV.ADMIN_INITIAL_EMAIL,
    });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.post('/auth/admin-setup', async (req, res) => {
  try {
    const alreadyClaimed = await isAdminClaimed();
    if (alreadyClaimed || ENV.ADMIN_INITIAL_PASSWORD) {
      res.status(403).json({ error: 'Administrator account is already configured. Please sign in.' });
      return;
    }
    const parsed = adminSetupSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please provide a valid email and password (at least 8 characters).' });
      return;
    }
    const hash = await bcrypt.hash(parsed.data.password, 12);
    const admin = await claimAdminAccount(parsed.data.email, parsed.data.full_name, hash);
    const token = signAuthToken({ userId: admin.id, email: admin.email, role: 'admin' });
    res.status(201).json({ token, user: sanitizeUser(admin) });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.post('/auth/register', async (req, res) => {
  try {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid registration data.' });
      return;
    }
    const existing = await findUserByEmail(parsed.data.email);
    if (existing) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }
    const hash = await bcrypt.hash(parsed.data.password, 12);
    const user = await createCustomer({
      full_name: parsed.data.full_name,
      email: parsed.data.email,
      phone: parsed.data.phone || null,
      password_hash: hash,
    });
    const token = signAuthToken({ userId: user.id, email: user.email, role: user.role });
    res.status(201).json({ token, user: sanitizeUser(user) });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.post('/auth/login', async (req, res) => {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please enter a valid email and password.' });
      return;
    }
    const email = parsed.data.email.toLowerCase().trim();
    const password = parsed.data.password;

    // Optional env-based admin passcode override if configured
    if (ENV.ADMIN_INITIAL_PASSWORD && email === ENV.ADMIN_INITIAL_EMAIL && password === ENV.ADMIN_INITIAL_PASSWORD) {
      const existingAdmin = await findUserByEmail(email);
      const hash = await bcrypt.hash(password, 12);
      const admin = existingAdmin
        ? await updateUserProfile(existingAdmin.id, { password_hash: hash, last_login_at: new Date().toISOString() })
        : await claimAdminAccount(email, 'UrbanMart Administrator', hash);
      if (admin) {
        const token = signAuthToken({ userId: admin.id, email: admin.email, role: 'admin' });
        res.json({ token, user: sanitizeUser(admin) });
        return;
      }
    }

    const user = await findUserByEmail(email);
    if (!user || !user.password_hash || user.password_hash.includes('PLACEHOLDER')) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }
    if (!user.is_active) {
      res.status(403).json({ error: 'This account has been deactivated. Contact customer support.' });
      return;
    }
    const match = await bcrypt.compare(password, user.password_hash);
    if (!match) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }
    await updateUserProfile(user.id, { last_login_at: new Date().toISOString() });
    const token = signAuthToken({ userId: user.id, email: user.email, role: user.role });
    res.json({ token, user: sanitizeUser(user) });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.post('/auth/logout', (_req, res) => {
  res.json({ message: 'Signed out successfully.' });
});

router.get('/auth/me', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const user = await findUserById(req.user!.userId);
    if (!user) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }
    res.json({ user: sanitizeUser(user) });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.put('/auth/profile', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const fullName = String(req.body.full_name || '').trim();
    const phone = String(req.body.phone || '').trim();
    if (fullName.length < 2) {
      res.status(400).json({ error: 'Full name must be at least 2 characters.' });
      return;
    }
    const updated = await updateUserProfile(req.user!.userId, { full_name: fullName, phone: phone || null });
    if (!updated) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }
    res.json({ user: sanitizeUser(updated) });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.put('/auth/password', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const currentPassword = String(req.body.current_password || '');
    const newPassword = String(req.body.new_password || '');
    if (newPassword.length < 8) {
      res.status(400).json({ error: 'New password must be at least 8 characters.' });
      return;
    }
    const user = await findUserById(req.user!.userId);
    if (!user) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }
    const ok = await bcrypt.compare(currentPassword, user.password_hash);
    if (!ok) {
      res.status(400).json({ error: 'Current password is incorrect.' });
      return;
    }
    const hash = await bcrypt.hash(newPassword, 12);
    await updateUserProfile(user.id, { password_hash: hash });
    res.json({ message: 'Password updated successfully.' });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

// Addresses
router.get('/addresses', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  res.json({ items: await listAddresses(req.user!.userId) });
});

router.post('/addresses', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const b = req.body;
    if (!b.recipient_name || !b.phone || !b.full_address || !b.province || !b.city || !b.district || !b.postal_code) {
      res.status(400).json({ error: 'Please complete all required address fields.' });
      return;
    }
    const created = await createAddress(req.user!.userId, {
      label: String(b.label || 'Home').slice(0, 60),
      recipient_name: String(b.recipient_name).slice(0, 120),
      phone: String(b.phone).slice(0, 30),
      full_address: String(b.full_address).slice(0, 500),
      province: String(b.province).slice(0, 100),
      city: String(b.city).slice(0, 100),
      district: String(b.district).slice(0, 100),
      postal_code: String(b.postal_code).slice(0, 20),
      is_default: Boolean(b.is_default),
    });
    res.status(201).json({ item: created });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.delete('/addresses/:id', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  const ok = await deleteAddress(req.user!.userId, Number(req.params.id));
  if (!ok) {
    res.status(404).json({ error: 'Address not found.' });
    return;
  }
  res.json({ deleted: true });
});

// ============================================================================
// PUBLIC PRODUCTS & CATEGORIES
// ============================================================================

router.get('/categories', async (req, res) => {
  try {
    const includeInactive = req.query.all === 'true';
    const items = await listCategories(includeInactive);
    res.json({ items });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.get('/products', async (req, res) => {
  try {
    const result = await queryProducts({
      search: req.query.search ? String(req.query.search) : undefined,
      category: req.query.category ? String(req.query.category) : undefined,
      minPrice: req.query.minPrice !== undefined && req.query.minPrice !== '' ? Number(req.query.minPrice) : undefined,
      maxPrice: req.query.maxPrice !== undefined && req.query.maxPrice !== '' ? Number(req.query.maxPrice) : undefined,
      inStock: req.query.inStock === 'true',
      featured: req.query.featured === 'true',
      flashSale: req.query.flashSale === 'true',
      status: req.query.status ? (String(req.query.status) as 'active' | 'draft' | 'archived' | 'all') : 'active',
      sort: req.query.sort ? (String(req.query.sort) as 'newest' | 'price_asc' | 'price_desc' | 'best_selling' | 'name_asc') : 'newest',
      page: req.query.page ? Number(req.query.page) : 1,
      limit: req.query.limit ? Number(req.query.limit) : 12,
    });
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.get('/products/:idOrSlug', async (req, res) => {
  try {
    const product = await findProductByIdOrSlug(req.params.idOrSlug);
    if (!product) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    const [reviews, relatedRes] = await Promise.all([
      listReviewsByProduct(product.id),
      queryProducts({ category: product.category_slug, limit: 8, status: 'active' }),
    ]);
    const related = relatedRes.items.filter((p) => p.id !== product.id).slice(0, 4);
    res.json({ product, reviews, related });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.post('/products/:id/reviews', optionalAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const productId = Number(req.params.id);
    const product = await findProductByIdOrSlug(productId);
    if (!product) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    const rating = Number(req.body.rating);
    const comment = String(req.body.comment || '').trim();
    const authorName = String(req.body.author_name || '').trim() || (req.user ? (await findUserById(req.user.userId))?.full_name || 'Customer' : '');
    if (!authorName || comment.length < 4 || !Number.isFinite(rating) || rating < 1 || rating > 5) {
      res.status(400).json({ error: 'Please provide your name, a 1-5 rating, and a review comment.' });
      return;
    }
    const review = await addProductReview({
      product_id: productId,
      user_id: req.user?.userId || null,
      author_name: authorName,
      rating,
      comment,
    });
    res.status(201).json({ review });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

// ============================================================================
// CART & WISHLIST (Authenticated DB Persistence)
// ============================================================================

router.get('/cart', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  res.json({ items: await getCart(req.user!.userId) });
});

router.post('/cart', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const productId = Number(req.body.product_id);
    const quantity = Math.max(1, Math.floor(Number(req.body.quantity || 1)));
    const items = await upsertCartItem(req.user!.userId, productId, quantity, req.body.mode === 'set' ? 'set' : 'add');
    res.json({ items });
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.post('/cart/merge', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const incoming = Array.isArray(req.body.items) ? req.body.items : [];
    for (const it of incoming) {
      const pid = Number(it.product_id);
      const qty = Math.max(1, Math.floor(Number(it.quantity || 1)));
      if (pid > 0) {
        await upsertCartItem(req.user!.userId, pid, qty, 'add').catch(() => null);
      }
    }
    res.json({ items: await getCart(req.user!.userId) });
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.put('/cart/:id', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const items = await updateCartItemById(req.user!.userId, Number(req.params.id), Number(req.body.quantity));
    if (!items) {
      res.status(404).json({ error: 'Cart item not found.' });
      return;
    }
    res.json({ items });
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.delete('/cart/:id', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  const ok = await removeCartItemById(req.user!.userId, Number(req.params.id));
  if (!ok) {
    res.status(404).json({ error: 'Cart item not found.' });
    return;
  }
  res.json({ items: await getCart(req.user!.userId) });
});

router.delete('/cart', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  await clearCart(req.user!.userId);
  res.json({ items: [] });
});

router.get('/wishlist', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  res.json({ items: await getWishlist(req.user!.userId) });
});

router.post('/wishlist/toggle', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const result = await toggleWishlist(req.user!.userId, Number(req.body.product_id));
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

// ============================================================================
// COUPONS & ORDERS
// ============================================================================

router.post('/coupons/validate', async (req, res) => {
  try {
    const code = String(req.body.code || '');
    const subtotal = Number(req.body.subtotal || 0);
    const result = await validateCoupon(code, subtotal);
    if (!result.valid) {
      res.status(400).json(result);
      return;
    }
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.post('/orders', optionalAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const parsed = createOrderSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Please complete all required checkout fields.' });
      return;
    }
    const order = await createOrder({
      ...parsed.data,
      user_id: req.user?.userId || null,
    });
    res.status(201).json({ order });
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.get('/orders', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (req.user!.role === 'admin') {
      const orders = await listOrders({
        status: req.query.status ? String(req.query.status) : undefined,
        search: req.query.search ? String(req.query.search) : undefined,
        dateFrom: req.query.dateFrom ? String(req.query.dateFrom) : undefined,
        dateTo: req.query.dateTo ? String(req.query.dateTo) : undefined,
      });
      res.json({ items: orders });
      return;
    }
    const orders = await listOrders({ userId: req.user!.userId });
    res.json({ items: orders });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.get('/orders/:idOrNumber', optionalAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const order = await findOrderByIdOrNumber(req.params.idOrNumber);
    if (!order) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }
    // Guests may view an order receipt only immediately by exact order_number; numeric ID requires owner or admin
    const isOrderNumber = /^UM-\d{8}-\d{4}$/.test(req.params.idOrNumber);
    if (!isOrderNumber) {
      if (!req.user) {
        res.status(401).json({ error: 'Authentication required.' });
        return;
      }
      if (req.user.role !== 'admin' && order.user_id !== req.user.userId) {
        res.status(403).json({ error: 'You do not have permission to view this order.' });
        return;
      }
    } else if (req.user && req.user.role !== 'admin' && order.user_id && order.user_id !== req.user.userId) {
      res.status(403).json({ error: 'You do not have permission to view this order.' });
      return;
    }
    res.json({ order });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.put('/orders/:id/status', authenticateToken, requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const updated = await updateOrderStatus(
      Number(req.params.id),
      {
        order_status: req.body.order_status,
        payment_status: req.body.payment_status,
        shipping_courier: req.body.shipping_courier,
        tracking_number: req.body.tracking_number,
      },
      req.user!.userId
    );
    if (!updated) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }
    res.json({ order: updated });
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

// ============================================================================
// ADMIN CRUD & ANALYTICS (Protected by authenticateToken + requireAdmin)
// ============================================================================

const adminRouter = express.Router();
adminRouter.use(authenticateToken, requireAdmin);

// File upload
adminRouter.post('/upload', (req: Request, res: Response) => {
  uploadImage.single('image')(req, res, (err: unknown) => {
    if (err) {
      res.status(400).json({ error: (err as Error).message || 'Image upload failed.' });
      return;
    }
    if (!req.file) {
      res.status(400).json({ error: 'No image file provided.' });
      return;
    }
    res.status(201).json({ url: `/uploads/${req.file.filename}`, filename: req.file.filename });
  });
});

// Dashboard & Statistics
adminRouter.get('/dashboard', async (req, res) => {
  try {
    const rangeParam = String(req.query.range || '30d');
    const range = (['today', '7d', '30d', 'year'].includes(rangeParam) ? rangeParam : '30d') as 'today' | '7d' | '30d' | 'year';
    res.json(await getDashboardAnalytics(range));
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

adminRouter.get('/statistics', async (req, res) => {
  try {
    const rangeParam = String(req.query.range || '30d');
    const range = (['today', '7d', '30d', 'year'].includes(rangeParam) ? rangeParam : '30d') as 'today' | '7d' | '30d' | 'year';
    res.json(await getDashboardAnalytics(range));
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

// Products CRUD (also exposed at /api/products POST/PUT/DELETE for API spec compatibility)
router.post('/products', authenticateToken, requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const b = req.body;
    if (!b.name || !b.sku || !b.category_id || Number(b.regular_price) <= 0) {
      res.status(400).json({ error: 'Product name, SKU, category, and positive regular price are required.' });
      return;
    }
    const created = await createProduct({
      category_id: Number(b.category_id),
      name: String(b.name),
      slug: b.slug ? String(b.slug) : undefined,
      sku: String(b.sku),
      short_description: b.short_description ? String(b.short_description) : null,
      description: b.description ? String(b.description) : null,
      regular_price: Number(b.regular_price),
      discount_price: b.discount_price !== '' && b.discount_price !== null && b.discount_price !== undefined ? Number(b.discount_price) : null,
      stock: Number(b.stock || 0),
      low_stock_threshold: b.low_stock_threshold ? Number(b.low_stock_threshold) : 8,
      primary_image: b.primary_image ? String(b.primary_image) : null,
      additional_images: Array.isArray(b.additional_images) ? b.additional_images : [],
      status: b.status || 'active',
      is_featured: Boolean(b.is_featured),
      is_flash_sale: Boolean(b.is_flash_sale),
      flash_sale_limit: b.flash_sale_limit ? Number(b.flash_sale_limit) : null,
    }, req.user!.userId);
    res.status(201).json({ product: created });
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.put('/products/:id', authenticateToken, requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const updated = await updateProduct(Number(req.params.id), req.body, req.user!.userId);
    if (!updated) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    res.json({ product: updated });
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.delete('/products/:id', authenticateToken, requireAdmin, async (_req: AuthenticatedRequest, res: Response) => {
  try {
    const result = await deleteOrArchiveProduct(Number(_req.params.id));
    if (result.mode === 'missing') {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

adminRouter.post('/products/:id/images', async (req, res) => {
  try {
    const img = await addProductImage(Number(req.params.id), String(req.body.image_url || ''), req.body.alt_text);
    res.status(201).json({ image: img });
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

adminRouter.delete('/products/:id/images/:imageId', async (req, res) => {
  const ok = await removeProductImage(Number(req.params.id), Number(req.params.imageId));
  res.json({ deleted: ok });
});

adminRouter.post('/products/bulk-status', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const ids: number[] = Array.isArray(req.body.ids) ? req.body.ids.map(Number) : [];
    const status = req.body.status as 'active' | 'draft' | 'archived';
    for (const id of ids) {
      await updateProduct(id, { status }, req.user!.userId);
    }
    res.json({ updated: ids.length });
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

// Categories CRUD (also mounted at /api/categories POST/PUT/DELETE)
router.post('/categories', authenticateToken, requireAdmin, async (req, res) => {
  try {
    if (!req.body.name) {
      res.status(400).json({ error: 'Category name is required.' });
      return;
    }
    const created = await createCategory(req.body);
    res.status(201).json({ category: created });
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.put('/categories/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const updated = await updateCategory(Number(req.params.id), req.body);
    if (!updated) {
      res.status(404).json({ error: 'Category not found.' });
      return;
    }
    res.json({ category: updated });
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.delete('/categories/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const result = await deleteCategory(Number(req.params.id));
    if (!result.deleted) {
      res.status(400).json({ error: result.reason || 'Unable to delete category.' });
      return;
    }
    res.json({ deleted: true });
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

// Customers
adminRouter.get('/customers', async (req, res) => {
  try {
    const items = await listCustomersWithStats(req.query.search ? String(req.query.search) : undefined);
    res.json({ items });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

adminRouter.get('/customers/:id', async (req, res) => {
  try {
    const user = await findUserById(Number(req.params.id));
    if (!user) {
      res.status(404).json({ error: 'Customer not found.' });
      return;
    }
    const orders = await listOrders({ userId: user.id });
    res.json({ customer: sanitizeUser(user), orders });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

adminRouter.put('/customers/:id/status', async (req, res) => {
  try {
    const updated = await updateUserProfile(Number(req.params.id), { is_active: Boolean(req.body.is_active) });
    if (!updated) {
      res.status(404).json({ error: 'Customer not found.' });
      return;
    }
    res.json({ customer: sanitizeUser(updated) });
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

// Inventory
adminRouter.get('/inventory', async (_req, res) => {
  try {
    const [productsRes, logs] = await Promise.all([
      queryProducts({ status: 'all', limit: 200, sort: 'name_asc' }),
      listInventoryLogs(120),
    ]);
    res.json({ products: productsRes.items, logs });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

adminRouter.post('/inventory/adjust', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const result = await adjustInventory({
      product_id: Number(req.body.product_id),
      movement_type: req.body.movement_type || 'adjustment',
      quantity: Number(req.body.quantity),
      reference: req.body.reference ? String(req.body.reference) : undefined,
      notes: req.body.notes ? String(req.body.notes) : undefined,
      actor_id: req.user!.userId,
    });
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

// Promotions & Coupons
adminRouter.get('/promotions', async (_req, res) => {
  const [promotions, coupons] = await Promise.all([listPromotions(), listCoupons()]);
  res.json({ promotions, coupons });
});

adminRouter.post('/coupons', async (req, res) => {
  try {
    if (!req.body.code || !req.body.name) {
      res.status(400).json({ error: 'Coupon name and code are required.' });
      return;
    }
    const created = await upsertCoupon(req.body);
    res.status(201).json({ coupon: created });
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

adminRouter.put('/coupons/:id', async (req, res) => {
  try {
    const updated = await upsertCoupon(req.body, Number(req.params.id));
    res.json({ coupon: updated });
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

adminRouter.delete('/coupons/:id', async (req, res) => {
  const ok = await deleteCoupon(Number(req.params.id));
  res.json({ deleted: ok });
});

// Reports
adminRouter.get('/reports', async (req, res) => {
  try {
    const dateFrom = req.query.dateFrom ? String(req.query.dateFrom) : undefined;
    const dateTo = req.query.dateTo ? String(req.query.dateTo) : undefined;
    const [orders, productsRes] = await Promise.all([
      listOrders({ dateFrom, dateTo }),
      queryProducts({ status: 'all', limit: 200 }),
    ]);
    const validOrders = orders.filter((o) => o.order_status !== 'cancelled');
    const revenue = validOrders.reduce((acc, o) => acc + Number(o.grand_total), 0);
    const totalUnits = validOrders.reduce((acc, o) => acc + o.items.reduce((s, it) => s + it.quantity, 0), 0);
    const avgOrderValue = validOrders.length > 0 ? Math.round(revenue / validOrders.length) : 0;

    // Group daily & monthly
    const dailyMap = new Map<string, { period: string; orders: number; revenue: number }>();
    const monthlyMap = new Map<string, { period: string; orders: number; revenue: number }>();
    const prodSalesMap = new Map<number, { product_id: number; name: string; sku: string; units: number; revenue: number }>();

    for (const o of validOrders) {
      const day = o.created_at.slice(0, 10);
      const month = o.created_at.slice(0, 7);
      const d = dailyMap.get(day) || { period: day, orders: 0, revenue: 0 };
      d.orders += 1; d.revenue += o.grand_total;
      dailyMap.set(day, d);

      const m = monthlyMap.get(month) || { period: month, orders: 0, revenue: 0 };
      m.orders += 1; m.revenue += o.grand_total;
      monthlyMap.set(month, m);

      for (const it of o.items) {
        const pid = it.product_id || 0;
        const ps = prodSalesMap.get(pid) || { product_id: pid, name: it.product_name, sku: it.product_sku, units: 0, revenue: 0 };
        ps.units += it.quantity; ps.revenue += it.line_total;
        prodSalesMap.set(pid, ps);
      }
    }

    res.json({
      summary: { total_orders: validOrders.length, total_revenue: revenue, total_units: totalUnits, average_order_value: avgOrderValue },
      daily: Array.from(dailyMap.values()).sort((a, b) => a.period.localeCompare(b.period)),
      monthly: Array.from(monthlyMap.values()).sort((a, b) => a.period.localeCompare(b.period)),
      productSales: Array.from(prodSalesMap.values()).sort((a, b) => b.revenue - a.revenue),
      inventory: productsRes.items.map((p) => ({
        id: p.id, name: p.name, sku: p.sku, category: p.category_name, stock: p.stock, sold_count: p.sold_count, unit_value: p.discount_price || p.regular_price,
      })),
      orders: validOrders,
    });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

// Store Settings & Banners
adminRouter.get('/settings', async (_req, res) => {
  const [settings, banners] = await Promise.all([getStoreSettings(), listBanners(undefined, false)]);
  res.json({ settings, banners, db_mode: getDbMode() });
});

adminRouter.put('/settings', async (req, res) => {
  try {
    const allowedKeys = [
      'store_name', 'store_slogan', 'store_description', 'store_address', 'store_email',
      'store_whatsapp', 'shipping_cost', 'free_shipping_min', 'bank_account_info',
      'ewallet_info', 'instagram_url', 'twitter_url', 'facebook_url', 'footer_note',
    ];
    const clean: Record<string, string> = {};
    for (const k of allowedKeys) {
      if (req.body[k] !== undefined) clean[k] = String(req.body[k]).slice(0, 1000);
    }
    res.json({ settings: await updateStoreSettings(clean) });
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

adminRouter.post('/banners', async (req, res) => {
  try {
    const created = await upsertBanner(req.body);
    res.status(201).json({ banner: created });
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

adminRouter.put('/banners/:id', async (req, res) => {
  try {
    const updated = await upsertBanner(req.body, Number(req.params.id));
    res.json({ banner: updated });
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.use('/admin', adminRouter);

export default router;
