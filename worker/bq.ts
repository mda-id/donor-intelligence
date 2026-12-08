import { importPKCS8, SignJWT } from 'jose';

export interface BqEnv {
  GOOGLE_SERVICE_ACCOUNT_EMAIL?: string;
  GOOGLE_PRIVATE_KEY?: string;
  BQ_PROJECT?: string;
  BQ_LOCATION?: string;
}
type Fetch = typeof fetch;
export class ConfigError extends Error {}

let cached: { token: string; exp: number } | null = null;

async function accessToken(env: BqEnv, f: Fetch, now = Date.now()): Promise<string> {
  const email = env.GOOGLE_SERVICE_ACCOUNT_EMAIL, rawKey = env.GOOGLE_PRIVATE_KEY;
  if (!email || !rawKey) throw new ConfigError('Service account Google belum dikonfigurasi');
  if (cached && cached.exp - 60_000 > now) return cached.token;
  const key = await importPKCS8(rawKey.replace(/\\n/g, '\n'), 'RS256');
  const jwt = await new SignJWT({ scope: 'https://www.googleapis.com/auth/bigquery.readonly' })
    .setProtectedHeader({ alg: 'RS256', typ: 'JWT' }).setIssuer(email).setSubject(email)
    .setAudience('https://oauth2.googleapis.com/token').setIssuedAt().setExpirationTime('1h').sign(key);
  const r = await f('https://oauth2.googleapis.com/token', {
    method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: jwt }),
  });
  if (!r.ok) throw new Error(`Token Google ditolak (${r.status})`);
  const j = (await r.json()) as { access_token: string; expires_in: number };
  cached = { token: j.access_token, exp: now + j.expires_in * 1000 };
  return cached.token;
}
export const resetTokenCache = () => { cached = null; };

interface Field { name: string; type: string }
interface QueryResponse { jobComplete?: boolean; jobReference?: { jobId: string; location?: string }; schema?: { fields: Field[] }; rows?: { f: { v: string | null }[] }[]; pageToken?: string }

export function convert(v: string | null, type: string): unknown {
  if (v === null || v === undefined) return null;
  switch (type) {
    case 'INTEGER': case 'INT64': return Number(v);
    case 'FLOAT': case 'FLOAT64': case 'NUMERIC': case 'BIGNUMERIC': return Number(v);
    case 'BOOLEAN': case 'BOOL': return v === 'true';
    case 'TIMESTAMP': return new Date(Number(v) * 1000).toISOString();
    default: return v; // STRING, DATE, ...
  }
}

/** Menjalankan SELECT (hanya baca) dan mengembalikan baris sebagai objek. */
export async function runQuery<T = Record<string, unknown>>(env: BqEnv, sql: string, f: Fetch = fetch): Promise<T[]> {
  if (!/^\s*(select|with)\b/i.test(sql)) throw new Error('Hanya query SELECT yang diizinkan');
  const project = env.BQ_PROJECT ?? 'data-gold-rz';
  const location = env.BQ_LOCATION ?? 'asia-southeast2';
  const token = await accessToken(env, f);
  const headers = { authorization: `Bearer ${token}`, 'content-type': 'application/json' };
  const base = `https://bigquery.googleapis.com/bigquery/v2/projects/${project}`;
  let res = await f(`${base}/queries`, { method: 'POST', headers, body: JSON.stringify({ query: sql, useLegacySql: false, location, timeoutMs: 20_000, maxResults: 10_000 }) });
  if (!res.ok) throw new Error(`BigQuery error ${res.status}`);
  let page = (await res.json()) as QueryResponse;
  const fields = () => page.schema?.fields ?? [];
  const out: T[] = [];
  let schema: Field[] = [];
  for (let guard = 0; guard < 50; guard++) {
    if (page.jobComplete === false) throw new Error('BigQuery belum selesai (timeout)');
    if (!schema.length) schema = fields();
    for (const row of page.rows ?? []) {
      const o: Record<string, unknown> = {};
      row.f.forEach((c, i) => { o[schema[i].name] = convert(c.v, schema[i].type); });
      out.push(o as T);
    }
    if (!page.pageToken || !page.jobReference) break;
    const loc = page.jobReference.location ?? location;
    res = await f(`${base}/queries/${page.jobReference.jobId}?location=${loc}&maxResults=10000&pageToken=${encodeURIComponent(page.pageToken)}`, { headers });
    if (!res.ok) throw new Error(`BigQuery error ${res.status}`);
    page = (await res.json()) as QueryResponse;
  }
  return out;
}
