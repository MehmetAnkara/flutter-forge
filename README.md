<div align="center">

# flutter-forge

**8 weeks · 8 Flutter apps · one monorepo**

Each week proves one senior skill set (Riverpod 3, BLoC, Clean Architecture, offline-first,
security, native, testing, CI/CD) in a real, published app.

</div>

<p align="center">
  <img src="docs/showcase/remote-tech-jobs/00-hero.webp" alt="Remote Tech Jobs: job list, job detail and Pro paywall on three iPhones" width="100%">
</p>

## Week 1 · Remote Tech Jobs

Remote and European tech jobs from trusted public job boards (Arbeitnow and Remotive) in one calm feed.
Free with ads, plus a one-time lifetime **Pro** unlock. No subscription, no mandatory login.

| Layer | Stack |
| --- | --- |
| App | Flutter, Riverpod 3 (codegen), Dio, go_router, AdMob |
| Architecture | Feature-first Clean Architecture, `Result<T, Failure>`, sealed failures, exhaustive `switch` |
| Backend | Cloudflare Workers + D1 + Cron Trigger, FCM HTTP v1, server-side receipt validation ([API contract](backend/jobs_api/API.md)) |
| Design | One token set for dark and light, iOS liquid-glass surfaces, phone + tablet, up to 200% text size |

> The screens below are the approved design for v1.0. The Flutter app is being built against them, week by week.

### 01 · Onboarding

<img src="docs/showcase/remote-tech-jobs/01-onboarding.webp" alt="Three onboarding pages with animated illustrations" width="100%">

### 02 · Job list

<img src="docs/showcase/remote-tech-jobs/02-job-list.webp" alt="Job list in dark and light themes on iPhone 15 and iPhone SE" width="100%">

### 03 · Every state, designed

<img src="docs/showcase/remote-tech-jobs/03-list-states.webp" alt="Loading skeleton, empty, error and offline states of the job list" width="100%">

### 04 · Filter sheet

<img src="docs/showcase/remote-tech-jobs/04-filter-sheet.webp" alt="Glass filter sheet with stack, country and work-type chips" width="100%">

### 05 · Job detail

<img src="docs/showcase/remote-tech-jobs/05-job-detail.webp" alt="Job card expanding into a detail popup over the dimmed list" width="100%">

### 06 · Pro paywall

<img src="docs/showcase/remote-tech-jobs/06-pro.webp" alt="Pro paywall with price, pending, success and error states" width="100%">

### 07 · Settings

<img src="docs/showcase/remote-tech-jobs/07-settings.webp" alt="Settings for Free and Pro users, with delete-my-data confirmation" width="100%">

### 08 · My skills (Pro v1.1)

<img src="docs/showcase/remote-tech-jobs/08-my-skills.webp" alt="My skills sheet with CV skill extraction" width="100%">

### 09 · Adaptive and accessible

<img src="docs/showcase/remote-tech-jobs/09-adaptive.webp" alt="iPad portrait layout and iPhone at 200% text size" width="100%">

### 10 · Design system

<img src="docs/showcase/remote-tech-jobs/10-design-system.webp" alt="Design tokens: colors, typography, spacing, radius, motion and app icon" width="100%">

## Repository layout

```
flutter-forge/
├─ apps/        # one app per week (Flutter, pub workspaces + Melos)
├─ packages/    # shared core packages (framework-agnostic)
├─ backend/     # minimal serverless backends, only when an app needs one
└─ docs/        # showcase images and design notes
```

| Week | App | Stack highlights |
| --- | --- | --- |
| 1 | Remote Tech Jobs | Riverpod 3, Dio, go_router, AdMob · backend: Cloudflare Workers + D1, server-side IAP validation |

## Credits

- Job data: [Arbeitnow](https://www.arbeitnow.com) and [Remotive](https://remotive.com).
- Illustrations: [Open Doodles](https://www.opendoodles.com) by Pablo Stanley (free for commercial use).
- Fonts: Instrument Serif, Instrument Sans and IBM Plex Mono (SIL Open Font License).

## License

MIT
