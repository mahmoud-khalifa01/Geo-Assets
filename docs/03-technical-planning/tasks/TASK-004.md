# TASK-004 – Authentication: login, logout, sessions, password change, language preference

- **Type:** Backend
- **Estimate:** 4 ideal days
- **Depends on:** TASK-003
- **Status:** Planned (provisional)

## Traceability
- **Implements:** FEAT-001 (AC1, AC2, AC3, AC4, AC5), FEAT-017 (AC3)
- **Enables:** FEAT-001, FEAT-017
- **Screens:** SCR-001, SCR-002
- **Rules:** RULE-004, RULE-023, RULE-025, RULE-026
- **NFRs:** NFR-SEC-001, NFR-SEC-002, NFR-SEC-004

## Technical specification
- `POST /auth/login`: normalise email, constant-time verify (dummy hash for unknown email), lockout after 5 failures for 15 min (`423 ACCOUNT_LOCKED` + `retryAfterSeconds`), generic `401 INVALID_CREDENTIALS`, refuse inactive users with the same response; per-IP limit 10/min.
- On success: new random session id (stored as SHA-256), `__Host-ga_session` cookie `HttpOnly; Secure; SameSite=Lax`, update `last_sign_in_at`, reset counters; return `Me` incl. `csrfToken`, `mustChangePassword`, `lang`.
- `POST /auth/logout`, `GET /auth/me`, `PUT /auth/language`; idle timeout 30 min and absolute 12 h evaluated on every request; session rotation on login/password change; `DELETE FROM sessions` for the user on deactivation (hook used by TASK-006).
- `POST /auth/change-password`: verify current password, apply policy from `packages/shared` (≥10 chars, letter+digit, ≠ temporary), Argon2id (tune to ~100 ms on target hardware), clear `must_change_password`, revoke other sessions.
- While `must_change_password` is true every route except `/auth/me`, `/auth/change-password`, `/auth/logout` answers `403 PASSWORD_CHANGE_REQUIRED`.
- CSRF: all non-GET require `X-CSRF-Token` equal to the session's token (`403 CSRF_INVALID`).
- Security events logged (success, failure, lockout, password change).

## Acceptance (derived from the linked acceptance criteria)
- **FEAT-001.AC1** – Given an active user, when they submit correct credentials, then they are signed in and land on the Map (Admin and Viewer).
- **FEAT-001.AC2** – Given wrong email or password, when submitted, then a single generic error is shown that does not reveal whether the email exists, and no session is created.
- **FEAT-001.AC3** – Given a deactivated user, when they submit correct credentials, then sign-in is refused with the same generic error.
- **FEAT-001.AC4** – Given a signed-in user, when they sign out, then the session ends and any protected page redirects to the login page.
- **FEAT-001.AC5** – Given a user with a temporary password, when they sign in, then they must set a new password (per NFR-SEC-002) before using the system (RULE-026).
- **FEAT-017.AC3** – Given the user's choice, then it persists across sessions; a new user sees Arabic (RULE-025).

## Planned tests
TC-001, TC-002, TC-003, TC-004, TC-005, TC-100

## Definition of done
- [ ] Specification above implemented; no behaviour outside linked FEAT/RULE (otherwise raise a change request).
- [ ] Automated tests written and passing for every linked acceptance criterion (test names start with their `TC-nnn`).
- [ ] Lint, type-check and build pass in CI; no new high/critical dependency advisories.
- [ ] All user-visible strings exist in Arabic and English (UI tasks) / stable error codes documented in OpenAPI (API tasks).
- [ ] Traceability matrix TASK column updated with the code location; ADR/docs updated if a decision changed.
