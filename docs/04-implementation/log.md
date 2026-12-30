# Implementation Log

Chronological record of work performed per task, with commit/test links and issues. Technical records are in English per [project-profile.md](../process/project-profile.md).

## 2026-12-28 — TASK-001: Monorepo scaffold, tooling and CI

**Status:** In progress — implementation complete; pending human review. **Code commit:** `b38991a` (`TASK-001: Monorepo scaffold, tooling and CI`).

**Done:**
- Created pnpm workspace monorepo: root config, `packages/shared`, `apps/web`, `apps/api`, `tests/e2e`, `scripts/`, `.github/workflows/ci.yml`.
- Implemented shared contracts: enums, limits, error/Problem model, bilingual i18n resources with `t()`, Zod schemas.
- Implemented web scaffold (React 18 + Vite + TypeScript, smoke test with Testing Library/jsdom).
- Implemented API scaffold (Fastify 5 + TypeScript, `/` and `/health/` smoke routes, placeholder `/auth/*` routes for TASK-004, Swagger, cookie/CSRF plugin setup, error handler).
- Added Playwright config/test scaffold for desktop and mobile viewports.
- Added `scripts/i18n-key-parity.js` verifying AR/EN key sets are non-empty and complete.
- Added CI workflow: frozen-lockfile install, lint, typecheck, unit tests, i18n key-parity check, build; no deployment/secrets.

**Environment issues found and fixed:**
- Root `package.json` lacked `typescript-eslint` and `tsx`; added and locked.
- `prepare` hooks (`vitest` in web, `playwright install` in e2e) and root `postinstall` caused hanging installs; removed.
- `@fastify/cookie@11`, `@fastify/csrf-protection@8`, `@fastify/swagger@9`, `@fastify/swagger-ui@6` require Fastify 5; upgraded Fastify `4.29.1` → `5.x`.
- `apps/web` lacked `index.html`, JSX compiler option, vitest/jsdom setup and shared alias exact mapping; fixed.
- `packages/shared` lacked `type: module`, missing schema re-export `from` clause, invalid `.preprocess()` chain and wrong `export type` splits; fixed.
- `apps/api` used `require.main === module` in ESM; split entrypoint into `src/server.ts`; fixed tsconfig build output and vitest alias.
- `scripts/i18n-key-parity.js` imported `.ts` directly; now run with `tsx` (works on CI Node 20).
- `.gitignore` had `!env.example` typo; fixed to `!.env.example`.
- Local PowerShell execution policy blocks `pnpm.ps1`; use `cmd /c "pnpm ..."` on this machine.
- Docker is not installed/available on this machine (required from TASK-002 onward for PostgreSQL/PostGIS/MinIO).

**Verification run locally (2026-12-28):**
- `pnpm install --frozen-lockfile` — pass
- `pnpm lint` — pass (0 errors, 0 warnings)
- `pnpm typecheck` — pass (shared, web, api)
- `pnpm test` — pass: 24 tests total (shared 21, web 1, api 2)
- `pnpm i18n:check` — pass (34 keys, AR/EN parity)
- `pnpm build` — pass (shared dist, web dist, api dist)
- Built API runtime import of `@geo-assets/shared` verified via `node dist/index.js` smoke inject (200).

**Changed files/spec deviations:** None against spec; no out-of-scope features implemented. `/auth/*` endpoints are explicit placeholders for TASK-004 only.

**Open:** Human review sign-off; CI run on push; Docker prerequisite installation for TASK-002+.

## 2026-12-28 — TASK-002: Database schema, migrations and bootstrap data

