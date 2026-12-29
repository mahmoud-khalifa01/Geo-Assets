# TASK-027 – Categories administration screen (SCR-011)

**Type:** Frontend · **Wave:** S1 – Access and catalogue · **Status:** In progress — implementation complete; pending human review · **Date:** 2026-12-23 (updated 2026-12-29)
**Estimate:** AI 3.5 h · Human review/QA 1.0 h · Total 4.5 h
**Dependencies:** TASK-007, TASK-017
**Basis:** FEAT-004, RULE-013/014/019, design SCR-011, ADR-009

## Scope
- Admin-only category list and create/edit/delete/deactivate flows for SCR-011; desktop table and phone cards.
- List columns/cards: Arabic name, English name, Assets count (including archived), State, actions Edit / Activate or Deactivate / Delete.
- Create/edit dialog: mandatory Arabic name (1–80) and English name (1–80), no code or other fields; duplicate failures inline on the duplicated language; delete confirmation only when unused; used-category delete refusal with clear message and Deactivate action.

## Technical specification
- **Route/guard:** `/admin/categories` only Admin; Viewer direct URL → SCR-014 forbidden (server returns 403 on writes and route guard hides nav). No category controls shown to Viewer elsewhere (TASK-017).
- **List:** `GET /categories` all active/inactive; count uses `assetCount` which includes archived assets; show inactive badge; empty state with New category; loading skeleton/error retry; sorted deterministically; `nameAr`/`nameEn` display exactly as entered (dir=auto for names, could contain mixed text), no category code column.
- **Create/edit dialog:** required fields `nameAr`, `nameEn`, max 80 each with counter; trim validation but store exact text; no code/parent/custom-attribute inputs. POST creates active; PATCH saves names/state. On 409 `DUPLICATE_NAME_AR`/`DUPLICATE_NAME_EN` show inline message on that field naming language; 422 field errors mapped; unexpected errors banner preserving input; double submit disabled.
- **State/delete:** Deactivate (`PATCH state=inactive`) allowed even when assets use it; Activate (`state=active`) available for inactive categories if API permits; existing assets keep/display inactive category; new-asset/re-categorisation category picker (TASK-024) excludes inactive. Delete asks confirmation only for unused category (from `assetCount=0`; still handle race); confirms then `DELETE`; 409 `CATEGORY_IN_USE` (any asset including archived) → non-destructive alert explaining cannot delete and offering Deactivate; do not fake removal. Success updates list/toast.
- **Responsive/a11y/i18n:** desktop table, phone stacked cards (no horizontal scroll at 360), dialogs focus trap/Escape/restore, 44 px touch targets, keyboard operable; all labels/messages/status localised AR/EN RTL/LTR; no hard-coded text; no stale terms such as category code/deleted assets.

## Traceability
- **Features:** FEAT-004, FEAT-007 (archived category guard UI)
- **Acceptance criteria implemented:** FEAT-004.AC1–AC7; FEAT-007.AC6 (used-category refusal messaging)
- **Rules/NFRs:** RULE-013, 014, 019; NFR-I18N-001, NFR-USA-002, NFR-COMP-001
- **Screens:** SCR-011, SCR-014 (Viewer forbidden)
- **Planned tests:** TC-019, TC-020, TC-021, TC-022, TC-023, TC-024 (inactive category UI option), TC-025, TC-127, TC-138
- **Code paths:** `apps/web/src/features/admin/categories/*`

## Definition of Done
- [ ] Admin can create/edit/activate/deactivate/delete unused categories; asset counts include archived assets; inactive categories not offered for new assets.
- [ ] Duplicate AR/EN errors show on correct field; used delete shows refusal + deactivate action and category remains; delete unused removes after confirmation.
- [ ] No code/subcategory/custom-attribute fields or columns; Viewer gets forbidden/no controls.
- [ ] AR/EN RTL/LTR, mobile cards, dialog keyboard/focus and 44 px targets verified; key parity holds.
- [ ] Traceability/ledger updated; human review sign-off; commit `TASK-027: ...`.
