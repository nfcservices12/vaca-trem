import { useState } from 'react';
import { useToast } from '../components/overlay';
import { Badge, Card, ErrorState, PageLoader, Select } from '../components/ui';
import { errorMessage } from '../lib/errors';
import { dateTime } from '../lib/format';
import { listProfiles, setRole } from '../services/admin';
import type { Profile, Role } from '../types';
import { PageHeader } from './Layout';
import { useAsync } from './useAsync';

const ROLE_LABEL: Record<Role, string> = { admin: 'Administrador', staff: 'Equipe', pending: 'Sem acesso' };

export function Team({ me }: { me: Profile }) {
  const { data, setData, loading, error, reload } = useAsync(listProfiles, []);
  const [busy, setBusy] = useState<string | null>(null);
  const toast = useToast();

  if (loading) return <PageLoader />;
  if (error || !data) return <ErrorState message={error ?? 'Erro'} onRetry={() => reload()} />;

  const change = async (p: Profile, role: Role) => {
    setBusy(p.id);
    try {
      const [updated] = await setRole(p.id, role);
      setData(data.map((x) => (x.id === p.id ? updated : x)));
      toast(role === 'pending' ? 'Acesso removido' : 'Acesso liberado');
    } catch (e) {
      toast(errorMessage(e), 'error');
    } finally {
      setBusy(null);
    }
  };

  const pending = data.filter((p) => p.role === 'pending');

  return (
    <div>
      <PageHeader title="Equipe" subtitle="Quem cria conta em /admin fica sem acesso até você liberar aqui." />
      {pending.length > 0 && <p className="mb-3 rounded-xl bg-blood/10 p-3 text-sm font-semibold text-blood">{pending.length} {pending.length === 1 ? 'pessoa aguardando' : 'pessoas aguardando'} liberação.</p>}
      <ul className="flex flex-col gap-2">
        {data.map((p) => (
          <Card key={p.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
            <div className="min-w-0">
              <p className="flex flex-wrap items-center gap-2 font-bold">{p.full_name || p.email} {p.id === me.id && <Badge>Você</Badge>}</p>
              <p className="truncate text-[13px] text-ash">{p.email} · desde {dateTime(p.created_at)}</p>
            </div>
            <Select value={p.role} disabled={p.id === me.id || busy === p.id} onChange={(e) => change(p, e.target.value as Role)} className="w-auto min-w-44" aria-label={`Acesso de ${p.email}`}>
              {(Object.keys(ROLE_LABEL) as Role[]).map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}
            </Select>
          </Card>
        ))}
      </ul>
      <p className="mt-4 text-[13px] text-ash"><b>Equipe</b> gerencia produtos, pedidos e loja. <b>Administrador</b> também libera acessos.</p>
    </div>
  );
}
