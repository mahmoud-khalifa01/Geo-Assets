---
name: implementation
description: Implementation phase for GeoAssets. Use after the Technical Planning gate is approved to build tasks from approved specs, with tests, small traceable commits and no out-of-scope work.
---

# implementation – Phase 4

Precondition: Technical Planning = `Approved`. Work only from `docs/03-technical-planning/tasks/TASK-nnn.md`.

## Rules
1. **One task at a time**, in dependency order. Mark the task `In progress` → `Done` in the task file.
2. **Stay inside the spec.** If the spec is wrong, incomplete or contradicts the approved design, stop and write a change request (`geo-process` §5). Do not silently deviate. Record any approved deviation in `docs/04-implementation/deviations.md`.
3. **Commits and branches reference IDs**: branch `task/TASK-012-short-name`; commit subject `TASK-012: add asset create endpoint` and body lists `FEAT-…`, `SCR-…`.
4. **Write tests with the code** for the AC the task covers; link them to the `TC` ids planned in the Quality Matrix (add the code path to the TC file).
5. **Code standards**: follow the architecture ADRs; i18n keys for every user-visible string (Arabic + English); no hard-coded secrets; validate all input server-side; enforce permissions server-side.
6. **Definition of done** for a task: spec implemented, tests written and passing, lint/type checks clean, task AC demonstrated, docs/ADR updated if behaviour or decisions changed, matrix `TASK` row updated with the code location.
7. **Keep the log** `docs/04-implementation/log.md`: what was done per task, links to commits.

## Exit checklist
- [ ] All tasks in the release scope are `Done` and traced to code and tests.
- [ ] No unapproved deviations. Build passes locally and in CI.
- [ ] Owner confirms the scope is ready for Testing.
