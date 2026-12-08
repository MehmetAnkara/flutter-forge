# jobs_api — Remote Tech Jobs backend

Live at **https://jobs-api.naromex.dev**. A deliberately tiny serverless backend for the **Remote Tech Jobs** Flutter app.
It powers the one-time **Pro** unlock: CV-based job filter and push alerts for new matching jobs.
The free job feed does not need it: the app calls the public APIs directly.

| Piece | Choice | Why |
| --- | --- | --- |
| Runtime | Cloudflare Workers + [Hono](https://hono.dev) | No server to manage, free tier is enough |
| Database | Cloudflare D1 (SQLite) | 3 tables, SQL migrations |
| Scheduler | Cron Triggers: every 15 min (Arbeitnow) + every 6 h (full, incl. Remotive) | One fetch for all users; Remotive's ~4 calls/day limit respected |
| Push | FCM HTTP v1 | Free, one API for Android and iOS (APNs via Firebase) |
| Payments | Play Developer API + App Store Server API | Server-side receipt validation, no middleman (no RevenueCat) |
| Identity | Anonymous install + bearer token | No login, no email; restore comes from the store |

## Architecture

```mermaid
flowchart LR
  App[Flutter app] -- "POST /v1/installs" --> W[Worker]
  App -- "POST /v1/purchases/verify" --> W
  W -- verify --> Play[Google Play API]
  W -- verify --> Apple[App Store Server API]
  App -- "POST /v1/cv · PUT /v1/skills" --> W
  W <--> D1[(D1: installs, jobs, purchases)]
  Cron[Cron 15 min / 6 h] --> W
  W -- fetch --> Arbeitnow & Remotive
  W -- "1 summary push per user" --> FCM --> App
```

```
src/
├─ index.ts              # composition root: routes + scheduled handler
├─ env.ts                # bindings, vars, secrets types
├─ lib/
│  ├─ auth.ts            # requireInstall (bearer token), requirePro (402)
│  ├─ crypto.ts          # Web Crypto: tokens, SHA-256, RS256/ES256 JWT signing
│  └─ google_auth.ts     # service account → OAuth access token (cached)
├─ routes/
│  ├─ installs.ts        # register, me, push token, preferences, delete my data
│  ├─ purchases.ts       # verify + restore (same endpoint)
│  └─ pro.ts             # CV upload, skills, matches (Pro only)
└─ services/
   ├─ job_sources.ts     # Arbeitnow + Remotive adapters → one Job model
   ├─ matcher.ts         # keyword normalisation + scoring (pure, unit tested)
   ├─ skills.ts          # CV text/PDF → skills via fixed dictionary (no AI)
   ├─ play_billing.ts    # Google verification + acknowledge
   ├─ app_store.ts       # Apple verification
   ├─ fcm.ts             # push send
   └─ cron.ts            # sync jobs → send alerts → prune
```

## API

All `/v1/me*`, `/v1/purchases/*` and Pro routes need `Authorization: Bearer <token>`.

| Method | Path | Who | Body → Response |
| --- | --- | --- | --- |
| GET | `/health` | anyone | `{status:"ok"}` |
| POST | `/v1/installs` | anyone | `{platform:"android"\|"ios"}` → `201 {installId, token}` (token shown once) |
| GET | `/v1/me` | install | → `{installId, isPro, skills, remoteOnly, notify, hasPushToken}` |
| PUT | `/v1/me/push-token` | install | `{fcmToken}` → `204` |
| PUT | `/v1/me/preferences` | install | `{remoteOnly?, notify?}` → `{remoteOnly, notify}` |
| DELETE | `/v1/me` | install | → `204` (deletes all data of this install) |
| POST | `/v1/purchases/verify` | install | Android `{productId, purchaseToken}` / iOS `{productId, transactionId}` → `{isPro:true}` |
| POST | `/v1/cv` | Pro | raw body, `Content-Type: application/pdf` or `text/plain`, ≤ 2 MB → `{skills}` |
| PUT | `/v1/skills` | Pro | `{skills: string[]}` → `{skills}` |
| GET | `/v1/jobs/matches` | Pro | → `{jobs: [...with score]}` (last 30 days, top 50) |

Errors are JSON `{error: "<code>"}`. `402 pro_required` means "show the Pro screen".

### App flow (mobile side)

1. First launch: `POST /v1/installs`, save `token` in `flutter_secure_storage`.
2. Buy `pro_lifetime` with `in_app_purchase`, then send the receipt to `/v1/purchases/verify`.
   Android sends `purchaseToken`; iOS sends the StoreKit 2 `transactionId`.
   The backend acknowledges Play purchases itself.
3. "Restore purchases" → same verify call; Pro moves to the current install.
4. Upload the CV (`/v1/cv`), let the user edit chips (`/v1/skills`), turn on alerts
   (`/v1/me/preferences {notify:true}`) and send the FCM token.

## Local development

```bash
npm install
npm run db:migrate:local
cp .dev.vars.example .dev.vars   # fill only what you test
npm run dev                      # http://localhost:8787
curl "http://localhost:8787/__scheduled?cron=0+*/6+*+*+*"   # run the cron once
npm test && npm run typecheck
```

## Deploy (one time)

```bash
# Already done: D1 `remote-tech-jobs-db` created and migrated (id in wrangler.jsonc).
# Deploys run from GitHub Actions on every push to main that touches backend/jobs_api
# (.github/workflows/backend-deploy.yaml). Manual deploy, if ever needed:
npx wrangler login
npm run db:migrate:remote
npx wrangler secret put FIREBASE_SERVICE_ACCOUNT   # JSON key, one line
npx wrangler secret put PLAY_SERVICE_ACCOUNT
npx wrangler secret put APPLE_ISSUER_ID
npx wrangler secret put APPLE_KEY_ID
npx wrangler secret put APPLE_PRIVATE_KEY          # .p8 content
npm run deploy
```

Where the keys come from:
- **Firebase:** Project settings → Service accounts → Generate new private key. Upload the APNs key in Cloud Messaging for iOS.
- **Play:** Google Cloud service account → invite its email in Play Console → Users and permissions, with "View financial data" and "Manage orders".
- **Apple:** App Store Connect → Users and Access → Integrations → In-App Purchase → generate key (.p8, Key ID, Issuer ID).

## Limits and trade-offs

- Push digests: at most one per user every 3 hours, even though jobs sync every 15 minutes.
- Workers Free plan: 50 outbound requests per cron run, so at most 40 pushes per run.
  Users are served oldest-notified first; the paid plan removes this limit.
- Matching is keyword based (title + tags). Simple, explainable, no AI cost.
- Apple's signed transaction is read without signature verification because it comes
  straight from Apple's API over TLS. App Store Server Notifications (refunds) can be added later.

## Glossary

| Term | Türkçe | Meaning |
| --- | --- | --- |
| Receipt validation | makbuz doğrulama | Ask the store, from the server, whether a purchase is real |
| Entitlement | hak | What a user may access (`is_pro`); the backend is the source of truth |
| Non-consumable | tüketilmeyen ürün | Bought once, kept forever, restorable |
| Bearer token | taşıyıcı jeton | Whoever holds it is authenticated; we store only its hash |
| Cron trigger | zamanlanmış tetikleyici | Code that runs on a schedule, not on a request |
| Data minimization | veri minimizasyonu | Keep only what you need: skills, never the CV file |
| Adapter | adaptör | Maps one external API to our own model |
| Composition root | birleştirme noktası | The one place where all parts are wired together |
