import { createPublicKey, verify, type JsonWebKey } from 'node:crypto';

const issuer = 'https://hidden-tooth-a845.cloudflareaccess.com';
const audience = process.env.STUDIO_ACCESS_AUD;
export const hosted = process.env.STUDIO_HOSTED === '1';
if (hosted && !/^[a-f0-9]{64}$/.test(audience ?? '')) throw new Error('Missing Access audience');

let keys: (JsonWebKey & { kid: string })[] = [];
let refreshAt = 0;

export async function authorized(value: string | string[] | undefined) {
  if (typeof value !== 'string' || value.length > 12000) return false;
  try {
    const parts = value.split('.');
    if (parts.length !== 3) return false;
    const [header, payload, signature] = parts;
    const meta = JSON.parse(Buffer.from(header, 'base64url').toString());
    if (meta.alg !== 'RS256' || typeof meta.kid !== 'string') return false;
    if (Date.now() >= refreshAt) {
      const response = await fetch(issuer + '/cdn-cgi/access/certs', {
        redirect: 'error', signal: AbortSignal.timeout(5000),
      });
      if (!response.ok) return false;
      const data = await response.json();
      if (!Array.isArray(data.keys)) return false;
      keys = data.keys;
      refreshAt = Date.now() + 300000;
    }
    const key = keys.find(k => k.kid === meta.kid && k.kty === 'RSA');
    if (!key || !verify('RSA-SHA256', Buffer.from(header + '.' + payload),
      createPublicKey({ key, format: 'jwk' }), Buffer.from(signature, 'base64url'))) return false;
    const claims = JSON.parse(Buffer.from(payload, 'base64url').toString());
    const now = Date.now() / 1000;
    return claims.iss === issuer && Array.isArray(claims.aud) && claims.aud.includes(audience)
      && typeof claims.email === 'string' && claims.email.length > 0
      && Number.isFinite(claims.exp) && now < claims.exp
      && (claims.nbf === undefined || (Number.isFinite(claims.nbf) && claims.nbf <= now));
  } catch {
    return false;
  }
}
