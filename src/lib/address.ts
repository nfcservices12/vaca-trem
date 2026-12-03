// Sugestões de endereço enquanto o cliente digita.
// 1) ViaCEP (Correios): ruas da cidade do açougue, com bairro e CEP.
// 2) Photon (OpenStreetMap): ruas de cidades vizinhas.
// Os dois são gratuitos, não precisam de chave e funcionam direto do navegador.

export interface AddressSuggestion {
  street: string;
  district: string;
  city: string;
  uf: string;
  cep: string;
}

const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

/** "R. Dário ... - Artur Nogueira - SP" → { city: 'Artur Nogueira', uf: 'SP' } */
export function cityFromAddress(address: string): { city: string; uf: string } | null {
  const parts = address.split(/\s+-\s+|,\s*/).map((p) => p.trim()).filter(Boolean);
  const uf = parts.at(-1);
  const city = parts.at(-2);
  if (!uf || !city || !/^[A-Za-z]{2}$/.test(uf)) return null;
  return { city, uf: uf.toUpperCase() };
}

/** Tira "Rua", "Av." etc. do começo, que a busca dos Correios não aceita. */
function streetTerm(q: string) {
  return q
    .replace(/^\s*(rua|r\.|avenida|av\.?|travessa|tv\.?|alameda|al\.?|estrada|rodovia|praca|praça)\s+/i, '')
    .replace(/[,\d].*$/, '')
    .trim();
}

async function viaCep(q: string, city: string, uf: string, signal: AbortSignal): Promise<AddressSuggestion[]> {
  const term = streetTerm(q);
  if (term.length < 3) return [];
  const url = `https://viacep.com.br/ws/${encodeURIComponent(uf)}/${encodeURIComponent(city)}/${encodeURIComponent(term)}/json/`;
  const res = await fetch(url, { signal });
  if (!res.ok) return [];
  const data = await res.json();
  if (!Array.isArray(data)) return [];
  return data.map((d) => ({ street: d.logradouro, district: d.bairro ?? '', city: d.localidade, uf: d.uf, cep: d.cep ?? '' }));
}

async function photon(q: string, signal: AbortSignal, near?: { lat: number; lon: number }): Promise<AddressSuggestion[]> {
  if (q.trim().length < 4) return [];
  const params = new URLSearchParams({ q, limit: '8', layer: 'street' });
  if (near) {
    params.set('lat', String(near.lat));
    params.set('lon', String(near.lon));
  }
  const res = await fetch(`https://photon.komoot.io/api/?${params}`, { signal });
  if (!res.ok) return [];
  const data = await res.json();
  return (data.features ?? [])
    .map((f: any) => f.properties)
    .filter((p: any) => p?.countrycode === 'BR' && p.name)
    .map((p: any) => ({ street: p.name, district: p.district ?? p.locality ?? '', city: p.city ?? p.county ?? '', uf: ufFromState(p.state ?? ''), cep: p.postcode ?? '' }));
}

const UF: Record<string, string> = { 'sao paulo': 'SP', 'minas gerais': 'MG', 'rio de janeiro': 'RJ', parana: 'PR', 'santa catarina': 'SC', 'rio grande do sul': 'RS', goias: 'GO', bahia: 'BA' };
const ufFromState = (s: string) => UF[norm(s)] ?? s;

// Centro aproximado de Artur Nogueira (SP), para priorizar ruas perto do açougue.
const NEAR = { lat: -22.5731, lon: -47.1725 };

export async function suggestAddresses(q: string, store: { city: string; uf: string } | null, signal: AbortSignal): Promise<AddressSuggestion[]> {
  const [a, b] = await Promise.allSettled([
    store ? viaCep(q, store.city, store.uf, signal) : Promise.resolve([]),
    photon(q, signal, NEAR),
  ]);
  const list = [...(a.status === 'fulfilled' ? a.value : []), ...(b.status === 'fulfilled' ? b.value : [])];
  // Junta repetidos (mesma rua, bairro e cidade).
  const seen = new Set<string>();
  const out: AddressSuggestion[] = [];
  for (const s of list) {
    const key = norm(`${s.street}|${s.district}|${s.city}`);
    if (!s.street || seen.has(key)) continue;
    seen.add(key);
    out.push(s);
  }
  return out.slice(0, 7);
}

/** Busca pelo CEP (8 dígitos). */
export async function lookupCep(cep: string): Promise<AddressSuggestion | null> {
  const d = cep.replace(/\D/g, '');
  if (d.length !== 8) return null;
  const res = await fetch(`https://viacep.com.br/ws/${d}/json/`);
  if (!res.ok) return null;
  const j = await res.json();
  if (j.erro) return null;
  return { street: j.logradouro ?? '', district: j.bairro ?? '', city: j.localidade ?? '', uf: j.uf ?? '', cep: j.cep ?? '' };
}

export interface AddressParts {
  cep: string;
  street: string;
  number: string;
  district: string;
  city: string;
  complement: string;
}

export const emptyAddress: AddressParts = { cep: '', street: '', number: '', district: '', city: '', complement: '' };

export function formatAddress(a: AddressParts) {
  const line1 = [a.street.trim(), a.number.trim()].filter(Boolean).join(', ');
  const parts = [line1, a.district.trim(), a.city.trim()].filter(Boolean).join(' - ');
  const extra = [a.complement.trim() && `${a.complement.trim()}`, a.cep.trim() && `CEP ${a.cep.trim()}`].filter(Boolean).join(', ');
  return extra ? `${parts} (${extra})` : parts;
}
