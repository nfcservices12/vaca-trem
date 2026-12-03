import { useState } from 'react';
import { LuArrowRight, LuCircleAlert, LuInfo, LuPencil, LuShoppingBag, LuTrash2 } from 'react-icons/lu';
import { ConfirmDialog } from '../components/overlay';
import { ProductImage } from '../components/ProductImage';
import { Stepper } from '../components/QuantityPicker';
import { Button, EmptyState, PageLoader } from '../components/ui';
import { money, priceOf, UNIT_LABEL } from '../lib/format';
import { Link, navigate } from '../lib/router';
import { useCart, type CartEntry } from '../state/cart';
import { useStore } from '../state/store';

export function CartPage() {
  const cart = useCart();
  const { settings, categories, loading } = useStore();
  const [confirmClear, setConfirmClear] = useState(false);

  if (loading) return <PageLoader />;
  if (cart.count === 0)
    return (
      <div className="mx-auto max-w-2xl px-4 pt-6">
        <EmptyState icon={<LuShoppingBag />} title="Seu carrinho está vazio">
          <p>Escolha os cortes no catálogo e monte seu pedido.</p>
          <Link to="/catalogo" className="mt-4 inline-flex h-11 items-center gap-2 rounded-full bg-blood px-5 font-semibold text-white">
            Ver catálogo <LuArrowRight className="size-4" />
          </Link>
        </EmptyState>
      </div>
    );

  const slugOf = new Map(categories.map((c) => [c.id, c.slug]));
  const minOrder = settings?.min_order ?? 0;
  const belowMin = cart.subtotal < minOrder;
  const blocked = cart.unavailable.length > 0 || belowMin || (settings ? !settings.accepting_orders : false);

  return (
    <div className="mx-auto max-w-5xl px-4 pt-6">
      <div className="flex items-end justify-between">
        <h1 className="font-display text-4xl">Carrinho</h1>
        <button onClick={() => setConfirmClear(true)} className="text-sm font-semibold text-ash hover:text-blood">
          Esvaziar
        </button>
      </div>

      <div className="mt-5 grid gap-6 lg:grid-cols-[1fr_340px]">
        <ul className="flex flex-col gap-3">
          {cart.entries.map((e) => (
            <CartRow key={e.productId} entry={e} slug={e.product?.category_id ? slugOf.get(e.product.category_id) : undefined} />
          ))}
        </ul>

        <aside className="h-fit rounded-3xl bg-paper p-5 shadow-[var(--shadow-card)] ring-1 ring-ink/5 lg:sticky lg:top-24">
          <h2 className="font-display text-2xl">Resumo</h2>
          <dl className="mt-4 flex flex-col gap-2 text-[15px]">
            <div className="flex justify-between">
              <dt className="text-ash">Subtotal</dt>
              <dd className="tabular font-semibold">{money(cart.subtotal)}</dd>
            </div>
            {settings?.delivery_enabled && (
              <div className="flex justify-between">
                <dt className="text-ash">Entrega</dt>
                <dd className="tabular">{settings.delivery_fee > 0 ? money(settings.delivery_fee) : 'a combinar'}</dd>
              </div>
            )}
            <div className="mt-2 flex justify-between border-t border-ink/10 pt-3 text-lg">
              <dt className="font-bold">Total estimado</dt>
              <dd className="tabular font-bold">{money(cart.subtotal)}</dd>
            </div>
            <p className="text-[12px] text-ash">Taxa de entrega somada na próxima etapa, se escolher entrega.</p>
          </dl>

          {cart.hasWeight && (
            <p className="mt-4 flex gap-2 rounded-xl bg-brass/10 p-3 text-[13px] leading-snug text-[#6b4f22]">
              <LuInfo className="mt-0.5 size-4 shrink-0" />
              Itens por quilo são aproximados. O valor final é confirmado na pesagem.
            </p>
          )}
          {belowMin && (
            <p className="mt-3 flex gap-2 rounded-xl bg-blood/10 p-3 text-[13px] font-semibold text-blood">
              <LuCircleAlert className="mt-0.5 size-4 shrink-0" />
              Pedido mínimo de {money(minOrder)}. Faltam {money(minOrder - cart.subtotal)}.
            </p>
          )}
          {cart.unavailable.length > 0 && (
            <p className="mt-3 flex gap-2 rounded-xl bg-blood/10 p-3 text-[13px] font-semibold text-blood">
              <LuCircleAlert className="mt-0.5 size-4 shrink-0" />
              Remova os itens indisponíveis para continuar.
            </p>
          )}
          {settings && !settings.accepting_orders && (
            <p className="mt-3 rounded-xl bg-bone p-3 text-[13px] font-semibold">Pedidos pelo site estão pausados agora.</p>
          )}

          <Button size="lg" className="mt-5 w-full" disabled={blocked} onClick={() => navigate('/finalizar')}>
            Finalizar pedido <LuArrowRight className="size-4" />
          </Button>
          <Link to="/catalogo" className="mt-3 block text-center text-sm font-semibold text-ash hover:text-ink">
            Continuar comprando
          </Link>
        </aside>
      </div>

      <ConfirmDialog
        open={confirmClear}
        title="Esvaziar carrinho?"
        message="Todos os itens serão removidos."
        confirmLabel="Esvaziar"
        danger
        onClose={() => setConfirmClear(false)}
        onConfirm={() => {
          cart.clear();
          setConfirmClear(false);
        }}
      />
    </div>
  );
}

function CartRow({ entry, slug }: { entry: CartEntry; slug?: string }) {
  const cart = useCart();
  const [editing, setEditing] = useState(!!entry.notes);
  const p = entry.product;
  if (!p) return null;
  return (
    <li className="flex gap-3 rounded-2xl bg-paper p-3 shadow-[var(--shadow-card)] ring-1 ring-ink/5">
      <Link to={`/produto/${p.id}`} className="size-20 shrink-0 overflow-hidden rounded-xl bg-bone sm:size-24">
        <ProductImage product={p} categorySlug={slug} sizes="thumb" />
      </Link>
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <Link to={`/produto/${p.id}`} className="block truncate font-bold text-ink">{p.name}</Link>
            <p className="tabular text-[13px] text-ash">{money(priceOf(p))}/{UNIT_LABEL[p.unit]}</p>
            {!p.available && <p className="text-[13px] font-semibold text-blood">Indisponível agora</p>}
          </div>
          <button onClick={() => cart.remove(p.id)} className="-mr-1 rounded-full p-2 text-ash hover:bg-blood/10 hover:text-blood" aria-label={`Remover ${p.name}`}>
            <LuTrash2 className="size-4" />
          </button>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Stepper size="sm" value={entry.quantity} unit={p.unit} onChange={(v) => cart.setQty(p.id, v)} />
          <span className="tabular font-bold">{p.unit === 'kg' ? '≈ ' : ''}{money(entry.lineTotal)}</span>
        </div>
        {editing ? (
          <input
            value={entry.notes}
            maxLength={200}
            onChange={(e) => cart.setNotes(p.id, e.target.value)}
            placeholder="Observação deste item"
            className="h-10 rounded-lg bg-cream px-3 text-[16px] ring-1 ring-inset ring-ink/10 focus:outline-none focus:ring-2 focus:ring-blood sm:text-sm"
            aria-label={`Observação de ${p.name}`}
          />
        ) : (
          <button onClick={() => setEditing(true)} className="flex w-fit items-center gap-1.5 text-[13px] font-semibold text-ash hover:text-ink">
            <LuPencil className="size-3.5" /> Adicionar observação
          </button>
        )}
      </div>
    </li>
  );
}
