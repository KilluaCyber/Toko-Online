import fs from 'fs';
import path from 'path';
import type { RowDataPacket, ResultSetHeader } from 'mysql2/promise';
import { getMySqlPool, testMySqlConnection } from '../config/mysql.ts';
import { createInitialSeedState, type DatabaseState } from './seedData.ts';
import type {
  AddressRecord,
  BannerRecord,
  CategoryRecord,
  CouponRecord,
  InventoryLogRecord,
  InventoryMovementType,
  OrderItemRecord,
  OrderRecord,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  ProductImageRecord,
  ProductRecord,
  ProductStatus,
  PromotionRecord,
  ReviewRecord,
  SafeUser,
  StoreSettingsMap,
  UserRecord,
} from '../types.ts';

const STORE_FILE = path.resolve(process.cwd(), 'server', 'data', 'urbanmart_store.json');

let dbMode: 'mysql' | 'embedded' = 'embedded';
let memoryState: DatabaseState | null = null;
let initialized = false;

export function getDbMode(): 'mysql' | 'embedded' {
  return dbMode;
}

export async function initDatabase(): Promise<'mysql' | 'embedded'> {
  if (initialized) return dbMode;
  const mysqlOk = await testMySqlConnection();
  if (mysqlOk) {
    dbMode = 'mysql';
    initialized = true;
    console.log('[UrbanMart DB] Connected to MySQL database via mysql2/promise.');
    return dbMode;
  }

  // Fallback to persistent server-side store so preview works seamlessly without a running MySQL daemon.
  dbMode = 'embedded';
  const dir = path.dirname(STORE_FILE);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  if (fs.existsSync(STORE_FILE)) {
    try {
      const raw = fs.readFileSync(STORE_FILE, 'utf8');
      memoryState = JSON.parse(raw) as DatabaseState;
    } catch {
      memoryState = createInitialSeedState();
      persistEmbedded();
    }
  } else {
    memoryState = createInitialSeedState();
    persistEmbedded();
  }
  initialized = true;
  console.log('[UrbanMart DB] MySQL not reachable in this environment; active persistent server store engaged (schema.sql & seed.sql ready for MySQL deployment).');
  return dbMode;
}

function state(): DatabaseState {
  if (!memoryState) {
    memoryState = createInitialSeedState();
    persistEmbedded();
  }
  return memoryState;
}

function persistEmbedded(): void {
  if (!memoryState) return;
  const dir = path.dirname(STORE_FILE);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  const tmp = `${STORE_FILE}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(memoryState, null, 2), 'utf8');
  fs.renameSync(tmp, STORE_FILE);
}

function nextId(table: string): number {
  const s = state();
  const id = s.meta.nextIds[table] || 1;
  s.meta.nextIds[table] = id + 1;
  return id;
}

export function sanitizeUser(user: UserRecord): SafeUser {
  return {
    id: user.id,
    role: user.role,
    full_name: user.full_name,
    email: user.email,
    phone: user.phone,
    avatar_url: user.avatar_url,
    is_active: Boolean(user.is_active),
    created_at: user.created_at,
  };
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '') || `item-${Date.now()}`;
}

export function safeUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('/')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') return trimmed;
  } catch {
    return null;
  }
  return null;
}

function hydrateProduct(p: ProductRecord, s: DatabaseState): ProductRecord {
  const cat = s.categories.find((c) => c.id === p.category_id);
  const images = s.product_images
    .filter((img) => img.product_id === p.id)
    .sort((a, b) => a.sort_order - b.sort_order);
  return {
    ...p,
    regular_price: Number(p.regular_price),
    discount_price: p.discount_price !== null ? Number(p.discount_price) : null,
    stock: Number(p.stock),
    low_stock_threshold: Number(p.low_stock_threshold),
    sold_count: Number(p.sold_count),
    rating_avg: Number(p.rating_avg),
    review_count: Number(p.review_count),
    is_featured: Boolean(p.is_featured),
    is_flash_sale: Boolean(p.is_flash_sale),
    category_name: cat?.name || 'General',
    category_slug: cat?.slug || 'general',
    images,
  };
}

function effectivePrice(p: ProductRecord): number {
  return p.discount_price !== null && p.discount_price > 0 && p.discount_price < p.regular_price
    ? Number(p.discount_price)
    : Number(p.regular_price);
}

// ============================================================================
// USERS & AUTH
// ============================================================================

export async function findUserByEmail(email: string): Promise<UserRecord | null> {
  const normalized = email.toLowerCase().trim();
  if (dbMode === 'mysql') {
    const [rows] = await getMySqlPool().execute<RowDataPacket[]>(
      `SELECT u.*, r.name AS role FROM users u JOIN roles r ON r.id = u.role_id WHERE LOWER(u.email) = ? LIMIT 1`,
      [normalized]
    );
    return (rows[0] as unknown as UserRecord) || null;
  }
  return state().users.find((u) => u.email.toLowerCase() === normalized) || null;
}

export async function findUserById(id: number): Promise<UserRecord | null> {
  if (dbMode === 'mysql') {
    const [rows] = await getMySqlPool().execute<RowDataPacket[]>(
      `SELECT u.*, r.name AS role FROM users u JOIN roles r ON r.id = u.role_id WHERE u.id = ? LIMIT 1`,
      [id]
    );
    return (rows[0] as unknown as UserRecord) || null;
  }
  return state().users.find((u) => u.id === id) || null;
}

export async function isAdminClaimed(): Promise<boolean> {
  if (dbMode === 'mysql') {
    const [rows] = await getMySqlPool().execute<RowDataPacket[]>(
      `SELECT u.password_hash FROM users u JOIN roles r ON r.id = u.role_id WHERE r.name = 'admin' LIMIT 1`
    );
    const hash = rows[0]?.password_hash as string | undefined;
    return Boolean(hash && !hash.includes('PLACEHOLDER') && hash.length >= 20);
  }
  const s = state();
  const admin = s.users.find((u) => u.role === 'admin');
  return Boolean(s.meta.admin_claimed || (admin && admin.password_hash && admin.password_hash.length >= 20));
}

export async function claimAdminAccount(email: string, fullName: string, passwordHash: string): Promise<UserRecord> {
  const normalized = email.toLowerCase().trim();
  if (dbMode === 'mysql') {
    const pool = getMySqlPool();
    const [rows] = await pool.execute<RowDataPacket[]>(
      `SELECT u.id FROM users u JOIN roles r ON r.id = u.role_id WHERE r.name = 'admin' LIMIT 1`
    );
    if (rows[0]) {
      await pool.execute(
        `UPDATE users SET email = ?, full_name = ?, password_hash = ?, is_active = 1, updated_at = NOW() WHERE id = ?`,
        [normalized, fullName, passwordHash, rows[0].id]
      );
      return (await findUserById(Number(rows[0].id)))!;
    }
    const [res] = await pool.execute<ResultSetHeader>(
      `INSERT INTO users (role_id, full_name, email, password_hash, is_active) VALUES (1, ?, ?, ?, 1)`,
      [fullName, normalized, passwordHash]
    );
    return (await findUserById(res.insertId))!;
  }

  const s = state();
  let admin = s.users.find((u) => u.role === 'admin');
  const now = new Date().toISOString();
  if (admin) {
    admin.email = normalized;
    admin.full_name = fullName;
    admin.password_hash = passwordHash;
    admin.is_active = true;
    admin.updated_at = now;
  } else {
    admin = {
      id: nextId('users'),
      role_id: 1,
      role: 'admin',
      full_name: fullName,
      email: normalized,
      phone: null,
      password_hash: passwordHash,
      avatar_url: null,
      is_active: true,
      last_login_at: null,
      created_at: now,
      updated_at: now,
    };
    s.users.push(admin);
  }
  s.meta.admin_claimed = true;
  persistEmbedded();
  return admin;
}

export async function createCustomer(data: {
  full_name: string;
  email: string;
  phone: string | null;
  password_hash: string;
}): Promise<UserRecord> {
  const normalized = data.email.toLowerCase().trim();
  if (dbMode === 'mysql') {
    const [res] = await getMySqlPool().execute<ResultSetHeader>(
      `INSERT INTO users (role_id, full_name, email, phone, password_hash, is_active) VALUES (2, ?, ?, ?, ?, 1)`,
      [data.full_name.trim(), normalized, data.phone?.trim() || null, data.password_hash]
    );
    return (await findUserById(res.insertId))!;
  }
  const now = new Date().toISOString();
  const user: UserRecord = {
    id: nextId('users'),
    role_id: 2,
    role: 'customer',
    full_name: data.full_name.trim(),
    email: normalized,
    phone: data.phone?.trim() || null,
    password_hash: data.password_hash,
    avatar_url: null,
    is_active: true,
    last_login_at: now,
    created_at: now,
    updated_at: now,
  };
  state().users.push(user);
  persistEmbedded();
  return user;
}

export async function updateUserProfile(
  userId: number,
  data: { full_name?: string; phone?: string | null; password_hash?: string; is_active?: boolean; last_login_at?: string }
): Promise<UserRecord | null> {
  if (dbMode === 'mysql') {
    const fields: string[] = [];
    const params: Array<string | number | boolean | null> = [];
    if (data.full_name !== undefined) { fields.push('full_name = ?'); params.push(data.full_name.trim()); }
    if (data.phone !== undefined) { fields.push('phone = ?'); params.push(data.phone?.trim() || null); }
    if (data.password_hash !== undefined) { fields.push('password_hash = ?'); params.push(data.password_hash); }
    if (data.is_active !== undefined) { fields.push('is_active = ?'); params.push(data.is_active ? 1 : 0); }
    if (data.last_login_at !== undefined) { fields.push('last_login_at = NOW()'); }
    if (fields.length > 0) {
      params.push(userId);
      await getMySqlPool().execute(`UPDATE users SET ${fields.join(', ')}, updated_at = NOW() WHERE id = ?`, params);
    }
    return findUserById(userId);
  }
  const s = state();
  const u = s.users.find((x) => x.id === userId);
  if (!u) return null;
  if (data.full_name !== undefined) u.full_name = data.full_name.trim();
  if (data.phone !== undefined) u.phone = data.phone?.trim() || null;
  if (data.password_hash !== undefined) u.password_hash = data.password_hash;
  if (data.is_active !== undefined) u.is_active = data.is_active;
  if (data.last_login_at !== undefined) u.last_login_at = data.last_login_at;
  u.updated_at = new Date().toISOString();
  persistEmbedded();
  return u;
}

// ============================================================================
// ADDRESSES
// ============================================================================

export async function listAddresses(userId: number): Promise<AddressRecord[]> {
  if (dbMode === 'mysql') {
    const [rows] = await getMySqlPool().execute<RowDataPacket[]>(
      `SELECT * FROM addresses WHERE user_id = ? ORDER BY is_default DESC, id DESC`,
      [userId]
    );
    return rows.map((r) => ({ ...(r as unknown as AddressRecord), is_default: Boolean(r.is_default) }));
  }
  return state().addresses.filter((a) => a.user_id === userId).sort((a, b) => Number(b.is_default) - Number(a.is_default));
}

export async function createAddress(userId: number, data: Omit<AddressRecord, 'id' | 'user_id' | 'created_at' | 'updated_at'>): Promise<AddressRecord> {
  if (dbMode === 'mysql') {
    const pool = getMySqlPool();
    if (data.is_default) {
      await pool.execute(`UPDATE addresses SET is_default = 0 WHERE user_id = ?`, [userId]);
    }
    const [res] = await pool.execute<ResultSetHeader>(
      `INSERT INTO addresses (user_id, label, recipient_name, phone, full_address, province, city, district, postal_code, is_default)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [userId, data.label, data.recipient_name, data.phone, data.full_address, data.province, data.city, data.district, data.postal_code, data.is_default ? 1 : 0]
    );
    const [rows] = await pool.execute<RowDataPacket[]>(`SELECT * FROM addresses WHERE id = ?`, [res.insertId]);
    return { ...(rows[0] as unknown as AddressRecord), is_default: Boolean(rows[0].is_default) };
  }
  const s = state();
  if (data.is_default) {
    s.addresses.forEach((a) => { if (a.user_id === userId) a.is_default = false; });
  }
  const now = new Date().toISOString();
  const addr: AddressRecord = { ...data, id: nextId('addresses'), user_id: userId, created_at: now, updated_at: now };
  s.addresses.push(addr);
  persistEmbedded();
  return addr;
}

