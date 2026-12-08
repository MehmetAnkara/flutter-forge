/**
 * Small Web Crypto helpers. Workers run on V8 isolates (no Node crypto), so we use
 * the standard `crypto.subtle` API. No third-party JWT library needed.
 */

const encoder = new TextEncoder();

export function base64UrlEncode(input: ArrayBuffer | Uint8Array | string): string {
  const bytes = typeof input === 'string' ? encoder.encode(input) : new Uint8Array(input);
  let binary = '';
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function base64UrlDecodeToString(input: string): string {
  const b64 = input.replace(/-/g, '+').replace(/_/g, '/');
  const padded = b64 + '='.repeat((4 - (b64.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

/** Opaque random token for anonymous installs (256 bits). */
export function randomToken(): string {
  return base64UrlEncode(crypto.getRandomValues(new Uint8Array(32)));
}

export async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', encoder.encode(value));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** Turns a PEM private key (PKCS#8, as Google and Apple ship them) into raw DER bytes. */
function pemToDer(pem: string): ArrayBuffer {
  const body = pem
    .replace(/\\n/g, '\n')
    .replace(/-----(BEGIN|END) PRIVATE KEY-----/g, '')
    .replace(/\s+/g, '');
  return Uint8Array.from(atob(body), (c) => c.charCodeAt(0)).buffer;
}

type JwtAlg = 'RS256' | 'ES256';

/**
 * Signs a JWT. RS256 is used for Google service accounts, ES256 for the App Store Server API.
 * Web Crypto's ECDSA output is already the raw r||s format JWS expects.
 */
export async function signJwt(
  alg: JwtAlg,
  privateKeyPem: string,
  payload: Record<string, unknown>,
  extraHeader: Record<string, unknown> = {},
): Promise<string> {
  const algorithm =
    alg === 'RS256'
      ? { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }
      : { name: 'ECDSA', namedCurve: 'P-256' };
  const key = await crypto.subtle.importKey('pkcs8', pemToDer(privateKeyPem), algorithm, false, [
    'sign',
  ]);
  const header = base64UrlEncode(JSON.stringify({ alg, typ: 'JWT', ...extraHeader }));
  const body = base64UrlEncode(JSON.stringify(payload));
  const signingInput = `${header}.${body}`;
  const signAlgorithm =
    alg === 'RS256' ? { name: 'RSASSA-PKCS1-v1_5' } : { name: 'ECDSA', hash: 'SHA-256' };
  const signature = await crypto.subtle.sign(signAlgorithm, key, encoder.encode(signingInput));
  return `${signingInput}.${base64UrlEncode(signature)}`;
}

/** Reads a JWS payload without verifying it. Only use on data received directly from Apple over TLS. */
export function decodeJwsPayload<T>(jws: string): T {
  const part = jws.split('.')[1];
  if (!part) throw new Error('Malformed JWS');
  return JSON.parse(base64UrlDecodeToString(part)) as T;
}
