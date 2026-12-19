# TASK-018 – Login and set-new-password screens

- **Type:** Frontend
- **Estimate:** 2 ideal days
- **Depends on:** TASK-017
- **Status:** Planned (provisional)

## Traceability
- **Implements:** FEAT-001 (AC1, AC2, AC3, AC4, AC5, AC6), FEAT-017 (AC6)
- **Enables:** FEAT-001, FEAT-017
- **Screens:** SCR-001, SCR-002
- **Rules:** RULE-004, RULE-026
- **NFRs:** NFR-SEC-002

## Technical specification
- SCR-001: email/password, show-hide, submitting state, generic error banner, lockout message with minutes, language switch on the page; redirect when already signed in.
- SCR-002: forced after temporary password; live policy checklist from `packages/shared` (same validator as server), mismatch error, blocks all navigation until saved.
- After success go to the originally requested URL or the Map.

## Acceptance (derived from the linked acceptance criteria)
- **FEAT-001.AC1** – Given an active user, when they submit correct credentials, then they are signed in and land on the Map (Admin and Viewer).
- **FEAT-001.AC2** – Given wrong email or password, when submitted, then a single generic error is shown that does not reveal whether the email exists, and no session is created.
- **FEAT-001.AC3** – Given a deactivated user, when they submit correct credentials, then sign-in is refused with the same generic error.
- **FEAT-001.AC4** – Given a signed-in user, when they sign out, then the session ends and any protected page redirects to the login page.
- **FEAT-001.AC5** – Given a user with a temporary password, when they sign in, then they must set a new password (per NFR-SEC-002) before using the system (RULE-026).
- **FEAT-001.AC6** – Given an unauthenticated visitor, when they open any protected URL, then they are redirected to login and returned to that URL after signing in.
- **FEAT-017.AC6** – Given the login page, then it is also available in both languages.

## Planned tests
TC-001, TC-002, TC-003, TC-004, TC-005, TC-006, TC-103

## Definition of done
- [ ] Specification above implemented; no behaviour outside linked FEAT/RULE (otherwise raise a change request).
- [ ] Automated tests written and passing for every linked acceptance criterion (test names start with their `TC-nnn`).
- [ ] Lint, type-check and build pass in CI; no new high/critical dependency advisories.
- [ ] All user-visible strings exist in Arabic and English (UI tasks) / stable error codes documented in OpenAPI (API tasks).
- [ ] Traceability matrix TASK column updated with the code location; ADR/docs updated if a decision changed.
