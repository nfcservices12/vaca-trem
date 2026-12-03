import { useEffect, useState } from 'react';
import { LuArrowLeft, LuScale, LuStore, LuTruck } from 'react-icons/lu';
import { useToast } from '../components/overlay';
import { PriceTag, ProductGrid } from '../components/ProductCard';
import { ProductImage } from '../components/ProductImage';
import { Stepper, WeightPresets } from '../components/QuantityPicker';
import { Badge, Button, EmptyState, ErrorState, PageLoader, Textarea } from '../components/ui';
import { discountPct, isWeight, money, onSale, priceOf, qtyLabel, UNIT_LABEL } from '../lib/format';
import { Link, navigate } from '../lib/router';
import { useCart } from '../state/cart';
import { useStore } from '../state/store';
import { useUi } from '../state/ui';

export function ProductPage({ id }: { id: string }) {
  const { productById, categories, products, loading, error, reload, settings } = useStore();
  const cart = useCart();
  const toast = useToast();
  const { openCart } = useUi();
  const product = productById.get(id);
  const weight = product ? isWeight(product.unit) : false;
  const [qty, setQty] = useState(1);
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (!product) return;
    const inCart = cart.lines.find((l) => l.productId === product.id);
    setQty(inCart?.quantity ?? (isWeight(product.unit) ? 0.5 : 1));
    setNotes(inCart?.notes ?? '');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product?.id]);

  if (loading) return <PageLoader />;
  if (error) return <ErrorState message={error} onRetry={reload} />;
  if (!product)
    return (
      <EmptyState title="Produto não encontrado">
        <Link to="/catalogo" className="font-semibold text-blood underline underline-offset-4">Voltar ao catálogo</Link>
      </EmptyState>
    );

  const category = categories.find((c) => c.id === product.category_id);
  const inCart = cart.qtyOf(product.id) > 0;
  const total = Math.round(priceOf(product) * qty * 100) / 100;
  const related = products.filter((p) => p.id !== product.id && p.available && p.category_id === product.category_id).slice(0, 4);
  const ordersOff = !!settings && !settings.accepting_orders;

  const save = () => {
    if (inCart) {
      cart.setQty(product.id, qty);
      cart.setNotes(product.id, notes);
      toast('Carrinho atualizado', 'ok', { label: 'Ver carrinho', onClick: openCart });
    } else {
      cart.add(product, qty, notes);
      toast(`${product.name} no carrinho`, 'ok', { label: 'Ver carrinho', onClick: openCart });
    }
  };

  return (
    <div className="container-page pt-4 md:pt-8">
      <nav className="mb-4 hidden text-[13px] text-white/60 md:block" aria-label="Você está em">
        <Link to="/" className="hover:text-white">Início</Link> <span aria-hidden>/</span>{' '}
        {category ? <Link to={`/catalogo?cat=${category.slug}`} className="hover:text-white">{category.name}</Link> : <Link to="/catalogo" className="hover:text-white">Catálogo</Link>}{' '}
        <span aria-hidden>/</span> <span className="text-white">{product.name}</span>
      </nav>
      <button onClick={() => (history.length > 1 ? history.back() : navigate('/catalogo'))} className="mb-3 inline-flex items-center gap-1.5 text-sm font-semibold text-white/75 md:hidden">
        <LuArrowLeft className="size-4" /> Voltar
      </button>

      <div className="grid gap-6 md:grid-cols-2 md:gap-12">
        <div className="relative aspect-square overflow-hidden rounded-xl bg-[#141414] md:sticky md:top-[150px] md:self-start">
          <ProductImage product={product} categorySlug={category?.slug} sizes="large" />
          {onSale(product) && <span className="absolute left-3 top-3 rounded bg-tag px-2 py-1 font-display text-xl font-bold leading-none text-blood">-{discountPct(product)}%</span>}
        </div>

        <div className="flex flex-col gap-6 pb-36 md:pb-0">
          <div className="flex flex-col gap-3">
            {category && <Link to={`/catalogo?cat=${category.slug}`} className="w-fit text-sm font-semibold text-tag hover:underline">{category.name}</Link>}
            <h1 className="font-display text-[40px] font-bold leading-[0.95] tracking-tight md:text-[52px]">{product.name}</h1>
            {product.is_demo && <Badge tone="demo" className="w-fit">Produto de exemplo, preço fictício</Badge>}
            <PriceTag product={product} size="lg" onDark />
            {product.description && <p className="max-w-prose text-[16px] leading-relaxed text-white/75">{product.description}</p>}
          </div>

          {!product.available ? (
            <div className="rounded-md bg-paper p-4 font-semibold text-ink">Este produto está indisponível hoje.</div>
          ) : (
            <div className="flex flex-col gap-5 rounded-xl bg-paper p-5 text-ink md:p-6">
              <div className="flex flex-col gap-3">
                <span className="font-semibold">{weight ? 'Quanto você quer?' : 'Quantidade'}</span>
                {weight && <WeightPresets value={qty} onChange={setQty} />}
                <div className="flex items-center gap-4">
                  <Stepper value={qty} unit={product.unit} onChange={setQty} className="w-[190px]" />
                  <span className="text-[14px] text-ash">
                    {weight ? 'Toque no peso para digitar, ou segure o + / −' : `${UNIT_LABEL[product.unit]}`}
                  </span>
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="obs" className="font-semibold">Como quer o corte? <span className="font-normal text-ash">(opcional)</span></label>
                <Textarea id="obs" maxLength={200} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder={weight ? 'Ex.: bifes finos, tirar a gordura, moer duas vezes' : 'Ex.: separar em dois pacotes'} className="min-h-20" />
              </div>

              <div className="safe-bottom fixed inset-x-0 bottom-0 z-30 border-t border-line bg-paper px-4 pt-3 md:static md:border-0 md:p-0">
                <div className="mb-2 flex items-baseline justify-between md:mb-3">
                  <span className="text-[14px] text-ash">{qtyLabel(qty, product.unit)} × {money(priceOf(product))}</span>
                  <span className="tabular font-display text-2xl font-bold">{weight && '≈ '}{money(total)}</span>
                </div>
                <Button size="lg" className="w-full" onClick={save} disabled={ordersOff}>
                  {ordersOff ? 'Pedidos pausados' : inCart ? 'Atualizar carrinho' : 'Adicionar ao carrinho'}
                </Button>
              </div>
            </div>
          )}

          <ul className="flex flex-col gap-3 rounded-md border border-white/12 bg-wine-dark p-4 text-[14px] text-white/80">
            {weight && <li className="flex gap-3"><LuScale className="mt-0.5 size-4 shrink-0 text-tag" /> Vendido por peso. O valor final pode variar um pouco conforme a pesagem.</li>}
            {settings?.pickup_enabled && <li className="flex gap-3"><LuStore className="mt-0.5 size-4 shrink-0 text-tag" /> Retirada no balcão sem taxa.</li>}
            {settings?.delivery_enabled && <li className="flex gap-3"><LuTruck className="mt-0.5 size-4 shrink-0 text-tag" /> Entrega {settings.delivery_fee > 0 ? `por ${money(settings.delivery_fee)}` : 'com taxa a combinar'}.</li>}
          </ul>
        </div>
      </div>

      {related.length > 0 && (
        <section className="pt-16">
          <h2 className="mb-5 font-display text-[32px] font-bold leading-none">Mais de {category?.name ?? 'nossos produtos'}</h2>
          <ProductGrid products={related} />
        </section>
      )}
    </div>
  );
}
