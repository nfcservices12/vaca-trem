import { useMemo, useState } from 'react';
import { LuChevronRight, LuRefreshCw, LuSearch, LuStore, LuTruck } from 'react-icons/lu';
import { Button, cx, EmptyState, ErrorState, PageLoader } from '../components/ui';
import { ORDERS_REFRESH_MS } from '../config';
import { dateTime, money, normalize, phoneMask, STATUS, STATUS_ORDER } from '../lib/format';
import { Link, navigate, type Route } from '../lib/router';
import { listOrders } from '../services/admin';
import type { Order, OrderStatus } from '../types';
import { PageHeader } from './Layout';
import { useAsync } from './useAsync';

type Filter = OrderStatus | 'abertos' | 'todos';

export function StatusBadge({ status }: { status: OrderStatus }) {
  return <span className={cx('inline-flex whitespace-nowrap rounded-md px-2.5 py-1 text-[12px] font-bold ring-1 ring-inset', STATUS[status].tone)}>{STATUS[status].label}</span>;
}

export function OrderRow({ order }: { order: Order }) {
  const count = order.order_items?.length ?? 0;
  return (
    <li>
      <Link to={`/admin/pedidos/${order.code}`} className={cx('flex items-center gap-3 rounded-[10px] border bg-paper p-3.5 transition-colors hover:border-ink/40', order.status === 'novo' ? 'border-blood/50' : 'border-line')}>
        <span className={cx('flex size-10 shrink-0 items-center justify-center rounded-md', order.fulfillment === 'entrega' ? 'bg-ink text-cream' : 'bg-bone text-ink')}>
          {order.fulfillment === 'entrega' ? <LuTruck className="size-5" /> : <LuStore className="size-5" />}
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-x-2">
            <span className="font-bold">{order.customer_name}</span>
            <span className="text-[12px] font-semibold text-ash">#{order.code}</span>
          </span>
          <span className="block text-[13px] text-ash">
            {dateTime(order.created_at)} · {count} {count === 1 ? 'item' : 'itens'} · <span className="tabular font-semibold text-ink">{money(order.total)}</span>
          </span>
          <span className="mt-1.5 block"><StatusBadge status={order.status} /></span>
        </span>
        <LuChevronRight className="size-5 shrink-0 text-ash" />
      </Link>
    </li>
  );
}


export function OrdersTable({ orders }: { orders: Order[] }) {
  return (
    <div className="hidden overflow-hidden rounded-[10px] border border-line bg-paper lg:block">
      <table className="w-full text-left text-[14px]">
        <thead className="border-b border-line bg-cream text-[13px] text-ash">
          <tr>
            <th className="px-4 py-3 font-semibold">Pedido</th>
            <th className="px-4 py-3 font-semibold">Cliente</th>
            <th className="px-4 py-3 font-semibold">Recebimento</th>
            <th className="px-4 py-3 font-semibold">Itens</th>
            <th className="px-4 py-3 text-right font-semibold">Total</th>
            <th className="px-4 py-3 font-semibold">Status</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {orders.map((o) => (
            <tr key={o.id} onClick={() => navigate(`/admin/pedidos/${o.code}`)} className={cx('cursor-pointer transition-colors hover:bg-cream', o.status === 'novo' && 'bg-blood/[0.04]')}>
              <td className="px-4 py-3">
                <Link to={`/admin/pedidos/${o.code}`} className="font-semibold hover:text-blood">#{o.code}</Link>
                <span className="block text-[12px] text-ash">{dateTime(o.created_at)}</span>
              </td>
              <td className="px-4 py-3">
                <span className="font-semibold">{o.customer_name}</span>
                <span className="block text-[12px] text-ash">{phoneMask(o.customer_phone)}</span>
              </td>
              <td className="px-4 py-3">
                <span className="flex items-center gap-1.5">{o.fulfillment === 'entrega' ? <LuTruck className="size-4" /> : <LuStore className="size-4" />}{o.fulfillment === 'entrega' ? 'Entrega' : 'Retirada'}</span>
                <span className="block text-[12px] text-ash">{o.payment_method}</span>
              </td>
              <td className="max-w-[240px] px-4 py-3 text-smoke">
                <span className="line-clamp-2">{o.order_items?.map((i) => i.product_name).join(', ') || '—'}</span>
              </td>
              <td className="tabular px-4 py-3 text-right font-display text-lg font-bold">{money(o.total)}</td>
              <td className="px-4 py-3"><StatusBadge status={o.status} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Orders({ route }: { route: Route }) {
  const filter = (route.query.get('status') as Filter) || 'abertos';
  const { data, loading, error, reload } = useAsync(() => listOrders({ status: filter, limit: 200 }), [filter], ORDERS_REFRESH_MS);
  const [q, setQ] = useState('');

  const list = useMemo(() => {
    const t = normalize(q.trim());
    if (!t || !data) return data ?? [];
    return data.filter((o) => normalize(`${o.code} ${o.customer_name} ${o.customer_phone}`).includes(t.replace(/^#/, '')));
  }, [data, q]);

  const tabs: { v: Filter; label: string }[] = [
    { v: 'abertos', label: 'Em aberto' },
    ...STATUS_ORDER.map((s) => ({ v: s as Filter, label: STATUS[s].label })),
    { v: 'todos', label: 'Todos' },
  ];

  return (
    <div>
      <PageHeader
        title="Pedidos"
        subtitle="Atualiza sozinho a cada 30 segundos."
        actions={<Button variant="outline" size="sm" icon={<LuRefreshCw className="size-4" />} onClick={() => reload()}>Atualizar</Button>}
      />
      <div className="no-scrollbar -mx-4 mb-3 flex gap-2 overflow-x-auto px-4 lg:mx-0 lg:flex-wrap lg:px-0">
        {tabs.map((t) => (
          <button key={t.v} onClick={() => navigate(`/admin/pedidos?status=${t.v}`, { replace: true })} className={cx('h-9 shrink-0 rounded-md px-3.5 text-sm font-semibold transition', filter === t.v ? 'bg-ink text-cream' : 'bg-paper border border-ink/15 hover:ring-ink/30')}>
            {t.label}
          </button>
        ))}
      </div>
      <div className="relative mb-4">
        <LuSearch className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-ash" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar por nome, telefone ou código" className="h-11 w-full rounded-xl bg-paper pl-10 pr-3 text-[16px] border border-ink/15 focus:outline-none focus:ring-2 focus:ring-blood sm:text-sm" />
      </div>
      {loading ? (
        <PageLoader />
      ) : error ? (
        <ErrorState message={error} onRetry={() => reload()} />
      ) : list.length === 0 ? (
        <EmptyState title="Nenhum pedido aqui">{filter === 'abertos' ? 'Todos os pedidos foram concluídos.' : 'Troque o filtro para ver outros pedidos.'}</EmptyState>
      ) : (
        <>
          <OrdersTable orders={list} />
          <ul className="flex flex-col gap-2 lg:hidden">{list.map((o) => <OrderRow key={o.id} order={o} />)}</ul>
        </>
      )}
    </div>
  );
}
