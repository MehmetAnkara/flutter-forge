import { Hono } from 'hono';
import { type AppEnv, nowSeconds } from '../env';
import { requireInstall } from '../lib/auth';
import { apiError } from '../lib/errors';
import { verifyAppStorePurchase } from '../services/app_store';
import { type VerifiedPurchase, verifyPlayPurchase } from '../services/play_billing';

/**
 * Server-side receipt validation. The client never sets `is_pro` itself:
 * only a purchase confirmed by Apple or Google does.
 * Same endpoint for a new purchase and for "Restore purchases".
 */
export const purchaseRoutes = new Hono<AppEnv>();

interface VerifyBody {
  productId?: unknown;
  purchaseToken?: unknown; // Android: from Play Billing
  transactionId?: unknown; // iOS: StoreKit 2 transaction id
}

purchaseRoutes.post('/purchases/verify', requireInstall, async (c) => {
  const body = await c.req.json<VerifyBody>();
  const install = c.get('install');
  if (body.productId !== c.env.PRO_PRODUCT_ID) return apiError(c, 400, 'BAD_REQUEST', 'Unknown productId');

  let result: VerifiedPurchase;
  if (install.platform === 'android' && typeof body.purchaseToken === 'string') {
    result = await verifyPlayPurchase(c.env, c.env.PRO_PRODUCT_ID, body.purchaseToken);
  } else if (install.platform === 'ios' && typeof body.transactionId === 'string') {
    result = await verifyAppStorePurchase(c.env, c.env.PRO_PRODUCT_ID, body.transactionId);
  } else {
    return apiError(c, 400, 'BAD_REQUEST', 'purchaseToken (Android) or transactionId (iOS) is required');
  }
  if (!result.ok) return apiError(c, 422, 'PURCHASE_INVALID', result.reason);

  // One purchase = one active install. A restore moves Pro to the new install,
  // so a single purchase cannot be shared across many devices.
  const previous = await c.env.DB.prepare('SELECT install_id FROM purchases WHERE transaction_id = ?')
    .bind(result.transactionId)
    .first<{ install_id: string }>();
  const now = nowSeconds();
  const statements = [
    c.env.DB.prepare(
      `INSERT INTO purchases (transaction_id, install_id, platform, product_id, created_at)
       VALUES (?, ?, ?, ?, ?)
       ON CONFLICT (transaction_id) DO UPDATE SET install_id = excluded.install_id`,
    ).bind(result.transactionId, install.id, install.platform, c.env.PRO_PRODUCT_ID, now),
    c.env.DB.prepare('UPDATE installs SET is_pro = 1, updated_at = ? WHERE id = ?').bind(now, install.id),
  ];
  if (previous && previous.install_id !== install.id) {
    statements.push(
      c.env.DB.prepare('UPDATE installs SET is_pro = 0, notify = 0, updated_at = ? WHERE id = ?').bind(
        now,
        previous.install_id,
      ),
    );
  }
  await c.env.DB.batch(statements);
  return c.json({ isPro: true });
});