export async function deleteAddress(userId: number, addressId: number): Promise<boolean> {
  if (dbMode === 'mysql') {
    const [res] = await getMySqlPool().execute<ResultSetHeader>(`DELETE FROM addresses WHERE id = ? AND user_id = ?`, [addressId, userId]);
    return res.affectedRows > 0;
  }
  const s = state();
  const idx = s.addresses.findIndex((a) => a.id === addressId && a.user_id === userId);
  if (idx === -1) return false;
  s.addresses.splice(idx, 1);
  persistEmbedded();
  return true;
}

// ============================================================================
// CATEGORIES
// ============================================================================

export async function listCategories(includeInactive = false): Promise<CategoryRecord[]> {
  if (dbMode === 'mysql') {
    const where = includeInactive ? '' : `WHERE c.status = 'active'`;
    const [rows] = await getMySqlPool().execute<RowDataPacket[]>(
      `SELECT c.*, COUNT(p.id) AS product_count
       FROM categories c
       LEFT JOIN products p ON p.category_id = c.id AND p.status != 'archived'
       ${where}
       GROUP BY c.id
       ORDER BY c.sort_order ASC, c.name ASC`
    );
    return rows.map((r) => ({ ...(r as unknown as CategoryRecord), product_count: Number(r.product_count || 0) }));
  }
  const s = state();
  return s.categories
    .filter((c) => includeInactive || c.status === 'active')
    .sort((a, b) => a.sort_order - b.sort_order || a.name.localeCompare(b.name))
    .map((c) => ({
      ...c,
      product_count: s.products.filter((p) => p.category_id === c.id && p.status !== 'archived').length,
    }));
}

export async function createCategory(data: {
  name: string;
  slug?: string;
  description?: string | null;
  image_url?: string | null;
  status?: 'active' | 'inactive';
  sort_order?: number;
}): Promise<CategoryRecord> {
  const finalSlug = slugify(data.slug || data.name);
  const cleanImage = safeUrl(data.image_url);
  if (dbMode === 'mysql') {
    const [res] = await getMySqlPool().execute<ResultSetHeader>(
      `INSERT INTO categories (name, slug, description, image_url, status, sort_order) VALUES (?, ?, ?, ?, ?, ?)`,
      [data.name.trim(), finalSlug, data.description || null, cleanImage, data.status || 'active', data.sort_order ?? 0]
    );
    const [rows] = await getMySqlPool().execute<RowDataPacket[]>(`SELECT * FROM categories WHERE id = ?`, [res.insertId]);
    return { ...(rows[0] as unknown as CategoryRecord), product_count: 0 };
  }
  const s = state();
  if (s.categories.some((c) => c.slug === finalSlug)) {
    throw new Error('A category with this slug already exists.');
  }
  const now = new Date().toISOString();
  const cat: CategoryRecord = {
    id: nextId('categories'),
    name: data.name.trim(),
    slug: finalSlug,
    description: data.description || null,
    image_url: cleanImage,
    status: data.status || 'active',
    sort_order: data.sort_order ?? s.categories.length + 1,
    product_count: 0,
    created_at: now,
    updated_at: now,
  };
  s.categories.push(cat);
  persistEmbedded();
  return cat;
}

export async function updateCategory(
  id: number,
  data: Partial<{ name: string; slug: string; description: string | null; image_url: string | null; status: 'active' | 'inactive'; sort_order: number }>
): Promise<CategoryRecord | null> {
  if (dbMode === 'mysql') {
    const fields: string[] = [];
    const params: Array<string | number | boolean | null> = [];
    if (data.name !== undefined) { fields.push('name = ?'); params.push(data.name.trim()); }
    if (data.slug !== undefined) { fields.push('slug = ?'); params.push(slugify(data.slug)); }
    if (data.description !== undefined) { fields.push('description = ?'); params.push(data.description || null); }
    if (data.image_url !== undefined) { fields.push('image_url = ?'); params.push(safeUrl(data.image_url)); }
    if (data.status !== undefined) { fields.push('status = ?'); params.push(data.status); }
    if (data.sort_order !== undefined) { fields.push('sort_order = ?'); params.push(Number(data.sort_order)); }
    if (fields.length > 0) {
      params.push(id);
      await getMySqlPool().execute(`UPDATE categories SET ${fields.join(', ')}, updated_at = NOW() WHERE id = ?`, params);
    }
    const [rows] = await getMySqlPool().execute<RowDataPacket[]>(`SELECT * FROM categories WHERE id = ?`, [id]);
    return (rows[0] as unknown as CategoryRecord) || null;
  }
  const s = state();
  const cat = s.categories.find((c) => c.id === id);
  if (!cat) return null;
  if (data.name !== undefined) cat.name = data.name.trim();
  if (data.slug !== undefined) cat.slug = slugify(data.slug);
  if (data.description !== undefined) cat.description = data.description || null;
  if (data.image_url !== undefined) cat.image_url = safeUrl(data.image_url);
  if (data.status !== undefined) cat.status = data.status;
  if (data.sort_order !== undefined) cat.sort_order = Number(data.sort_order);
  cat.updated_at = new Date().toISOString();
  persistEmbedded();
  return cat;
}

export async function deleteCategory(id: number): Promise<{ deleted: boolean; reason?: string }> {
  if (dbMode === 'mysql') {
    const [countRows] = await getMySqlPool().execute<RowDataPacket[]>(`SELECT COUNT(*) AS cnt FROM products WHERE category_id = ?`, [id]);
    if (Number(countRows[0]?.cnt || 0) > 0) {
      return { deleted: false, reason: 'Cannot delete a category that still contains products. Reassign or remove its products first.' };
    }
    const [res] = await getMySqlPool().execute<ResultSetHeader>(`DELETE FROM categories WHERE id = ?`, [id]);
    return { deleted: res.affectedRows > 0 };
  }
  const s = state();
  const hasProducts = s.products.some((p) => p.category_id === id);
  if (hasProducts) {
    return { deleted: false, reason: 'Cannot delete a category that still contains products. Reassign or remove its products first.' };
  }
  const idx = s.categories.findIndex((c) => c.id === id);
  if (idx === -1) return { deleted: false, reason: 'Category not found.' };
  s.categories.splice(idx, 1);
  persistEmbedded();
  return { deleted: true };
}

// ============================================================================
// PRODUCTS
// ============================================================================

export interface ProductQuery {
  search?: string;
  category?: string;
  minPrice?: number;
  maxPrice?: number;
  inStock?: boolean;
  featured?: boolean;
  flashSale?: boolean;
  status?: ProductStatus | 'all';
  sort?: 'newest' | 'price_asc' | 'price_desc' | 'best_selling' | 'name_asc';
  page?: number;
  limit?: number;
}

