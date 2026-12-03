export type Unit = 'kg' | 'unidade' | 'bandeja' | 'pacote' | 'peca' | 'kit';

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  sort_order: number;
  active: boolean;
}

export interface Product {
  id: string;
  category_id: string | null;
  name: string;
  description: string | null;
  image_url: string | null;
  price: number;
  promo_price: number | null;
  unit: Unit;
  available: boolean;
  featured: boolean;
  is_demo: boolean;
  sort_order: number;
  updated_at?: string;
}

export interface HoursRow {
  label: string;
  time: string;
}

export interface StoreSettings {
  id: 1;
  name: string;
  tagline: string;
  logo_url: string | null;
  banner_url: string | null;
  banner_title: string;
  banner_subtitle: string;
  announcement: string;
  about: string;
  whatsapp: string;
  phone: string;
  address: string;
  maps_url: string;
  hours: HoursRow[];
  instagram: string;
  facebook: string;
  delivery_enabled: boolean;
  pickup_enabled: boolean;
  delivery_fee: number;
  min_order: number;
  payment_methods: string[];
  accepting_orders: boolean;
  google_rating: number | null;
  google_reviews: number | null;
  google_url: string;
}

export type OrderStatus =
  | 'novo'
  | 'confirmado'
  | 'preparacao'
  | 'pronto'
  | 'saiu_entrega'
  | 'concluido'
  | 'cancelado';

export type Fulfillment = 'retirada' | 'entrega';

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string | null;
  product_name: string;
  unit: Unit;
  unit_price: number;
  quantity: number;
  line_total: number;
  notes: string | null;
}

export interface Order {
  id: string;
  number: number;
  code: string;
  customer_name: string;
  customer_phone: string;
  fulfillment: Fulfillment;
  address: string | null;
  payment_method: string;
  notes: string | null;
  subtotal: number;
  delivery_fee: number;
  total: number;
  has_weight_items: boolean;
  status: OrderStatus;
  created_at: string;
  updated_at: string;
  order_items?: OrderItem[];
}

/** Resposta da função create_order (valores recalculados pelo banco). */
export interface OrderReceipt {
  code: string;
  created_at: string;
  customer_name: string;
  customer_phone: string;
  fulfillment: Fulfillment;
  address: string | null;
  payment_method: string;
  notes: string | null;
  subtotal: number;
  delivery_fee: number;
  total: number;
  has_weight_items: boolean;
  whatsapp: string;
  items: { name: string; unit: Unit; unit_price: number; quantity: number; line_total: number; notes: string | null }[];
}

export type Role = 'admin' | 'staff' | 'pending';

export interface Profile {
  id: string;
  email: string | null;
  full_name: string | null;
  role: Role;
  created_at: string;
}

export interface CartLine {
  productId: string;
  quantity: number;
  notes: string;
}
