import { useState } from 'react';
import { LuShoppingBag } from 'react-icons/lu';
import { CartRow, CartSummary, useCheckoutBlocked } from '../components/CartLines';
import { ConfirmDialog } from '../components/overlay';
import { Button, EmptyState, PageLoader } from '../components/ui';
import { money } from '../lib/format';
import { Link, navigate } from '../lib/router';
import { useCart } from '../state/cart';
import { useStore } from '../state/store';

export function CartPage() {
  const cart = useCart();
  const { loading } = useStore();
  const blocked = useCheckoutBlocked();
  const [confirmClear, setConfirmClear] = useState(false);

  if (loading) return <PageLoader />;
  if (cart.count === 0)
    return (
      <EmptyState icon={<LuShoppingBag />} title="Seu carrinho está vazio">
        <p>Escolha os cortes no catálogo e monte seu pedido.</p>
        <Link to="/catalogo" className="mt-4 inline-flex h-11 items-center rounded-md bg-blood px-5 font-semibold text-white">Ver catálogo</Link>
      </EmptyState>
    );

  return (
    <div className="container-page pt-6 md:pt-10">
      <div className="flex items-end justify-between">
        <h1 className="font-display text-[44px] font-bold leading-none">Carrinho</h1>
        <button onClick={() => setConfirmClear(true)} className="text-sm font-semibold text-white/70 hover:text-white">Esvaziar carrinho</button>
      </div>

      <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_360px]">
        <ul className="h-fit divide-y divide-line rounded-xl bg-paper px-5 text-ink">
          {cart.entries.map((e) => <CartRow key={e.productId} entry={e} />)}
        </ul>
        <aside className="h-fit rounded-xl bg-paper p-5 text-ink lg:sticky lg:top-[150px]">
          <h2 className="mb-4 font-display text-2xl font-bold">Resumo</h2>
          <CartSummary />
          <div className="mt-4 flex items-baseline justify-between border-t border-line pt-4">
            <span className="font-semibold">Total estimado</span>
            <span className="tabular font-display text-[28px] font-bold">{money(cart.subtotal)}</span>
          </div>
          <Button size="lg" className="mt-4 w-full" disabled={blocked} onClick={() => navigate('/finalizar')}>Finalizar pedido</Button>
          <Link to="/catalogo" className="mt-3 block text-center text-sm font-semibold text-ash hover:text-ink">Continuar comprando</Link>
        </aside>
      </div>

      <ConfirmDialog open={confirmClear} title="Esvaziar carrinho?" message="Todos os itens serão removidos." confirmLabel="Esvaziar" danger onClose={() => setConfirmClear(false)} onConfirm={() => { cart.clear(); setConfirmClear(false); }} />
    </div>
  );
}
