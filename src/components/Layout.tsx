import type { ReactNode } from 'react';
import { LuArrowRight, LuClock, LuFacebook, LuInstagram, LuMapPin, LuMessageCircle, LuPhone, LuShoppingBag } from 'react-icons/lu';
import { money, phoneMask } from '../lib/format';
import { Link, useRoute } from '../lib/router';
import { waLink } from '../lib/whatsapp';
import { useCart } from '../state/cart';
import { useStore } from '../state/store';
import { cx } from './ui';

export function BrandMark({ light, compact }: { light?: boolean; compact?: boolean }) {
  const { settings } = useStore();
  const name = settings?.name || 'Vaca Trem';
  if (settings?.logo_url) {
    return <img src={settings.logo_url} alt={name} className={cx('w-auto object-contain', compact ? 'h-9' : 'h-11')} />;
  }
  return (
    <span className="flex flex-col leading-none">
      <span className={cx('font-display font-semibold tracking-tight', compact ? 'text-[22px]' : 'text-[26px]', light ? 'text-cream' : 'text-ink')}>{name}</span>
      <span className={cx('mt-0.5 text-[9px] font-bold uppercase tracking-[0.32em]', light ? 'text-brass' : 'text-blood')}>Açougue</span>
    </span>
  );
}

function Header() {
  const { count } = useCart();
  const { path } = useRoute();
  const { settings } = useStore();
  const nav = [
    { to: '/', label: 'Início', active: path === '/' },
    { to: '/catalogo', label: 'Catálogo', active: path.startsWith('/catalogo') || path.startsWith('/produto') },
  ];
  return (
    <>
      {settings?.announcement && (
        <div className="bg-blood px-4 py-2 text-center text-[13px] font-semibold text-white">{settings.announcement}</div>
      )}
      <header className="sticky top-0 z-40 border-b border-ink/10 bg-cream/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4">
          <Link to="/" aria-label="Página inicial">
            <BrandMark compact />
          </Link>
          <nav className="flex items-center gap-1">
            {nav.map((n) => (
              <Link key={n.to} to={n.to} className={cx('hidden rounded-full px-3.5 py-2 text-sm font-semibold transition sm:block', n.active ? 'bg-ink/5 text-ink' : 'text-ash hover:text-ink')}>
                {n.label}
              </Link>
            ))}
            <Link to="/carrinho" className="relative ml-1 flex h-11 items-center gap-2 rounded-full bg-ink pl-3.5 pr-4 text-sm font-semibold text-cream transition hover:bg-coal" aria-label={`Carrinho com ${count} itens`}>
              <LuShoppingBag className="size-[18px]" />
              <span className="hidden sm:inline">Carrinho</span>
              <span className={cx('tabular flex min-w-5 items-center justify-center rounded-full px-1 text-[12px] font-bold', count ? 'bg-blood text-white' : 'bg-cream/15 text-cream/70')}>{count}</span>
            </Link>
          </nav>
        </div>
      </header>
    </>
  );
}