export async function queryProducts(q: ProductQuery): Promise<{ items: ProductRecord[]; total: number; page: number; limit: number; totalPages: number }> {
  const page = Math.max(1, Number(q.page || 1));
  const limit = Math.min(100, Math.max(1, Number(q.limit || 12)));

  if (dbMode === 'mysql') {
    const clauses: string[] = [];
    const params: Array<string | number | boolean | null> = [];
    if (q.status && q.status !== 'all') {
      clauses.push('p.status = ?');
      params.push(q.status);
    } else if (!q.status) {
      clauses.push(`p.status = 'active'`);
    }
    if (q.search?.trim()) {
      const like = `%${q.search.trim()}%`;
      clauses.push('(p.name LIKE ? OR p.sku LIKE ? OR p.short_description LIKE ? OR c.name LIKE ?)');
      params.push(like, like, like, like);
    }
    if (q.category?.trim()) {
      clauses.push('(c.slug = ? OR c.id = ?)');
      params.push(q.category.trim(), Number(q.category) || -1);
    }
    if (typeof q.minPrice === 'number' && Number.isFinite(q.minPrice)) {
      clauses.push('COALESCE(p.discount_price, p.regular_price) >= ?');
      params.push(q.minPrice);
    }
    if (typeof q.maxPrice === 'number' && Number.isFinite(q.maxPrice)) {
      clauses.push('COALESCE(p.discount_price, p.regular_price) <= ?');
      params.push(q.maxPrice);
    }
    if (q.inStock) clauses.push('p.stock > 0');
    if (q.featured) clauses.push('p.is_featured = 1');
    if (q.flashSale) clauses.push('p.is_flash_sale = 1');

    const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
    let orderBy = 'p.created_at DESC';
    switch (q.sort) {
      case 'price_asc': orderBy = 'COALESCE(p.discount_price, p.regular_price) ASC'; break;
      case 'price_desc': orderBy = 'COALESCE(p.discount_price, p.regular_price) DESC'; break;
      case 'best_selling': orderBy = 'p.sold_count DESC'; break;
      case 'name_asc': orderBy = 'p.name ASC'; break;
      default: orderBy = 'p.created_at DESC';
    }

    const pool = getMySqlPool();
    const [countRows] = await pool.execute<RowDataPacket[]>(
      `SELECT COUNT(*) AS cnt FROM products p JOIN categories c ON c.id = p.category_id ${where}`,
      params
    );
    const total = Number(countRows[0]?.cnt || 0);
    const offset = (page - 1) * limit;
    const [rows] = await pool.execute<RowDataPacket[]>(
      `SELECT p.*, c.name AS category_name, c.slug AS category_slug
       FROM products p JOIN categories c ON c.id = p.category_id
       ${where}
       ORDER BY ${orderBy}
       LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );
    const items = rows.map((r) => ({
      ...(r as unknown as ProductRecord),
      regular_price: Number(r.regular_price),
      discount_price: r.discount_price !== null ? Number(r.discount_price) : null,
      stock: Number(r.stock),
      is_featured: Boolean(r.is_featured),
      is_flash_sale: Boolean(r.is_flash_sale),
      rating_avg: Number(r.rating_avg || 0),
    }));
    return { items, total, page, limit, totalPages: Math.max(1, Math.ceil(total / limit)) };
  }

  const s = state();
  let list = s.products.map((p) => hydrateProduct(p, s));

  if (q.status && q.status !== 'all') {
    list = list.filter((p) => p.status === q.status);
  } else if (!q.status) {
    list = list.filter((p) => p.status === 'active');
  }
  if (q.search?.trim()) {
    const term = q.search.toLowerCase().trim();
    list = list.filter(
      (p) =>
        p.name.toLowerCase().includes(term) ||
        p.sku.toLowerCase().includes(term) ||
        (p.short_description || '').toLowerCase().includes(term) ||
        (p.category_name || '').toLowerCase().includes(term)
    );
  }
  if (q.category?.trim()) {
    const catTerm = q.category.toLowerCase().trim();
    list = list.filter((p) => p.category_slug === catTerm || String(p.category_id) === catTerm);
  }
  if (typeof q.minPrice === 'number' && Number.isFinite(q.minPrice)) {
    list = list.filter((p) => effectivePrice(p) >= q.minPrice!);
  }
  if (typeof q.maxPrice === 'number' && Number.isFinite(q.maxPrice)) {
    list = list.filter((p) => effectivePrice(p) <= q.maxPrice!);
  }
  if (q.inStock) list = list.filter((p) => p.stock > 0);
  if (q.featured) list = list.filter((p) => p.is_featured);
  if (q.flashSale) list = list.filter((p) => p.is_flash_sale);

  switch (q.sort) {
    case 'price_asc': list.sort((a, b) => effectivePrice(a) - effectivePrice(b)); break;
    case 'price_desc': list.sort((a, b) => effectivePrice(b) - effectivePrice(a)); break;
    case 'best_selling': list.sort((a, b) => b.sold_count - a.sold_count); break;
    case 'name_asc': list.sort((a, b) => a.name.localeCompare(b.name)); break;
    default: list.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  }

  const total = list.length;
  const start = (page - 1) * limit;
  return {
    items: list.slice(start, start + limit),
    total,
    page,
    limit,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  };
}

export async function findProductByIdOrSlug(idOrSlug: string | number): Promise<ProductRecord | null> {
  const key = String(idOrSlug).trim();
  const isNumeric = /^\d+$/.test(key);

  if (dbMode === 'mysql') {
    const pool = getMySqlPool();
    const [rows] = await pool.execute<RowDataPacket[]>(
      `SELECT p.*, c.name AS category_name, c.slug AS category_slug
       FROM products p JOIN categories c ON c.id = p.category_id
       WHERE ${isNumeric ? 'p.id = ?' : 'p.slug = ?'} LIMIT 1`,
      [isNumeric ? Number(key) : key]
    );
    if (!rows[0]) return null;
    const p = rows[0] as unknown as ProductRecord;
    const [imgs] = await pool.execute<RowDataPacket[]>(
      `SELECT * FROM product_images WHERE product_id = ? ORDER BY sort_order ASC`,
      [p.id]
    );
    return {
      ...p,
      regular_price: Number(p.regular_price),
      discount_price: p.discount_price !== null ? Number(p.discount_price) : null,
      stock: Number(p.stock),
      is_featured: Boolean(p.is_featured),
      is_flash_sale: Boolean(p.is_flash_sale),
      rating_avg: Number(p.rating_avg || 0),
      images: imgs as unknown as ProductImageRecord[],
    };
  }
  const s = state();
  const p = isNumeric
    ? s.products.find((x) => x.id === Number(key))
    : s.products.find((x) => x.slug === key);
  return p ? hydrateProduct(p, s) : null;
}

export async function createProduct(data: {
  category_id: number;
  name: string;
  slug?: string;
  sku: string;
  short_description?: string | null;
  description?: string | null;
  regular_price: number;
  discount_price?: number | null;
  stock: number;
  low_stock_threshold?: number;
  primary_image?: string | null;
  additional_images?: string[];
  status?: ProductStatus;
  is_featured?: boolean;
  is_flash_sale?: boolean;
  flash_sale_limit?: number | null;
}, actorId: number): Promise<ProductRecord> {
  const finalSlug = slugify(data.slug || data.name);
  const cleanPrimary = safeUrl(data.primary_image);
  const discountPrice = data.discount_price && data.discount_price > 0 && data.discount_price < data.regular_price ? data.discount_price : null;

  if (dbMode === 'mysql') {
    const pool = getMySqlPool();
    const [res] = await pool.execute<ResultSetHeader>(
      `INSERT INTO products (category_id, name, slug, sku, short_description, description, regular_price, discount_price, stock, low_stock_threshold, primary_image, status, is_featured, is_flash_sale, flash_sale_limit)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        data.category_id,
        data.name.trim(),
        finalSlug,
        data.sku.trim().toUpperCase(),
        data.short_description || null,
        data.description || null,
        data.regular_price,
        discountPrice,
        data.stock,
        data.low_stock_threshold ?? 8,
        cleanPrimary,
        data.status || 'active',
        data.is_featured ? 1 : 0,
        data.is_flash_sale ? 1 : 0,
        data.flash_sale_limit || null,
      ]
    );
    const productId = res.insertId;
    if (data.additional_images?.length) {
      for (let i = 0; i < data.additional_images.length; i++) {
        const imgUrl = safeUrl(data.additional_images[i]);
        if (imgUrl) {
          await pool.execute(
            `INSERT INTO product_images (product_id, image_url, alt_text, sort_order) VALUES (?, ?, ?, ?)`,
            [productId, imgUrl, data.name.trim(), i]
          );
        }
      }
    }
    if (data.stock > 0) {
      await pool.execute(
        `INSERT INTO inventory_logs (product_id, user_id, movement_type, quantity_change, stock_before, stock_after, reference, notes)
         VALUES (?, ?, 'in', ?, 0, ?, 'INITIAL-STOCK', 'Initial stock on product creation')`,
        [productId, actorId, data.stock, data.stock]
      );
    }
    return (await findProductByIdOrSlug(productId))!;
  }

  const s = state();
  if (s.products.some((p) => p.sku.toUpperCase() === data.sku.trim().toUpperCase())) {
    throw new Error('A product with this SKU already exists.');
  }
  const uniqueSlug = s.products.some((p) => p.slug === finalSlug) ? `${finalSlug}-${Date.now().toString().slice(-4)}` : finalSlug;
  const now = new Date().toISOString();
  const product: ProductRecord = {
    id: nextId('products'),
    category_id: Number(data.category_id),
    name: data.name.trim(),
    slug: uniqueSlug,
    sku: data.sku.trim().toUpperCase(),
    short_description: data.short_description || null,
    description: data.description || null,
    regular_price: Number(data.regular_price),
    discount_price: discountPrice,
    stock: Math.max(0, Math.floor(Number(data.stock))),
    low_stock_threshold: Math.max(1, Math.floor(Number(data.low_stock_threshold ?? 8))),
    sold_count: 0,
    rating_avg: 0,
    review_count: 0,
    primary_image: cleanPrimary,
    status: data.status || 'active',
    is_featured: Boolean(data.is_featured),
    is_flash_sale: Boolean(data.is_flash_sale),
    flash_sale_limit: data.flash_sale_limit ? Number(data.flash_sale_limit) : null,
    created_at: now,
    updated_at: now,
  };
  s.products.push(product);
  if (data.additional_images?.length) {
    data.additional_images.forEach((rawUrl, i) => {
      const imgUrl = safeUrl(rawUrl);
      if (imgUrl) {
        s.product_images.push({
          id: nextId('product_images'),
          product_id: product.id,
          image_url: imgUrl,
          alt_text: product.name,
          sort_order: i,
          created_at: now,
        });
      }
    });
  }
  if (product.stock > 0) {
    s.inventory_logs.unshift({
      id: nextId('inventory_logs'),
      product_id: product.id,
      user_id: actorId,
      movement_type: 'in',
      quantity_change: product.stock,
      stock_before: 0,
      stock_after: product.stock,
      reference: 'INITIAL-STOCK',
      notes: 'Initial stock on product creation',
      created_at: now,
    });
  }
  persistEmbedded();
  return hydrateProduct(product, s);
}

export async function updateProduct(
  id: number,
  data: Partial<{
    category_id: number;
    name: string;
    slug: string;
    sku: string;
    short_description: string | null;
    description: string | null;
    regular_price: number;
    discount_price: number | null;
    stock: number;
    low_stock_threshold: number;
    primary_image: string | null;
    status: ProductStatus;
    is_featured: boolean;
    is_flash_sale: boolean;
    flash_sale_limit: number | null;
  }>,
  actorId: number
): Promise<ProductRecord | null> {
  const existing = await findProductByIdOrSlug(id);
  if (!existing) return null;

  const reg = data.regular_price !== undefined ? Number(data.regular_price) : existing.regular_price;
  const rawDisc = data.discount_price !== undefined ? data.discount_price : existing.discount_price;
  const disc = rawDisc !== null && rawDisc !== undefined && Number(rawDisc) > 0 && Number(rawDisc) < reg ? Number(rawDisc) : null;

  if (dbMode === 'mysql') {
    const pool = getMySqlPool();
    await pool.execute(
      `UPDATE products SET
        category_id = ?, name = ?, slug = ?, sku = ?, short_description = ?, description = ?,
        regular_price = ?, discount_price = ?, stock = ?, low_stock_threshold = ?, primary_image = ?,
        status = ?, is_featured = ?, is_flash_sale = ?, flash_sale_limit = ?, updated_at = NOW()
       WHERE id = ?`,
      [
        data.category_id ?? existing.category_id,
        (data.name ?? existing.name).trim(),
        data.slug ? slugify(data.slug) : existing.slug,
        (data.sku ?? existing.sku).trim().toUpperCase(),
        data.short_description !== undefined ? data.short_description : existing.short_description,
        data.description !== undefined ? data.description : existing.description,
        reg,
        disc,
        data.stock !== undefined ? Math.max(0, Math.floor(Number(data.stock))) : existing.stock,
        data.low_stock_threshold !== undefined ? Number(data.low_stock_threshold) : existing.low_stock_threshold,
        data.primary_image !== undefined ? safeUrl(data.primary_image) : existing.primary_image,
        data.status ?? existing.status,
        data.is_featured !== undefined ? (data.is_featured ? 1 : 0) : (existing.is_featured ? 1 : 0),
        data.is_flash_sale !== undefined ? (data.is_flash_sale ? 1 : 0) : (existing.is_flash_sale ? 1 : 0),
        data.flash_sale_limit !== undefined ? data.flash_sale_limit : existing.flash_sale_limit,
        id,
      ]
    );
    if (data.stock !== undefined && Math.floor(Number(data.stock)) !== existing.stock) {
      const nextStock = Math.max(0, Math.floor(Number(data.stock)));
      await pool.execute(
        `INSERT INTO inventory_logs (product_id, user_id, movement_type, quantity_change, stock_before, stock_after, reference, notes)
         VALUES (?, ?, 'adjustment', ?, ?, ?, 'PRODUCT-EDIT', 'Updated via product editor')`,
        [id, actorId, nextStock - existing.stock, existing.stock, nextStock]
      );
    }
    return findProductByIdOrSlug(id);
  }

  const s = state();
  const p = s.products.find((x) => x.id === id);
  if (!p) return null;
  const oldStock = p.stock;
  if (data.category_id !== undefined) p.category_id = Number(data.category_id);
  if (data.name !== undefined) p.name = data.name.trim();
  if (data.slug !== undefined) p.slug = slugify(data.slug);
  if (data.sku !== undefined) p.sku = data.sku.trim().toUpperCase();
  if (data.short_description !== undefined) p.short_description = data.short_description || null;
  if (data.description !== undefined) p.description = data.description || null;
  p.regular_price = reg;
  p.discount_price = disc;
  if (data.stock !== undefined) p.stock = Math.max(0, Math.floor(Number(data.stock)));
  if (data.low_stock_threshold !== undefined) p.low_stock_threshold = Math.max(1, Number(data.low_stock_threshold));
  if (data.primary_image !== undefined) p.primary_image = safeUrl(data.primary_image);
  if (data.status !== undefined) p.status = data.status;
  if (data.is_featured !== undefined) p.is_featured = Boolean(data.is_featured);
  if (data.is_flash_sale !== undefined) p.is_flash_sale = Boolean(data.is_flash_sale);
  if (data.flash_sale_limit !== undefined) p.flash_sale_limit = data.flash_sale_limit ? Number(data.flash_sale_limit) : null;
  p.updated_at = new Date().toISOString();

  if (p.stock !== oldStock) {
    s.inventory_logs.unshift({
      id: nextId('inventory_logs'),
      product_id: p.id,
      user_id: actorId,
      movement_type: 'adjustment',
      quantity_change: p.stock - oldStock,
      stock_before: oldStock,
      stock_after: p.stock,
      reference: 'PRODUCT-EDIT',
      notes: 'Updated via product editor',
      created_at: new Date().toISOString(),
    });
  }
  persistEmbedded();
  return hydrateProduct(p, s);
}

