# Change Requests

Project: GeoAssets · Process: [PROCESS.md](PROCESS.md) · Profile: [project-profile.md](project-profile.md)

A change request (`CR-nnn`) is required whenever a new/changed requirement, scope gap, technical constraint or failing test reveals that an approved artifact is missing or wrong. Bugs that are pure implementation defects against an approved spec stay in `BUG-nnn`; if fixing requires changing the spec/acceptance criteria/design/contract, open a CR first.

## Open change requests

| CR | Date | Requested by | What / why | Affected IDs | Earliest affected phase | Decision | Status |
|----|------|--------------|------------|--------------|-------------------------|----------|--------|
| CR-001 | 2026-12-24 | Execution team / Tech lead | Replace Node.js/Fastify + PostgreSQL/PostGIS + cookie-session auth with .NET + JWT + MS SQL Server, to better support future mobile client and avoid rewriting auth/validation when extending. | ADR-001, ADR-002, ADR-005, ADR-012, TASK-001…006, `02-data-physical.md`, `api/openapi.yaml`, `packages/shared`, `03-security-and-compliance.md`, `01-architecture.md`, `05-execution-plan.md`, `quality-matrix.md`, `STATUS.md` | Technical Planning / Implementation | Pending Project Owner approval | Open |

## Closed change requests

_None recorded yet._

## Change-request log

| CR | Date | Requested by | What / why | Affected IDs | Earliest affected phase | Decision (approver, date) | Downstream marked Stale | Status |
|----|------|--------------|------------|--------------|-------------------------|---------------------------|--------------------------|--------|
| CR-001 | 2026-12-24 | Execution team / Tech lead | Replace Node.js/Fastify + PostgreSQL/PostGIS + cookie-session auth with .NET + JWT + MS SQL Server, to better support future mobile client and avoid rewriting auth/validation when extending. | ADR-001, ADR-002, ADR-005, ADR-012, TASK-001…006, `02-data-physical.md`, `api/openapi.yaml`, `packages/shared`, `03-security-and-compliance.md`, `01-architecture.md`, `05-execution-plan.md`, `quality-matrix.md`, `STATUS.md` | Technical Planning / Implementation | Pending Project Owner approval | To be marked Stale upon approval | Open |
| _–_ | | | | | | | | | |

## How to open a CR

1. Add the next unused `CR-nnn` row (never reuse IDs) with what/why, affected IDs (BR/FEAT/AC/RULE/NFR/SCR/ADR/TASK/TC), earliest phase, and proposed impact on effort/calendar/tests.
2. Mark dependent downstream matrix/ledger rows `Stale` and set the earliest affected phase to `Changes required` in [STATUS.md](STATUS.md).
3. Present the CR to the gate approver(s) for that phase. Record their **actual** decision (approved / rejected / changes required), date and name/role in the table and approval log. Do not treat an AI recommendation or chat discussion as approval.
4. Once approved, update the upstream artifact, run the traceability check, cascade changed downstream specs/tasks/tests/estimates, and update affected ADRs/profile facts. Removed items stay listed as `Dropped`; IDs are never reused.
5. When all downstream updates and checks are complete, close the CR (status `Closed`, closure commit) and record any gate re-approval in `STATUS.md`.

## Relationship to bugs

- **BUG-nnn:** implementation does not meet an approved spec. Log in the ledger/testing bug log with TC/AC/FEAT/TASK and fix commit; retest with a new TR.
- **CR-nnn:** approved spec/design/plan is missing, wrong or must change. Open before coding the change; downstream artifacts are not silently rewritten.
