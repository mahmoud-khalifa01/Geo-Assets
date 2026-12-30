# Traceability Matrix (Live)

Last updated: 2026-12-30 (Implementation approved; Testing: [run 2](../05-testing/report.md) recorded).

Sources: [requirements/brief digest](../01-analysis/01-brief-digest.md) (BR-001…BR-024), [features/rules/ACs](../01-analysis/03-features.md), [NFRs](../01-analysis/04-nfr.md), [screens](../02-design/02-screens.md), [tasks](../03-technical-planning/tasks/README.md), [Quality Matrix](../03-technical-planning/quality-matrix.md). Live test results/bugs/fixes/retests/release links are in [ledger.md](ledger.md).

**State legend:** `Planned` = specified, not implemented; `Stale` = upstream changed, needs re-approval; `Dropped` = removed, excluded from active counts; `TR pending` = no test result recorded yet. Counts come from the last TR row of each case in the ledger.

**Active inventory check:** 24 BR · 18 FEAT (`FEAT-001…007`, `009…019`) · 28 RULE · 121 AC · 20 NFR · 12 SCR (`001`, `003…009`, `011…014`) · 32 TASK · 24 OpenAPI operations · 141 active TC (`001…046`, `050…113`, `134…144`). **Dropped:** FEAT-008, RULE-006/012/028, SCR-002/SCR-010, TC-047/048/049.

## 1. Requirement → feature/NFR → screen → task → planned test → result

