# 01 – Architecture

Phase: Technical Planning · Version: draft 1 · Date: 2026-12-19
Basis: Analysis draft 1 and Design draft 1, both **provisional**. Technical Planning was started on the owner's instruction before the Design gate was approved; everything here is provisional and at risk of rework.

Technology choices below are **proposals for the team lead** (the brief names no stack). Each is recorded as an ADR in [adr/](adr/) with options and consequences. Where a choice depends on an unanswered business question, the ADR says so and the design keeps that choice **replaceable** instead of guessing.

## 1. Decisions that cannot be closed yet

| Open question | What it blocks | How the architecture stays safe meanwhile |
|---------------|----------------|-------------------------------------------|
| **Q-010** map provider | Base map source, cost, licence | MapLibre GL JS takes a style/tile URL from server config (ADR-003). Switching OSM-based ⇄ Google ⇄ ArcGIS-compatible sources is a config + attribution change, not a code change (Google tiles would need their own SDK – flagged as a risk) |
| **Q-015** hosting / residency | Cloud region, managed services allowed | Everything runs in containers with S3-compatible storage and PostgreSQL – available in any provider, incl. KSA regions (ADR-010). POC runs on any cloud with **no real data** |
| **Q-016** SSO / Nafath | Login method | Auth sits behind an `Authenticator` interface; password login now, OIDC adapter later (ADR-005) |
| **Q-018** offline | Client architecture | Online-only SPA. Offline would need a different data layer; flagged in risks |
| **Q-031** availability/backup | SLA, DR design | POC: daily DB + image backup. Production targets decided later |

## 2. C4 level 1 – System context

```mermaid
flowchart LR
  admin([System Admin]) -->|browser| ga[GeoAssets web application]
  viewer([Viewer]) -->|browser| ga
  ga -->|map tiles / style| tiles[(Base-map provider<br/>TBD – Q-010)]
  ga -.->|later| idp[(SSO / Nafath<br/>TBD – Q-016)]
  browser[(Browser Geolocation API)] --- admin
```

## 3. C4 level 2 – Containers

```mermaid
flowchart TB
  subgraph Browser
    spa[Web SPA<br/>React + TypeScript<br/>MapLibre GL, i18next]
  end
  subgraph Server["Server (containers)"]
    proxy[Reverse proxy<br/>TLS, static files, gzip, security headers]
    api[API service<br/>Node.js + TypeScript, REST/JSON]
    db[(PostgreSQL + PostGIS)]
    obj[(S3-compatible object storage<br/>images + thumbnails)]
  end
  spa -->|HTTPS| proxy
  proxy --> api
  api --> db
  api --> obj
  spa -->|tiles| tiles[(Base-map provider)]
```

| Container | Responsibility | Technology (proposed) |
|-----------|----------------|-----------------------|
| Web SPA | All screens SCR-001…014, bilingual RTL/LTR, map, forms | React 18, TypeScript, Vite, MapLibre GL JS, i18next, TanStack Query, React Router |
| Reverse proxy | TLS termination, serves SPA bundle, proxies `/api`, caching headers, security headers | nginx (or cloud load balancer + CDN) |
| API service | Authentication, authorisation, business rules, validation, persistence, images, search, dashboard | Node.js 22, TypeScript, Fastify, zod, Kysely (SQL query builder), pino |
| Database | Relational data + spatial queries | PostgreSQL 16 + PostGIS 3, extensions `pg_trgm` |
| Object storage | Original-normalised images and thumbnails | S3-compatible (MinIO locally; cloud bucket in POC/prod) |

## 4. API service – components

```mermaid
flowchart LR
  routes[HTTP routes + schemas] --> sec[Security: session, CSRF, rate limit, RBAC]
  sec --> svc
  subgraph svc[Domain services]
    auth[AuthService]
    users[UserService]
    cats[CategoryService]
    assets[AssetService<br/>numbering, history, version]
    img[ImageService]
    search[SearchService<br/>list, map points, nearby]
    dash[DashboardService]
    cfg[ConfigService]
  end
  svc --> repo[Repositories - SQL]
  repo --> db[(PostgreSQL/PostGIS)]
  img --> store[StorageAdapter - S3]
```

