# TASK-009 – Assets API: register and read active assets

**Type:** Backend · **Wave:** S2 – Assets core · **Status:** In progress — implementation complete; pending human review · **Date:** 2026-12-23 (updated 2026-12-29)
**Estimate:** AI 7.0 h · Human review/QA 1.5 h · Total 8.5 h
**Dependencies:** TASK-007, TASK-008, TASK-003
**Basis:** OpenAPI `/assets` POST and `/assets/{id}` GET, FEAT-005, FEAT-009, FEAT-007, ADR-002/007/008

## Scope
- Implement `POST /assets` (Admin only) and `GET /assets/{id}` (Admin/Viewer) plus shared asset DTO/validation helpers.
- Transactional asset registration: validation, active category check, Kingdom bounds, global number allocation, timestamps/stamps, optional staged image attach.
- Normal active-only read through `assets_visible`; archived or missing → `404 ASSET_NOT_FOUND` for both roles. No entity reference, history or restore.

## Technical specification
- **Request (`AssetCreate`):** required `name` 1–100, `categoryId` active UUID, `status` in good|needs_maintenance|out_of_service (client pre-selects good), `location` `{lat,lng}`; optional `notes` ≤1,000 (or null), `imageUploadId` UUID. No `number`, registration date, status history, entity reference or category code fields; unknown fields rejected by validation.
- **Validation:** trim name for emptiness but store user text unchanged (RULE-019); category must exist and be active unless unchanged (create always active) else `422 CATEGORY_INACTIVE`; location must be a finite point inside configured Saudi Arabia bounds → `422 OUTSIDE_KINGDOM`; else field errors 422 with `fields`.
- **Create transaction:** `update asset_number_sequence set last_value=last_value+1 where id=1 returning last_value` (never `max()+1`); format `GA-` + 8 zero-padded digits; insert asset with `number`, `version=1`, `registered_at=now()`, created/updated_by=actor, `location = ST_SetSRID(ST_MakePoint(lng,lat),4326)::geography`, computed `name_norm` via shared normaliser. If `imageUploadId`: lock/verify staged `uploads` row unexpired, belonging/available to attach; set asset image keys and `uploads.asset_id` in same transaction; on failure cleanup staged object (TASK-008 helper). Concurrency: two saves same category must both succeed with different numbers.
- **No duplicate rejection:** nearby detection is advisory only (TASK-014/025); never block create for proximity. No entity reference or category code.
- **Read DTO (`Asset`):** id, number, name, category `{id,nameAr,nameEn,state}` (including inactive for existing asset), status, location `{lat,lng}` (6 dp presentation), notes, `hasImage`, registeredAt, version, createdAt, updatedAt. Do not expose created_by/password/hash or archived rows. Archived/missing → 404. Notes readable by Admin and Viewer.
- Security event: asset created (ids only, no notes content in logs); redact sensitive fields.

## Traceability
- **Features:** FEAT-005, FEAT-009, FEAT-007
- **Acceptance criteria implemented:** FEAT-005.AC2, AC3, AC5, AC6, AC9, AC10; FEAT-009.AC1, AC5, AC6; FEAT-007.AC2 (normal read 404), AC3 (sequence never reuses numbers)
- **Rules/NFRs:** RULE-005, 007, 008, 009, 010, 011, 016, 018, 019, 021, 029, 030; NFR-SEC-003, 007, 008; NFR-MAINT-001
- **Screens:** SCR-007 form (API), SCR-006 details (API)
- **Planned tests:** TC-027, TC-028, TC-030, TC-031, TC-043, TC-044, TC-045, TC-050, TC-079, TC-125, TC-139, TC-140, TC-141
- **Code paths:** `apps/api/src/assets/asset-service.ts`, `apps/api/src/routes/assets.ts`, `packages/shared/src/{schemas,normalise,index}.ts`, `apps/api/src/uploads/upload-service.ts`

## Definition of Done
- [x] Create/read operations match OpenAPI; server-only fields cannot be injected; number format/immutability and sequence transaction verified under concurrent requests.
- [x] Missing mandatory, over-limit, inactive category and outside-Kingdom cases return documented 422 problems and create nothing.
- [x] Staged image attach is consistent; orphan cleanup on failure; archived/missing reads 404 for both roles.
- [x] No entity reference, category code, history, notes search or duplicate-proximity blocking exists.
- [ ] Security event emitted with redaction; traceability/ledger updated; human review sign-off; commit `TASK-009: ...`. *(Traceability/ledger updated 2026-12-29; commit `a9d9b79`; human review pending.)*
