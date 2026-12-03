import { useState } from 'react';
import { LuArrowLeft, LuEye, LuEyeOff } from 'react-icons/lu';
import { Button, Field, Input } from '../components/ui';
import { errorMessage } from '../lib/errors';
import { auth } from '../lib/supabase';

export function Login() {
  const [mode, setMode] = useState<'entrar' | 'criar'>('entrar');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setError('Informe um e-mail válido.');
    if (password.length < 6) return setError('A senha precisa ter pelo menos 6 caracteres.');
    if (mode === 'criar' && name.trim().length < 2) return setError('Informe seu nome.');
    setLoading(true);
    try {
      if (mode === 'entrar') await auth.signIn(email.trim(), password);
      else {
        const logged = await auth.signUp(email.trim(), password, name.trim());
        if (!logged) {
          setInfo('Conta criada! Abra o e-mail de confirmação que enviamos e depois volte aqui para entrar.');
          setMode('entrar');
        }
      }
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid min-h-dvh bg-ink lg:grid-cols-2">
      <div className="grain relative hidden flex-col justify-between bg-[radial-gradient(120%_90%_at_100%_0%,#6f130d_0%,transparent_55%)] p-12 text-cream lg:flex">
        <a href="#/" className="flex items-center gap-2 text-sm text-bone/70 hover:text-cream"><LuArrowLeft className="size-4" /> Ver o site</a>
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.3em] text-brass">Painel da equipe</p>
          <h1 className="mt-2 font-display text-6xl leading-none">Vaca Trem</h1>
          <p className="mt-4 max-w-sm text-bone/70">Produtos, preços, pedidos e configurações do açougue em um só lugar.</p>
        </div>
        <span />
      </div>

      <div className="flex items-center justify-center bg-cream px-5 py-10 lg:rounded-l-[2rem]">
        <form onSubmit={submit} className="flex w-full max-w-sm flex-col gap-4" noValidate>
          <div className="mb-2 lg:hidden">
            <p className="text-[11px] font-bold uppercase tracking-[0.3em] text-blood">Painel da equipe</p>
            <p className="font-display text-4xl">Vaca Trem</p>
          </div>
          <h2 className="font-display text-3xl">{mode === 'entrar' ? 'Entrar' : 'Criar acesso'}</h2>
          {mode === 'criar' && (
            <Field label="Seu nome" htmlFor="nome">
              <Input id="nome" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
            </Field>
          )}
          <Field label="E-mail" htmlFor="email">
            <Input id="email" type="email" inputMode="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </Field>
          <Field label="Senha" htmlFor="senha" hint={mode === 'criar' ? 'Mínimo de 6 caracteres.' : undefined}>
            <div className="relative">
              <Input id="senha" type={show ? 'text' : 'password'} autoComplete={mode === 'entrar' ? 'current-password' : 'new-password'} value={password} onChange={(e) => setPassword(e.target.value)} className="pr-12" />
              <button type="button" onClick={() => setShow((s) => !s)} className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-2 text-ash hover:bg-ink/5" aria-label={show ? 'Esconder senha' : 'Mostrar senha'}>
                {show ? <LuEyeOff className="size-5" /> : <LuEye className="size-5" />}
              </button>
            </div>
          </Field>
          {error && <p className="rounded-xl bg-blood/10 p-3 text-sm font-semibold text-blood" role="alert">{error}</p>}
          {info && <p className="rounded-xl bg-herb/10 p-3 text-sm font-semibold text-herb" role="status">{info}</p>}
          <Button type="submit" size="lg" loading={loading} className="mt-1">
            {mode === 'entrar' ? 'Entrar' : 'Criar conta'}
          </Button>
          <button type="button" onClick={() => { setMode(mode === 'entrar' ? 'criar' : 'entrar'); setError(null); }} className="text-sm font-semibold text-ash hover:text-ink">
            {mode === 'entrar' ? 'Primeiro acesso? Criar conta' : 'Já tenho conta. Entrar'}
          </button>
          {mode === 'criar' && <p className="text-center text-[12px] text-ash">Novas contas só entram no painel depois que o administrador liberar.</p>}
          <a href="#/" className="text-center text-sm text-ash hover:text-ink lg:hidden">← Ver o site</a>
        </form>
      </div>
    </div>
  );
}
