# TASK-014 – Nearby assets API: same-category-radius advisory

**Type:** Backend · **Wave:** S2 – Assets core · **Status:** In progress — implementation complete; pending human review · **Date:** 2026-12-23 (updated 2026-12-29)
**Estimate:** AI 4.0 h · Human review/QA 1.5 h · Total 5.5 h
**Dependencies:** TASK-009
**Basis:** OpenAPI `GET /assets/nearby`, FEAT-013, RULE-015, ADR-002, NFR-PERF-003/MAINT-001

## Scope
- Implement `GET /assets/nearby` (Admin only) used by the form before saving and when location/category changes.
- PostGIS query: active assets in the **same category** within configured radius (default 10 m, inclusive), excluding `excludeId` on edit; return up to 10 with `more` flag.
- Never blocks saving; no history/persistence; radius read from settings so changing it changes behaviour without code changes.

## Technical specification
- **Parameters:** required `lat` (-90..90), `lng` (-180..180), `categoryId` UUID; optional `excludeId` UUID. Validate finite numbers/uuid; invalid → 400/422 problem. Geometry point `ST_SetSRID(ST_MakePoint(lng,lat),4326)::geography`.
- **Query:** `settings.nearby_radius_m` (default 10) loaded via settings cache; `SELECT ... FROM assets_visible a WHERE a.category_id=$1 AND ($excludeId IS NULL OR a.id <> $excludeId) AND ST_DWithin(a.location, $point, radius) ORDER BY ST_Distance(a.location,$point), a.id LIMIT 11`. `ST_DWithin` is inclusive at exactly radius. Use partial active GiST index.
- **Result:** `{radiusMeters, count, more, items}`; `items` max 10 each `{id,number,name,categoryId,status,location:{lat,lng},distanceMeters}` sorted nearest first; if 11 rows return first 10 and `more:true`; `count` = returned item count (≤10) as OpenAPI; distances in metres; archived excluded; other categories never compared; out-of-service active assets **are** compared.
- **Edit semantics:** when called with `excludeId`, edited asset itself excluded; caller (TASK-024/025) invokes only when location or category changed. At registration no excludeId.
- Admin-only `x-roles`; Viewer 403. No insert/update/history; no rate blocking. Unknown category id returns empty 200 (or consistent documented behavior) without leaking.
- **Performance:** p95 API ≤1 s at 10,000 assets (expected <100 ms); boundary fixtures 9.9/10.0/10.1 m; test radius change e.g. 20 m via settings.

## Traceability
- **Features:** FEAT-013, FEAT-005, FEAT-006, FEAT-012
- **Acceptance criteria implemented:** FEAT-013.AC1, AC3, AC4, AC5, AC6, AC7; FEAT-005.AC8 (server check); FEAT-006.AC5 (edit check excluding self); FEAT-012.AC7
- **Rules/NFRs:** RULE-015; NFR-PERF-003, NFR-MAINT-001
- **Screens:** SCR-008 warning list (API); SCR-007 trigger
- **Planned tests:** TC-033, TC-038, TC-072, TC-074, TC-075, TC-076, TC-077, TC-078, TC-117, TC-133
- **Code paths:** `apps/api/src/assets/nearby.ts`, PostGIS query tests

## Definition of Done
- [ ] Same-category-only active query, inclusive radius boundary, excludeId, limit 10 + more, archived exclusion and out-of-service inclusion verified.
- [ ] Radius/settings change changes results with no code edit; admin-only access and invalid input handling verified.
- [ ] Distance rounding/order matches UI contract; k6 p95 target recorded under documented conditions.
- [ ] No blocking/save side effects or history; no cross-category comparisons.
- [ ] Traceability/ledger updated; human review sign-off; commit `TASK-014: ...`.
