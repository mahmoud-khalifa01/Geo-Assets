# Implementation Tasks by Epic

**Project:** GeoAssets — POC  
**Phase:** Implementation (Gate 4 — In progress since 2026-12-23)  
**Source:** Technical Planning v1 (approved 2026-12-23, commit `52a9760`)  
**Total Tasks:** 32  
**Stack:** React/TypeScript/Vite (`apps/web`), Fastify/TypeScript/Kysely (`apps/api`), `packages/shared` (Zod), PostgreSQL 16 + PostGIS, MinIO, MapLibre GL JS, Docker Compose (local/demo only)

---

## How to read this document

- Each **TASK-nnn** links to its full specification in `docs/03-technical-planning/tasks/TASK-00n.md`.
- **Sub-tasks** are proposed breakdowns for the AI implementation agent; they are not separate TASK IDs.
- **Wave** indicates the delivery wave from `05-execution-plan.md`.
- **Status:** All 32 tasks are `Planned` at gate approval; actuals are recorded during implementation in `docs/traceability/ledger.md`.
- **Auth note (ADR-012):** Web uses cookie `__Host-ga_session` + CSRF `X-CSRF-Token`. Mobile (future, out of scope) may use `Authorization: Bearer` without changing business logic.

---

## Epic 1 — Access (FEAT-001, FEAT-002, FEAT-003)

**Tasks:** TASK-004, TASK-005, TASK-006, TASK-017, TASK-018, TASK-027, TASK-028  
**Wave:** S1 – Access and catalogue

### TASK-004 — Authentication API (Login, Logout, Sessions, CSRF, Language)
**Basis:** ADR-005, ADR-012, FEAT-001, FEAT-017  
**Estimate:** AI 8.5 h · Human 2.5 h · Total 11.0 h  
**Dependencies:** TASK-003

**Sub-tasks:**
1. Implement `POST /auth/login` — username trim/lowercase lookup, case-sensitive password, Argon2id verify (19 MiB, 2 iterations, parallelism 1, unique salt), dummy verify for unknown usernames, generic `401 INVALID_CREDENTIALS`, per-IP limit 10/min → `429`, lockout 5 failures → 15 min → `423 ACCOUNT_LOCKED` with `retryAfterSeconds`.
2. Implement `POST /auth/logout` — delete current session, clear `__Host-ga_session` cookie, require `X-CSRF-Token`.
3. Implement `GET /auth/me` — return identity, role, language, `csrfToken`; session resolution rejects expired/inactive user (fail closed); re-read role/state each request; update `last_seen`.
4. Implement `PUT /auth/language` — persist `users.preferred_lang` (`ar`/`en`), default `ar`.
5. Export helpers: `createSession`, `revokeSession`, `revokeAllUserSessions`, `resolveRequestUser`, `requireRole` (TASK-005 completes guard).
6. Password policy helper in `packages/shared`: 10–128 chars, at least one letter and one digit, case-sensitive, no trimming; reused by TASK-006.
7. Security logs with redaction (no passwords, cookies, CSRF tokens in logs).
8. Unit tests: valid/invalid login, case rules, generic error and timing, lockout/reset, per-IP limit, idle/absolute expiry with fake clock, logout/revocation, deactivated account fail-closed, CSRF missing/wrong, language save.

### TASK-005 — Role-Based Access Control (RBAC)
**Basis:** FEAT-002, RULE-001, RULE-002, RULE-023, RULE-024, RULE-027  
**Dependencies:** TASK-004

**Sub-tasks:**
1. Declare required roles for every route in code and in OpenAPI `x-roles`; CI enumerates routes and fails if undeclared.
2. Request pipeline: resolve session → load current user role/state → reject unauthenticated (`401`) → reject inactive sessions (fail closed) → reject Viewer on Admin-only route (`403 FORBIDDEN`) → execute.
3. Viewer read-only enforcement: Viewer receives `403` on every write/admin endpoint.
4. Missing or archived assets return `404 ASSET_NOT_FOUND` for all roles (no existence leak).
5. Role changes apply on the user's next request.

### TASK-006 — User Management (Admin CRUD, no delete)
**Basis:** FEAT-003, RULE-001, RULE-003, RULE-023, RULE-026  
**Dependencies:** TASK-004, TASK-005