| BR | FEAT / NFR | SCR | Primary TASKs | Planned TC coverage | Result / state |
|----|-----------|-----|---------------|---------------------|----------------|
| BR-001 | FEAT-001, FEAT-002, FEAT-003 | SCR-001, 003, 004, 005, 012, 013, 014 | 002, 004, 005, 006, 015, 017, 018, 019, 021, 028, 029, 031 | TC-001…018, 134…136 | After run 2: 21 Pass, 0 Fail, 0 Blocked |
| BR-002 | FEAT-002, FEAT-003, FEAT-004, FEAT-016 | SCR-003, 004, 005, 011, 012, 013, 014 | 002, 005, 006, 007, 015, 017, 018, 019, 021, 027, 028, 029 | TC-007…025, 091…097, 135…136 | After run 2: 28 Pass, 0 Fail, 0 Blocked |
| BR-003 | FEAT-002, FEAT-009, FEAT-014, FEAT-015 | SCR-003, 004, 005, 006, 012, 014 | 005, 006, 008, 009, 010, 012, 013, 015, 017, 018, 019, 020, 021, 022, 026, 028, 029 | TC-007…012, 044, 050…053, 080…090, 139, 144 | After run 2: 24 Pass, 0 Fail, 0 Blocked |
| BR-004 | FEAT-005, FEAT-006, FEAT-015 | SCR-005, 006, 007, 008 | 002, 005, 007, 008, 009, 010, 012, 014, 017, 020, 021, 022, 023, 024, 025 | TC-026…041, 086…090, 140…144 | After run 2: 25 Pass, 0 Fail, 1 Blocked |
| BR-005 | FEAT-005, FEAT-006, FEAT-009, FEAT-015 | SCR-005, 006, 007, 008 | 002, 005, 007, 008, 009, 010, 012, 014, 017, 020, 021, 022, 023, 024, 025, 026 | TC-026…041, 044, 050…053, 086…090, 139…144 | After run 2: 31 Pass, 0 Fail, 1 Blocked |
| BR-006 | FEAT-005, FEAT-006, FEAT-016 | SCR-006, 007, 008, 013 | 002, 007, 008, 009, 010, 012, 014, 015, 017, 023, 024, 025, 029 | TC-026…041, 091…097, 140…143 | After run 2: 26 Pass, 0 Fail, 1 Blocked |
| BR-007 | FEAT-005, FEAT-006, FEAT-007 | SCR-003, 006, 007, 008, 009 | 002, 005, 007, 008, 009, 010, 011, 012, 013, 014, 015, 017, 022, 023, 024, 025, 026, 027, 029 | TC-026…046, 137…143 | After run 2: 27 Pass, 0 Fail, 1 Blocked |
| BR-008 | FEAT-004 | SCR-011 | 002, 007, 027 | TC-019…025 | After run 2: 7 Pass, 0 Fail, 0 Blocked |
| BR-009 | FEAT-005, FEAT-012 | SCR-007, 008 | 002, 007, 008, 009, 012, 014, 016, 023, 024, 025 | TC-026…033, 065…071, 140…141 | After run 2: 15 Pass, 0 Fail, 2 Blocked |
| BR-010 | FEAT-010, NFR-PERF-001 | SCR-004 | 013, 016, 019, 020, 032 | TC-054…060, 115 | After run 2: 7 Pass, 0 Fail, 1 Blocked |
| BR-011 | FEAT-010 | SCR-004 | 013, 016, 019, 020 | TC-054…060 | After run 2: 6 Pass, 0 Fail, 1 Blocked |
| BR-012 | FEAT-011 | SCR-004 | 019 | TC-061…064 | After run 2: 4 Pass, 0 Fail, 0 Blocked |
| BR-013 | FEAT-014, NFR-PERF-002 | SCR-004, 005 | 012, 013, 019, 020, 021, 032 | TC-080…085, 116 | After run 2: 7 Pass, 0 Fail, 0 Blocked |
| BR-014 | FEAT-013, NFR-PERF-003 | SCR-007, 008 | 014, 024, 025, 030, 032 | TC-072…079, 117 | After run 2: 9 Pass, 0 Fail, 0 Blocked |
| BR-015 | FEAT-016, NFR-PERF-004 | SCR-013 | 015, 029, 032 | TC-091…097, 118 | After run 2: 8 Pass, 0 Fail, 0 Blocked |
| BR-016 | FEAT-016 | SCR-013 | 015, 029 | TC-091…097 | After run 2: 7 Pass, 0 Fail, 0 Blocked |
| BR-017 | FEAT-016 | SCR-013 | 015, 029 | TC-091…097 | After run 2: 7 Pass, 0 Fail, 0 Blocked |
| BR-018 | FEAT-018, NFR-COMP-001 | SCR-003, 004, 007 | 001, 017, 019, 023, 024, 032 | TC-104…108, 130 | After run 2: 3 Pass, 0 Fail, 3 Blocked |
| BR-019 | FEAT-017, NFR-I18N-001 | SCR-001, 003, 006, 007 | 001, 004, 017, 018, 022, 024, 027, 028, 032 | TC-098…103, 127 | After run 2: 7 Pass, 0 Fail, 0 Blocked |
| BR-020 | FEAT-018, NFR-COMP-001 | SCR-003, 004, 007 | 017, 019, 023, 024, 032 | TC-104…108, 130 | After run 2: 3 Pass, 0 Fail, 3 Blocked |
| BR-021 | FEAT-012, FEAT-017, NFR-HOST-001 | SCR-001, 003, 006, 007 | 004, 016, 017, 018, 022, 023, 024, 025, 028, 030, 031, 032 | TC-065…071, 098…103, 131, 133 | After run 2: 14 Pass, 0 Fail, 1 Blocked |
| BR-022 | FEAT-019, NFR-CAP-001, NFR-PERF-001..004 | — (tooling/NFR; UI support via SCR-004/005/013) | 002, 012, 013, 014, 015, 019, 020, 021, 029, 030, 032 | TC-109…118 | After run 2: 10 Pass, 0 Fail, 0 Blocked |
| BR-023 | FEAT-018, NFR-USA-001, NFR-USA-002 | SCR-003, 004, 005, 006, 007, 008, 009, 013 | 017, 019, 020, 021, 022, 023, 024, 025, 026, 028, 029, 032 | TC-104…108, 128…129 | After run 2: 4 Pass, 0 Fail, 3 Blocked |
| BR-024 | FEAT-001, FEAT-002, FEAT-003, FEAT-007, NFR-SEC-001..008 | SCR-001, 003, 004, 006, 009, 012, 014 | 001, 002, 003, 004, 005, 006, 007, 008, 009, 010, 011, 012, 017, 018, 022, 026, 028, 030, 031, 032 | TC-001…018, 042…046, 119…126, 134…138 | After run 2: 34 Pass, 0 Fail, 2 Blocked |

**Coverage check:** all 24 BRs are covered by ≥1 active FEAT or NFR; all 18 active FEATs trace to ≥1 BR; all 20 NFRs are listed in §4; dropped FEAT-008 is excluded. TASK-032 provides cross-cutting verification for NFR evidence without replacing the planned implementing tasks.

