import { useMemo } from 'react';
import { LuCheck, LuCircleCheck, LuMessageCircle } from 'react-icons/lu';
import { EmptyState } from '../components/ui';
import { money, qtyLabel } from '../lib/format';
import { Link } from '../lib/router';
import { orderMessage, waLink } from '../lib/whatsapp';
import type { OrderReceipt } from '../types';
import { RECEIPT_KEY } from './Checkout';

export function OrderDone({ code }: { code: string }) {
  const receipt = useMemo(() => {
    try {
      const r = JSON.parse(sessionStorage.getItem(RECEIPT_KEY) || 'null') as (OrderReceipt & { store_name: string }) | null;
      return r && r.code === code ? r : null;
    } catch {
      return null;
    }
  }, [code]);

  if (!receipt)
    return (
      <EmptyState icon={<LuCircleCheck />} title={`Pedido ${code}`}>
        <p>Seu pedido foi registrado. Use este código se precisar falar com o açougue.</p>
        <Link to="/" className="mt-3 inline-block font-semibold text-blood underline underline-offset-4">Voltar ao início</Link>
      </EmptyState>
    );

  const hasWa = !!receipt.whatsapp;

  return (
    <div className="container-page max-w-2xl pt-8 md:pt-14">
      <div className="flex items-start gap-4">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-md bg-herb text-white"><LuCheck className="size-7" /></span>
        <div>
          <h1 className="font-display text-[40px] font-bold leading-none">Pedido {receipt.code} registrado</h1>
          <p className="mt-2 text-[16px] text-white/75">{hasWa ? 'Falta um passo: envie o resumo pelo WhatsApp para o açougue confirmar.' : 'O açougue já recebeu e vai falar com você pelo telefone informado.'}</p>
        </div>
      </div>

      {hasWa && (
        <a href={waLink(receipt.whatsapp, orderMessage(receipt, receipt.store_name))} target="_blank" rel="noopener noreferrer" className="mt-6 flex h-14 w-full items-center justify-center gap-2 rounded-md bg-[#1d8a4b] text-[17px] font-bold text-white hover:bg-[#177540]">
          <LuMessageCircle className="size-5" /> Enviar pedido pelo WhatsApp
        </a>
      )}

      <div className="mt-8 rounded-xl bg-paper p-5 text-ink md:p-6">
        <h2 className="font-display text-2xl font-bold">Resumo</h2>
        <ul className="mt-3 divide-y divide-line text-[15px]">
          {receipt.items.map((it, i) => (
            <li key={i} className="flex justify-between gap-3 py-2.5">
              <span>
                <span className="font-semibold">{qtyLabel(Number(it.quantity), it.unit)}</span> {it.name}
                {it.notes && <span className="block text-[13px] text-ash">{it.notes}</span>}
              </span>
              <span className="tabular shrink-0">{money(it.line_total)}</span>
            </li>
          ))}
        </ul>
        <dl className="mt-2 flex flex-col gap-1.5 border-t border-line pt-3 text-[15px]">
          <div className="flex justify-between"><dt className="text-ash">Subtotal</dt><dd className="tabular">{money(receipt.subtotal)}</dd></div>
          {receipt.fulfillment === 'entrega' && <div className="flex justify-between"><dt className="text-ash">Entrega</dt><dd className="tabular">{receipt.delivery_fee > 0 ? money(receipt.delivery_fee) : 'A combinar'}</dd></div>}
          <div className="flex items-baseline justify-between"><dt className="font-semibold">Total estimado</dt><dd className="tabular font-display text-[28px] font-bold">{money(receipt.total)}</dd></div>
        </dl>
        <dl className="mt-4 grid gap-2 rounded-md bg-cream p-4 text-[14px] sm:grid-cols-2">
          <div><dt className="text-ash">Recebimento</dt><dd className="font-semibold">{receipt.fulfillment === 'entrega' ? `Entrega em ${receipt.address}` : 'Retirada no açougue'}</dd></div>
          <div><dt className="text-ash">Pagamento</dt><dd className="font-semibold">{receipt.payment_method}</dd></div>
          {receipt.notes && <div className="sm:col-span-2"><dt className="text-ash">Observações</dt><dd>{receipt.notes}</dd></div>}
        </dl>
        {receipt.has_weight_items && <p className="mt-3 text-[13px] text-ash">Itens por quilo: o valor final sai na pesagem.</p>}
      </div>

      <Link to="/" className="mt-6 block text-center text-sm font-semibold text-white/70 hover:text-white">Voltar ao início</Link>
    </div>
  );
}
