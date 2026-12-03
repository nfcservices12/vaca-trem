import { useEffect, useState } from 'react';
import { LuPlus, LuTrash2, LuX } from 'react-icons/lu';
import { useToast } from '../components/overlay';
import { Button, Card, ErrorState, Field, Input, PageLoader, Textarea, Toggle } from '../components/ui';
import { errorMessage } from '../lib/errors';
import { phoneMask } from '../lib/format';
import { parseMoney } from '../lib/validation';
import { getSettings, saveSettings } from '../services/admin';
import type { HoursRow, StoreSettings } from '../types';
import { ImageUpload } from './ImageUpload';
import { PageHeader } from './Layout';
import { useAsync } from './useAsync';

const money2 = (n: number) => n.toFixed(2).replace('.', ',');

export function SettingsPage() {
  const { data, loading, error, reload } = useAsync(getSettings, []);
  const toast = useToast();
  const [s, setS] = useState<StoreSettings | null>(null);
  const [fee, setFee] = useState('');
  const [min, setMin] = useState('');
  const [wa, setWa] = useState('');
  const [newPay, setNewPay] = useState('');
  const [rating, setRating] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!data) return;
    setS(data);
    setFee(money2(data.delivery_fee));
    setMin(money2(data.min_order));
    setRating(data.google_rating != null ? String(data.google_rating).replace('.', ',') : '');
    setWa(phoneMask(data.whatsapp.replace(/^55(?=\d{10,11}$)/, '')));
  }, [data]);

  if (loading || (!s && !error)) return <PageLoader />;
  if (error || !s) return <ErrorState message={error ?? 'Erro'} onRetry={() => reload()} />;

  const set = <K extends keyof StoreSettings>(k: K, v: StoreSettings[K]) => setS({ ...s, [k]: v });
  const setHour = (i: number, row: HoursRow) => set('hours', s.hours.map((h, k) => (k === i ? row : h)));

  const save = async () => {
    const waDigits = wa.replace(/\D/g, '');
    if (waDigits && (waDigits.length < 10 || waDigits.length > 13)) return toast('WhatsApp inválido: use DDD + número.', 'error');
    const feeN = parseMoney(fee) ?? 0;
    const minN = parseMoney(min) ?? 0;
    if (!s.name.trim()) return toast('Informe o nome do açougue.', 'error');
    const ratingN = rating.trim() ? parseMoney(rating) : null;
    if (ratingN != null && (ratingN < 0 || ratingN > 5)) return toast('A nota do Google vai de 0 a 5.', 'error');
    if (!s.delivery_enabled && !s.pickup_enabled) return toast('Deixe ao menos entrega ou retirada ativa.', 'error');
    if (s.payment_methods.length === 0) return toast('Cadastre ao menos uma forma de pagamento.', 'error');
    setSaving(true);
    try {
      const { id: _id, ...rest } = s;
      const saved = await saveSettings({
        ...rest,
        name: s.name.trim(),
        whatsapp: waDigits,
        delivery_fee: feeN,
        min_order: minN,
        google_rating: ratingN,
        hours: s.hours.filter((h) => h.label.trim() || h.time.trim()).map((h) => ({ label: h.label.trim(), time: h.time.trim() })),
      });
      setS(saved);
      toast('Configurações salvas');
    } catch (e) {
      toast(errorMessage(e), 'error');
    } finally {
      setSaving(false);
    }
  };

  const addPay = () => {
    const p = newPay.trim();
    if (!p || s.payment_methods.includes(p)) return;
    set('payment_methods', [...s.payment_methods, p]);
    setNewPay('');
  };

  return (
    <div>
      <PageHeader title="Loja" subtitle="Informações que aparecem no site e nas regras do pedido." actions={<Button loading={saving} onClick={save} className="hidden lg:inline-flex">Salvar</Button>} />

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="flex flex-col gap-4 p-5">
          <h2 className="font-display text-xl font-bold">Pedidos</h2>
          <Toggle checked={s.accepting_orders} onChange={(v) => set('accepting_orders', v)} label="Recebendo pedidos pelo site" description="Desligado, o catálogo continua no ar, mas sem finalizar pedido." />
          <Toggle checked={s.pickup_enabled} onChange={(v) => set('pickup_enabled', v)} label="Retirada no açougue" />
          <Toggle checked={s.delivery_enabled} onChange={(v) => set('delivery_enabled', v)} label="Entrega" />
          <div className="grid grid-cols-2 gap-3">
            <Field label="Taxa de entrega (R$)" htmlFor="fee" hint="0 = “a combinar”"><Input id="fee" inputMode="decimal" value={fee} onChange={(e) => setFee(e.target.value)} /></Field>
            <Field label="Pedido mínimo (R$)" htmlFor="min" hint="0 = sem mínimo"><Input id="min" inputMode="decimal" value={min} onChange={(e) => setMin(e.target.value)} /></Field>
          </div>
          <div>
            <p className="mb-2 text-sm font-semibold">Formas de pagamento</p>
            <div className="flex flex-wrap gap-2">
              {s.payment_methods.map((p) => (
                <span key={p} className="inline-flex h-9 items-center gap-1 rounded-md bg-bone pl-3.5 pr-1.5 text-sm font-semibold">
                  {p}
                  <button onClick={() => set('payment_methods', s.payment_methods.filter((x) => x !== p))} className="rounded-md p-1 text-ash hover:bg-ink/10" aria-label={`Remover ${p}`}><LuX className="size-3.5" /></button>
                </span>
              ))}
            </div>
            <div className="mt-2 flex gap-2">
              <Input value={newPay} onChange={(e) => setNewPay(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addPay())} placeholder="Ex.: Vale-alimentação" maxLength={40} />
              <Button variant="outline" onClick={addPay} icon={<LuPlus className="size-4" />}>Incluir</Button>
            </div>
          </div>
        </Card>

        <Card className="flex flex-col gap-4 p-5">
          <h2 className="font-display text-xl font-bold">Contato</h2>
          <Field label="Nome do açougue" htmlFor="name"><Input id="name" value={s.name} onChange={(e) => set('name', e.target.value)} maxLength={60} /></Field>
          <Field label="WhatsApp comercial" htmlFor="wa" hint="Os pedidos são enviados para este número."><Input id="wa" type="tel" inputMode="tel" value={wa} onChange={(e) => setWa(phoneMask(e.target.value))} placeholder="(31) 99999-0000" /></Field>
          <Field label="Telefone fixo" htmlFor="phone" hint="Opcional"><Input id="phone" value={s.phone} onChange={(e) => set('phone', e.target.value)} maxLength={30} /></Field>
          <Field label="Endereço" htmlFor="addr"><Textarea id="addr" value={s.address} onChange={(e) => set('address', e.target.value)} maxLength={200} className="min-h-20" /></Field>
          <Field label="Link do Google Maps" htmlFor="maps" hint="Opcional. Sem link, o site busca pelo endereço."><Input id="maps" value={s.maps_url} onChange={(e) => set('maps_url', e.target.value)} placeholder="https://maps.app.goo.gl/…" /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Instagram" htmlFor="ig"><Input id="ig" value={s.instagram} onChange={(e) => set('instagram', e.target.value)} placeholder="@vacatrem" /></Field>
            <Field label="Facebook" htmlFor="fb"><Input id="fb" value={s.facebook} onChange={(e) => set('facebook', e.target.value)} placeholder="página ou link" /></Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Nota no Google" htmlFor="gr" hint="Ex.: 4,8. Vazio esconde a nota."><Input id="gr" inputMode="decimal" value={rating} onChange={(e) => setRating(e.target.value)} placeholder="4,8" /></Field>
            <Field label="Nº de avaliações" htmlFor="gn"><Input id="gn" inputMode="numeric" value={s.google_reviews ?? ''} onChange={(e) => set('google_reviews', e.target.value.replace(/\D/g, '') ? Number(e.target.value.replace(/\D/g, '')) : null)} placeholder="44" /></Field>
          </div>
          <Field label="Link do perfil no Google" htmlFor="gu" hint="Opcional. A nota no site abre este link."><Input id="gu" value={s.google_url ?? ''} onChange={(e) => set('google_url', e.target.value)} placeholder="https://maps.app.goo.gl/…" /></Field>
        </Card>

        <Card className="flex flex-col gap-3 p-5">
          <h2 className="font-display text-xl font-bold">Horários</h2>
          {s.hours.length === 0 && <p className="text-[14px] text-ash">Nenhum horário cadastrado.</p>}
          {s.hours.map((h, i) => (
            <div key={i} className="flex items-center gap-2">
              <Input value={h.label} onChange={(e) => setHour(i, { ...h, label: e.target.value })} placeholder="Segunda a sexta" aria-label="Dias" maxLength={40} />
              <Input value={h.time} onChange={(e) => setHour(i, { ...h, time: e.target.value })} placeholder="7h às 19h" aria-label="Horário" maxLength={40} className="max-w-[140px]" />
              <button onClick={() => set('hours', s.hours.filter((_, k) => k !== i))} className="rounded-md p-2 text-ash hover:bg-blood/10 hover:text-blood" aria-label="Remover linha"><LuTrash2 className="size-4" /></button>
            </div>
          ))}
          <Button variant="outline" size="sm" className="w-fit" icon={<LuPlus className="size-4" />} onClick={() => set('hours', [...s.hours, { label: '', time: '' }])}>Adicionar linha</Button>
        </Card>

        <Card className="flex flex-col gap-4 p-5">
          <h2 className="font-display text-xl font-bold">Página inicial</h2>
          <Field label="Título do banner" htmlFor="bt" hint="Vazio = nome do açougue"><Input id="bt" value={s.banner_title} onChange={(e) => set('banner_title', e.target.value)} maxLength={80} /></Field>
          <Field label="Texto do banner" htmlFor="bs"><Textarea id="bs" value={s.banner_subtitle} onChange={(e) => set('banner_subtitle', e.target.value)} maxLength={200} className="min-h-20" /></Field>
          <Field label="Aviso no topo do site" htmlFor="ann" hint="Opcional. Ex.: Fechado no feriado de sexta."><Input id="ann" value={s.announcement} onChange={(e) => set('announcement', e.target.value)} maxLength={120} /></Field>
          <Field label="Sobre o açougue (rodapé)" htmlFor="about"><Textarea id="about" value={s.about} onChange={(e) => set('about', e.target.value)} maxLength={400} className="min-h-20" /></Field>
        </Card>

        <Card className="flex flex-col gap-3 p-5">
          <h2 className="font-display text-xl font-bold">Logotipo</h2>
          <p className="text-[13px] text-ash">PNG com fundo transparente fica melhor. Sem logo, o site usa o nome escrito.</p>
          <div className="max-w-[260px]"><ImageUpload value={s.logo_url} onChange={(u) => set('logo_url', u)} folder="loja" aspect="aspect-[2/1]" label="Enviar logo" /></div>
        </Card>
        <Card className="flex flex-col gap-3 p-5">
          <h2 className="font-display text-xl font-bold">Foto do banner</h2>
          <p className="text-[13px] text-ash">Foto horizontal da vitrine, da fachada ou de um corte. Fica escurecida atrás do texto.</p>
          <ImageUpload value={s.banner_url} onChange={(u) => set('banner_url', u)} folder="loja" aspect="aspect-[16/9]" label="Enviar foto do banner" />
        </Card>
      </div>

      <div className="h-16 lg:hidden" />
      <div className="safe-bottom fixed inset-x-0 bottom-[62px] z-30 border-t border-ink/10 bg-cream/95 px-4 pt-3 backdrop-blur-md lg:static lg:mt-6 lg:border-0 lg:bg-transparent lg:p-0">
        <Button className="w-full lg:w-auto" loading={saving} onClick={save}>Salvar configurações</Button>
      </div>
    </div>
  );
}
