import type { Env } from '../env';
import { getGoogleAccessToken } from '../lib/google_auth';

/**
 * Google Play server-side purchase verification (Play Developer API, purchases.products).
 * The app sends the `purchaseToken` it got from Play Billing; we ask Google if it is real.
 */

const API = 'https://androidpublisher.googleapis.com/androidpublisher/v3/applications';
const SCOPE = 'https://www.googleapis.com/auth/androidpublisher';

interface ProductPurchase {
  purchaseState: number; // 0 purchased, 1 canceled, 2 pending
  acknowledgementState: number; // 0 not yet, 1 acknowledged
  orderId?: string;
}

export type VerifiedPurchase = { ok: true; transactionId: string } | { ok: false; reason: string };

export async function verifyPlayPurchase(
  env: Env,
  productId: string,
  purchaseToken: string,
): Promise<VerifiedPurchase> {
  const accessToken = await getGoogleAccessToken(env.PLAY_SERVICE_ACCOUNT, SCOPE);
  const url = `${API}/${env.ANDROID_PACKAGE_NAME}/purchases/products/${encodeURIComponent(productId)}/tokens/${encodeURIComponent(purchaseToken)}`;
  const headers = { authorization: `Bearer ${accessToken}` };

  const res = await fetch(url, { headers });
  if (res.status === 400 || res.status === 404 || res.status === 410) {
    return { ok: false, reason: 'unknown_purchase_token' };
  }
  if (!res.ok) throw new Error(`Play API ${res.status}: ${await res.text()}`);

  const purchase = (await res.json()) as ProductPurchase;
  if (purchase.purchaseState !== 0) return { ok: false, reason: 'not_purchased' };

  // Play refunds purchases that are not acknowledged within 3 days. We acknowledge
  // server-side so the app cannot forget it.
  if (purchase.acknowledgementState === 0) {
    const ack = await fetch(`${url}:acknowledge`, {
      method: 'POST',
      headers: { ...headers, 'content-type': 'application/json' },
      body: '{}',
    });
    if (!ack.ok) throw new Error(`Play acknowledge ${ack.status}: ${await ack.text()}`);
  }

  // orderId is missing for some test purchases; the token itself is unique too.
  return { ok: true, transactionId: `play:${purchase.orderId ?? purchaseToken}` };
}
