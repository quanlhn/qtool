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
./mvnw.cmd spring-boot:run                      # :8080 (PORT env); no business endpoints yet
./mvnw.cmd spring-boot:run '-Dspring-boot.run.profiles=postgres'   # needs DB_URL, DB_USERNAME, DB_PASSWORD
```

The default profile excludes datasource/JPA/Flyway. The `postgres` profile enables them with Hibernate `validate` only. Migrations go in `src/main/resources/db/migration/V<n>__*.sql`; never edit an applied migration or use `ddl-auto=update`.

## Architecture

Current state: the frontend is a browser-only app. Accounts, sync, push and backend endpoints are not implemented yet; the backend is a bare Spring Boot skeleton, and `docs/openapi.yaml` has no business operations.

### Frontend (`frontend/src/app`)

- **Tool catalog is the single source of truth.** `core/catalog/tool-catalog.ts` defines all 17 tools (FR code, group, order, keywords, access, availability). A tool is `Ready` only when it has a `route`. Home, the header search (`layout/header-tool-search.component.ts`) and the sidebar all read this catalog. `catalog-search.ts` does accent-insensitive Vietnamese matching.
- **Adding a tool page touches several files together:** a lazy `loadComponent` route in `app.routes.ts` (URL `/tools/<id>`, Vietnamese `title`), the `route` on the catalog entry, and the sidebar in `layout/app-layout.component.html`. In the sidebar, ready tools are links; unavailable tools are buttons that open a "not developed" popup without navigating.
- **Page shell:** every page renders inside `shared/tool-page.component.ts` (`app-tool-page`, which owns the h1, `pageActions` slot and spacing). Errors go through `shared/error-message.component.ts`. Shared theme, spacing, focus and breakpoints live in `src/styles.scss`.
- **Feature folders** (`features/<tool>/`) follow a component → `*.management.ts` (signals-based state/orchestration, unit-tested without DOM) → services/storage pattern. Storage is accessed through injection tokens (e.g. `svg-library/storage/svg-storage.tokens.ts`), which lets `src/testing/` swap in fault-injecting providers.
- **SVG library** stores data in IndexedDB, which is scoped per origin and browser profile, so keep the same host/port when testing persistence. Original bytes and PNG thumbnails are kept in separate stores. The SVG editor opens items via `?item=<local id>` through `SVG_EDITOR_SOURCE_READER` and saves edits as a new item.
- **Regex tester** runs patterns in a cancellable Web Worker (`regex-tester/workers/`) and never falls back to the main thread. `regex-shared/` holds the draft store and data shared with the regex library.
- No SVG or regex content in URLs, API calls or telemetry.

Pinned dependencies: `@angular/cdk` stays at 21.0.0 because Nebular 17 relies on an internal CDK export that was removed in 21.2. Don't bump it, or add packages with `--force` / `--legacy-peer-deps`, without building and running the smoke tests.

### Backend (`backend/`)

Package-per-feature under `com.personaltoolbox`, with controller (DTOs) → service → repository. Every endpoint change updates `docs/openapi.yaml` in the same change. Planned auth is a JWT in an HttpOnly cookie plus CSRF, with the server deriving identity and checking ownership. See `docs/CODING-PRINCIPLES.md` §2. The SRS and principles still conflict on email vs username and on web notifications vs FCM; resolve that before building accounts or reminders.

### Specs

`specs/NNN-<feature>/` holds the spec, plan, tasks, quickstart and validation (real test results) for each Spec Kit iteration. Speckit skills live in `.agents/skills/`.
