/** Bindings the Worker receives at runtime: D1 database, vars (wrangler.jsonc) and secrets. */
export interface Env {
  DB: D1Database;
  RATE_LIMITER?: RateLimit; // optional so unit tests and older configs still work

  // vars: public configuration
  ANDROID_PACKAGE_NAME: string;
  IOS_BUNDLE_ID: string;
  PRO_PRODUCT_ID: string;
  FIREBASE_PROJECT_ID: string;

  // secrets: set with `wrangler secret put <NAME>`
  FIREBASE_SERVICE_ACCOUNT: string; // JSON key, role: Firebase Cloud Messaging API Admin
  PLAY_SERVICE_ACCOUNT: string; // JSON key, invited in Play Console with "View financial data"
  APPLE_ISSUER_ID: string;
  APPLE_KEY_ID: string;
  APPLE_PRIVATE_KEY: string; // contents of the .p8 file
}

/** The install that sent the request, set by the auth middleware. */
export interface Install {
  id: string;
  platform: 'android' | 'ios';
  fcm_token: string | null;
  skills: string;
  remote_only: number;
  notify: number;
  is_pro: number;
  last_notified_at: number;
}

export type AppEnv = { Bindings: Env; Variables: { install: Install } };

export const nowSeconds = (): number => Math.floor(Date.now() / 1000);
