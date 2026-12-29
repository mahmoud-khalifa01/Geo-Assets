# TASK-013 – Map points API: compact active asset data

**Type:** Backend · **Wave:** S3 – Map and search · **Status:** In progress — implementation complete; pending human review · **Date:** 2026-12-23 (updated 2026-12-29)
**Estimate:** AI 3.0 h · Human review/QA 1.0 h · Total 4.0 h
**Dependencies:** TASK-012
**Basis:** ADR-004, OpenAPI `GET /map/assets`, FEAT-010, RULE-021/027, NFR-CAP-001/PERF-001

## Scope
- Implement `GET /map/assets` (Admin/Viewer): every active asset matching the same query/filter parser as `GET /assets` (no pagination).
- Compact response for MapLibre GeoJSON clustering: count, fixed status order, categories index and points `[number, lng, lat, statusIndex, categoryIndex]` (`number`: counter of the asset number, CR-007) rounded to 6 decimals.
- Ensure payload budgets and query performance; no per-marker payload fields such as notes/image.

## Technical specification
- Reuse `AssetQuery` parameters (`q`, `categoryId`, `status`, `registeredFrom`, `registeredTo`) and TASK-012 filter builder; map endpoint ignores paging/sort but returns all matching active assets via `assets_visible`. Archived excluded; out-of-service included.
- `statusOrder = ["good","needs_maintenance","out_of_service"]`; `categories` is the list of all categories referenced by returned points, sorted by id, each `{id,nameAr,nameEn,state}`; `categoryIndex` is the zero-based index into that array. Points are sorted by number for deterministic payload. `count = points.length`.
- Coordinate conversion: `ST_X(location::geometry)` = lng, `ST_Y(...)` = lat; round to 6 decimals (API numeric, not strings). Only active matching assets included; no `ST_AsMVT`, no server clusters/tiles in this task.
- Compression handled by proxy/config; measure gzip output ≤150 KB at 10,000 assets and ≤750 KB at 50,000. If budget exceeded, raise ADR-004 review/change request (vector tiles) rather than silently changing contract.
- Security: both roles allowed, no write; no private fields; parameterised SQL. Empty result → `{count:0,statusOrder,categories:[],points:[]}`.
- Export compact response contract for TASK-019.

## Traceability
- **Features:** FEAT-010, FEAT-014, FEAT-007 (active visibility)
- **Acceptance criteria implemented:** FEAT-010.AC1, AC3, AC4 (all statuses incl. out-of-service in data), AC5; FEAT-014.AC3 (same result set as list)
- **Rules/NFRs:** RULE-011, 021, 027; NFR-CAP-001, NFR-PERF-001, ADR-004
- **Screens:** SCR-004 map (API)
- **Planned tests:** TC-027, TC-054, TC-056, TC-058, TC-082, TC-115
- **Code paths:** `apps/api/src/map/assets.ts`, shared compact DTO

## Definition of Done
- [ ] Endpoint matches OpenAPI schema and shared filters with list; active/out-of-service included, archived excluded.
- [ ] Compact payload indexes/categories/status order validated by tests; coordinate rounding verified; no notes/thumbnails in payload.
- [ ] Performance/compression measurements at 10k and 50k documented; budget results linked to ledger (or change request raised if exceeded).
- [ ] Both roles allowed via README/`x-roles`; Viewer read-only check passes.
- [ ] Traceability/ledger updated; human review sign-off; commit `TASK-013: ...`.
