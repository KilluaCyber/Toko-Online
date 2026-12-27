export type RoleName = 'admin' | 'customer';
export type ProductStatus = 'active' | 'draft' | 'archived';
export type OrderStatus = 'pending' | 'paid' | 'processing' | 'shipped' | 'completed' | 'cancelled';
export type PaymentStatus = 'unpaid' | 'paid' | 'failed' | 'refunded';
export type PaymentMethod = 'cod' | 'bank_transfer' | 'ewallet';

export interface User {
  id: number;
  role: RoleName;
  full_name: string;
  email: string;
  phone: string | null;
  avatar_url: string | null;
  is_active: boolean;
  created_at: string;
}

export interface Category {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  image_url: string | null;
  status: 'active' | 'inactive';
  sort_order: number;
  product_count?: number;
}

export interface ProductImage {
  id: number;
  product_id: number;
  image_url: string;
  alt_text: string | null;
  sort_order: number;
}

export interface Product {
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
  images?: ProductImage[];
  status: ProductStatus;
  is_featured: boolean;
  is_flash_sale: boolean;
  flash_sale_limit: number | null;
  created_at: string;
  updated_at: string;
}

export interface Review {
  id: number;
  product_id: number;
  author_name: string;
  rating: number;
  comment: string;
  created_at: string;
}

export interface Banner {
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
}

export interface CartEntry {
  id?: number;
  product_id: number;
  quantity: number;
  product: Product;
}

export interface OrderItem {
  id: number;
  product_id: number | null;
  product_name: string;
  product_sku: string;
  product_image: string | null;
  unit_price: number;
  quantity: number;
  line_total: number;
}

export interface Order {
  id: number;
  order_number: string;
  user_id: number | null;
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
  items: OrderItem[];
  payment?: {
    method: PaymentMethod;
    amount: number;
    status: PaymentStatus;
    instructions: string | null;
    paid_at: string | null;
  } | null;
  created_at: string;
  updated_at: string;
}

export interface Address {
  id: number;
  label: string;
  recipient_name: string;
  phone: string;
  full_address: string;
  province: string;
  city: string;
  district: string;
  postal_code: string;
  is_default: boolean;
}

export interface Coupon {
  id: number;
  name: string;
  code: string;
  discount_type: 'percentage' | 'fixed';
  discount_value: number;
  min_purchase: number;
  max_discount: number | null;
  usage_limit: number | null;
  used_count: number;
  start_date: string;
  end_date: string;
  is_active: boolean;
}

export interface InventoryLog {
  id: number;
  product_id: number;
  product_name?: string;
  product_sku?: string;
  actor_name?: string;
  movement_type: 'in' | 'out' | 'adjustment' | 'sale' | 'cancel_restore';
  quantity_change: number;
  stock_before: number;
  stock_after: number;
  reference: string | null;
  notes: string | null;
  created_at: string;
}

export interface CustomerSummary extends User {
  total_orders: number;
  total_spend: number;
  last_order_at: string | null;
}

export type StoreSettings = Record<string, string>;
