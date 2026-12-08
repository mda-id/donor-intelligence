import type { JWTVerifyGetKey } from 'jose';
import { authenticate, type AccessEnv } from './access';
import { ConfigError, type BqEnv } from './bq';
import { jakartaToday, loaders, makeRunner, type Dataset } from './reminder';

export interface Env extends BqEnv, AccessEnv { ASSETS?: { fetch: (r: Request) => Promise<Response> } }

const json = (body: unknown, status = 200, extra: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'private, no-store', ...extra } });

const memo = new Map<string, { at: number; rows: unknown[] }>();
const TTL = 60_000;

export interface Deps { f?: typeof fetch; now?: () => number; keys?: JWTVerifyGetKey }

export async function handle(req: Request, env: Env, deps: Deps = {}): Promise<Response> {
  const url = new URL(req.url);
  const m = /^\/api\/reminder\/(records|queue|report)$/.exec(url.pathname);
  if (!url.pathname.startsWith('/api/')) return env.ASSETS ? env.ASSETS.fetch(req) : json({ error: 'Tidak ditemukan' }, 404);
  if (req.method !== 'GET') return json({ error: 'Metode tidak diizinkan' }, 405);
  if (!m) return json({ error: 'Tidak ditemukan' }, 404);

  const auth = await authenticate(req, env, deps.keys);
  if (!auth.ok) return json({ error: auth.message }, auth.status);

  const name = m[1] as Dataset;
  const now = deps.now?.() ?? Date.now();
  const hit = memo.get(name);
  if (hit && now - hit.at < TTL) return json({ asOf: jakartaToday(new Date(now)), rows: hit.rows });
  try {
    const rows = await loaders[name](makeRunner(env, deps.f));
    memo.set(name, { at: now, rows });
    return json({ asOf: jakartaToday(new Date(now)), rows });
  } catch (e) {
    if (e instanceof ConfigError) return json({ error: e.message }, 503);
    return json({ error: 'Gagal membaca BigQuery' }, 502); // detail teknis tidak dibocorkan ke klien
  }
}
export const clearMemo = () => memo.clear();

export default { fetch: (req: Request, env: Env) => handle(req, env) };