Principles: business rules live only in domain services (RULE-nnn referenced in code comments); routes are thin; every route declares its allowed roles; services never trust the client.

## 5. Key design decisions (summary – details in ADRs)

| ADR | Decision |
|-----|----------|
| [ADR-001](adr/ADR-001.md) | TypeScript end to end: React SPA + Node API in one monorepo with shared validation schemas |
| [ADR-002](adr/ADR-002.md) | PostgreSQL + PostGIS; location stored as `geography(Point,4326)` with GiST index |
| [ADR-003](adr/ADR-003.md) | MapLibre GL JS; base map defined by configurable style/tile URL (provider-neutral) |
| [ADR-004](adr/ADR-004.md) | Map data = compact point list endpoint + client-side clustering (≤ 50k assets); vector tiles as later upgrade |
| [ADR-005](adr/ADR-005.md) | Server-side sessions in HttpOnly cookies, Argon2id, CSRF protection; `Authenticator` interface for later OIDC |
| [ADR-006](adr/ADR-006.md) | Staged image upload → re-encode (strips EXIF) → S3-compatible storage with thumbnails; authenticated access |
| [ADR-007](adr/ADR-007.md) | Soft delete via `deleted_at`, immutable `status_history`, optimistic locking with `version` |
| [ADR-008](adr/ADR-008.md) | Asset numbers from a per-category counter updated in the same transaction (never reused) |
| [ADR-009](adr/ADR-009.md) | i18n: i18next, logical CSS properties, `dir` on root, API returns error codes not text |
| [ADR-010](adr/ADR-010.md) | Containerised, cloud-agnostic deployment; region decided by Q-015 |
| [ADR-011](adr/ADR-011.md) | REST + OpenAPI 3.1 contract; problem+json errors with stable codes |

## 6. Cross-cutting rules

- **Errors:** RFC 9457 `application/problem+json` with `code` (stable, e.g. `ASSET_VERSION_CONFLICT`), `fields` for validation. The SPA maps `code` to AR/EN text (ui rules microcopy).
- **Time:** stored UTC (`timestamptz`), shown in `Asia/Riyadh`, Gregorian (Q-033).
- **IDs:** internal UUIDv7 primary keys; the human **asset number** is a separate unique column.
- **Settings:** nearby radius, upload limits, session timeout, lockout, Kingdom bounds come from a `settings` table with env override (NFR-MAINT-001); exposed read-only to the SPA through `GET /config`.
- **Logging:** structured JSON (pino), request id, no passwords/tokens/PII beyond user id; security events (login failure, lockout, role change, delete) logged.
- **Config & secrets:** environment variables / secret store; none in the repo.
- **Pagination:** page/pageSize for lists (max 100); map endpoint is unpaged but compact.
- **Caching:** static assets immutable-hashed; API responses `no-store` except `/config` and images (private, short cache).
- **Environments:** `local` (docker compose), `poc` (any cloud, demo data only), `prod` (decided by Q-015). The seed tool refuses to run when `APP_ENV=prod` (FEAT-019 AC4).

## 7. Performance approach (NFR-PERF/CAP)

| Concern | Approach |
|---------|----------|
| Map with 10,000 assets | `GET /map/assets` returns `[id, lng, lat, statusCode, categoryId]` arrays (~35 bytes/asset → ~350 KB, ~100 KB gzip); clustering in the browser (MapLibre GeoJSON source `cluster:true`); details fetched on select. Growth path: server-side vector tiles (ST_AsMVT) if > 50k |
| List/search | Indexed filters; normalised search columns with trigram GIN index; keyset or offset pagination (offset fine at 10k) |
| Nearby | `ST_DWithin(location, point, 10)` on `geography` with GiST index: sub-10 ms at 10k |
| Dashboard | Three `GROUP BY` counts over indexed columns, ignoring deleted rows |
| Images | Thumbnails 256 px for cards/popups; originals only on details; `Cache-Control: private, max-age=3600` |

## 8. Deployment view

`docker compose` for local; the same images run in the POC environment (single VM or managed container service) behind TLS. CI builds images, runs tests, publishes to a registry. Details and backup/rollback in TASK-031.
