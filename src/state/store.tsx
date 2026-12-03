// Dados públicos da loja (configurações, categorias e produtos), atualizados sozinhos.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { CATALOG_REFRESH_MS } from '../config';
import { fetchCatalog } from '../services/catalog';
import type { Category, Product, StoreSettings } from '../types';
import { errorMessage } from '../lib/errors';

interface StoreState {
  settings: StoreSettings | null;
  categories: Category[];
  products: Product[];
  productById: Map<string, Product>;
  loading: boolean;
  error: string | null;
  reload: () => Promise<void>;
}

const Ctx = createContext<StoreState | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<{ settings: StoreSettings | null; categories: Category[]; products: Product[] }>({
    settings: null,
    categories: [],
    products: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const loaded = useRef(false);

  const reload = useCallback(async () => {
    try {
      const d = await fetchCatalog();
      setData(d);
      setError(null);
      loaded.current = true;
    } catch (e) {
      // Se já temos dados, mantemos na tela e tentamos de novo depois.
      if (!loaded.current) setError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    reload();
    const t = window.setInterval(() => {
      if (document.visibilityState === 'visible') reload();
    }, CATALOG_REFRESH_MS);
    const onVis = () => document.visibilityState === 'visible' && reload();
    document.addEventListener('visibilitychange', onVis);
    return () => {
      clearInterval(t);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [reload]);

  useEffect(() => {
    if (data.settings?.name) document.title = `${data.settings.name} · Açougue`;
  }, [data.settings?.name]);

  const value = useMemo<StoreState>(() => {
    const catOrder = new Map(data.categories.map((c, i) => [c.id, i]));
    // Produtos de categorias desativadas não aparecem no site; a ordem segue a das categorias.
    const products = data.products
      .filter((p) => !p.category_id || catOrder.has(p.category_id))
      .sort(
        (a, b) =>
          (catOrder.get(a.category_id ?? '') ?? 999) - (catOrder.get(b.category_id ?? '') ?? 999) ||
          a.sort_order - b.sort_order ||
          a.name.localeCompare(b.name, 'pt-BR'),
      );
    return {
      ...data,
      products,
      productById: new Map(products.map((p) => [p.id, p])),
      loading,
      error,
      reload,
    };
  }, [data, loading, error, reload]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useStore fora do StoreProvider');
  return v;
}