## 2. Reverse check: FEAT → BR (active and dropped)

| FEAT | BR | State |
|------|----|-------|
| FEAT-001 | BR-001, BR-024 | Active |
| FEAT-002 | BR-001, BR-002, BR-003, BR-024 | Active |
| FEAT-003 | BR-001, BR-002, BR-024 | Active |
| FEAT-004 | BR-002, BR-008 | Active |
| FEAT-005 | BR-004, BR-005, BR-006, BR-007, BR-009 | Active |
| FEAT-006 | BR-004, BR-005, BR-006, BR-007 | Active |
| FEAT-007 | BR-007, BR-024 | Active |
| FEAT-008 | Q-005 (status history removed; prior BR mapping obsolete) | **Dropped** (ACs/TC-047…049 not counted) |
| FEAT-009 | BR-003, BR-005 | Active |
| FEAT-010 | BR-010, BR-011 | Active |
| FEAT-011 | BR-012 | Active |
| FEAT-012 | BR-009, BR-021 | Active |
| FEAT-013 | BR-014 | Active |
| FEAT-014 | BR-003, BR-013 | Active |
| FEAT-015 | BR-003, BR-004, BR-005 | Active |
| FEAT-016 | BR-002, BR-015, BR-016, BR-017 | Active |
| FEAT-017 | BR-019, BR-021 | Active |
| FEAT-018 | BR-018, BR-020, BR-023 | Active |
| FEAT-019 | BR-022 | Active |

## 3. Reverse check: SCR → FEAT (Design v2)

| SCR | Features covered | State |
|-----|------------------|-------|
| SCR-001 | FEAT-001, FEAT-017 | Active |
| SCR-002 | (was FEAT-001 password change/set-new) | **Dropped** — not built |
| SCR-003 | FEAT-001, FEAT-002, FEAT-007, FEAT-017, FEAT-018 | Active |
| SCR-004 | FEAT-002, FEAT-010, FEAT-011, FEAT-014 | Active |
| SCR-005 | FEAT-014, FEAT-015 | Active |
| SCR-006 | FEAT-006, FEAT-007, FEAT-009, FEAT-017 | Active |
| SCR-007 | FEAT-005, FEAT-006, FEAT-012, FEAT-017, FEAT-018 | Active |
| SCR-008 | FEAT-005, FEAT-006, FEAT-012, FEAT-013 | Active |
| SCR-009 | FEAT-007 | Active |
| SCR-010 | (was FEAT-007 deleted assets) | **Dropped** — not built |
| SCR-011 | FEAT-004 | Active |
| SCR-012 | FEAT-002, FEAT-003 | Active |
| SCR-013 | FEAT-002, FEAT-016 | Active |
| SCR-014 | FEAT-001, FEAT-002, FEAT-007, FEAT-009 | Active |

## 4. NFR → source → tasks → planned test → result