**Status:** In progress — implementation complete; merged; pending human review sign-off. **Code commit:** `0c2cfe6`, merged to `main` as `2a8ee91` (PR #1).

**Done:**
- Completed the uncommitted TASK-002 draft found in the working tree (migrations, runner, role setup, bootstrap).
- Added `nextAssetNumber` (`apps/api/src/db/asset-number.ts`): allocation inside the asset-insert transaction (ADR-008).
- Added 15 integration tests (`pnpm test:db`) that create and drop their own database.
- Updated `pnpm-lock.yaml` for `@types/pg`; without it the frozen-lockfile install would fail in CI.

**Defects found in the draft and fixed:**
- `db:migrate` failed on a fresh database: `permission denied to create extension "postgis"`. `ga_migrator` is not a superuser, so `db:init` now installs the extensions over the superuser connection.
- `resetSchema` dropped the `public` schema and PostGIS with it, which `ga_migrator` cannot recreate. It now drops only objects owned by `ga_migrator`.
- Migration checksums differed between CRLF (Windows) and LF checkouts, causing false "modified after being applied" errors. Line endings are now normalised.

**Verification run (2026-12-28, Linux cloud workspace, Node 22, PostgreSQL 16 + PostGIS, not the project machine):**
- `db:init` → `db:migrate` → `db:migrate` (no-op) → `db:bootstrap` — pass
- `pnpm test:db` — pass (15 tests)
- Structural `pg_dump` diff against the DDL in `02-data-physical.md` — identical except one added check: `image_key` and `thumb_key` must both be set or both be null (required by the TASK-002 constraint list); settings identical
- Rollback/restore: `pg_dump` → drop → `pg_restore` — row counts and password hash unchanged, no pending migrations
- `pnpm install --frozen-lockfile`, `lint`, `typecheck`, `test` (24), `i18n:check`, `build` — pass

**Re-verified on the merged commit `2a8ee91`** (fresh clone, same cloud workspace): frozen-lockfile install, `lint`, `typecheck`, `test` (24), `test:db` (15), `i18n:check`, `build` — pass. This is not the GitHub Actions result.

No TR rows recorded: TC-126/TC-133 also depend on later tasks and are only partly covered here.

**Open:**
- GitHub Actions on `0c2cfe6` (PR #1) and `2a8ee91` (`main`): **failed**. `db-integration-tests` failed in both runs: the tests passed, but the cleanup closed database connections that were still open. Lint, typecheck, unit tests, i18n and build passed. Fixed in TASK-003.
- Human review sign-off (reviewer, date, decision) for TASK-001 and TASK-002; the merge itself is not recorded as a review.
- Docker or PostgreSQL 16 + PostGIS is still needed on the project machine to run the database locally.
- For TASK-003: the Kingdom bounds defaults in `config.ts` and `.env.example` (lat 16.0–32.0, lng 34.0–55.0) differ from the approved `settings` values (lat 16.0–32.5, lng 34.5–56.0). Nothing reads them yet; the settings loader should use the database values and the env copies should be removed.

## 2026-12-28 — TASK-003: API foundation: config, errors, validation, logging and OpenAPI

**Status:** In progress — implementation complete; pending human review. **Code commit:** `49775e2` (PR #2); GitHub Actions passed on it.

**Done:**
- Typed environment configuration; settings loader with validation and a 60 s cache; Kysely database access with a transaction helper; `GET /api/v1/health` with a real database probe.
- Central `problem+json` errors, zod request validation, request id in every response (`X-Request-Id`), security headers, 64 KB JSON limit, graceful shutdown.
- JSON logs with redaction, one access line per request, and a helper for the 12 security events. The events are emitted by the tasks that own each action (TASK-004 onward).
- Route role registry: a route without declared roles cannot be registered. Roles are declared only; the guard that enforces them is TASK-004/005.
- OpenAPI contract check (3.1 validity, 24 operations, roles match implemented routes) as part of `pnpm test`, so the existing CI job runs it.

**TASK-001/002 code corrected against the approved contract:**
- Routes were served at `/`; they are now under `/api/v1`.
- Health always answered `db: ok` without a query. Error responses included internal messages.
- `USERNAME_DUPLICATE` renamed to the ADR-011 code `USERNAME_TAKEN`; the missing ADR-011 codes were added.
- `.env` was looked up in `apps/api`, so the root `.env` from the README was ignored; it is now read from the repository root.
- Environment copies of values owned by the `settings` table were removed. This also resolves the Kingdom bounds mismatch noted under TASK-002.
- Removed the placeholder `/auth/*` and `/` routes and the generated Swagger UI (not in the 24 operations), and `@fastify/csrf-protection` (ADR-005 uses a per-session token, built in TASK-004).
- `nextAssetNumber` now takes the Kysely transaction.
- Integration-test cleanup dropped its database while connections were still closing, which failed CI for PR #1 and `main`. It now waits for them to close.

**Implementation choices for review:**
- `fields` in validation errors holds a reason code per field (e.g. `too_small`), not a sentence, so the web app can translate it.
- The API does not start when a setting is missing, unknown or invalid.

**Verification run (2026-12-28, Linux cloud workspace, Node 22, PostgreSQL 16 + PostGIS, not the project machine):**
- `pnpm install --frozen-lockfile`, `lint`, `typecheck`, `test` (43), `i18n:check`, `build` — pass; `test:db` (19) — pass, six consecutive runs
- Built server: health 200; 503 while PostgreSQL was stopped and 200 again after restart; `SIGTERM` exits 0; a deleted setting stops startup with exit 1

No TR rows recorded: TC-124, TC-125 and TC-133 also depend on later tasks and are only partly covered here.

**Dependency audit (`pnpm audit --prod`, 2026-12-28; groundwork for TC-124, no result recorded):**
- `kysely` upgraded to 0.28.x to clear three high advisories.
- Still open: `maplibre-gl` <5.24.1 (critical), `react-router` <7.18.3 (high/moderate), `zod` <4.6.6 (high), `i18next` <26.3.4 (moderate). Each fix is a major version upgrade.

**Open:**
- Human review sign-off.
- Upgrade `react-router` and `i18next` at the start of TASK-017 and `maplibre-gl` before map code in TASK-019/023; no code uses them yet.
- zod: upgraded to 4.x in TASK-004 after user approval.

## 2026-12-28 — TASK-004: Authentication API: login, logout, sessions, CSRF and language preference

**Status:** In progress — implementation complete; pending human review. **Code commit:** `8e255c2`.

**Done:**
- The four `/auth` operations of the contract; `Authenticator` interface with the password implementation only; `SessionService` independent of cookies (ADR-012); cookie and CSRF transport.
- Guard on every route not declared `public`: session, then CSRF on writes, then role. TASK-005 adds the full role matrix tests.
- Lockout, per-address login limit, security events, and `revokeAllUserSessions` / `CLEARED_LOCKOUT` for TASK-006.
- zod 3 → 4 (separate commit): field reason `invalid_string` is now `invalid_format`, and invalid enum values give `invalid_value`.

**Decisions for review:**
- **Lockout for unknown usernames.** The plan answers a locked account with `423` and also requires that responses never reveal whether a username exists. If only real accounts locked, `423` would reveal them, so unknown usernames lock in the same way (kept in memory, at most 10,000).
- The fifth failure itself returns `423`. After the lock ends, counting starts again from one.
- New error codes: `UNAUTHENTICATED` (no valid session) and `INVALID_CSRF_TOKEN`. The contract fixes the statuses (401, 403) but not these codes.
- `TRUST_PROXY` setting: behind nginx it must name the proxy (TASK-031), otherwise all users share one login limit.
- The login limit and unknown-username lockout are per process and reset on restart; the POC runs one API process.
- Submitted usernames are not logged, because people sometimes type a password there.

**Verification run (2026-12-28, Linux cloud workspace, Node 22, PostgreSQL 16 + PostGIS):**
- `lint`, `typecheck`, `test` (43), `test:db` (46), `i18n:check`, `build` — pass
- Built server, 60 failed logins each: median 34.6 ms for an existing username, 32.5 ms for an unknown one. The approved Argon2id parameters take about 30 ms here, below the ~100 ms aim in the plan; tune on the target hardware in TASK-032.

No TR rows recorded: these test cases also need the web screens or later tasks.

**Open:**
- Human review sign-off.
- The session cookie is `Secure`. Chrome and Firefox accept it on `http://localhost`; Safari does not, so local work in Safari needs the TLS proxy from TASK-031.

## 2026-12-29 — Merges of TASK-003 and TASK-004

PR #2 (`4de9f4f`) and PR #3 (`dcada83`) merged to `main` at the user's request. GitHub Actions passed on `dcada83`, including `db-integration-tests`, which had failed on `main` since PR #1. Merging is not a human review; sign-off for TASK-001 to TASK-004 is still open.

## 2026-12-29 — TASK-005: Role-based access control and route authorisation tests

**Status:** In progress — implementation complete; pending human review. **Code commit:** `046b526`.

**Done:**
- Role × operation matrix (anonymous, Viewer, Admin, missing CSRF) generated from `x-roles` in the contract, for all 24 operations.
- Inventory test: implemented routes must equal the operations of finished tasks, with the same roles. `PENDING_TASKS` in `apps/api/src/__tests__/contract.ts` lists the unfinished tasks; each task removes itself when it adds its routes.
- Shared not-found helper for assets: archived and missing assets give identical responses.
- Role is now checked before CSRF, so a Viewer gets `FORBIDDEN` on every admin route.

**Limits:** only 5 operations have real routes. The other 19 use stubs behind the real guard, which proves the guard but not the future handlers. TC-121 is complete only when `PENDING_TASKS` is empty.

**Deviation:** the guard is in `auth/guard.ts` (built in TASK-004), not `auth/authorize.ts`; the route inventory check is a test in `pnpm test`, not a separate script.

**Verification run (2026-12-29, Linux cloud workspace, Node 22, PostgreSQL 16 + PostGIS):**
- `lint`, `typecheck`, `test` (44), `test:db` (132), `i18n:check`, `build` — pass
- Fault injection: removing the role check fails 13 tests; making `/auth/me` public fails the matrix and the inventory test

No TR rows recorded, for the reason under Limits.

**Open:** human review sign-off.

## 2026-12-29 — TASK-006: Users API

**Status:** In progress — implementation complete; pending human review. **Code commit:** `3ac437e`. TASK-005 was merged first (PR #4, `9b4945e`) at the user's request.

**Done:**
- The four `/users` operations, with real routes in the role matrix. 9 of the 24 operations are now built.
- Text that PostgreSQL cannot store (a NUL character) now answers `400` on every route instead of `500`.

**Choices for review:**
- The list is sorted by name; the plan does not give an order.
- Reactivating a user also clears failed attempts and lockout. Otherwise attempts made while the account was off could keep it locked after its return.
- For the only active Admin acting on their own account, the self-protection code is returned; `LAST_ADMIN` appears when two Admins remove each other at the same time.
- Spaces around a person's name are removed.
- Schemas stay in `packages/shared/src/schemas.ts` with the others, not in a separate `users.ts`.

**Verification run (2026-12-29, Linux cloud workspace, Node 22, PostgreSQL 16 + PostGIS):**
- `lint`, `typecheck`, `test` (47), `i18n:check`, `build` — pass; `test:db` (153) — pass, four runs
- Fault injection: without the row lock, both concurrent last-Admin tests fail

No TR rows recorded: these test cases also need the web screens (TASK-028).

**Open:** human review sign-off.

## 2026-12-29 — CR-002: Swagger UI for the OpenAPI contract

**Status:** Approved by Project Owner request in chat; implementation complete.

**Done:**
- `@fastify/swagger` and `@fastify/swagger-ui` serve `docs/03-technical-planning/api/openapi.yaml` at `/api/v1/docs` (`/api/v1/docs/json`, `/api/v1/docs/yaml`, static assets). Also reachable via the web dev proxy at `/api/v1/docs`.
- Public developer route, flagged `apiDocs` so the 24-operation business route inventory stays exact. Docs routes stay out of the 24-operation contract.
- Disabled in production, and in local/demo/test with `API_DOCS_ENABLED=false`.
- Tests in `apps/api/src/__tests__/docs.test.ts` (5); `openapi.test.ts` filters docs routes.

**Verification run (2026-12-29, Windows local, Node 26, PostgreSQL 16 + PostGIS Docker `geo-db`):**
- `lint`, `typecheck`, `test` (53: shared 24, web 1, api 28), `test:db` (153), `build` — pass
- Built `dist/server.js`: `/api/v1/docs/` 200 HTML, `/api/v1/docs/json` 200 with 18 paths / 24 operations, static bundle 200.

## 2026-12-29 — TASK-007: Categories API

**Status:** In progress — implementation complete; pending human review. **Code commit:** `c389cc3`.

**Done:**
- The four `/categories` operations (`GET`, `POST`, `PATCH /categories/{id}`, `DELETE /categories/{id}`) with real routes in the role matrix. 13 of the 24 operations are now built.
- Flat categories only: `nameAr` and `nameEn` required, 1–80 characters after trim; per-language duplicate names map `categories_name_ar_uq` / `categories_name_en_uq` to `409 DUPLICATE_NAME_AR` / `DUPLICATE_NAME_EN` with the duplicated field in `fields`; unknown fields are stripped (no code, parent, attributes or stamps).
- `GET /categories` returns all categories (active and inactive) with computed `assetCount` over all `assets` rows, archived included, and a stable order.
- `PATCH` edits names/state; deactivation is always allowed, even when assets use the category.
- `DELETE` runs in a transaction, locks the category row, checks for any referencing asset (archived included), maps a foreign-key violation to `409 CATEGORY_IN_USE`, and logs the `category_delete` security event (actor and target ids only).
- Exported `categorySelectionError` / `isCategorySelectable` in `packages/shared/src/categories.ts` for TASK-009/010; they return `CATEGORY_INACTIVE` for an inactive category.
- `TASK-007` removed from `PENDING_TASKS`; role matrix now exercises the real category routes. The allowed-role assertion no longer treats `404` as failure because `DELETE /categories/{id}` legitimately answers `404` for the test's random id; it now checks "not 401/403" and that the route is registered.

**Choices for review:**
- Category names are trimmed at the ends before storage, matching the TASK-006 person-name choice and the TASK-007 DoD ("validated/trimmed"); inner spaces, spelling and letter case are kept as entered, and the 1–80 length is checked after trimming. The unique indexes compare `lower(name)` without trimming, so trimming before storage is what makes `" Light poles "` collide with `"light poles"`.
- List order: `lower(name_en)`, then `id` as tie-breaker. The UI may re-sort by the active interface language in TASK-027.
- Duplicate conflict `fields` values are the same stable codes (`nameAr: DUPLICATE_NAME_AR`, `nameEn: DUPLICATE_NAME_EN`), consistent with field reasons being machine-readable rather than sentences.
- `CATEGORY_INACTIVE` status is not in the TASK-007 contract route responses; the shared helper returns the code and TASK-009/010 map it to the contract's `422`.
- Category schemas stay in `packages/shared/src/schemas.ts` with the others; only the inactive-selection helper is in a new `categories.ts`.

**Verification run (2026-12-29, Windows local, Node 26, PostgreSQL 16 + PostGIS Docker `geo-db`):**
- `lint`, `typecheck`, `test` (57: shared 28, web 1, api 28), `i18n:check`, `build` — pass
- `test:db` (171: adds 18 category integration tests) — pass

No TR rows recorded: these test cases also need the web screens (TASK-027) or asset flows (TASK-009/010/011/024); the API portions were verified by tests.

**Open:** human review sign-off.

## 2026-12-29 — TASK-008: Image upload pipeline and private storage adapter

**Status:** In progress — implementation complete; pending human review. **Code commit:** `fbf2f7d`.

**Done:**
- `POST /uploads/images` (Admin only): multipart field `file`, single file ≤ 5 MB, magic-byte JPEG/PNG detection ignoring filename and Content-Type, `413 IMAGE_TOO_LARGE` / `415 IMAGE_TYPE_NOT_ALLOWED`, truncation/polyglot rejection.
- `sharp` re-encode: auto-orient, longest edge ≤ 4,000 px, JPEG/PNG quality 85, EXIF/GPS/all metadata stripped, 256 px thumbnail, pixel-limit decompression-bomb guard; random UUID object keys (`images/…`, `thumbs/…`).
- Staging row in `uploads` with 1-hour expiry, sanitized `original_name` kept out of keys/URLs/responses, and response `{id, mime, bytes, width, height, expiresAt}` matching `UploadResponse`.
- `GET /assets/{id}/image` (Admin/Viewer): active-asset lookup through `assets_visible` joined to the upload row; full or `size=thumb`; exact `image/jpeg` or `image/png`; `Cache-Control: private, no-store`; `X-Content-Type-Options: nosniff`; missing/archived/no-image/missing-object all answer `404 ASSET_NOT_FOUND`.
- Storage abstraction with env-configured MinIO adapter (`apps/api/src/storage/s3.ts`, lazy private bucket ensure, no public policy/static URL) and in-memory test adapter. `server.ts` injects S3 storage and runs expired-staged cleanup at startup, every 10 minutes, and on shutdown-safe timer.
- Helpers for TASK-009/010: `claimForAsset` (locked attach with stable `imageUploadId` reasons), `discardStagedUpload`, `releaseAssetImage(assetId, keepUploadId?)`, `cleanupExpiredStaged`, best-effort post-commit `deleteObjects`.
- `TASK-008` removed from `PENDING_TASKS`; 15 of 24 operations are now built and the role matrix runs the real upload/image routes.

**Choices for review:**
- Container structure is checked before sharp (JPEG EOI/trailing data, PNG chunk walk/IEND at end) so simple image/markup polyglots are rejected with 415; sharp output is re-encoded, so any surviving trailing bytes are also stripped.
- Inputs above `Limits.imageMaxInputPixels` (50 MP) are `413 IMAGE_TOO_LARGE` rather than a server error; other invalid/truncated images map to `415 IMAGE_TYPE_NOT_ALLOWED`.
- Multipart parse errors from busboy/plugin: oversize → `413 IMAGE_TOO_LARGE`; extra files/fields/wrong field/wrong field name/missing file → `422 VALIDATION_ERROR` with `fields.file`; non-multipart → `400 BAD_REQUEST`.
- `claimForAsset` allows only the uploader (an Admin) and returns `422 VALIDATION_ERROR` with reasons `not_found`, `already_attached`, `not_owner`, `expired`; TASK-009 will map a failed asset save to `discardStagedUpload`.
- `releaseAssetImage` deletes the old upload row then objects after the asset transaction commits; archive keeps both per schema while the image route hides the asset.
- Storage/object cleanup is best-effort `Promise.allSettled` after DB changes; failed upload staging deletes objects already written. No file bytes or filenames are logged.
- MinIO is not started in the current environment (Compose/MinIO service belongs to TASK-031), so integration tests inject `MemoryStorage`; the S3 adapter and endpoint parser are unit-tested with a fake client.

**Verification run (2026-12-29, Windows local, Node 26, PostgreSQL 16 + PostGIS Docker `geo-db`):**
- `lint`, `typecheck`, `test` (70: shared 28, web 1, api 41), `i18n:check`, `build` — pass
- `test:db` (181: adds 10 upload integration tests; role matrix now exercises real upload/image routes) — pass

No TR rows recorded: API portions of TC-029, TC-039 and TC-123 are verified by tests; image UI flows belong to TASK-024 and final independent testing is still ahead.

**Open:**
- Human review sign-off.
- Live MinIO/Compose smoke and browser image flows come with TASK-031 and TASK-024.

## 2026-12-29 — TASK-009: Assets API — register and read active assets

**Status:** In progress — implementation complete; pending human review. **Code commit:** `a9d9b79`.

**Done:**
- `POST /assets` (Admin only): `AssetCreateSchema` is a strict object with required `name` (1–100, stored unchanged, trim only rejects blank), active UUID `categoryId`, `status`, required `location {lat,lng}`, optional `notes` ≤ 1,000/null and `imageUploadId`; unknown/server-only fields (`number`, `version`, stamps, `createdBy`, entity/category codes, history) are rejected with 422 field errors.
- Shared `normaliseSearchText` in `packages/shared/src/normalise.ts` (NFKC, lowercase, Arabic alef/hamza/ya/ta-marbuta unification, diacritic/tatweel removal, whitespace collapse) feeds `assets.name_norm`; original asset text is untouched.
- Registration runs in one transaction: active-category check (missing → 422 field `categoryId: not_found`; inactive → `422 CATEGORY_INACTIVE`), Kingdom bounds from `settings.kingdomBounds` (inclusive; outside → `422 OUTSIDE_KINGDOM` with `fields.location`), `nextAssetNumber(trx)` sequence increment (`GA-` + 8 digits), insert with PostGIS point, `version=1`, actor stamps, `registered_at=now()`, and optional staged image claim via `claimForAsset` with `image_key`/`thumb_key` set in the same transaction.
- Failed registration discards only the actor's own still-staged upload objects/row after rollback (`discardStagedUpload(uploadId, actorId)`); uploads owned by another Admin or already attached are not harmed.
- `GET /assets/{id}` (Admin/Viewer): active-only read via `assets_visible` joined to `categories`; DTO matches OpenAPI `Asset` (`location` rounded to 6 dp, category includes inactive state, `hasImage` from `image_key`, never `created_by`/archive fields); archived or missing (including malformed UUID) → `404 ASSET_NOT_FOUND` for both roles.
- Security event `asset_create` logs actor id, asset id and generated number only; no name/notes content. No entity reference, status/location history, notes search or proximity blocking.
- `TASK-009` removed from `PENDING_TASKS`; 17 of 24 operations built; the role matrix and contract tests now exercise `POST /assets` and `GET /assets/{id}`.

**Choices for review:**
- Missing category is reported as `422 VALIDATION_ERROR` with `fields.categoryId: 'not_found'`; existing-active/inactive states use `categorySelectionError`.
- `PATCH` asset schema remains TASK-010 scope; only create/read shared types were changed here.
- A request rejected by Fastify body validation (before the service runs) leaves its staged upload to expire normally; service-level failures with an `imageUploadId` clean up the actor's staged upload immediately.

**Verification run (2026-12-29, Windows local, Node 26, PostgreSQL 16 + PostGIS Docker `geo-db`):**
- `lint`, `typecheck`, `test` (73: shared 31, web 1, api 41), `i18n:check`, `build` — pass
- `test:db` (197: adds 16 asset integration tests) — pass

No TR rows recorded: API portions of TC-027, TC-028, TC-030, TC-031, TC-043, TC-044, TC-045, TC-050, TC-079, TC-125, TC-139, TC-140 and TC-141 are verified by tests; UI/independent testing is still ahead.

**Open:**
- Human review sign-off.

## 2026-12-29 — TASK-010: Assets API — edit, optimistic concurrency and image replacement

**Status:** In progress — implementation complete; pending human review. **Code commit:** `36aa65a`.

This entry was missing: the task file said the ledger was updated, but the log, ledger and matrix still showed the task as Planned. It was written afterwards from the committed code.

**Done:**
- `PATCH /assets/{id}` (Admin only): required `version` plus at least one change; strict body, so `number`, dates and stamps are rejected.
- Row lock and version check in one transaction; a stale or losing edit gets `409 ASSET_VERSION_CONFLICT` with nothing overwritten; archived or missing gets the same `404`.
- An unchanged inactive category is kept; changing to an inactive or missing one is refused. A point outside the Kingdom is refused and the old location stays.
- Image replace or remove, with old objects deleted after commit. Security event `asset_update` logs field names only.

**Choice for review:** a failed save, including a version conflict, discards the staged upload. The edit form (TASK-024) must therefore ask for the photo again after a conflict.

**Verification run (2026-12-29, Linux, Node 22, PostgreSQL 16 + PostGIS):** `lint`, `typecheck`, `test` (74), `test:db` (209, 12 of them for this task) — pass.

**Open:** human review sign-off.

## 2026-12-29 — CR-003 and TASK-017: DGA visual language and web foundation

**Status:** In progress — implementation complete; pending human review.

**Done:**
- CR-003: React 19, `@dev-dga/react` and `@dev-dga/css` 1.9.1, self-hosted IBM Plex Sans Arabic (no third-party font requests), `lucide-react` icons.
- Routes for every active screen. Screens of later tasks show "not built yet" with their task number; `PendingScreen` goes away as they are built.
- Shell: desktop header with an Administration menu for Admin only, phone tabs, "More" page, "+" for Admin, skip link, offline banner, page titles, focus moved to the new screen.
- Session: `/auth/me` on load, CSRF token kept in memory, any `401` returns to login with the page remembered, plain login after signing out, retry screen when the server is down.
- Language: device choice first (RULE-025), then the account's; switching keeps the page and typed data, and is saved to the account.
- Message keys are type-checked (`MessageKey`), so a missing translation fails `typecheck`. Login messages now match the approved microcopy in `04-ui-rules.md`, with Arabic number forms added for the lockout minutes.
- Status chip and symbol (colour + shape + glyph) ready for the asset screens.

**Choices for review:**
- Map clusters are dark grey instead of the primary colour, because the new green would read as "Good condition".
- Controls are 44 px on phones and touch devices; the library's own maximum is 40 px.
- Forms lose typed data if the session expires while saving, because the user is sent to login. TASK-024 has to keep the draft.

**Open:**
- Compare with the DGA Figma file; values currently come from the library only.
- The library is maintained by the community, so its version is pinned exactly.
- Human review sign-off.

## 2026-12-29 — TASK-018: Login screen (SCR-001)

**Status:** In progress — implementation complete; pending human review.

**Done:** username and password form with show/hide, client checks from the shared schema, one generic error, lockout minutes, throttled and offline messages, session-expired notice, language switch, safe return to the requested page (same origin only), no double submit.

**Choice for review:** SCR-001 says the password is cleared after a wrong login, while `04-ui-rules.md` §5.3 says never to clear only the password. SCR-001 was followed, as the more specific rule; the password stays after network, throttling and lockout errors.

**Verification run for TASK-017 and TASK-018 (2026-12-29, Linux, Node 22, real API + PostgreSQL/PostGIS):**
- `lint`, `typecheck`, `test` (109: shared 32, web 36, api 41), `i18n:check`, `build` — pass
- `test:db` (209) — pass
- Playwright, Chromium desktop and Pixel 5 emulation (8) — pass: widths 360, 390, 768, 1280 and 1920 in Arabic and English, no overflow or header overlap, 44 px targets on phones, no serious or critical axe findings on login, map, more, users and not-found pages

- Viewer signed in through the browser — no Administration menu or "Add asset", `/admin/users` refused

**Not run:** Firefox, WebKit/Safari and physical phones.

No TR rows recorded: independent testing is still ahead.

**Open:** human review sign-off.

## 2026-12-29 — TASK-031 (S0 part): Docker Compose foundations

**Status:** In progress — Compose foundations only. Requested by the Project Owner in chat, to open the screens locally.

**Done:** `docker compose up -d --build` is meant to start PostGIS, MinIO, a one-off `setup` job (roles, migrations, first Admin), the compiled API and nginx with the built web app on `http://localhost:8080`. The README had described this command although no Compose file existed.

**Verification run (2026-12-29, Linux):** the Docker images could not be downloaded in that environment, so **the containers themselves have not been started yet**. The same steps were run without containers: production install and build, `setup` commands twice (second run changes nothing), compiled API, nginx with `deploy/nginx.conf` (page fallback, caching, compression, Content-Security-Policy), and the 8 Playwright tests through nginx — pass. Real MinIO storage was not exercised.

**First container start (2026-12-29, Windows, Docker Desktop 4.103.0):** `docker compose up -d --build` completed; `db` and `api` healthy, `setup` finished, `minio` and `web` started, and the login page and `/api/v1/health` opened at `http://localhost:8080`. The first attempt failed because MinIO had removed its images from Docker Hub, so the stack now uses Chainguard's build of MinIO (`cgr.dev/chainguard/minio:latest`, not version-pinned). Sign-in and image upload on this stack are not yet checked.

**For review:** the MinIO project is archived, so its future as the storage server (ADR-006) needs a decision before anything beyond the POC.

**Open:** HTTPS and HSTS; map hosts in the Content-Security-Policy (TASK-016); backup, restore drill and runbook; TC-119, 126, 131, 132, 133.

## 2026-12-29 — CR-004: Logo and login background

**Status:** Superseded by CR-005 the same day.

**Done:** palm-in-pin mark in the header, login bar and favicon; illustrated login background (one SVG file, about 11 KB) with a shadow under the login card.

**Verification run (2026-12-29, Linux, Node 22, real API + PostgreSQL/PostGIS):** `lint`, `typecheck`, `test`, `build`, and the 8 Playwright tests (Chromium desktop and Pixel 5 emulation) — pass; login viewed at 390, 768, 1440 and 1920 px.

## 2026-12-29 — CR-005: GeoAssets brand identity in the web app

**Status:** Implemented; approved by the Project Owner in chat.

**Done:** Parcel logo in the login bar and header (symbol only below 1200 px), favicon and Apple touch icon, navy and teal palette, recoloured login illustration, Arabic name الأصول الجغرافية and the new descriptors. The colour ramp is replaced in one block of `app.css`, so library components follow without further rules.

**Verification run (2026-12-29, Linux, Node 22, real API + PostgreSQL/PostGIS):** `lint`, `typecheck`, `test` (109), `i18n:check`, `build`, and the 8 Playwright tests (Chromium desktop and Pixel 5 emulation) — pass.

**Open:** no trademark search has been made for the logo.

## 2026-12-29 — CR-006: Cairo, sidebar and dark mode

**Status:** Implemented; approved by the Project Owner in chat.

**Done:** Cairo (self-hosted) for Arabic and Latin; all links in a sidebar with a show/hide button, over the page on phones; bottom tabs and the "More" screen removed; dark mode that follows the device until the user chooses; light-on-dark logos. Sidebar, theme and language are remembered on the device.

**Note:** the Latin letters of the logo exist only for the word GEOASSETS, so they cannot serve as an interface font.

## 2026-12-29 — TASK-011 to TASK-016: archive, list, map, nearby, dashboard and configuration API

**Status:** In progress — implementation complete; pending human review.

**Done:** the remaining six of the 24 contract operations. List and map share one filter, so they cannot differ. The dashboard counts come from one statement, so the sums always agree. The query parameters that the task files described are now written out in `openapi.yaml`.

**For review:**
- **The map payload misses its budget** (306 KB instead of 150 KB at 10,000 assets). CR-007 is open for a decision; the contract was not changed.
- `MAP_ATTRIBUTION` only applies together with `MAP_STYLE_URL`. Otherwise a provider could be shown with another provider's credit.

## 2026-12-29 — TASK-019 to TASK-029: screens

**Status:** In progress — implementation complete; pending human review.

**Done:** map, shared filter, list, details, location picker, register/edit form, nearby warning, archive dialog, categories, users and dashboard, in both languages and themes.

**Choices within the specifications:**
- The nearby check runs when the place or category changes and shows a notice; the dialog with the tick appears on *Save* (SCR-008 "warn before saving"), not after every move of the pin.
- *View* in the nearby dialog opens a new tab, so the form stays as it is.
- Unsaved form data is kept in memory when the session ends or the user leaves the form, with a button to discard it.
- Cluster counts are drawn in the application's font; the raster base maps have no glyph server.
- Tiles need a referrer: OpenStreetMap refuses requests without one, so the page sends its origin (no path) to other hosts.

**Known limit:** the Kingdom check uses the approved bounding box, which also contains parts of neighbouring countries. *(Resolved by CR-011, 2026-12-30.)*

## 2026-12-29 — TASK-030: demo data

**Status:** In progress — implementation complete; pending human review.

**Done:** `seed` and `seed:reset`. The specification asks for an empty database; the bootstrap Admin and categories are accepted as empty, because the Docker setup always creates them. Seeded categories are the bootstrap ones (light poles, trees, signs), not the examples of the task file.

## 2026-12-29 — TASK-031: HTTPS, backup and restore

**Status:** In progress — implementation complete; restore drill on Docker pending; pending human review.

**Done:** HTTPS on port 8443 with a certificate created on the first start, redirect from 8080, HSTS (five minutes, see the runbook), Content-Security-Policy with the configured map host only, `seed`, `backup` and `restore` as Compose tools, runbook.

**Docker run (2026-12-29, Windows, Docker Desktop 4.103.0):** `docker compose up -d --build` completed, all services up; `docker compose run --rm backup` saved a snapshot (3 categories, 1 user, no assets yet).

**Not yet checked there:** signing in, photo upload to MinIO, seed, and restore.

## 2026-12-29 — TASK-032: verification

**Status:** In progress — see the open points.

**Verification run (2026-12-29, Linux, Node 22, real API + PostgreSQL/PostGIS, S3 test server instead of MinIO, web build behind nginx with TLS and the Content-Security-Policy):**
- `lint`, `typecheck`, `test` (149: shared 35, web 72, api 42), `i18n:check` (222 keys), `build` — pass
- `test:db` (243) — pass
- Playwright, 23 tests on Chromium desktop and Pixel 5 emulation (46 runs) — pass. Ten screens were checked at 360, 390, 768, 1280 and 1920 px in both languages and themes: no page overflow, no serious or critical axe finding, 44 px targets on phones
- k6 profile and page timings — targets met except the map payload; [measurements](evidence/2026-12-29-nfr-measurements.md)

**Dependencies updated** because of audit findings: MapLibre 5, React Router 7, Vite 6, Vitest 4. Two high findings remain and are explained in the measurements.

No TR rows recorded: independent testing is still ahead.

**Open:** Firefox, WebKit, Edge and physical phones; OWASP ZAP; ASVS checklist; usability test; nightly CI job for the E2E tests; CR-007; human review sign-off.

## 2026-12-29 — CR-007: smaller map payload

**Status:** Implemented; option A approved by the Project Owner in chat.

**Done:** `/map/assets` sends the counter of the asset number instead of the id. A selected marker is loaded by its number through the list search, so no new operation was needed. The address of a selected asset is now `/map?asset=GA-00000007`. This closes the budget finding noted under TASK-013.

**Result:** 112 KB at 10,000 assets (budget 150 KB) and 570 KB at 50,000 (budget 750 KB).

**Verification run (2026-12-29, same environment as TASK-032):** `lint`, `typecheck`, `test` (149), `test:db` (243), `build` and Playwright (46 runs) — pass.

## 2026-12-29 — CR-008: free public demo

**Status:** Prepared, not deployed. The choice of Render and Neon awaits the Project Owner's confirmation.

**Done:** Docker target `cloud` (nginx and the API in one unprivileged container), `render.yaml`, database setup for a host without a superuser, photos in the database (`IMAGE_STORAGE=database`, migration `0004`), [runbook](../runbooks/public-demo.md) and ADR-013.

**Verification run (2026-12-29, Linux; the start script, nginx files and production API package of the `cloud` target, without Docker; a database owner without superuser rights):**
- Database setup, twice in a row: the second run changed nothing
- `lint`, `typecheck`, API unit tests (42), `test:db` (244) — pass
- Playwright, 46 runs on Chromium desktop and Pixel 5 emulation — pass, photo upload included
- Login limit counts per visitor and cannot be avoided with a false `X-Forwarded-For`
- Memory of the API after the run: 219 MB of the 512 MB available

**Open:** building the image with Docker, and the real Render and Neon services.

## 2026-12-30 — CR-009: map without the result list

**Status:** Implemented; approved by the Project Owner in chat.

**Done:** on wide screens the map had a side panel with the same assets as the Assets screen. The list is gone; search, filters, count, "View as list" and "Add asset" are in one row above the map, which now takes the rest of the screen. Phones and tablets are unchanged.

**Verification run (2026-12-30, Linux, real API + PostgreSQL/PostGIS, Chromium):** `lint`, `typecheck`, `test` (149), `i18n:check` (221 keys), `build`, and the Playwright tests of assets and the map on desktop and Pixel 5 emulation — pass.

## 2026-12-30 — CR-010: category icons and demo numbers

**Status:** Implemented; requested by the Project Owner in chat.

**Done:** the dashboard shows an icon beside each category. The demo data now has 47% light poles, 34% trees and 19% signs. An existing demo database keeps its old numbers until `seed reset --confirm` and `seed seed` are run again.

**Verification run (2026-12-30, same environment as CR-009):** `lint`, `typecheck`, `test` (149), `test:db` (244), `build`, and the Playwright checks of the dashboard on desktop and Pixel 5 emulation — pass.

## 2026-12-30 — TASK-031, TASK-032: remaining verification

**Status:** TASK-031 complete. TASK-032: automated part complete. Implementation approved by the Project Owner in chat, 2026-12-30.

**Done:** Firefox, WebKit and Edge; OWASP ZAP; ASVS level 1 checklist; restore drill and load profile on the Docker stack; tests for TC-010, 032, 052, 059, 066, 067, 119 and the keyboard part of TC-129; protocol for the manual checks.

**Defect fixed:** the focus now returns to the opening button when a dialog or drawer closes.

**Results and limits:** [verification](evidence/2026-12-30-verification.md).

No TR rows recorded: independent testing is still ahead.

**Open:** usability test, physical phones. The nightly CI run is not wanted for now (Project Owner, 2026-12-30).

## CR-011: check the real border of the Kingdom (2026-12-30)

- The location check uses an outline of the Kingdom (Natural Earth 1:10m, 1 km tolerance on land, 12 km of sea) instead of the bounding box. The configured bounds can still narrow it.
- Tiran and Sanafir are outside the outline (Project Owner decision, 2026-12-30).
- Checks: lint, typecheck, build, i18n, 175 unit tests and 244 database tests pass. The Chromium tests of the assets and platform specs passed (23 passed, 1 skipped) before the two islands were taken out; they were not run again after that.

## Fixes of test run 1 and CR-012 (2026-12-30)

- BUG-001 to 039 except BUG-014 (design corrected) and BUG-023 (accepted; `i18next` 23 → 27): see the [ledger](../traceability/ledger.md) for each bug.
- New: migration `0005_test_run_1_fixes.sql` (deletes three settings, drops `uploads.original_name`, adds `unknown_logins`), `packages/shared/src/image-file.ts`, `apps/web/src/components/Toasts.tsx`, `apps/web/src/hooks/useInertBackground.ts`, `tests/e2e/src/run-1-bugs.spec.ts`. `MAP_INITIAL_*` left the configuration.
- **Update of an existing installation:** back up, then run the migration before the new API starts; the API refuses to start otherwise.
- Checks: lint, typecheck, build, i18n, 190 unit and component tests, 249 database tests, 125 Playwright tests (Chromium, desktop and phone size, 1 skipped).
- Open: the audit job in `.github/workflows/ci.yml`.