**Sub-tasks:**
1. `GET /users` — list/search users by name or username, with role and state filters, pagination 25/50/100.
2. `POST /users` — create user with name, unique username (case-insensitive), role, Admin-set initial password (policy-checked).
3. `PATCH /users/{id}` — update name, username, role, or state; deactivation ends all sessions and blocks login; last active Admin cannot be deactivated/demoted; Admin cannot deactivate self or change own role.
4. `POST /users/{id}/password` — Admin sets/resets password; clears lockout; ends all user sessions; resetting own password ends actor's session.
5. No self-registration, no email login, no forced password change at first login.

### TASK-017 — App Shell and Navigation (SCR-003)
**Basis:** FEAT-001, FEAT-002, FEAT-017, FEAT-018  
**Dependencies:** TASK-004

**Sub-tasks:**
1. Desktop: top bar with product name, links Map · Assets · Dashboard · Administration (menu: Categories, Users), language switch, user menu (name, role, Sign out).
2. Phone: compact header (title, language, user) + bottom tab bar Map · Assets · Dashboard · More; floating "+" for Admin on Map/Assets; More shows Categories* / Users* and Sign out.
3. Viewer never sees Administration entries or write controls.
4. Language switch flips direction and text in place without reloading data or losing form input.
5. Offline banner ("No connection – changes are not saved").

### TASK-018 — Login Screen UI (SCR-001)
**Basis:** FEAT-001, FEAT-017  
**Dependencies:** TASK-004

**Sub-tasks:**
1. Centred card (desktop), full width (phone), language switch top corner, product name.
2. Fields: username, password (show/hide), Sign in button.
3. No self-registration link and no "forgot password" link.
4. States: default · submitting (button disabled + spinner) · error (single generic message, fields kept except password) · too many attempts (lock message with remaining minutes) · already signed in (redirect to requested URL or Map).
5. AR/EN and RTL/LTR support.

### TASK-027 — Categories List and Form UI (SCR-011)
**Basis:** FEAT-004  
**Dependencies:** TASK-007

**Sub-tasks:**
1. List: Arabic name, English name, assets count (including archived), state (active/inactive), actions Edit / Deactivate-Activate / Delete.
2. Form: Arabic name* (≤80), English name* (≤80), no code field, no subcategories.
3. Messages: duplicate Arabic/English name (names the duplicated field); delete refused for used category with Deactivate instead action.
4. Viewer: no access to this screen; category names read-only elsewhere.

### TASK-028 — Users List and Form UI (SCR-012)
**Basis:** FEAT-002, FEAT-003  
**Dependencies:** TASK-006

**Sub-tasks:**
1. List: name, username, role, state, last sign-in, search by name/username.
2. Form (create): name*, username* (unique, case-insensitive), role* (Admin/Viewer), initial password* (Admin sets; generate button; show/hide; shown once).
3. Edit: name, username, role, state toggle; Reset password action.
4. Messages: duplicate username (case-insensitive); last active Admin cannot be deactivated/demoted; Admin cannot deactivate self or change own role; resetting password ends sessions and clears lockout.
5. Deactivation never deletes; can be reversed by reactivating.

---

## Epic 2 — Categories (FEAT-004)

**Tasks:** TASK-007  
**Wave:** S1 – Access and catalogue

### TASK-007 — Categories API (Bilingual names, no code, flat list)
**Basis:** FEAT-004, RULE-013, RULE-014, RULE-019  
**Dependencies:** TASK-003

**Sub-tasks:**
1. `GET /categories` — list all categories (active and inactive); `assetCount` includes archived assets (explains delete blocking).
2. `POST /categories` — create category with Arabic name* and English name* (1–80 chars each, unique per language).
3. `PATCH /categories/{id}` — edit names or active/inactive state.
4. `DELETE /categories/{id}` — refuse with `409 CATEGORY_IN_USE` if any asset (archived included) references it; deactivate instead.
5. Unique validation per language (Arabic unique among Arabic, English unique among English).
6. Inactive category not offered for new assets or re-categorisation; existing assets keep it.

---

## Epic 3 — Assets (FEAT-005, FEAT-006, FEAT-007, FEAT-009)

