// Cliente leve do Supabase (REST, RPC, Auth e Storage) usando fetch.
import { SUPABASE_ANON_KEY, SUPABASE_URL } from '../config';

export interface Session {
  access_token: string;
  refresh_token: string;
  expires_at: number; // segundos (epoch)
  user: { id: string; email: string };
}

export class ApiError extends Error {
  status: number;
  code?: string;
  constructor(message: string, status: number, code?: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

const SESSION_KEY = 'vt-admin-session';
type Listener = (s: Session | null) => void;
const listeners = new Set<Listener>();
let session: Session | null = readSession();
let refreshing: Promise<Session | null> | null = null;

function readSession(): Session | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as Session) : null;
  } catch {
    return null;
  }
}

function setSession(s: Session | null) {
  session = s;
  try {
    if (s) localStorage.setItem(SESSION_KEY, JSON.stringify(s));
    else localStorage.removeItem(SESSION_KEY);
  } catch {
    /* armazenamento indisponível */
  }
  listeners.forEach((l) => l(s));
}

export function onAuthChange(l: Listener) {
  listeners.add(l);
  return () => listeners.delete(l);
}

export function getSession() {
  return session;
}

async function parseError(res: Response): Promise<ApiError> {
  let msg = `Erro ${res.status}`;
  let code: string | undefined;
  try {
    const body = await res.json();
    msg = body.message || body.msg || body.error_description || body.error || msg;
    code = body.code || body.error_code;
  } catch {
    /* sem corpo */
  }
  return new ApiError(String(msg), res.status, code);
}

function toSession(body: any): Session {
  return {
    access_token: body.access_token,
    refresh_token: body.refresh_token,
    expires_at: body.expires_at ?? Math.floor(Date.now() / 1000) + (body.expires_in ?? 3600),
    user: { id: body.user.id, email: body.user.email },
  };
}

async function refreshSession(): Promise<Session | null> {
  if (!session) return null;
  if (!refreshing) {
    const token = session.refresh_token;
    refreshing = (async () => {
      const res = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=refresh_token`, {
        method: 'POST',
        headers: { apikey: SUPABASE_ANON_KEY, 'Content-Type': 'application/json' },
        body: JSON.stringify({ refresh_token: token }),
      });
      if (!res.ok) {
        setSession(null);
        return null;
      }
      const s = toSession(await res.json());
      setSession(s);
      return s;
    })().finally(() => {
      refreshing = null;
    });
  }
  return refreshing;
}

async function accessToken(): Promise<string> {
  if (!session) return SUPABASE_ANON_KEY;
  if (session.expires_at - 60 < Date.now() / 1000) {
    const s = await refreshSession();
    return s?.access_token ?? SUPABASE_ANON_KEY;
  }
  return session.access_token;
}

async function request(path: string, init: RequestInit = {}, retry = true): Promise<Response> {
  const token = await accessToken();
  const headers = new Headers(init.headers);
  headers.set('apikey', SUPABASE_ANON_KEY);
  headers.set('Authorization', `Bearer ${token}`);
  const res = await fetch(`${SUPABASE_URL}${path}`, { ...init, headers });
  if (res.status === 401 && retry && session) {
    const s = await refreshSession();
    if (s) return request(path, init, false);
  }
  return res;
}

// ---------- REST ----------
export const db = {
  async select<T>(table: string, query = 'select=*'): Promise<T[]> {
    const res = await request(`/rest/v1/${table}?${query}`);
    if (!res.ok) throw await parseError(res);
    return res.json();
  },
  async insert<T>(table: string, values: object): Promise<T> {
    const res = await request(`/rest/v1/${table}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Prefer: 'return=representation' },
      body: JSON.stringify(values),
    });
    if (!res.ok) throw await parseError(res);
    const rows = await res.json();
    return rows[0];
  },
  async update<T>(table: string, filter: string, values: object): Promise<T[]> {
    const res = await request(`/rest/v1/${table}?${filter}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Prefer: 'return=representation' },
      body: JSON.stringify(values),
    });
    if (!res.ok) throw await parseError(res);
    const rows = (await res.json()) as T[];
    if (rows.length === 0) throw new ApiError('Sem permissão para alterar este registro.', 403);
    return rows;
  },
  async remove(table: string, filter: string): Promise<number> {
    const res = await request(`/rest/v1/${table}?${filter}`, {
      method: 'DELETE',
      headers: { Prefer: 'return=representation' },
    });
    if (!res.ok) throw await parseError(res);
    const rows = await res.json();
    if (rows.length === 0) throw new ApiError('Sem permissão para excluir este registro.', 403);
    return rows.length;
  },
  async rpc<T>(fn: string, args: object): Promise<T> {
    const res = await request(`/rest/v1/rpc/${fn}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(args),
    });
    if (!res.ok) throw await parseError(res);
    return res.json();
  },
};

// ---------- Auth ----------
export const auth = {
  async signIn(email: string, password: string) {
    const res = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
      method: 'POST',
      headers: { apikey: SUPABASE_ANON_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    if (!res.ok) throw await parseError(res);
    setSession(toSession(await res.json()));
  },
  /** Retorna true se já entrou direto; false se precisa confirmar o e-mail. */
  async signUp(email: string, password: string, fullName: string): Promise<boolean> {
    const res = await fetch(`${SUPABASE_URL}/auth/v1/signup`, {
      method: 'POST',
      headers: { apikey: SUPABASE_ANON_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, data: { full_name: fullName } }),
    });
    if (!res.ok) throw await parseError(res);
    const body = await res.json();
    if (body.access_token) {
      setSession(toSession(body));
      return true;
    }
    return false;
  },
  async signOut() {
    const token = session?.access_token;
    setSession(null);
    if (token) {
      fetch(`${SUPABASE_URL}/auth/v1/logout`, {
        method: 'POST',
        headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${token}` },
      }).catch(() => undefined);
    }
  },
};

// ---------- Storage ----------
export const storage = {
  async upload(bucket: string, path: string, file: Blob): Promise<string> {
    const res = await request(`/storage/v1/object/${bucket}/${path}`, {
      method: 'POST',
      headers: { 'Content-Type': file.type || 'application/octet-stream', 'x-upsert': 'true', 'cache-control': '31536000' },
      body: file,
    });
    if (!res.ok) throw await parseError(res);
    return `${SUPABASE_URL}/storage/v1/object/public/${bucket}/${path}`;
  },
  async remove(bucket: string, publicUrl: string) {
    const marker = `/object/public/${bucket}/`;
    const i = publicUrl.indexOf(marker);
    if (i < 0 || !publicUrl.startsWith(SUPABASE_URL)) return;
    const path = publicUrl.slice(i + marker.length);
    await request(`/storage/v1/object/${bucket}`, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prefixes: [path] }),
    }).catch(() => undefined);
  },
};
