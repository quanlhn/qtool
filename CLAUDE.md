# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

AGENTS.md (imported above) holds the mandatory project rules: required reading, FR traceability, sidebar rules, local-data policy, and the Spec Kit workflow. Project docs, UI text and specs are in Vietnamese; keep new UI strings and SRS/spec edits in Vietnamese.

## Commands

Frontend (run from `frontend/`; Node 22.12+ / npm 10):

```powershell
npm ci
npm start                      # ng serve on :4200, proxies /api -> :8080 (proxy.conf.json, dev only)
npm run build                  # production build; budgets 1.1MB warn / 1.5MB error
npm test -- --watch=false      # Vitest via @angular/build:unit-test (jsdom, fake-indexeddb)
npm test -- --watch=false --include src/app/core/catalog/catalog-search.spec.ts   # single spec file
```

Browser suites drive the locally installed Chrome (no browser download); set `CHROME_PATH` / `APP_URL` if needed. Output goes to `.cache/` at the repo root.

- `npm run test:browser`: smoke test against a running `npm start`.
- `npm run serve:dist`: static server for a build (default `dist/.../browser` on port 14200; override with `DIST_DIR`, `PORT`). It falls back to index.html for deep links.
- `browser-test` build (`ng build --configuration=browser-test`, entry `src/testing/main.browser-test.ts`) injects a storage fault bridge. Use it only for tests, served with `DIST_DIR=browser-test/browser PORT=14201`.
- `npm run test:svg:browser` (default APP_URL :14201, run `npm run fixtures:svg` first), `npm run test:tools:browser` (default :14200; use :14201 for the extra fault cases), `npm run measure:svg` (against the production build on :14200).
- These automated suites do not replace the manual acceptance gates recorded in `specs/*/validation.md`.

Backend (run from `backend/`; JDK 17+, Spring Boot 3.5, Maven wrapper):

```powershell
./mvnw.cmd verify                               # build + tests (Linux/macOS: sh ./mvnw)
./mvnw.cmd test '-Dtest=ToolboxApplicationTests' # single test class
./mvnw.cmd spring-boot:test-run                 # :8080 (PORT env) with embedded PostgreSQL, data lost on stop
./mvnw.cmd spring-boot:run '-Dspring-boot.run.profiles=postgres'   # needs DB_URL, DB_USERNAME, DB_PASSWORD
```

The default profile excludes datasource/JPA/Flyway. The `postgres` profile enables them with Hibernate `validate` only. Migrations go in `src/main/resources/db/migration/V<n>__*.sql`; never edit an applied migration or use `ddl-auto=update`.

## Architecture

Current state (feature 006): username/password accounts, notes, reminders with in-web notifications and SVG collection sync run against the Spring Boot API (`docs/openapi.yaml`). Feature 006 adds Telegram and Firebase web push as optional extra channels (`/settings/notifications`; reminders can go to push, Telegram or both) and the scheduled daily digest `/tools/daily-info` (FR-17). Channel setup: `docs/NOTIFICATION-CHANNELS-SETUP.md`; a missing env var only disables that channel. Local tools stay browser-only. The backend needs PostgreSQL (postgres profile or `spring-boot:test-run`); tests use zonky embedded PostgreSQL, no Docker.

### Frontend (`frontend/src/app`)

- **Tool catalog is the single source of truth.** `core/catalog/tool-catalog.ts` defines all 31 tools in 5 groups (FR code, group, order, keywords, access, availability). A tool is `Ready` only when it has a `route`. Home, the header search (`layout/header-tool-search.component.ts`) and the sidebar all read this catalog. `catalog-search.ts` does accent-insensitive Vietnamese matching.
- **Adding a tool page touches several files together:** a lazy `loadComponent` route in `app.routes.ts` (URL `/tools/<id>`, Vietnamese `title`), the `route` on the catalog entry, and the sidebar in `layout/app-layout.component.html`. In the sidebar, ready tools are links; unavailable tools are buttons that open a "not developed" popup without navigating.
- **Page shell:** every page renders inside `shared/tool-page.component.ts` (`app-tool-page`, which owns the h1, `pageActions` slot and spacing). Errors go through `shared/error-message.component.ts`. Shared theme, spacing, focus and breakpoints live in `src/styles.scss`.
- **Feature folders** (`features/<tool>/`) follow a component → `*.management.ts` (signals-based state/orchestration, unit-tested without DOM) → services/storage pattern. Storage is accessed through injection tokens (e.g. `svg-library/storage/svg-storage.tokens.ts`), which lets `src/testing/` swap in fault-injecting providers.
- **SVG library** stores data in IndexedDB, which is scoped per origin and browser profile, so keep the same host/port when testing persistence. Original bytes and PNG thumbnails are kept in separate stores. The SVG editor opens items via `?item=<local id>` through `SVG_EDITOR_SOURCE_READER` and saves edits as a new item.
- **Regex tester** runs patterns in a cancellable Web Worker (`regex-tester/workers/`) and never falls back to the main thread. `regex-shared/` holds the draft store and data shared with the regex library.
- No SVG or regex content in URLs, API calls or telemetry.

Pinned dependencies: `@angular/cdk` stays at 21.0.0 because Nebular 17 relies on an internal CDK export that was removed in 21.2. Don't bump it, or add packages with `--force` / `--legacy-peer-deps`, without building and running the smoke tests.

### Backend (`backend/`)

Package-per-feature under `com.personaltoolbox`, with controller (DTOs) → service → repository. Every endpoint change updates `docs/openapi.yaml` in the same change. Auth is an HS256 JWT in the HttpOnly cookie `PT_SESSION` (`JWT_SECRET`, `COOKIE_SECURE`) plus CSRF cookie `XSRF-TOKEN`/header `X-XSRF-TOKEN`; controllers take identity only from `@AuthenticationPrincipal Jwt` and every query filters by owner (other owners' data is 404). Integration tests extend `support/ApiTestSupport`. Frontend calls go through `core/api/api-client.service.ts`; session state is `core/auth/auth.management.ts`, private routes use `authGuard`. Decided: username (not email); in-web notifications are always on, push/Telegram are added on top.

`channel/` holds channel settings, Telegram (`getUpdates` polling, one-time `/start <code>` links, single backend instance) and FCM HTTP v1 (`FIREBASE_CREDENTIALS` is a file path). `daily/` holds the digest (lunar calendar, Open-Meteo, RSS) and its scheduler. Reminder delivery is at most once: the scheduler commits the in-web notification with `delivery_pending`, then `ReminderDelivery` claims and sends. Tests replace all outside services with `support/FakeChannels.java`; never log bot/FCM tokens, link codes or message text. The frontend loads `firebase` only on the settings page; `public/push-sw.js` is the push service worker and logout unregisters this browser (`pt-push-token`).

### Specs

`specs/NNN-<feature>/` holds the spec, plan, tasks, quickstart and validation (real test results) for each Spec Kit iteration. Speckit skills live in `.agents/skills/`.