**Tasks:** TASK-008, TASK-009, TASK-010, TASK-011, TASK-014, TASK-016, TASK-022, TASK-023, TASK-024, TASK-025, TASK-026  
**Wave:** S2 – Assets core

### TASK-008 — Image Pipeline (Staged upload, validation, re-encode, S3)
**Basis:** FEAT-005 AC4, FEAT-006 AC6, NFR-SEC-005  
**Dependencies:** TASK-003

**Sub-tasks:**
1. `POST /uploads/images` (Admin only, multipart, ≤5 MB, one file).
2. Type detected from magic bytes (not filename/Content-Type); only JPEG/PNG accepted; others → `415 IMAGE_TYPE_NOT_ALLOWED`; oversize → `413 IMAGE_TOO_LARGE`.
3. Decode and re-encode with sharp: auto-orient, max 4,000 px long side, JPEG/PNG, quality 85; metadata (including EXIF GPS) stripped; 256 px thumbnail created.
4. Random object keys; files never served statically; staged uploads expire after 1 hour and are cleaned up.
5. Image route checks authentication + active asset via `assets_visible`; returns bytes with `Cache-Control: private, no-store`; archived assets return 404.
6. Failed asset save cleans staged files/rows; replaced/removed images deleted from object storage after commit.

### TASK-009 — Create Asset (Registration)
**Basis:** FEAT-005, FEAT-009, RULE-005, RULE-007, RULE-009, RULE-010  
**Dependencies:** TASK-008, TASK-002

**Sub-tasks:**
1. `POST /assets` — validate fields and Kingdom bounds (`422 OUTSIDE_KINGDOM`).
2. Generate global `GA-00000001`-style number and registration timestamp (read-only for clients), assign version 1, increment global sequence in same transaction.
3. No duplicate-rejection logic; nearby detection is advisory (FEAT-013).
4. Asset number immutable, never reused, unaffected by category change.

### TASK-010 — Update Asset (Edit)
**Basis:** FEAT-006, RULE-007, RULE-010, RULE-029, RULE-031  
**Dependencies:** TASK-009

**Sub-tasks:**
1. `PATCH /assets/{id}` — require `version`; stale version → `409 ASSET_VERSION_CONFLICT` (no silent overwrite).
2. Number, registration date, created stamps cannot be changed; category change keeps the number.
3. Changing status or location replaces current value; writes no history.
4. Validate field limits and Kingdom bounds.
5. Old location replaced without history.

### TASK-011 — Archive Asset (Soft Delete)
**Basis:** FEAT-007, RULE-005, RULE-011  
**Dependencies:** TASK-009

**Sub-tasks:**
1. `DELETE /assets/{id}` (archive) — set `archived_at` / `archived_by`; asset disappears from list, map, search, dashboard, nearby detection; normal reads return 404.
2. No restore endpoint; number remains reserved.
3. Category FK includes archived rows, blocking category deletion.

### TASK-014 — Nearby Detection API
**Basis:** FEAT-013, RULE-015  
**Dependencies:** TASK-009

**Sub-tasks:**
1. `GET /assets/nearby` — Admin-only pre-save advisory check.
2. Uses `settings.nearby_radius_m` (default 10 m, inclusive).
3. Compares only assets in given `categoryId`, excludes archived rows and `excludeId`, returns up to 10 plus `more`.
4. Never blocks saving; warning only with explicit confirmation tick.

### TASK-016 — Config API (Settings and Map Style)
**Basis:** FEAT-010, FEAT-012, FEAT-013  
**Dependencies:** TASK-003

**Sub-tasks:**
1. `GET /config` — values from `settings` and environment (`MAP_PROVIDER`, `MAP_STYLE_URL`, `MAP_ATTRIBUTION`).
2. Allowed map providers: `osm` (local/demo default) and `esri-hybrid`; no paid service or key returned.
3. Settings: `nearby_radius_m=10`, `name_max_length=100`, `notes_max_length=1000`, `image_max_bytes=5242880`, `session_idle_minutes=30`, `session_absolute_minutes=720`, `lock_after_failures=5`, `lock_minutes=15`, Kingdom bounds, map config.
4. Settings cache refresh 60 s.

