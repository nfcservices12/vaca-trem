import { useCallback, useEffect, useState } from 'react';
import { LuClock, LuLogOut } from 'react-icons/lu';
import { Button, ErrorState, PageLoader } from '../components/ui';
import { errorMessage } from '../lib/errors';
import type { Route } from '../lib/router';
import { auth, getSession, onAuthChange, type Session } from '../lib/supabase';
import { fetchMyProfile } from '../services/admin';
import type { Profile } from '../types';
import { AdminLayout } from './Layout';
import { Categories } from './Categories';
import { Dashboard } from './Dashboard';
import { Login } from './Login';
import { OrderDetail } from './OrderDetail';
import { Orders } from './Orders';
import { ProductForm } from './ProductForm';
import { Products } from './Products';
import { SettingsPage } from './Settings';
import { Team } from './Team';

export default function AdminApp({ route }: { route: Route }) {
  const [session, setSession] = useState<Session | null>(getSession);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(!!getSession());
  const [error, setError] = useState<string | null>(null);

  useEffect(() => onAuthChange(setSession) as unknown as () => void, []);

  const loadProfile = useCallback(async () => {
    if (!session) {
      setProfile(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      setProfile(await fetchMyProfile(session.user.id));
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [session?.user.id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  useEffect(() => {
    document.title = 'Painel · Vaca Trem';
  }, []);

  if (!session) return <Login />;
  if (loading) return <PageLoader label="Verificando acesso…" />;
  if (error) return <ErrorState message={error} onRetry={loadProfile} />;

  if (!profile || profile.role === 'pending') {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-cream px-6 text-ink">
        <div className="flex max-w-sm flex-col items-center gap-3 text-center">
          <LuClock className="size-10 text-brass" />
          <h1 className="font-display text-3xl font-bold">Aguardando liberação</h1>
          <p className="text-[15px] text-ash">
            Sua conta <b className="text-ink">{session.user.email}</b> foi criada. Peça para o administrador liberar seu acesso em “Equipe”.
          </p>
          <div className="mt-2 flex gap-2">
            <Button variant="outline" onClick={loadProfile}>Já liberaram</Button>
            <Button variant="ghost" icon={<LuLogOut className="size-4" />} onClick={() => auth.signOut()}>Sair</Button>
          </div>
        </div>
      </div>
    );
  }

  const [, section, sub] = route.segments;
  let page;
  switch (section) {
    case undefined:
      page = <Dashboard />;
      break;
    case 'produtos':
      page = sub ? <ProductForm id={sub === 'novo' ? null : sub} /> : <Products />;
      break;
    case 'categorias':
      page = <Categories />;
      break;
    case 'pedidos':
      page = sub ? <OrderDetail code={decodeURIComponent(sub)} /> : <Orders route={route} />;
      break;
    case 'configuracoes':
      page = <SettingsPage />;
      break;
    case 'equipe':
      page = profile.role === 'admin' ? <Team me={profile} /> : <ErrorState message="Só o administrador acessa esta área." />;
      break;
    default:
      page = <ErrorState message="Página não encontrada." />;
  }

  return (
    <AdminLayout profile={profile} section={section ?? ''}>
      {page}
    </AdminLayout>
  );
}
