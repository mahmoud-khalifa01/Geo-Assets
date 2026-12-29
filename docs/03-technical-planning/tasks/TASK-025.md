# TASK-025 – Nearby-assets warning dialog (SCR-008)

**Type:** Frontend · **Wave:** S2 – Assets core · **Status:** In progress — implementation complete; pending human review · **Date:** 2026-12-23 (updated 2026-12-29)
**Estimate:** AI 3.0 h · Human review/QA 1.0 h · Total 4.0 h
**Dependencies:** TASK-014, TASK-024
**Basis:** FEAT-013, FEAT-005.AC8, FEAT-006.AC5, design SCR-008, RULE-015

## Scope
- Modal warning (desktop centred dialog, phone bottom sheet) presented by the asset form when `GET /assets/nearby` returns matches.
- Lists each same-category nearby active asset up to 10 with number, name, category, status, distance in metres; notes when `more` is true; highlights matches on the map where feasible.
- Supports *View* without losing form data, *Cancel – adjust location*, and *Continue anyway* enabled only after the explicit confirmation tick. Never blocks saving after confirmation; never shows when no matches.

## Technical specification
- **Trigger/contract:** controlled by TASK-024; API returns `{radiusMeters,count,more,items[],index}`; title “Assets of the same category already exist within N meters” using returned radius (default 10); subtitle explains same-category-only comparison. Only active same-category matches from API; never cross-category; archived excluded; out-of-service included and labelled.
- **List rows:** status symbol + status label, number (`<bdi>`), name (`dir=auto`), category localized, distance rounded for display (e.g. 4 m; source metres), *View* button; >10 → “showing 10 of more” message using `more`; list scrollable on phone without covering actions.
- **Actions/flow:** *View* opens the selected asset details read-only (new tab or nested preview) without unmounting/clearing the form state; returning retains pin/fields; *Cancel – adjust location* closes dialog, focuses/announces location picker so Admin can move pin; confirmation checkbox “I confirm these are different assets” (not pre-ticked, resets on reopen/new match set) required to enable *Continue anyway*; Continue closes dialog and allows/continues save exactly like normal; warning never silently blocks. Escape closes as cancel; focus trap and restore to trigger; `role=alertdialog`/dialog aria-labelledby/describedby; keyboard operable.
- **Map highlight:** if picker/map supports overlay, highlight nearby match points/pins distinctly from selected asset pin; non-blocking if tiny phone map is covered; at minimum list + distances always shown.
- **States/edge cases:** many matches (10 + more), one match, no match (no dialog), network error while checking (form shows non-blocking inline retry and nearby remains advisory), slower response (loading indicator before dialog; ignore stale responses if the user continues first), language switch while dialog open updates labels (form data preserved), AR/EN RTL/LTR, 360 px no overflow, 44 px targets.

## Traceability
- **Features:** FEAT-013, FEAT-005, FEAT-006, FEAT-012
- **Acceptance criteria implemented:** FEAT-013.AC1, AC2, AC3 (UI same-category/no-match), AC6 (dialog trigger/edit flow), AC7 (shows result), AC8; FEAT-005.AC8; FEAT-006.AC5; FEAT-012.AC7
- **Rules/NFRs:** RULE-015, 019; NFR-I18N-001, NFR-USA-002, NFR-COMP-001
- **Screens:** SCR-008 (SCR-007 overlay); links to SCR-006
- **Planned tests:** TC-033, TC-038, TC-071, TC-072, TC-073, TC-074, TC-077, TC-079, TC-106
- **Code paths:** `apps/web/src/features/assets/NearbyDialog.tsx`

## Definition of Done
- [ ] Dialog lists correct same-category matches with required fields, distances, more-state; never appears when `count=0`; never blocks without confirmation.
- [ ] View preserves form data; Cancel focuses location; Continue enabled only after unticked tick; saving after Continue succeeds and never re-prompts for same state.
- [ ] Accessible dialog (focus trap, Escape, aria, keyboard), AR/EN and phone layout verified; no overflow.
- [ ] Loading/error/many/one/none edges covered; no history/entity fields.
- [ ] Traceability/ledger updated; human review sign-off; commit `TASK-025: ...`.
