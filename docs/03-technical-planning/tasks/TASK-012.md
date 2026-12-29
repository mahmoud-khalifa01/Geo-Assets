# TASK-012 – Assets list, search, filter, sort and paging API

**Type:** Backend · **Wave:** S3 – Map and search · **Status:** In progress — implementation complete; pending human review · **Date:** 2026-12-23 (updated 2026-12-29)
**Estimate:** AI 6.5 h · Human review/QA 1.5 h · Total 8.0 h
**Dependencies:** TASK-009
**Basis:** OpenAPI `GET /assets` and shared `AssetQuery`, FEAT-014, FEAT-015, ADR-004/011, RULE-021/022

## Scope
- Implement `GET /assets` with shared query parser/filter builder reusable by `GET /map/assets` (TASK-013).
- Search by asset **name or number only** with Arabic/Latin normalisation; filters category, status, registration date range; AND combination; sorting; pagination 25/50/100 with total count.
- Active assets only via `assets_visible`.

## Technical specification
- **Query params:** `q` ≤100; `categoryId` (UUID, repeatable); `status` (repeatable enum good|needs_maintenance|out_of_service); `registeredFrom` / `registeredTo` `YYYY-MM-DD` interpreted in `Asia/Riyadh`, inclusive full days (to end exclusive next day); `sort` whitelist (`registeredAt_desc` default, `registeredAt_asc`, plus number/name/category/status asc/desc); `page` ≥1 default 25 rows; `pageSize` 25|50|100 default 25. Invalid values → 400/422; `registeredFrom > registeredTo` → 422.
- **Search:** normalise query and `assets.name_norm` (Arabic: alef/hamza forms, ya/alef-maqsura, ta-marbuta, diacritics, tatweel; case-insensitive Latin). SQL `(name_norm LIKE '%'||norm||'%' OR number ILIKE '%'||escaped||'%')`; triggers `%`/`_`; **never search notes**. GIN trigram indexes support performance; exact result semantics tested (TC-080).
- **Filters:** category ids `IN`; status `IN`; date range on `registered_at`; all combined with search using AND. Archived excluded via `assets_visible`.
- **Sort:** whitelist maps to columns; stable tie-breaker (`number` or `id`) keeps pages deterministic. Category sort uses the request user's `preferred_lang` (`name_ar` for Arabic, `name_en` for English). Name sort uses `name_norm`; number uses fixed-width lexicographic order; status uses the documented enum order (good, needs_maintenance, out_of_service). All directions are documented in the API description.
- **Paging:** count query with same filters; items query limit/offset, deterministic with tie-breaker; response `{items,page,pageSize,total,totalPages}`; page beyond end returns empty items (200) with totals; pageSize max 100. Return `Asset` DTO same as TASK-009 (category object incl inactive state, hasImage, notes). No N+1 for categories/images.
- **Performance/security:** parameterised Kysely SQL only; indexes used; target p95 API ≤1 s at 10k (TC-116). Export `buildAssetFilter(query, ctx)` and compact select for map reuse.
- **Tests:** search only name/number (notes excluded), Arabic normalisation, AND filters, inclusive boundaries, sort directions incl custom status/category language, paging/total, archived excluded, invalid params, injection strings escaped.

## Traceability
- **Features:** FEAT-014, FEAT-015, FEAT-005, FEAT-010 (shared filter)
- **Acceptance criteria implemented:** FEAT-005.AC2 (list visibility); FEAT-014.AC1–AC3; FEAT-015.AC1–AC3, AC5, AC6; supports FEAT-010.AC5 via shared filter
- **Rules/NFRs:** RULE-011, 019, 021, 022, 027; NFR-PERF-002, NFR-SEC-006, ADR-004
- **Screens:** SCR-005 list, SCR-004 map/search (API)
- **Planned tests:** TC-027, TC-080, TC-081, TC-082, TC-086, TC-087, TC-088, TC-090, TC-116, TC-144
- **Code paths:** `apps/api/src/assets/query.ts`, `list.ts`, shared query schema

## Definition of Done
- [ ] Search matches name or number only with Arabic normalisation; notes matches never returned.
- [ ] Category/status/date filters combine with AND and are reusable unchanged by TASK-013 map endpoint.
- [ ] Sorting all specified columns/directions and paging (25/50/100) correct, deterministic, total count accurate; archived excluded.
- [ ] Query plan/index check and k6 p95 API target recorded under documented dataset; parameterised SQL/escaped wildcard tests pass.
- [ ] Traceability/ledger updated; human review sign-off; commit `TASK-012: ...`.
