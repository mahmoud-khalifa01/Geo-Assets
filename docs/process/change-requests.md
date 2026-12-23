# Change Requests

Project: GeoAssets · Process: [PROCESS.md](PROCESS.md) · Profile: [project-profile.md](project-profile.md)

A change request (`CR-nnn`) is required whenever a new/changed requirement, scope gap, technical constraint or failing test reveals that an approved artifact is missing or wrong. Bugs that are pure implementation defects against an approved spec stay in `BUG-nnn`; if fixing requires changing the spec/acceptance criteria/design/contract, open a CR first.

## Open change requests

_None as of 2026-12-23._ The 2026-12-23 stakeholder decisions were incorporated during Analysis v2 before any gate approval and are recorded in [05-provisional-decisions.md](../01-analysis/05-provisional-decisions.md), not as later-phase CRs.

## Closed change requests

_None recorded yet._

## Change-request log

| CR | Date | Requested by | What / why | Affected IDs | Earliest affected phase | Decision (approver, date) | Downstream marked Stale | Status |
|----|------|--------------|------------|--------------|-------------------------|---------------------------|--------------------------|--------|
| _–_ | | | | | | | | |

## How to open a CR

1. Add the next unused `CR-nnn` row (never reuse IDs) with what/why, affected IDs (BR/FEAT/AC/RULE/NFR/SCR/ADR/TASK/TC), earliest phase, and proposed impact on effort/calendar/tests.
2. Mark dependent downstream matrix/ledger rows `Stale` and set the earliest affected phase to `Changes required` in [STATUS.md](STATUS.md).
3. Present the CR to the gate approver(s) for that phase. Record their **actual** decision (approved / rejected / changes required), date and name/role in the table and approval log. Do not treat an AI recommendation or chat discussion as approval.
4. Once approved, update the upstream artifact, run the traceability check, cascade changed downstream specs/tasks/tests/estimates, and update affected ADRs/profile facts. Removed items stay listed as `Dropped`; IDs are never reused.
5. When all downstream updates and checks are complete, close the CR (status `Closed`, closure commit) and record any gate re-approval in `STATUS.md`.

## Relationship to bugs

- **BUG-nnn:** implementation does not meet an approved spec. Log in the ledger/testing bug log with TC/AC/FEAT/TASK and fix commit; retest with a new TR.
- **CR-nnn:** approved spec/design/plan is missing, wrong or must change. Open before coding the change; downstream artifacts are not silently rewritten.
