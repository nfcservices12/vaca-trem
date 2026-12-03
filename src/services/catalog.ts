import { db } from '../lib/supabase';
import type { Category, Product, StoreSettings } from '../types';

const PRODUCT_COLS =
  'id,category_id,name,description,image_url,price,promo_price,unit,available,featured,is_demo,sort_order,updated_at';

export async function fetchCatalog() {
  const [settings, categories, products] = await Promise.all([
    db.select<StoreSettings>('store_settings', 'select=*&id=eq.1'),
    db.select<Category>('categories', 'select=*&active=eq.true&order=sort_order.asc,name.asc'),
    db.select<Product>('products', `select=${PRODUCT_COLS}&order=sort_order.asc,name.asc`),
  ]);
  return { settings: settings[0] ?? null, categories, products };
}
