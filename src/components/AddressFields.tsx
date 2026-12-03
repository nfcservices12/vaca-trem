import { useEffect, useRef, useState } from 'react';
import { LuMapPin } from 'react-icons/lu';
import { lookupCep, suggestAddresses, type AddressParts, type AddressSuggestion } from '../lib/address';
import { cx, Field, Input, Spinner } from './ui';

function cepMask(v: string) {
  const d = v.replace(/\D/g, '').slice(0, 8);
  return d.length > 5 ? `${d.slice(0, 5)}-${d.slice(5)}` : d;
}

export function AddressFields({
  value,
  onChange,
  store,
  errors,
}: {
  value: AddressParts;
  onChange: (v: AddressParts) => void;
  store: { city: string; uf: string } | null;
  errors: { street?: string; number?: string };
}) {
  const [items, setItems] = useState<AddressSuggestion[]>([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [loading, setLoading] = useState(false);
  const [cepMsg, setCepMsg] = useState<string | null>(null);
  const typed = useRef(false);
  const numberRef = useRef<HTMLInputElement>(null);
  const set = (patch: Partial<AddressParts>) => onChange({ ...value, ...patch });

  // Sugestões enquanto digita a rua (espera 350 ms entre teclas).
  useEffect(() => {
    if (!typed.current) return;
    const q = value.street.trim();
    if (q.length < 3) {
      setItems([]);
      return;
    }
    const ctrl = new AbortController();
    const t = window.setTimeout(async () => {
      setLoading(true);
      try {
        const r = await suggestAddresses(q, store, ctrl.signal);
        setItems(r);
        setActive(-1);
        setOpen(true);
      } catch {
        /* sem internet ou serviço fora: o cliente digita normalmente */
      } finally {
        setLoading(false);
      }
    }, 350);
    return () => {
      ctrl.abort();
      clearTimeout(t);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value.street]);

  const pick = (s: AddressSuggestion) => {
    typed.current = false;
    onChange({ ...value, street: s.street, district: s.district || value.district, city: s.city ? `${s.city}${s.uf ? ` - ${s.uf}` : ''}` : value.city, cep: s.cep ? cepMask(s.cep) : value.cep });
    setOpen(false);
    setItems([]);
    window.setTimeout(() => numberRef.current?.focus(), 0);
  };

  const onCep = async (raw: string) => {
    const cep = cepMask(raw);
    set({ cep });
    setCepMsg(null);
    if (cep.replace(/\D/g, '').length !== 8) return;
    try {
      const r = await lookupCep(cep);
      if (!r) return setCepMsg('CEP não encontrado. Preencha a rua abaixo.');
      typed.current = false;
      onChange({ ...value, cep, street: r.street || value.street, district: r.district || value.district, city: r.city ? `${r.city} - ${r.uf}` : value.city });
      window.setTimeout(() => numberRef.current?.focus(), 0);
    } catch {
      setCepMsg('Não deu para buscar o CEP agora. Preencha a rua abaixo.');
    }
  };

  const onKey = (e: React.KeyboardEvent) => {
    if (!open || items.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActive((a) => Math.min(items.length - 1, a + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((a) => Math.max(0, a - 1));
    } else if (e.key === 'Enter' && active >= 0) {
      e.preventDefault();
      pick(items[active]);
    } else if (e.key === 'Escape') setOpen(false);
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-[170px_1fr]">
        <Field label="CEP" htmlFor="cep" hint={cepMsg ?? 'Opcional. Preenche a rua sozinho.'}>
          <Input id="cep" inputMode="numeric" autoComplete="postal-code" value={value.cep} onChange={(e) => onCep(e.target.value)} placeholder="00000-000" />
        </Field>
        <Field label="Rua" htmlFor="street" error={errors.street} hint="Comece a digitar e escolha na lista.">
          <div className="relative">
            <Input
              id="street"
              role="combobox"
              aria-expanded={open && items.length > 0}
              aria-controls="street-list"
              aria-autocomplete="list"
              autoComplete="off"
              value={value.street}
              onChange={(e) => {
                typed.current = true;
                set({ street: e.target.value });
              }}
              onKeyDown={onKey}
              onFocus={() => items.length && setOpen(true)}
              onBlur={() => window.setTimeout(() => setOpen(false), 150)}
              placeholder="Ex.: Rua Silvino…"
              invalid={!!errors.street}
              className="pr-10"
            />
            {loading && <Spinner className="absolute right-3 top-1/2 size-5 -translate-y-1/2" />}
            {open && items.length > 0 && (
              <ul id="street-list" role="listbox" className="absolute inset-x-0 top-[calc(100%+4px)] z-30 max-h-72 overflow-y-auto rounded-md border border-ink/15 bg-paper py-1 shadow-[var(--shadow-lift)]">
                {items.map((s, i) => (
                  <li key={`${s.street}-${s.district}-${s.city}-${i}`} role="option" aria-selected={i === active}>
                    <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => pick(s)} onMouseEnter={() => setActive(i)} className={cx('flex w-full items-start gap-3 px-3 py-2.5 text-left', i === active && 'bg-cream')}>
                      <LuMapPin className="mt-0.5 size-4 shrink-0 text-blood" />
                      <span className="min-w-0">
                        <span className="block font-semibold leading-tight">{s.street}</span>
                        <span className="block truncate text-[13px] text-ash">{[s.district, s.city && `${s.city}${s.uf ? ` - ${s.uf}` : ''}`, s.cep].filter(Boolean).join(', ')}</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </Field>
      </div>
      <div className="grid gap-4 sm:grid-cols-[170px_1fr]">
        <Field label="Número" htmlFor="number" error={errors.number}>
          <Input id="number" ref={numberRef} inputMode="text" value={value.number} onChange={(e) => set({ number: e.target.value.slice(0, 10) })} placeholder="123" invalid={!!errors.number} />
        </Field>
        <Field label="Bairro" htmlFor="district">
          <Input id="district" value={value.district} onChange={(e) => set({ district: e.target.value.slice(0, 60) })} />
        </Field>
      </div>
      <div className="grid gap-4 sm:grid-cols-[1fr_1fr]">
        <Field label="Cidade" htmlFor="city">
          <Input id="city" value={value.city} onChange={(e) => set({ city: e.target.value.slice(0, 60) })} placeholder={store ? `${store.city} - ${store.uf}` : ''} />
        </Field>
        <Field label="Complemento ou referência" htmlFor="complement" hint="Opcional">
          <Input id="complement" value={value.complement} onChange={(e) => set({ complement: e.target.value.slice(0, 80) })} placeholder="Apto, casa dos fundos, perto de…" />
        </Field>
      </div>
    </div>
  );
}
