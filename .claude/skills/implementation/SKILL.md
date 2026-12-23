---
name: implementation
description: Implementation phase for any project using this workflow. Use only after the Technical Planning gate is approved to build tasks from approved specs, with tests linked to planned TC ids, traceable commits, live ledger updates and no out-of-scope work.
---

# implementation – Phase 4

Precondition: Technical Planning = `Approved` in `STATUS.md`. Read `PROCESS.md`, `project-profile.md`, the approved execution plan and the task file for the current task. Work only from approved `TASK-nnn` specifications.

## Rules and steps
1. **One task at a time** in dependency order. Mark its status `In progress` in the task file/ledger only when work actually starts; mark `Done` only when its DoD and human review sign-off are complete.
2. **Stay inside the spec and project guardrails.** If the spec is wrong, incomplete, contradicts approved design/constraints, or a new requirement appears, stop and raise a `CR-nnn` per `PROCESS.md`/`change-requests.md`. Never silently deviate. Record approved implementation deviations in `docs/04-implementation/deviations.md`.
3. **Implement and test together.** For each task's acceptance criteria and planned tests: write unit/integration/E2E/security tests as specified, naming automated tests with their `TC-nnn` prefix. Run lint, type checks, tests and relevant validations locally/CI.
4. **Follow profile architecture:** shared contracts/types, i18n keys for every visible string in required languages, server-side validation/authorization, accessible/responsive UI, no secrets/default credentials in repo/logs, no forbidden scope or unapproved external services.
5. **Traceable commits:** small commits per task/change; subject `TASK-nnn: summary`; body/links reference `FEAT`, `AC`, `SCR`, `TC`, `ADR` as applicable. Do not commit generated secrets, large artifacts or unrelated edits.
6. **Update live records as work happens:**
   - `docs/traceability/ledger.md`: task implementation status, code paths/commits/tests added; only record a `TR-nnn` result if a test was actually executed (with TC, commit, environment, outcome, evidence). Unrun tests stay planned.
   - `docs/traceability/matrix.md`: code/task status only where the phase column belongs; do not overwrite upstream or historical results.
   - `docs/04-implementation/log.md`: what was done per task with commit/test links and any issues.
   - If a found defect is against approved spec, note it; full bug/retest handling occurs in Testing (or log early bug with retest evidence).
7. **Human review:** a designated reviewer checks diff against the task spec/AC/guardrails and test evidence before task completion. Record reviewer/date/decision; fix findings and re-run checks.
8. **Exit:** all tasks in the release scope are `Done`, tests planned for implementation are added and passing, CI green, traceability check run, no unapproved deviations. Then request the owner to declare Implementation complete and move to Testing per `STATUS.md`.

## Exit checklist
- [ ] All scoped tasks `Done`, each traced to code/commits and planned tests.
- [ ] Implementation tests added/passing; evidence recorded via truthful TR rows where run; known gaps listed.
- [ ] No unapproved deviations or out-of-scope work; guardrails intact.
- [ ] Build/lint/type checks/CI green; review sign-offs recorded; traceability check clean.
- [ ] Gate/transition recorded in STATUS.md before Testing starts.
