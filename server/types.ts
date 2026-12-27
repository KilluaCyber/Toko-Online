export type RoleName = 'admin' | 'customer';
export type ProductStatus = 'active' | 'draft' | 'archived';
export type OrderStatus = 'pending' | 'paid' | 'processing' | 'shipped' | 'completed' | 'cancelled';
export type PaymentStatus = 'unpaid' | 'paid' | 'failed' | 'refunded';
export type PaymentMethod = 'cod' | 'bank_transfer' | 'ewallet';
export type DiscountType = 'percentage' | 'fixed';
export type InventoryMovementType = 'in' | 'out' | 'adjustment' | 'sale' | 'cancel_restore';

export interface UserRecord {
  id: number;
  role_id: number;
  role: RoleName;
  full_name: string;
  email: string;
  phone: string | null;
  password_hash: string;
  avatar_url: string | null;
  is_active: boolean;
  last_login_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface SafeUser {
  id: number;
  role: RoleName;
  full_name: string;
  email: string;
  phone: string | null;
  avatar_url: string | null;
  is_active: boolean;
  created_at: string;
}

export interface AddressRecord {
  id: number;
  user_id: number;
  label: string;
  recipient_name: string;
  phone: string;
  full_address: string;
  province: string;
  city: string;
  district: string;
  postal_code: string;
  is_default: boolean;
  created_at: string;
  updated_at: string;
}

export interface CategoryRecord {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  image_url: string | null;
  status: 'active' | 'inactive';
  sort_order: number;
  product_count?: number;
  created_at: string;
  updated_at: string;
}

export interface ProductImageRecord {
  id: number;
  product_id: number;
  image_url: string;
  alt_text: string | null;
  sort_order: number;
  created_at: string;
}

export interface ProductRecord {
  id: number;
  category_id: number;
  category_name?: string;
  category_slug?: string;
  name: string;
  slug: string;
  sku: string;
  short_description: string | null;
  description: string | null;
  regular_price: number;
  discount_price: number | null;
  stock: number;
  low_stock_threshold: number;
  sold_count: number;
  rating_avg: number;
  review_count: number;
  primary_image: string | null;
  images?: ProductImageRecord[];
  status: ProductStatus;
  is_featured: boolean;
  is_flash_sale: boolean;
  flash_sale_limit: number | null;
  created_at: string;
  updated_at: string;
}

export interface CartItemRecord {
  id: number;
  user_id: number;
  product_id: number;
  quantity: number;
  product?: ProductRecord;
  created_at: string;
  updated_at: string;
}

export interface ReviewRecord {
  id: number;
  product_id: number;
  user_id: number | null;
  author_name: string;
  rating: number;
  comment: string;
  created_at: string;
}

export interface PromotionRecord {
  id: number;
  name: string;
  description: string | null;
  discount_type: DiscountType;
  discount_value: number;
  min_purchase: number;
  start_date: string;
  end_date: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface CouponRecord {
  id: number;
  promotion_id: number | null;
  name: string;
  code: string;
  discount_type: DiscountType;
  discount_value: number;
  min_purchase: number;
  max_discount: number | null;
  usage_limit: number | null;
  used_count: number;
  start_date: string;
  end_date: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface OrderItemRecord {
  id: number;
  order_id: number;
  product_id: number | null;
  product_name: string;
  product_sku: string;
  product_image: string | null;
  unit_price: number;
  quantity: number;
  line_total: number;
}

export interface PaymentRecord {
  id: number;
  order_id: number;
  method: PaymentMethod;
  amount: number;
  status: PaymentStatus;
  reference_code: string | null;
  instructions: string | null;
  paid_at: string | null;
  created_at: string;
}

export interface OrderRecord {
  id: number;
  order_number: string;
  user_id: number | null;
  coupon_id: number | null;
  coupon_code: string | null;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  shipping_address: string;
  shipping_province: string;
  shipping_city: string;
  shipping_district: string;
  shipping_postal_code: string;
  notes: string | null;
  subtotal: number;
  shipping_cost: number;
  discount_amount: number;
  grand_total: number;
  payment_method: PaymentMethod;
  payment_status: PaymentStatus;
  order_status: OrderStatus;
  shipping_courier: string | null;
  tracking_number: string | null;
  stock_restored: boolean;
  items: OrderItemRecord[];
  payment?: PaymentRecord | null;
  created_at: string;
  updated_at: string;
}

export interface InventoryLogRecord {
  id: number;
  product_id: number;
  product_name?: string;
  product_sku?: string;
  user_id: number | null;
  actor_name?: string;
  movement_type: InventoryMovementType;
  quantity_change: number;
  stock_before: number;
  stock_after: number;
  reference: string | null;
  notes: string | null;
  created_at: string;
}

export interface BannerRecord {
  id: number;
  title: string;
  subtitle: string | null;
  image_url: string | null;
  cta_primary_label: string | null;
  cta_primary_url: string | null;
  cta_secondary_label: string | null;
  cta_secondary_url: string | null;
  placement: 'hero' | 'promo_strip';
  sort_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export type StoreSettingsMap = Record<string, string>;
