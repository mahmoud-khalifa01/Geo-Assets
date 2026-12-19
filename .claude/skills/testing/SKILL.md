---
name: testing
description: Testing phase for GeoAssets. Use after implementation to derive test cases from acceptance criteria, execute them per the Quality Matrix, log bugs with traceability, verify fixes and produce a test report with a release recommendation.
---

# testing – Phase 5

Precondition: Implementation scope ready. Inputs: AC from features, Quality Matrix, built application. Outputs in `docs/05-testing/`.
Frameworks: ISTQB test design (equivalence classes, boundary values, state transitions), risk-based prioritisation, exploratory charters, WCAG checks, OWASP ASVS checks.

## Steps
1. **Test cases** `test-cases/TC-nnn.md` derived from every AC: id, title, FEAT/AC/TASK links, preconditions, steps, expected result, data, level, priority, automated? (code path). Add boundary/negative cases (e.g. exactly at the duplicate-distance threshold, viewer attempting edit, Arabic/English variants, mobile viewport, 10,000-asset dataset).
2. **Coverage check** against the Quality Matrix: every AC and NFR has ≥ 1 TC, every planned TC id exists.
3. **Execute** in the planned order; record results per run in `runs/<date>-<build>.md` (pass / fail / blocked, evidence).
4. **Bugs** `bugs/BUG-nnn.md`: severity, priority, steps, expected vs actual, environment, evidence, linked TC + FEAT, fix TASK/commit, status. A bug that reveals a missing or wrong requirement becomes a change request, not just a fix.
5. **Verify fixes** and run regression for the affected FEATs.
6. **Test report** `report.md`: coverage vs matrix, pass rate, open bugs by severity, risks, recommendation (go / no-go).
7. **Gate** – `geo-process` traceability check. Exit criteria come from the Quality Matrix (e.g. no open blocker/critical bugs).

## Exit checklist
- [ ] Every AC has an executed TC with a result; every failed TC has a BUG.
- [ ] Exit criteria in the Quality Matrix met or deviations accepted by Owner and Quality reviewer.
- [ ] Matrix TC and BUG columns updated; report approved.
