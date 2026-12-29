# TASK-004 – Authentication API: login, logout, sessions, CSRF and language preference

**Type:** Backend · **Wave:** S1 – Access and catalogue · **Status:** In progress — implementation complete; pending human review · **Date:** 2026-12-23 (updated 2026-12-28)
**Estimate:** AI 8.5 h · Human review/QA 2.5 h · Total 11.0 h
**Dependencies:** TASK-003
**Basis:** ADR-005, ADR-012, [../03-security-and-compliance.md](../03-security-and-compliance.md), FEAT-001, FEAT-017, RULE-004/023/026, NFR-SEC-001/002/004/007

## Scope
- Implement the four auth operations from `api/openapi.yaml`: `POST /auth/login`, `POST /auth/logout`, `GET /auth/me`, `PUT /auth/language`.
- Username + password authentication only; an internal `Authenticator` interface (no SSO/Nafath/MFA adapter, no email login, no self-registration, no change-password endpoint).
- Session lifecycle, cookie, CSRF token, lockout, per-IP login rate limit, language preference, security events.
- Export helpers for other tasks: `createSession`, `revokeSession`, `revokeAllUserSessions`, `resolveRequestUser`, `requireRole` hook (TASK-005 completes guard).

## Technical specification
- **Login:** trim/lowercase username lookup; password case-sensitive; zod `username` 3–64 and `password` 1–128. Argon2id verify (19 MiB, 2 iterations, parallelism 1, unique salt); on unknown username perform a dummy Argon2id verify. Wrong username/password or deactivated account → identical `401 INVALID_CREDENTIALS` body/timing. Per-IP limit 10 login requests/min → `429`; never reveal username existence.
- **Lockout:** 5 consecutive failures → `locked_until = now + 15 min`, `423 ACCOUNT_LOCKED` with `retryAfterSeconds`; successful login/reset clears count/lockout (TASK-006 reset calls helper).
- **Session:** random 256-bit ID in `__Host-ga_session` (`HttpOnly; Secure; SameSite=Lax; Path=/`); store SHA-256 hash only; store CSRF token (random 256-bit), created/last_seen/absolute expiry. Idle timeout 30 min, absolute 12 h from settings. Session resolution rejects expired/inactive user; re-read role/state each request. Update last_seen. Login rotates/creates new session; logout deletes current session and clears cookie.
- **CSRF:** non-GET authenticated requests require `X-CSRF-Token` matching session token → otherwise `403` problem; `GET /auth/me` returns identity, role, language, csrfToken and id.
- **Language:** `PUT /auth/language` body `{lang: ar|en}` persists `users.preferred_lang`; `/auth/me` returns it; default `ar`.
- **Password policy helper** (shared): 10–128 chars, at least one letter and one digit, case-sensitive, no trimming; reused by TASK-006.

## Traceability
- **Features:** FEAT-001, FEAT-017
- **Acceptance criteria implemented:** FEAT-001.AC1–AC7; FEAT-017.AC1 (message resources/API language), FEAT-017.AC3 (stored preference)
- **Rules/NFRs:** RULE-003, 004, 023, 025, 026; NFR-SEC-001, 002, 004, 007, NFR-MAINT-001
- **Screens:** SCR-001 (API), SCR-003 user menu/logout, SCR-014 expired-session redirect
- **Planned tests:** TC-001, TC-002, TC-003, TC-004, TC-005, TC-006, TC-098, TC-100, TC-120, TC-122, TC-125, TC-133, TC-134
- **Code paths:** `apps/api/src/auth/*` (transport plugin + `SessionService` per ADR-012), session repository, `packages/shared` password/username schemas

## Definition of Done
- [x] All four operations match OpenAPI and error codes; cookie flags and CSRF enforced; no change-password/SSO/email-password code.
- [x] Tests: valid/invalid login, case rules, generic error and timing, lockout/reset, per-IP limit, idle/absolute expiry with fake clock, logout/revocation, deactivated account fail-closed, CSRF missing/wrong, language save.
- [x] Security logs emitted with redaction; no CSRF/session/password values in logs.
- [x] `Authenticator` interface documented as extension point only; no unused SSO code.
- [ ] Traceability/ledger updated; human review sign-off; commit `TASK-004: ...`. *(Traceability/ledger updated 2026-12-28; commit `8e255c2`; human review pending.)*
