# TASK-006 – Users API: manage, deactivate/reactivate and reset passwords

**Type:** Backend · **Wave:** S1 – Access and catalogue · **Status:** In progress — implementation complete; pending human review · **Date:** 2026-12-23 (updated 2026-12-29)
**Estimate:** AI 6.0 h · Human review/QA 1.5 h · Total 7.5 h
**Dependencies:** TASK-004, TASK-005
**Basis:** OpenAPI `/users*`, [../03-security-and-compliance.md](../03-security-and-compliance.md), FEAT-003, RULE-003/023/026

## Scope
- Implement `GET /users`, `POST /users`, `PATCH /users/{id}`, `POST /users/{id}/password` (Admin only; no DELETE user endpoint).
- Create user with name, normalised lowercase username, role, Admin-set initial password; reset password; edit name/username/role/state; deactivate/reactivate.
- Enforce account protections and session revocation; duplicate username case-insensitive rejection; audit/security events.

## Technical specification
- **Validation:** name 1–100; username after trim/lowercase `^[a-z0-9._-]{3,64}$`; role admin|viewer; state active|inactive; password policy 10–128 chars with at least one letter and one digit, case-sensitive, no trimming. Duplicate username (any case) → `409 USERNAME_TAKEN` (OpenAPI `Conflict`).
- **Create:** password hashed with Argon2id (same params as TASK-004), `preferred_lang='ar'`; no forced password change; user can sign in immediately; `created_by/updated_by` set.
- **PATCH:** edit name/username/role/state. Changing role applies next request. Deactivation (`state=inactive`) deletes all sessions of that user; sign-in then uses generic 401 (TASK-004). Reactivating restores access to the same account; accounts are never deleted. Self role change → `409 SELF_ROLE_CHANGE_FORBIDDEN`; self deactivation → `409 SELF_DEACTIVATION_FORBIDDEN`.
- **Last Admin:** inside a transaction lock active Admin rows `FOR UPDATE`; deactivating/demoting the last active Admin → `409 LAST_ADMIN`. Concurrent attempts cannot remove both Admins.
- **Password reset:** body `{password}` policy-checked; Argon2id hash; clear `failed_login_count` and `locked_until`; delete all sessions of that user in the same transaction. No forced change at next sign-in. Resetting own password as Admin is permitted and ends the actor's session (frontend redirects to login).
- **List:** `q` case-insensitive substring on name or username; optional role/state; page default 1, pageSize 25/50/100; returns name, username, role, state, lastSignInAt nullable, createdAt, updatedAt; never returns password hash.
- Security events: user created, role/state changed, password reset, deactivation with log redaction.

## Traceability
- **Features:** FEAT-003, FEAT-001, FEAT-002
- **Acceptance criteria implemented:** FEAT-003.AC1–AC8; FEAT-001.AC7 (backend support); FEAT-002.AC6 (role change next request with TASK-005)
- **Rules/NFRs:** RULE-001, 003, 004, 023, 026; NFR-SEC-002, 004, 007, 008
- **Screens:** SCR-012 (API); SCR-003 user menu
- **Planned tests:** TC-003, TC-005, TC-011, TC-012, TC-013, TC-014, TC-015, TC-016, TC-017, TC-018, TC-120, TC-122, TC-125, TC-135, TC-136
- **Code paths:** `apps/api/src/users/*`, `packages/shared/users.ts`

## Definition of Done
- [x] Operations match OpenAPI; no email field, no delete endpoint, no forced-change flag, no self-service password-change route.
- [x] Tests cover duplicate username any case, last-admin and self protections (including concurrent attempts), deactivation/session revocation, reactivation, password reset revoking sessions/clearing lockout/old password failing.
- [x] Security logs redacted and events emitted; API never returns hash.
- [ ] Traceability/ledger updated; human review sign-off; commit `TASK-006: ...`. *(Traceability/ledger updated 2026-12-29; commit `3ac437e`; human review pending.)*
