import { useState } from 'react';
import { LuArrowLeft, LuMapPin, LuMessageCircle, LuPhone, LuPrinter } from 'react-icons/lu';
import { useToast } from '../components/overlay';
import { Button, Card, cx, ErrorState, PageLoader } from '../components/ui';
import { errorMessage } from '../lib/errors';
import { dateTime, money, phoneMask, qtyLabel, STATUS, STATUS_ORDER } from '../lib/format';
import { Link } from '../lib/router';
import { waLink } from '../lib/whatsapp';
import { getOrder, setOrderStatus } from '../services/admin';
import type { OrderStatus } from '../types';
import { StatusBadge } from './Orders';
import { useAsync } from './useAsync';

const NEXT_MSG: Partial<Record<OrderStatus, string>> = {
  confirmado: 'seu pedido foi confirmado',
  preparacao: 'seu pedido está sendo preparado',
  pronto: 'seu pedido está pronto para retirada',
  saiu_entrega: 'seu pedido saiu para entrega',
  concluido: 'obrigado pela preferência',
  cancelado: 'seu pedido foi cancelado. Qualquer dúvida, fale com a gente',
};

export function OrderDetail({ code }: { code: string }) {
  const { data: order, setData, loading, error, reload } = useAsync(() => getOrder(code), [code]);
  const [saving, setSaving] = useState<OrderStatus | null>(null);
  const toast = useToast();

  if (loading) return <PageLoader />;
  if (error) return <ErrorState message={error} onRetry={() => reload()} />;
  if (!order) return <ErrorState message="Pedido não encontrado." />;

  const change = async (s: OrderStatus) => {
    if (s === order.status) return;
    setSaving(s);
    try {
      const updated = await setOrderStatus(order.id, s);
      setData({ ...order, ...updated, order_items: order.order_items });
      toast(`Status: ${STATUS[s].label}`);
    } catch (e) {
      toast(errorMessage(e), 'error');
    } finally {
      setSaving(null);
    }
  };

  const firstName = order.customer_name.split(' ')[0];
  const msg = `Olá, ${firstName}! Pedido ${order.code}: ${NEXT_MSG[order.status] ?? 'recebemos seu pedido'}.`;
  const statuses = STATUS_ORDER.filter((s) => s !== 'novo' && !(order.fulfillment === 'entrega' && s === 'pronto') && !(order.fulfillment === 'retirada' && s === 'saiu_entrega'));

  return (
    <div>
      <Link to="/admin/pedidos" className="mb-3 inline-flex items-center gap-1.5 text-sm font-semibold text-ash hover:text-ink print:hidden">
        <LuArrowLeft className="size-4" /> Pedidos
      </Link>
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-[12px] font-bold uppercase tracking-[0.2em] text-blood">Pedido #{order.code}</p>
          <h1 className="font-display text-3xl">{order.customer_name}</h1>
          <p className="text-[14px] text-ash">{dateTime(order.created_at)}</p>
        </div>
        <StatusBadge status={order.status} />
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
        <div className="flex flex-col gap-4">
          <Card className="p-5">
            <h2 className="font-display text-xl">Itens</h2>
            <ul className="mt-3 divide-y divide-ink/10">
              {order.order_items?.map((it) => (
                <li key={it.id} className="flex justify-between gap-3 py-2.5">
                  <span className="min-w-0">
                    <span className="font-bold">{qtyLabel(Number(it.quantity), it.unit)}</span> {it.product_name}
                    <span className="block text-[13px] text-ash">{money(it.unit_price)}/{it.unit === 'peca' ? 'peça' : it.unit}</span>
                    {it.notes && <span className="mt-1 block rounded-lg bg-brass/10 px-2 py-1 text-[13px] text-[#6b4f22]">Obs.: {it.notes}</span>}
                  </span>
                  <span className="tabular shrink-0 font-semibold">{money(it.line_total)}</span>
                </li>
              ))}
            </ul>
            <dl className="mt-2 flex flex-col gap-1 border-t border-ink/10 pt-3 text-[15px]">
              <div className="flex justify-between"><dt className="text-ash">Subtotal</dt><dd className="tabular">{money(order.subtotal)}</dd></div>
              {order.fulfillment === 'entrega' && <div className="flex justify-between"><dt className="text-ash">Entrega</dt><dd className="tabular">{money(order.delivery_fee)}</dd></div>}
              <div className="flex justify-between text-lg font-bold"><dt>Total estimado</dt><dd className="tabular">{money(order.total)}</dd></div>
            </dl>
            {order.has_weight_items && <p className="mt-2 text-[12px] text-ash">Tem itens por quilo: confirme o valor final após a pesagem.</p>}
          </Card>

          <Card className="p-5">
            <h2 className="font-display text-xl">Cliente</h2>
            <div className="mt-3 flex flex-col gap-2 text-[15px]">
              <p className="flex items-center gap-2"><LuPhone className="size-4 text-ash" /> {phoneMask(order.customer_phone)}</p>
              <p className="flex items-start gap-2">
                <LuMapPin className="mt-1 size-4 shrink-0 text-ash" />
                {order.fulfillment === 'entrega' ? <span><b>Entrega:</b> {order.address}</span> : <span><b>Retirada</b> no açougue</span>}
              </p>
              <p><span className="text-ash">Pagamento:</span> <b>{order.payment_method}</b></p>
              {order.notes && <p className="rounded-xl bg-cream p-3 text-[14px]"><span className="text-ash">Observações:</span> {order.notes}</p>}
            </div>
            <div className="mt-4 flex flex-wrap gap-2 print:hidden">
              <a href={waLink(order.customer_phone, msg)} target="_blank" rel="noopener noreferrer" className="inline-flex h-10 items-center gap-2 rounded-full bg-[#1f8f4e] px-4 text-sm font-semibold text-white hover:bg-[#187a41]">
                <LuMessageCircle className="size-4" /> Avisar no WhatsApp
              </a>
              <a href={`tel:${order.customer_phone}`} className="inline-flex h-10 items-center gap-2 rounded-full bg-paper px-4 text-sm font-semibold ring-1 ring-inset ring-ink/15">
                <LuPhone className="size-4" /> Ligar
              </a>
              <Button variant="outline" size="sm" className="h-10" icon={<LuPrinter className="size-4" />} onClick={() => window.print()}>Imprimir</Button>
            </div>
          </Card>
        </div>

        <Card className="h-fit p-5 print:hidden">
          <h2 className="font-display text-xl">Atualizar status</h2>
          <div className="mt-3 flex flex-col gap-2">
            {statuses.map((s) => (
              <button
                key={s}
                disabled={!!saving}
                onClick={() => change(s)}
                className={cx(
                  'flex h-11 items-center justify-between rounded-xl px-4 text-left text-[15px] font-semibold ring-1 ring-inset transition disabled:opacity-60',
                  order.status === s ? 'bg-ink text-cream ring-ink' : s === 'cancelado' ? 'bg-paper text-blood ring-blood/25 hover:bg-blood/5' : 'bg-paper ring-ink/15 hover:ring-ink/30',
                )}
              >
                {STATUS[s].label}
                {saving === s && <span className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent" />}
              </button>
            ))}
          </div>
          <p className="mt-3 text-[12px] text-ash">Depois de mudar, use “Avisar no WhatsApp” para mandar a mensagem pronta ao cliente.</p>
        </Card>
      </div>
    </div>
  );
}
