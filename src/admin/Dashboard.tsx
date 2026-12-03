import type { ReactNode } from 'react';
import { LuArrowRight, LuCircleAlert, LuInfo, LuPackage, LuReceipt } from 'react-icons/lu';
import { Card, cx, ErrorState, PageLoader } from '../components/ui';
import { money } from '../lib/format';
import { Link } from '../lib/router';
import { dashboardStats } from '../services/admin';
import { ORDERS_REFRESH_MS } from '../config';
import { PageHeader } from './Layout';
import { OrderRow, OrdersTable } from './Orders';
import { useAsync } from './useAsync';

export function Dashboard() {
  const { data, loading, error, reload } = useAsync(dashboardStats, [], ORDERS_REFRESH_MS);
  if (loading) return <PageLoader />;
  if (error || !data) return <ErrorState message={error ?? 'Erro ao carregar.'} onRetry={() => reload()} />;

  return (
    <div>
      <PageHeader title="Início" subtitle={new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })} />

      {data.newCount > 0 && (
        <Link to="/admin/pedidos?status=novo" className="mb-4 flex items-center justify-between rounded-[10px] bg-blood px-4 py-3.5 font-semibold text-white">
          <span className="flex items-center gap-2"><LuReceipt className="size-5" /> {data.newCount} {data.newCount === 1 ? 'pedido novo' : 'pedidos novos'} esperando</span>
          <LuArrowRight className="size-5" />
        </Link>
      )}

      {data.demoCount > 0 && (
        <div className="mb-4 flex gap-3 rounded-[10px] bg-[#f6efdc] p-4 text-[14px] text-brass border border-brass/30">
          <LuInfo className="mt-0.5 size-5 shrink-0" />
          <p>
            Há <b>{data.demoCount} produtos de exemplo</b> no site, com preços fictícios. Edite com os dados reais ou apague em{' '}
            <Link to="/admin/produtos" className="font-bold underline">Produtos</Link>.
          </p>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Pedidos pendentes" value={data.pending} tone={data.pending ? 'alert' : undefined} to="/admin/pedidos" />
        <Stat label="Pedidos hoje" value={data.ordersToday} sub={`${data.ordersMonth} no mês`} to="/admin/pedidos?status=todos" />
        <Stat label="Produtos" value={data.productCount} sub={`${data.unavailable} ${data.unavailable === 1 ? 'indisponível' : 'indisponíveis'}`} to="/admin/produtos" />
        <Stat label="Indisponíveis" value={data.unavailable} tone={data.unavailable ? 'warn' : undefined} to="/admin/produtos?filtro=indisponiveis" />
      </div>

      <Card className="mt-4 p-5">
        <div className="flex items-baseline justify-between">
          <h2 className="font-display text-xl font-bold">Vendas registradas</h2>
          <span className="text-[12px] text-ash">pedidos concluídos</span>
        </div>
        <div className="mt-4 grid grid-cols-3 gap-3">
          <Money label="Hoje" value={data.salesToday} />
          <Money label="7 dias" value={data.salesWeek} />
          <Money label="Este mês" value={data.salesMonth} sub={`${data.doneMonth} ${data.doneMonth === 1 ? 'pedido' : 'pedidos'}`} />
        </div>
        <p className="mt-3 flex gap-1.5 text-[12px] text-ash">
          <LuCircleAlert className="mt-px size-3.5 shrink-0" /> Valores estimados no pedido; itens por quilo podem mudar na pesagem.
        </p>
      </Card>

      <div className="mt-6 flex items-end justify-between">
        <h2 className="font-display text-2xl font-bold">Últimos pedidos</h2>
        <Link to="/admin/pedidos?status=todos" className="flex items-center gap-1 text-sm font-semibold text-ash hover:text-ink">Ver todos <LuArrowRight className="size-4" /></Link>
      </div>
      {data.latest.length === 0 ? (
        <Card className="mt-3 flex flex-col items-center gap-2 p-8 text-center text-ash">
          <LuPackage className="size-8" />
          <p>Nenhum pedido ainda. Eles aparecem aqui assim que um cliente finalizar no site.</p>
        </Card>
      ) : (
        <div className="mt-3">
          <OrdersTable orders={data.latest} />
          <ul className="flex flex-col gap-2 lg:hidden">{data.latest.map((o) => <OrderRow key={o.id} order={o} />)}</ul>
        </div>
      )}
    </div>
  );
}

function Stat({ label, value, sub, tone, to }: { label: string; value: ReactNode; sub?: string; tone?: 'alert' | 'warn'; to: string }) {
  return (
    <Link to={to} className={cx('flex flex-col gap-1 rounded-[10px] border p-4 transition-colors', tone === 'alert' ? 'border-ink bg-ink text-white' : 'border-line bg-paper hover:border-ink/40')}>
      <span className={cx('text-[12px] font-semibold', tone === 'alert' ? 'text-bone/70' : 'text-ash')}>{label}</span>
      <span className={cx('tabular font-display text-[44px] font-bold leading-none', tone === 'warn' && 'text-blood')}>{value}</span>
      {sub && <span className={cx('text-[12px]', tone === 'alert' ? 'text-bone/60' : 'text-ash')}>{sub}</span>}
    </Link>
  );
}

function Money({ label, value, sub }: { label: string; value: number; sub?: string }) {
  return (
    <div className="min-w-0">
      <p className="text-[12px] font-semibold text-ash">{label}</p>
      <p className="tabular truncate text-lg font-bold sm:text-2xl">{money(value)}</p>
      {sub && <p className="text-[12px] text-ash">{sub}</p>}
    </div>
  );
}
