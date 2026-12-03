import { LuCheck, LuPlus } from 'react-icons/lu';
import { discountPct, isWeight, money, onSale, priceOf, UNIT_LABEL } from '../lib/format';
import { Link } from '../lib/router';
import { useCart } from '../state/cart';
import type { Product } from '../types';
import { useToast } from './overlay';
import { ProductImage } from './ProductImage';
import { Badge, cx } from './ui';

export function PriceTag({ product, large }: { product: Product; large?: boolean }) {
  const sale = onSale(product);
  return (
    <div className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-0.5">
      <span className={cx('tabular font-bold text-ink', large ? 'text-3xl' : 'text-[17px]', sale && 'text-blood')}>
        {money(priceOf(product))}
        {large && <span className="ml-1 text-base font-semibold text-ash">/{UNIT_LABEL[product.unit]}</span>}
      </span>
      {sale && <span className={cx('tabular text-ash line-through', large ? 'text-base' : 'text-[13px]')}>{money(product.price)}</span>}
      {!large && <span className="w-full text-[12px] font-semibold text-ash">por {UNIT_LABEL[product.unit]}</span>}
    </div>
  );
}

export function ProductCard({ product, categorySlug }: { product: Product; categorySlug?: string }) {
  const cart = useCart();
  const toast = useToast();
  const inCart = cart.qtyOf(product.id) > 0;
  const weight = isWeight(product.unit);

  const quickAdd = () => {
    cart.add(product, weight ? 0.5 : 1);
    toast(`${product.name} no carrinho`);
  };

  return (
    <article className={cx('group relative flex flex-col overflow-hidden rounded-[var(--radius-card)] bg-paper shadow-[var(--shadow-card)] ring-1 ring-ink/5 transition hover:-translate-y-0.5 hover:shadow-[var(--shadow-lift)]', !product.available && 'opacity-70')}>
      <Link to={`/produto/${product.id}`} className="relative block aspect-[4/3] overflow-hidden bg-bone" aria-label={product.name}>
        <ProductImage product={product} categorySlug={categorySlug} className="transition duration-500 group-hover:scale-[1.03]" />
        <div className="absolute left-2.5 top-2.5 flex flex-wrap gap-1.5">
          {onSale(product) && <Badge tone="sale">-{discountPct(product)}%</Badge>}
          {!product.available && <Badge tone="off">Indisponível</Badge>}
          {product.is_demo && <Badge tone="demo">Exemplo</Badge>}
        </div>
      </Link>
      <div className="flex flex-1 flex-col gap-2 p-3.5">
        <Link to={`/produto/${product.id}`} className="line-clamp-2 text-[15px] font-bold leading-snug text-ink hover:text-blood">
          {product.name}
        </Link>
        <div className="mt-auto flex items-end justify-between gap-2">
          <PriceTag product={product} />
          {product.available && (
            <button
              type="button"
              onClick={quickAdd}
              aria-label={`Adicionar ${product.name}`}
              className={cx('flex size-10 shrink-0 items-center justify-center rounded-full transition active:scale-90', inCart ? 'bg-herb text-white' : 'bg-ink text-cream hover:bg-blood')}
            >
              {inCart ? <LuCheck className="size-5" /> : <LuPlus className="size-5" />}
            </button>
          )}
        </div>
        {weight && product.available && <p className="text-[12px] leading-tight text-ash">Adiciona 500 g · ajuste no produto</p>}
      </div>
    </article>
  );
}
