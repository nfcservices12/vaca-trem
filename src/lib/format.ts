import type { OrderStatus, Product, Unit } from '../types';

const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
export const money = (v: number) => brl.format(Number(v) || 0);

export const UNIT_LABEL: Record<Unit, string> = {
  kg: 'kg',
  unidade: 'unidade',
  bandeja: 'bandeja',
  pacote: 'pacote',
  peca: 'peça',
  kit: 'kit',
};

const UNIT_PLURAL: Record<Unit, string> = {
  kg: 'kg',
  unidade: 'unidades',
  bandeja: 'bandejas',
  pacote: 'pacotes',
  peca: 'peças',
  kit: 'kits',
};

export const UNIT_OPTIONS: { value: Unit; label: string }[] = [
  { value: 'kg', label: 'Quilo (kg)' },
  { value: 'unidade', label: 'Unidade' },
  { value: 'bandeja', label: 'Bandeja' },
  { value: 'pacote', label: 'Pacote' },
  { value: 'peca', label: 'Peça' },
  { value: 'kit', label: 'Kit' },
];

export const isWeight = (unit: Unit) => unit === 'kg';

/** "500 g", "1,5 kg", "3 unidades" */
export function qtyLabel(q: number, unit: Unit) {
  if (unit === 'kg') {
    if (q < 1) return `${Math.round(q * 1000)} g`;
    return `${q.toLocaleString('pt-BR', { maximumFractionDigits: 2 })} kg`;
  }
  return `${q} ${q === 1 ? UNIT_LABEL[unit] : UNIT_PLURAL[unit]}`;
}

export const priceOf = (p: Pick<Product, 'price' | 'promo_price'>) => p.promo_price ?? p.price;
export const onSale = (p: Pick<Product, 'price' | 'promo_price'>) => p.promo_price != null && p.promo_price < p.price;

export function discountPct(p: Product) {
  if (!onSale(p)) return 0;
  return Math.round((1 - (p.promo_price as number) / p.price) * 100);
}

export const STATUS: Record<OrderStatus, { label: string; tone: string }> = {
  novo: { label: 'Novo pedido', tone: 'bg-red-100 text-red-800 ring-red-200' },
  confirmado: { label: 'Confirmado', tone: 'bg-sky-100 text-sky-800 ring-sky-200' },
  preparacao: { label: 'Em preparação', tone: 'bg-amber-100 text-amber-900 ring-amber-200' },
  pronto: { label: 'Pronto para retirada', tone: 'bg-violet-100 text-violet-800 ring-violet-200' },
  saiu_entrega: { label: 'Saiu para entrega', tone: 'bg-indigo-100 text-indigo-800 ring-indigo-200' },
  concluido: { label: 'Concluído', tone: 'bg-emerald-100 text-emerald-800 ring-emerald-200' },
  cancelado: { label: 'Cancelado', tone: 'bg-stone-200 text-stone-700 ring-stone-300' },
};

export const STATUS_ORDER: OrderStatus[] = [
  'novo',
  'confirmado',
  'preparacao',
  'pronto',
  'saiu_entrega',
  'concluido',
  'cancelado',
];

export const OPEN_STATUSES: OrderStatus[] = ['novo', 'confirmado', 'preparacao', 'pronto', 'saiu_entrega'];

export function dateTime(iso: string) {
  return new Date(iso).toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function phoneMask(v: string) {
  const d = v.replace(/\D/g, '').slice(0, 11);
  if (d.length <= 2) return d.length ? `(${d}` : '';
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}

export function slugify(s: string) {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 50);
}

export function normalize(s: string) {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();
}

/** Só deixa passar links https:// (bloqueia javascript:, data: e afins). */
export function safeUrl(u: string | null | undefined): string | undefined {
  const t = (u ?? '').trim();
  return /^https:\/\//i.test(t) ? t : undefined;
}
