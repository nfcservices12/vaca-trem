import type { Fulfillment } from '../types';

export interface CheckoutForm {
  name: string;
  phone: string;
  fulfillment: Fulfillment;
  address: string;
  payment: string;
  notes: string;
}

export type FormErrors<T> = Partial<Record<keyof T, string>>;

export function validateCheckout(f: CheckoutForm): FormErrors<CheckoutForm> {
  const e: FormErrors<CheckoutForm> = {};
  if (f.name.trim().length < 2) e.name = 'Informe seu nome.';
  const digits = f.phone.replace(/\D/g, '');
  if (digits.length < 10 || digits.length > 11) e.phone = 'Telefone com DDD, ex.: (31) 99999-0000.';
  if (f.fulfillment === 'entrega' && f.address.trim().length < 8) e.address = 'Rua, número e bairro.';
  if (!f.payment) e.payment = 'Escolha a forma de pagamento.';
  if (f.notes.length > 500) e.notes = 'Máximo de 500 caracteres.';
  return e;
}

export interface ProductFormValues {
  name: string;
  category_id: string;
  description: string;
  price: string;
  promo_price: string;
  unit: string;
}

export function parseMoney(v: string): number | null {
  const clean = v.replace(/[^\d,.-]/g, '');
  if (!clean) return null;
  // aceita "49,90", "49.90" e "1.234,56"
  const normalized = clean.includes(',') ? clean.replace(/\./g, '').replace(',', '.') : clean;
  const n = Number(normalized);
  return Number.isFinite(n) ? Math.round(n * 100) / 100 : null;
}

export function validateProduct(v: ProductFormValues): FormErrors<ProductFormValues> {
  const e: FormErrors<ProductFormValues> = {};
  if (v.name.trim().length < 2) e.name = 'Nome muito curto.';
  if (v.name.trim().length > 80) e.name = 'Máximo de 80 caracteres.';
  if (v.description.length > 500) e.description = 'Máximo de 500 caracteres.';
  const price = parseMoney(v.price);
  if (price == null || price < 0) e.price = 'Informe o preço.';
  if (v.promo_price.trim()) {
    const promo = parseMoney(v.promo_price);
    if (promo == null || promo < 0) e.promo_price = 'Preço inválido.';
    else if (price != null && promo >= price) e.promo_price = 'Precisa ser menor que o preço normal.';
  }
  return e;
}
