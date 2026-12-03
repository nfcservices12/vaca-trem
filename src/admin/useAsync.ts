import { useCallback, useEffect, useRef, useState } from 'react';
import { errorMessage } from '../lib/errors';

/** Carrega dados com estados de carregamento e erro; opcionalmente recarrega sozinho. */
export function useAsync<T>(fn: () => Promise<T>, deps: unknown[] = [], refreshMs?: number) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const fnRef = useRef(fn);
  fnRef.current = fn;

  const reload = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const d = await fnRef.current();
      setData(d);
      setError(null);
    } catch (e) {
      if (!silent) setError(errorMessage(e));
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  useEffect(() => {
    if (!refreshMs) return;
    const t = window.setInterval(() => document.visibilityState === 'visible' && reload(true), refreshMs);
    return () => clearInterval(t);
  }, [refreshMs, reload]);

  return { data, setData, loading, error, reload };
}
