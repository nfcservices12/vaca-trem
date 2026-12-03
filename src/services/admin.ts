import { IMAGE_BUCKET } from '../config';
import { compressImage, randomName } from '../lib/image';
import { db, storage } from '../lib/supabase';
import type { Category, Order, OrderStatus, Product, Profile, StoreSettings } from '../types';

// ---------- Perfil ----------
export async function fetchMyProfile(userId: string) {
  const rows = await db.select<Profile>('profiles', `select=*&id=eq.${userId}`);
  return rows[0] ?? null;
}

export const listProfiles = () => db.select<Profile>('profiles', 'select=*&order=created_at.asc');
export const setRole = (id: string, role: Profile['role']) => db.update<Profile>('profiles', `id=eq.${id}`, { role });
export const removeProfile = (id: string) => db.remove('profiles', `id=eq.${id}`);

// ---------- Produtos ----------
export const listProducts = () => db.select<Product>('products', 'select=*&order=sort_order.asc,name.asc');

export type ProductInput = Omit<Product, 'id' | 'updated_at'>;

export const createProduct = (p: ProductInput) => db.insert<Product>('products', p);
export const updateProduct = (id: string, p: Partial<ProductInput>) =>
  db.update<Product>('products', `id=eq.${id}`, p).then((r) => r[0]);
export async function deleteProduct(p: Product) {
  await db.remove('products', `id=eq.${p.id}`);
  if (p.image_url) await storage.remove(IMAGE_BUCKET, p.image_url);
}
export const deleteDemoProducts = () => db.remove('products', 'is_demo=eq.true');

export async function uploadImage(file: File, folder: 'produtos' | 'loja') {
  const blob = await compressImage(file, folder === 'loja' ? 1800 : 1200);
  return storage.upload(IMAGE_BUCKET, randomName(folder, blob), blob);
}
export const deleteImage = (url: string) => storage.remove(IMAGE_BUCKET, url);

// ---------- Categorias ----------
export const listCategories = () => db.select<Category>('categories', 'select=*&order=sort_order.asc,name.asc');
export const createCategory = (c: Omit<Category, 'id'>) => db.insert<Category>('categories', c);
export const updateCategory = (id: string, c: Partial<Category>) =>
  db.update<Category>('categories', `id=eq.${id}`, c).then((r) => r[0]);
export const deleteCategory = (id: string) => db.remove('categories', `id=eq.${id}`);

// ---------- Pedidos ----------
export function listOrders(opts: { status?: OrderStatus | 'abertos' | 'todos'; limit?: number; since?: string } = {}) {
  const q = ['select=*,order_items(*)', 'order=created_at.desc', `limit=${opts.limit ?? 100}`];
  if (opts.status === 'abertos') q.push('status=in.(novo,confirmado,preparacao,pronto,saiu_entrega)');
  else if (opts.status && opts.status !== 'todos') q.push(`status=eq.${opts.status}`);
  if (opts.since) q.push(`created_at=gte.${encodeURIComponent(opts.since)}`);
  return db.select<Order>('orders', q.join('&'));
}

export async function getOrder(code: string) {
  const rows = await db.select<Order>('orders', `select=*,order_items(*)&code=eq.${encodeURIComponent(code)}`);
  return rows[0] ?? null;
}

export const setOrderStatus = (id: string, status: OrderStatus) =>
  db.update<Order>('orders', `id=eq.${id}`, { status }).then((r) => r[0]);

/** Números do painel inicial. */
export async function dashboardStats() {
  const monthStart = new Date();
  monthStart.setDate(1);
  monthStart.setHours(0, 0, 0, 0);
  const [orders, products, latest] = await Promise.all([
    db.select<Pick<Order, 'status' | 'total' | 'created_at'>>(
      'orders',
      `select=status,total,created_at&created_at=gte.${encodeURIComponent(
        new Date(Date.now() - 90 * 864e5).toISOString(),
      )}&limit=5000`,
    ),
    db.select<Pick<Product, 'id' | 'available' | 'is_demo'>>('products', 'select=id,available,is_demo'),
    listOrders({ limit: 6 }),
  ]);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const week = new Date(Date.now() - 7 * 864e5);
  const done = orders.filter((o) => o.status === 'concluido');
  const sum = (arr: typeof orders) => arr.reduce((s, o) => s + Number(o.total), 0);
  return {
    productCount: products.length,
    demoCount: products.filter((p) => p.is_demo).length,
    unavailable: products.filter((p) => !p.available).length,
    ordersMonth: orders.filter((o) => new Date(o.created_at) >= monthStart).length,
    ordersToday: orders.filter((o) => new Date(o.created_at) >= today).length,
    pending: orders.filter((o) => ['novo', 'confirmado', 'preparacao', 'pronto', 'saiu_entrega'].includes(o.status)).length,
    newCount: orders.filter((o) => o.status === 'novo').length,
    salesToday: sum(done.filter((o) => new Date(o.created_at) >= today)),
    salesWeek: sum(done.filter((o) => new Date(o.created_at) >= week)),
    salesMonth: sum(done.filter((o) => new Date(o.created_at) >= monthStart)),
    doneMonth: done.filter((o) => new Date(o.created_at) >= monthStart).length,
    latest,
  };
}

// ---------- Configurações ----------
export async function getSettings() {
  const rows = await db.select<StoreSettings>('store_settings', 'select=*&id=eq.1');
  return rows[0];
}
export const saveSettings = (s: Partial<StoreSettings>) =>
  db.update<StoreSettings>('store_settings', 'id=eq.1', s).then((r) => r[0]);
