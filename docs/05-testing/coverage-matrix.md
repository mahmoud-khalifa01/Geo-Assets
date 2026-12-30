# Coverage matrix

Phase: Testing · Version 1 · 2026-12-30 · Build to test: see the [test plan](README.md). **No test has been executed in this phase; nothing here is a result.** Results go to the [ledger](../traceability/ledger.md).

"Existing" shows at which levels a test with the TC id is already in the repository: U unit, I API with a database, C component (web code in a simulated browser), E real browser. It says that a test exists, not that it covers every variant of the case or that it passed.

## 1. Totals

| | Count |
|---|---|
| Active acceptance criteria / with a test case | 121 / 121 |
| NFRs / with a test case | 20 / 20 |
| Active test cases | 141 (TC-047 to 049 stay dropped) |
| Priority P1 / P2 / P3 | 89 / 51 / 1 |
| Cases with a planned level U, I or E that has no test yet | **62** |
| — of these, a new browser test is needed | **51** |
| Cases whose browser test runs in English only | **47** |

## 2. By feature

| Feature | Criteria | Cases | P1 | Missing a level |
|---|---|---|---|---|
| [FEAT-001](test-cases/FEAT-001.md) Login and logout | 7 | 7 | 6 | 2 |
| [FEAT-002](test-cases/FEAT-002.md) Role-based access control | 6 | 6 | 4 | 3 |
| [FEAT-003](test-cases/FEAT-003.md) Manage users | 8 | 8 | 5 | 5 |
| [FEAT-004](test-cases/FEAT-004.md) Manage asset categories | 7 | 7 | 4 | 1 |
| [FEAT-005](test-cases/FEAT-005.md) Register asset | 10 | 10 | 7 | 6 |
| [FEAT-006](test-cases/FEAT-006.md) Edit asset | 10 | 10 | 7 | 4 |
| [FEAT-007](test-cases/FEAT-007.md) Archive asset (soft delete) | 6 | 6 | 5 | 3 |
| [FEAT-009](test-cases/FEAT-009.md) View asset details | 6 | 6 | 3 | 5 |
| [FEAT-010](test-cases/FEAT-010.md) Map of all assets with status symbology | 7 | 7 | 4 | 2 |
| [FEAT-011](test-cases/FEAT-011.md) Asset information on map selection | 4 | 4 | 1 | 1 |
| [FEAT-012](test-cases/FEAT-012.md) Location picker (map and GPS) | 7 | 7 | 4 | 2 |
| [FEAT-013](test-cases/FEAT-013.md) Nearby asset detection | 8 | 8 | 7 | 5 |
| [FEAT-014](test-cases/FEAT-014.md) Search and filter | 6 | 6 | 4 | 2 |
| [FEAT-015](test-cases/FEAT-015.md) Assets list | 6 | 6 | 2 | 6 |
| [FEAT-016](test-cases/FEAT-016.md) Dashboard | 7 | 7 | 5 | 5 |
| [FEAT-017](test-cases/FEAT-017.md) Bilingual interface (Arabic / English) | 6 | 6 | 4 | 4 |
| [FEAT-018](test-cases/FEAT-018.md) Responsive and mobile experience | 5 | 5 | 3 | 2 |
| [FEAT-019](test-cases/FEAT-019.md) Demo data seeding (POC tooling) | 5 | 5 | 2 | 0 |
| [NFR](test-cases/NFR.md) | 20 | 20 | 12 | 4 |

## 3. Requirement to test case

