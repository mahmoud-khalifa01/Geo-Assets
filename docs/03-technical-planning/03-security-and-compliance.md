# 03 – Security and Compliance

Phase: Technical Planning · Version: 2 (final for the Technical Planning gate) · Date: 2026-12-23
Sources: BR-024, NFR-SEC-001…008, RULE-001…004, RULE-023, RULE-025, RULE-026, resolved Q-015, Q-016, Q-019 and final parameters under A-12.
Baseline: OWASP ASVS Level 1 (POC target, see NFR-SEC-006) and OWASP Top 10. ADR-005 and ADR-010 record the core decisions.

## 1. Authentication (FEAT-001, ADR-005)

| Topic | Final design |
|-------|--------------|
| Method | Username + password only (Q-016). No email login, self-registration, SSO, Nafath, MFA or password-reset-by-email link. Admin sets and resets passwords. |
| Username handling | Trim and lowercase before store/compare; unique. Stored format `^[a-z0-9._-]{3,64}$`. Login is case-insensitive for username. |
| Password handling | Case-sensitive; never trimmed or silently altered. Policy: 10–128 characters, at least one letter and one digit; validated server-side and mirrored in `packages/shared`. No forced expiry, no forced first-login change, no self-service change-password screen. An Admin sets the initial password and can reset a password from Users; the user signs in directly with it. |
| Password storage | Argon2id, memory 19 MiB, iterations 2, parallelism 1 (OWASP minimum), unique salt per password; parameters configured centrally and tuned toward ~100 ms in TASK-004. No plaintext or reversible storage. |
| Unknown username | Perform a dummy Argon2id verification with the same parameters; same generic error and comparable timing as a wrong password. No username enumeration. |
| Lockout | 5 consecutive failed logins for an account → locked for 15 minutes. Response `423 ACCOUNT_LOCKED` with `retryAfterSeconds`; generic message does not confirm existence. A successful login or Admin password reset clears failures/lockout. |
| Per-IP rate limit | 10 login requests/minute per source IP; limit responses are generic. |
| Generic failure | Wrong username, wrong password and deactivated account return `401 INVALID_CREDENTIALS` with the same body and timing. Detailed reason is never exposed to the client; security event logs record the internal reason. |
| Sessions | Random 256-bit session id; only SHA-256 hash stored. Cookie `__Host-ga_session` with `HttpOnly; Secure; SameSite=Lax; Path=/`. New session on login. Idle timeout 30 minutes; absolute timeout 12 hours. Re-read user role/state on every request. |
| Revocation | Logout deletes current session. Admin deactivation and password reset delete all sessions of that user immediately; deactivation also blocks login. Reactivation does not restore sessions. Role changes apply on the user's next request. |
| CSRF | Per-session token returned by `GET /auth/me`, sent as `X-CSRF-Token` on every non-GET request; compared server-side. SameSite=Lax cookie and no CORS on the API are additional layers. |
| Admin account protections | The last active Admin cannot be deactivated or demoted. An Admin cannot deactivate their own account or change their own role. Accounts are never deleted (state inactive instead). Password reset by an Admin revokes sessions and clears lockout; resetting own password is allowed as an Admin action and ends the actor's current session. |
| Future SSO/Nafath/MFA | Out of scope. An internal `Authenticator` interface isolates login so a future adapter can create the same application session; not implemented now. |

## 2. Authorisation (FEAT-002)

- Every route declares its required roles in code (and in OpenAPI `x-roles`); CI enumerates routes and fails if any route has no declaration.
- Request pipeline: resolve session → load current user role/state → reject unauthenticated with `401` → reject inactive sessions (fail closed) → reject Viewer on Admin-only route with `403 FORBIDDEN` → execute.
- Viewer is read-only: active assets, map, search/filter, details, images, category names, config, Dashboard. Viewer never sees Admin navigation or write controls and receives `403` on every write/admin endpoint.
- Assets that are missing **or archived** return `404 ASSET_NOT_FOUND` on normal reads for both roles (no existence leak, no deleted/restore resources).
- Authorisation is server-enforced; hiding UI controls is only a usability measure.

### Route role matrix (24 operations, matches `api/openapi.yaml`)

| Access | Operations |
|--------|------------|
| Public | `POST /auth/login`, `GET /health` |
| Any signed-in user (Admin or Viewer) | `GET /auth/me`, `POST /auth/logout`, `PUT /auth/language`, `GET /config`, `GET /categories`, `GET /dashboard`, `GET /assets`, `POST` none, `GET /assets/{id}`, `GET /assets/{id}/image`, `GET /map/assets` |
| Admin only | `GET /users`, `POST /users`, `PATCH /users/{id}`, `POST /users/{id}/password`, `POST /categories`, `PATCH /categories/{id}`, `DELETE /categories/{id}`, `POST /uploads/images`, `POST /assets`, `PATCH /assets/{id}`, `DELETE /assets/{id}` (archive), `GET /assets/nearby` |
| Not present | change-password, restore, deleted-assets list, status/location history, self-registration |

`GET /dashboard` is allowed for Viewer (read-only), and a Viewer visiting `/admin/*` gets `403 FORBIDDEN` (SCR-014).

## 3. Input, output and browser security

