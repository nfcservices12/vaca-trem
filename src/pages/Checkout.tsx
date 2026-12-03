import { useEffect, useState } from 'react';
import { LuArrowLeft, LuCircleAlert, LuStore, LuTruck } from 'react-icons/lu';
import { Button, cx, EmptyState, Field, Input, PageLoader, Select, Textarea } from '../components/ui';
import { orderErrorMessage } from '../lib/errors';
import { money, phoneMask, qtyLabel } from '../lib/format';
import { Link, navigate } from '../lib/router';
import { validateCheckout, type CheckoutForm, type FormErrors } from '../lib/validation';
import { createOrder } from '../services/orders';
import { useCart } from '../state/cart';
import { useStore } from '../state/store';

const PROFILE_KEY = 'vt-customer';
export const RECEIPT_KEY = 'vt-last-order';

export function Checkout() {
  const cart = useCart();
  const { settings, loading, reload } = useStore();
  const [form, setForm] = useState<CheckoutForm>(() => {
    let saved: Partial<CheckoutForm> = {};
    try {
      saved = JSON.parse(localStorage.getItem(PROFILE_KEY) || '{}');
    } catch {
      /* ignore */
    }
    return { name: saved.name ?? '', phone: saved.phone ?? '', address: saved.address ?? '', fulfillment: 'retirada', payment: '', notes: '' };
  });
  const [errors, setErrors] = useState<FormErrors<CheckoutForm>>({});
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  useEffect(() => {
    if (!settings) return;
    setForm((f) => ({
      ...f,
      fulfillment: !settings.pickup_enabled && settings.delivery_enabled ? 'entrega' : f.fulfillment,
      payment: f.payment && settings.payment_methods.includes(f.payment) ? f.payment : settings.payment_methods[0] ?? '',
    }));
  }, [settings]);

  if (loading) return <PageLoader />;
  if (!settings) return null;
  if (cart.count === 0)
    return (
      <EmptyState title="Carrinho vazio">
        <Link to="/catalogo" className="font-semibold text-blood">Ir para o catálogo</Link>
      </EmptyState>
    );

  const fee = form.fulfillment === 'entrega' ? settings.delivery_fee : 0;
  const total = cart.subtotal + fee;
  const set = <K extends keyof CheckoutForm>(k: K, v: CheckoutForm[K]) => {
    setForm((f) => ({ ...f, [k]: v }));
    if (errors[k]) setErrors((e) => ({ ...e, [k]: undefined }));
  };

  const submit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    setServerError(null);
    const e = validateCheckout(form);
    setErrors(e);
    if (Object.keys(e).length) {
      document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
      return;
    }
    setSubmitting(true);
    try {
      const receipt = await createOrder({
        customer_name: form.name,
        customer_phone: form.phone,
        fulfillment: form.fulfillment,
        address: form.address,
        payment_method: form.payment,
        notes: form.notes,
        items: cart.lines.filter((l) => cart.entries.find((e) => e.productId === l.productId)?.product?.available),
      });
      try {
        localStorage.setItem(PROFILE_KEY, JSON.stringify({ name: form.name, phone: form.phone, address: form.address }));
        sessionStorage.setItem(RECEIPT_KEY, JSON.stringify({ ...receipt, store_name: settings.name }));
      } catch {
        /* ignore */
      }
      cart.clear();
      navigate(`/pedido/${receipt.code}`, { replace: true });
    } catch (err) {
      setServerError(orderErrorMessage(err));
      reload();
    } finally {
      setSubmitting(false);
    }
  };

  const options = [
    settings.pickup_enabled && { v: 'retirada' as const, label: 'Retirar no açougue', sub: 'Sem taxa', icon: LuStore },
    settings.delivery_enabled && { v: 'entrega' as const, label: 'Receber em casa', sub: settings.delivery_fee > 0 ? `Taxa ${money(settings.delivery_fee)}` : 'Taxa a combinar', icon: LuTruck },
  ].filter(Boolean) as { v: 'retirada' | 'entrega'; label: string; sub: string; icon: typeof LuStore }[];

  return (
    <div className="mx-auto max-w-5xl px-4 pt-4">
      <Link to="/carrinho" className="mb-3 inline-flex items-center gap-1.5 text-sm font-semibold text-ash hover:text-ink">
        <LuArrowLeft className="size-4" /> Carrinho
      </Link>
      <h1 className="font-display text-4xl">Finalizar pedido</h1>
      <p className="mt-1 text-[15px] text-ash">O pagamento é feito na entrega ou na retirada.</p>

      <form onSubmit={submit} noValidate className="mt-6 grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="flex flex-col gap-5">
          <fieldset className="flex flex-col gap-4 rounded-3xl bg-paper p-5 ring-1 ring-ink/5">
            <legend className="sr-only">Seus dados</legend>
            <h2 className="font-display text-xl">Seus dados</h2>
            <Field label="Nome" htmlFor="name" error={errors.name}>
              <Input id="name" autoComplete="name" value={form.name} onChange={(e) => set('name', e.target.value)} invalid={!!errors.name} maxLength={80} />
            </Field>
            <Field label="Telefone / WhatsApp" htmlFor="phone" error={errors.phone}>
              <Input id="phone" type="tel" inputMode="tel" autoComplete="tel" value={form.phone} onChange={(e) => set('phone', phoneMask(e.target.value))} placeholder="(31) 99999-0000" invalid={!!errors.phone} />
            </Field>
          </fieldset>

          <fieldset className="flex flex-col gap-4 rounded-3xl bg-paper p-5 ring-1 ring-ink/5">
            <legend className="sr-only">Recebimento</legend>
            <h2 className="font-display text-xl">Como quer receber?</h2>
            <div className="grid gap-2 sm:grid-cols-2" role="radiogroup">
              {options.map((o) => (
                <button
                  type="button"
                  role="radio"
                  aria-checked={form.fulfillment === o.v}
                  key={o.v}
                  onClick={() => set('fulfillment', o.v)}
                  className={cx('flex items-center gap-3 rounded-2xl p-4 text-left ring-1 ring-inset transition', form.fulfillment === o.v ? 'bg-ink text-cream ring-ink' : 'bg-cream ring-ink/15 hover:ring-ink/30')}
                >
                  <o.icon className="size-6 shrink-0" />
                  <span>
                    <span className="block font-semibold">{o.label}</span>
                    <span className={cx('text-[13px]', form.fulfillment === o.v ? 'text-cream/70' : 'text-ash')}>{o.sub}</span>
                  </span>
                </button>
              ))}
            </div>
            {form.fulfillment === 'entrega' && (
              <Field label="Endereço de entrega" htmlFor="address" error={errors.address} hint="Rua, número, bairro e ponto de referência.">
                <Textarea id="address" autoComplete="street-address" value={form.address} onChange={(e) => set('address', e.target.value)} invalid={!!errors.address} maxLength={300} className="min-h-20" />
              </Field>
            )}
            {form.fulfillment === 'retirada' && settings.address && <p className="text-[14px] text-ash">Retirada em: <span className="text-ink">{settings.address}</span></p>}
          </fieldset>

          <fieldset className="flex flex-col gap-4 rounded-3xl bg-paper p-5 ring-1 ring-ink/5">
            <legend className="sr-only">Pagamento</legend>
            <h2 className="font-display text-xl">Pagamento</h2>
            <Field label="Forma de pagamento preferida" htmlFor="payment" error={errors.payment}>
              <Select id="payment" value={form.payment} onChange={(e) => set('payment', e.target.value)} invalid={!!errors.payment}>
                {settings.payment_methods.map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </Select>
            </Field>
            <Field label="Observações do pedido" htmlFor="notes" error={errors.notes} hint="Opcional. Ex.: troco para R$ 100, entregar após as 17h.">
              <Textarea id="notes" value={form.notes} onChange={(e) => set('notes', e.target.value)} maxLength={500} className="min-h-20" />
            </Field>
          </fieldset>
        </div>

        <aside className="h-fit rounded-3xl bg-paper p-5 shadow-[var(--shadow-card)] ring-1 ring-ink/5 lg:sticky lg:top-24">
          <h2 className="font-display text-2xl">Seu pedido</h2>
          <ul className="mt-3 flex flex-col gap-2 border-b border-ink/10 pb-3 text-[14px]">
            {cart.entries.filter((e) => e.product?.available).map((e) => (
              <li key={e.productId} className="flex justify-between gap-3">
                <span className="min-w-0">
                  <span className="font-semibold">{qtyLabel(e.quantity, e.product!.unit)}</span> {e.product!.name}
                  {e.notes && <span className="block truncate text-[12px] text-ash">Obs.: {e.notes}</span>}
                </span>
                <span className="tabular shrink-0">{money(e.lineTotal)}</span>
              </li>
            ))}
          </ul>
          <dl className="mt-3 flex flex-col gap-1.5 text-[15px]">
            <div className="flex justify-between"><dt className="text-ash">Subtotal</dt><dd className="tabular">{money(cart.subtotal)}</dd></div>
            {form.fulfillment === 'entrega' && (
              <div className="flex justify-between"><dt className="text-ash">Entrega</dt><dd className="tabular">{fee > 0 ? money(fee) : 'a combinar'}</dd></div>
            )}
            <div className="mt-1 flex justify-between text-lg font-bold"><dt>Total estimado</dt><dd className="tabular">{money(total)}</dd></div>
          </dl>
          {cart.hasWeight && <p className="mt-2 text-[12px] text-ash">Valor final conforme a pesagem dos itens por quilo.</p>}

          {serverError && (
            <p className="mt-4 flex gap-2 rounded-xl bg-blood/10 p-3 text-[13px] font-semibold text-blood" role="alert">
              <LuCircleAlert className="mt-0.5 size-4 shrink-0" /> {serverError}
            </p>
          )}

          <Button type="submit" size="lg" className="mt-5 w-full" loading={submitting}>
            Enviar pedido
          </Button>
          <p className="mt-2 text-center text-[12px] text-ash">Na próxima tela você confirma pelo WhatsApp.</p>
        </aside>
      </form>
    </div>
  );
}
