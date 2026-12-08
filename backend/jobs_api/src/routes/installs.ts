import { Hono } from 'hono';
import { type AppEnv, nowSeconds } from '../env';
import { requireInstall } from '../lib/auth';
import { apiError } from '../lib/errors';
import { randomToken, sha256Hex } from '../lib/crypto';

/** Anonymous identity: register an install, read/update its settings, delete its data. */
export const installRoutes = new Hono<AppEnv>();

// Register. Called once on first launch; the app keeps the token in secure storage.
installRoutes.post('/installs', async (c) => {
  const body = await c.req.json<{ platform?: string }>().catch(() => ({ platform: undefined }));
  if (body.platform !== 'android' && body.platform !== 'ios') {
    return apiError(c, 400, 'BAD_REQUEST', 'platform must be "android" or "ios"');
  }
  const id = crypto.randomUUID();
  const token = randomToken();
  const now = nowSeconds();
  await c.env.DB.prepare(
    'INSERT INTO installs (id, token_hash, platform, created_at, updated_at) VALUES (?, ?, ?, ?, ?)',
  )
    .bind(id, await sha256Hex(token), body.platform, now, now)
    .run();
  // The raw token is returned exactly once and never stored.
  return c.json({ installId: id, token }, 201);
});

installRoutes.use('/me', requireInstall);
installRoutes.use('/me/*', requireInstall);

installRoutes.get('/me', (c) => {
  const install = c.get('install');
  return c.json({
    installId: install.id,
    isPro: install.is_pro === 1,
    skills: JSON.parse(install.skills) as string[],
    remoteOnly: install.remote_only === 1,
    notify: install.notify === 1,
    hasPushToken: install.fcm_token !== null,
  });
});

installRoutes.put('/me/push-token', async (c) => {
  const { fcmToken } = await c.req.json<{ fcmToken?: unknown }>();
  if (typeof fcmToken !== 'string' || fcmToken.length < 10 || fcmToken.length > 4096) {
    return apiError(c, 400, 'BAD_REQUEST', 'fcmToken is missing or invalid');
  }
  await c.env.DB.prepare('UPDATE installs SET fcm_token = ?, updated_at = ? WHERE id = ?')
    .bind(fcmToken, nowSeconds(), c.get('install').id)
    .run();
  return c.body(null, 204);
});

installRoutes.put('/me/preferences', async (c) => {
  const body = await c.req.json<{ remoteOnly?: unknown; notify?: unknown }>();
  const install = c.get('install');
  const remoteOnly = typeof body.remoteOnly === 'boolean' ? body.remoteOnly : install.remote_only === 1;
  const notify = typeof body.notify === 'boolean' ? body.notify : install.notify === 1;
  await c.env.DB.prepare('UPDATE installs SET remote_only = ?, notify = ?, updated_at = ? WHERE id = ?')
    .bind(remoteOnly ? 1 : 0, notify ? 1 : 0, nowSeconds(), install.id)
    .run();
  return c.json({ remoteOnly, notify });
});

// "Delete my data" (GDPR right to erasure). A later restore can re-link the purchase.
installRoutes.delete('/me', async (c) => {
  const id = c.get('install').id;
  await c.env.DB.batch([
    c.env.DB.prepare('DELETE FROM purchases WHERE install_id = ?').bind(id),
    c.env.DB.prepare('DELETE FROM installs WHERE id = ?').bind(id),
  ]);
  return c.body(null, 204);
});
