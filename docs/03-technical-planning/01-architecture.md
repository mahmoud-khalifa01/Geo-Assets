# 01 – Architecture

Phase: Technical Planning · Version: 2 (final for the Technical Planning gate) · Date: 2026-12-23
Basis: Analysis v2 (all business questions resolved) and Design v2 with its Design System; decisions in [05-provisional-decisions.md](../01-analysis/05-provisional-decisions.md). This plan is submitted for Project Owner approval; Implementation is not started.

Every significant engineering choice is recorded in an ADR in [adr/](adr/). No decision below is waiting for an unanswered business question. Engineering parameters that A-12 required to be settled here (password policy, session settings, login protection) are finalised in §4 and [03-security-and-compliance.md](03-security-and-compliance.md).

## 1. Decisions closed in Technical Planning

| Topic | Final decision | Where |
|-------|----------------|-------|
| Map and base-map provider (Q-010) | MapLibre GL JS with a configurable style URL and attribution. Local/demo default: OSM raster style; Esri Hybrid supported as an alternative configuration. No paid tile service, API key or contract without prior approval. | ADR-003, TASK-016, TASK-019 |
| Hosting (Q-015) | No production hosting or cloud contracting now. Build and run locally/containerised with Docker Compose for local, test and demo use. Production hosting, Saudi data residency, PDPL/NCA obligations and any cloud service will be a new decision (new ADR) before use with real data. | ADR-010, TASK-031 |
| Authentication (Q-016) | Username + password only. No email login, SSO, Nafath, MFA or self-service password change. An internal `Authenticator` interface keeps a future SSO adapter possible without changing authorisation. | ADR-005, TASK-004 |
| Offline (Q-018) | Online only; connectivity loss shows a banner and blocks saving. | FEAT-018, TASK-017 |
| Audit/history (Q-019) | No business audit-log UI/module, no status history and no location history. Technical `created/updated` stamps and security-event logs only. | ADR-007, TASK-003 |
| Backup (Q-031) | Backup/restore appropriate to a local/POC deployment: DB dump + object-store copy, documented restore procedure and one restore drill. No SLA, HA or cross-region promise. | ADR-010, TASK-031 |
| Security parameters (A-12) | Finalised in §4 and approved as part of this Technical Planning gate. | 03-security-and-compliance.md |
| Numbering (Q-001) | Single global monotonic counter issuing `GA-00000001`-style numbers (8 digits); immutable, never reused, unaffected by category change. The format is an engineering choice, not a business-mandated format. | ADR-008, TASK-002/009 |

## 2. C4 context (level 1)

```mermaid
flowchart LR
  Admin[System Admin<br/>registers/edits/archives assets, manages users and categories]
  Viewer[Viewer<br/>views map, list, details, dashboard]
  Geo[GeoAssets<br/>bilingual map-centred web application]
  Tiles[Base-map tile/style provider<br/>OSM default for local/demo, or Esri Hybrid via configuration]
  Obj[(Local S3-compatible object store<br/>MinIO in Compose)]
  DB[(PostgreSQL + PostGIS)]

  Admin -->|HTTPS, browser| Geo
  Viewer -->|HTTPS, browser| Geo
  Geo -->|tile/style requests + attribution| Tiles
  Geo -->|private image objects| Obj
  Geo -->|SQL| DB
```

No identity provider, email/SMS provider, payment service, external analytics, production hosting or paid map API is in the current scope.

## 3. C4 containers (level 2)

```mermaid
flowchart TB
  subgraph Browser[User browser — desktop or phone]
    SPA[React + TypeScript SPA<br/>MapLibre GL JS, i18next, TanStack Query]
  end
  subgraph Runtime[Docker Compose — local / test / demo only]
    Web[web container: nginx<br/>serves SPA, TLS reverse proxy, security headers, /api proxy]
    API[api container: Node.js + Fastify<br/>REST, session auth, RBAC, domain services]
    PG[(postgres container<br/>PostgreSQL 16 + PostGIS)]
    MinIO[(minio container<br/>S3-compatible image storage)]
    Backup[backup script/volume<br/>pg_dump + object copy]
  end
  Tiles[Map tile/style host from configuration]

  SPA -->|HTTPS /api/v1, cookie + X-CSRF-Token| Web
  Web -->|HTTP internal network| API
  API -->|SQL, PostGIS| PG
  API -->|S3 API, private keys| MinIO
  SPA -->|style/tiles + attribution| Tiles
  PG -.-> Backup
  MinIO -.-> Backup
```

