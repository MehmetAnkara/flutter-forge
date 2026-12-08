import { signJwt } from './crypto';

/**
 * OAuth 2.0 service-account flow ("two-legged OAuth"): we sign a JWT with the service
 * account's private key and exchange it for a short-lived access token.
 * Used for both FCM HTTP v1 and the Google Play Developer API.
 */

interface ServiceAccount {
  client_email: string;
  private_key: string;
}

// In-memory cache per isolate. Tokens live 1 hour; we refresh 5 minutes early.
const tokenCache = new Map<string, { token: string; expiresAt: number }>();

export async function getGoogleAccessToken(serviceAccountJson: string, scope: string): Promise<string> {
  const account = JSON.parse(serviceAccountJson) as ServiceAccount;
  const cacheKey = `${account.client_email}|${scope}`;
  const now = Math.floor(Date.now() / 1000);
  const cached = tokenCache.get(cacheKey);
  if (cached && cached.expiresAt - 300 > now) return cached.token;

  const assertion = await signJwt('RS256', account.private_key, {
    iss: account.client_email,
    scope,
    aud: 'https://oauth2.googleapis.com/token',
    iat: now,
    exp: now + 3600,
  });

  const response = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion,
    }),
  });
  if (!response.ok) throw new Error(`Google OAuth failed: ${response.status} ${await response.text()}`);

  const data = (await response.json()) as { access_token: string; expires_in: number };
  tokenCache.set(cacheKey, { token: data.access_token, expiresAt: now + data.expires_in });
  return data.access_token;
}
