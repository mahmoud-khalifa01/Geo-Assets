# TASK-028 – Users administration screen

- **Type:** Frontend
- **Estimate:** 3 ideal days
- **Depends on:** TASK-006, TASK-017
- **Status:** Planned (provisional)

## Traceability
- **Implements:** FEAT-003 (AC1, AC2, AC3, AC4, AC5, AC6)
- **Enables:** FEAT-003
- **Screens:** SCR-012
- **Rules:** RULE-003, RULE-023, RULE-026
- **NFRs:** NFR-USA-001

## Technical specification
- List with search, role, state, last sign-in; create dialog (name, email, role, temporary password with *Generate* – shown once, copy button); edit role/state; confirmation for deactivation.
- `LAST_ADMIN` and `EMAIL_TAKEN` errors displayed with explanatory text (`user.lastAdmin`).
- Admin-only route.

## Acceptance (derived from the linked acceptance criteria)
- **FEAT-003.AC1** – Given an Admin, when they create a user with name, unique email, role and temporary password, then the user can sign in and is forced to change the password (FEAT-001 AC5).
- **FEAT-003.AC2** – Given an existing email, when an Admin creates a user with it, then the creation is rejected with a clear message.
- **FEAT-003.AC3** – Given a user, when an Admin changes their role, then the change is saved (FEAT-002 AC6).
- **FEAT-003.AC4** – Given an active user, when an Admin deactivates them, then they cannot sign in and their open sessions end; reactivating restores access.
- **FEAT-003.AC5** – Given the only active Admin, when someone tries to deactivate or demote them, then the action is refused with a message (RULE-023).
- **FEAT-003.AC6** – Given the users list, when an Admin opens it, then it shows name, email, role, state and last sign-in, and can be searched by name or email.

## Planned tests
TC-013, TC-014, TC-015, TC-016, TC-017, TC-018

## Definition of done
- [ ] Specification above implemented; no behaviour outside linked FEAT/RULE (otherwise raise a change request).
- [ ] Automated tests written and passing for every linked acceptance criterion (test names start with their `TC-nnn`).
- [ ] Lint, type-check and build pass in CI; no new high/critical dependency advisories.
- [ ] All user-visible strings exist in Arabic and English (UI tasks) / stable error codes documented in OpenAPI (API tasks).
- [ ] Traceability matrix TASK column updated with the code location; ADR/docs updated if a decision changed.
