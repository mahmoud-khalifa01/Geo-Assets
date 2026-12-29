# TASK-015 – Dashboard API: active asset counts for both roles

**Type:** Backend · **Wave:** S4 – Dashboard, demo and QA · **Status:** In progress — implementation complete; pending human review · **Date:** 2026-12-23 (updated 2026-12-29)
**Estimate:** AI 3.0 h · Human review/QA 1.0 h · Total 4.0 h
**Dependencies:** TASK-009
**Basis:** OpenAPI `GET /dashboard`, FEAT-016, FEAT-002.AC3, RULE-024, NFR-PERF-004

## Scope
- Implement `GET /dashboard` for Admin and Viewer (read-only) returning total active assets, counts by all three statuses and counts by category.
- Excludes archived assets via `assets_visible`; includes out-of-service assets and assets in inactive categories.
- Category rows include all active categories even with zero active assets, plus inactive categories that still have active assets.

## Technical specification
- **Response (`Dashboard`):** `{total, byStatus:{good,needs_maintenance,out_of_service}, byCategory:[{categoryId,nameAr,nameEn,state,count}], generatedAt}` (ISO UTC timestamp). All three statuses always present zero-filled. `total` = count of active assets; sum of `byCategory` counts and sum of `byStatus` counts each equal total.
- **SQL (parameterless, active view):** total/status counts from `assets_visible` grouped by status; category counts left-join `assets_visible` to categories where `c.state='active' OR count>0`; include both names/state. Equivalent queries must be consistent; run counts in one statement/transaction snapshot to avoid mismatched sums.
- **No cache:** refresh/reload reflects register/update/archive immediately (FEAT-016.AC5). Empty database → total 0, three zero status counts, active categories with zero.
- **Access:** `x-roles [admin, viewer]`; no write controls in API; does not return historical/archived breakdowns. Parameterised SQL.
- **Performance:** UI target ≤3 s, API p95 ≤1 s at 10,000 assets (TC-118); query plan check uses active indexes.

## Traceability
- **Features:** FEAT-016, FEAT-002, FEAT-007 (active visibility)
- **Acceptance criteria implemented:** FEAT-016.AC1–AC7; FEAT-002.AC3 (Viewer API allowed)
- **Rules/NFRs:** RULE-011, 024, 027; NFR-PERF-004, NFR-SEC-003
- **Screens:** SCR-013 dashboard (API)
- **Planned tests:** TC-009, TC-027, TC-091, TC-092, TC-093, TC-094, TC-095, TC-096, TC-118
- **Code paths:** `apps/api/src/dashboard/*`, dashboard queries

## Definition of Done
- [ ] Response matches OpenAPI; status counts zero-filled; active categories zero included; inactive categories with active assets included; archived excluded.
- [ ] Sum invariants verified with fixtures covering archived assets, out-of-service, inactive-category assets and empty DB.
- [ ] Both Admin and Viewer allowed; reload reflects writes; no caching/history.
- [ ] API p95 target measured and recorded at 10k assets.
- [ ] Traceability/ledger updated; human review sign-off; commit `TASK-015: ...`.
