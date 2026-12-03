// Carrinho salvo no aparelho do cliente. Guarda só ID, quantidade e observação:
// preços sempre vêm do catálogo atual.
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { isWeight, priceOf } from '../lib/format';
import type { CartLine, Product } from '../types';
import { useStore } from './store';

const KEY = 'vt-cart-v1';

export interface CartEntry extends CartLine {
  product: Product | undefined;
  lineTotal: number;
}

interface CartState {
  lines: CartLine[];
  entries: CartEntry[];
  count: number;
  subtotal: number;
  hasWeight: boolean;
  unavailable: CartEntry[];
  add: (p: Product, quantity: number, notes?: string) => void;
  setQty: (productId: string, quantity: number) => void;
  setNotes: (productId: string, notes: string) => void;
  remove: (productId: string) => void;
  clear: () => void;
  qtyOf: (productId: string) => number;
}

const Ctx = createContext<CartState | null>(null);

function load(): CartLine[] {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || '[]');
    if (!Array.isArray(raw)) return [];
    return raw
      .filter((l) => typeof l?.productId === 'string' && Number(l.quantity) > 0)
      .map((l) => ({ productId: l.productId, quantity: Number(l.quantity), notes: String(l.notes || '') }));
  } catch {
    return [];
  }
}

export function clampQty(q: number, weight: boolean) {
  if (weight) return Math.min(30, Math.max(0.1, Math.round(q * 10) / 10));
  return Math.min(50, Math.max(1, Math.round(q)));
}

export function CartProvider({ children }: { children: ReactNode }) {
  const { productById, loading } = useStore();
  const [lines, setLines] = useState<CartLine[]>(load);

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(lines));
    } catch {
      /* ignore */
    }
  }, [lines]);

  // Remove itens que foram apagados do catálogo (depois que o catálogo carregou).
  useEffect(() => {
    if (loading || productById.size === 0) return;
    setLines((ls) => (ls.some((l) => !productById.has(l.productId)) ? ls.filter((l) => productById.has(l.productId)) : ls));
  }, [productById, loading]);

  const add = useCallback((p: Product, quantity: number, notes = '') => {
    setLines((ls) => {
      const q = clampQty(quantity, isWeight(p.unit));
      const i = ls.findIndex((l) => l.productId === p.id);
      if (i >= 0) {
        const next = [...ls];
        next[i] = {
          ...next[i],
          quantity: clampQty(next[i].quantity + q, isWeight(p.unit)),
          notes: notes || next[i].notes,
        };
        return next;
      }
      return [...ls, { productId: p.id, quantity: q, notes }];
    });
  }, []);

  const setQty = useCallback(
    (id: string, q: number) => {
      const p = productById.get(id);
      setLines((ls) => ls.map((l) => (l.productId === id ? { ...l, quantity: clampQty(q, p ? isWeight(p.unit) : false) } : l)));
    },
    [productById],
  );
  const setNotes = useCallback((id: string, notes: string) => {
    setLines((ls) => ls.map((l) => (l.productId === id ? { ...l, notes: notes.slice(0, 200) } : l)));
  }, []);
  const remove = useCallback((id: string) => setLines((ls) => ls.filter((l) => l.productId !== id)), []);
  const clear = useCallback(() => setLines([]), []);

  const value = useMemo<CartState>(() => {
    const entries: CartEntry[] = lines.map((l) => {
      const product = productById.get(l.productId);
      return { ...l, product, lineTotal: product ? Math.round(priceOf(product) * l.quantity * 100) / 100 : 0 };
    });
    const valid = entries.filter((e) => e.product?.available);
    return {
      lines,
      entries,
      count: lines.length,
      subtotal: valid.reduce((s, e) => s + e.lineTotal, 0),
      hasWeight: valid.some((e) => e.product && isWeight(e.product.unit)),
      unavailable: entries.filter((e) => e.product && !e.product.available),
      add,
      setQty,
      setNotes,
      remove,
      clear,
      qtyOf: (id) => lines.find((l) => l.productId === id)?.quantity ?? 0,
    };
  }, [lines, productById, add, setQty, setNotes, remove, clear]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useCart() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useCart fora do CartProvider');
  return v;
}