| Requirement | BR | Screen | Task | TC | Prio | Planned levels | Existing | Missing | Execution |
|---|---|---|---|---|---|---|---|---|---|
| FEAT-001.AC1 | 001, 024 | 001 | 004, 018 | TC-001 | P1 | I, E | ICE | – | Automated |
| FEAT-001.AC2 | 001, 024 | 001 | 004, 018 | TC-002 | P1 | I, E, S | ICE | – | Automated |
| FEAT-001.AC3 | 001, 024 | 001 | 004, 006 | TC-003 | P1 | I, S | I | – | Automated |
| FEAT-001.AC4 | 001, 024 | 003, 014 | 004, 017, 018 | TC-004 | P1 | I, E, S | ICE | – | Automated |
| FEAT-001.AC5 | 001, 024 | 003 | 004, 017, 018 | TC-006 | P1 | I, E | ICE | – | Automated |
| FEAT-001.AC6 | 001, 024 | 001 | 004, 018 | TC-134 | P1 | I, E, S | IC | E | Automated below E; **new E2E** |
| FEAT-001.AC7 | 001, 024 | 001 | 004, 006, 018, 028 | TC-005 | P2 | I, E | IC | E | Automated below E; **new E2E** |
| FEAT-002.AC1 | 001, 002, 003, 024 | 003 | 017, 018 | TC-007 | P1 | E | CE (E: en) | – | Automated |
| FEAT-002.AC2 | 001, 002, 003, 024 | 014 | 005 | TC-008 | P1 | I, S | I | – | Automated |
| FEAT-002.AC3 | 001, 002, 003, 024 | 013 | 005, 015, 029 | TC-009 | P2 | I, E, S | IC | E | Automated below E; **new E2E** |
| FEAT-002.AC4 | 001, 002, 003, 024 | 004 | 017, 019, 021 | TC-010 | P1 | E | E (E: en) | – | Automated |
| FEAT-002.AC5 | 001, 002, 003, 024 | 003 | 005, 006, 017 | TC-011 | P2 | I, E | IC | E | Automated below E; **new E2E** |
| FEAT-002.AC6 | 001, 002, 003, 024 | 012 | 005, 006 | TC-012 | P1 | I, E | I | E | Automated below E; **new E2E** |
| FEAT-003.AC1 | 001, 002, 024 | 012 | 006, 028 | TC-013 | P1 | E | ICE (E: en) | – | Automated |
| FEAT-003.AC2 | 001, 002, 024 | 012 | 006, 028 | TC-014 | P1 | I, E | IC | E | Automated below E; **new E2E** |
| FEAT-003.AC3 | 001, 002, 024 | 012 | 006, 028 | TC-015 | P2 | I, E | IC | E | Automated below E; **new E2E** |
| FEAT-003.AC4 | 001, 002, 024 | 012 | 005, 006, 028 | TC-016 | P1 | I, E, S | IE (E: en) | – | Automated |
| FEAT-003.AC5 | 001, 002, 024 | 012 | 006, 028 | TC-017 | P1 | I, E | IC | E | Automated below E; **new E2E** |
| FEAT-003.AC6 | 001, 002, 024 | 012 | 006, 028 | TC-135 | P1 | I, E | ICE (E: en) | – | Automated |
| FEAT-003.AC7 | 001, 002, 024 | 012 | 006, 028 | TC-018 | P2 | E | IC | E | Automated below E; **new E2E** |
| FEAT-003.AC8 | 001, 002, 024 | 012 | 006, 028 | TC-136 | P2 | I, E | I | E | Automated below E; **new E2E** |
| FEAT-004.AC1 | 002, 008 | 011 | 007, 027 | TC-019 | P1 | I, E, L | ICE (E: en) | – | Automated |
| FEAT-004.AC2 | 002, 008 | 011 | 007, 027 | TC-020 | P1 | I, E | ICE (E: en) | – | Automated |
| FEAT-004.AC3 | 002, 008 | 011 | 007, 027 | TC-021 | P2 | I, E, S | IE (E: en) | – | Automated |
| FEAT-004.AC4 | 002, 008 | 011 | 007, 027 | TC-022 | P2 | I, E | ICE (E: en) | – | Automated |
| FEAT-004.AC5 | 002, 008 | 011 | 007, 011, 027 | TC-023 | P1 | I, E | ICE (E: en) | – | Automated |
| FEAT-004.AC6 | 002, 008 | 011 | 007, 024, 027 | TC-024 | P1 | E | UC | E | Automated below E; **new E2E** |
| FEAT-004.AC7 | 002, 008 | 011 | 017, 027 | TC-025 | P2 | E | E (E: en) | – | Automated |
| FEAT-005.AC1 | 004, 005, 006, 007, 009 | 007 | 024 | TC-026 | P2 | I, E | CE (E: en) | I | Automated; **new I** |
| FEAT-005.AC2 | 004, 005, 006, 007, 009 | 007 | 009, 012, 013, 015, 019, 024, 029 | TC-027 | P1 | I, E | ICE (E: en) | – | Automated |
| FEAT-005.AC3 | 004, 005, 006, 007, 009 | 007 | 009, 024 | TC-028 | P1 | I, E | IC | E | Automated below E; **new E2E** |
| FEAT-005.AC4 | 004, 005, 006, 007, 009 | 007 | 008, 024 | TC-029 | P1 | I, E, S | IC | E | Automated below E; **new E2E** |
| FEAT-005.AC5 | 004, 005, 006, 007, 009 | 007 | 009 | TC-030 | P1 | I | I | – | Automated |
| FEAT-005.AC6 | 004, 005, 006, 007, 009 | 007 | 009, 024 | TC-031 | P1 | I, E, L | IC | E | Automated below E; **new E2E** |
| FEAT-005.AC7 | 004, 005, 006, 007, 009 | 007 | 024 | TC-032 | P2 | E, M | E (E: en) | – | Automated + real devices |
| FEAT-005.AC8 | 004, 005, 006, 007, 009 | 007, 008 | 014, 024, 025 | TC-033 | P1 | E | CE (E: en) | – | Automated |
| FEAT-005.AC9 | 004, 005, 006, 007, 009 | 007 | 009, 024 | TC-140 | P2 | I, E | IC | E | Automated below E; **new E2E** |
| FEAT-005.AC10 | 004, 005, 006, 007, 009 | 007 | 009, 023, 024 | TC-141 | P1 | I, E, S | UIC | E | Automated below E; **new E2E** |
| FEAT-006.AC1 | 004, 005, 007 | 007 | 010, 024 | TC-034 | P1 | I, E | ICE (E: en) | – | Automated |
| FEAT-006.AC2 | 004, 005, 007 | 006, 007 | 010, 024 | TC-035 | P2 | I, E | IC | E | Automated below E; **new E2E** |
| FEAT-006.AC3 | 004, 005, 007 | 007 | 010 | TC-036 | P1 | I | I | – | Automated |
| FEAT-006.AC4 | 004, 005, 007 | 007 | 010 | TC-037 | P2 | I | I | – | Automated |
| FEAT-006.AC5 | 004, 005, 007 | 007, 008 | 010, 014, 024, 025 | TC-038 | P1 | E | IC | E | Automated below E; **new E2E** |
| FEAT-006.AC6 | 004, 005, 007 | 007 | 008, 010, 024 | TC-039 | P1 | I, E | IE (E: en) | – | Automated |
| FEAT-006.AC7 | 004, 005, 007 | 006, 007 | 005, 017, 024 | TC-040 | P1 | I, E, S | ICE (E: en) | – | Automated |
| FEAT-006.AC8 | 004, 005, 007 | 007 | 010, 024 | TC-041 | P1 | I, E | ICE (E: en) | – | Automated |
| FEAT-006.AC9 | 004, 005, 007 | 007 | 010, 023, 024 | TC-142 | P1 | I, E | UI | E | Automated below E; **new E2E** |
| FEAT-006.AC10 | 004, 005, 007 | 007 | 010, 024 | TC-143 | P2 | I, E | I | E | Automated below E; **new E2E** |
| FEAT-007.AC1 | 007, 024 | 009 | 011, 026 | TC-042 | P1 | E | ICE (E: en) | – | Automated |
| FEAT-007.AC2 | 007, 024 | 003, 006, 009, 014 | 009, 011, 026 | TC-043 | P1 | I, E, S | IC | E | Automated below E; **new E2E** |
| FEAT-007.AC3 | 007, 024 | – | 009, 011 | TC-045 | P1 | I | I | – | Automated |
| FEAT-007.AC4 | 007, 024 | 003, 006 | 005, 011, 026 | TC-046 | P1 | I, E, S | I | E | Automated below E; **new E2E** |
| FEAT-007.AC5 | 007, 024 | – | 010, 019, 029 | TC-137 | P1 | E | I | E | Automated below E; **new E2E** |
| FEAT-007.AC6 | 007, 024 | – | 007, 011, 027 | TC-138 | P2 | I, E | ICE (E: en) | – | Automated |
| FEAT-009.AC1 | 003, 005 | 006 | 009, 022 | TC-050 | P1 | I, E, A, L | IC | E | Automated below E; **new E2E** |
| FEAT-009.AC2 | 003, 005 | 006 | 017, 022 | TC-051 | P1 | E | C | E | Automated below E; **new E2E** |
| FEAT-009.AC3 | 003, 005 | 006 | 022 | TC-052 | P3 | E | E (E: en) | – | Automated |
| FEAT-009.AC4 | 003, 005 | 006 | 022 | TC-053 | P2 | E, A, L | C | E | Automated below E; **new E2E** |
| FEAT-009.AC5 | 003, 005 | 006 | 009, 022 | TC-139 | P2 | I, E | IC | E | Automated below E; **new E2E** |
| FEAT-009.AC6 | 003, 005 | 006, 014 | 009, 011, 022 | TC-044 | P1 | I, E, S | IC | E | Automated below E; **new E2E** |
| FEAT-010.AC1 | 010, 011 | 004 | 013, 019 | TC-054 | P1 | E | IE (E: en) | – | Automated |
| FEAT-010.AC2 | 010, 011 | 004 | 019 | TC-055 | P1 | E, A | E (E: en) | – | Automated |
| FEAT-010.AC3 | 010, 011 | 004 | 013, 019 | TC-056 | P2 | E, P | E (E: en) | – | Automated |
| FEAT-010.AC4 | 010, 011 | 004 | 019 | TC-057 | P2 | E | I | E | Automated below E; **new E2E** |
| FEAT-010.AC5 | 010, 011 | 004 | 013, 019, 020 | TC-058 | P1 | E | IC | E | Automated below E; **new E2E** |
| FEAT-010.AC6 | 010, 011 | 004 | 019 | TC-059 | P2 | E, M | E (E: en) | – | Automated |
| FEAT-010.AC7 | 010, 011 | 004 | 016, 019 | TC-060 | P1 | E | UE (E: en) | – | Automated |
| FEAT-011.AC1 | 012 | 004 | 019 | TC-061 | P1 | I, E | E (E: en) | I | Automated; **new I** |
| FEAT-011.AC2 | 012 | 004 | 019 | TC-062 | P2 | E | E (E: en) | – | Automated |
| FEAT-011.AC3 | 012 | 004 | 019 | TC-063 | P2 | E | E (E: en) | – | Automated |
| FEAT-011.AC4 | 012 | 004 | 019 | TC-064 | P2 | E, M | E (E: en) | – | Automated |
| FEAT-012.AC1 | 009 | 007 | 023 | TC-065 | P1 | E, M | E (E: en) | – | Automated |
| FEAT-012.AC2 | 009 | 007 | 023 | TC-066 | P2 | E | E (E: en) | – | Automated |
| FEAT-012.AC3 | 009 | 007 | 023 | TC-067 | P1 | E, M | E (E: en) | – | Automated |
| FEAT-012.AC4 | 009 | 007 | 023 | TC-068 | P2 | I, E, S | E (E: en) | I | Automated; **new I** |
| FEAT-012.AC5 | 009 | 007 | 016, 023, 024 | TC-069 | P1 | I, E | UE (E: en) | I | Automated; **new I** |
| FEAT-012.AC6 | 009 | 007 | 023, 024 | TC-070 | P2 | E | CE (E: en) | – | Automated |
| FEAT-012.AC7 | 009 | 007, 008 | 023, 025 | TC-071 | P1 | E | E (E: en) | – | Automated |
| FEAT-013.AC1 | 014 | 008 | 014, 025 | TC-072 | P1 | U, I, E | UIC | E | Automated below E; **new E2E** |
| FEAT-013.AC2 | 014 | 008 | 025 | TC-073 | P1 | E | CE (E: en) | – | Automated |
| FEAT-013.AC3 | 014 | 008 | 014, 025 | TC-074 | P1 | U, I, E | IC | E | Automated below E; **new E2E** |
| FEAT-013.AC4 | 014 | 008 | 014 | TC-075 | P1 | U, I | I | – | Automated |
| FEAT-013.AC5 | 014 | 008 | 014 | TC-076 | P1 | I, E | I | E | Automated below E; **new E2E** |
| FEAT-013.AC6 | 014 | 008 | 014, 024, 025 | TC-077 | P1 | I, E | IC | E | Automated below E; **new E2E** |
| FEAT-013.AC7 | 014 | 008 | 014, 032 | TC-078 | P2 | E, P | – | E | Measurement: k6 + timing script |
| FEAT-013.AC8 | 014 | 008 | 009, 025 | TC-079 | P1 | I, E, S | ICE (E: en) | – | Automated |
| FEAT-014.AC1 | 003, 013 | 004 | 012, 020 | TC-080 | P1 | U, I, E, L | ICE (E: en) | – | Automated |
| FEAT-014.AC2 | 003, 013 | 004 | 012, 020 | TC-081 | P1 | I, E | UICE (E: en) | – | Automated |
| FEAT-014.AC3 | 003, 013 | 004, 005 | 012, 013, 019, 020, 021 | TC-082 | P1 | E | ICE (E: en) | – | Automated |
| FEAT-014.AC4 | 003, 013 | 004 | 020 | TC-083 | P2 | E | CE (E: en) | – | Automated |
| FEAT-014.AC5 | 003, 013 | 004 | 020 | TC-084 | P2 | E | C | E | Automated below E; **new E2E** |
| FEAT-014.AC6 | 003, 013 | 004 | 020 | TC-085 | P1 | E, M | C | E | Automated below E; **new E2E** |
| FEAT-015.AC1 | 003, 004, 005 | 005 | 012, 021 | TC-086 | P1 | E | IC | E | Automated below E; **new E2E** |
| FEAT-015.AC2 | 003, 004, 005 | 005 | 012, 021 | TC-087 | P2 | I, E | IC | E | Automated below E; **new E2E** |
| FEAT-015.AC3 | 003, 004, 005 | 005 | 012, 021 | TC-088 | P2 | E | IC | E | Automated below E; **new E2E** |
| FEAT-015.AC4 | 003, 004, 005 | 005 | 021 | TC-089 | P2 | E, M | C | E | Automated below E; **new E2E** |
| FEAT-015.AC5 | 003, 004, 005 | 005 | 012, 021, 032 | TC-090 | P2 | E, P | – | E | Measurement: timing script |
| FEAT-015.AC6 | 003, 004, 005 | 005 | 012, 021 | TC-144 | P1 | I, E | I | E | Automated below E; **new E2E** |
| FEAT-016.AC1 | 002, 015, 016, 017 | 013 | 015, 029 | TC-091 | P1 | I, E | IC | E | Automated below E; **new E2E** |
| FEAT-016.AC2 | 002, 015, 016, 017 | 013 | 015, 029 | TC-092 | P1 | U, E | IC | E | Automated below E; **new E2E** |
| FEAT-016.AC3 | 002, 015, 016, 017 | 013 | 015, 029 | TC-093 | P1 | U, E | IC | E | Automated below E; **new E2E** |
| FEAT-016.AC4 | 002, 015, 016, 017 | 013 | 015, 029 | TC-094 | P1 | U, E | I | E | Automated below E; **new E2E** |
| FEAT-016.AC5 | 002, 015, 016, 017 | 013 | 015, 029 | TC-095 | P1 | I, E | IE (E: en) | – | Automated |
| FEAT-016.AC6 | 002, 015, 016, 017 | 013 | 015, 017, 029 | TC-096 | P2 | E | CE (E: en) | – | Automated |
| FEAT-016.AC7 | 002, 015, 016, 017 | 013 | 029, 032 | TC-097 | P2 | E, P, M | – | E | Automated below E; **new E2E** |
| FEAT-017.AC1 | 019, 021 | 003 | 004, 017, 024 | TC-098 | P1 | E, L | C | E | Automated below E; **new E2E** |
| FEAT-017.AC2 | 019, 021 | 003 | 017 | TC-099 | P1 | E, L | C | E | Automated below E; **new E2E** |
| FEAT-017.AC3 | 019, 021 | 003 | 004, 017, 018 | TC-100 | P1 | I, E, S, L | ICE | – | Automated |
| FEAT-017.AC4 | 019, 021 | 006, 007 | 022, 024 | TC-101 | P2 | E, L | C | E | Automated below E; **new E2E** |
| FEAT-017.AC5 | 019, 021 | 003 | 017 | TC-102 | P2 | U, E, L | C | E | Automated below E; **new E2E** |
| FEAT-017.AC6 | 019, 021 | 001 | 018 | TC-103 | P1 | E, L | CE | – | Automated |
| FEAT-018.AC1 | 018, 020, 023 | 003 | 017 | TC-104 | P1 | E, P, M | E | – | Automated |
| FEAT-018.AC2 | 018, 020, 023 | 003 | 017 | TC-105 | P2 | E, M | E | – | Automated |
| FEAT-018.AC3 | 018, 020, 023 | 007 | 019, 023, 024, 025 | TC-106 | P1 | E, M | E (E: en) | – | Automated |
| FEAT-018.AC4 | 018, 020, 023 | 003 | 032 | TC-107 | P1 | E, M | – | E | Automated in 4 browsers + real devices |
| FEAT-018.AC5 | 018, 020, 023 | 003 | 017, 019, 021, 029 | TC-108 | P2 | E, M | C | E | Automated below E; **new E2E** |
| FEAT-019.AC1 | 022 | – | 030 | TC-109 | P1 | U, I | I | – | Automated |
| FEAT-019.AC2 | 022 | – | 030 | TC-110 | P2 | U, I | I | – | Automated |
| FEAT-019.AC3 | 022 | – | 030 | TC-111 | P2 | U, I | I | – | Automated |
| FEAT-019.AC4 | 022 | – | 030 | TC-112 | P1 | U, I | I | – | Automated |
| FEAT-019.AC5 | 022 | – | 030 | TC-113 | P2 | U, I | I | – | Automated |
| NFR-CAP-001 | 022 | – | 030, 032 | TC-114 | P1 | P | – | – | Measurement: k6 |
| NFR-PERF-001 | 010, 022 | – | 013, 019, 032 | TC-115 | P1 | P | – | – | Measurement: timing script |
| NFR-PERF-002 | 013, 022 | – | 012, 020, 032 | TC-116 | P2 | P | – | – | Measurement: k6 + timing script |
| NFR-PERF-003 | 014, 022 | – | 014, 032 | TC-117 | P2 | P | – | – | Measurement: k6 |
| NFR-PERF-004 | 015, 022 | – | 015, 029, 032 | TC-118 | P2 | P | – | – | Measurement: k6 + timing script |
| NFR-SEC-001 | 024 | – | 031, 032 | TC-119 | P1 | S | E | – | Automated |
| NFR-SEC-002 | 024 | – | 004, 006, 032 | TC-120 | P1 | U, I, S | UI | – | Automated |
| NFR-SEC-003 | 024 | – | 005, 032 | TC-121 | P1 | I, S | UI | – | Automated |
| NFR-SEC-004 | 024 | – | 004, 005, 006, 032 | TC-122 | P1 | I, S | I | – | Automated |
| NFR-SEC-005 | 024 | – | 008, 032 | TC-123 | P1 | I, S | I | – | Automated |
| NFR-SEC-006 | 024 | – | 003, 032 | TC-124 | P1 | S | – | – | Audit, ZAP, checklist |
| NFR-SEC-007 | 024 | – | 003, 004, 006, 009, 010, 011, 032 | TC-125 | P1 | I, S | UI | – | Automated |
| NFR-SEC-008 | 024 | – | 002, 030, 031, 032 | TC-126 | P2 | I, S | I | – | Inspection + automated |
| NFR-I18N-001 | 019 | – | 001, 017, 027, 029, 032 | TC-127 | P1 | U, E, L | E | U | Key parity script + new language sweep |
| NFR-USA-001 | 023 | – | 024, 032 | TC-128 | P2 | Manual, E | – | E | Manual: people |
| NFR-USA-002 | 023 | – | 017, 024, 032 | TC-129 | P1 | A | E | – | Automated |
| NFR-COMP-001 | 018, 020 | – | 032 | TC-130 | P2 | E, M | – | E | Automated in 4 browsers + real devices |
| NFR-HOST-001 | 021 | – | 016, 030, 031, 032 | TC-131 | P2 | Manual, I | I | – | Inspection + automated |
| NFR-AVAIL-001 | – | – | 031, 032 | TC-132 | P1 | Manual, I | – | I | Scripted drill on Docker |
| NFR-MAINT-001 | – | – | 002, 003, 004, 014, 016, 031, 032 | TC-133 | P2 | I | UI | – | Automated |

