import { LuArrowRight, LuClock, LuMapPin, LuMessageCircle, LuPercent, LuStore, LuTruck } from 'react-icons/lu';
import { HoursList } from '../components/Layout';
import { ProductCard } from '../components/ProductCard';
import { ErrorState, PageLoader } from '../components/ui';
import { money, onSale } from '../lib/format';
import { Link } from '../lib/router';
import { waLink } from '../lib/whatsapp';
import { useStore } from '../state/store';

export function Home() {
  const { settings, categories, products, loading, error, reload } = useStore();
  if (loading) return <PageLoader />;
  if (error || !settings) return <ErrorState message={error ?? 'Não foi possível carregar a loja.'} onRetry={reload} />;

  const slugOf = new Map(categories.map((c) => [c.id, c.slug]));
  const visible = products.filter((p) => p.available);
  const featured = visible.filter((p) => p.featured).slice(0, 8);
  const deals = visible.filter(onSale).slice(0, 8);
  const countByCat = new Map<string, number>();
  products.forEach((p) => p.category_id && countByCat.set(p.category_id, (countByCat.get(p.category_id) ?? 0) + 1));

  return (
    <div>
      {/* Banner */}
      <section className="relative overflow-hidden bg-ink text-cream">
        {settings.banner_url ? (
          <img src={settings.banner_url} alt="" className="absolute inset-0 h-full w-full object-cover opacity-55" />
        ) : (
          <div className="grain absolute inset-0 bg-[radial-gradient(120%_90%_at_85%_0%,#6f130d_0%,transparent_55%),radial-gradient(80%_80%_at_0%_100%,#3a2e27_0%,transparent_60%)]" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/40 to-transparent" />
        <div className="relative mx-auto flex max-w-6xl flex-col gap-5 px-4 pb-12 pt-16 sm:pb-20 sm:pt-24">
          <span className="animate-rise text-[11px] font-bold uppercase tracking-[0.32em] text-brass">Açougue · Pedidos pelo site</span>
          <h1 className="max-w-2xl animate-rise font-display text-[42px] font-semibold leading-[1.02] tracking-tight [animation-delay:60ms] sm:text-6xl">
            {settings.banner_title || settings.name}
          </h1>
          {(settings.banner_subtitle || settings.tagline) && (
            <p className="max-w-lg animate-rise text-[16px] leading-relaxed text-bone/80 [animation-delay:120ms] sm:text-lg">{settings.banner_subtitle || settings.tagline}</p>
          )}
          <div className="flex animate-rise flex-wrap gap-3 pt-2 [animation-delay:180ms]">
            <Link to="/catalogo" className="inline-flex h-12 items-center gap-2 rounded-full bg-blood px-6 font-semibold text-white transition hover:bg-blood-dark">
              Ver catálogo <LuArrowRight className="size-4" />
            </Link>
            {settings.whatsapp && (
              <a href={waLink(settings.whatsapp, 'Olá! Vim pelo site do açougue.')} target="_blank" rel="noopener noreferrer" className="inline-flex h-12 items-center gap-2 rounded-full bg-cream/10 px-5 font-semibold text-cream ring-1 ring-inset ring-cream/25 transition hover:bg-cream/20">
                <LuMessageCircle className="size-4" /> WhatsApp
              </a>
            )}
          </div>
          <ul className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-[13px] text-bone/70">
            {settings.pickup_enabled && (
              <li className="flex items-center gap-1.5"><LuStore className="size-4 text-brass" /> Retirada no balcão</li>
            )}
            {settings.delivery_enabled && (
              <li className="flex items-center gap-1.5">
                <LuTruck className="size-4 text-brass" /> Entrega {settings.delivery_fee > 0 ? `· taxa ${money(settings.delivery_fee)}` : ''}
              </li>
            )}
            {settings.min_order > 0 && <li>Pedido mínimo {money(settings.min_order)}</li>}
          </ul>
        </div>
      </section>

      {!settings.accepting_orders && (
        <div className="bg-bone px-4 py-3 text-center text-sm font-semibold text-ink">
          Pedidos pelo site pausados no momento. Você ainda pode ver os preços.
        </div>
      )}

      {/* Categorias */}
      <section className="mx-auto max-w-6xl px-4 pt-10">
        <SectionTitle eyebrow="Escolha por tipo" title="Categorias" to="/catalogo" />
        <div className="no-scrollbar -mx-4 flex snap-x gap-2.5 overflow-x-auto px-4 pb-1 sm:mx-0 sm:grid sm:grid-cols-4 sm:px-0 lg:grid-cols-4">
          {deals.length > 0 && (
            <Link to="/catalogo?cat=ofertas" className="flex min-w-[150px] snap-start flex-col justify-between gap-6 rounded-2xl bg-blood p-4 text-white transition hover:bg-blood-dark">
              <LuPercent className="size-6" />
              <span>
                <span className="block font-display text-xl">Ofertas</span>
                <span className="text-[13px] text-white/75">{deals.length} em promoção</span>
              </span>
            </Link>
          )}
          {categories.map((c) => (
            <Link key={c.id} to={`/catalogo?cat=${c.slug}`} className="flex min-w-[150px] snap-start flex-col justify-between gap-6 rounded-2xl bg-paper p-4 ring-1 ring-ink/10 transition hover:ring-ink/25">
              <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-ash">{countByCat.get(c.id) ?? 0} itens</span>
              <span className="font-display text-xl leading-tight text-ink">{c.name}</span>
            </Link>
          ))}
        </div>
      </section>

      {/* Promoções do dia */}
      {deals.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 pt-12">
          <SectionTitle eyebrow="Promoções do dia" title="Preço especial" to="/catalogo?cat=ofertas" />
          <Grid products={deals} slugOf={slugOf} />
        </section>
      )}

      {/* Destaques */}
      {featured.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 pt-12">
          <SectionTitle eyebrow="Seleção da casa" title="Destaques" to="/catalogo" />
          <Grid products={featured} slugOf={slugOf} />
        </section>
      )}

      {/* Informações */}
      {(settings.address || settings.hours.length > 0) && (
        <section className="mx-auto max-w-6xl px-4 pt-14">
          <div className="grid gap-4 rounded-3xl bg-bone/60 p-6 sm:grid-cols-2 sm:p-8">
            {settings.hours.length > 0 && (
              <div className="flex flex-col gap-3">
                <h2 className="flex items-center gap-2 font-display text-2xl"><LuClock className="size-5 text-blood" /> Horário de funcionamento</h2>
                <div className="text-[15px]"><HoursList /></div>
              </div>
            )}
            {settings.address && (
              <div className="flex flex-col gap-3">
                <h2 className="flex items-center gap-2 font-display text-2xl"><LuMapPin className="size-5 text-blood" /> Onde estamos</h2>
                <p className="text-[15px] text-ink/80">{settings.address}</p>
                <a href={settings.maps_url || `https://maps.google.com/?q=${encodeURIComponent(settings.address)}`} target="_blank" rel="noopener noreferrer" className="inline-flex w-fit items-center gap-1.5 text-sm font-semibold text-blood hover:underline">
                  Abrir no mapa <LuArrowRight className="size-4" />
                </a>
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  );
}

function SectionTitle({ eyebrow, title, to }: { eyebrow: string; title: string; to: string }) {
  return (
    <div className="mb-4 flex items-end justify-between gap-4">
      <div>
        <p className="text-[11px] font-bold uppercase tracking-[0.25em] text-blood">{eyebrow}</p>
        <h2 className="font-display text-[28px] leading-tight text-ink">{title}</h2>
      </div>
      <Link to={to} className="flex shrink-0 items-center gap-1 text-sm font-semibold text-ash hover:text-ink">
        Ver tudo <LuArrowRight className="size-4" />
      </Link>
    </div>
  );
}

function Grid({ products, slugOf }: { products: import('../types').Product[]; slugOf: Map<string, string> }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
      {products.map((p) => (
        <ProductCard key={p.id} product={p} categorySlug={p.category_id ? slugOf.get(p.category_id) : undefined} />
      ))}
    </div>
  );
}