### TASK-022 — Asset Form UI (Register/Edit) (SCR-007)
**Basis:** FEAT-005, FEAT-006, FEAT-012, FEAT-017, FEAT-018  
**Dependencies:** TASK-008, TASK-009, TASK-010, TASK-014

**Sub-tasks:**
1. Desktop: two columns (fields left, location map right); Phone: single column (Location → Name → Category → Status → Photo → Notes → Save).
2. Fields: Asset number (read-only), Registration date (read-only), Name* (≤100), Category* (active only), Status* (Good pre-selected), Location* (mandatory pin), Photo (optional, JPG/PNG ≤5 MB), Notes (optional, ≤1000).
3. Inline validation after first blur and on save; first invalid field focused.
4. Pin outside Saudi Arabia shows error and blocks save.
5. Save triggers nearby check (SCR-008) when location or category set/changed.
6. Edit: existing number/date stay read-only; category change keeps number (RULE-029).
7. Stale version banner with Reload (no silent overwrite, RULE-031).
8. AR/EN, mobile touch targets 44×44 px.

### TASK-023 — Location Picker UI (Map and GPS) (SCR-007 part)
**Basis:** FEAT-012, RULE-010  
**Dependencies:** TASK-016

**Sub-tasks:**
1. Click/tap map to place/move single pin; show lat/lng (WGS84, 6 decimals).
2. Drag pin to update coordinates.
3. Tap "Use my location" — browser permission; pin placed at device position; map centres; Admin can adjust.
4. Permission denied/no position → message explains; manual placement still works.
5. Pin outside Kingdom → rejected with clear error, cannot save.
6. No pin placed → form rejected on save.
7. Location chosen → FEAT-013 evaluates nearby assets.

### TASK-024 — Archive Confirmation Dialog UI (SCR-009)
**Basis:** FEAT-007  
**Dependencies:** TASK-011

**Sub-tasks:**
1. Dialog: "Archive asset {number} – {name}?" with explanation (hidden from map/list/search/dashboard/nearby; cannot be restored; number never reused).
2. Actions: Archive asset (destructive) and Cancel.

### TASK-025 — Nearby Assets Warning UI (SCR-008)
**Basis:** FEAT-013, FEAT-012  
**Dependencies:** TASK-014, TASK-023

**Sub-tasks:**
1. Title: "Assets of the same category already exist within 10 m".
2. List: matching non-archived same-category assets (number, name, category + status chip, distance in metres); matches highlighted on form map.
3. Actions: View per item (opens asset without losing form data), Cancel – adjust location, Continue anyway (requires confirmation tick).
4. States: one match · many matches (scroll, max 10 shown with "+n more") · hidden when none.

### TASK-026 — Asset Details UI (SCR-006)
**Basis:** FEAT-009, FEAT-006, FEAT-007  
**Dependencies:** TASK-009, TASK-010, TASK-011

**Sub-tasks:**
1. Content: header with asset number and status chip; image (or placeholder); name; category (interface language); status label; location (WGS84 6 decimals + small static map); notes (visible to all permitted users); registration date (Gregorian DD/MM/YYYY, Riyadh time); created-by/at and updated-by/at.
2. No entity reference, no status history, no location history.
3. Edit and Archive buttons for Admin only; not for Viewer.
4. Name and notes use `dir="auto"`; labels/category/status follow interface language.
5. States: loading · loaded · not found/archived (→ SCR-014, no restore banner).

---

## Epic 4 — Search & List (FEAT-014, FEAT-015)

**Tasks:** TASK-012  
**Wave:** S3 – Map and search

### TASK-012 — Assets List, Search, Filter, Sort, Paging API
**Basis:** FEAT-014, FEAT-015, RULE-021, RULE-022  
**Dependencies:** TASK-009

**Sub-tasks:**
1. `GET /assets` with shared query parser/filter builder (reusable by TASK-013 map endpoint).
2. Search by asset name or number only (Arabic/Latin normalisation; notes never searched); SQL `LIKE` with escaped `%`/`_`; GIN trigram indexes.
3. Filters: category IDs (`IN`), status (`IN`), date range on `registered_at` (Asia/Riyadh, inclusive); all combined with AND; archived excluded via `assets_visible`.
4. Sort whitelist: `registeredAt_desc` (default), `registeredAt_asc`, number/name/category/status asc/desc; stable tie-breaker; category sort uses request user's `preferred_lang`.
5. Pagination: page ≥1, pageSize 25|50|100, default 25; count query with same filters; response `{items, page, pageSize, total, totalPages}`; page beyond end returns empty items (200).
6. Parameterised Kysely SQL only; no string concatenation; injection strings escaped.
7. Export `buildAssetFilter(query, ctx)` and compact select for map reuse.
8. Tests: search only name/number (notes excluded), Arabic normalisation, AND filters, inclusive boundaries, sort directions, paging/total, archived excluded, invalid params.