- **web** (`apps/web`): Vite build served by nginx. nginx terminates TLS for any shared demo environment, sets CSP/HSTS/security headers, limits request body (6 MB, so the 5 MB image is checked in the API as well), proxies `/api` to `api`. No cloud CDN in scope.
- **api** (`apps/api`): Fastify, zod validation, Kysely SQL queries, pino logs, OpenAPI-validated routes. Stateless except for sessions in PostgreSQL; all state lives in PostgreSQL/MinIO.
- **postgres**: PostgreSQL 16 with PostGIS and `pg_trgm`; plain SQL migrations; schema in [02-data-physical.md](02-data-physical.md).
- **minio**: S3-compatible bucket for one optional image per asset; private keys, served only through authorised API routes.
- **backup**: local scripts and documented restore; no managed backup service or SLA.
- **CI**: lint, typecheck, unit/API/E2E tests, image builds, OpenAPI lint, dependency/licence checks, baseline security scan. No deployment to production.

## 4. Final engineering parameters

### 4.1 Authentication and sessions (TASK-004, ADR-005)

| Parameter | Final value |
|-----------|-------------|
| Username matching | Unique, stored/compared case-insensitively; trimmed |
| Password matching | Case-sensitive |
| Password policy | 10–128 characters, at least one letter and one digit; no forced expiry, no forced first-login change, no self-service change |
| Password storage | Argon2id, 19 MiB memory, 2 iterations, parallelism 1 (tuned around 100 ms on target hardware), unique salt; dummy-hash verification for unknown usernames gives equal timing |
| Account lockout | 5 consecutive failed logins → locked for 15 minutes; lock cleared on success or Admin password reset |
| Per-IP limit on login | 10 requests/minute; generic `401 INVALID_CREDENTIALS` for wrong username, wrong password and deactivated account |
| Sessions | Random 256-bit ID; only its hash stored; cookie `__Host-ga_session` (`HttpOnly; Secure; SameSite=Lax; Path=/`); CSRF token returned by `/auth/me` and sent in `X-CSRF-Token` on non-GET requests |
| Timeouts | Idle 30 minutes; absolute 12 hours |
| Revocation | Logout ends current session; Admin deactivation and Admin password reset end all of that user's sessions immediately; role/state re-read each request |
| Lockout response | `423 ACCOUNT_LOCKED` with `retryAfterSeconds`; never reveals whether a username exists |
| User administration | Create with username, name, role and Admin-set initial password; reset password; edit name/role/state; last active Admin cannot be deactivated/demoted; Admin cannot deactivate self or change own role |
| Future SSO/Nafath/MFA | Not built; `Authenticator` interface is an extension point only |

### 4.2 Assets, files and map