export async function addProductImage(productId: number, imageUrl: string, altText?: string): Promise<ProductImageRecord> {
  const cleanUrl = safeUrl(imageUrl);
  if (!cleanUrl) throw new Error('Invalid image URL.');
  if (dbMode === 'mysql') {
    const [res] = await getMySqlPool().execute<ResultSetHeader>(
      `INSERT INTO product_images (product_id, image_url, alt_text, sort_order) VALUES (?, ?, ?, 0)`,
      [productId, cleanUrl, altText || null]
    );
    const [rows] = await getMySqlPool().execute<RowDataPacket[]>(`SELECT * FROM product_images WHERE id = ?`, [res.insertId]);
    return rows[0] as unknown as ProductImageRecord;
  }
  const s = state();
  const rec: ProductImageRecord = {
    id: nextId('product_images'),
    product_id: productId,
    image_url: cleanUrl,
    alt_text: altText || null,
    sort_order: s.product_images.filter((i) => i.product_id === productId).length,
    created_at: new Date().toISOString(),
  };
  s.product_images.push(rec);
  persistEmbedded();
  return rec;
}

export async function removeProductImage(productId: number, imageId: number): Promise<boolean> {
  if (dbMode === 'mysql') {
    const [res] = await getMySqlPool().execute<ResultSetHeader>(
      `DELETE FROM product_images WHERE id = ? AND product_id = ?`,
      [imageId, productId]
    );
    return res.affectedRows > 0;
  }
  const s = state();
  const idx = s.product_images.findIndex((i) => i.id === imageId && i.product_id === productId);
  if (idx === -1) return false;
  s.product_images.splice(idx, 1);
  persistEmbedded();
  return true;
}

export async function deleteOrArchiveProduct(id: number): Promise<{ mode: 'deleted' | 'archived' | 'missing' }> {
  if (dbMode === 'mysql') {
    const pool = getMySqlPool();
    const [rows] = await pool.execute<RowDataPacket[]>(`SELECT COUNT(*) AS cnt FROM order_items WHERE product_id = ?`, [id]);
    if (Number(rows[0]?.cnt || 0) > 0) {
      await pool.execute(`UPDATE products SET status = 'archived', updated_at = NOW() WHERE id = ?`, [id]);
      return { mode: 'archived' };
    }
    const [res] = await pool.execute<ResultSetHeader>(`DELETE FROM products WHERE id = ?`, [id]);
    return { mode: res.affectedRows > 0 ? 'deleted' : 'missing' };
  }
  const s = state();
  const product = s.products.find((p) => p.id === id);
  if (!product) return { mode: 'missing' };
  const usedInOrders = s.orders.some((o) => o.items.some((it) => it.product_id === id));
  if (usedInOrders) {
    product.status = 'archived';
    product.updated_at = new Date().toISOString();
    persistEmbedded();
    return { mode: 'archived' };
  }
  s.products = s.products.filter((p) => p.id !== id);
  s.product_images = s.product_images.filter((i) => i.product_id !== id);
  s.cart_items = s.cart_items.filter((c) => c.product_id !== id);
  s.wishlists = s.wishlists.filter((w) => w.product_id !== id);
  persistEmbedded();
  return { mode: 'deleted' };
}

// ============================================================================
// REVIEWS
// ============================================================================

export async function listReviewsByProduct(productId: number): Promise<ReviewRecord[]> {
  if (dbMode === 'mysql') {
    const [rows] = await getMySqlPool().execute<RowDataPacket[]>(
      `SELECT * FROM reviews WHERE product_id = ? ORDER BY created_at DESC`,
      [productId]
    );
    return rows as unknown as ReviewRecord[];
  }
  return state().reviews.filter((r) => r.product_id === productId).sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
}

export async function addProductReview(data: { product_id: number; user_id: number | null; author_name: string; rating: number; comment: string }): Promise<ReviewRecord> {
  const safeRating = Math.min(5, Math.max(1, Math.round(data.rating)));
  if (dbMode === 'mysql') {
    const pool = getMySqlPool();
    const [res] = await pool.execute<ResultSetHeader>(
      `INSERT INTO reviews (product_id, user_id, author_name, rating, comment) VALUES (?, ?, ?, ?, ?)`,
      [data.product_id, data.user_id, data.author_name.trim(), safeRating, data.comment.trim()]
    );
    await pool.execute(
      `UPDATE products p
       SET rating_avg = (SELECT ROUND(AVG(rating), 2) FROM reviews WHERE product_id = p.id),
           review_count = (SELECT COUNT(*) FROM reviews WHERE product_id = p.id)
       WHERE p.id = ?`,
      [data.product_id]
    );
    const [rows] = await pool.execute<RowDataPacket[]>(`SELECT * FROM reviews WHERE id = ?`, [res.insertId]);
    return rows[0] as unknown as ReviewRecord;
  }
  const s = state();
  const rev: ReviewRecord = {
    id: nextId('reviews'),
    product_id: data.product_id,
    user_id: data.user_id,
    author_name: data.author_name.trim(),
    rating: safeRating,
    comment: data.comment.trim(),
    created_at: new Date().toISOString(),
  };
  s.reviews.unshift(rev);
  const all = s.reviews.filter((r) => r.product_id === data.product_id);
  const prod = s.products.find((p) => p.id === data.product_id);
  if (prod) {
    prod.review_count = all.length;
    prod.rating_avg = Math.round((all.reduce((acc, r) => acc + r.rating, 0) / all.length) * 100) / 100;
  }
  persistEmbedded();
  return rev;
}

// ============================================================================
// CART & WISHLIST
// ============================================================================

export async function getCart(userId: number) {
  if (dbMode === 'mysql') {
    const pool = getMySqlPool();
    const [rows] = await pool.execute<RowDataPacket[]>(
      `SELECT ci.id, ci.product_id, ci.quantity, ci.created_at, ci.updated_at,
              p.name, p.slug, p.sku, p.regular_price, p.discount_price, p.stock, p.primary_image, p.status,
              c.name AS category_name, c.slug AS category_slug
       FROM cart_items ci
       JOIN carts ct ON ct.id = ci.cart_id
       JOIN products p ON p.id = ci.product_id
       JOIN categories c ON c.id = p.category_id
       WHERE ct.user_id = ?`,
      [userId]
    );
    return rows.map((r) => ({
      id: Number(r.id),
      user_id: userId,
      product_id: Number(r.product_id),
      quantity: Number(r.quantity),
      product: {
        id: Number(r.product_id),
        name: r.name,
        slug: r.slug,
        sku: r.sku,
        regular_price: Number(r.regular_price),
        discount_price: r.discount_price !== null ? Number(r.discount_price) : null,
        stock: Number(r.stock),
        primary_image: r.primary_image,
        status: r.status,
        category_name: r.category_name,
        category_slug: r.category_slug,
      },
    }));
  }
  const s = state();
  return s.cart_items
    .filter((ci) => ci.user_id === userId)
    .map((ci) => {
      const p = s.products.find((x) => x.id === ci.product_id);
      return p ? { ...ci, product: hydrateProduct(p, s) } : null;
    })
    .filter(Boolean);
}

export async function upsertCartItem(userId: number, productId: number, quantity: number, mode: 'add' | 'set' = 'add') {
  const product = await findProductByIdOrSlug(productId);
  if (!product || product.status !== 'active') throw new Error('Product is not available.');
  if (product.stock < 1) throw new Error('This product is currently out of stock.');

  if (dbMode === 'mysql') {
    const pool = getMySqlPool();
    await pool.execute(`INSERT IGNORE INTO carts (user_id) VALUES (?)`, [userId]);
    const [carts] = await pool.execute<RowDataPacket[]>(`SELECT id FROM carts WHERE user_id = ? LIMIT 1`, [userId]);
    const cartId = Number(carts[0].id);
    const [existing] = await pool.execute<RowDataPacket[]>(
      `SELECT id, quantity FROM cart_items WHERE cart_id = ? AND product_id = ? LIMIT 1`,
      [cartId, productId]
    );
    const currentQty = existing[0] ? Number(existing[0].quantity) : 0;
    const nextQty = Math.min(product.stock, Math.max(1, mode === 'add' ? currentQty + quantity : quantity));
    if (existing[0]) {
      await pool.execute(`UPDATE cart_items SET quantity = ?, updated_at = NOW() WHERE id = ?`, [nextQty, existing[0].id]);
    } else {
      await pool.execute(`INSERT INTO cart_items (cart_id, product_id, quantity) VALUES (?, ?, ?)`, [cartId, productId, nextQty]);
    }
    return getCart(userId);
  }

  const s = state();
  const existing = s.cart_items.find((c) => c.user_id === userId && c.product_id === productId);
  const nextQty = Math.min(product.stock, Math.max(1, mode === 'add' ? (existing?.quantity || 0) + quantity : quantity));
  const now = new Date().toISOString();
  if (existing) {
    existing.quantity = nextQty;
    existing.updated_at = now;
  } else {
    s.cart_items.push({ id: nextId('cart_items'), user_id: userId, product_id: productId, quantity: nextQty, created_at: now, updated_at: now });
  }
  persistEmbedded();
  return getCart(userId);
}

export async function updateCartItemById(userId: number, itemId: number, quantity: number) {
  if (dbMode === 'mysql') {
    const pool = getMySqlPool();
    const [rows] = await pool.execute<RowDataPacket[]>(
      `SELECT ci.id, ci.product_id, p.stock FROM cart_items ci
       JOIN carts ct ON ct.id = ci.cart_id JOIN products p ON p.id = ci.product_id
       WHERE ci.id = ? AND ct.user_id = ? LIMIT 1`,
      [itemId, userId]
    );
    if (!rows[0]) return null;
    if (quantity <= 0) {
      await pool.execute(`DELETE FROM cart_items WHERE id = ?`, [itemId]);
    } else {
      const capped = Math.min(Number(rows[0].stock), Math.max(1, quantity));
      await pool.execute(`UPDATE cart_items SET quantity = ?, updated_at = NOW() WHERE id = ?`, [capped, itemId]);
    }
    return getCart(userId);
  }
  const s = state();
  const idx = s.cart_items.findIndex((c) => c.id === itemId && c.user_id === userId);
  if (idx === -1) return null;
  if (quantity <= 0) {
    s.cart_items.splice(idx, 1);
  } else {
    const p = s.products.find((x) => x.id === s.cart_items[idx].product_id);
    s.cart_items[idx].quantity = Math.min(p?.stock || 1, Math.max(1, quantity));
    s.cart_items[idx].updated_at = new Date().toISOString();
  }
  persistEmbedded();
  return getCart(userId);
}

