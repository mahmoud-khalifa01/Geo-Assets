# TASK-016 – Client configuration endpoint and base-map provider adapter

- **Type:** Backend
- **Estimate:** 1 ideal days
- **Depends on:** TASK-003
- **Status:** Planned (provisional)

## Traceability
- **Implements:** FEAT-010 (AC7)
- **Enables:** FEAT-010, FEAT-012, FEAT-013
- **Screens:** SCR-004
- **Rules:** RULE-010, RULE-015, RULE-016
- **NFRs:** NFR-HOST-001, NFR-MAINT-001

## Technical specification
- `GET /config` (any signed-in user): nearby radius, image max bytes, notes max length, Kingdom bounds, `map.styleUrl`, `map.attribution`, initial view. Values from `settings` + env (`MAP_STYLE_URL`, `MAP_ATTRIBUTION`).
- Default POC style = documented OSM-based demo style; **warning in README and in the admin footer when the demo style is active** (not for production, Q-010).
- CSP `img-src`/`connect-src` built from the configured tile host.

## Acceptance (derived from the linked acceptance criteria)
- **FEAT-010.AC7** – Given the base-map provider is unreachable, then a clear message is shown and the asset list still works.

## Planned tests
TC-060

## Definition of done
- [ ] Specification above implemented; no behaviour outside linked FEAT/RULE (otherwise raise a change request).
- [ ] Automated tests written and passing for every linked acceptance criterion (test names start with their `TC-nnn`).
- [ ] Lint, type-check and build pass in CI; no new high/critical dependency advisories.
- [ ] All user-visible strings exist in Arabic and English (UI tasks) / stable error codes documented in OpenAPI (API tasks).
- [ ] Traceability matrix TASK column updated with the code location; ADR/docs updated if a decision changed.
