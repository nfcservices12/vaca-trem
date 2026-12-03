import { db } from '../lib/supabase';
import type { CartLine, Fulfillment, OrderReceipt } from '../types';

export interface NewOrder {
  customer_name: string;
  customer_phone: string;
  fulfillment: Fulfillment;
  address: string;
  payment_method: string;
  notes: string;
  items: CartLine[];
}

/** Envia só IDs e quantidades. Preços e totais são calculados no banco. */
export function createOrder(o: NewOrder) {
  return db.rpc<OrderReceipt>('create_order', {
    payload: {
      customer_name: o.customer_name.trim(),
      customer_phone: o.customer_phone,
      fulfillment: o.fulfillment,
      address: o.fulfillment === 'entrega' ? o.address.trim() : '',
      payment_method: o.payment_method,
      notes: o.notes.trim(),
      items: o.items.map((l) => ({ product_id: l.productId, quantity: l.quantity, notes: l.notes.trim() })),
    },
  });
}