## 4. Business rules

A rule is tested through the criteria that name it, or else through the criteria of the features that use it.

| Rule | Features | Cases that name it |
|---|---|---|
| RULE-001 | 002, 003 | through the features |
| RULE-002 | 002 | through the features |
| RULE-003 | 003 | TC-134 |
| RULE-004 | 001 | TC-134 |
| RULE-005 | 005, 007 | TC-027, TC-045, TC-113 |
| RULE-007 | 005, 006 | TC-070 |
| RULE-008 | 005 | through the features |
| RULE-009 | 005 | TC-027, TC-113 |
| RULE-010 | 005, 006, 012 | TC-141, TC-038, TC-142, TC-069 |
| RULE-011 | 006, 007 | TC-137 |
| RULE-013 | 004 | through the features |
| RULE-014 | 004, 007 | TC-138 |
| RULE-015 | 013 | TC-075 |
| RULE-016 | 005, 006 | through the features |
| RULE-017 | 005, 009 | TC-139 |
| RULE-018 | 005, 006 | TC-027, TC-034, TC-113 |
| RULE-019 | 004, 005, 009, 017 | TC-031 |
| RULE-020 | 010 | TC-137, TC-057 |
| RULE-021 | 010, 014, 015 | through the features |
| RULE-022 | 014 | TC-080 |
| RULE-023 | 001, 003 | TC-003, TC-011, TC-015, TC-017 |
| RULE-024 | 002, 016 | TC-009 |
| RULE-025 | 017 | TC-100 |
| RULE-026 | 001, 003 | TC-005 |
| RULE-027 | 002, 009, 010, 015 | TC-010 |
| RULE-029 | 005, 006 | TC-036 |
| RULE-030 | 005, 006 | TC-140, TC-143 |
| RULE-031 | 006 | TC-041 |

