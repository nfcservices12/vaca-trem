import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { LuSearch, LuX } from 'react-icons/lu';
import { ProductGrid } from '../components/ProductCard';
import { cx, EmptyState, ErrorState, GridSkeleton, Select } from '../components/ui';
import { normalize, onSale, priceOf } from '../lib/format';
import { Link, navigate, type Route } from '../lib/router';
import { useStore } from '../state/store';

type Sort = 'relevancia' | 'menor' | 'maior' | 'nome' | 'desconto';

export function Catalog({ route }: { route: Route }) {
  const { categories, products, loading, error, reload } = useStore();
  const cat = route.query.get('cat') ?? 'todos';
  const urlQ = route.query.get('q') ?? '';
  const sort = (route.query.get('ordem') as Sort) || 'relevancia';
  const onlyAvailable = route.query.get('disponiveis') === '1';
  const [q, setQ] = useState(urlQ);

  // Busca do topo (computador) atualiza a busca desta página.
  useEffect(() => setQ(urlQ), [urlQ]);

  const setParam = (changes: Record<string, string | null>) => {
    const params = new URLSearchParams(route.query);
    for (const [k, v] of Object.entries(changes)) {
      if (v == null || v === '' || (k === 'cat' && v === 'todos') || (k === 'ordem' && v === 'relevancia')) params.delete(k);
      else params.set(k, v);
    }
    const qs = params.toString();
    navigate(`/catalogo${qs ? `?${qs}` : ''}`, { replace: true });
  };

  // Busca digitada no celular entra no endereço com atraso.
  useEffect(() => {
    if (q.trim() === urlQ.trim()) return;
    const t = window.setTimeout(() => setParam({ q: q.trim() || null }), 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  const catId = categories.find((c) => c.slug === cat)?.id;
  const counts = useMemo(() => {
    const m = new Map<string, number>();
    products.forEach((p) => p.category_id && m.set(p.category_id, (m.get(p.category_id) ?? 0) + 1));
    return m;
  }, [products]);
  const dealsCount = products.filter(onSale).length;

  const list = useMemo(() => {
    const term = normalize(urlQ.trim());
    const filtered = products
      .filter((p) => (cat === 'ofertas' ? onSale(p) : cat === 'todos' ? true : p.category_id === catId))
      .filter((p) => !onlyAvailable || p.available)
      .filter((p) => !term || normalize(`${p.name} ${p.description ?? ''}`).includes(term));
    const sorted = [...filtered];
    if (sort === 'menor') sorted.sort((a, b) => priceOf(a) - priceOf(b));
    else if (sort === 'maior') sorted.sort((a, b) => priceOf(b) - priceOf(a));
    else if (sort === 'nome') sorted.sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
    else if (sort === 'desconto') sorted.sort((a, b) => (onSale(b) ? 1 - priceOf(b) / b.price : 0) - (onSale(a) ? 1 - priceOf(a) / a.price : 0));
    return sorted.sort((a, b) => Number(b.available) - Number(a.available));
  }, [products, cat, catId, urlQ, sort, onlyAvailable]);

  if (error) return <ErrorState message={error} onRetry={reload} />;

  const title = cat === 'ofertas' ? 'Ofertas' : cat === 'todos' ? 'Todos os produtos' : categories.find((c) => c.slug === cat)?.name ?? 'Catálogo';
  const chips = [
    { slug: 'todos', name: 'Todos' },
    ...(dealsCount ? [{ slug: 'ofertas', name: 'Ofertas' }] : []),
    ...categories.map((c) => ({ slug: c.slug, name: c.name })),
  ];

  const sortSelect = (
    <Select value={sort} onChange={(e) => setParam({ ordem: e.target.value })} aria-label="Ordenar" className="h-10 w-auto min-w-[170px] text-[15px]">
      <option value="relevancia">Mais relevantes</option>
      <option value="menor">Menor preço</option>
      <option value="maior">Maior preço</option>
      <option value="desconto">Maior desconto</option>
      <option value="nome">Nome (A a Z)</option>
    </Select>
  );

  return (
    <div className="container-page pt-5 md:pt-8">
      <nav className="mb-3 hidden text-[13px] text-white/60 md:block" aria-label="Você está em">
        <Link to="/" className="hover:text-white">Início</Link> <span aria-hidden>/</span> <span className="text-white">{title}</span>
      </nav>

      <div className="grid gap-8 md:grid-cols-[220px_1fr]">
        {/* Filtros (computador) */}
        <aside className="hidden md:block">
          <div className="sticky top-[150px] flex flex-col gap-6">
            <div>
              <h2 className="mb-2 font-display text-lg font-semibold">Categorias</h2>
              <ul className="flex flex-col">
                <SideItem active={cat === 'todos'} onClick={() => setParam({ cat: 'todos' })} count={products.length}>Todos</SideItem>
                {dealsCount > 0 && <SideItem active={cat === 'ofertas'} onClick={() => setParam({ cat: 'ofertas' })} count={dealsCount} accent>Ofertas</SideItem>}
                {categories.map((c) => (
                  <SideItem key={c.id} active={cat === c.slug} onClick={() => setParam({ cat: c.slug })} count={counts.get(c.id) ?? 0}>{c.name}</SideItem>
                ))}
              </ul>
            </div>
            <label className="flex cursor-pointer items-center gap-2.5 text-[15px]">
              <input type="checkbox" checked={onlyAvailable} onChange={(e) => setParam({ disponiveis: e.target.checked ? '1' : null })} className="size-4 accent-[var(--color-tag)]" />
              Só disponíveis hoje
            </label>
          </div>
        </aside>

        <div className="min-w-0">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h1 className="font-display text-[38px] font-bold leading-none md:text-[44px]">{title}</h1>
              <p className="mt-1.5 text-[14px] text-white/65">
                {loading ? 'Carregando…' : `${list.length} ${list.length === 1 ? 'produto' : 'produtos'}`}
                {urlQ.trim() && ` para “${urlQ.trim()}”`}
              </p>
            </div>
            <div className="hidden md:block">{sortSelect}</div>
          </div>

          {/* Busca e filtros (celular) */}
          <div className="sticky top-16 z-20 -mx-4 mt-4 border-b border-white/10 bg-wine px-4 pb-3 pt-2 md:hidden">
            <div className="relative">
              <LuSearch className="pointer-events-none absolute left-3.5 top-1/2 size-[18px] -translate-y-1/2 text-ash" />
              <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar corte, linguiça, kit…" aria-label="Buscar produtos" className="h-11 w-full rounded-md border border-transparent bg-paper pl-10 pr-10 text-[16px] text-ink focus:border-tag focus:outline-none" />
              {q && (
                <button onClick={() => setQ('')} className="absolute right-1 top-1/2 -translate-y-1/2 rounded p-2 text-ash" aria-label="Limpar busca"><LuX className="size-4" /></button>
              )}
            </div>
            <div className="no-scrollbar -mx-4 mt-3 flex gap-2 overflow-x-auto px-4" role="tablist" aria-label="Categorias">
              {chips.map((c) => (
                <button key={c.slug} role="tab" aria-selected={cat === c.slug} onClick={() => setParam({ cat: c.slug })} className={cx('h-9 shrink-0 rounded-md border px-3.5 text-sm font-semibold', cat === c.slug ? 'border-white bg-paper text-ink' : c.slug === 'ofertas' ? 'border-tag/50 text-tag' : 'border-white/25 text-white')}>
                  {c.name}
                </button>
              ))}
            </div>
            <div className="mt-3 flex items-center justify-between gap-3">
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={onlyAvailable} onChange={(e) => setParam({ disponiveis: e.target.checked ? '1' : null })} className="size-4 accent-[var(--color-blood)]" />
                Só disponíveis
              </label>
              {sortSelect}
            </div>
          </div>

          <div className="mt-6">
            {loading ? (
              <GridSkeleton />
            ) : list.length === 0 ? (
              <EmptyState icon={<LuSearch />} title="Nada encontrado">
                <p>Confira a grafia ou veja outra categoria.</p>
                <button onClick={() => { setQ(''); setParam({ q: null, cat: 'todos', disponiveis: null }); }} className="mt-3 font-semibold text-tag underline underline-offset-4">Limpar filtros</button>
              </EmptyState>
            ) : (
              <ProductGrid products={list} />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function SideItem({ active, onClick, count, accent, children }: { active: boolean; onClick: () => void; count: number; accent?: boolean; children: ReactNode }) {
  return (
    <li>
      <button onClick={onClick} aria-current={active || undefined} className={cx('flex w-full items-center justify-between rounded-md px-2.5 py-2 text-left text-[15px] transition-colors', active ? 'bg-paper font-semibold text-ink' : 'hover:bg-white/10', !active && accent && 'font-semibold text-tag')}>
        <span>{children}</span>
        <span className={cx('tabular text-[13px]', active ? 'text-ash' : 'text-white/50')}>{count}</span>
      </button>
    </li>
  );
}
