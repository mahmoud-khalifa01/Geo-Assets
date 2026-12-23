# Tasks Index and Dependency Overview

Phase: Technical Planning · Version: 2 (final for approval) · Date: 2026-12-23
Basis: [FEAT/AC v2](../../01-analysis/03-features.md), [NFR v2](../../01-analysis/04-nfr.md), [Design v2](../../02-design/02-screens.md), [ADRs](../adr/README.md), [Quality Matrix](../quality-matrix.md).

**Status:** All 32 tasks are **Planned — not started**. They may begin only after Project Owner approval of Technical Planning (and completion of the later Implementation entry checks). No task in this index is marked in progress or done.

## 1. Estimate summary

- **32 tasks**: 32 AI-assisted hours + human review/QA: **158.5 AI hours + 47.5 human hours = 206.0 total hours**.
- Ideal equivalent: **19.8 AI 8-hour days** (158.5 ÷ 8) + **5.9 human 8-hour days** (47.5 ÷ 8). AI-execution window and end-to-end calendar ranges are in [../05-execution-plan.md](../05-execution-plan.md) (AI window ~15–20 working days; realistic end-to-end 4–6 weeks with reviews, devices, scans and contingency).
- Per-task estimates and dependencies are kept in each `TASK-nnn.md`; wave totals are in §2. Replaces the old provisional 101 ideal developer days.

## 2. Waves (home groups)

Waves are delivery groupings, not a promise that all tasks inside a wave run simultaneously. `TASK-031` starts its Compose foundations in S0 and its proxy/backup/restore completion follows the config and seed outputs; `TASK-032` starts the E2E/QA harness once the web shell exists and runs across waves.

| Wave | Theme | Tasks | AI h | Human h | Total h |
|------|-------|-------|------|---------|---------|
| S0 – Foundations | Monorepo, DB, API foundation, local Compose/TLS/backups | TASK-001, 002, 003, 031 | 23.5 | 7.0 | 30.5 |
| S1 – Access and catalogue | Auth, RBAC, users, categories, web shell + screens | TASK-004, 005, 006, 007, 017, 018, 027, 028 | 42.0 | 12.5 | 54.5 |
| S2 – Assets core | Uploads, assets CRUD/archive, nearby, map config, location/form/details/dialogs | TASK-008, 009, 010, 011, 014, 016, 022, 023, 024, 025, 026 | 50.0 | 15.0 | 65.0 |
| S3 – Map and search | Asset query/search API, compact map API, map screen, shared filters, list | TASK-012, 013, 019, 020, 021 | 25.0 | 7.0 | 32.0 |
| S4 – Dashboard, demo and QA | Dashboard API/screen, demo seed, test automation/NFR suite | TASK-015, 029, 030, 032 | 18.0 | 6.0 | 24.0 |
| **Total** | | **32** | **158.5** | **47.5** | **206.0** |

## 3. Task index