## 5. Screens

| Screen | Cases |
|---|---|
| SCR-001 | 6: 001, 002, 003, 005, 103, 134 |
| SCR-003 | 14: 004, 006, 007, 011, 043, 046, 098, 099, 100, 102, 104, 105, 107, 108 |
| SCR-004 | 18: 010, 054, 055, 056, 057, 058, 059, 060, 061, 062, 063, 064, 080, 081, 082, 083, 084, 085 |
| SCR-005 | 7: 082, 086, 087, 088, 089, 090, 144 |
| SCR-006 | 11: 035, 040, 043, 044, 046, 050, 051, 052, 053, 101, 139 |
| SCR-007 | 29: 026, 027, 028, 029, 030, 031, 032, 033, 034, 035, 036, 037, 038, 039, 040, 041, 065, 066, 067, 068, 069, 070, 071, 101, 106, 140, 141, 142, 143 |
| SCR-008 | 11: 033, 038, 071, 072, 073, 074, 075, 076, 077, 078, 079 |
| SCR-009 | 2: 042, 043 |
| SCR-011 | 7: 019, 020, 021, 022, 023, 024, 025 |
| SCR-012 | 9: 012, 013, 014, 015, 016, 017, 018, 135, 136 |
| SCR-013 | 8: 009, 091, 092, 093, 094, 095, 096, 097 |
| SCR-014 | 4: 004, 008, 043, 044 |

