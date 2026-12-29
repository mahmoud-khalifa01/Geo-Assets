# TASK-010 – Assets API: edit, optimistic concurrency and image replacement

**Type:** Backend · **Wave:** S2 – Assets core · **Status:** In progress — implementation complete; pending human review · **Date:** 2026-12-23 (updated 2026-12-29)
**Estimate:** AI 5.5 h · Human review/QA 1.5 h · Total 7.0 h
**Dependencies:** TASK-009
**Basis:** OpenAPI `PATCH /assets/{id}`, FEAT-006, FEAT-007.AC5, ADR-007, RULE-010/029/031

## Scope
- Implement `PATCH /assets/{id}` (Admin only) for name, categoryId, status, location, notes, imageUploadId replacement and removeImage.
- Optimistic concurrency with `version`; 409 `ASSET_VERSION_CONFLICT` on stale version; reject archived/missing with 404.
- Current-value replacement only: no status history, location history, audit module or restore. Category change retains number.

## Technical specification
- **Request (`AssetPatch`):** required `version` ≥1; optional `name` 1–100, `categoryId`, `status`, `location` `{lat,lng}`, `notes` ≤1,000/null, `imageUploadId`, `removeImage` boolean. Reject `number`, `registeredAt`, `created*`, history/entity fields if sent. At least one mutable field besides version (else 400/422 documented).
- **Lookup/concurrency:** load active asset via `assets_visible`; none → `404 ASSET_NOT_FOUND`. Validate fields/category/location before write; category may remain same even if inactive, a different category must be active (`CATEGORY_INACTIVE`); location outside Saudi bounds → `422 OUTSIDE_KINGDOM` and previous location remains. Update with `WHERE id=$1 AND version=$2 AND archived_at IS NULL` incrementing `version`, updating `updated_at/by`; 0 affected after passing lookup → `409 ASSET_VERSION_CONFLICT` (stale/racing edit). Never silently overwrite.
- **Category/status/location rules:** category change does not touch `number` (FEAT-006.AC3); status change overwrites current value only; location change replaces point, old point not kept; changing neither location nor category is fine and does not trigger nearby client-side (API response flags changed fields for client evaluation). Nearby warning never blocks API save.
- **Image:** if `removeImage=true`, clear keys and delete old object after commit; if `imageUploadId`, verify staged upload unexpired/available, replace keys, mark upload attached, delete replaced object after commit; cannot both remove and replace (422). No image → no keys. Old URL must stop serving (TASK-008).
- Response 200 `Asset` updated. Security event asset updated (changed field names only). No history rows/triggers. Out-of-service active asset remains visible in normal reads/list/map/dashboard.

## Traceability
- **Features:** FEAT-006, FEAT-007, FEAT-009
- **Acceptance criteria implemented:** FEAT-006.AC1–AC6, AC8, AC9, AC10; FEAT-007.AC5 (out-of-service remains active/visible)
- **Rules/NFRs:** RULE-005, 007, 008, 010, 011, 016, 018, 019, 029, 030, 031; NFR-SEC-007, NFR-MAINT-001
- **Screens:** SCR-007 edit form (API), SCR-006 details (API)
- **Planned tests:** TC-034, TC-035, TC-036, TC-037, TC-038, TC-039, TC-041, TC-125, TC-137, TC-142, TC-143
- **Code paths:** `apps/api/src/assets/asset-service.ts`, `apps/api/src/routes/assets.ts`, `packages/shared/src/schemas.ts`

## Definition of Done
- [x] Only allowed fields are mutable; number/date/stamps remain server-controlled; category change keeps number.
- [x] Stale version returns 409 with no overwrite; concurrent tests verify one update wins and the other reloads.
- [x] Location replacement/outside-Kingdom rejection, field limits and status overwrite verified; no history tables or endpoints touched.
- [x] Image replace/remove consistent with TASK-008 object cleanup and old URL 404.
- [ ] Security event emitted; traceability/ledger updated; human review sign-off; commit `TASK-010: ...`. *(Traceability/ledger updated 2026-12-29; commit `36aa65a`; human review pending.)*
