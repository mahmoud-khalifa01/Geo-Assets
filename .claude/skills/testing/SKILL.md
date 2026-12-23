---
name: testing
description: Testing phase for any project using this workflow. Use after implementation to derive detailed test cases from acceptance criteria and NFRs, execute them per the Quality Matrix, append live test results, log bugs with traceability, verify fixes and retests, and produce a test report with a release recommendation.
---

# testing – Phase 5

Precondition: Implementation transition recorded (`Ready for Testing`/equivalent) in `STATUS.md`; read `PROCESS.md`, `project-profile.md`, approved AC/NFRs, Quality Matrix, task specs, and implementation log. Outputs: project's testing folder (default `docs/05-testing/`) plus live `docs/traceability/ledger.md`.

Suggested frameworks: ISTQB test design (equivalence classes, boundaries, state transitions, decision tables), risk-based prioritisation, exploratory charters, accessibility (e.g. WCAG), security (e.g. OWASP ASVS) and NFR measurement protocols from the approved plan.

## Steps
1. **Detailed test cases** (`test-cases/TC-nnn.md` or equivalent) derived from active ACs/NFRs and planned TC ids:
   - id, title, links to FEAT/AC/NFR/TASK, preconditions, steps/data variants, expected result, level, priority, automation/code path.
   - Include boundary/negative/role/permission/state/data-refresh/language-direction/mobile/performance cases required by the specs. Do not change planned IDs; dropped TCs stay marked and excluded.
2. **Coverage check:** every active AC and NFR has ≥1 active detailed TC; every planned active TC exists or has an approved CR for change; every TC maps to at least one task/implementation area. No active coverage gaps through the matrix.
3. **Execution and evidence:** run in the planned order/environment/build. Append an append-only `TR-nnn` row per execution/attempt in `ledger.md` (and run summary in `docs/05-testing/runs/`): date, tester/runner, environment, commit/build, TC, outcome (Pass/Fail/Blocked/Not run as executed), evidence, linked BUG if fail. Never overwrite a prior result or pre-fill passes.
4. **Bug handling:** every failed TC creates `BUG-nnn` with severity, priority, environment/build, steps, expected vs actual, evidence, linked TR/TC/AC/FEAT/NFR/TASK and status. A finding showing missing/wrong requirement becomes a `CR-nnn` first, not a silent spec change. Fixing/retesting links fix TASK/commit and a **new** `TR` row linked to the original bug/failure; regress affected features. Reopen if retest fails.
5. **NFR and non-UI verification:** record security, performance/capacity, accessibility, bilingual/RTL, compatibility/device, usability, operational/backup/restore and config-change results with measured values and conditions; a planned NFR without evidence remains unverified.
6. **Test report** `report.md`: scope, build/commit, coverage vs matrix (active/dropped counts), pass/fail/blocked rates, open bugs by severity, NFR evidence summary, risks/limitations, clear recommendation (go / no-go or conditional with approved waiver/CR). Update matrix/ledger links.
7. **Gate:** run `geo-process` traceability check; confirm exit criteria in Quality Matrix (e.g. no open Blocker/Critical; accepted waivers documented). Request approval and record decision in `STATUS.md` before Release starts.

## Exit checklist
- [ ] Every active AC/NFR has an executed TC result (Pass/Fail/Blocked with reason); dropped TCs not counted.
- [ ] Every failed TC has a BUG linked to fix commit/task and retest TR; open bugs classified/approved.
- [ ] Exit criteria met or deviations explicitly accepted by approver with CR/waiver.
- [ ] Ledger/matrix/report updated; traceability check clean; testing gate recorded in STATUS.md.