| NFR | Source | TASKs | TC | Result / state |
|-----|--------|-------|----|----------------|
| NFR-CAP-001 | BR-022, Q-028, Q-032 | 030, 032 | TC-114 | After run 2: 1 Pass, 0 Fail, 0 Blocked |
| NFR-PERF-001 | BR-010, BR-022, Q-028 | 013, 019, 032 | TC-115 | After run 2: 1 Pass, 0 Fail, 0 Blocked |
| NFR-PERF-002 | BR-013, BR-022, Q-028 | 012, 020, 032 | TC-116 | After run 2: 1 Pass, 0 Fail, 0 Blocked |
| NFR-PERF-003 | BR-014, Q-011 | 014, 032 | TC-117 | After run 2: 1 Pass, 0 Fail, 0 Blocked |
| NFR-PERF-004 | BR-015…017, Q-028 | 015, 029, 032 | TC-118 | After run 2: 1 Pass, 0 Fail, 0 Blocked |
| NFR-SEC-001 | BR-024 | 031, 032 | TC-119 | After run 2: 0 Pass, 0 Fail, 1 Blocked |
| NFR-SEC-002 | BR-024, Q-016, A-12 (resolved) | 004, 006, 032 | TC-120 | After run 2: 1 Pass, 0 Fail, 0 Blocked |
| NFR-SEC-003 | BR-024 | 005, 032 | TC-121 | After run 2: 1 Pass, 0 Fail, 0 Blocked |
| NFR-SEC-004 | BR-024, A-12 (resolved) | 004, 005, 006, 032 | TC-122 | After run 2: 1 Pass, 0 Fail, 0 Blocked |
| NFR-SEC-005 | BR-024, Q-024 | 008, 032 | TC-123 | After run 2: 1 Pass, 0 Fail, 0 Blocked |
| NFR-SEC-006 | BR-024 | 003, 032 | TC-124 | After run 2: 0 Pass, 0 Fail, 1 Blocked |
| NFR-SEC-007 | Q-019 | 003, 004, 006, 009, 010, 011, 032 | TC-125 | After run 2: 1 Pass, 0 Fail, 0 Blocked |
| NFR-SEC-008 | BR-024, Q-015 | 002, 030, 031, 032 | TC-126 | After run 2: 1 Pass, 0 Fail, 0 Blocked |
| NFR-I18N-001 | BR-019, Q-020, A-06 (resolved) | 001, 017, 027, 029, 032 | TC-127 | After run 2: 1 Pass, 0 Fail, 0 Blocked |
| NFR-USA-001 | BR-023 | 024, 032 | TC-128 | After run 2: 0 Pass, 0 Fail, 1 Blocked |
| NFR-USA-002 | BR-023, BR-020 | 017, 024, 032 | TC-129 | After run 2: 1 Pass, 0 Fail, 0 Blocked |
| NFR-COMP-001 | BR-018, BR-020, Q-029 | 032 | TC-130 | After run 2: 0 Pass, 0 Fail, 1 Blocked |
| NFR-HOST-001 | BR-021, BR-024, Q-015 | 016, 030, 031, 032 | TC-131 | After run 2: 1 Pass, 0 Fail, 0 Blocked |
| NFR-AVAIL-001 | Q-031 (no BR source in analysis) | 031 | TC-132 | After run 2: 0 Pass, 0 Fail, 1 Blocked |
| NFR-MAINT-001 | Q-011, A-09, A-12 (resolved) | 002, 003, 004, 014, 016, 031 | TC-133 | After run 2: 1 Pass, 0 Fail, 0 Blocked |

## 5. Reverse check: TASK → features/NFRs

