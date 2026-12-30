# Test plan

Phase: Testing · Version 1 · 2026-12-30 · Build to test: `da9e626` with the fixes of run 1
**State after run 2, 2026-12-30: 131 Pass, 0 Fail, 10 Blocked. See the [test report](report.md).**

- [Coverage matrix](coverage-matrix.md): requirement → test case → existing tests → gaps
- [Test cases](test-cases/): one file for each feature and [one for the NFRs](test-cases/NFR.md)
- Results go to the [ledger](../traceability/ledger.md), run summaries to [runs/](runs/), the summary is the [report](report.md).

## 1. Scope

141 active cases: 121 acceptance criteria and 20 NFRs, with the ids of the approved [Quality Matrix](../03-technical-planning/quality-matrix.md). Dropped and not counted: TC-047, 048, 049. The checks made during implementation ([2026-12-29](../04-implementation/evidence/2026-12-29-nfr-measurements.md), [2026-12-30](../04-implementation/evidence/2026-12-30-verification.md)) are not results of this phase.

## 2. Priorities

| Priority | Meaning | On failure |
|----------|---------|------------|
| P1 | Core task, data integrity, access or security | Blocks the recommendation until fixed or accepted in writing |
| P2 | Supporting function, convenience, documentation of a value | Fixed, or listed as a known limit |
| P3 | Appearance | Listed |

## 3. Test data

| Name | Content |
|------|---------|
| D-USERS | Admins A1 (`qa.admin1`) and A2 (`qa.admin2`), Viewer V1 (`qa.viewer1`), deactivated Viewer X1 (`qa.inactive`). Passwords are generated for each run and not stored in the repository |
| D-ASSETS | S01 light pole, good, Arabic name, notes, photo · S02 tree, needs maintenance, no photo, no notes · S03 sign, out of service · S04 archived light pole · S05 asset in an inactive category |
| D-NEAR | P0 = 24.700000, 46.700000 with active light poles at 9.9, 10.0 and 10.1 m, a sign at 3 m and an archived light pole at 2 m |
| D-POINTS | The places named in TC-141 |
| D-SEARCH | Names with alef and hamza forms, ya and alef maqsura, ta marbuta, diacritics, tatweel, upper and lower case, `%` and `_`; one word that is only in notes |
| D-IMG | Valid JPEG and PNG, SVG and text under a wrong name, GIF, truncated JPEG, 5 MB and 5 MB + 1 byte, JPEG with GPS data and rotation, 6,000 px wide, more than 50 megapixels |
| D-EMPTY / D-SEED-10K / D-SEED-50K | Empty system; `seed`; `seed --count 50000` |

Synthetic data only.

## 4. Rules for execution

1. Every browser case runs in Arabic and in English.
2. A case passes only when all its steps, variants and expected results were checked. An existing automated test counts only for what it really checks.
3. Every attempt gets a new TR row with commit, environment and evidence. A failure gets a BUG row; a retest gets another TR row.
4. A failure is repeated three times before it is recorded, to rule out the environment.
5. A wrong or missing requirement becomes a CR, not a silent change.
6. The stack is separate from the demo data of the Project Owner.

## 5. Order

| Step | Cases | Environment |
|------|-------|-------------|
| 1. Smoke | TC-001, 004, 007, 027, 042, 054, 080, 091, 121 | Docker stack |
| 2. Existing suites | All cases marked *Automated* | Docker stack; PostGIS |
| 3. Close the gaps | G-01 to G-04 of the coverage matrix | As step 2 |
| 4. Browsers and phones | TC-107, 130, then 032, 059, 067, 106 | Chrome, Edge, Firefox, WebKit; real devices |
| 5. Measurements | TC-078, 090, 097, 114 to 118 | Conditions of the [NFR plan](../03-technical-planning/04-nfr-plan.md) |
| 6. Security and operation | TC-119 to 126, 131 to 133 | Docker stack |
| 7. People | TC-128 | Public demo or a local network |

## 6. Entry criteria

| Criterion | State on 2026-12-30 |
|-----------|---------------------|
| Technical Planning and Implementation approved | Met ([STATUS](../process/STATUS.md)) |
| No open Blocker or Critical bug | Met: none recorded |
| Environment and seed available | Met |
| CI green | Met: green on `main` for `da9e626` |

## 7. Exit criteria (from the Quality Matrix)

- Every active case has a result; blocked ones have a reason and an owner.
- No open Blocker or Critical bug, at most three Major ones with an accepted workaround.
- Security, performance, accessibility and language checks recorded; the 12 screens reviewed in both languages.

## 8. Decisions of the Project Owner

Asked before execution; the recommended option was approved for all four in chat on 2026-12-30.

| # | Question | Decision |
|---|----------|----------|
| TQ-01 | The criteria refuse any point outside Saudi Arabia, but the application checked a rectangle that also contained Kuwait City, Doha, Manama, Abu Dhabi and Amman. | Check the real outline: [CR-011](../process/change-requests.md), implemented before execution |
| TQ-02 | NFR-SEC-002 asks for comparable answer times for unknown usernames and wrong passwords, without a limit. | The medians differ by less than 20% (TC-120) |
| TQ-03 | TC-128 needs five people; TC-032, 059, 067, 106, 107 and 130 need real phones. | The Project Owner provides people and devices before the presentation. These cases wait until then; phones also need the public demo (CR-008) |
| TQ-04 | The code, its tests and these cases were written by the same AI. Who judges the results? | Independent test agents, and a person reviews the failures and a sample of the results. **Changed on 2026-12-30:** no more agents, because of their cost; the test lead goes on with the `testing` skill and Playwright, so the review by a person matters more |
