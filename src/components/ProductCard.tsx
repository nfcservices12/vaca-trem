import { discountPct, isWeight, onSale, priceOf, UNIT_LABEL } from '../lib/format';
import { Link } from '../lib/router';
import { useCart } from '../state/cart';
import { useStore } from '../state/store';
import { useUi } from '../state/ui';
import type { Product } from '../types';
import { useToast } from './overlay';
import { ProductImage } from './ProductImage';
import { Stepper } from './QuantityPicker';
import { cx } from './ui';

const num = (v: number) => v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** Preço no estilo das plaquinhas do balcão. */
export function PriceTag({ product, size = 'md', onDark }: { product: Pick<Product, 'price' | 'promo_price' | 'unit'>; size?: 'sm' | 'md' | 'lg'; onDark?: boolean }) {
  const sale = onSale(product);
  const big = size === 'lg' ? 'text-[44px]' : size === 'md' ? 'text-[28px]' : 'text-[22px]';
  const small = size === 'lg' ? 'text-lg' : 'text-[15px]';
  return (
    <div className="flex flex-col leading-none">
      {sale && <span className={cx('tabular mb-1 line-through', onDark ? 'text-white/55' : 'text-ash', size === 'lg' ? 'text-base' : 'text-[13px]')}>R$ {num(product.price)}</span>}
      <span className={cx('flex items-baseline gap-0.5 font-display font-bold', sale ? (onDark ? 'text-tag' : 'text-blood') : onDark ? 'text-white' : 'text-ink')}>
        <span className={cx(small, 'font-semibold')}>R$</span>
        <span className={cx('tabular tracking-tight', big)}>{num(priceOf(product))}</span>
        <span className={cx(small, 'font-semibold', onDark ? 'text-white/60' : 'text-ash')}>/{UNIT_LABEL[product.unit]}</span>
      </span>
    </div>
  );
}

export function ProductCard({ product }: { product: Product }) {
  const cart = useCart();
  const toast = useToast();
  const { openCart } = useUi();
  const { categories } = useStore();
  const slug = categories.find((c) => c.id === product.category_id)?.slug;
  const qty = cart.qtyOf(product.id);
  const weight = isWeight(product.unit);
  const sale = onSale(product);

  const add = () => {
    cart.add(product, weight ? 0.5 : 1);
    toast(`${product.name} no carrinho${weight ? ' (500 g)' : ''}`, 'ok', { label: 'Ver carrinho', onClick: openCart });
  };

  return (
    <article className="group flex flex-col rounded-xl bg-paper p-2.5 text-ink">
      <Link to={`/produto/${product.id}`} className="relative block aspect-square overflow-hidden rounded-lg bg-[#141414]" aria-label={product.name}>
        <ProductImage product={product} categorySlug={slug} className="transition-transform duration-500 group-hover:scale-[1.03]" />
        {sale && <span className="absolute left-2 top-2 rounded bg-tag px-1.5 py-0.5 font-display text-[15px] font-bold leading-tight text-blood">-{discountPct(product)}%</span>}
        {!product.available && (
          <span className="absolute inset-0 flex items-end bg-white/55 p-2">
            <span className="rounded bg-ink px-2 py-1 text-[12px] font-semibold text-white">Indisponível hoje</span>
          </span>
        )}
      </Link>
      <div className="flex flex-1 flex-col gap-2 px-0.5 pt-3">
        <div>
          <Link to={`/produto/${product.id}`} className="line-clamp-2 text-[15px] font-semibold leading-snug text-ink hover:text-blood">
            {product.name}
          </Link>
          <p className="mt-0.5 text-[13px] text-ash">
            {weight ? 'Preço por quilo' : `Vendido por ${UNIT_LABEL[product.unit]}`}
            {product.is_demo && <span className="text-brass"> (exemplo)</span>}
          </p>
        </div>
        <div className="mt-auto">
          <PriceTag product={product} />
        </div>
        {product.available ? (
          qty > 0 ? (
            <Stepper size="sm" value={qty} unit={product.unit} onChange={(v) => cart.setQty(product.id, v)} onRemove={() => cart.remove(product.id)} className="w-full" />
          ) : (
            <button type="button" onClick={add} className="h-9 w-full rounded-md border border-ink/20 text-sm font-semibold text-ink transition-colors hover:border-ink hover:bg-ink hover:text-white">
              Adicionar
            </button>
          )
        ) : (
          <button type="button" disabled className="h-9 w-full rounded-md border border-line text-sm font-semibold text-ash">
            Indisponível
          </button>
        )}
      </div>
    </article>
  );
}

export function ProductGrid({ products }: { products: Product[] }) {
  return (
    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
      {products.map((p) => (
        <ProductCard key={p.id} product={p} />
      ))}
    </div>
  );
}