| Task | Title | Wave / stream | Dependencies | AI h | Human h | Total h | Planned TCs (see quality matrix) |
|------|-------|---------------|--------------|------|---------|---------|-----------------------------------|
| [TASK-001](TASK-001.md) | Monorepo scaffold, tooling and CI | S0 / Platform | – | 6.0 | 1.5 | 7.5 | TC-127 |
| [TASK-002](TASK-002.md) | DB schema, migrations and bootstrap data | S0 / Platform | 001 | 6.5 | 2.0 | 8.5 | TC-126, 133 |
| [TASK-003](TASK-003.md) | API foundation: config, errors, validation, logging, OpenAPI | S0 / Platform | 001, 002 | 6.0 | 1.5 | 7.5 | TC-124, 125, 133 |
| [TASK-004](TASK-004.md) | Auth API: login, logout, sessions, CSRF, language | S1 / Platform | 003 | 8.5 | 2.5 | 11.0 | TC-001, 002, 004, 005, 006, 098, 100, 120, 122, 125, 133, 134 |
| [TASK-005](TASK-005.md) | RBAC and route authorisation tests | S1 / Platform | 004 | 4.0 | 1.5 | 5.5 | TC-008, 009, 011, 012, 016, 040, 046, 121, 122 |
| [TASK-006](TASK-006.md) | Users API: manage, deactivate/reactivate, reset passwords | S1 / Platform | 004, 005 | 6.0 | 1.5 | 7.5 | TC-003, 005, 011, 012, 013–018, 120, 122, 125, 135, 136 |
| [TASK-007](TASK-007.md) | Categories API: bilingual flat categories, guarded delete | S1 / Platform | 005, 002 | 5.0 | 1.5 | 6.5 | TC-019–024, 138 |
| [TASK-017](TASK-017.md) | Web foundation: shell, routing, auth guard, API client, i18n, responsive | S1 / Web | 001, 004 | 8.0 | 2.0 | 10.0 | TC-004, 006, 007, 010, 011, 025, 040, 051, 096, 098, 100, 102, 104, 105, 108, 127, 129 |
| [TASK-018](TASK-018.md) | Login screen (SCR-001) | S1 / Web | 017, 004 | 3.0 | 1.0 | 4.0 | TC-001, 002, 004, 005, 006, 007, 100, 103, 134 |
| [TASK-027](TASK-027.md) | Categories screen (SCR-011) | S1 / Web | 007, 017 | 3.5 | 1.0 | 4.5 | TC-019–025, 127, 138 |
| [TASK-028](TASK-028.md) | Users screen (SCR-012) | S1 / Web | 006, 017 | 4.0 | 1.5 | 5.5 | TC-005, 013–018, 135, 136 |
| [TASK-008](TASK-008.md) | Image upload pipeline and private storage adapter | S2 / Platform | 003 | 6.5 | 1.5 | 8.0 | TC-029, 039, 123 |
| [TASK-009](TASK-009.md) | Assets API: register and read active assets | S2 / Platform | 007, 008, 003 | 7.0 | 1.5 | 8.5 | TC-027, 028, 030, 031, 043, 044, 045, 050, 079, 125, 139, 140, 141 |
| [TASK-010](TASK-010.md) | Assets API: edit, concurrency, image replacement | S2 / Platform | 009 | 5.5 | 1.5 | 7.0 | TC-034–039, 041, 125, 137, 142, 143 |
| [TASK-011](TASK-011.md) | Assets API: archive (soft delete), no restore | S2 / Platform | 009 | 3.0 | 1.0 | 4.0 | TC-023, 042–046, 125, 138 |
| [TASK-014](TASK-014.md) | Nearby assets API | S2 / Platform | 009 | 4.0 | 1.5 | 5.5 | TC-033, 038, 072, 074–078, 117, 133 |
| [TASK-016](TASK-016.md) | Client config endpoint and base-map provider configuration | S2 / Platform | 003, 002 | 3.0 | 1.0 | 4.0 | TC-060, 069, 131, 133 |
| [TASK-022](TASK-022.md) | Asset details screen (SCR-006) | S2 / Web | 009, 010, 017 | 3.5 | 1.5 | 5.0 | TC-044, 050–053, 101, 139 |
| [TASK-023](TASK-023.md) | Location picker: map pin, drag, GPS, Kingdom bounds | S2 / Web | 016, 017 | 4.5 | 1.5 | 6.0 | TC-065–071, 106, 141, 142 |
| [TASK-024](TASK-024.md) | Asset form: register and edit (SCR-007) | S2 / Web | 009, 010, 008, 017, 023 | 8.0 | 2.5 | 10.5 | TC-024, 026–029, 031–035, 038–041, 069, 070, 077, 098, 101, 106, 128, 129, 140–143 |
| [TASK-025](TASK-025.md) | Nearby-assets warning dialog (SCR-008) | S2 / Web | 014, 024 | 3.0 | 1.0 | 4.0 | TC-033, 038, 071–074, 077, 079, 106 |
| [TASK-026](TASK-026.md) | Archive confirmation dialog and archived-screen cleanup (SCR-009) | S2 / Web | 011, 022 | 2.0 | 0.5 | 2.5 | TC-042, 043, 046 |
| [TASK-012](TASK-012.md) | Assets list/search/filter/sort/paging API | S3 / Platform | 009 | 6.5 | 1.5 | 8.0 | TC-027, 080–082, 086–088, 090, 116, 144 |
| [TASK-013](TASK-013.md) | Map points API: compact active asset data | S3 / Platform | 012 | 3.0 | 1.0 | 4.0 | TC-027, 054, 056, 058, 082, 115 |
| [TASK-019](TASK-019.md) | Map screen: MapLibre, clusters, symbols, marker card (SCR-004) | S3 / Web | 013, 016, 017, 020 | 8.0 | 2.0 | 10.0 | TC-010, 027, 054–064, 082, 106, 108, 115, 137 |
| [TASK-020](TASK-020.md) | Search and filter panel shared by map and list | S3 / Web | 012, 017 | 4.0 | 1.5 | 5.5 | TC-058, 080–085, 116 |
| [TASK-021](TASK-021.md) | Assets list screen (SCR-005) | S3 / Web | 012, 020 | 3.5 | 1.0 | 4.5 | TC-010, 082, 086–090, 108, 144 |
| [TASK-015](TASK-015.md) | Dashboard API: active asset counts for both roles | S4 / Platform | 009 | 3.0 | 1.0 | 4.0 | TC-009, 027, 091–096, 118 |
| [TASK-029](TASK-029.md) | Dashboard screen (SCR-013) | S4 / Web | 015, 017 | 3.5 | 1.0 | 4.5 | TC-009, 027, 091–097, 108, 118, 127, 137 |
| [TASK-030](TASK-030.md) | Demo data seed and reset tooling | S4 / Ops-QA | 002, 006, 009 | 4.0 | 1.0 | 5.0 | TC-109–114, 126, 131 |
| [TASK-031](TASK-031.md) | Local/demo deployment, TLS proxy, backups, restore drill | S0 start → completes after S4 inputs / Ops | 001, 002, 003, 016, 030 | 5.0 | 2.0 | 7.0 | TC-119, 126, 131, 132, 133 |
| [TASK-032](TASK-032.md) | Test automation, security, accessibility, performance, NFR suite | S4 (continuous QA) / QA | all implementation; starts after 017/018 | 7.5 | 3.0 | 10.5 | TC-107, TC-114–133, performance verification for TC-078/090/097 |
| **Total** | | | | **158.5** | **47.5** | **206.0** | **141 active TCs + 3 dropped excluded** |

