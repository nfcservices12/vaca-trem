// Estado de interface compartilhado: gaveta do carrinho.
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';

interface UiState {
  cartOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
}

const Ctx = createContext<UiState>({ cartOpen: false, openCart: () => undefined, closeCart: () => undefined });

export function UiProvider({ children }: { children: ReactNode }) {
  const [cartOpen, setOpen] = useState(false);
  const openCart = useCallback(() => setOpen(true), []);
  const closeCart = useCallback(() => setOpen(false), []);
  const value = useMemo(() => ({ cartOpen, openCart, closeCart }), [cartOpen, openCart, closeCart]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useUi = () => useContext(Ctx);
