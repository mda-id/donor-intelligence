import { createRemoteJWKSet, jwtVerify, type JWTVerifyGetKey } from 'jose';

export interface AccessEnv { CF_ACCESS_TEAM_DOMAIN?: string; CF_ACCESS_AUD?: string }
export type AuthResult = { ok: true; email: string } | { ok: false; status: 401 | 503; message: string };

/**
 * Gerbang akses: hanya permintaan yang membawa JWT Cloudflare Access valid yang boleh membaca data donatur.
 * Gagal-tertutup: bila Access belum dikonfigurasi, semua permintaan data ditolak (503).
 */
export async function authenticate(req: Request, env: AccessEnv, keys?: JWTVerifyGetKey): Promise<AuthResult> {
  const team = env.CF_ACCESS_TEAM_DOMAIN, aud = env.CF_ACCESS_AUD;
  if (!team || !aud) return { ok: false, status: 503, message: 'Akses belum dikonfigurasi (Cloudflare Access)' };
  const token = req.headers.get('cf-access-jwt-assertion');
  if (!token) return { ok: false, status: 401, message: 'Perlu login' };
  try {
    const jwks = keys ?? createRemoteJWKSet(new URL(`https://${team}/cdn-cgi/access/certs`));
    const { payload } = await jwtVerify(token, jwks, { audience: aud, issuer: `https://${team}` });
    return { ok: true, email: String(payload.email ?? '') };
  } catch {
    return { ok: false, status: 401, message: 'Sesi tidak valid' };
  }
}
