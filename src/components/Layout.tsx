import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { LuClock, LuFacebook, LuInstagram, LuMapPin, LuMessageCircle, LuPhone, LuSearch, LuShoppingBag } from 'react-icons/lu';
import { money, onSale, phoneMask, safeUrl } from '../lib/format';
import { Link, navigate, useRoute } from '../lib/router';
import { waLink } from '../lib/whatsapp';
import { useCart } from '../state/cart';
import { useStore } from '../state/store';
import { useUi } from '../state/ui';
import { CartRow, CartSummary, useCheckoutBlocked } from './CartLines';
import { Drawer } from './overlay';
import { OpenBadge, RatingBadge } from './StoreFacts';
import { Button, cx, EmptyState } from './ui';

export function BrandMark({ light }: { light?: boolean }) {
  const { settings } = useStore();
  const name = settings?.name || 'Vaca Trem';
  if (safeUrl(settings?.logo_url)) return <img src={safeUrl(settings?.logo_url)} alt={name} className="h-10 w-auto object-contain md:h-11" />;
  return (
    <span className="flex items-center gap-2.5">
      <span className="flex size-10 items-center justify-center overflow-hidden rounded-md" aria-hidden><img src="boi.svg" alt="" className="h-full w-full object-contain" /></span>
      <span className="flex flex-col leading-none">
        <span className={cx('font-display text-[24px] font-extrabold uppercase tracking-tight', light ? 'text-white' : 'text-ink')}>{name}</span>
        <span className={cx('text-[12px] font-medium', light ? 'text-white/60' : 'text-ash')}>Açougue</span>
      </span>
    </span>
  );
}

function waDisplay(wa: string) {
  return phoneMask(wa.replace(/^55(?=\d{10,11}$)/, ''));
}