---

## Epic 5 — Map (FEAT-010, FEAT-011, FEAT-012, FEAT-013)

**Tasks:** TASK-013, TASK-019, TASK-020, TASK-021  
**Wave:** S3 – Map and search

### TASK-013 — Compact Map Points API
**Basis:** FEAT-010, FEAT-014, ADR-004  
**Dependencies:** TASK-012

**Sub-tasks:**
1. `GET /map/assets` — same filters as `GET /assets` (no pagination; every matching active asset).
2. Points format: `[id, lng, lat, statusIndex, categoryIndex]`; status/category arrays define indexes.
3. Compact payload budget ≤150 KB gzip @10k assets, ≤750 KB gzip @50k assets.

### TASK-019 — Map Home Screen UI (SCR-004)
**Basis:** FEAT-010, FEAT-011, FEAT-014  
**Dependencies:** TASK-013, TASK-012

**Sub-tasks:**
1. Desktop: left panel (search box, filter chips, result count, list); map fills rest; legend bottom corner; zoom and "locate me" controls; Admin "Add asset" button.
2. Phone: full-screen map; top search bar with filter button; Map ⇄ List switch; tap marker opens bottom card; filter opens full-height sheet.
3. Marker card: number, name, category, status chip, thumbnail, View details, Edit (Admin only).
4. Map rules: status symbology (colour + shape); clusters with count; initial view = Saudi Arabia; legend always visible; attribution always visible.
5. States: loading · results · no results · base map unavailable (Retry message, list still reachable) · filters active.

### TASK-020 — Asset Information on Map Selection (SCR-004 marker card)
**Basis:** FEAT-011  
**Dependencies:** TASK-019

**Sub-tasks:**
1. Marker selected → card shows number, name, category, status, thumbnail, View details link.
2. Cluster selected → map zooms into it.
3. Admin card offers Edit; Viewer card does not.
4. Card changes/closes when another marker selected or map background tapped.

### TASK-021 — Assets List Screen UI (SCR-005)
**Basis:** FEAT-014, FEAT-015  
**Dependencies:** TASK-012

**Sub-tasks:**
1. Desktop: same search/filter bar as map; table columns Number · Name · Category · Status · Registration date; sortable headers; pagination 25/50/100; total count; row opens details.
2. Phone: cards (number, name, category, status chip, date), page buttons.
3. States: loading · results · empty ("No assets yet" with Add asset for Admin) · no match (clear filters).
4. Archived assets never appear.

---

## Epic 6 — Dashboard (FEAT-016)

**Tasks:** TASK-015  
**Wave:** S4 – Dashboard, demo and QA

### TASK-015 — Dashboard API and Screen (SCR-013)
**Basis:** FEAT-016, RULE-024  
**Dependencies:** TASK-009

**Sub-tasks:**
1. `GET /dashboard` — Admin and Viewer; total assets (non-archived only); counts by status (all three, zero-filled); counts by category (active categories at zero plus inactive categories with assets).
2. Archived assets excluded; out-of-service assets included.
3. UI: large Total assets tile; By category bar list (localised name + count + share); By status three tiles with status symbols.
4. Phone: tiles stack; bars full width.
5. States: loading skeleton · loaded · error (retry) · empty system (zeros; Add asset link for Admin).
6. Last refreshed time and Refresh button; each count links to Assets list pre-filtered.

---

## Epic 7 — System Pages, Demo Data, Ops, QA (FEAT-018, FEAT-019, NFR)

**Tasks:** TASK-029, TASK-030, TASK-031, TASK-032  
**Wave:** S4 – Dashboard, demo and QA