| Topic | Final value |
|-------|-------------|
| Asset identity | Global sequence row updated in the same transaction; format `GA-` + 8 zero-padded digits (e.g. `GA-00000001`); unique index includes archived rows; number never changes, including on category change |
| Archive | `archived_at` / `archived_by`; `assets_visible` view excludes archived rows; archived rows are `404` on normal reads for all roles; no restore endpoint, deleted list or deleted-assets screen; category FK includes archived rows, blocking category deletion |
| Field limits | Asset name 1–100 characters; notes ≤ 1,000 characters (not searched); category Arabic and English names each 1–80 characters, unique per language, both required |
| Location | WGS84 `geography(Point,4326)`; must be inside Saudi Arabia (server and client validation, `OUTSIDE_KINGDOM`); old location replaced without history |
| Image | One optional image per asset; JPG/PNG, ≤ 5 MB; re-encoded with metadata (including EXIF GPS) stripped; 256 px thumbnail; staged upload then attached or cleaned up |
| Nearby detection | Same category only, active assets only, excluding the edited asset; inclusive radius default 10 m from `settings`; runs at registration and when location or category changes; warning only with explicit confirmation tick; never blocks save |
| Map | MapLibre GL JS; initial frame Saudi Arabia; status shown by colour + shape + glyph; configurable style URL/attribution via `/config`; OSM default for local/demo, Esri Hybrid alternative; no paid provider without approval |
| Dashboard | GET `/dashboard` for Admin and Viewer; counts from active assets only; active categories shown even at zero plus inactive categories with assets; zero-filled statuses |
| Search | Name or asset number only (normalised Arabic/Latin text); not notes |
| Settings | `nearby_radius_m=10`, `name_max_length=100`, `notes_max_length=1000`, `image_max_bytes=5242880`, `session_idle_minutes=30`, `session_absolute_minutes=720`, `lock_after_failures=5`, `lock_minutes=15`, Kingdom bounds and map config; settings cache refresh 60 s |

### 4.3 Error handling and technical logging

- Errors use `application/problem+json` with a stable `code` and optional `fields` map; UI maps codes to bilingual messages.
- Technical logs redact passwords, cookies, authorization and CSRF values; security events (login success/failure/lockout, user create, role/state change, password reset, archive asset, category deletion) are logged. There is no business audit UI or audit table.
- No status-history, location-history, entity-reference, category-code, restore or deleted-list data structures exist in the architecture.

## 5. Component responsibilities (API)

| Component | Responsibility | Tasks |
|-----------|----------------|-------|
| Auth/session | Login with username/password, session create/read/revoke, CSRF, lockout, language preference; transport-independent per ADR-012 | TASK-004 |
| RBAC | Route role declarations, authenticated viewer/admin guards, re-read role/state, active-only visibility | TASK-005 |
| Users | Admin CRUD (no delete), role/state rules, last-Admin/self protections, password set/reset | TASK-006 |
| Categories | Bilingual names, no code, flat list, state, delete blocked when used including archived | TASK-007 |
| Image pipeline | Staged upload, magic-byte/type/size validation, sharp re-encode, S3 adapter | TASK-008 |
| Assets | Create/read/update/archive, validation incl. Kingdom bounds, version concurrency, number assignment, no history | TASK-009/010/011 |
| Search/query | Shared parser for list and map, name/number search, filters, sort, pagination | TASK-012 |
| Map points | Compact point list from shared filter parser | TASK-013 |
| Nearby | Same-category active assets within configured radius, excluding edited id | TASK-014 |
| Dashboard | Active-asset total, category/status counts for both roles | TASK-015 |
| Config | Settings and map style/attribution/bounds for the client; CSP connect/img hosts | TASK-016 |

## 6. Deployment model and boundaries

- **Local/test/demo only.** `docker compose up` runs web, api, PostgreSQL/PostGIS and MinIO. `APP_ENV=demo` uses generated demo credentials and demo data; `APP_ENV=production` is rejected by the seed tool and is not a supported deployment target in this scope.
- No cloud account, domain, managed database, CDN or paid map service is procured. Any shared demo environment is internal, uses TLS and is torn down or isolated after review; no real personal data is entered.
- **Future production:** a new ADR must decide hosting region (Saudi data residency), PDPL/NCA controls, SSO/Nafath/MFA, backups/SLA, secrets management and map-provider licensing. The current API/DB/storage boundaries and configuration are designed so that decision does not require rewriting the domain model.

## 7. Quality and NFR approach

NFR methods and targets are in [04-nfr-plan.md](04-nfr-plan.md); test IDs and exit criteria in [quality-matrix.md](quality-matrix.md); risks in [risks.md](risks.md). The execution approach separating AI-assisted work, human review/QA and parallel streams is in [05-execution-plan.md](05-execution-plan.md).

Baseline performance design: indexed queries and compact map payload at 10,000 assets (design point 50,000), 50 user accounts (not a concurrency target), gzip, client-side clustering without per-marker DOM nodes, and a documented load profile in the test plan.
