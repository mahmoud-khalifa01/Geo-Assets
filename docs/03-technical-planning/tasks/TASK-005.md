# TASK-005 – Role-based access control and route authorisation tests

- **Type:** Backend
- **Estimate:** 2 ideal days
- **Depends on:** TASK-004
- **Status:** Planned (provisional)

## Traceability
- **Implements:** FEAT-002 (AC2, AC3, AC5, AC6), FEAT-006 (AC7)
- **Enables:** FEAT-002
- **Screens:** –
- **Rules:** RULE-001, RULE-002, RULE-024
- **NFRs:** NFR-SEC-003

## Technical specification
- Auth hook resolves the session → user (re-read role and state from DB each request, so role changes apply on the next request – FEAT-002 AC6).
- Role guard from the route's mandatory `roles` array; viewer on admin route → `403 FORBIDDEN`; unauthenticated → `401`.
- Test that **enumerates every registered route** and asserts a role declaration exists, then runs the role × endpoint matrix from 03-security-and-compliance.md (admin allowed, viewer 403, anonymous 401).
- Visibility rule helper `visibleAssetFilter(role)` – viewer never sees deleted rows (404 instead of 403 for deleted ids).

## Acceptance (derived from the linked acceptance criteria)
- **FEAT-002.AC2** – Given a Viewer, when they call any write endpoint directly (create, edit, delete, restore, category or user management), then the server answers *forbidden* and nothing changes.
- **FEAT-002.AC3** – Given a Viewer, when they request the dashboard (UI or API), then access is denied (RULE-024).
- **FEAT-002.AC5** – Given an Admin, when they use any feature, then access is granted.
- **FEAT-002.AC6** – Given a user whose role was changed, when their next request arrives, then the new role applies.
- **FEAT-006.AC7** – Given a Viewer, when they attempt to open the edit form or submit an edit, then access is denied (FEAT-002).

## Planned tests
TC-008, TC-009, TC-011, TC-012, TC-040

## Definition of done
- [ ] Specification above implemented; no behaviour outside linked FEAT/RULE (otherwise raise a change request).
- [ ] Automated tests written and passing for every linked acceptance criterion (test names start with their `TC-nnn`).
- [ ] Lint, type-check and build pass in CI; no new high/critical dependency advisories.
- [ ] All user-visible strings exist in Arabic and English (UI tasks) / stable error codes documented in OpenAPI (API tasks).
- [ ] Traceability matrix TASK column updated with the code location; ADR/docs updated if a decision changed.
