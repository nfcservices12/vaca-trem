import { useState } from 'react';
import { LuCircleAlert, LuInfo, LuPencil } from 'react-icons/lu';
import { money, priceOf, UNIT_LABEL } from '../lib/format';
import { Link } from '../lib/router';
import { useCart, type CartEntry } from '../state/cart';
import { useStore } from '../state/store';
import { ProductImage } from './ProductImage';
import { Stepper } from './QuantityPicker';

export function CartRow({ entry, onNavigate }: { entry: CartEntry; onNavigate?: () => void }) {
  const cart = useCart();
  const { categories } = useStore();
  const [editing, setEditing] = useState(!!entry.notes);
  const p = entry.product;
  if (!p) return null;
  const slug = categories.find((c) => c.id === p.category_id)?.slug;
  return (
    <li className="flex gap-3 py-4">
      <Link to={`/produto/${p.id}`} onClick={onNavigate} className="size-[72px] shrink-0 overflow-hidden rounded-md bg-[#141414]">
        <ProductImage product={p} categorySlug={slug} sizes="thumb" />
      </Link>
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <Link to={`/produto/${p.id}`} onClick={onNavigate} className="block font-semibold leading-snug text-ink hover:text-blood">{p.name}</Link>
            <p className="tabular text-[13px] text-ash">{money(priceOf(p))} por {UNIT_LABEL[p.unit]}</p>
            {!p.available && <p className="text-[13px] font-semibold text-blood">Ficou indisponível. Remova para continuar.</p>}
          </div>
          <span className="tabular shrink-0 font-display text-xl font-bold">{money(entry.lineTotal)}</span>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Stepper size="sm" value={entry.quantity} unit={p.unit} onChange={(v) => cart.setQty(p.id, v)} onRemove={() => cart.remove(p.id)} className="w-[172px]" />
          <button onClick={() => cart.remove(p.id)} className="text-[13px] font-semibold text-ash underline-offset-2 hover:text-blood hover:underline">Remover</button>
        </div>
        {editing ? (
          <input value={entry.notes} maxLength={200} onChange={(e) => cart.setNotes(p.id, e.target.value)} placeholder={p.unit === 'kg' ? 'Ex.: cortar em bifes finos' : 'Observação deste item'} className="h-10 rounded-md border border-ink/15 bg-cream px-3 text-[16px] focus:border-ink focus:outline-none sm:text-sm" aria-label={`Observação de ${p.name}`} />
        ) : (
          <button onClick={() => setEditing(true)} className="flex w-fit items-center gap-1.5 text-[13px] font-semibold text-ash hover:text-ink">
            <LuPencil className="size-3.5" /> Como quer o corte?
          </button>
        )}
      </div>
    </li>
  );
}

/** Totais e avisos do carrinho (peso, pedido mínimo, itens indisponíveis). */
export function CartSummary({ compact }: { compact?: boolean }) {
  const cart = useCart();
  const { settings } = useStore();
  const minOrder = settings?.min_order ?? 0;
  const belowMin = cart.subtotal < minOrder;
  return (
    <div className="flex flex-col gap-3">
      <dl className="flex flex-col gap-1.5 text-[15px]">
        <div className="flex justify-between">
          <dt className="text-ash">Subtotal</dt>
          <dd className="tabular font-semibold">{money(cart.subtotal)}</dd>
        </div>
        {!compact && settings?.delivery_enabled && (
          <div className="flex justify-between">
            <dt className="text-ash">Entrega</dt>
            <dd className="tabular">{settings.delivery_fee > 0 ? `${money(settings.delivery_fee)} se escolher entrega` : 'A combinar'}</dd>
          </div>
        )}
      </dl>
      {cart.hasWeight && (
        <p className="flex gap-2 text-[13px] leading-snug text-smoke">
          <LuInfo className="mt-0.5 size-4 shrink-0 text-ash" />
          Itens por quilo são aproximados. O valor final sai na pesagem.
        </p>
      )}
      {belowMin && (
        <p className="flex gap-2 rounded-md bg-blood/8 p-3 text-[13px] font-semibold text-blood">
          <LuCircleAlert className="mt-0.5 size-4 shrink-0" />
          Pedido mínimo de {money(minOrder)}. Faltam {money(minOrder - cart.subtotal)}.
        </p>
      )}
      {settings && !settings.accepting_orders && <p className="rounded-md bg-bone p-3 text-[13px] font-semibold">Pedidos pelo site estão pausados agora.</p>}
    </div>
  );
}

export function useCheckoutBlocked() {
  const cart = useCart();
  const { settings } = useStore();
  return cart.count === 0 || cart.unavailable.length > 0 || cart.subtotal < (settings?.min_order ?? 0) || (settings ? !settings.accepting_orders : false);
}
