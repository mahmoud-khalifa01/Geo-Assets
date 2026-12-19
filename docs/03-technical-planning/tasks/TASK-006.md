# TASK-006 – Users API

- **Type:** Backend
- **Estimate:** 3 ideal days
- **Depends on:** TASK-004, TASK-005
- **Status:** Planned (provisional)

## Traceability
- **Implements:** FEAT-003 (AC1, AC2, AC3, AC4, AC5, AC6), FEAT-002 (AC6)
- **Enables:** FEAT-003
- **Screens:** SCR-012
- **Rules:** RULE-001, RULE-003, RULE-023, RULE-026
- **NFRs:** NFR-SEC-002, NFR-SEC-007

## Technical specification
- `GET /users` (search by name/email, paging), `POST /users` (unique lower-case email → `409 EMAIL_TAKEN`; temporary password validated by policy; `must_change_password=true`), `PATCH /users/{id}` (name, role, state), `POST /users/{id}/temporary-password`.
- Last-admin rule (RULE-023): inside one transaction lock active admins (`FOR UPDATE`) and refuse deactivation/demotion of the last one with `409 LAST_ADMIN` – also when the actor changes their own role.
- Deactivation revokes all sessions of that user; reactivation does not restore sessions.
- Log role/state changes and user creation (security events).

## Acceptance (derived from the linked acceptance criteria)
- **FEAT-003.AC1** – Given an Admin, when they create a user with name, unique email, role and temporary password, then the user can sign in and is forced to change the password (FEAT-001 AC5).
- **FEAT-003.AC2** – Given an existing email, when an Admin creates a user with it, then the creation is rejected with a clear message.
- **FEAT-003.AC3** – Given a user, when an Admin changes their role, then the change is saved (FEAT-002 AC6).
- **FEAT-003.AC4** – Given an active user, when an Admin deactivates them, then they cannot sign in and their open sessions end; reactivating restores access.
- **FEAT-003.AC5** – Given the only active Admin, when someone tries to deactivate or demote them, then the action is refused with a message (RULE-023).
- **FEAT-003.AC6** – Given the users list, when an Admin opens it, then it shows name, email, role, state and last sign-in, and can be searched by name or email.
- **FEAT-002.AC6** – Given a user whose role was changed, when their next request arrives, then the new role applies.

## Planned tests
TC-012, TC-013, TC-014, TC-015, TC-016, TC-017, TC-018

## Definition of done
- [ ] Specification above implemented; no behaviour outside linked FEAT/RULE (otherwise raise a change request).
- [ ] Automated tests written and passing for every linked acceptance criterion (test names start with their `TC-nnn`).
- [ ] Lint, type-check and build pass in CI; no new high/critical dependency advisories.
- [ ] All user-visible strings exist in Arabic and English (UI tasks) / stable error codes documented in OpenAPI (API tasks).
- [ ] Traceability matrix TASK column updated with the code location; ADR/docs updated if a decision changed.
