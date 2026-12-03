import type { ReactNode } from 'react';
import { LuExternalLink, LuLayoutDashboard, LuLogOut, LuPackage, LuReceipt, LuSettings, LuTags, LuUsers } from 'react-icons/lu';
import { cx } from '../components/ui';
import { Link } from '../lib/router';
import { auth } from '../lib/supabase';
import type { Profile } from '../types';

const NAV = [
  { key: '', to: '/admin', label: 'Início', icon: LuLayoutDashboard },
  { key: 'pedidos', to: '/admin/pedidos', label: 'Pedidos', icon: LuReceipt },
  { key: 'produtos', to: '/admin/produtos', label: 'Produtos', icon: LuPackage },
  { key: 'categorias', to: '/admin/categorias', label: 'Categorias', icon: LuTags },
  { key: 'configuracoes', to: '/admin/configuracoes', label: 'Loja', icon: LuSettings },
];

export function AdminLayout({ profile, section, children }: { profile: Profile; section: string; children: ReactNode }) {
  const nav = profile.role === 'admin' ? [...NAV, { key: 'equipe', to: '/admin/equipe', label: 'Equipe', icon: LuUsers }] : NAV;
  return (
    <div className="min-h-dvh bg-cream lg:grid lg:grid-cols-[240px_1fr]">
      {/* Lateral (computador) */}
      <aside className="sticky top-0 hidden h-dvh flex-col bg-ink p-4 text-bone lg:flex">
        <div className="px-2 pb-6 pt-2">
          <p className="font-display text-2xl text-cream">Vaca Trem</p>
          <p className="text-[10px] font-bold uppercase tracking-[0.3em] text-brass">Painel</p>
        </div>
        <nav className="flex flex-1 flex-col gap-1">
          {nav.map((n) => (
            <Link key={n.key} to={n.to} className={cx('flex items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] font-semibold transition', section === n.key ? 'bg-cream/10 text-cream' : 'text-bone/60 hover:bg-cream/5 hover:text-cream')}>
              <n.icon className="size-5" /> {n.label}
            </Link>
          ))}
        </nav>
        <a href="#/" target="_blank" rel="noopener" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-bone/60 hover:text-cream">
          <LuExternalLink className="size-4" /> Ver o site
        </a>
        <div className="mt-2 border-t border-cream/10 px-3 pt-3">
          <p className="truncate text-sm text-cream">{profile.full_name || profile.email}</p>
          <p className="text-[12px] text-bone/50">{profile.role === 'admin' ? 'Administrador' : 'Equipe'}</p>
          <button onClick={() => auth.signOut()} className="mt-2 flex items-center gap-2 text-sm text-bone/60 hover:text-cream">
            <LuLogOut className="size-4" /> Sair
          </button>
        </div>
      </aside>

      {/* Topo (celular) */}
      <div className="flex min-w-0 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-ink/10 bg-cream/90 px-4 backdrop-blur-md lg:hidden">
          <span className="font-display text-xl">Vaca Trem <span className="ml-1 align-middle text-[10px] font-bold uppercase tracking-[0.25em] text-blood">Painel</span></span>
          <div className="flex items-center gap-1">
            <a href="#/" target="_blank" rel="noopener" className="rounded-full p-2.5 text-ash hover:bg-ink/5" aria-label="Ver o site"><LuExternalLink className="size-5" /></a>
            <button onClick={() => auth.signOut()} className="rounded-full p-2.5 text-ash hover:bg-ink/5" aria-label="Sair"><LuLogOut className="size-5" /></button>
          </div>
        </header>
        <main className="mx-auto w-full max-w-5xl flex-1 px-4 pb-28 pt-5 lg:px-8 lg:pb-10 lg:pt-8">{children}</main>
      </div>

      {/* Navegação inferior (celular) */}
      <nav className="safe-bottom fixed inset-x-0 bottom-0 z-40 grid border-t border-ink/10 bg-paper/95 pt-1.5 backdrop-blur-md lg:hidden" style={{ gridTemplateColumns: `repeat(${nav.length}, minmax(0,1fr))` }}>
        {nav.map((n) => (
          <Link key={n.key} to={n.to} className={cx('flex flex-col items-center gap-0.5 py-1 text-[11px] font-semibold', section === n.key ? 'text-blood' : 'text-ash')}>
            <n.icon className="size-[22px]" /> {n.label}
          </Link>
        ))}
      </nav>
    </div>
  );
}

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="font-display text-3xl leading-tight lg:text-4xl">{title}</h1>
        {subtitle && <p className="mt-1 text-[14px] text-ash">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}
