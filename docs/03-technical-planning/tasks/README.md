# Tasks

Provisional plan (see [../../01-analysis/05-provisional-decisions.md](../../01-analysis/05-provisional-decisions.md)). 32 tasks, **101 ideal days** in total (one developer, no waiting; calendar time depends on team size, which is not known). Every acceptance criterion of FEAT-001…FEAT-019 is implemented by at least one task (checked by script).

## Suggested sequence

| Iteration | Tasks | Ideal days |
|-----------|-------|-----------|
| S0 – Foundations | TASK-001, TASK-002, TASK-003, TASK-031 | 12 |
| S1 – Access and catalogue | TASK-004, TASK-005, TASK-006, TASK-007, TASK-017, TASK-018, TASK-027, TASK-028 | 26 |
| S2 – Assets core | TASK-008, TASK-009, TASK-010, TASK-011, TASK-016, TASK-014, TASK-023, TASK-024, TASK-025, TASK-022, TASK-026 | 34 |
| S3 – Map and search | TASK-012, TASK-013, TASK-019, TASK-020, TASK-021 | 18 |
| S4 – Dashboard, demo data, test automation | TASK-015, TASK-029, TASK-030, TASK-032 | 11 |

Critical path: TASK-001 → 002 → 003 → 004 → 005 → 007 → 009 → 012 → 013 → 019 (map); and 009 → 010 → 024 (form) → 025 (nearby dialog).

Front-end tasks can start against the OpenAPI contract with a mock server before their API task finishes.

## Index

| Task | Title | Type | Features | Screens | Depends on | Days |
|------|-------|------|----------|---------|-----------|------|
| [TASK-001](TASK-001.md) | Monorepo scaffold, tooling and CI | Enabler | FEAT-001 | – | – | 2 |
| [TASK-002](TASK-002.md) | Database schema, migrations and bootstrap data | Enabler | FEAT-001, FEAT-004, FEAT-005, FEAT-007, FEAT-008 | – | TASK-001 | 3 |
| [TASK-003](TASK-003.md) | API foundation: config, errors, validation, logging, OpenAPI | Enabler | FEAT-001, FEAT-002 | – | TASK-001, TASK-002 | 3 |
| [TASK-004](TASK-004.md) | Authentication: login, logout, sessions, password change, language preference | Backend | FEAT-001, FEAT-017 | SCR-001, SCR-002 | TASK-003 | 4 |
| [TASK-005](TASK-005.md) | Role-based access control and route authorisation tests | Backend | FEAT-002, FEAT-006 | – | TASK-004 | 2 |
| [TASK-006](TASK-006.md) | Users API | Backend | FEAT-003, FEAT-002 | SCR-012 | TASK-004, TASK-005 | 3 |
| [TASK-007](TASK-007.md) | Categories API | Backend | FEAT-004 | SCR-011 | TASK-005 | 3 |
| [TASK-008](TASK-008.md) | Image upload pipeline and storage adapter | Backend | FEAT-005, FEAT-006 | – | TASK-003 | 4 |
| [TASK-009](TASK-009.md) | Assets API – create and read | Backend | FEAT-005, FEAT-009, FEAT-008 | SCR-007, SCR-006 | TASK-007, TASK-008 | 4 |
| [TASK-010](TASK-010.md) | Assets API – update, status history, concurrency | Backend | FEAT-006, FEAT-008 | SCR-007, SCR-006 | TASK-009 | 4 |
| [TASK-011](TASK-011.md) | Assets API – delete, restore, deleted list | Backend | FEAT-007 | SCR-009, SCR-010 | TASK-009 | 2 |
| [TASK-012](TASK-012.md) | Assets API – list, search, filter, sort, paging | Backend | FEAT-014, FEAT-015, FEAT-002 | SCR-005, SCR-004 | TASK-009 | 4 |
| [TASK-013](TASK-013.md) | Map points API | Backend | FEAT-010 | SCR-004 | TASK-012 | 2 |
| [TASK-014](TASK-014.md) | Nearby assets API | Backend | FEAT-013, FEAT-006, FEAT-005 | SCR-008 | TASK-009 | 2 |
| [TASK-015](TASK-015.md) | Dashboard API | Backend | FEAT-016 | SCR-013 | TASK-009 | 2 |
| [TASK-016](TASK-016.md) | Client configuration endpoint and base-map provider adapter | Backend | FEAT-010 | SCR-004 | TASK-003 | 1 |
| [TASK-017](TASK-017.md) | Web foundation: shell, routing, auth guard, API client, i18n, theme, responsive layout | Frontend | FEAT-017, FEAT-018, FEAT-002, FEAT-001, FEAT-006 | SCR-003, SCR-014 | TASK-001, TASK-004 | 6 |
| [TASK-018](TASK-018.md) | Login and set-new-password screens | Frontend | FEAT-001, FEAT-017 | SCR-001, SCR-002 | TASK-017 | 2 |
| [TASK-019](TASK-019.md) | Map screen: markers, clusters, legend, marker card | Frontend | FEAT-010, FEAT-011, FEAT-018 | SCR-004 | TASK-013, TASK-016, TASK-017 | 6 |
| [TASK-020](TASK-020.md) | Search and filter panel (shared by map and list) | Frontend | FEAT-014 | SCR-004, SCR-005 | TASK-012, TASK-017 | 3 |
| [TASK-021](TASK-021.md) | Assets list screen | Frontend | FEAT-015 | SCR-005 | TASK-012, TASK-020 | 3 |
| [TASK-022](TASK-022.md) | Asset details screen with status history | Frontend | FEAT-009, FEAT-008, FEAT-017, FEAT-007 | SCR-006 | TASK-009, TASK-010, TASK-017 | 3 |
| [TASK-023](TASK-023.md) | Location picker component (pin, GPS, bounds warning) | Frontend | FEAT-012 | SCR-007 | TASK-016, TASK-017 | 3 |
| [TASK-024](TASK-024.md) | Asset form: register and edit | Frontend | FEAT-005, FEAT-006, FEAT-018, FEAT-017 | SCR-007 | TASK-009, TASK-010, TASK-023, TASK-008, TASK-017 | 6 |
| [TASK-025](TASK-025.md) | Nearby-assets warning dialog | Frontend | FEAT-013, FEAT-005, FEAT-006, FEAT-012 | SCR-008 | TASK-014, TASK-024 | 3 |
| [TASK-026](TASK-026.md) | Delete confirmation and Deleted assets screens | Frontend | FEAT-007 | SCR-009, SCR-010 | TASK-011, TASK-022 | 2 |
| [TASK-027](TASK-027.md) | Categories administration screen | Frontend | FEAT-004 | SCR-011 | TASK-007, TASK-017 | 3 |
| [TASK-028](TASK-028.md) | Users administration screen | Frontend | FEAT-003 | SCR-012 | TASK-006, TASK-017 | 3 |
| [TASK-029](TASK-029.md) | Dashboard screen | Frontend | FEAT-016 | SCR-013 | TASK-015, TASK-017 | 3 |
| [TASK-030](TASK-030.md) | Demo data seeding tool | Tooling | FEAT-019 | – | TASK-009, TASK-007 | 2 |
| [TASK-031](TASK-031.md) | Deployment pipeline, environments, backups | Enabler | FEAT-001 | – | TASK-001 | 4 |
| [TASK-032](TASK-032.md) | Test automation foundation (E2E, API, performance, accessibility, security scans) | Enabler | FEAT-018 | – | TASK-001, TASK-030 | 4 |
