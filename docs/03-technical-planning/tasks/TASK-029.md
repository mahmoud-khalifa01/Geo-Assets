# TASK-029 – Dashboard screen (SCR-013)

**Type:** Frontend · **Wave:** S4 – Dashboard, demo and QA · **Status:** In progress — implementation complete; pending human review · **Date:** 2026-12-23 (updated 2026-12-29)
**Estimate:** AI 3.5 h · Human review/QA 1.0 h · Total 4.5 h
**Dependencies:** TASK-015, TASK-017
**Basis:** FEAT-016, FEAT-002.AC3, design SCR-013, NFR-PERF-004

## Scope
- Build read-only Dashboard available to Admin and Viewer (desktop and phone) from `GET /dashboard`.
- Large *Total assets* tile; *By category* bar list with localized name, count and share percentage (active categories with zero, plus inactive categories that have assets); *By status* three tiles with status symbols (Good, Needs maintenance, Out of service, including zeros).
- Counts exclude archived assets and include out-of-service assets. Each count links to the Assets list pre-filtered via its URL query. Shows last refreshed time and *Refresh*; no management controls.

## Technical specification
- **Data:** load `/dashboard` on mount and on Refresh; no client cache persists across navigation; Refresh disables while loading and updates `generatedAt`; error state with Retry; empty database shows total 0, three zero statuses and zero active-category bars (Admin sees *Add asset* shortcut link, Viewer does not).
- **Total tile:** `total` formatted with Western digits (0–9), localized label; no historical/archived count.
- **Category bars:** each row category localized to current language (`nameAr`/`nameEn`), count and percentage `count/total` (0% when total 0, rounded consistently); bar width purely visual and still readable with count; include state indicator for inactive categories; use an accessible list/table so count and share are text (not colour/width only). Rows link to `/assets?categoryId=...`; clicking total/status links to `/assets` with respective status/category params (e.g. `?status=out_of_service`); Viewer gets same read-only links.
- **Status tiles:** all three always present with distinct colour + shape/icon + label per design system, zero included; each links to `/assets?status=<value>`; not present as editable controls. Out-of-service counts as active asset.
- **Misc:** last refreshed from `generatedAt` formatted Gregorian `DD/MM/YYYY HH:mm` in `Asia/Riyadh`; Refresh button 44 px; AR/EN RTL/LTR, bars/labels not clipped at 360 px (tiles stack, bars full width); loading skeleton; no charts requirement beyond described bars; `aria-live` on refresh/time; no status-history, archived list, or user/audit data.
- **Performance/a11y:** Satisfies NFR-PERF-004 (UI ≤3 s at 10,000 assets; API handled in TASK-015); keyboard focus order, headings, contrast, status not by colour alone.

## Traceability
- **Features:** FEAT-016, FEAT-002, FEAT-007 (active visibility)
- **Acceptance criteria implemented:** FEAT-016.AC1–AC7; FEAT-002.AC3; supports FEAT-007.AC5 (out-of-service shown in counts)
- **Rules/NFRs:** RULE-011, 024, 027; NFR-PERF-004, NFR-I18N-001, NFR-USA-002, NFR-COMP-001
- **Screens:** SCR-013; links to SCR-005 pre-filtered and SCR-007 (Admin add)
- **Planned tests:** TC-009, TC-027, TC-091, TC-092, TC-093, TC-094, TC-095, TC-096, TC-097, TC-108, TC-118, TC-127, TC-137
- **Code paths:** `apps/web/src/features/dashboard/*`

## Definition of Done
- [ ] Both roles see read-only totals/status/category bars with zeros, shares and inactive-category-with-assets cases; archived excluded; out-of-service included.
- [ ] Count links pre-filter the Assets list correctly; total/status/category links work for both roles; Refresh and last-refreshed time work with no error state data loss.
- [ ] Loading, empty, error and mobile stacked states verified; 360 px no overflow; AR/EN RTL/LTR and key parity pass.
- [ ] Keyboard/screen-reader labels and status colour+shape+label checks pass; no management controls for Viewer/Admin on dashboard beyond Add shortcut (Admin only); no status history/audit.
- [ ] Performance evidence linked; traceability/ledger updated; human review sign-off; commit `TASK-029: ...`.
