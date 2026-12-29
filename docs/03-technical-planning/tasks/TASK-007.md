# TASK-007 – Categories API: bilingual flat categories and guarded delete

**Type:** Backend · **Wave:** S1 – Access and catalogue · **Status:** In progress — implementation complete; pending human review · **Date:** 2026-12-23 (updated 2026-12-29)
**Estimate:** AI 5.0 h · Human review/QA 1.5 h · Total 6.5 h
**Dependencies:** TASK-005, TASK-002
**Basis:** OpenAPI `/categories*`, FEAT-004, RULE-013/014/019, ADR-002

## Scope
- Implement `GET /categories` (Admin and Viewer), `POST /categories`, `PATCH /categories/{id}`, `DELETE /categories/{id}` (Admin only).
- Flat categories with required Arabic and English names, unique per language (case-insensitive/normalised for Latin where applicable), active/inactive state, `assetCount` including archived assets.
- Guarded deletion: any asset row (archived included) referencing the category blocks delete; deactivation always available.

## Technical specification
- `nameAr`, `nameEn`: 1–80 characters after trim, required, both stored exactly as entered (RULE-019); unique index `lower(name_ar)` / `lower(name_en)`. Duplicate → `409` problem with code `DUPLICATE_NAME_AR` or `DUPLICATE_NAME_EN` and field map naming the duplicated field. **No category code, parent, subcategory or custom attributes.**
- `GET /categories` returns all categories with id, nameAr, nameEn, state, `assetCount` (count of `assets` rows including archived), createdAt/updatedAt; stable order (e.g. name or created) documented.
- `POST` creates active category; `PATCH` edits names/state; no code fields accepted (unknown fields rejected/stripped). Deactivation allowed even when assets use it; existing assets keep and display inactive category; new assets/re-categorisation cannot choose inactive category (shared validator used by TASK-009/010).
- `DELETE`: in a transaction check `exists (select 1 from assets where category_id=$1)` including archived → `409 CATEGORY_IN_USE` (do not offer forced delete); FK `on delete restrict` is backstop. Unused category deleted with `204`.
- Security event on delete; no history table.

## Traceability
- **Features:** FEAT-004, FEAT-005, FEAT-006, FEAT-007
- **Acceptance criteria implemented:** FEAT-004.AC1–AC7; FEAT-007.AC6 (server guard); FEAT-004.AC6 shared inactive-category validation
- **Rules/NFRs:** RULE-013, 014, 019; NFR-I18N-001 (bilingual names), NFR-MAINT-001 (limits)
- **Screens:** SCR-011 (API); category labels used on SCR-004/005/006
- **Planned tests:** TC-019, TC-020, TC-021, TC-022, TC-023, TC-024, TC-138
- **Code paths:** `apps/api/src/categories/*`, `packages/shared/categories.ts`

## Definition of Done
- [x] CRUD operations match OpenAPI; names validated/trimmed and duplicate per language rejected with field-specific code.
- [x] Delete blocked for categories referenced by active or archived assets; deactivation succeeds; FK backstop verified.
- [x] Inactive-category validation exported for asset services; Viewer GET allowed, Viewer writes 403 (TASK-005 matrix).
- [x] No code/parent/attribute/history columns or fields anywhere.
- [ ] Traceability/ledger updated; human review sign-off; commit `TASK-007: ...`. *(Traceability/ledger updated 2026-12-29; commit `c389cc3`; human review pending.)*
