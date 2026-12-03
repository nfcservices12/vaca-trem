import type { OrderReceipt } from '../types';
import { money, qtyLabel } from './format';

/** Número com DDI 55 para o link wa.me. */
export function waNumber(raw: string) {
  const d = (raw || '').replace(/\D/g, '');
  if (!d) return '';
  if ((d.length === 10 || d.length === 11) && !d.startsWith('55')) return `55${d}`;
  return d;
}

export function waLink(number: string, text: string) {
  const n = waNumber(number);
  return `https://wa.me/${n}?text=${encodeURIComponent(text)}`;
}

/** Mensagem do pedido montada com os valores que o banco recalculou. */
export function orderMessage(r: OrderReceipt, storeName: string) {
  const lines: string[] = [];
  lines.push(`*Novo pedido ${r.code}* – ${storeName}`);
  lines.push('');
  lines.push(`*Cliente:* ${r.customer_name}`);
  lines.push(`*Telefone:* ${r.customer_phone}`);
  lines.push(`*Recebimento:* ${r.fulfillment === 'entrega' ? 'Entrega' : 'Retirada no açougue'}`);
  if (r.fulfillment === 'entrega' && r.address) lines.push(`*Endereço:* ${r.address}`);
  lines.push(`*Pagamento:* ${r.payment_method}`);
  lines.push('');
  lines.push('*Itens*');
  for (const it of r.items) {
    lines.push(`• ${qtyLabel(Number(it.quantity), it.unit)} – ${it.name} (${money(it.line_total)})`);
    if (it.notes) lines.push(`   _Obs.: ${it.notes}_`);
  }
  lines.push('');
  lines.push(`Subtotal: ${money(r.subtotal)}`);
  if (r.fulfillment === 'entrega') lines.push(`Entrega: ${r.delivery_fee > 0 ? money(r.delivery_fee) : 'a combinar'}`);
  lines.push(`*Total estimado: ${money(r.total)}*`);
  if (r.has_weight_items) lines.push('_Itens por peso: o valor final depende da pesagem._');
  if (r.notes) {
    lines.push('');
    lines.push(`*Observações:* ${r.notes}`);
  }
  return lines.join('\n');
}
