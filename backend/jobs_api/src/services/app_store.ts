import type { Env } from '../env';
import { decodeJwsPayload, signJwt } from '../lib/crypto';
import type { VerifiedPurchase } from './play_billing';

/**
 * Apple server-side purchase verification (App Store Server API, Get Transaction Info).
 * The app sends the StoreKit 2 `transactionId`; we ask Apple for the transaction.
 * The response JWS comes straight from Apple over TLS, so we read its payload directly.
 */

const PRODUCTION = 'https://api.storekit.itunes.apple.com';
const SANDBOX = 'https://api.storekit-sandbox.itunes.apple.com';

interface TransactionPayload {
  transactionId: string;
  originalTransactionId: string;
  bundleId: string;
  productId: string;
  revocationDate?: number;
}

async function appStoreToken(env: Env): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  return signJwt(
    'ES256',
    env.APPLE_PRIVATE_KEY,
    { iss: env.APPLE_ISSUER_ID, iat: now, exp: now + 15 * 60, aud: 'appstoreconnect-v1', bid: env.IOS_BUNDLE_ID },
    { kid: env.APPLE_KEY_ID },
  );
}

export async function verifyAppStorePurchase(
  env: Env,
  productId: string,
  transactionId: string,
): Promise<VerifiedPurchase> {
  if (!/^\d{1,32}$/.test(transactionId)) return { ok: false, reason: 'invalid_transaction_id' };
  const headers = { authorization: `Bearer ${await appStoreToken(env)}` };
  const path = `/inApps/v1/transactions/${transactionId}`;

  // Production first; TestFlight and Xcode purchases live in the sandbox environment.
  let res = await fetch(PRODUCTION + path, { headers });
  if (res.status === 404) res = await fetch(SANDBOX + path, { headers });
  if (res.status === 404 || res.status === 400) return { ok: false, reason: 'unknown_transaction' };
  if (!res.ok) throw new Error(`App Store API ${res.status}: ${await res.text()}`);

  const { signedTransactionInfo } = (await res.json()) as { signedTransactionInfo: string };
  const tx = decodeJwsPayload<TransactionPayload>(signedTransactionInfo);

  if (tx.bundleId !== env.IOS_BUNDLE_ID) return { ok: false, reason: 'wrong_bundle' };
  if (tx.productId !== productId) return { ok: false, reason: 'wrong_product' };
  if (tx.revocationDate) return { ok: false, reason: 'refunded' };

  // originalTransactionId stays the same across restores, so it is our stable key.
  return { ok: true, transactionId: `apple:${tx.originalTransactionId}` };
}
