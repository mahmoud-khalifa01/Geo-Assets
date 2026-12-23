# 04 – Non-Functional Plan

Phase: Technical Planning · Version: 2 (final for the Technical Planning gate) · Date: 2026-12-23
How each NFR in [../01-analysis/04-nfr.md](../01-analysis/04-nfr.md) is met and measured. NFR IDs are mapped to tests TC-114…TC-133 in [quality-matrix.md](quality-matrix.md). Targets marked "proposed" in Analysis are engineering validation targets for the POC, not contractual production SLAs.

## 1. Documented test conditions

- **Server:** 4 vCPU, 8 GB RAM, Docker Compose (web, api, PostgreSQL/PostGIS, MinIO) on one local machine.
- **Dataset:** 10,000 synthetic assets (TASK-030), 3+ categories, 70/20/10 status split, 50 synthetic user accounts. 50 accounts are not a concurrency target.
- **Desktop client:** recent Chromium, 1280×800 or larger, 20 Mbps / 40 ms RTT for page/search measurements.
- **Mobile diagnostics:** Chromium device emulation 390×844 and 360×800, 4G profile (9 Mbps, 170 ms RTT, 4× CPU throttle); used for usability and responsiveness checks.
- **Load tool:** k6 with authenticated session tokens; mixed read profile (list, search, map, dashboard) at 20 virtual users for 5 minutes; login rate-limit tests use separate IP/account buckets.
- **Measurement:** p95 latency unless stated, error rate < 1%, no 5xx, gzip enabled.

## 2. NFR plan