function Footer() {
  const { settings } = useStore();
  if (!settings) return null;
  const hasContact = settings.whatsapp || settings.phone || settings.address || settings.hours.length > 0;
  return (
    <footer className="mt-16 bg-ink text-bone/80">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:grid-cols-[1.2fr_1fr_1fr]">
        <div className="flex flex-col gap-4">
          <BrandMark light />
          {settings.about && <p className="max-w-sm text-sm leading-relaxed text-bone/70">{settings.about}</p>}
          <div className="flex gap-2">
            {settings.instagram && (
              <a href={socialUrl(settings.instagram, 'instagram')} target="_blank" rel="noopener noreferrer" className="flex size-10 items-center justify-center rounded-full bg-cream/10 text-cream hover:bg-cream/20" aria-label="Instagram">
                <LuInstagram className="size-5" />
              </a>
            )}
            {settings.facebook && (
              <a href={socialUrl(settings.facebook, 'facebook')} target="_blank" rel="noopener noreferrer" className="flex size-10 items-center justify-center rounded-full bg-cream/10 text-cream hover:bg-cream/20" aria-label="Facebook">
                <LuFacebook className="size-5" />
              </a>
            )}
          </div>
        </div>
        {hasContact && (
          <div className="flex flex-col gap-3 text-sm">
            <h3 className="text-[11px] font-bold uppercase tracking-[0.25em] text-brass">Contato</h3>
            {settings.whatsapp && (
              <a href={waLink(settings.whatsapp, 'Olá! Vim pelo site.')} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 hover:text-cream">
                <LuMessageCircle className="size-4 shrink-0" /> WhatsApp {phoneMask(settings.whatsapp.replace(/^55(?=\d{10,11}$)/, ''))}
              </a>
            )}
            {settings.phone && (
              <a href={`tel:${settings.phone.replace(/\D/g, '')}`} className="flex items-center gap-2 hover:text-cream">
                <LuPhone className="size-4 shrink-0" /> {settings.phone}
              </a>
            )}
            {settings.address && (
              <a href={settings.maps_url || `https://maps.google.com/?q=${encodeURIComponent(settings.address)}`} target="_blank" rel="noopener noreferrer" className="flex items-start gap-2 hover:text-cream">
                <LuMapPin className="mt-0.5 size-4 shrink-0" /> {settings.address}
              </a>
            )}
          </div>
        )}
        {settings.hours.length > 0 && (
          <div className="flex flex-col gap-3 text-sm">
            <h3 className="text-[11px] font-bold uppercase tracking-[0.25em] text-brass">Horários</h3>
            <HoursList light />
          </div>
        )}
      </div>
      <div className="border-t border-cream/10">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-5 text-xs text-bone/50">
          <span>© {new Date().getFullYear()} {settings.name}</span>
          <a href="#/admin" className="hover:text-bone">Área da equipe</a>
        </div>
      </div>
    </footer>
  );
}

export function HoursList({ light }: { light?: boolean }) {
  const { settings } = useStore();
  if (!settings?.hours.length) return null;
  return (
    <ul className="flex flex-col gap-1.5">
      {settings.hours.map((h, i) => (
        <li key={i} className="flex items-start gap-2">
          <LuClock className={cx('mt-0.5 size-4 shrink-0', light ? 'text-bone/50' : 'text-ash')} />
          <span>
            <span className="font-semibold">{h.label}</span> <span className={light ? 'text-bone/70' : 'text-ash'}>{h.time}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}

export function socialUrl(v: string, kind: 'instagram' | 'facebook') {
  const t = v.trim();
  if (/^https?:\/\//.test(t)) return t;
  const handle = t.replace(/^@/, '');
  return kind === 'instagram' ? `https://instagram.com/${handle}` : `https://facebook.com/${handle}`;
}

/** Barra fixa no celular com o total do carrinho. */
function CartBar() {
  const { count, subtotal } = useCart();
  const { path } = useRoute();
  if (!count || path === '/carrinho' || path === '/finalizar' || path.startsWith('/pedido') || path.startsWith('/produto')) return null;
  return (
    <div className="safe-bottom fixed inset-x-0 bottom-0 z-30 animate-rise px-3 pt-2 sm:hidden">
      <Link to="/carrinho" className="flex h-14 items-center justify-between rounded-2xl bg-blood px-4 text-white shadow-[var(--shadow-lift)]">
        <span className="flex items-center gap-2 text-sm font-semibold">
          <LuShoppingBag className="size-5" /> {count} {count === 1 ? 'item' : 'itens'}
        </span>
        <span className="flex items-center gap-1.5 font-bold">
          <span className="tabular">{money(subtotal)}</span> <LuArrowRight className="size-4" />
        </span>
      </Link>
    </div>
  );
}

export function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <Header />
      <main className="flex-1 pb-20 sm:pb-0">{children}</main>
      <Footer />
      <CartBar />
    </div>
  );
}
