import { useMemo } from 'react';
import { LuCircleCheck, LuMessageCircle } from 'react-icons/lu';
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
        <p>Seu pedido foi registrado. Guarde este código para falar com o açougue.</p>
        <Link to="/" className="mt-3 inline-block font-semibold text-blood">Voltar ao início</Link>
      </EmptyState>
    );

  const text = orderMessage(receipt, receipt.store_name);
  const hasWa = !!receipt.whatsapp;

  return (
    <div className="mx-auto max-w-xl px-4 pt-8">
      <div className="flex animate-rise flex-col items-center text-center">
        <span className="flex size-16 items-center justify-center rounded-full bg-herb text-white">
          <LuCircleCheck className="size-8" />
        </span>
        <p className="mt-4 text-[11px] font-bold uppercase tracking-[0.25em] text-blood">Pedido {receipt.code}</p>
        <h1 className="mt-1 font-display text-4xl">Pedido recebido!</h1>
        <p className="mt-2 max-w-sm text-[15px] text-ash">
          {hasWa ? 'Agora envie o resumo pelo WhatsApp para o açougue confirmar.' : 'O açougue já recebeu seu pedido e vai entrar em contato.'}
        </p>
      </div>

      {hasWa && (
        <a href={waLink(receipt.whatsapp, text)} target="_blank" rel="noopener noreferrer" className="mt-6 flex h-14 w-full items-center justify-center gap-2 rounded-full bg-[#1f8f4e] text-[16px] font-bold text-white shadow-[var(--shadow-lift)] transition hover:bg-[#187a41]">
          <LuMessageCircle className="size-5" /> Enviar pedido no WhatsApp
        </a>
      )}

      <div className="mt-6 rounded-3xl bg-paper p-5 ring-1 ring-ink/5">
        <h2 className="font-display text-xl">Resumo</h2>
        <ul className="mt-3 flex flex-col gap-2 text-[14px]">
          {receipt.items.map((it, i) => (
            <li key={i} className="flex justify-between gap-3">
              <span>
                <span className="font-semibold">{qtyLabel(Number(it.quantity), it.unit)}</span> {it.name}
                {it.notes && <span className="block text-[12px] text-ash">Obs.: {it.notes}</span>}
              </span>
              <span className="tabular shrink-0">{money(it.line_total)}</span>
            </li>
          ))}
        </ul>
        <dl className="mt-3 flex flex-col gap-1.5 border-t border-ink/10 pt-3 text-[15px]">
          <div className="flex justify-between"><dt className="text-ash">Subtotal</dt><dd className="tabular">{money(receipt.subtotal)}</dd></div>
          {receipt.fulfillment === 'entrega' && <div className="flex justify-between"><dt className="text-ash">Entrega</dt><dd className="tabular">{receipt.delivery_fee > 0 ? money(receipt.delivery_fee) : 'a combinar'}</dd></div>}
          <div className="flex justify-between text-lg font-bold"><dt>Total estimado</dt><dd className="tabular">{money(receipt.total)}</dd></div>
        </dl>
        <div className="mt-4 grid gap-1 rounded-2xl bg-cream p-3 text-[14px]">
          <p><span className="text-ash">Recebimento:</span> {receipt.fulfillment === 'entrega' ? `Entrega · ${receipt.address}` : 'Retirada no açougue'}</p>
          <p><span className="text-ash">Pagamento:</span> {receipt.payment_method}</p>
          {receipt.notes && <p><span className="text-ash">Observações:</span> {receipt.notes}</p>}
        </div>
        {receipt.has_weight_items && <p className="mt-3 text-[12px] text-ash">Itens por quilo: o valor final é confirmado na pesagem.</p>}
      </div>

      <Link to="/" className="mt-6 block text-center text-sm font-semibold text-ash hover:text-ink">Voltar ao início</Link>
    </div>
  );
}