| NFR | How it is met | How it is measured | Task | Test |
|-----|---------------|--------------------|------|------|
| NFR-CAP-001 | Indexed schema, compact map payload, stateless API behind local proxy; horizontal scale path remains open; volume is not a hard maximum | Seed 10,000 assets + 50 accounts; run documented 20-VU read profile 5 min with p95 within PERF targets and <1% errors; spot check 50,000 assets on list/map/search | TASK-030, TASK-032 | TC-114 |
| NFR-PERF-001 | Gzip, compact map JSON, MapLibre WebGL layers, client clustering, no per-marker DOM nodes; image thumbnails; local assets | Lighthouse/trace on desktop: map first interactive ≤ 3 s under documented conditions at 10,000 assets; record phone 4G diagnostic; no long main-thread block > 50 ms warning without explanation | TASK-013, TASK-017, TASK-019, TASK-032 | TC-115 |
| NFR-PERF-002 | GIN trigram on `name_norm`/`number`, btree filters, page size ≤ 100, shared filter SQL | k6 + Playwright timing at 10,000 assets: UI search/filter result ≤ 2 s p95; API list/search p95 ≤ 1 s | TASK-012, TASK-020, TASK-032 | TC-116 |
| NFR-PERF-003 | GiST partial active index on `location`; same-category filter; `ST_DWithin`; small result set | k6 at 10,000 assets: nearby API p95 ≤ 1 s (expected well below 100 ms); includes boundary fixture | TASK-014, TASK-032 | TC-117 |
| NFR-PERF-004 | Three grouped counts from `assets_visible`, no cache, category list from single query | Playwright/Lighthouse + API timing at 10,000 assets: dashboard UI ≤ 3 s; API p95 ≤ 1 s; sum invariants checked | TASK-015, TASK-029, TASK-032 | TC-118 |
| NFR-SEC-001 | nginx TLS reverse proxy for any shared/demo environment, TLS 1.2+, HSTS, CSP with no mixed content; cookie `Secure` | Automated header/TLS check in demo compose environment (self-signed localhost acceptable): TLS ≥1.2, no http subresources, HSTS/CSP present, cookie flags `Secure; HttpOnly; SameSite=Lax; Path=/` | TASK-031, TASK-032 | TC-119 |
| NFR-SEC-002 | Argon2id (19 MiB, 2 iterations, parallelism 1) with salt; password 10–128 chars, at least one letter and one digit, case-sensitive; constant-time verify and dummy hash for unknown username; policy mirrored in shared zod | Unit tests for policy accept/reject; verify stored hash is Argon2id with expected parameters and no plaintext; response timing comparison for unknown vs wrong password within tolerance | TASK-004, TASK-006, TASK-032 | TC-120 |
| NFR-SEC-003 | Server-side role guard on every route; route enumeration test; Viewer read-only; Admin-only write/admin routes return 403; archived/missing 404 | Parameterised role × endpoint test over all 24 OpenAPI operations (public, viewer, admin, anonymous) plus direct URL/navigation check on UI | TASK-005, TASK-032 | TC-121 |
| NFR-SEC-004 | Idle 30 min / absolute 12 h sessions; 5 failures → 15 min lockout; per-IP 10/min; revocation on logout/deactivation/password reset; CSRF header; generic 401 | Time-travel/mock clock tests for idle and absolute expiry; 5 wrong-password attempts → 423 with retryAfter; reset clears; deactivation/password reset kills sessions; CSRF missing/wrong → 403; per-IP limit test; cookie flags check | TASK-004, TASK-005, TASK-006, TASK-032 | TC-122 |
| NFR-SEC-005 | Magic-byte type check, ≤ 5 MB, `sharp` re-encode, metadata strip, random keys, private delivery, staged expiry | Tests upload JPEG/PNG, disguised extension, oversize, SVG, EXIF GPS sample; confirm stored file type, stripped EXIF, thumbnail, private headers, cleanup after failed save; image route 404 for archived asset | TASK-008, TASK-032 | TC-123 |
| NFR-SEC-006 | Parameterised SQL, React escaping, CSP, CSRF, RBAC, dependency audit, security headers, OWASP ZAP baseline | CI dependency audit + ZAP baseline against local/demo URL: no high/critical findings unresolved; ASVS L1 checklist reviewed in Testing; no production penetration-test claim | TASK-032 | TC-124 |
| NFR-SEC-007 | Structured pino logs with redaction; security events for login/lockout/user/role/password reset/asset archive/category delete; technical stamps on assets; no audit table/UI | Log inspection tests: event emitted, password/session/CSRF values absent; DB schema has no audit/status-history table; created/updated stamps present | TASK-003, TASK-004, TASK-006, TASK-009, TASK-010, TASK-011, TASK-032 | TC-125 |
| NFR-SEC-008 | Data minimisation: name, username, password hash, role/state, last sign-in, language, technical stamps only; no email/analytics; synthetic demo data; seed refuses production | Schema/settings check and seed run: no email/phone/analytics fields, seed refuses `APP_ENV=production`, demo accounts documented as demo-only, no real data files in repo | TASK-002, TASK-030, TASK-031, TASK-032 | TC-126 |
| NFR-I18N-001 | i18next JSON AR/EN resources, key parity check, hard-coded text lint, logical CSS properties, `dir` switching, bilingual category names and status/role labels; Arabic default | Unit key parity and lint; Playwright runs every scenario in `ar` and `en` and both directions; screenshots/checks on all 12 active screens desktop and phone; no untranslated system strings (user-entered text excluded) | TASK-001, TASK-017, TASK-027, TASK-029, TASK-032 | TC-127 |
| NFR-USA-001 | Task-first layouts, map + list, single form with grouped fields, readable status symbols, large touch targets; measurement is a POC design validation target | Manual test with 5 target users (3 scenarios): ≥ 4/5 register an asset and find an asset on the map without help; trained Admin registers on phone in ≤ 2 min; record issues for Design/UX change requests | TASK-019, TASK-024, TASK-032 | TC-128 |
| NFR-USA-002 | WCAG 2.2 AA design rules: contrast tokens, visible focus, labels, keyboard dialogs, list fallback for map, live regions; Should for POC | axe-core automated scan on all 12 active screens in AR/EN desktop/phone: no serious/critical violations; manual keyboard smoke of login, register, archive, filter and language switch; if any requirement is waived by owner it is recorded as a change request | TASK-017, TASK-024, TASK-032 | TC-129 |
| NFR-COMP-001 | Standards-based React/CSS/MapLibre; responsive breakpoints 360–1920; no browser-specific APIs beyond geolocation with fallback | Playwright projects Chromium, WebKit and Firefox, desktop + mobile emulation (360 and 390 px); manual spot-check on Edge and a real Android/iOS browser where available; no horizontal scroll or blocked core flow | TASK-032 | TC-130 |
| NFR-HOST-001 | Local/Compose-only runtime, no cloud/production resources, deployment-agnostic images/config; future residency/PDPL/NCA documented in ADR-010 and risks; seed rejects production env | Inspect deployment config/CI for absence of production deploy and cloud calls; run local compose; verify seed refusal; architecture checklist in TASK-031 | TASK-016, TASK-030, TASK-031, TASK-032 | TC-131 |
| NFR-AVAIL-001 | Local backup scripts for PostgreSQL dump and MinIO copy; documented restore procedure; one restore drill | Create data, run backup, restore into a clean compose volume, verify assets/users/images and run smoke tests within documented procedure; no HA/SLA claim | TASK-031 | TC-132 |
| NFR-MAINT-001 | Settings table/env for nearby radius, name/notes limits, image limit, session timeouts, lockout thresholds, Kingdom bounds and map style/attribution; shared zod schemas | Automated tests change `nearby_radius_m` (e.g. to 20), session idle and map config via settings/env and confirm behaviour changes without code edits; document settings inventory | TASK-002, TASK-003, TASK-004, TASK-014, TASK-016, TASK-031 | TC-133 |

## 3. Budgets and thresholds

- **Map payload:** `/map/assets` compact JSON at 10,000 assets ≤ 150 KB gzip; 50,000 assets ≤ 750 KB gzip. If exceeded, ADR-004 revisit (vector tiles) is raised as a change request.
- **Pagination:** default 25, maximum 100; page size 25/50/100.
- **Image:** ≤ 5 MB upload; longest edge ≤ 4,000 px; thumbnail 256 px.
- **DTO/search:** name/notes/category limits as in §4 of [01-architecture.md](01-architecture.md).
- **Seed:** 10,000 assets in ≤ 5 minutes on documented test hardware; deterministic with `--seed`.

## 4. Verification in later phases

Testing (Phase 5) will execute the mapped TC IDs using the documented conditions, record actual timings/results in `docs/traceability/ledger.md` and update `docs/traceability/matrix.md`. An NFR with a failing planned test becomes a BUG with a fix/retest trace; a target changed for the POC needs an approved change request, not silent relaxation.