export async function removeCartItemById(userId: number, itemId: number): Promise<boolean> {
  if (dbMode === 'mysql') {
    const [res] = await getMySqlPool().execute<ResultSetHeader>(
      `DELETE ci FROM cart_items ci JOIN carts ct ON ct.id = ci.cart_id WHERE ci.id = ? AND ct.user_id = ?`,
      [itemId, userId]
    );
    return res.affectedRows > 0;
  }
  const s = state();
  const idx = s.cart_items.findIndex((c) => c.id === itemId && c.user_id === userId);
  if (idx === -1) return false;
  s.cart_items.splice(idx, 1);
  persistEmbedded();
  return true;
}

export async function clearCart(userId: number): Promise<void> {
  if (dbMode === 'mysql') {
    await getMySqlPool().execute(
      `DELETE ci FROM cart_items ci JOIN carts ct ON ct.id = ci.cart_id WHERE ct.user_id = ?`,
      [userId]
    );
    return;
  }
  const s = state();
  s.cart_items = s.cart_items.filter((c) => c.user_id !== userId);
  persistEmbedded();
}

export async function getWishlist(userId: number): Promise<ProductRecord[]> {
  if (dbMode === 'mysql') {
    const [rows] = await getMySqlPool().execute<RowDataPacket[]>(
      `SELECT p.*, c.name AS category_name, c.slug AS category_slug
       FROM wishlists w
       JOIN products p ON p.id = w.product_id
       JOIN categories c ON c.id = p.category_id
       WHERE w.user_id = ? ORDER BY w.created_at DESC`,
      [userId]
    );
    return rows.map((r) => ({
      ...(r as unknown as ProductRecord),
      regular_price: Number(r.regular_price),
      discount_price: r.discount_price !== null ? Number(r.discount_price) : null,
      stock: Number(r.stock),
      is_featured: Boolean(r.is_featured),
      is_flash_sale: Boolean(r.is_flash_sale),
    }));
  }
  const s = state();
  return s.wishlists
    .filter((w) => w.user_id === userId)
    .map((w) => s.products.find((p) => p.id === w.product_id))
    .filter((p): p is ProductRecord => Boolean(p))
    .map((p) => hydrateProduct(p, s));
}

export async function toggleWishlist(userId: number, productId: number): Promise<{ saved: boolean; items: ProductRecord[] }> {
  if (dbMode === 'mysql') {
    const pool = getMySqlPool();
    const [rows] = await pool.execute<RowDataPacket[]>(
      `SELECT id FROM wishlists WHERE user_id = ? AND product_id = ? LIMIT 1`,
      [userId, productId]
    );
    if (rows[0]) {
      await pool.execute(`DELETE FROM wishlists WHERE id = ?`, [rows[0].id]);
      return { saved: false, items: await getWishlist(userId) };
    }
    await pool.execute(`INSERT INTO wishlists (user_id, product_id) VALUES (?, ?)`, [userId, productId]);
    return { saved: true, items: await getWishlist(userId) };
  }
  const s = state();
  const idx = s.wishlists.findIndex((w) => w.user_id === userId && w.product_id === productId);
  if (idx !== -1) {
    s.wishlists.splice(idx, 1);
    persistEmbedded();
    return { saved: false, items: await getWishlist(userId) };
  }
  s.wishlists.push({ id: nextId('wishlists'), user_id: userId, product_id: productId, created_at: new Date().toISOString() });
  persistEmbedded();
  return { saved: true, items: await getWishlist(userId) };
}

// ============================================================================
// COUPONS & PROMOTIONS
// ============================================================================

export async function listPromotions(): Promise<PromotionRecord[]> {
  if (dbMode === 'mysql') {
    const [rows] = await getMySqlPool().execute<RowDataPacket[]>(`SELECT * FROM promotions ORDER BY created_at DESC`);
    return rows.map((r) => ({ ...(r as unknown as PromotionRecord), discount_value: Number(r.discount_value), min_purchase: Number(r.min_purchase), is_active: Boolean(r.is_active) }));
  }
  return [...state().promotions].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
}

export async function listCoupons(): Promise<CouponRecord[]> {
  if (dbMode === 'mysql') {
    const [rows] = await getMySqlPool().execute<RowDataPacket[]>(`SELECT * FROM coupons ORDER BY created_at DESC`);
    return rows.map((r) => ({
      ...(r as unknown as CouponRecord),
      discount_value: Number(r.discount_value),
      min_purchase: Number(r.min_purchase),
      max_discount: r.max_discount !== null ? Number(r.max_discount) : null,
      is_active: Boolean(r.is_active),
    }));
  }
  return [...state().coupons].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
}

export async function validateCoupon(code: string, subtotal: number): Promise<{ valid: boolean; coupon?: CouponRecord; discount?: number; error?: string }> {
  const cleanCode = code.trim().toUpperCase();
  if (!cleanCode) return { valid: false, error: 'Please enter a coupon code.' };
  const all = await listCoupons();
  const coupon = all.find((c) => c.code.toUpperCase() === cleanCode);
  if (!coupon || !coupon.is_active) return { valid: false, error: 'Coupon code is invalid or inactive.' };

  const nowMs = Date.now();
  if (new Date(coupon.start_date).getTime() > nowMs || new Date(coupon.end_date).getTime() < nowMs) {
    return { valid: false, error: 'This coupon has expired or is not yet active.' };
  }
  if (coupon.usage_limit !== null && coupon.used_count >= coupon.usage_limit) {
    return { valid: false, error: 'This coupon has reached its usage limit.' };
  }
  if (subtotal < coupon.min_purchase) {
    return { valid: false, error: `Minimum order of Rp${Math.round(coupon.min_purchase).toLocaleString('id-ID')} required.` };
  }

  let discount = coupon.discount_type === 'percentage'
    ? (subtotal * coupon.discount_value) / 100
    : coupon.discount_value;
  if (coupon.max_discount !== null && coupon.max_discount > 0) {
    discount = Math.min(discount, coupon.max_discount);
  }
  discount = Math.min(subtotal, Math.round(discount));
  return { valid: true, coupon, discount };
}

