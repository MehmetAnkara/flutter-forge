import { createMiddleware } from 'hono/factory';
import type { AppEnv, Install } from '../env';
import { sha256Hex } from './crypto';
import { apiError } from './errors';

/**
 * Anonymous auth. Every install gets a random bearer token once (POST /v1/installs).
 * We only store its SHA-256 hash, so a database leak does not leak usable tokens.
 */
export const requireInstall = createMiddleware<AppEnv>(async (c, next) => {
  const header = c.req.header('authorization') ?? '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  if (!token) return apiError(c, 401, 'UNAUTHORIZED', 'Missing bearer token');

  const install = await c.env.DB.prepare(
    'SELECT id, platform, fcm_token, skills, remote_only, notify, is_pro, last_notified_at FROM installs WHERE token_hash = ?',
  )
    .bind(await sha256Hex(token))
    .first<Install>();
  if (!install) return apiError(c, 401, 'UNAUTHORIZED', 'Invalid bearer token');

  c.set('install', install);
  await next();
});

/** Pro-only routes. 402 Payment Required tells the app to show the Pro screen. */
export const requirePro = createMiddleware<AppEnv>(async (c, next) => {
  if (c.get('install').is_pro !== 1) return apiError(c, 402, 'PRO_REQUIRED', 'This feature needs Pro');
  await next();
});
