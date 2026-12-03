import { useMemo, useState } from 'react';
import { LuPencil, LuPlus, LuSearch, LuStar, LuTrash2 } from 'react-icons/lu';
import { ConfirmDialog, useToast } from '../components/overlay';
import { ProductImage } from '../components/ProductImage';
import { Badge, Button, cx, EmptyState, ErrorState, PageLoader, Select } from '../components/ui';
import { errorMessage } from '../lib/errors';
import { money, normalize, onSale, UNIT_LABEL } from '../lib/format';
import { Link, navigate, useRoute } from '../lib/router';
import { deleteDemoProducts, deleteProduct, listCategories, listProducts, updateProduct } from '../services/admin';
import type { Product } from '../types';
import { PageHeader } from './Layout';
import { useAsync } from './useAsync';

type Filter = 'todos' | 'indisponiveis' | 'destaques' | 'promocoes' | 'exemplos';

export function Products() {
  const route = useRoute();
  const filter = (route.query.get('filtro') as Filter) || 'todos';
  const { data, setData, loading, error, reload } = useAsync(() => Promise.all([listProducts(), listCategories()]), []);
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const [toDelete, setToDelete] = useState<Product | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [confirmDemo, setConfirmDemo] = useState(false);
  const toast = useToast();

  const products = data?.[0] ?? [];
  const categories = data?.[1] ?? [];
  const catName = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);

  const list = useMemo(() => {
    const t = normalize(q.trim());
    return products.filter((p) => {
      if (cat && p.category_id !== cat) return false;
      if (filter === 'indisponiveis' && p.available) return false;
      if (filter === 'destaques' && !p.featured) return false;
      if (filter === 'promocoes' && !onSale(p)) return false;
      if (filter === 'exemplos' && !p.is_demo) return false;
      return !t || normalize(p.name).includes(t);
    });
  }, [products, q, cat, filter]);

  const patch = async (p: Product, values: Partial<Product>, msg: string) => {
    setBusy(p.id);
    try {
      const updated = await updateProduct(p.id, values);
      setData([products.map((x) => (x.id === p.id ? updated : x)), categories]);
      toast(msg);
    } catch (e) {
      toast(errorMessage(e), 'error');
    } finally {
      setBusy(null);
    }
  };

  const doDelete = async () => {
    if (!toDelete) return;
    setDeleting(true);
    try {
      await deleteProduct(toDelete);
      setData([products.filter((x) => x.id !== toDelete.id), categories]);
      toast('Produto excluído');
      setToDelete(null);
    } catch (e) {
      toast(errorMessage(e), 'error');
    } finally {
      setDeleting(false);
    }
  };

  const doDeleteDemo = async () => {
    setDeleting(true);
    try {
      const n = await deleteDemoProducts();
      setData([products.filter((x) => !x.is_demo), categories]);
      toast(`${n} exemplos excluídos`);
      setConfirmDemo(false);
    } catch (e) {
      toast(errorMessage(e), 'error');
    } finally {
      setDeleting(false);
    }
  };

  if (loading) return <PageLoader />;
  if (error) return <ErrorState message={error} onRetry={() => reload()} />;

  const demoCount = products.filter((p) => p.is_demo).length;
  const filters: { v: Filter; label: string }[] = [
    { v: 'todos', label: `Todos (${products.length})` },
    { v: 'indisponiveis', label: 'Indisponíveis' },
    { v: 'destaques', label: 'Destaques' },
    { v: 'promocoes', label: 'Promoções' },
    ...(demoCount ? [{ v: 'exemplos' as Filter, label: `Exemplos (${demoCount})` }] : []),
  ];

  return (
    <div>
      <PageHeader
        title="Produtos"
        subtitle="Mudanças aparecem no site em até 1 minuto."
        actions={<Button icon={<LuPlus className="size-4" />} onClick={() => navigate('/admin/produtos/novo')}>Novo produto</Button>}
      />

      {demoCount > 0 && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-brass/10 p-4 text-[14px] text-[#6b4f22] ring-1 ring-inset ring-brass/30">
          <p><b>{demoCount} produtos de exemplo</b> com preços fictícios. Edite e desmarque “exemplo”, ou apague todos.</p>
          <Button size="sm" variant="danger" onClick={() => setConfirmDemo(true)}>Apagar exemplos</Button>
        </div>
      )}

      <div className="no-scrollbar -mx-4 mb-3 flex gap-2 overflow-x-auto px-4 lg:mx-0 lg:px-0">
        {filters.map((f) => (
          <button key={f.v} onClick={() => navigate(`/admin/produtos${f.v === 'todos' ? '' : `?filtro=${f.v}`}`, { replace: true })} className={cx('h-9 shrink-0 rounded-full px-3.5 text-sm font-semibold', filter === f.v ? 'bg-ink text-cream' : 'bg-paper ring-1 ring-inset ring-ink/15')}>
            {f.label}
          </button>
        ))}
      </div>
      <div className="mb-4 grid gap-2 sm:grid-cols-[1fr_220px]">
        <div className="relative">
          <LuSearch className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-ash" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar produto" className="h-12 w-full rounded-xl bg-paper pl-10 pr-3 text-[16px] ring-1 ring-inset ring-ink/15 focus:outline-none focus:ring-2 focus:ring-blood" />
        </div>
        <Select value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Filtrar categoria">
          <option value="">Todas as categorias</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </Select>
      </div>

      {list.length === 0 ? (
        <EmptyState title="Nenhum produto">
          {products.length === 0 ? <Link to="/admin/produtos/novo" className="font-semibold text-blood">Cadastrar o primeiro produto</Link> : 'Nada com esse filtro.'}
        </EmptyState>
      ) : (
        <ul className="flex flex-col gap-2">
          {list.map((p) => {
            const c = p.category_id ? catName.get(p.category_id) : undefined;
            return (
              <li key={p.id} className={cx('flex flex-col gap-3 rounded-2xl bg-paper p-3 shadow-[var(--shadow-card)] ring-1 ring-ink/5 sm:flex-row sm:items-center', busy === p.id && 'opacity-60')}>
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <Link to={`/admin/produtos/${p.id}`} className="size-16 shrink-0 overflow-hidden rounded-xl bg-bone">
                    <ProductImage product={p} categorySlug={c?.slug} sizes="thumb" />
                  </Link>
                  <div className="min-w-0 flex-1">
                    <Link to={`/admin/produtos/${p.id}`} className="block truncate font-bold hover:text-blood">{p.name}</Link>
                    <p className="text-[13px] text-ash">{c?.name ?? 'Sem categoria'}</p>
                    <p className="tabular text-[14px]">
                      {onSale(p) ? (
                        <><b className="text-blood">{money(p.promo_price!)}</b> <s className="text-ash">{money(p.price)}</s></>
                      ) : (
                        <b>{money(p.price)}</b>
                      )}
                      <span className="text-ash">/{UNIT_LABEL[p.unit]}</span>
                    </p>
                    <div className="mt-1 flex flex-wrap gap-1">
                      {p.is_demo && <Badge tone="demo">Exemplo</Badge>}
                      {!p.available && <Badge tone="off">Indisponível</Badge>}
                      {p.featured && <Badge tone="star">Destaque</Badge>}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 border-t border-ink/5 pt-2 sm:border-0 sm:pt-0">
                  <button
                    onClick={() => patch(p, { available: !p.available }, p.available ? 'Marcado como indisponível' : 'Disponível de novo')}
                    disabled={busy === p.id}
                    className={cx('h-9 flex-1 rounded-full px-3 text-[13px] font-semibold ring-1 ring-inset sm:flex-none', p.available ? 'bg-herb/10 text-herb ring-herb/30' : 'bg-ink/5 text-ash ring-ink/15')}
                  >
                    {p.available ? 'Disponível' : 'Indisponível'}
                  </button>
                  <button onClick={() => patch(p, { featured: !p.featured }, p.featured ? 'Tirado dos destaques' : 'Destacado na página inicial')} disabled={busy === p.id} className={cx('flex size-9 items-center justify-center rounded-full ring-1 ring-inset', p.featured ? 'bg-ink text-brass ring-ink' : 'text-ash ring-ink/15')} aria-label={p.featured ? 'Remover destaque' : 'Destacar'}>
                    <LuStar className={cx('size-4', p.featured && 'fill-current')} />
                  </button>
                  <Link to={`/admin/produtos/${p.id}`} className="flex size-9 items-center justify-center rounded-full text-ink ring-1 ring-inset ring-ink/15" aria-label="Editar">
                    <LuPencil className="size-4" />
                  </Link>
                  <button onClick={() => setToDelete(p)} className="flex size-9 items-center justify-center rounded-full text-blood ring-1 ring-inset ring-blood/25" aria-label="Excluir">
                    <LuTrash2 className="size-4" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <ConfirmDialog open={!!toDelete} title="Excluir produto?" message={<>“{toDelete?.name}” sai do site. Pedidos antigos continuam com o nome registrado.</>} confirmLabel="Excluir" danger loading={deleting} onClose={() => setToDelete(null)} onConfirm={doDelete} />
      <ConfirmDialog open={confirmDemo} title="Apagar produtos de exemplo?" message={`Os ${demoCount} produtos marcados como exemplo serão excluídos. Produtos reais não são afetados.`} confirmLabel="Apagar exemplos" danger loading={deleting} onClose={() => setConfirmDemo(false)} onConfirm={doDeleteDemo} />
    </div>
  );
}