export async function upsertCoupon(data: Partial<CouponRecord> & { code: string; name: string }, id?: number): Promise<CouponRecord> {
  const now = new Date().toISOString();
  const normalizedCode = data.code.trim().toUpperCase();
  if (dbMode === 'mysql') {
    const pool = getMySqlPool();
    if (id) {
      await pool.execute(
        `UPDATE coupons SET name = ?, code = ?, discount_type = ?, discount_value = ?, min_purchase = ?, max_discount = ?, usage_limit = ?, start_date = ?, end_date = ?, is_active = ?, updated_at = NOW() WHERE id = ?`,
        [data.name.trim(), normalizedCode, data.discount_type || 'percentage', Number(data.discount_value || 0), Number(data.min_purchase || 0), data.max_discount ?? null, data.usage_limit ?? null, data.start_date ?? now, data.end_date ?? now, data.is_active ? 1 : 0, id]
      );
      const [rows] = await pool.execute<RowDataPacket[]>(`SELECT * FROM coupons WHERE id = ?`, [id]);
      return rows[0] as unknown as CouponRecord;
    }
    const [res] = await pool.execute<ResultSetHeader>(
      `INSERT INTO coupons (name, code, discount_type, discount_value, min_purchase, max_discount, usage_limit, start_date, end_date, is_active) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [data.name.trim(), normalizedCode, data.discount_type || 'percentage', Number(data.discount_value || 0), Number(data.min_purchase || 0), data.max_discount ?? null, data.usage_limit ?? null, data.start_date ?? now, data.end_date ?? now, data.is_active !== false ? 1 : 0]
    );
    const [rows] = await pool.execute<RowDataPacket[]>(`SELECT * FROM coupons WHERE id = ?`, [res.insertId]);
    return rows[0] as unknown as CouponRecord;
  }
  const s = state();
  if (id) {
    const c = s.coupons.find((x) => x.id === id);
    if (!c) throw new Error('Coupon not found.');
    Object.assign(c, {
      name: data.name.trim(),
      code: normalizedCode,
      discount_type: data.discount_type || c.discount_type,
      discount_value: Number(data.discount_value ?? c.discount_value),
      min_purchase: Number(data.min_purchase ?? c.min_purchase),
      max_discount: data.max_discount !== undefined ? (data.max_discount ? Number(data.max_discount) : null) : c.max_discount,
      usage_limit: data.usage_limit !== undefined ? (data.usage_limit ? Number(data.usage_limit) : null) : c.usage_limit,
      start_date: data.start_date || c.start_date,
      end_date: data.end_date || c.end_date,
      is_active: data.is_active !== undefined ? Boolean(data.is_active) : c.is_active,
      updated_at: now,
    });
    persistEmbedded();
    return c;
  }
  if (s.coupons.some((x) => x.code.toUpperCase() === normalizedCode)) {
    throw new Error('Coupon code already exists.');
  }
  const rec: CouponRecord = {
    id: nextId('coupons'),
    promotion_id: null,
    name: data.name.trim(),
    code: normalizedCode,
    discount_type: data.discount_type || 'percentage',
    discount_value: Number(data.discount_value || 0),
    min_purchase: Number(data.min_purchase || 0),
    max_discount: data.max_discount ? Number(data.max_discount) : null,
    usage_limit: data.usage_limit ? Number(data.usage_limit) : null,
    used_count: 0,
    start_date: data.start_date || now,
    end_date: data.end_date || new Date(Date.now() + 30 * 86400000).toISOString(),
    is_active: data.is_active !== false,
    created_at: now,
    updated_at: now,
  };
  s.coupons.unshift(rec);
  persistEmbedded();
  return rec;
}

export async function deleteCoupon(id: number): Promise<boolean> {
  if (dbMode === 'mysql') {
    const [res] = await getMySqlPool().execute<ResultSetHeader>(`DELETE FROM coupons WHERE id = ?`, [id]);
    return res.affectedRows > 0;
  }
  const s = state();
  const idx = s.coupons.findIndex((x) => x.id === id);
  if (idx === -1) return false;
  s.coupons.splice(idx, 1);
  persistEmbedded();
  return true;
}

// ============================================================================
// ORDERS (Server-side recalculation + transactional stock deduction!)
// ============================================================================

export async function getStoreSettings(): Promise<StoreSettingsMap> {
  if (dbMode === 'mysql') {
    const [rows] = await getMySqlPool().execute<RowDataPacket[]>(`SELECT setting_key, setting_value FROM store_settings`);
    const map: StoreSettingsMap = {};
    rows.forEach((r) => { map[String(r.setting_key)] = String(r.setting_value ?? ''); });
    return map;
  }
  return { ...state().store_settings };
}

export async function updateStoreSettings(entries: StoreSettingsMap): Promise<StoreSettingsMap> {
  if (dbMode === 'mysql') {
    const pool = getMySqlPool();
    for (const [key, val] of Object.entries(entries)) {
      await pool.execute(
        `INSERT INTO store_settings (setting_key, setting_value) VALUES (?, ?)
         ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value), updated_at = NOW()`,
        [key, String(val ?? '')]
      );
    }
    return getStoreSettings();
  }
  const s = state();
  for (const [k, v] of Object.entries(entries)) {
    s.store_settings[k] = String(v ?? '');
  }
  persistEmbedded();
  return { ...s.store_settings };
}

export async function listBanners(placement?: 'hero' | 'promo_strip', activeOnly = true): Promise<BannerRecord[]> {
  if (dbMode === 'mysql') {
    const clauses: string[] = [];
    const params: Array<string | number | boolean | null> = [];
    if (placement) { clauses.push('placement = ?'); params.push(placement); }
    if (activeOnly) clauses.push('is_active = 1');
    const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
    const [rows] = await getMySqlPool().execute<RowDataPacket[]>(`SELECT * FROM banners ${where} ORDER BY sort_order ASC, id ASC`, params);
    return rows.map((r) => ({ ...(r as unknown as BannerRecord), is_active: Boolean(r.is_active) }));
  }
  return state().banners
    .filter((b) => (!placement || b.placement === placement) && (!activeOnly || b.is_active))
    .sort((a, b) => a.sort_order - b.sort_order || a.id - b.id);
}

export async function upsertBanner(data: Partial<BannerRecord> & { title: string }, id?: number): Promise<BannerRecord> {
  const now = new Date().toISOString();
  if (dbMode === 'mysql') {
    const pool = getMySqlPool();
    if (id) {
      await pool.execute(
        `UPDATE banners SET title = ?, subtitle = ?, image_url = ?, cta_primary_label = ?, cta_primary_url = ?, cta_secondary_label = ?, cta_secondary_url = ?, placement = ?, sort_order = ?, is_active = ?, updated_at = NOW() WHERE id = ?`,
        [data.title, data.subtitle || null, safeUrl(data.image_url), data.cta_primary_label || null, safeUrl(data.cta_primary_url), data.cta_secondary_label || null, safeUrl(data.cta_secondary_url), data.placement || 'hero', Number(data.sort_order || 1), data.is_active !== false ? 1 : 0, id]
      );
      const [rows] = await pool.execute<RowDataPacket[]>(`SELECT * FROM banners WHERE id = ?`, [id]);
      return rows[0] as unknown as BannerRecord;
    }
    const [res] = await pool.execute<ResultSetHeader>(
      `INSERT INTO banners (title, subtitle, image_url, cta_primary_label, cta_primary_url, cta_secondary_label, cta_secondary_url, placement, sort_order, is_active) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [data.title, data.subtitle || null, safeUrl(data.image_url), data.cta_primary_label || null, safeUrl(data.cta_primary_url), data.cta_secondary_label || null, safeUrl(data.cta_secondary_url), data.placement || 'hero', Number(data.sort_order || 1), data.is_active !== false ? 1 : 0]
    );
    const [rows] = await pool.execute<RowDataPacket[]>(`SELECT * FROM banners WHERE id = ?`, [res.insertId]);
    return rows[0] as unknown as BannerRecord;
  }
  const s = state();
  if (id) {
    const b = s.banners.find((x) => x.id === id);
    if (!b) throw new Error('Banner not found.');
    Object.assign(b, {
      title: data.title,
      subtitle: data.subtitle ?? b.subtitle,
      image_url: data.image_url !== undefined ? safeUrl(data.image_url) : b.image_url,
      cta_primary_label: data.cta_primary_label ?? b.cta_primary_label,
      cta_primary_url: data.cta_primary_url !== undefined ? safeUrl(data.cta_primary_url) : b.cta_primary_url,
      cta_secondary_label: data.cta_secondary_label ?? b.cta_secondary_label,
      cta_secondary_url: data.cta_secondary_url !== undefined ? safeUrl(data.cta_secondary_url) : b.cta_secondary_url,
      placement: data.placement || b.placement,
      sort_order: Number(data.sort_order ?? b.sort_order),
      is_active: data.is_active !== undefined ? Boolean(data.is_active) : b.is_active,
      updated_at: now,
    });
    persistEmbedded();
    return b;
  }
  const rec: BannerRecord = {
    id: nextId('banners'),
    title: data.title,
    subtitle: data.subtitle || null,
    image_url: safeUrl(data.image_url),
    cta_primary_label: data.cta_primary_label || null,
    cta_primary_url: safeUrl(data.cta_primary_url),
    cta_secondary_label: data.cta_secondary_label || null,
    cta_secondary_url: safeUrl(data.cta_secondary_url),
    placement: data.placement || 'hero',
    sort_order: Number(data.sort_order ?? s.banners.length + 1),
    is_active: data.is_active !== false,
    created_at: now,
    updated_at: now,
  };
  s.banners.push(rec);
  persistEmbedded();
  return rec;
}

