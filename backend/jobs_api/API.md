# Remote Tech Jobs API — Contract v1

| | |
| --- | --- |
| Base URL | `https://jobs-api.naromex.dev` |
| Version | `v1` (path prefix `/v1`) |
| Format | JSON, UTF-8, `camelCase` keys |
| Dates | ISO 8601 strings in UTC, e.g. `2026-12-08T07:00:55.000Z` |
| Owner | Backend: `backend/jobs_api` · Consumer: `apps/remote_tech_jobs` |

This document is the **API contract** between the backend and the mobile app.
A breaking change (renamed or removed field, changed type) needs a new version (`/v2`).
Adding a new optional field is not breaking: clients must ignore unknown fields.

## Contents

1. [Release scope](#1-release-scope)
2. [Conventions](#2-conventions)
3. [Job feed (v1.0, public)](#3-job-feed-v10-public)
4. [Install identity (v1.1)](#4-install-identity-v11)
5. [Purchases (v1.1)](#5-purchases-v11)
6. [Pro features (v1.1)](#6-pro-features-v11)
7. [Push notifications](#7-push-notifications)
8. [Dart model mapping](#8-dart-model-mapping)
9. [Data freshness](#9-data-freshness)

## 1. Release scope

| Endpoint | Auth | Needed in |
| --- | --- | --- |
| `GET /v1/jobs` | none | **v1.0** (feed, search, filters, infinite scroll) |
| `GET /v1/jobs/{id}` | none | **v1.0** (detail screen) |
| `GET /health` | none | ops only |
| `POST /v1/installs` | none | v1.1 (Pro) |
| `GET /v1/me` | bearer | v1.1 |
| `PUT /v1/me/push-token` | bearer | v1.1 |
| `PUT /v1/me/preferences` | bearer | v1.1 |
| `DELETE /v1/me` | bearer | v1.1 ("Delete my data") |
| `POST /v1/purchases/verify` | bearer | v1.1 (buy + restore) |
| `POST /v1/cv` | bearer + Pro | v1.1 |
| `PUT /v1/skills` | bearer + Pro | v1.1 |
| `GET /v1/jobs/matches` | bearer + Pro | v1.1 |

v1.0 only needs the two public job endpoints. No token, no login.

## 2. Conventions

### Authentication

Protected endpoints use a bearer token from `POST /v1/installs`:

```
Authorization: Bearer <token>
```

Store the token in `flutter_secure_storage`. It is shown once and cannot be recovered;
a lost token means a new install (Pro comes back through "Restore purchases").

### Error format

Every error, on every endpoint, has the same shape:

```json
{ "error": { "code": "NOT_FOUND", "message": "Job not found" } }
```

- `code` is stable: switch on it in app logic.
- `message` is for logs and developers, not for end users (translate on the client).

| HTTP | `code` | When | Client action |
| --- | --- | --- | --- |
| 400 | `BAD_REQUEST` | Invalid query param or body | Bug: log it |
| 401 | `UNAUTHORIZED` | Missing or invalid bearer token | Re-register (`POST /v1/installs`) |
| 402 | `PRO_REQUIRED` | Pro-only endpoint without Pro | Show the Pro screen |
| 404 | `NOT_FOUND` | Unknown job id or route | Show "job no longer available" |
| 413 | `PAYLOAD_TOO_LARGE` | CV over 2 MB | Ask for a smaller file |
| 415 | `UNSUPPORTED_MEDIA_TYPE` | CV not PDF or text | Ask for a PDF |
| 422 | `UNREADABLE_PDF` | PDF has no readable text (scanned image) | Ask for a text PDF |
| 422 | `PURCHASE_INVALID` | Store rejected the receipt; `message` has the reason | Show purchase error |
| 429 | `RATE_LIMITED` | > 120 requests/minute from one IP | Wait `Retry-After` seconds, then retry |
| 500 | `INTERNAL` | Server bug | Retry once, then show error state |

### Pagination

`GET /v1/jobs` uses **cursor (keyset) pagination**:

1. First page: no `cursor`.
2. Next page: send the previous response's `nextCursor` as `cursor`.
3. `nextCursor: null` means the end of the list.

The cursor is opaque: never build or parse it on the client. Unlike page numbers, cursors do
not skip or repeat jobs when new jobs arrive between two requests.

### Caching

`GET /v1/jobs` sends `Cache-Control: public, max-age=60`, `GET /v1/jobs/{id}` sends `max-age=300`.

## 3. Job feed (v1.0, public)

### `GET /v1/jobs`

List jobs, newest first.

| Query param | Type | Default | Rules |
| --- | --- | --- | --- |
| `cursor` | string | — | From the previous `nextCursor` |
| `limit` | int | `20` | 1–50, else `400` |
| `q` | string | — | Search in title, company and tags (case-insensitive, max 60 chars) |
| `remote` | `true` \| `false` | — | Omit for both |
| `tag` | string | — | Exact tag, lowercase, e.g. `flutter` |
| `country` | string | — | ISO 3166-1 alpha-2, e.g. `DE`, `GB`, `US` |

Example: `GET /v1/jobs?limit=2&q=engineer`

```json
{
  "items": [
    {
      "id": "arb_cloud-operations-engineer-regensburg-114191",
      "source": "arbeitnow",
      "title": "Cloud Operations Engineer (m/w/d)",
      "company": { "name": "Hallo Welt! GmbH", "logoUrl": null },
      "location": "Regensburg",
      "country": "DE",
      "remote": false,
      "tags": ["system and network administration", "unbefristeter arbeitsvertrag", "berufserfahren"],
      "jobTypes": ["unbefristeter arbeitsvertrag", "berufserfahren"],
      "salary": null,
      "postedAt": "2026-12-08T07:00:55.000Z",
      "url": "https://www.arbeitnow.com/jobs/companies/hallo-welt-gmbh/cloud-operations-engineer-regensburg-114191"
    },
    {
      "id": "arb_curriculum-manager-software-engineering-489013",
      "source": "arbeitnow",
      "title": "Curriculum Manager - Software Engineering",
      "company": { "name": "Datacamp", "logoUrl": null },
      "location": null,
      "country": "GB",
      "remote": false,
      "tags": ["learner product"],
      "jobTypes": [],
      "salary": null,
      "postedAt": "2026-12-08T06:55:15.000Z",
      "url": "https://www.arbeitnow.co.uk/jobs/companies/datacamp/curriculum-manager-software-engineering-489013"
    }
  ],
  "nextCursor": "MTc5NjcxMjkxNXxhcmJlaXRub3c6Y3VycmljdWx1bS1tYW5hZ2VyLXNvZnR3YXJlLWVuZ2luZWVyaW5nLTQ4OTAxMw"
}
```

Empty result: `{ "items": [], "nextCursor": null }` → show the empty state.

#### Job object

| Field | Type | Null? | Notes |
| --- | --- | --- | --- |
| `id` | string | no | `arb_<slug>` or `rem_<number>`. Use it for `/v1/jobs/{id}` and deep links |
| `source` | `"arbeitnow"` \| `"remotive"` | no | Show a source badge |
| `title` | string | no | |
| `company.name` | string | no | |
| `company.logoUrl` | string | yes | Remotive only; show initials when null |
| `location` | string | yes | Free text: city, region or "Worldwide" |
| `country` | string | yes | ISO alpha-2, best effort; null for regions like "Europe" |
| `remote` | bool | no | |
| `tags` | string[] | no | Lowercase, may be empty |
| `jobTypes` | string[] | no | e.g. `["full time"]`, may be empty |
| `salary` | Salary | yes | Null when the source gives none or it cannot be parsed |
| `postedAt` | string | no | ISO 8601 UTC |
| `url` | string | no | Original posting: the "Apply" button opens this |

#### Salary object

| Field | Type | Null? | Notes |
| --- | --- | --- | --- |
| `min` | number | yes | |
| `max` | number | yes | Null for a single value |
| `currency` | string | yes | ISO 4217: `USD`, `EUR`, `GBP`, `CHF`, `CAD` |
| `period` | `"year"` \| `"month"` \| `"hour"` | yes | |

Example: `{ "min": 80000, "max": 100000, "currency": "USD", "period": "year" }`

### `GET /v1/jobs/{id}`

One job with its full description. Same fields as the Job object, plus:

| Field | Type | Notes |
| --- | --- | --- |
| `descriptionHtml` | string | HTML from the source. Render with an HTML widget; may be empty |
| `attribution.text` | string | e.g. `"Source: Arbeitnow"`. **Must** be shown on the detail screen |
| `attribution.url` | string | Link to the original posting |

Example: `GET /v1/jobs/arb_cloud-operations-engineer-regensburg-114191`

```json
{
  "id": "arb_cloud-operations-engineer-regensburg-114191",
  "source": "arbeitnow",
  "title": "Cloud Operations Engineer (m/w/d)",
  "company": { "name": "Hallo Welt! GmbH", "logoUrl": null },
  "location": "Regensburg",
  "country": "DE",
  "remote": false,
  "tags": ["system and network administration", "unbefristeter arbeitsvertrag", "berufserfahren"],
  "jobTypes": ["unbefristeter arbeitsvertrag", "berufserfahren"],
  "salary": null,
  "postedAt": "2026-12-08T07:00:55.000Z",
  "url": "https://www.arbeitnow.com/jobs/companies/hallo-welt-gmbh/cloud-operations-engineer-regensburg-114191",
  "descriptionHtml": "<p><strong>Sie haben den Kopf in den Wolken, aber die Füße fest auf dem Boden? …</strong></p>…",
  "attribution": {
    "text": "Source: Arbeitnow",
    "url": "https://www.arbeitnow.com/jobs/companies/hallo-welt-gmbh/cloud-operations-engineer-regensburg-114191"
  }
}
```

Errors: `404 NOT_FOUND` when the job expired (jobs are kept 45 days).

## 4. Install identity (v1.1)

### `POST /v1/installs`

Call once on first launch. No body fields except `platform`.

```json
// request
{ "platform": "android" }
// 201 response
{ "installId": "3fca18db-87da-4e51-b5e8-806a0bbcfd51", "token": "adX80CH6X3CZYlc7YSBCQc3cIiJlx5-sBjuBZ-4p8po" }
```

### `GET /v1/me`

```json
{
  "installId": "3fca18db-87da-4e51-b5e8-806a0bbcfd51",
  "isPro": false,
  "skills": [],
  "remoteOnly": false,
  "notify": false,
  "hasPushToken": false
}
```

### `PUT /v1/me/push-token`

Body `{ "fcmToken": "<FCM registration token>" }` → `204`. Call on every app start and in
`FirebaseMessaging.onTokenRefresh`.

### `PUT /v1/me/preferences`

Body: any of `{ "remoteOnly": true, "notify": true }` → `200 { "remoteOnly": true, "notify": true }`.

### `DELETE /v1/me`

Deletes the install, its skills and push token → `204`. Then delete the local token.

## 5. Purchases (v1.1)

### `POST /v1/purchases/verify`

Product id: `pro_lifetime` (non-consumable). Same call for a new purchase and for "Restore purchases".

```json
// Android
{ "productId": "pro_lifetime", "purchaseToken": "<PurchaseDetails.verificationData.serverVerificationData>" }
// iOS (StoreKit 2)
{ "productId": "pro_lifetime", "transactionId": "2000000812345678" }
// 200
{ "isPro": true }
```

- The backend acknowledges Android purchases itself; still call `completePurchase` in the app.
- One purchase = one active install. A restore on a new phone moves Pro to that phone.
- `422 PURCHASE_INVALID` messages: `unknown_purchase_token`, `not_purchased`, `unknown_transaction`,
  `wrong_bundle`, `wrong_product`, `refunded`.

## 6. Pro features (v1.1)

All return `402 PRO_REQUIRED` without Pro.

### `POST /v1/cv`

Raw body (not multipart). `Content-Type: application/pdf` or `text/plain`, max 2 MB.
The file is read in memory and never stored.

```json
// 200
{ "skills": ["flutter", "dart", "riverpod", "kotlin", "swift", "firebase", "docker", "mobile"] }
```

### `PUT /v1/skills`

The user edits the chips, the app sends the full list (max 30, lowercased by the server).

```json
// request
{ "skills": ["Flutter", "dart", "firebase"] }
// 200
{ "skills": ["flutter", "dart", "firebase"] }
```

### `GET /v1/jobs/matches`

Jobs from the last 30 days that match the user's skills (title + tags), best first, max 50.
Same Job object plus `score` (number of matching skills).

```json
{ "items": [ { "id": "rem_1987654", "title": "Senior Flutter Engineer", "…": "…", "score": 3 } ] }
```

## 7. Push notifications

The backend sends at most **one digest per user every 3 hours** (FCM HTTP v1):

```json
{
  "notification": { "title": "3 new jobs match your CV", "body": "Senior Flutter Engineer at Acme" },
  "data": { "type": "job_alert", "jobId": "rem_1987654", "count": "3" }
}
```

On tap: open `/jobs/matches` (or `/jobs/{id}` for a single match).

## 8. Dart model mapping

Suggested models for `apps/remote_tech_jobs/lib/features/jobs/data/dtos/` (json_serializable).
Keep DTOs identical to the JSON; map to domain entities in a mapper.

```dart
@JsonSerializable()
class JobsPageDto {
  JobsPageDto({required this.items, this.nextCursor});
  final List<JobDto> items;
  final String? nextCursor;           // null = last page
  factory JobsPageDto.fromJson(Map<String, dynamic> json) => _$JobsPageDtoFromJson(json);
}

@JsonSerializable()
class JobDto {
  JobDto({
    required this.id, required this.source, required this.title, required this.company,
    this.location, this.country, required this.remote, required this.tags,
    required this.jobTypes, this.salary, required this.postedAt, required this.url,
  });
  final String id;
  final String source;                // 'arbeitnow' | 'remotive'
  final String title;
  final CompanyDto company;
  final String? location;
  final String? country;              // 'DE', 'GB', …
  final bool remote;
  final List<String> tags;
  final List<String> jobTypes;
  final SalaryDto? salary;
  final DateTime postedAt;            // json_serializable parses ISO 8601
  final String url;
  factory JobDto.fromJson(Map<String, dynamic> json) => _$JobDtoFromJson(json);
}

@JsonSerializable()
class JobDetailDto extends JobDto { /* + descriptionHtml, attribution */ }

@JsonSerializable()
class CompanyDto { final String name; final String? logoUrl; /* … */ }

@JsonSerializable()
class SalaryDto { final num? min; final num? max; final String? currency; final String? period; /* … */ }

@JsonSerializable()
class ApiErrorDto { final String code; final String message; /* from json['error'] */ }
```

| JSON | Dart type | Note |
| --- | --- | --- |
| `string` | `String` | |
| `string` that may be `null` | `String?` | |
| `number` | `num` (salary) | |
| `bool` | `bool` | |
| `string[]` | `List<String>` | never null, may be empty |
| ISO date string | `DateTime` | always UTC; convert with `.toLocal()` for display |
| `source`, `period` | `String` → Dart `enum` in the mapper | unknown values → fallback, never crash |

## 9. Data freshness

| Source | Synced | Notes |
| --- | --- | --- |
| Arbeitnow | every 15 minutes | European jobs, mostly Germany |
| Remotive | every 6 hours | Remote jobs, published by Remotive with a 24 h delay |

Jobs older than 45 days are removed. Pull-to-refresh can be offered freely: responses are cached
for 60 seconds at the edge.
