# TASK-021 – Assets list screen (SCR-005)

**Type:** Frontend · **Wave:** S3 – Map and search · **Status:** In progress — implementation complete; pending human review · **Date:** 2026-12-23 (updated 2026-12-29)
**Estimate:** AI 3.5 h · Human review/QA 1.0 h · Total 4.5 h
**Dependencies:** TASK-012, TASK-020
**Basis:** FEAT-015, FEAT-014, FEAT-002, design SCR-005, NFR-PERF-002/I18N-001

## Scope
- Build responsive Assets list: desktop table and phone card list, shared search/filter controls and URL criteria, pagination 25/50/100, sortable columns, total count, row/card navigation to details, empty/loading/error states.
- Admin-only Add asset action; Viewer read-only. Archived assets never shown.

## Technical specification
- **API:** `GET /assets` with TASK-020 shared query state (`q`, categories, statuses, date range, `sort`, `page`, `pageSize`); default sort newest registration first, pageSize 25; options 25/50/100; page controls previous/next + page indicator/total pages; changing filters resets page to 1.
- **Columns/cards:** Number (`<bdi dir="ltr">`), Name (`dir="auto"`), Category (localized name), Status chip with colour + shape/icon + label, Registration date `DD/MM/YYYY`; sort headers for number, name, category, status, registration date (asc/desc indicator, accessible button/label); phone cards show same fields without horizontal table; no notes/entity reference/history columns.
- **States:** loading skeleton/indicator; no assets empty state (Admin add link only when Admin); no match empty state with Clear filters; API error retry preserving criteria; 360 px no overflow; 44 px touch targets.
- **Actions:** row/card activation opens `/assets/:id` (preserves list URL/filter state through history/back); Add asset button/FAB for Admin only opens `/assets/new`; no edit/archive inline needed (details owns those).
- **Performance:** UI result ≤2 s p95 at 10,000 assets per NFR-PERF-002; cancels stale requests; reflects filters identically to map (TC-082). AR/EN and RTL/LTR throughout.

## Traceability
- **Features:** FEAT-015, FEAT-014, FEAT-002
- **Acceptance criteria implemented:** FEAT-015.AC1–AC6; FEAT-002.AC4; FEAT-014.AC3 (list/map sync)
- **Rules/NFRs:** RULE-011, 019, 021, 027; NFR-PERF-002, NFR-I18N-001, NFR-COMP-001
- **Screens:** SCR-005; navigation to SCR-006/SCR-007
- **Planned tests:** TC-010, TC-082, TC-086, TC-087, TC-088, TC-089, TC-090, TC-108, TC-144
- **Code paths:** `apps/web/src/features/assets/AssetListPage.tsx`, table/card/pagination components

## Definition of Done
- [ ] Desktop table and phone cards show required columns/fields with role-correct Add control; no archived assets, notes or stale fields.
- [ ] Search/filter/sort/page state round-trips via URL; map↔list keeps same criteria/result set; total count accurate.
- [ ] Loading, empty, no-match, error states verified; pagination 25/50/100 and all sort directions pass.
- [ ] 360–1920 px no horizontal scroll; keyboard/ARIA labels and touch targets pass; both languages/directions verified.
- [ ] Traceability/ledger updated; human review sign-off; commit `TASK-021: ...`.
