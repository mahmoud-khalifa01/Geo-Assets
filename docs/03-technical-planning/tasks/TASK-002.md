# TASK-002 – Database schema, migrations and bootstrap data

- **Type:** Enabler
- **Estimate:** 3 ideal days
- **Depends on:** TASK-001
- **Status:** Planned (provisional)

## Traceability
- **Enables:** FEAT-001, FEAT-004, FEAT-005, FEAT-007, FEAT-008
- **Screens:** –
- **Rules:** RULE-005, RULE-011, RULE-012, RULE-013
- **NFRs:** NFR-SEC-007, NFR-CAP-001
- **Note:** enabler task – no acceptance criteria of its own; accepted when the tasks that depend on it pass.

## Technical specification
- Implement `02-data-physical.md` as numbered SQL migrations (node-pg-migrate or plain SQL runner) – extensions, enums, tables, indexes, `assets_visible` view, guard triggers (history immutable, category code lock).
- Create separate DB roles: `ga_migrator` (DDL) and `ga_app` (DML only; no UPDATE/DELETE on `status_history`).
- Bootstrap command `pnpm db:bootstrap`: inserts `settings` defaults, the 3 initial categories (LP, TR, SG) and **one initial Admin** whose email and temporary password come from environment variables (no default credentials in the repo).
- Test: migrations apply from empty DB and are idempotent in CI against PostGIS container; constraint tests (unique email/code/number, FK category, history immutability).

## Acceptance (derived from the linked acceptance criteria)
- Enabler: build, CI and the dependent tasks run on it.

## Planned tests
Covered by the enabled tasks; see quality-matrix.md for NFR tests.

## Definition of done
- [ ] Specification above implemented; no behaviour outside linked FEAT/RULE (otherwise raise a change request).
- [ ] Automated tests written and passing for every linked acceptance criterion (test names start with their `TC-nnn`).
- [ ] Lint, type-check and build pass in CI; no new high/critical dependency advisories.
- [ ] All user-visible strings exist in Arabic and English (UI tasks) / stable error codes documented in OpenAPI (API tasks).
- [ ] Traceability matrix TASK column updated with the code location; ADR/docs updated if a decision changed.