## 4. Dependency and critical-path notes

- **Critical path (illustrative):** `TASK-001 → 002 → 003 → 004 → 005 → 007 → 009 → 012 → 013 → 019`; frontend shell path `004 → 017 → 020 → 019`; users stream `004 → 006 → 028`; asset form stream `009 → 024` (also depends on 008/023) `→ 025/026`. `TASK-031` and `TASK-032` span waves and finish late.
- **Parallel opportunities:** after S0, backend auth/RBAC/categories and frontend shell can proceed in parallel once auth contract (`TASK-004`) is stable; API DTOs in `packages/shared` are the coordination point. Map/search work needs list/search API and shared filters; map screen can start shell/layers once `/map/assets` and config contracts exist.
- **Traceability rule:** every active AC in [03-features.md](../../01-analysis/03-features.md) appears in at least one task; each task lists planned tests matching the “Planned in” column in [../quality-matrix.md](../quality-matrix.md). TC-047/048/049 (dropped FEAT-008) and dropped screens SCR-002/SCR-010 are not implemented.
- **Out of scope for every task:** import/export, maintenance workflows, offline mode, SSO/Nafath/MFA, status history, restore or archived-assets screen, entity reference, category code, production hosting, paid map services, fake approvals or silent scope changes. Any change goes through [../../process/change-requests.md](../../process/change-requests.md).
- **DoD common to every task:** implement only scoped work; add/execute the planned test ids (TC-prefixed); keep docs/OpenAPI/traceability/ledger current; secrets not committed; run lint/typecheck/tests; obtain human review sign-off; one traceable commit `TASK-nnn: summary`.