| TASK | Features / acceptance scope | NFRs / notes | State |
|------|------------------------------|--------------|-------|
| TASK-001 | Enabler: FEAT-017, FEAT-018, all features (scaffold/CI) | NFR-I18N-001, NFR-COMP-001 | In progress |
| TASK-002 | Supporting: FEAT-001, 003, 004, 005, 006, 007, 009, 013, 014, 016, 019 (schema/bootstrap) | NFR-SEC-008, MAINT-001, HOST-001 | In progress |
| TASK-003 | Enabler: all backend features (API config/errors/validation/logging/OpenAPI) | NFR-SEC-006, 007, 008; MAINT-001 | In progress |
| TASK-004 | FEAT-001, FEAT-017 | NFR-SEC-001, 002, 004, 007; MAINT-001 | In progress |
| TASK-005 | FEAT-002, FEAT-006, FEAT-007 | NFR-SEC-003, 004 | In progress |
| TASK-006 | FEAT-003, FEAT-001, FEAT-002 | NFR-SEC-002, 004, 007, 008 | In progress |
| TASK-007 | FEAT-004, FEAT-005, FEAT-006, FEAT-007 | NFR-I18N-001, MAINT-001 | In progress |
| TASK-008 | FEAT-005, FEAT-006, FEAT-009 | NFR-SEC-005, 008 | In progress |
| TASK-009 | FEAT-005, FEAT-009, FEAT-007 | NFR-SEC-003, 007, 008; MAINT-001 | In progress |
| TASK-010 | FEAT-006, FEAT-007, FEAT-009 | NFR-SEC-007, MAINT-001 | In progress |
| TASK-011 | FEAT-007, FEAT-009, FEAT-004 | Archive/NFR-SEC guard with TASK-005 | In progress |
| TASK-012 | FEAT-014, FEAT-015, FEAT-005, FEAT-010 (shared filter) | NFR-PERF-002, SEC-006 | In progress |
| TASK-013 | FEAT-010, FEAT-014, FEAT-007 (active visibility) | NFR-CAP-001, PERF-001 | In progress |
| TASK-014 | FEAT-013, FEAT-005, FEAT-006, FEAT-012 | NFR-PERF-003, MAINT-001 | In progress |
| TASK-015 | FEAT-016, FEAT-002, FEAT-007 | NFR-PERF-004 | In progress |
| TASK-016 | FEAT-010, FEAT-012 | NFR-HOST-001, MAINT-001 | In progress |
| TASK-017 | FEAT-001, FEAT-002, FEAT-017, FEAT-018, FEAT-016, FEAT-006, FEAT-007, FEAT-009 | NFR-I18N-001, USA-002, COMP-001, SEC-001/006 | In progress |
| TASK-018 | FEAT-001, FEAT-017, FEAT-002 | NFR-I18N-001, SEC-002/004, USA-002 | In progress |
| TASK-019 | FEAT-010, FEAT-011, FEAT-014, FEAT-018, FEAT-002 | NFR-PERF-001, CAP-001, USA-002 | In progress |
| TASK-020 | FEAT-014, FEAT-010, FEAT-015 | NFR-PERF-002, I18N-001, USA-002 | In progress |
| TASK-021 | FEAT-015, FEAT-014, FEAT-002 | NFR-PERF-002, I18N-001, COMP-001 | In progress |
| TASK-022 | FEAT-009, FEAT-017, FEAT-006, FEAT-007 | NFR-I18N-001, USA-002, PERF-001 | In progress |
| TASK-023 | FEAT-012, FEAT-005, FEAT-006, FEAT-018 | NFR-USA-002, I18N-001, COMP-001 | In progress |
| TASK-024 | FEAT-005, FEAT-006, FEAT-013, FEAT-012, FEAT-017, FEAT-018 | NFR-I18N-001, USA-001/002, COMP-001, PERF-001 | In progress |
| TASK-025 | FEAT-013, FEAT-005, FEAT-006, FEAT-012 | NFR-I18N-001, USA-002, COMP-001 | In progress |
| TASK-026 | FEAT-007, FEAT-009 | NFR-I18N-001, USA-002 | In progress |
| TASK-027 | FEAT-004, FEAT-007 | NFR-I18N-001, USA-002, COMP-001 | In progress |
| TASK-028 | FEAT-003, FEAT-001, FEAT-002, FEAT-017 | NFR-I18N-001, USA-002, COMP-001, SEC-002/004 | In progress |
| TASK-029 | FEAT-016, FEAT-002, FEAT-007 | NFR-PERF-004, I18N-001, USA-002, COMP-001 | In progress |
| TASK-030 | FEAT-019, FEAT-013, FEAT-015, FEAT-016 (demo/perf dataset) | NFR-CAP-001, PERF-001–004, SEC-008, HOST-001 | In progress |
| TASK-031 | Supporting: FEAT-001 (Secure session), FEAT-010 (map/CSP), FEAT-019 (demo stack) | NFR-SEC-001/005/006/008, AVAIL-001, HOST-001, MAINT-001 | In progress |
| TASK-032 | Verification: FEAT-018.AC4 + all active features/NFR evidence | All NFR-SEC/PERF/CAP/USA/I18N/COMP/HOST/AVAIL/MAINT tests | In progress |

## 6. Dropped registry and change state

| Item | Reason | Source | Handling |
|------|--------|--------|----------|
| FEAT-008 (status history) | Excluded from scope | Q-005 / decisions 2026-12-23 | Dropped; no task/screen/test active |
| RULE-006, RULE-012, RULE-028 | Associated rules removed | Analysis v2 | Dropped; not referenced by active ACs |
| SCR-002 (set/change password) | No forced change; Admin-only resets | Q-005 / Design v2 | Dropped; not in active 12 screens/prototype |
| SCR-010 (deleted/archived assets) | No restore/list archived | Q-004 / Design v2 | Dropped; not in active 12 screens/prototype |
| TC-047, TC-048, TC-049 | Tests for dropped FEAT-008 | Quality Matrix | Dropped; excluded from 141 active TCs |

- **Stale items:** none in approved-scope design/technical rows after the 2026-12-23 update; *future changes create entries in [change-requests.md](../process/change-requests.md) and mark affected rows Stale.*
- **Live result details:** [ledger.md](ledger.md) (task commits, TR results, BUG/fix/retest, REL). No test result rows exist yet; all active tests are planned.
