import { useEffect, useState } from 'react';
import { LuArrowLeft, LuInfo, LuShoppingBag } from 'react-icons/lu';
import { useToast } from '../components/overlay';
import { PriceTag, ProductCard } from '../components/ProductCard';
import { ProductImage } from '../components/ProductImage';
import { Stepper, WeightPresets } from '../components/QuantityPicker';
import { Badge, Button, EmptyState, ErrorState, PageLoader, Textarea } from '../components/ui';
import { isWeight, money, priceOf, qtyLabel } from '../lib/format';
import { Link, navigate } from '../lib/router';
import { useCart } from '../state/cart';
import { useStore } from '../state/store';

export function ProductPage({ id }: { id: string }) {
  const { productById, categories, products, loading, error, reload, settings } = useStore();
  const cart = useCart();
  const toast = useToast();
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
        <Link to="/catalogo" className="font-semibold text-blood">Voltar ao catálogo</Link>
      </EmptyState>
    );

  const category = categories.find((c) => c.id === product.category_id);
  const inCart = cart.qtyOf(product.id) > 0;
  const total = Math.round(priceOf(product) * qty * 100) / 100;
  const related = products.filter((p) => p.id !== product.id && p.available && p.category_id === product.category_id).slice(0, 4);
  const ordersOff = settings && !settings.accepting_orders;

  const save = () => {
    if (inCart) {
      cart.setQty(product.id, qty);
      cart.setNotes(product.id, notes);
      toast('Carrinho atualizado');
    } else {
      cart.add(product, qty, notes);
      toast(`${product.name} no carrinho`);
    }
    navigate('/catalogo' + (category ? `?cat=${category.slug}` : ''));
  };

  return (
    <div className="mx-auto max-w-6xl px-4 pt-4">
      <button onClick={() => history.length > 1 ? history.back() : navigate('/catalogo')} className="mb-3 inline-flex items-center gap-1.5 text-sm font-semibold text-ash hover:text-ink">
        <LuArrowLeft className="size-4" /> Voltar
      </button>

      <div className="grid gap-6 md:grid-cols-2 md:gap-10">
        <div className="relative aspect-square overflow-hidden rounded-3xl bg-bone md:aspect-[4/5]">
          <ProductImage product={product} categorySlug={category?.slug} sizes="large" />
          <div className="absolute left-3 top-3 flex gap-1.5">
            {product.is_demo && <Badge tone="demo">Produto de exemplo</Badge>}
          </div>
        </div>

        <div className="flex flex-col gap-5 pb-32 md:pb-0">
          <div className="flex flex-col gap-2">
            {category && (
              <Link to={`/catalogo?cat=${category.slug}`} className="text-[11px] font-bold uppercase tracking-[0.25em] text-blood">
                {category.name}
              </Link>
            )}
            <h1 className="font-display text-[34px] leading-tight text-ink">{product.name}</h1>
            <PriceTag product={product} large />
            {product.description && <p className="text-[15px] leading-relaxed text-ink/75">{product.description}</p>}
          </div>

          {!product.available ? (
            <div className="rounded-2xl bg-bone p-4 text-[15px] font-semibold text-ink">Este produto está indisponível no momento.</div>
          ) : (
            <>
              <div className="flex flex-col gap-3">
                <span className="text-sm font-semibold">{weight ? 'Quanto você quer? (aproximado)' : 'Quantidade'}</span>
                {weight && <WeightPresets value={qty} onChange={setQty} />}
                <Stepper value={qty} unit={product.unit} onChange={setQty} />
                {weight && (
                  <p className="flex gap-2 rounded-xl bg-brass/10 p-3 text-[13px] leading-snug text-[#6b4f22]">
                    <LuInfo className="mt-0.5 size-4 shrink-0" />
                    Produto vendido por peso. O valor final pode mudar um pouco conforme a pesagem no balcão.
                  </p>
                )}
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="obs" className="text-sm font-semibold">Observação para este item <span className="font-normal text-ash">(opcional)</span></label>
                <Textarea id="obs" maxLength={200} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder={weight ? 'Ex.: cortar em bifes finos, tirar a gordura' : 'Ex.: bem passado, separar em 2 pacotes'} className="min-h-20" />
              </div>

              <div className="safe-bottom fixed inset-x-0 bottom-0 z-30 border-t border-ink/10 bg-cream/95 px-4 pt-3 backdrop-blur-md md:static md:border-0 md:bg-transparent md:p-0">
                <Button size="lg" className="w-full" onClick={save} disabled={!!ordersOff} icon={<LuShoppingBag className="size-5" />}>
                  {inCart ? 'Atualizar carrinho' : 'Adicionar'} · {weight ? '≈ ' : ''}{money(total)}
                </Button>
                <p className="mt-1.5 text-center text-[12px] text-ash">
                  {ordersOff ? 'Pedidos pelo site pausados no momento.' : `${qtyLabel(qty, product.unit)} × ${money(priceOf(product))}`}
                </p>
              </div>
            </>
          )}
        </div>
      </div>

      {related.length > 0 && (
        <section className="pt-12">
          <h2 className="mb-4 font-display text-2xl">Combina com</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} categorySlug={category?.slug} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
