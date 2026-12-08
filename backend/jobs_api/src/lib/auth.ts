import { createMiddleware } from 'hono/factory';
import type { AppEnv, Install } from '../env';
import { sha256Hex } from './crypto';

/**
 * Anonymous auth. Every install gets a random bearer token once (POST /v1/installs).
 * We only store its SHA-256 hash, so a database leak does not leak usable tokens.
 */
export const requireInstall = createMiddleware<AppEnv>(async (c, next) => {
  const header = c.req.header('authorization') ?? '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  if (!token) return c.json({ error: 'missing_token' }, 401);

  const install = await c.env.DB.prepare(
    'SELECT id, platform, fcm_token, skills, remote_only, notify, is_pro, last_notified_at FROM installs WHERE token_hash = ?',
  )
    .bind(await sha256Hex(token))
    .first<Install>();
  if (!install) return c.json({ error: 'invalid_token' }, 401);

  c.set('install', install);
  await next();
});

/** Pro-only routes. 402 Payment Required tells the app to show the Pro screen. */
export const requirePro = createMiddleware<AppEnv>(async (c, next) => {
  if (c.get('install').is_pro !== 1) return c.json({ error: 'pro_required' }, 402);
  await next();
});
