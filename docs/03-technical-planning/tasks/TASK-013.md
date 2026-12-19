# TASK-013 – Map points API

- **Type:** Backend
- **Estimate:** 2 ideal days
- **Depends on:** TASK-012
- **Status:** Planned (provisional)

## Traceability
- **Implements:** FEAT-010 (AC1, AC5)
- **Enables:** FEAT-010
- **Screens:** SCR-004
- **Rules:** RULE-020, RULE-021, RULE-027
- **NFRs:** NFR-PERF-001

## Technical specification
- `GET /map/assets` reuses the TASK-012 filter parser; returns `{count, categories[], points[[id,lng,lat,statusIdx,catIdx]]}` ordered by id; no pagination.
- Round coordinates to 6 decimals; gzip on; `Cache-Control: no-store`.
- Budget test: 10,000 assets ≤ 150 KB gzip; 50,000 ≤ 750 KB; response time p95 ≤ 700 ms at 10k.

## Acceptance (derived from the linked acceptance criteria)
- **FEAT-010.AC1** – Given a user opens the map, then it shows all non-deleted assets in view over the base map, initially framed on the Kingdom.
- **FEAT-010.AC5** – Given active search/filters (FEAT-014), then only matching assets are drawn.

## Planned tests
TC-054, TC-058

## Definition of done
- [ ] Specification above implemented; no behaviour outside linked FEAT/RULE (otherwise raise a change request).
- [ ] Automated tests written and passing for every linked acceptance criterion (test names start with their `TC-nnn`).
- [ ] Lint, type-check and build pass in CI; no new high/critical dependency advisories.
- [ ] All user-visible strings exist in Arabic and English (UI tasks) / stable error codes documented in OpenAPI (API tasks).
- [ ] Traceability matrix TASK column updated with the code location; ADR/docs updated if a decision changed.
