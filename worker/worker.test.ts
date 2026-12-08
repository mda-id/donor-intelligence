import { beforeEach, describe, expect, it } from 'vitest';
import { exportPKCS8, generateKeyPair, SignJWT } from 'jose';
import { clearMemo, handle, type Env } from './index';
import { convert, resetTokenCache, runQuery } from './bq';
import { SQL_QUEUE, SQL_RECORDS, SQL_REPORT } from './reminder';

const TEAM = 'rz.cloudflareaccess.com', AUD = 'aud-123';
let access: { priv: CryptoKey; pub: CryptoKey }, saPem = '';
const bqRow = (vals: (string | null)[]) => ({ f: vals.map(v => ({ v })) });

beforeEach(async () => {
  clearMemo(); resetTokenCache();
  const k = await generateKeyPair('RS256', { extractable: true }); access = { priv: k.privateKey, pub: k.publicKey };
  saPem = await exportPKCS8((await generateKeyPair('RS256', { extractable: true })).privateKey);
});
const jwt = (o: { aud?: string; iss?: string } = {}) => new SignJWT({ email: 'mda@rumahzakat.org' }).setProtectedHeader({ alg: 'RS256' })
  .setAudience(o.aud ?? AUD).setIssuer(o.iss ?? `https://${TEAM}`).setExpirationTime('5m').sign(access.priv);
const full = (): Env => ({ CF_ACCESS_TEAM_DOMAIN: TEAM, CF_ACCESS_AUD: AUD, GOOGLE_SERVICE_ACCOUNT_EMAIL: 'sa@x.iam.gserviceaccount.com', GOOGLE_PRIVATE_KEY: saPem.replace(/\n/g, '\\n') });
const fakeGoogle = (calls: string[] = []) => (async (url: string | URL | Request, init?: RequestInit) => {
  const u = String(url); calls.push(u);
  if (u.includes('oauth2.googleapis.com/token')) return new Response(JSON.stringify({ access_token: 'tok', expires_in: 3600 }));
  const body = JSON.parse(String(init?.body ?? '{}'));
  calls.push(body.query ?? '');
  return new Response(JSON.stringify({ jobComplete: true, schema: { fields: [{ name: 'id', type: 'STRING' }, { name: 'n', type: 'INTEGER' }, { name: 'ok', type: 'BOOLEAN' }, { name: 'x', type: 'DATE' }] }, rows: [bqRow(['D1', '5', 'true', '2026-12-01']), bqRow(['D2', '0', 'false', null])] }));
}) as unknown as typeof fetch;
const req = async (path: string, withToken = true) => new Request('https://app.test' + path, { headers: withToken ? { 'cf-access-jwt-assertion': await jwt() } : {} });

describe('gerbang akses (gagal-tertutup)', () => {
  it('503 bila Cloudflare Access belum dikonfigurasi — data tidak pernah dilayani', async () => {
    const r = await handle(await req('/api/reminder/queue'), { GOOGLE_SERVICE_ACCOUNT_EMAIL: 'a', GOOGLE_PRIVATE_KEY: 'b' }, { f: fakeGoogle() });
    expect(r.status).toBe(503);
  });
  it('401 tanpa token, token audiens salah, atau penerbit salah', async () => {
    const env = full(), keys = async () => access.pub;
    expect((await handle(await req('/api/reminder/queue', false), env, { keys, f: fakeGoogle() })).status).toBe(401);
    const bad = (o: object) => new Request('https://app.test/api/reminder/queue', { headers: { 'cf-access-jwt-assertion': 'x' } }) && jwt(o);
    for (const o of [{ aud: 'lain' }, { iss: 'https://evil.example' }]) {
      const r = new Request('https://app.test/api/reminder/queue', { headers: { 'cf-access-jwt-assertion': await bad(o) } });
      expect((await handle(r, env, { keys, f: fakeGoogle() })).status).toBe(401);
    }
  });
  it('hanya GET; rute tak dikenal 404', async () => {
    const env = full(), keys = async () => access.pub;
    expect((await handle(new Request('https://app.test/api/reminder/queue', { method: 'POST', headers: { 'cf-access-jwt-assertion': await jwt() } }), env, { keys })).status).toBe(405);
    expect((await handle(await req('/api/lain'), env, { keys })).status).toBe(404);
  });
});

describe('pembacaan BigQuery', () => {
  it('login valid → baris bertipe benar + asOf, dan di-cache', async () => {
    const calls: string[] = [], env = full(), keys = async () => access.pub;
    const r = await handle(await req('/api/reminder/records'), env, { keys, f: fakeGoogle(calls), now: () => Date.UTC(2026, 11, 8, 3) });
    expect(r.status).toBe(200);
    const j = await r.json() as { asOf: string; rows: Record<string, unknown>[] };
    expect(j.asOf).toBe('2026-12-08');
    expect(j.rows).toEqual([{ id: 'D1', n: 5, ok: true, x: '2026-12-01' }, { id: 'D2', n: 0, ok: false, x: null }]);
    const n = calls.length;
    await handle(await req('/api/reminder/records'), env, { keys, f: fakeGoogle(calls), now: () => Date.UTC(2026, 11, 8, 3, 0, 30) });
    expect(calls.length).toBe(n); // dari cache
  });
  it('service account kosong → 503; kegagalan BigQuery → 502 tanpa detail', async () => {
    const keys = async () => access.pub;
    const { GOOGLE_PRIVATE_KEY: _k, ...noKey } = full(); void _k;
    expect((await handle(await req('/api/reminder/queue'), noKey, { keys })).status).toBe(503);
    const boom = (async (u: string | URL | Request) => String(u).includes('oauth2') ? new Response(JSON.stringify({ access_token: 't', expires_in: 3600 })) : new Response('rahasia-internal', { status: 500 })) as unknown as typeof fetch;
    const r = await handle(await req('/api/reminder/report'), full(), { keys, f: boom });
    expect(r.status).toBe(502);
    expect(await r.text()).not.toContain('rahasia-internal');
  });
  it('hanya SELECT yang boleh dijalankan', async () => {
    await expect(runQuery(full(), 'DELETE FROM x', fakeGoogle())).rejects.toThrow(/SELECT/);
  });
  it('konversi tipe', () => {
    expect(convert('7', 'INTEGER')).toBe(7); expect(convert('1.5', 'FLOAT')).toBe(1.5);
    expect(convert('false', 'BOOLEAN')).toBe(false); expect(convert(null, 'STRING')).toBeNull();
  });
});

describe('SQL', () => {
  it('semua SELECT-saja, rekaman & laporan tanpa nama/HP, antrean menyamarkan nama & HP', () => {
    for (const q of [SQL_RECORDS, SQL_QUEUE, SQL_REPORT]) { expect(q.trim().toUpperCase().startsWith('SELECT')).toBe(true); expect(q).not.toMatch(/\b(insert|update|delete|drop|merge)\b/i); }
    expect(SQL_RECORDS).not.toMatch(/nama_donatur|\bhp\b/); expect(SQL_REPORT).not.toMatch(/nama_donatur|\bhp\b/);
    expect(SQL_QUEUE).toContain('****'); expect(SQL_QUEUE).not.toMatch(/AS hp,\s*\n?\s*hp\b/);
  });
});
