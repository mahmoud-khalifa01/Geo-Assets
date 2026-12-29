# TASK-031 – Local/demo deployment, TLS proxy, backups and restore drill

**Type:** Ops / Enabler · **Wave:** S0 – Foundations · **Status:** In progress — implementation complete; restore drill on Docker pending; pending human review · **Date:** 2026-12-23 (updated 2026-12-29)
**Estimate:** AI 5.0 h · Human review/QA 2.0 h · Total 7.0 h
**Dependencies:** TASK-001, TASK-002, TASK-003, TASK-016 (CSP/map hosts), TASK-030
**Basis:** ADR-010, ADR-006, [../03-security-and-compliance.md](../03-security-and-compliance.md), NFR-SEC-001, NFR-AVAIL-001, NFR-HOST-001, NFR-MAINT-001

## Scope
- Docker Compose stack for local/test/demo only: PostGIS/PostgreSQL, MinIO, API, built web SPA served through reverse proxy, persistent volumes and healthchecks.
- TLS-terminating reverse proxy with request/response controls (Secure cookie, HSTS, CSP, compression, upload cap, timeouts), security headers and map-provider host policy.
- Local backup and restore scripts: PostgreSQL `pg_dump` plus MinIO copy, 14-day retention, checksum, and a documented/performed restore drill.
- No production hosting, cloud deployment/contract, paid map service, domain certificates or secrets in repo.

## Technical specification
- **Compose services:** `db` (PostGIS image, password from env, named volume, healthcheck), `minio` (private bucket created on first run, console not exposed by default, persistent volume), `api` (migration/bootstrap entrypoint or init job, `/health` healthcheck), `web` (built static assets + proxy config; `/api/v1` proxy to API; same-origin cookies). Use env vars with no real secrets; `.env.example` lists local/demo/test values; app refuses/doesn't include production profile. `APP_ENV` restricted to allowed local/demo/test; no CI deploy job/cloud credentials.
- **Proxy/TLS:** local self-signed/development CA certificate via a documented `mkcert`-style script or generated certs (not committed), with HTTP redirecting to HTTPS; TLS 1.2+; HSTS local; `Content-Security-Policy` with `default-src 'self'`, map tile/connect/image hosts allowlisted per configured provider (OSM default / Esri Hybrid alternative), no unsafe-inline/eval if the build permits; `X-Content-Type-Options`, `Referrer-Policy`, frame-ancestors; gzip/brotli compression for JSON/HTML/JS (map payload budget measured over TLS proxy); request body limit aligned to 5 MB upload (+multipart overhead) → 413 from API; proxy timeouts; cache headers no-store for authenticated API and index, hashed static assets cacheable; per-IP login throttling 10/min per IP in API from TASK-004.
- **Cookies:** `__Host-ga_session` Secure requires HTTPS local; verify browser accepts through proxy (localhost self-signed trust instructions).
- **Backups (`ops/backup`):** create timestamped folder under configurable local path (not cloud); `pg_dump` custom/plain format from `db` container; copy MinIO bucket/objects (using `mc`/mounted volume) into same snapshot; verify non-empty/checksum manifest; retain last 14 daily snapshots and prune older automatically; no real/cloud offsite; schedule documented (host cron/Task Scheduler manual for demo). Scripts fail loudly and do not delete on partial backup.
- **Restore (`ops/restore`):** requires confirmation and empty or backed-up target volumes; restore DB dump and media copy into clean local volumes, run migrations sanity check, restart stack, smoke test (login demo Admin, map/list asset counts/images, categories). Produce written evidence in ledger (date, snapshot name, counts/checks, operator). RPO/RTO context: manual local demo backups; no HA; local single-host risk documented in risk register; production backup/hosting is a future ADR.
- **Accessibility of operations:** runbook with prerequisites (Docker, Node), commands, teardown; synthetic/demo data only. No production workload accepted.

## Traceability
- **Features:** supporting FEAT-001 (Secure session delivery), FEAT-010 (map host/CSP), FEAT-019 (demo stack/seed runs here)
- **Acceptance criteria implemented:** none directly (infrastructure/NFR enabler)
- **Rules/NFRs:** NFR-SEC-001, 005 (proxy limit), 006, 008; NFR-AVAIL-001; NFR-HOST-001; NFR-MAINT-001; ADR-006, ADR-010
- **Screens:** all 12 active screens served via proxy (smoke)
- **Planned tests:** TC-119, TC-126, TC-131, TC-132, TC-133
- **Code paths:** `docker-compose.yml`, `compose/*`, `deploy/proxy/*`, `ops/backup*`, `ops/restore*`, `docs/runbooks/local-operations.md`

## Definition of Done
- [ ] `docker compose up` from clean checkout on documented OS reaches healthy db/minio/api/web over HTTPS; login/map/list smoke works with demo seed; seeded data is image-less and synthetic.
- [ ] TLS/security headers/CSP allow only configured map hosts, compression and upload cap verified; no production profile/cloud deploy/secrets committed.
- [ ] Backup snapshot includes DB + MinIO objects, checksum verified and 14-day pruning tested; partial failure does not prune.
- [ ] Restore drill performed into clean volumes with counts/smoke evidence recorded; runbook complete; known local-only limitations recorded.
- [ ] Traceability/ledger updated; human review sign-off; commit `TASK-031: ...`.
