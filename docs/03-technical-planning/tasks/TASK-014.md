# TASK-014 – Nearby assets API

- **Type:** Backend
- **Estimate:** 2 ideal days
- **Depends on:** TASK-009
- **Status:** Planned (provisional)

## Traceability
- **Implements:** FEAT-013 (AC1, AC3, AC4, AC5, AC6, AC7), FEAT-006 (AC5), FEAT-005 (AC8)
- **Enables:** FEAT-013
- **Screens:** SCR-008
- **Rules:** RULE-015
- **NFRs:** NFR-PERF-003, NFR-MAINT-001

## Technical specification
- `GET /assets/nearby?lat&lng&categoryId&excludeId` (admin only): radius read from `settings.nearby_radius_m` (default 10) – changing the setting changes behaviour without code change.
- Query from 02-data-physical.md: `ST_DWithin(location, point, radius)` (inclusive), excludes deleted via `assets_visible`, excludes `excludeId`, orders same-category first then distance; returns max 10 items plus `more` count.
- Boundary tests with geodesic fixtures at 9.9 m, 10.0 m, 10.1 m (documents floating-point behaviour; 10.0 reported per RULE-015 decision A-09).
- Detection is **advisory**: asset create/edit endpoints never reject because of nearby assets (FEAT-013 AC8).
- Performance: p95 ≤ 1 s at 10,000 assets (expected ≪ 50 ms).

## Acceptance (derived from the linked acceptance criteria)
- **FEAT-013.AC1** – Given an Admin sets a location within 10 m of one or more existing assets, then a warning appears before saving listing each (number, name, category, status, distance in metres), same-category ones first, and the matches are highlighted on the map.
- **FEAT-013.AC3** – Given no asset within 10 m, then no warning appears.
- **FEAT-013.AC4** – Given an asset at exactly 10.0 m, then it is reported; given one at 10.1 m, it is not (boundary rule per RULE-015).
- **FEAT-013.AC5** – Given deleted assets near the point, then they are not reported.
- **FEAT-013.AC6** – Given an edit that changes the location, then detection runs and excludes the edited asset itself; given an edit that does not change the location, then detection does not run.
- **FEAT-013.AC7** – Given 10,000 assets, then the result appears within the limit in NFR-PERF-003.
- **FEAT-006.AC5** – Given a location change, when saved, then the old location is replaced and not kept (RULE-010), and nearby detection runs excluding the asset itself (FEAT-013).
- **FEAT-005.AC8** – Given the location is within the nearby radius of existing assets, when the Admin saves, then FEAT-013 applies before the save completes.

## Planned tests
TC-033, TC-038, TC-072, TC-074, TC-075, TC-076, TC-077, TC-078

## Definition of done
- [ ] Specification above implemented; no behaviour outside linked FEAT/RULE (otherwise raise a change request).
- [ ] Automated tests written and passing for every linked acceptance criterion (test names start with their `TC-nnn`).
- [ ] Lint, type-check and build pass in CI; no new high/critical dependency advisories.
- [ ] All user-visible strings exist in Arabic and English (UI tasks) / stable error codes documented in OpenAPI (API tasks).
- [ ] Traceability matrix TASK column updated with the code location; ADR/docs updated if a decision changed.