### TASK-029 — System Pages UI (SCR-014)
**Basis:** FEAT-001, FEAT-002, FEAT-007, FEAT-009  
**Dependencies:** TASK-004, TASK-005

**Sub-tasks:**
1. Forbidden page: "You don't have permission to view this page" + button to Map.
2. Not found page: missing or archived asset or missing page + button to Map/Assets.
3. Session expired page: redirect to login with message; return to same URL after signing in.

### TASK-030 — Demo Data Seeding (POC Tooling)
**Basis:** FEAT-019  
**Dependencies:** TASK-002, TASK-009

**Sub-tasks:**
1. Seed command creates 3 initial categories, one Admin and one Viewer demo account, ~10,000 synthetic assets inside Saudi Arabia.
2. Statuses distributed (70% good, 20% needs maintenance, 10% out of service); categories mixed; same-category near-duplicate pairs (≤10 m) for FEAT-013 demo.
3. Reset command removes seeded data.
4. Refuses to run on production configuration.
5. No status history created; numbers/dates/metadata follow RULE-005, RULE-009, RULE-018.

### TASK-031 — Deployment, TLS Proxy, Backup/Restore
**Basis:** ADR-010, NFR-HOST-001, NFR-AVAIL-001  
**Dependencies:** TASK-003, TASK-016

**Sub-tasks:**
1. Docker Compose: web (nginx), api (Node/Fastify), PostgreSQL 16 + PostGIS, MinIO.
2. nginx: serves SPA, TLS reverse proxy, CSP/HSTS/security headers, `/api` proxy, body limit 6 MB.
3. Backup: nightly local `pg_dump` + MinIO object copy, 14-day retention, documented restore procedure.
4. One restore drill (clean-volume restore).
5. `APP_ENV=demo` uses generated demo credentials; `APP_ENV=production` refused by seed tool.

### TASK-032 — QA / Verification (Security, Performance, Accessibility, Usability)
**Basis:** NFR-SEC-006, NFR-PERF-001…004, NFR-USA-001/002, NFR-COMP-001  
**Dependencies:** All previous tasks

**Sub-tasks:**
1. Security: role matrix, abuse/fake-clock, upload/EXIF, log redaction, `npm audit` triage, OWASP ZAP baseline, ASVS L1 checklist (TC-119…TC-125).
2. Performance: k6 10k + 50k spot check; Lighthouse/traces; gzip payload budget; map/list parity (TC-114…TC-118).
3. Accessibility: axe-core 12 screens × AR/EN × desktop/phone; keyboard smoke; key parity; RTL visual review (TC-126…TC-133).
4. Bilingual: AR/EN, RTL/LTR on every screen; language retention; dates Gregorian DD/MM/YYYY Riyadh time.
5. Usability/device: 5-user moderated protocol where available; phone Admin register ≤2 min; limitations logged.
6. Consolidate all TR results in `docs/traceability/ledger.md`; traceability check clean before Testing gate.

---

## Wave Summary

| Wave | Tasks | Focus | Exit Check |
|------|-------|-------|------------|
| S0 – Foundations | 001, 002, 003, 031 (start) | Repo, schema, API base, Compose | CI/lint/tests green; migrations apply; Compose boots |
| S1 – Access and catalogue | 004, 005, 006, 007, 017, 018, 027, 028 | Auth/RBAC/users/categories + shell + login | Auth/role tests pass; Viewer has no admin UI |
| S2 – Assets core | 008, 009, 010, 011, 014, 016, 022–026 | Uploads, asset CRUD, nearby, config, forms | Register/edit/archive end-to-end; archived → 404 |
| S3 – Map and search | 012, 013, 019–021 | List/search API, map points, map screens | Map/list parity; clusters; payload budget |
| S4 – Dashboard, demo, QA | 015, 029–032, 031 (complete) | Dashboard, seed, backup, full QA | All active TCs executed; restore drill; traceability clean |

---

## Implementation Rules

- One TASK file at a time; stay in scope; no deviations without a Change Request (CR).
- Test case IDs prefixed (TC-nnn) in every task; update `docs/traceability/ledger.md` with actual commits and test results.
- No secrets/demo passwords in repo or logs.
- No production/paid services; local/demo only via Docker Compose.
- Re-estimate remaining plan at every wave exit if actual effort exceeds estimate by >20%.