## 6. Checks

- Every active criterion (121) and NFR (20) has exactly one active case; ids match the approved Quality Matrix.
- Every case names at least one task. Tasks without a case of their own: none.
- Rules without any feature or case: none.
- Screens with cases: 12 of 12.
- FEAT-019 has no screen, as designed.

## 7. Gaps to close during execution

**G-01 — New browser tests (51).** Planned at level E, but only tested below it so far: TC-005, TC-009, TC-011, TC-012, TC-014, TC-015, TC-017, TC-018, TC-024, TC-028, TC-029, TC-031, TC-035, TC-038, TC-043, TC-044, TC-046, TC-050, TC-051, TC-053, TC-057, TC-058, TC-072, TC-074, TC-076, TC-077, TC-084, TC-085, TC-086, TC-087, TC-088, TC-089, TC-091, TC-092, TC-093, TC-094, TC-097, TC-098, TC-099, TC-101, TC-102, TC-108, TC-134, TC-136, TC-137, TC-139, TC-140, TC-141, TC-142, TC-143, TC-144.

**G-02 — Other missing levels.** TC-026: I; TC-061: I; TC-068: I; TC-069: I; TC-078: E; TC-090: E; TC-107: E; TC-127: U; TC-128: E; TC-130: E; TC-132: I. Most need a measurement, a drill, people or devices instead of a new test; see the column Execution.

**G-03 — One language only (47).** The plan asks for every browser case in Arabic and English. These run in English only: TC-007, TC-010, TC-013, TC-016, TC-019, TC-020, TC-021, TC-022, TC-023, TC-025, TC-026, TC-027, TC-032, TC-033, TC-034, TC-039, TC-040, TC-041, TC-042, TC-052, TC-054, TC-055, TC-056, TC-059, TC-060, TC-061, TC-062, TC-063, TC-064, TC-065, TC-066, TC-067, TC-068, TC-069, TC-070, TC-071, TC-073, TC-079, TC-080, TC-081, TC-082, TC-083, TC-095, TC-096, TC-106, TC-135, TC-138.

**G-04 — Variants.** Existing tests were written with the code. Before a case is recorded as passed, its variants are compared with the test and the missing ones are run.