- **Validation:** every body/query/param validated by zod schemas in `packages/shared` (same rules client and server). Unknown fields are stripped/rejected; server-generated fields (`number`, `registeredAt`, `created*`, `updated*`, `archived*`, `version`) cannot be set by clients. Errors use `application/problem+json` with stable `code` and optional field map; no stack traces or SQL details reach clients.
- **Limits:** JSON body limit, multipart image ≤ 5 MB enforced at proxy and API; name ≤ 100, notes ≤ 1,000, category names ≤ 80; list page size ≤ 100.
- **Injection:** Kysely parameterised SQL only; no string-concatenated SQL. React escapes rendered values; no `dangerouslySetInnerHTML` for user data. Name/notes rendered with `dir="auto"`.
- **XSS/CSP:** strict CSP from nginx/config: default-src `'self'`; script-src `'self'` (no inline); style-src `'self'` plus required MapLibre needs (documented, nonce/hash where possible); img-src/connect-src `'self'` plus configured tile/style hosts and MinIO only if same-origin proxy; object-src `'none'`; frame-ancestors `'none'`; base-uri `'self'`. API builds CSP connect/img hosts from the configured map style so provider swap is configuration, not a code change.
- **Headers/TLS:** TLS 1.2+ for any non-localhost/shared demo environment; HSTS; `X-Content-Type-Options: nosniff`; `Referrer-Policy: same-origin`; `Permissions-Policy` limited to geolocation for self; no CORS (same-origin web/API).
- **CSRF:** non-GET requires matching `X-CSRF-Token`; session cookie SameSite=Lax/HttpOnly/Secure. No state-changing GET endpoints.
- **Open redirects:** post-login return path restricted to same-origin relative paths.
- **Geolocation:** browser permission only when user taps *Use my location*; coordinates transmitted only when saving/checking the asset form.
- **Map provider:** only configured OSM raster (local/demo default) or Esri Hybrid style; no API keys/secrets embedded in the SPA; attribution always displayed; no paid provider without prior approval.

## 4. Upload and image security (FEAT-005 AC4, FEAT-006 AC6, NFR-SEC-005)

- Stage upload via `POST /uploads/images` (Admin only, multipart, ≤ 5 MB, one file).
- Type detected from magic bytes (not filename/Content-Type); only JPEG/PNG accepted; other types → `415 IMAGE_TYPE_NOT_ALLOWED`; oversize → `413 IMAGE_TOO_LARGE`.
- Decode and re-encode with `sharp`: auto-orient, maximum 4,000 px on the long side, JPEG/PNG, quality 85; metadata (including EXIF GPS) stripped; 256 px thumbnail created.
- Random object keys; files never served statically; image route checks authentication + active asset via `assets_visible`, returns bytes with `Cache-Control: private, no-store` (or private cache) and safe `Content-Type`; archived assets return 404.
- Staged uploads expire after 1 hour and are removed by cleanup; failed asset save cleans staged files/rows; replaced/removed images are deleted from object storage after successful commit.
- No SVG, GIF, video, archives or executable content; content-length and decompression limits apply.

## 5. Logging, monitoring and data minimization

- **Technical/security event logs (pino JSON):** timestamp, request id, route, status, latency, actor user id (if any), event type; login success/failure/lockout, logout, user create, role/state change, password reset, asset create/update/archive, category delete. Secrets, passwords, session cookies, CSRF tokens, authorization headers and raw image bytes are redacted and never logged. No business audit-log UI or audit table (Q-019).
- **Error handling:** unexpected errors return `500` with a generic body and a correlation id; details only in server logs. Health endpoint checks DB connectivity without exposing internals.
- **Data minimization (NFR-SEC-008):** personal data limited to user name, username, password hash, role/state, last sign-in, preferred language and technical stamps. No email, phone, national ID, analytics or third-party trackers. Demo data are synthetic; no real personal data is used.
- **PII in uploads:** camera images may carry GPS EXIF; stripping metadata before storage addresses this. Asset notes/names may contain personal data entered by users; visible only to authenticated users and not indexed beyond name/number search.
- **Secrets:** environment variables only (`.env.example` has no secrets); no secrets committed; demo passwords are documented as demo-only and seed refuses production; bootstrap initial Admin credentials come from environment.
- **Dependencies:** lockfile committed; `npm audit`/Dependabot or equivalent and licence check in CI; image builds use minimal base images; no production credentials.

## 6. Availability, backup and compliance boundaries

- **No production hosting now (Q-015, ADR-010):** local/Compose deployment only; no real personal data, no cloud contracting. Any demo environment is internal, access-restricted, TLS-protected and disposable.
- **Backup/restore (Q-031):** nightly local `pg_dump` + MinIO object copy, 14-day retention, documented restore procedure and one restore drill. No HA/SLA/cross-region replication.
- **Future compliance:** before any production hosting or real data, a new ADR must cover Saudi data residency, PDPL, NCA controls, hosting provider, SSO/Nafath/MFA, monitoring, incident response, backup SLA and map licensing. The current architecture avoids provider lock-in and keeps those controls replaceable.
- **Assurance:** OWASP ZAP baseline scan against the local/demo environment in CI/TASK-032; ASVS L1 checklist review; accessibility axe check; no penetration-test certificate or production accreditation claimed for the POC.

## 7. Security verification (test IDs in quality-matrix.md)

| Control | Planned test |
|---------|--------------|
| TLS/security headers/cookie flags | TC-119 (TASK-031) |
| Password policy and Argon2id storage | TC-120 (TASK-004/006) |
| RBAC matrix and 403/404 | TC-121 (TASK-005) |
| Session timeout, revocation, lockout, CSRF, generic errors | TC-122 (TASK-004/005/006) |
| Upload validation and metadata stripping | TC-123 (TASK-008) |
| Dependency/scan baseline | TC-124 (TASK-032) |
| Logging with redaction/no secrets | TC-125 (TASK-003/009/010) |
| Minimal data/demo-only seed | TC-126 (TASK-030/031) |