function TopBar() {
  const { settings } = useStore();
  if (!settings) return null;
  const first = settings.hours[0];
  if (!first && !settings.whatsapp && !settings.address) return null;
  return (
    <div className="bg-wine-deep text-[14px] text-white/80">
      <div className="container-page flex h-10 items-center justify-between gap-6">
        <span className="flex min-w-0 items-center gap-5">
          <OpenBadge className="text-[15px] text-white" />
          {!first && <LuClock className="size-3.5" />}
          <span className="hidden sm:inline">
            <RatingBadge className="[&_svg]:size-3.5" />
          </span>
        </span>
        <span className="hidden items-center gap-5 md:flex">
          {settings.address && (
            <a href={safeUrl(settings.maps_url) || `https://maps.google.com/?q=${encodeURIComponent(settings.address)}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 hover:text-white">
              <LuMapPin className="size-3.5" /> {settings.address}
            </a>
          )}
          {settings.whatsapp && (
            <a href={waLink(settings.whatsapp, 'Olá! Vim pelo site.')} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 hover:text-white">
              <LuMessageCircle className="size-3.5" /> {waDisplay(settings.whatsapp)}
            </a>
          )}
        </span>
      </div>
    </div>
  );
}

function HeaderSearch({ className }: { className?: string }) {
  const route = useRoute();
  const [q, setQ] = useState('');
  useEffect(() => {
    if (route.path === '/catalogo') setQ(route.query.get('q') ?? '');
  }, [route.path, route.query]);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams(route.path === '/catalogo' ? route.query : undefined);
    if (q.trim()) params.set('q', q.trim());
    else params.delete('q');
    const qs = params.toString();
    navigate(`/catalogo${qs ? `?${qs}` : ''}`);
  };
  return (
    <form onSubmit={submit} role="search" className={cx('relative', className)}>
      <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar corte, linguiça, kit…" aria-label="Buscar produtos" className="h-11 w-full rounded-md border border-transparent bg-paper pl-4 pr-12 text-[16px] text-ink placeholder:text-ash/80 focus:border-tag focus:outline-none md:text-[15px]" />
      <button type="submit" className="absolute right-1 top-1 flex size-9 items-center justify-center rounded text-ink hover:bg-ink/5" aria-label="Buscar">
        <LuSearch className="size-[18px]" />
      </button>
    </form>
  );
}

function CategoryNav() {
  const { categories, products } = useStore();
  const route = useRoute();
  const current = route.path === '/catalogo' ? route.query.get('cat') ?? 'todos' : '';
  const hasDeals = products.some((p) => p.available && onSale(p));
  return (
    <nav className="hidden border-t border-white/10 md:block" aria-label="Categorias">
      <div className="container-page no-scrollbar flex h-12 items-stretch gap-6 overflow-x-auto">
        <NavItem to="/catalogo" active={current === 'todos'}>Todos os produtos</NavItem>
        {hasDeals && <NavItem to="/catalogo?cat=ofertas" active={current === 'ofertas'} accent>Ofertas</NavItem>}
        {categories.map((c) => (
          <NavItem key={c.id} to={`/catalogo?cat=${c.slug}`} active={current === c.slug}>{c.name}</NavItem>
        ))}
      </div>
    </nav>
  );
}

function NavItem({ to, active, accent, children }: { to: string; active: boolean; accent?: boolean; children: ReactNode }) {
  return (
    <Link to={to} className={cx('flex shrink-0 items-center border-b-2 text-[15px] font-semibold transition-colors', active ? 'border-tag text-white' : 'border-transparent hover:text-white', accent ? 'text-tag' : !active && 'text-white/75')}>
      {children}
    </Link>
  );
}

function Header() {
  const { count, subtotal } = useCart();
  const { openCart } = useUi();
  const { settings } = useStore();
  return (
    <>
      {settings?.announcement && <div className="bg-tag px-4 py-2 text-center text-[14px] font-semibold text-ink">{settings.announcement}</div>}
      <TopBar />
      <header className="sticky top-0 z-40 border-b border-white/10 bg-wine-dark/95 backdrop-blur">
        <div className="container-page flex h-16 items-center gap-4 md:h-[76px] md:gap-8">
          <Link to="/" aria-label="Página inicial" className="shrink-0">
            <BrandMark light />
          </Link>
          <HeaderSearch className="hidden flex-1 md:block md:max-w-xl" />
          <div className="ml-auto flex items-center gap-1">
            <Link to="/catalogo" className="flex size-11 items-center justify-center rounded-md text-white hover:bg-white/10 md:hidden" aria-label="Buscar no catálogo">
              <LuSearch className="size-5" />
            </Link>
            <button onClick={openCart} className="flex h-11 items-center gap-2.5 rounded-md px-2.5 text-white hover:bg-white/10" aria-label={`Abrir carrinho, ${count} itens`}>
              <span className="relative">
                <LuShoppingBag className="size-6" />
                {count > 0 && <span className="tabular absolute -right-2 -top-1.5 flex min-w-[18px] items-center justify-center rounded-full bg-tag px-1 text-[11px] font-bold leading-[18px] text-ink">{count}</span>}
              </span>
              <span className="hidden flex-col items-start leading-tight lg:flex">
                <span className="text-[12px] text-white/60">Carrinho</span>
                <span className="tabular text-[15px] font-semibold">{money(subtotal)}</span>
              </span>
            </button>
          </div>
        </div>
        <CategoryNav />
      </header>
    </>
  );
}

function CartDrawer() {
  const { cartOpen, closeCart } = useUi();
  const cart = useCart();
  const blocked = useCheckoutBlocked();
  return (
    <Drawer
      open={cartOpen}
      onClose={closeCart}
      title={<>Carrinho {cart.count > 0 && <span className="font-sans text-base font-medium text-ash">({cart.count} {cart.count === 1 ? 'item' : 'itens'})</span>}</>}
      footer={
        cart.count > 0 ? (
          <div className="flex flex-col gap-3">
            <CartSummary compact />
            <Button size="lg" disabled={blocked} onClick={() => { closeCart(); navigate('/finalizar'); }}>Finalizar pedido</Button>
            <button onClick={closeCart} className="pb-1 text-sm font-semibold text-ash hover:text-ink">Continuar comprando</button>
          </div>
        ) : undefined
      }
    >
      {cart.count === 0 ? (
        <EmptyState icon={<LuShoppingBag />} title="Carrinho vazio">
          <p>Escolha os cortes no catálogo.</p>
          <Button className="mt-4" onClick={() => { closeCart(); navigate('/catalogo'); }}>Ver catálogo</Button>
        </EmptyState>
      ) : (
        <ul className="divide-y divide-line px-5">
          {cart.entries.map((e) => <CartRow key={e.productId} entry={e} onNavigate={closeCart} />)}
        </ul>
      )}
    </Drawer>
  );
}

export function socialUrl(v: string, kind: 'instagram' | 'facebook') {
  const t = v.trim();
  if (/^https?:\/\//.test(t)) return t;
  const handle = t.replace(/^@/, '');
  return kind === 'instagram' ? `https://instagram.com/${handle}` : `https://facebook.com/${handle}`;
}

export function HoursList({ light }: { light?: boolean }) {
  const { settings } = useStore();
  if (!settings?.hours.length) return null;
  return (
    <dl className="flex flex-col gap-1.5">
      {settings.hours.map((h, i) => (
        <div key={i} className="flex justify-between gap-6">
          <dt className={light ? 'text-white/70' : 'text-smoke'}>{h.label}</dt>
          <dd className="tabular font-semibold">{h.time}</dd>
        </div>
      ))}
    </dl>
  );
}

function Footer() {
  const { settings, categories } = useStore();
  if (!settings) return null;
  return (
    <footer className="mt-20 bg-wine-deep text-white">
      <div className="container-page grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-4">
        <div className="flex flex-col gap-4">
          <BrandMark light />
          {settings.about && <p className="max-w-xs text-sm leading-relaxed text-white/65">{settings.about}</p>}
          <RatingBadge className="text-sm" />
          {(settings.instagram || settings.facebook) && (
            <div className="flex gap-2">
              {settings.instagram && <a href={socialUrl(settings.instagram, 'instagram')} target="_blank" rel="noopener noreferrer" className="flex size-10 items-center justify-center rounded-md bg-white/10 hover:bg-white/20" aria-label="Instagram"><LuInstagram className="size-5" /></a>}
              {settings.facebook && <a href={socialUrl(settings.facebook, 'facebook')} target="_blank" rel="noopener noreferrer" className="flex size-10 items-center justify-center rounded-md bg-white/10 hover:bg-white/20" aria-label="Facebook"><LuFacebook className="size-5" /></a>}
            </div>
          )}
        </div>
        <div className="flex flex-col gap-2.5 text-sm">
          <h3 className="mb-1 font-display text-lg font-semibold">Produtos</h3>
          {categories.map((c) => <Link key={c.id} to={`/catalogo?cat=${c.slug}`} className="text-white/70 hover:text-white">{c.name}</Link>)}
        </div>
        {(settings.whatsapp || settings.phone || settings.address) && (
          <div className="flex flex-col gap-3 text-sm">
            <h3 className="mb-1 font-display text-lg font-semibold">Contato</h3>
            {settings.whatsapp && <a href={waLink(settings.whatsapp, 'Olá! Vim pelo site.')} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-white/70 hover:text-white"><LuMessageCircle className="size-4 shrink-0" /> {waDisplay(settings.whatsapp)}</a>}
            {settings.phone && <a href={`tel:${settings.phone.replace(/\D/g, '')}`} className="flex items-center gap-2 text-white/70 hover:text-white"><LuPhone className="size-4 shrink-0" /> {settings.phone}</a>}
            {settings.address && <a href={safeUrl(settings.maps_url) || `https://maps.google.com/?q=${encodeURIComponent(settings.address)}`} target="_blank" rel="noopener noreferrer" className="flex items-start gap-2 text-white/70 hover:text-white"><LuMapPin className="mt-0.5 size-4 shrink-0" /> {settings.address}</a>}
          </div>
        )}
        {settings.hours.length > 0 && (
          <div className="flex flex-col gap-3 text-sm">
            <h3 className="mb-1 font-display text-lg font-semibold">Horário</h3>
            <OpenBadge className="text-white" />
            <HoursList light />
          </div>
        )}
      </div>
      <div className="border-t border-white/10">
        <div className="container-page flex flex-wrap items-center justify-between gap-2 py-5 text-[13px] text-white/45">
          <span>© {new Date().getFullYear()} {settings.name}. Preços sujeitos a alteração sem aviso.</span>
          <span className="flex gap-5">
            <Link to="/cookies" className="hover:text-white">Política de cookies</Link>
            <a href="#/admin" className="hover:text-white">Área da equipe</a>
          </span>
        </div>
      </div>
    </footer>
  );
}

/** Barra fixa no celular com o total do carrinho. */
function CartBar() {
  const { count, subtotal } = useCart();
  const { openCart } = useUi();
  const { path } = useRoute();
  if (!count || ['/carrinho', '/finalizar'].includes(path) || path.startsWith('/pedido') || path.startsWith('/produto')) return null;
  return (
    <div className="safe-bottom fixed inset-x-0 bottom-0 z-30 border-t border-white/10 bg-wine-dark px-3 pt-2 md:hidden">
      <button onClick={openCart} className="flex h-12 w-full items-center justify-between rounded-md bg-paper px-4 text-wine">
        <span className="flex items-center gap-2 text-[15px] font-semibold"><LuShoppingBag className="size-5" /> Ver carrinho</span>
        <span className="tabular text-[15px] font-bold">{count} {count === 1 ? 'item' : 'itens'}, {money(subtotal)}</span>
      </button>
    </div>
  );
}

export function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <div className="relative isolate flex min-h-dvh flex-col bg-wine">
      {/* Foto de fundo do site inteiro: fixa, apagada e tingida de vinho */}
      <img src="fundo-carnes.jpg" alt="" aria-hidden className="pointer-events-none fixed inset-0 -z-10 h-full w-full object-cover opacity-[0.22] mix-blend-luminosity" />
      <div className="pointer-events-none fixed inset-0 -z-10 bg-gradient-to-b from-wine/30 via-wine/55 to-wine/80" aria-hidden />
      <Header />
      <main className="flex-1 pb-20 md:pb-0">{children}</main>
      <Footer />
      <CartBar />
      <CartDrawer />
    </div>
  );
}
