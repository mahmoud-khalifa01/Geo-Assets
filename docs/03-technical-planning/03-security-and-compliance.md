# 03 – Security and Compliance

Phase: Technical Planning · Version: draft 1 (provisional) · Sources: BR-024, NFR-SEC-001…008, RULE-001…004, RULE-023, Q-015, Q-016, Q-019
Baseline: OWASP ASVS Level 1 (target for the POC), OWASP Top 10.

## 1. Authentication (FEAT-001, ADR-005)

| Topic | Design |
|-------|--------|
| Method | Email + password (RULE-004). `Authenticator` interface so an OIDC/Nafath adapter can be added without touching authorisation (Q-016) |
| Password storage | Argon2id (memory 19 MiB, 2 iterations, parallelism 1 – OWASP minimum; tuned in TASK-004), unique salt |
| Policy | ≥ 10 characters, a letter and a digit, not equal to the temporary password (NFR-SEC-002); checked server-side and mirrored on the client |
| Brute force | Per-account counter: 5 failures → locked 15 min; plus per-IP rate limit on `/auth/login` (10/min). Generic error text, equal timing for unknown email (no enumeration, FEAT-001 AC2) |
| Sessions | Random 256-bit id in cookie `__Host-ga_session` (`HttpOnly; Secure; SameSite=Lax; Path=/`), stored hashed in DB; idle timeout 30 min, absolute 12 h; rotated on login and password change; deleted on logout; all sessions of a user deleted on deactivation (RULE-023) |
| Forced change | `must_change_password` limits the session to `GET /auth/me` and `POST /auth/change-password` until done (RULE-026) |
| CSRF | SameSite=Lax cookie plus synchroniser token sent in header `X-CSRF-Token` for every non-GET (token from `/auth/me`) |

## 2. Authorisation (FEAT-002, RULE-001/002)

Every route declares `roles`. A single hook enforces it before the handler; a test enumerates all routes and fails if one has no declaration (TASK-005).

| Action | Admin | Viewer |
|--------|:----:|:-----:|
| Sign in/out, own password change, `GET /auth/me`, `GET /config` | ✔ | ✔ |
| List/get assets, map points, nearby *(read-only helper)*, history, image | ✔ | ✔ (not deleted ones) |
| Nearby check (`GET /assets/nearby`) | ✔ | ✘ (only used in the Admin form) |
| Create / edit asset, upload image | ✔ | ✘ |
| Delete, restore, list deleted | ✔ | ✘ |
| List categories (names for filters) | ✔ | ✔ |
| Create / edit / delete / deactivate category | ✔ | ✘ |
| Users: list, create, change role/state, temporary password | ✔ | ✘ |
| Dashboard | ✔ | ✘ |

Not-found vs forbidden: a Viewer requesting a deleted asset gets **404** (FEAT-007 AC5); other denials are **403**.

## 3. Input and output protection

| Threat | Control |
|--------|---------|
| Injection | Parameterised SQL only (query builder); no string-built SQL; zod validation on every body/query |
| XSS | React escaping; no `dangerouslySetInnerHTML`; user text rendered as text; CSP `default-src 'self'; img-src 'self' data: <tile host>; connect-src 'self' <tile host>; frame-ancestors 'none'` |
| Clickjacking / headers | `frame-ancestors 'none'`, HSTS, `X-Content-Type-Options: nosniff`, `Referrer-Policy: same-origin`, `Permissions-Policy: geolocation=(self)` |
| File upload (NFR-SEC-005) | Max 5 MB (reverse proxy + API); type from magic bytes (JPEG/PNG only); decode and **re-encode with sharp** (drops EXIF incl. GPS, neutralises polyglots); max 4000 px; random object keys; served only through authenticated API routes with `Content-Type` set and `Content-Disposition: inline` |
| IDOR | IDs are UUIDs and every query is also filtered by visibility rules (deleted excluded for Viewer) |
| Mass assignment | Explicit allow-listed fields per endpoint (number, registration date, version, created/updated are never accepted from the client) |
| Rate limiting | Global 300 req/min/IP, login 10/min/IP, upload 20/min/user |
| Dependency risk | Lock files, `npm audit` + licence check in CI, Dependabot-style updates |

## 4. Audit and logging (RULE-018, NFR-SEC-007)

- Row-level stamps on assets (created/updated by/at) and users; immutable `status_history`.
- Security event log (structured, to stdout/SIEM later): login success/failure/lockout, password change, role/state change, asset delete/restore, category deletion, user creation. No secrets or passwords in logs.
- A full audit module is out of POC scope (Q-019).

## 5. Data protection and Saudi regulatory position

| Item | Position for POC | Needed before production |
|------|------------------|--------------------------|
| Personal data | Only user name, email, activity stamps (NFR-SEC-008). Demo environments use fake users and no real assets | Data inventory and PDPL review with the entity (Q-015) |
| Residency | POC may run in any region with no real data | Hosting in a KSA region or entity-owned infrastructure as decided by Q-015 |
| Controls | ASVS L1 | Map to NCA ECC controls the entity requires; penetration test |
| Encryption | TLS 1.2+ in transit; DB and bucket encryption at rest (provider default) | KMS-managed keys if required |
| Backups | Daily DB dump + bucket versioning, 14-day retention (POC) | RPO/RTO from Q-031 |
| Third-party calls | Browser loads tiles from the base-map provider (receives IP and viewed area, not asset data) | Provider contract/licence and privacy review (Q-010) |

## 6. Security tests planned
Role × endpoint matrix test (all routes), CSRF, session expiry/lockout, upload abuse set (wrong type, oversized, polyglot, EXIF GPS), IDOR checks, header/CSP scan, dependency audit, an OWASP ZAP baseline scan in CI – see [quality-matrix.md](quality-matrix.md).
