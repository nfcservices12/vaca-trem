import { LuMapPin, LuMessageCircle, LuStore, LuTruck } from 'react-icons/lu';
import { HoursList } from '../components/Layout';
import { OpenBadge, RatingBadge } from '../components/StoreFacts';
import { ProductGrid } from '../components/ProductCard';
import { ErrorState, GridSkeleton } from '../components/ui';
import { money, onSale, priceOf, safeUrl, UNIT_LABEL } from '../lib/format';
import { Link } from '../lib/router';
import { waLink } from '../lib/whatsapp';
import { useStore } from '../state/store';
import type { Product } from '../types';

export function Home() {
  const { settings, categories, products, loading, error, reload } = useStore();
  if (error) return <ErrorState message={error} onRetry={reload} />;
  if (loading || !settings)
    return (
      <div className="container-page py-10">
        <div className="mb-10 h-64 animate-pulse rounded-xl bg-white/10" />
        <GridSkeleton />
      </div>
    );

  const visible = products.filter((p) => p.available);
  const deals = visible.filter(onSale);
  const featured = visible.filter((p) => p.featured && !onSale(p)).slice(0, 8);
  const board = (deals.length ? deals : visible.filter((p) => p.featured)).slice(0, 6);
  const countByCat = new Map<string, number>();
  products.forEach((p) => p.category_id && countByCat.set(p.category_id, (countByCat.get(p.category_id) ?? 0) + 1));

  const title = settings.banner_title || 'Carne cortada na hora, do jeito que você pede.';
  const subtitle = settings.banner_subtitle || 'Escolha os cortes, diga o peso e mande o pedido. Você retira no balcão ou recebe em casa.';

  return (
    <div>
      {/* Abertura: chamada + quadro de preços */}
      <section className="relative isolate overflow-hidden border-b border-white/10 bg-wine-dark">
        {/* Foto de fundo bem suave, escurecida e tingida de vinho */}
        <img src="fundo-carnes.jpg" alt="" aria-hidden className="absolute inset-0 -z-10 h-full w-full object-cover object-center opacity-30 mix-blend-luminosity" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-wine-dark via-wine-dark/85 to-wine-dark/40" aria-hidden />
        <div className="absolute inset-x-0 bottom-0 -z-10 h-24 bg-gradient-to-t from-wine-dark to-transparent" aria-hidden />
        <div className="container-page grid items-center gap-10 py-10 md:py-14 lg:grid-cols-[1.1fr_1fr] lg:gap-16">
          <div className="flex flex-col gap-6">
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-[15px]">
              <OpenBadge />
              <RatingBadge />
            </div>
            <h1 className="max-w-xl font-display text-[44px] font-bold leading-[0.98] tracking-tight text-white sm:text-[56px] lg:text-[64px]">{title}</h1>
            <p className="max-w-md text-[17px] leading-relaxed text-white/75">{subtitle}</p>
            <div className="flex flex-wrap gap-3">
              <Link to="/catalogo" className="inline-flex h-12 items-center rounded-md bg-paper px-6 font-semibold text-wine hover:bg-tag hover:text-ink">Ver catálogo e preços</Link>
              {settings.whatsapp && (
                <a href={waLink(settings.whatsapp, 'Olá! Vim pelo site do açougue.')} target="_blank" rel="noopener noreferrer" className="inline-flex h-12 items-center gap-2 rounded-md border border-white/30 px-5 font-semibold text-white hover:border-white hover:bg-white/5">
                  <LuMessageCircle className="size-5 text-[#7ed39a]" /> Falar no WhatsApp
                </a>
              )}
            </div>
            <ul className="flex flex-wrap gap-x-6 gap-y-2 text-[14px] text-white/75">
              {settings.pickup_enabled && <li className="flex items-center gap-2"><LuStore className="size-4 text-tag" /> Retirada no balcão sem taxa</li>}
              {settings.delivery_enabled && <li className="flex items-center gap-2"><LuTruck className="size-4 text-tag" /> Entrega {settings.delivery_fee > 0 ? `por ${money(settings.delivery_fee)}` : 'com taxa a combinar'}</li>}
              {settings.min_order > 0 && <li>Pedido mínimo de {money(settings.min_order)}</li>}
            </ul>
          </div>

          {safeUrl(settings.banner_url) ? (
            <img src={safeUrl(settings.banner_url)} alt="" className="aspect-[4/3] w-full rounded-xl object-cover" />
          ) : (
            board.length > 0 && <PriceBoard title={deals.length ? 'Ofertas de hoje' : 'Mais pedidos'} items={board} moreTo={deals.length ? '/catalogo?cat=ofertas' : '/catalogo'} />
          )}
        </div>
      </section>

      {!settings.accepting_orders && <div className="bg-tag px-4 py-3 text-center text-sm font-semibold text-ink">Pedidos pelo site pausados no momento. Os preços continuam disponíveis.</div>}

      {/* Categorias */}
      <section className="container-page pt-12">
        <SectionHead title="Categorias" to="/catalogo" link="Ver tudo" />
        <div className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 md:mx-0 md:grid md:grid-cols-4 md:px-0">
          {categories.map((c) => (
            <Link key={c.id} to={`/catalogo?cat=${c.slug}`} className="flex min-w-[140px] flex-col justify-between gap-5 rounded-[10px] bg-paper p-4 text-ink transition-colors hover:bg-tag md:min-w-0">
              <span className="font-display text-[22px] font-semibold leading-none">{c.name}</span>
              <span className="text-[13px] text-ash">{countByCat.get(c.id) ?? 0} {countByCat.get(c.id) === 1 ? 'produto' : 'produtos'}</span>
            </Link>
          ))}
        </div>
      </section>

      {deals.length > 0 && (
        <section className="container-page pt-14">
          <SectionHead title="Ofertas" to="/catalogo?cat=ofertas" link="Todas as ofertas" />
          <ProductGrid products={deals.slice(0, 8)} />
        </section>
      )}

      {featured.length > 0 && (
        <section className="container-page pt-14">
          <SectionHead title="Destaques da casa" to="/catalogo" link="Ver catálogo" />
          <ProductGrid products={featured} />
        </section>
      )}

      {/* Como pedir: é uma sequência, por isso numerada */}
      <section className="container-page pt-16">
        <h2 className="mb-6 font-display text-[32px] font-bold leading-none">Como fazer seu pedido</h2>
        <ol className="grid gap-4 md:grid-cols-3">
          {[
            ['Escolha os cortes', 'Nos produtos por quilo você informa o peso aproximado e pode pedir o corte do seu jeito.'],
            ['Envie pelo site', 'Informe seu nome, telefone e se vai retirar ou receber em casa.'],
            ['Confirme no WhatsApp', 'O resumo vai pronto para o açougue. O valor final dos itens por quilo sai na pesagem.'],
          ].map(([t, d], i) => (
            <li key={t} className="flex gap-4 rounded-[10px] border border-white/12 bg-wine-dark p-5">
              <span className="font-display text-[40px] font-bold leading-[0.8] text-tag">{i + 1}</span>
              <span>
                <span className="block font-semibold">{t}</span>
                <span className="mt-1 block text-[14px] leading-relaxed text-white/70">{d}</span>
              </span>
            </li>
          ))}
        </ol>
      </section>

      {(settings.address || settings.hours.length > 0) && (
        <section className="container-page pt-16">
          <div className="grid gap-8 rounded-xl bg-paper p-6 text-ink md:grid-cols-2 md:p-10">
            {settings.address && (
              <div>
                <h2 className="font-display text-[28px] font-bold leading-none">Onde estamos</h2>
                <p className="mt-3 text-[16px] text-smoke">{settings.address}</p>
                <RatingBadge onLight className="mt-3 !flex w-fit text-[15px]" />
                <br />
                <a href={safeUrl(settings.maps_url) || `https://maps.google.com/?q=${encodeURIComponent(settings.address)}`} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex h-10 items-center gap-2 rounded-md border border-ink/20 bg-paper px-4 text-sm font-semibold hover:border-ink">
                  <LuMapPin className="size-4" /> Abrir no mapa
                </a>
              </div>
            )}
            {settings.hours.length > 0 && (
              <div className="max-w-sm">
                <h2 className="mb-2 font-display text-[28px] font-bold leading-none">Horário de funcionamento</h2>
                <OpenBadge onLight className="mb-3 text-[15px]" />
                <div className="text-[15px]"><HoursList /></div>
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  );
}

/** Quadro de preços, como o que fica pendurado no açougue. */
function PriceBoard({ title, items, moreTo }: { title: string; items: Product[]; moreTo: string }) {
  const num = (v: number) => v.toLocaleString('pt-BR', { minimumFractionDigits: 2 });
  return (
    <div className="rounded-xl border-2 border-ink bg-paper p-5 text-ink shadow-[7px_7px_0_0_rgba(0,0,0,0.4)] sm:p-7">
      <div className="mb-4 flex items-baseline justify-between gap-4 border-b-2 border-ink pb-3">
        <h2 className="font-display text-[26px] font-extrabold uppercase leading-none tracking-tight sm:text-[30px]">{title}</h2>
        <span className="hidden text-[13px] text-ash sm:inline">{new Date().toLocaleDateString('pt-BR', { weekday: 'long' })}</span>
      </div>
      <ul className="flex flex-col">
        {items.map((p) => (
          <li key={p.id}>
            <Link to={`/produto/${p.id}`} className="group flex items-end gap-2 py-2.5">
              <span className="font-semibold leading-tight group-hover:text-blood">
                {p.name}
                {onSale(p) && <span className="tabular ml-2 text-[13px] font-normal text-ash line-through">{num(p.price)}</span>}
              </span>
              <span className="leader" aria-hidden />
              <span className="tabular shrink-0 font-display text-[26px] font-bold leading-none text-blood">
                {num(priceOf(p))}
                <span className="ml-0.5 text-[15px] font-semibold text-ash">/{UNIT_LABEL[p.unit]}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <Link to={moreTo} className="mt-3 inline-block text-sm font-semibold text-ink underline underline-offset-4 hover:text-blood">Ver todos os preços</Link>
    </div>
  );
}

function SectionHead({ title, to, link }: { title: string; to: string; link: string }) {
  return (
    <div className="mb-5 flex items-end justify-between gap-4">
      <h2 className="font-display text-[32px] font-bold leading-none">{title}</h2>
      <Link to={to} className="shrink-0 text-sm font-semibold text-white/75 underline-offset-4 hover:text-white hover:underline">{link}</Link>
    </div>
  );
}