export async function createOrder(input: {
  user_id: number | null;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  shipping_address: string;
  shipping_province: string;
  shipping_city: string;
  shipping_district: string;
  shipping_postal_code: string;
  notes?: string | null;
  payment_method: PaymentMethod;
  coupon_code?: string | null;
  items: Array<{ product_id: number; quantity: number }>;
}): Promise<OrderRecord> {
  if (!input.items.length) throw new Error('Your order must contain at least one item.');
  const settings = await getStoreSettings();
  const baseShipping = Number(settings.shipping_cost || 25000);
  const freeShippingMin = Number(settings.free_shipping_min || 300000);

  const paymentInstructions =
    input.payment_method === 'bank_transfer'
      ? settings.bank_account_info || 'Transfer to our official UrbanMart bank account.'
      : input.payment_method === 'ewallet'
      ? settings.ewallet_info || 'Send payment via official UrbanMart e-wallet.'
      : 'Pay the exact order total in cash to the courier upon delivery.';

  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const randPart = String(Math.floor(1000 + Math.random() * 9000));
  const orderNumber = `UM-${datePart}-${randPart}`;

  if (dbMode === 'mysql') {
    const conn = await getMySqlPool().getConnection();
    try {
      await conn.beginTransaction();
      let subtotal = 0;
      const lineItems: Array<{ product_id: number; product_name: string; product_sku: string; product_image: string | null; unit_price: number; quantity: number; line_total: number; stockBefore: number }> = [];

      for (const reqItem of input.items) {
        const qty = Math.floor(Number(reqItem.quantity));
        if (qty < 1) throw new Error('Quantity must be at least 1.');
        const [pRows] = await conn.execute<RowDataPacket[]>(`SELECT * FROM products WHERE id = ? FOR UPDATE`, [reqItem.product_id]);
        const p = pRows[0];
        if (!p || p.status !== 'active') throw new Error(`Product #${reqItem.product_id} is unavailable.`);
        if (Number(p.stock) < qty) throw new Error(`Insufficient stock for ${p.name}. Available: ${p.stock}.`);

        const unitPrice = p.discount_price !== null && Number(p.discount_price) > 0 && Number(p.discount_price) < Number(p.regular_price)
          ? Number(p.discount_price)
          : Number(p.regular_price);
        const lineTotal = unitPrice * qty;
        subtotal += lineTotal;
        lineItems.push({
          product_id: Number(p.id),
          product_name: String(p.name),
          product_sku: String(p.sku),
          product_image: p.primary_image || null,
          unit_price: unitPrice,
          quantity: qty,
          line_total: lineTotal,
          stockBefore: Number(p.stock),
        });
      }

      let couponId: number | null = null;
      let couponCode: string | null = null;
      let discountAmount = 0;
      if (input.coupon_code?.trim()) {
        const check = await validateCoupon(input.coupon_code, subtotal);
        if (!check.valid || !check.coupon) throw new Error(check.error || 'Invalid coupon.');
        couponId = check.coupon.id;
        couponCode = check.coupon.code;
        discountAmount = check.discount || 0;
        await conn.execute(`UPDATE coupons SET used_count = used_count + 1 WHERE id = ?`, [couponId]);
      }

      const shippingCost = subtotal >= freeShippingMin ? 0 : baseShipping;
      const grandTotal = Math.max(0, subtotal + shippingCost - discountAmount);

      const [orderRes] = await conn.execute<ResultSetHeader>(
        `INSERT INTO orders (order_number, user_id, coupon_id, coupon_code, customer_name, customer_email, customer_phone,
          shipping_address, shipping_province, shipping_city, shipping_district, shipping_postal_code, notes,
          subtotal, shipping_cost, discount_amount, grand_total, payment_method, payment_status, order_status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'unpaid', 'pending')`,
        [orderNumber, input.user_id, couponId, couponCode, input.customer_name, input.customer_email, input.customer_phone,
          input.shipping_address, input.shipping_province, input.shipping_city, input.shipping_district, input.shipping_postal_code, input.notes || null,
          subtotal, shippingCost, discountAmount, grandTotal, input.payment_method]
      );
      const orderId = orderRes.insertId;

      for (const li of lineItems) {
        await conn.execute(
          `INSERT INTO order_items (order_id, product_id, product_name, product_sku, product_image, unit_price, quantity, line_total)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [orderId, li.product_id, li.product_name, li.product_sku, li.product_image, li.unit_price, li.quantity, li.line_total]
        );
        await conn.execute(
          `UPDATE products SET stock = stock - ?, sold_count = sold_count + ?, updated_at = NOW() WHERE id = ?`,
          [li.quantity, li.quantity, li.product_id]
        );
        await conn.execute(
          `INSERT INTO inventory_logs (product_id, user_id, movement_type, quantity_change, stock_before, stock_after, reference, notes)
           VALUES (?, ?, 'sale', ?, ?, ?, ?, 'Order checkout stock deduction')`,
          [li.product_id, input.user_id, -li.quantity, li.stockBefore, li.stockBefore - li.quantity, orderNumber]
        );
      }

      await conn.execute(
        `INSERT INTO payments (order_id, method, amount, status, instructions) VALUES (?, ?, ?, 'unpaid', ?)`,
        [orderId, input.payment_method, grandTotal, paymentInstructions]
      );

      if (input.user_id) {
        await conn.execute(`DELETE ci FROM cart_items ci JOIN carts ct ON ct.id = ci.cart_id WHERE ct.user_id = ?`, [input.user_id]);
      }

      await conn.commit();
      return (await findOrderByIdOrNumber(orderId))!;
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  }

  // Atomic in-process transaction for embedded store
  const s = state();
  let subtotal = 0;
  const resolvedItems: Array<{ p: ProductRecord; qty: number; unitPrice: number; lineTotal: number }> = [];

  // Deduplicate requested items by product_id
  const qtyMap = new Map<number, number>();
  for (const raw of input.items) {
    const qty = Math.floor(Number(raw.quantity));
    if (qty < 1) throw new Error('Quantity must be at least 1.');
    qtyMap.set(Number(raw.product_id), (qtyMap.get(Number(raw.product_id)) || 0) + qty);
  }

  for (const [productId, qty] of qtyMap.entries()) {
    const p = s.products.find((x) => x.id === productId);
    if (!p || p.status !== 'active') throw new Error(`Selected product (#${productId}) is no longer available.`);
    if (p.stock < qty) throw new Error(`Insufficient stock for ${p.name}. Available: ${p.stock}.`);
    const unitPrice = effectivePrice(p);
    const lineTotal = unitPrice * qty;
    subtotal += lineTotal;
    resolvedItems.push({ p, qty, unitPrice, lineTotal });
  }

  let couponId: number | null = null;
  let couponCode: string | null = null;
  let discountAmount = 0;
  if (input.coupon_code?.trim()) {
    const check = await validateCoupon(input.coupon_code, subtotal);
    if (!check.valid || !check.coupon) throw new Error(check.error || 'Invalid coupon.');
    couponId = check.coupon.id;
    couponCode = check.coupon.code;
    discountAmount = check.discount || 0;
  }

  const shippingCost = subtotal >= freeShippingMin ? 0 : baseShipping;
  const grandTotal = Math.max(0, subtotal + shippingCost - discountAmount);
  const now = new Date().toISOString();
  const orderId = nextId('orders');

  const items: OrderItemRecord[] = resolvedItems.map(({ p, qty, unitPrice, lineTotal }) => {
    const stockBefore = p.stock;
    p.stock -= qty;
    p.sold_count += qty;
    p.updated_at = now;
    s.inventory_logs.unshift({
      id: nextId('inventory_logs'),
      product_id: p.id,
      user_id: input.user_id,
      movement_type: 'sale',
      quantity_change: -qty,
      stock_before: stockBefore,
      stock_after: p.stock,
      reference: orderNumber,
      notes: 'Order checkout stock deduction',
      created_at: now,
    });
    return {
      id: nextId('order_items'),
      order_id: orderId,
      product_id: p.id,
      product_name: p.name,
      product_sku: p.sku,
      product_image: p.primary_image,
      unit_price: unitPrice,
      quantity: qty,
      line_total: lineTotal,
    };
  });

  if (couponId) {
    const c = s.coupons.find((x) => x.id === couponId);
    if (c) c.used_count += 1;
  }

  const order: OrderRecord = {
    id: orderId,
    order_number: orderNumber,
    user_id: input.user_id,
    coupon_id: couponId,
    coupon_code: couponCode,
    customer_name: input.customer_name.trim(),
    customer_email: input.customer_email.trim().toLowerCase(),
    customer_phone: input.customer_phone.trim(),
    shipping_address: input.shipping_address.trim(),
    shipping_province: input.shipping_province.trim(),
    shipping_city: input.shipping_city.trim(),
    shipping_district: input.shipping_district.trim(),
    shipping_postal_code: input.shipping_postal_code.trim(),
    notes: input.notes?.trim() || null,
    subtotal,
    shipping_cost: shippingCost,
    discount_amount: discountAmount,
    grand_total: grandTotal,
    payment_method: input.payment_method,
    payment_status: 'unpaid',
    order_status: 'pending',
    shipping_courier: null,
    tracking_number: null,
    stock_restored: false,
    items,
    payment: {
      id: nextId('payments'),
      order_id: orderId,
      method: input.payment_method,
      amount: grandTotal,
      status: 'unpaid',
      reference_code: null,
      instructions: paymentInstructions,
      paid_at: null,
      created_at: now,
    },
    created_at: now,
    updated_at: now,
  };

  s.orders.unshift(order);
  if (input.user_id) {
    s.cart_items = s.cart_items.filter((c) => c.user_id !== input.user_id);
  }
  persistEmbedded();
  return order;
}

export async function listOrders(filters?: { userId?: number; status?: string; search?: string; dateFrom?: string; dateTo?: string }): Promise<OrderRecord[]> {
  if (dbMode === 'mysql') {
    const clauses: string[] = [];
    const params: Array<string | number | boolean | null> = [];
    if (filters?.userId) { clauses.push('user_id = ?'); params.push(filters.userId); }
    if (filters?.status && filters.status !== 'all') { clauses.push('order_status = ?'); params.push(filters.status); }
    if (filters?.search?.trim()) {
      const like = `%${filters.search.trim()}%`;
      clauses.push('(order_number LIKE ? OR customer_name LIKE ? OR customer_email LIKE ?)');
      params.push(like, like, like);
    }
    if (filters?.dateFrom) { clauses.push('DATE(created_at) >= ?'); params.push(filters.dateFrom); }
    if (filters?.dateTo) { clauses.push('DATE(created_at) <= ?'); params.push(filters.dateTo); }
    const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
    const pool = getMySqlPool();
    const [rows] = await pool.execute<RowDataPacket[]>(`SELECT * FROM orders ${where} ORDER BY created_at DESC`, params);
    const out: OrderRecord[] = [];
    for (const r of rows) {
      const [items] = await pool.execute<RowDataPacket[]>(`SELECT * FROM order_items WHERE order_id = ?`, [r.id]);
      const [pays] = await pool.execute<RowDataPacket[]>(`SELECT * FROM payments WHERE order_id = ? LIMIT 1`, [r.id]);
      out.push({
        ...(r as unknown as OrderRecord),
        subtotal: Number(r.subtotal),
        shipping_cost: Number(r.shipping_cost),
        discount_amount: Number(r.discount_amount),
        grand_total: Number(r.grand_total),
        stock_restored: Boolean(r.stock_restored),
        items: items.map((it) => ({ ...(it as unknown as OrderItemRecord), unit_price: Number(it.unit_price), line_total: Number(it.line_total) })),
        payment: pays[0] ? { ...(pays[0] as unknown as NonNullable<OrderRecord['payment']>), amount: Number(pays[0].amount) } : null,
      });
    }
    return out;
  }

  let list = [...state().orders];
  if (filters?.userId) list = list.filter((o) => o.user_id === filters.userId);
  if (filters?.status && filters.status !== 'all') list = list.filter((o) => o.order_status === filters.status);
  if (filters?.search?.trim()) {
    const t = filters.search.toLowerCase().trim();
    list = list.filter(
      (o) =>
        o.order_number.toLowerCase().includes(t) ||
        o.customer_name.toLowerCase().includes(t) ||
        o.customer_email.toLowerCase().includes(t)
    );
  }
  if (filters?.dateFrom) list = list.filter((o) => o.created_at.slice(0, 10) >= filters.dateFrom!);
  if (filters?.dateTo) list = list.filter((o) => o.created_at.slice(0, 10) <= filters.dateTo!);
  return list.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
}

export async function findOrderByIdOrNumber(idOrNumber: string | number): Promise<OrderRecord | null> {
  const key = String(idOrNumber).trim();
  const isNumeric = /^\d+$/.test(key);
  if (dbMode === 'mysql') {
    const pool = getMySqlPool();
    const [rows] = await pool.execute<RowDataPacket[]>(
      `SELECT * FROM orders WHERE ${isNumeric ? 'id = ?' : 'order_number = ?'} LIMIT 1`,
      [isNumeric ? Number(key) : key]
    );
    if (!rows[0]) return null;
    const r = rows[0];
    const [items] = await pool.execute<RowDataPacket[]>(`SELECT * FROM order_items WHERE order_id = ?`, [r.id]);
    const [pays] = await pool.execute<RowDataPacket[]>(`SELECT * FROM payments WHERE order_id = ? LIMIT 1`, [r.id]);
    return {
      ...(r as unknown as OrderRecord),
      subtotal: Number(r.subtotal),
      shipping_cost: Number(r.shipping_cost),
      discount_amount: Number(r.discount_amount),
      grand_total: Number(r.grand_total),
      stock_restored: Boolean(r.stock_restored),
      items: items.map((it) => ({ ...(it as unknown as OrderItemRecord), unit_price: Number(it.unit_price), line_total: Number(it.line_total) })),
      payment: pays[0] ? { ...(pays[0] as unknown as NonNullable<OrderRecord['payment']>), amount: Number(pays[0].amount) } : null,
    };
  }
  const s = state();
  return (isNumeric ? s.orders.find((o) => o.id === Number(key)) : s.orders.find((o) => o.order_number === key)) || null;
}

export async function updateOrderStatus(
  orderId: number,
  data: { order_status?: OrderStatus; payment_status?: PaymentStatus; shipping_courier?: string | null; tracking_number?: string | null },
  actorId: number
): Promise<OrderRecord | null> {
  if (dbMode === 'mysql') {
    const conn = await getMySqlPool().getConnection();
    try {
      await conn.beginTransaction();
      const [rows] = await conn.execute<RowDataPacket[]>(`SELECT * FROM orders WHERE id = ? FOR UPDATE`, [orderId]);
      if (!rows[0]) { await conn.rollback(); return null; }
      const existing = rows[0];
      const nextOrderStatus = (data.order_status ?? existing.order_status) as OrderStatus;
      const nextPaymentStatus = (data.payment_status ?? existing.payment_status) as PaymentStatus;
      let restored = Boolean(existing.stock_restored);

      // Idempotent stock restore when transitioning into cancelled state
      if (nextOrderStatus === 'cancelled' && !restored) {
        const [items] = await conn.execute<RowDataPacket[]>(`SELECT * FROM order_items WHERE order_id = ?`, [orderId]);
        for (const it of items) {
          if (!it.product_id) continue;
          const [pRows] = await conn.execute<RowDataPacket[]>(`SELECT stock FROM products WHERE id = ? FOR UPDATE`, [it.product_id]);
          if (pRows[0]) {
            const before = Number(pRows[0].stock);
            const after = before + Number(it.quantity);
            await conn.execute(`UPDATE products SET stock = ?, sold_count = GREATEST(0, sold_count - ?) WHERE id = ?`, [after, it.quantity, it.product_id]);
            await conn.execute(
              `INSERT INTO inventory_logs (product_id, user_id, movement_type, quantity_change, stock_before, stock_after, reference, notes)
               VALUES (?, ?, 'cancel_restore', ?, ?, ?, ?, 'Stock restored on order cancellation')`,
              [it.product_id, actorId, Number(it.quantity), before, after, existing.order_number]
            );
          }
        }
        restored = true;
      }

      await conn.execute(
        `UPDATE orders SET order_status = ?, payment_status = ?, shipping_courier = ?, tracking_number = ?, stock_restored = ?, updated_at = NOW() WHERE id = ?`,
        [nextOrderStatus, nextPaymentStatus, data.shipping_courier !== undefined ? data.shipping_courier : existing.shipping_courier, data.tracking_number !== undefined ? data.tracking_number : existing.tracking_number, restored ? 1 : 0, orderId]
      );
      await conn.execute(
        `UPDATE payments SET status = ?, paid_at = CASE WHEN ? = 'paid' AND paid_at IS NULL THEN NOW() ELSE paid_at END WHERE order_id = ?`,
        [nextPaymentStatus, nextPaymentStatus, orderId]
      );
      await conn.commit();
      return findOrderByIdOrNumber(orderId);
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  }

  const s = state();
  const order = s.orders.find((o) => o.id === orderId);
  if (!order) return null;
  const now = new Date().toISOString();
  if (data.order_status) order.order_status = data.order_status;
  if (data.payment_status) order.payment_status = data.payment_status;
  if (data.shipping_courier !== undefined) order.shipping_courier = data.shipping_courier?.trim() || null;
  if (data.tracking_number !== undefined) order.tracking_number = data.tracking_number?.trim() || null;

  if (order.payment && data.payment_status) {
    order.payment.status = data.payment_status;
    if (data.payment_status === 'paid' && !order.payment.paid_at) {
      order.payment.paid_at = now;
    }
  }

  // Safely restore stock ONCE if order transitions to cancelled
  if (order.order_status === 'cancelled' && !order.stock_restored) {
    for (const item of order.items) {
      if (!item.product_id) continue;
      const p = s.products.find((x) => x.id === item.product_id);
      if (p) {
        const before = p.stock;
        p.stock += item.quantity;
        p.sold_count = Math.max(0, p.sold_count - item.quantity);
        p.updated_at = now;
        s.inventory_logs.unshift({
          id: nextId('inventory_logs'),
          product_id: p.id,
          user_id: actorId,
          movement_type: 'cancel_restore',
          quantity_change: item.quantity,
          stock_before: before,
          stock_after: p.stock,
          reference: order.order_number,
          notes: 'Stock restored on order cancellation',
          created_at: now,
        });
      }
    }
    order.stock_restored = true;
  }

  order.updated_at = now;
  persistEmbedded();
  return order;
}

// ============================================================================
// INVENTORY & CUSTOMERS & DASHBOARD ANALYTICS
// ============================================================================

export async function listInventoryLogs(limit = 100): Promise<InventoryLogRecord[]> {
  if (dbMode === 'mysql') {
    const [rows] = await getMySqlPool().execute<RowDataPacket[]>(
      `SELECT l.*, p.name AS product_name, p.sku AS product_sku, u.full_name AS actor_name
       FROM inventory_logs l
       JOIN products p ON p.id = l.product_id
       LEFT JOIN users u ON u.id = l.user_id
       ORDER BY l.created_at DESC LIMIT ?`,
      [limit]
    );
    return rows as unknown as InventoryLogRecord[];
  }
  const s = state();
  return s.inventory_logs.slice(0, limit).map((l) => {
    const p = s.products.find((x) => x.id === l.product_id);
    const u = l.user_id ? s.users.find((x) => x.id === l.user_id) : null;
    return {
      ...l,
      product_name: p?.name || 'Archived product',
      product_sku: p?.sku || '-',
      actor_name: u?.full_name || 'System',
    };
  });
}

export async function adjustInventory(data: {
  product_id: number;
  movement_type: InventoryMovementType;
  quantity: number;
  reference?: string | null;
  notes?: string | null;
  actor_id: number;
}): Promise<{ product: ProductRecord; log: InventoryLogRecord }> {
  const qty = Math.abs(Math.floor(Number(data.quantity)));
  if (data.movement_type !== 'adjustment' && qty < 1) {
    throw new Error('Quantity must be at least 1.');
  }

  if (dbMode === 'mysql') {
    const conn = await getMySqlPool().getConnection();
    try {
      await conn.beginTransaction();
      const [rows] = await conn.execute<RowDataPacket[]>(`SELECT * FROM products WHERE id = ? FOR UPDATE`, [data.product_id]);
      if (!rows[0]) throw new Error('Product not found.');
      const before = Number(rows[0].stock);
      let after = before;
      let delta = 0;
      if (data.movement_type === 'in') {
        after = before + qty;
        delta = qty;
      } else if (data.movement_type === 'out') {
        after = Math.max(0, before - qty);
        delta = after - before;
      } else {
        after = Math.max(0, Math.floor(Number(data.quantity)));
        delta = after - before;
      }
      await conn.execute(`UPDATE products SET stock = ?, updated_at = NOW() WHERE id = ?`, [after, data.product_id]);
      const [res] = await conn.execute<ResultSetHeader>(
        `INSERT INTO inventory_logs (product_id, user_id, movement_type, quantity_change, stock_before, stock_after, reference, notes)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [data.product_id, data.actor_id, data.movement_type, delta, before, after, data.reference || 'MANUAL', data.notes || null]
      );
      await conn.commit();
      const product = (await findProductByIdOrSlug(data.product_id))!;
      const [logRows] = await getMySqlPool().execute<RowDataPacket[]>(`SELECT * FROM inventory_logs WHERE id = ?`, [res.insertId]);
      return { product, log: logRows[0] as unknown as InventoryLogRecord };
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  }

  const s = state();
  const p = s.products.find((x) => x.id === data.product_id);
  if (!p) throw new Error('Product not found.');
  const before = p.stock;
  let after = before;
  let delta = 0;
  if (data.movement_type === 'in') {
    after = before + qty;
    delta = qty;
  } else if (data.movement_type === 'out') {
    after = Math.max(0, before - qty);
    delta = after - before;
  } else {
    after = Math.max(0, Math.floor(Number(data.quantity)));
    delta = after - before;
  }
  const now = new Date().toISOString();
  p.stock = after;
  p.updated_at = now;
  const log: InventoryLogRecord = {
    id: nextId('inventory_logs'),
    product_id: p.id,
    product_name: p.name,
    product_sku: p.sku,
    user_id: data.actor_id,
    actor_name: s.users.find((u) => u.id === data.actor_id)?.full_name || 'Admin',
    movement_type: data.movement_type,
    quantity_change: delta,
    stock_before: before,
    stock_after: after,
    reference: data.reference || 'MANUAL',
    notes: data.notes || null,
    created_at: now,
  };
  s.inventory_logs.unshift(log);
  persistEmbedded();
  return { product: hydrateProduct(p, s), log };
}

export async function listCustomersWithStats(search?: string) {
  const orders = await listOrders();
  let users: UserRecord[] = [];
  if (dbMode === 'mysql') {
    const [rows] = await getMySqlPool().execute<RowDataPacket[]>(
      `SELECT u.*, r.name AS role FROM users u JOIN roles r ON r.id = u.role_id WHERE r.name = 'customer' ORDER BY u.created_at DESC`
    );
    users = rows as unknown as UserRecord[];
  } else {
    users = state().users.filter((u) => u.role === 'customer');
  }
  if (search?.trim()) {
    const t = search.toLowerCase().trim();
    users = users.filter((u) => u.full_name.toLowerCase().includes(t) || u.email.toLowerCase().includes(t) || (u.phone || '').includes(t));
  }
  return users.map((u) => {
    const uOrders = orders.filter((o) => o.user_id === u.id || o.customer_email.toLowerCase() === u.email.toLowerCase());
    const spend = uOrders.filter((o) => o.order_status !== 'cancelled').reduce((acc, o) => acc + Number(o.grand_total), 0);
    return {
      ...sanitizeUser(u),
      total_orders: uOrders.length,
      total_spend: spend,
      last_order_at: uOrders[0]?.created_at || null,
    };
  });
}

export async function getDashboardAnalytics(range: 'today' | '7d' | '30d' | 'year' = '30d') {
  const [productsRes, orders, customers, categories] = await Promise.all([
    queryProducts({ status: 'all', limit: 200 }),
    listOrders(),
    listCustomersWithStats(),
    listCategories(true),
  ]);
  const products = productsRes.items;
  const activeProducts = products.filter((p) => p.status !== 'archived');

  const now = Date.now();
  const rangeStartMs =
    range === 'today'
      ? new Date().setHours(0, 0, 0, 0)
      : range === '7d'
      ? now - 7 * 86400000
      : range === 'year'
      ? now - 365 * 86400000
      : now - 30 * 86400000;

  const validOrders = orders.filter((o) => o.order_status !== 'cancelled');
  const rangeOrders = validOrders.filter((o) => new Date(o.created_at).getTime() >= rangeStartMs);

  const totalRevenue = rangeOrders.reduce((acc, o) => acc + Number(o.grand_total), 0);
  const allTimeRevenue = validOrders.reduce((acc, o) => acc + Number(o.grand_total), 0);
  const pendingOrders = orders.filter((o) => o.order_status === 'pending').length;
  const lowStockProducts = activeProducts.filter((p) => p.stock <= p.low_stock_threshold).sort((a, b) => a.stock - b.stock);

  // Build real revenue time series from actual orders
  const seriesMap = new Map<string, { label: string; revenue: number; orders: number }>();
  const buckets = range === 'today' ? 8 : range === '7d' ? 7 : range === 'year' ? 12 : 10;
  for (let i = buckets - 1; i >= 0; i--) {
    let key = '';
    let label = '';
    if (range === 'year') {
      const d = new Date();
      d.setMonth(d.getMonth() - i);
      key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      label = d.toLocaleDateString('en-US', { month: 'short' });
    } else if (range === 'today') {
      const hr = Math.max(0, new Date().getHours() - i * 3);
      key = `h-${String(hr).padStart(2, '0')}`;
      label = `${String(hr).padStart(2, '0')}:00`;
    } else {
      const step = range === '7d' ? i : i * 3;
      const d = new Date(now - step * 86400000);
      key = d.toISOString().slice(0, 10);
      label = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    }
    seriesMap.set(key, { label, revenue: 0, orders: 0 });
  }

  for (const o of rangeOrders) {
    const dt = new Date(o.created_at);
    let targetKey = '';
    if (range === 'year') {
      targetKey = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
    } else if (range === 'today') {
      const keys = Array.from(seriesMap.keys());
      targetKey = keys[keys.length - 1];
    } else if (range === '7d') {
      targetKey = dt.toISOString().slice(0, 10);
    } else {
      // Snap to nearest 3-day bucket key
      const keys = Array.from(seriesMap.keys());
      const dateStr = dt.toISOString().slice(0, 10);
      targetKey = keys.reduce((best, k) => (k <= dateStr ? k : best), keys[0]);
    }
    const bucket = seriesMap.get(targetKey);
    if (bucket) {
      bucket.revenue += Number(o.grand_total);
      bucket.orders += 1;
    }
  }

  const revenueSeries = Array.from(seriesMap.values());

  const statusCounts: Record<string, number> = {
    pending: 0,
    paid: 0,
    processing: 0,
    shipped: 0,
    completed: 0,
    cancelled: 0,
  };
  for (const o of orders) {
    statusCounts[o.order_status] = (statusCounts[o.order_status] || 0) + 1;
  }
  const orderStatusDistribution = Object.entries(statusCounts)
    .filter(([, count]) => count > 0)
    .map(([status, count]) => ({ status, count }));

  const bestSellingProducts = [...activeProducts]
    .sort((a, b) => b.sold_count - a.sold_count)
    .slice(0, 6)
    .map((p) => ({
      id: p.id,
      name: p.name.length > 22 ? `${p.name.slice(0, 22)}...` : p.name,
      full_name: p.name,
      sold: p.sold_count,
      revenue: p.sold_count * effectivePrice(p),
      stock: p.stock,
    }));

  const categoryRevenueMap = new Map<string, number>();
  for (const o of validOrders) {
    for (const it of o.items) {
      const prod = products.find((p) => p.id === it.product_id);
      const catName = prod ? categories.find((c) => c.id === prod.category_id)?.name || 'Other' : 'Other';
      categoryRevenueMap.set(catName, (categoryRevenueMap.get(catName) || 0) + Number(it.line_total));
    }
  }
  const salesByCategory = Array.from(categoryRevenueMap.entries()).map(([category, revenue]) => ({ category, revenue }));

  return {
    db_mode: dbMode,
    range,
    stats: {
      total_revenue: totalRevenue,
      all_time_revenue: allTimeRevenue,
      total_orders: orders.length,
      range_orders: rangeOrders.length,
      total_products: activeProducts.length,
      total_customers: customers.length,
      pending_orders: pendingOrders,
      low_stock_count: lowStockProducts.length,
    },
    revenueSeries,
    orderStatusDistribution,
    bestSellingProducts,
    salesByCategory,
    recentOrders: orders.slice(0, 8),
    lowStockProducts: lowStockProducts.slice(0, 8),
  };
}
