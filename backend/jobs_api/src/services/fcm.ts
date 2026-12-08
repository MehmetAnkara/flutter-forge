import type { Env } from '../env';
import { getGoogleAccessToken } from '../lib/google_auth';

/** Firebase Cloud Messaging HTTP v1 API (the legacy server-key API is shut down). */

export interface PushMessage {
  token: string;
  title: string;
  body: string;
  data?: Record<string, string>;
}

/** Other failures (auth, quota, API disabled) throw, so the caller logs the reason. */
export type PushResult = 'sent' | 'invalid_token';

export async function sendPush(env: Env, message: PushMessage): Promise<PushResult> {
  const accessToken = await getGoogleAccessToken(
    env.FIREBASE_SERVICE_ACCOUNT,
    'https://www.googleapis.com/auth/firebase.messaging',
  );
  const res = await fetch(
    `https://fcm.googleapis.com/v1/projects/${env.FIREBASE_PROJECT_ID}/messages:send`,
    {
      method: 'POST',
      headers: { authorization: `Bearer ${accessToken}`, 'content-type': 'application/json' },
      body: JSON.stringify({
        message: {
          token: message.token,
          notification: { title: message.title, body: message.body },
          data: message.data ?? {},
        },
      }),
    },
  );
  if (res.ok) return 'sent';
  // 404 UNREGISTERED / 400 INVALID_ARGUMENT: the app was uninstalled or the token rotated.
  if (res.status === 404 || res.status === 400) return 'invalid_token';
  throw new Error(`FCM ${res.status}: ${(await res.text()).replace(/\s+/g, ' ').slice(0, 250)}`);
}
