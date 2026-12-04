import { useEffect, useState, type ReactNode } from 'react';
import { LuArrowLeft, LuCircleAlert, LuLock, LuStore, LuTruck } from 'react-icons/lu';
import { AddressFields } from '../components/AddressFields';
import { Button, cx, EmptyState, Field, Input, PageLoader, Textarea } from '../components/ui';
import { cityFromAddress, emptyAddress, formatAddress, type AddressParts } from '../lib/address';
import { orderErrorMessage } from '../lib/errors';
import { money, phoneMask, qtyLabel } from '../lib/format';
import { Link, navigate } from '../lib/router';
import { validateCheckout, type CheckoutForm, type FormErrors } from '../lib/validation';
import { createOrder } from '../services/orders';
import { useCart } from '../state/cart';
import { useStore } from '../state/store';

const PROFILE_KEY = 'vt-customer';
export const RECEIPT_KEY = 'vt-last-order';

function Step({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  return (
    <fieldset className="border-b border-line pb-8 last:border-0 last:pb-0">
      <legend className="mb-5 flex items-center gap-3">
        <span className="flex size-8 items-center justify-center rounded-md bg-ink font-display text-lg font-bold text-white">{n}</span>
        <span className="font-display text-[26px] font-bold leading-none">{title}</span>
      </legend>
      <div className="flex flex-col gap-4">{children}</div>
    </fieldset>
  );
}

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
  const [addr, setAddr] = useState<AddressParts>(() => {
    try {
      return { ...emptyAddress, ...(JSON.parse(localStorage.getItem(PROFILE_KEY) || '{}').addr ?? {}) };
    } catch {
      return emptyAddress;
    }
  });
  const [addrErrors, setAddrErrors] = useState<{ street?: string; number?: string }>({});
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
        <Link to="/catalogo" className="font-semibold text-blood underline underline-offset-4">Ir para o catálogo</Link>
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
    const storeCity = cityFromAddress(settings.address);
    const fullAddress = form.fulfillment === 'entrega' ? formatAddress({ ...addr, city: addr.city || (storeCity ? `${storeCity.city} - ${storeCity.uf}` : '') }) : '';
    const ae: { street?: string; number?: string } = {};
    if (form.fulfillment === 'entrega') {
      if (addr.street.trim().length < 3) ae.street = 'Informe a rua.';
      if (!addr.number.trim()) ae.number = 'Informe o número (ou "s/n").';
    }
    setAddrErrors(ae);
    const e = validateCheckout({ ...form, address: fullAddress });
    if (Object.keys(ae).length) delete e.address;
    setErrors(e);
    if (Object.keys(e).length || Object.keys(ae).length) {
      window.setTimeout(() => document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(), 0);
      return;
    }
    setSubmitting(true);
    try {
      const receipt = await createOrder({
        customer_name: form.name,
        customer_phone: form.phone,
        fulfillment: form.fulfillment,
        address: fullAddress,
        payment_method: form.payment,
        notes: form.notes,
        items: cart.lines.filter((l) => cart.entries.find((x) => x.productId === l.productId)?.product?.available),
      });
      try {
        localStorage.setItem(PROFILE_KEY, JSON.stringify({ name: form.name, phone: form.phone, addr }));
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
    settings.delivery_enabled && { v: 'entrega' as const, label: 'Receber em casa', sub: settings.delivery_fee > 0 ? `Taxa de ${money(settings.delivery_fee)}` : 'Taxa a combinar', icon: LuTruck },
  ].filter(Boolean) as { v: 'retirada' | 'entrega'; label: string; sub: string; icon: typeof LuStore }[];

  return (
    <div className="container-page pt-5 md:pt-10">
      <Link to="/carrinho" className="mb-3 inline-flex items-center gap-1.5 text-sm font-semibold text-white/75 hover:text-white">
        <LuArrowLeft className="size-4" /> Voltar ao carrinho
      </Link>
      <h1 className="font-display text-[44px] font-bold leading-none">Finalizar pedido</h1>
      <p className="mt-2 text-[15px] text-white/65">Você paga na retirada, no açougue. Nada é cobrado pelo site.</p>

      <form onSubmit={submit} noValidate className="mt-8 grid gap-10 lg:grid-cols-[1fr_380px]">
        <div className="flex flex-col gap-8 rounded-xl bg-paper p-5 text-ink md:p-8">
          <Step n={1} title="Seus dados">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Nome" htmlFor="name" error={errors.name}>
                <Input id="name" autoComplete="name" value={form.name} onChange={(e) => set('name', e.target.value)} invalid={!!errors.name} maxLength={80} />
              </Field>
              <Field label="Telefone com WhatsApp" htmlFor="phone" error={errors.phone}>
                <Input id="phone" type="tel" inputMode="tel" autoComplete="tel" value={form.phone} onChange={(e) => set('phone', phoneMask(e.target.value))} placeholder="(31) 99999-0000" invalid={!!errors.phone} />
              </Field>
            </div>
          </Step>

          <Step n={2} title={options.length > 1 ? 'Como quer receber' : 'Retirada no açougue'}>
            {options.length > 1 && <div className="grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Forma de recebimento">
              {options.map((o) => {
                const on = form.fulfillment === o.v;
                return (
                  <button type="button" role="radio" aria-checked={on} key={o.v} onClick={() => set('fulfillment', o.v)} className={cx('flex items-center gap-3 rounded-md border-2 p-4 text-left transition-colors', on ? 'border-ink bg-cream' : 'border-line hover:border-ink/40')}>
                    <span className={cx('flex size-5 shrink-0 items-center justify-center rounded-full border-2', on ? 'border-blood' : 'border-ink/30')}>{on && <span className="size-2.5 rounded-full bg-blood" />}</span>
                    <o.icon className="size-6 shrink-0 text-ink" />
                    <span>
                      <span className="block font-semibold">{o.label}</span>
                      <span className="text-[13px] text-ash">{o.sub}</span>
                    </span>
                  </button>
                );
              })}
            </div>}
            {form.fulfillment === 'entrega' ? (
              <>
                <AddressFields value={addr} onChange={(v) => { setAddr(v); setAddrErrors({}); }} store={cityFromAddress(settings.address)} errors={addrErrors} />
                {errors.address && <p className="text-[13px] font-medium text-blood">{errors.address}</p>}
              </>
            ) : (
              settings.address && <p className="text-[15px] text-smoke">Retire em <span className="font-semibold text-ink">{settings.address}</span></p>
            )}
          </Step>

          <Step n={3} title="Pagamento">
            <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Forma de pagamento">
              {settings.payment_methods.map((m) => {
                const on = form.payment === m;
                return (
                  <button type="button" role="radio" aria-checked={on} key={m} onClick={() => set('payment', m)} className={cx('h-11 rounded-md border-2 px-4 text-[15px] font-semibold transition-colors', on ? 'border-ink bg-ink text-white' : 'border-line hover:border-ink/40')}>
                    {m}
                  </button>
                );
              })}
            </div>
            {errors.payment && <p className="text-[13px] font-medium text-blood">{errors.payment}</p>}
            <Field label="Observações do pedido" htmlFor="notes" error={errors.notes} hint="Opcional. Ex.: troco para R$ 100, retiro depois das 17h.">
              <Textarea id="notes" value={form.notes} onChange={(e) => set('notes', e.target.value)} maxLength={500} className="min-h-20" />
            </Field>
          </Step>
        </div>

        <aside className="h-fit rounded-xl bg-paper p-5 text-ink lg:sticky lg:top-[150px]">
          <h2 className="font-display text-2xl font-bold">Seu pedido</h2>
          <ul className="mt-3 flex flex-col gap-3 border-b border-line pb-4 text-[14px]">
            {cart.entries.filter((x) => x.product?.available).map((x) => (
              <li key={x.productId} className="flex justify-between gap-3">
                <span className="min-w-0">
                  <span className="font-semibold">{qtyLabel(x.quantity, x.product!.unit)}</span> {x.product!.name}
                  {x.notes && <span className="block truncate text-[13px] text-ash">{x.notes}</span>}
                </span>
                <span className="tabular shrink-0">{money(x.lineTotal)}</span>
              </li>
            ))}
          </ul>
          <dl className="mt-4 flex flex-col gap-1.5 text-[15px]">
            <div className="flex justify-between"><dt className="text-ash">Subtotal</dt><dd className="tabular">{money(cart.subtotal)}</dd></div>
            {form.fulfillment === 'entrega' && <div className="flex justify-between"><dt className="text-ash">Entrega</dt><dd className="tabular">{fee > 0 ? money(fee) : 'A combinar'}</dd></div>}
            <div className="mt-2 flex items-baseline justify-between border-t border-line pt-3"><dt className="font-semibold">Total estimado</dt><dd className="tabular font-display text-[28px] font-bold">{money(total)}</dd></div>
          </dl>
          {cart.hasWeight && <p className="mt-1 text-[13px] text-ash">Itens por quilo: o valor final sai na pesagem.</p>}

          {serverError && (
            <p className="mt-4 flex gap-2 rounded-md bg-blood/8 p-3 text-[14px] font-semibold text-blood" role="alert">
              <LuCircleAlert className="mt-0.5 size-4 shrink-0" /> {serverError}
            </p>
          )}

          <Button type="submit" size="lg" className="mt-5 w-full" loading={submitting}>Enviar pedido</Button>
          <p className="mt-3 flex items-center justify-center gap-1.5 text-center text-[13px] text-ash"><LuLock className="size-3.5" /> Depois você confirma pelo WhatsApp do açougue.</p>
        </aside>
      </form>
    </div>
  );
}
