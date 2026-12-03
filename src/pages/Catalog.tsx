import { useEffect, useMemo, useState } from 'react';
import { LuSearch, LuX } from 'react-icons/lu';
import { ProductCard } from '../components/ProductCard';
import { cx, EmptyState, ErrorState, PageLoader } from '../components/ui';
import { normalize, onSale } from '../lib/format';
import { navigate, type Route } from '../lib/router';
import { useStore } from '../state/store';

export function Catalog({ route }: { route: Route }) {
  const { categories, products, loading, error, reload } = useStore();
  const cat = route.query.get('cat') ?? 'todos';
  const [q, setQ] = useState(route.query.get('q') ?? '');

  // Mantém a busca no endereço (dá para compartilhar o link).
  useEffect(() => {
    const t = window.setTimeout(() => {
      const params = new URLSearchParams();
      if (cat !== 'todos') params.set('cat', cat);
      if (q.trim()) params.set('q', q.trim());
      const qs = params.toString();
      const next = `/catalogo${qs ? `?${qs}` : ''}`;
      if (`#${next}` !== window.location.hash) navigate(next, { replace: true });
    }, 250);
    return () => clearTimeout(t);
  }, [q, cat]);

  const slugOf = useMemo(() => new Map(categories.map((c) => [c.id, c.slug])), [categories]);
  const catId = categories.find((c) => c.slug === cat)?.id;

  const list = useMemo(() => {
    const term = normalize(q.trim());
    return products
      .filter((p) => {
        if (cat === 'ofertas') return onSale(p);
        if (cat !== 'todos') return p.category_id === catId;
        return true;
      })
      .filter((p) => !term || normalize(`${p.name} ${p.description ?? ''}`).includes(term))
      .sort((a, b) => Number(b.available) - Number(a.available));
  }, [products, cat, catId, q]);

  if (loading) return <PageLoader />;
  if (error) return <ErrorState message={error} onRetry={reload} />;

  const chips = [
    { slug: 'todos', name: 'Todos' },
    ...(products.some(onSale) ? [{ slug: 'ofertas', name: 'Ofertas' }] : []),
    ...categories.map((c) => ({ slug: c.slug, name: c.name })),
  ];
  const current = chips.find((c) => c.slug === cat);

  const setCat = (slug: string) => {
    const params = new URLSearchParams();
    if (slug !== 'todos') params.set('cat', slug);
    if (q.trim()) params.set('q', q.trim());
    const qs = params.toString();
    navigate(`/catalogo${qs ? `?${qs}` : ''}`, { replace: true });
  };

  return (
    <div className="mx-auto max-w-6xl px-4 pt-6">
      <h1 className="font-display text-4xl text-ink">Catálogo</h1>
      <p className="mt-1 text-[15px] text-ash">Preços atualizados pelo açougue. Itens por quilo têm valor final conforme a pesagem.</p>

      <div className="sticky top-16 z-20 -mx-4 mt-5 bg-cream/95 px-4 pb-3 pt-2 backdrop-blur-md">
        <div className="relative">
          <LuSearch className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-ash" />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Buscar picanha, linguiça, frango…"
            className="h-12 w-full rounded-full bg-paper pl-12 pr-11 text-[16px] ring-1 ring-inset ring-ink/15 placeholder:text-ash/60 focus:outline-none focus:ring-2 focus:ring-blood"
            aria-label="Buscar produtos"
          />
          {q && (
            <button onClick={() => setQ('')} className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-2 text-ash hover:bg-ink/5" aria-label="Limpar busca">
              <LuX className="size-4" />
            </button>
          )}
        </div>
        <div className="no-scrollbar -mx-4 mt-3 flex gap-2 overflow-x-auto px-4" role="tablist" aria-label="Categorias">
          {chips.map((c) => (
            <button
              key={c.slug}
              role="tab"
              aria-selected={cat === c.slug}
              onClick={() => setCat(c.slug)}
              className={cx(
                'h-9 shrink-0 rounded-full px-4 text-sm font-semibold transition',
                cat === c.slug ? (c.slug === 'ofertas' ? 'bg-blood text-white' : 'bg-ink text-cream') : 'bg-paper text-ink ring-1 ring-inset ring-ink/15 hover:ring-ink/30',
              )}
            >
              {c.name}
            </button>
          ))}
        </div>
      </div>

      <p className="mb-3 mt-2 text-sm text-ash">
        {list.length} {list.length === 1 ? 'produto' : 'produtos'}
        {current && current.slug !== 'todos' ? ` em ${current.name}` : ''}
        {q.trim() ? ` para “${q.trim()}”` : ''}
      </p>

      {list.length === 0 ? (
        <EmptyState icon={<LuSearch />} title="Nada encontrado">
          Tente outro nome ou veja todas as categorias.
        </EmptyState>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
          {list.map((p) => (
            <ProductCard key={p.id} product={p} categorySlug={p.category_id ? slugOf.get(p.category_id) : undefined} />
          ))}
        </div>
      )}
    </div>
  );
}
