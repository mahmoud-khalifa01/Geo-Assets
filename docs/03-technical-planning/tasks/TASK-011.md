# TASK-011 – Assets API: archive (soft delete) with no restore

**Type:** Backend · **Wave:** S2 – Assets core · **Status:** In progress — implementation complete; pending human review · **Date:** 2026-12-23 (updated 2026-12-29)
**Estimate:** AI 3.0 h · Human review/QA 1.0 h · Total 4.0 h
**Dependencies:** TASK-009
**Basis:** OpenAPI `DELETE /assets/{id}`, FEAT-007, ADR-007, RULE-005/011/014

## Scope
- Implement `DELETE /assets/{id}` (Admin only) as archive: set `archived_at=now()`, `archived_by=actor`, increment `version`, update stamps; return 204.
- Ensure archived assets disappear from every normal read (list, map, search, nearby, dashboard, details, image) by using `assets_visible`/active filters; no restore, no archived list endpoint or screen.
- Preserve asset row: number remains unique/reserved, category reference remains (so category delete is blocked), image objects retained for operator retention but no longer served.

## Technical specification
- Lookup active asset (`archived_at IS NULL`); already archived or missing → `404 ASSET_NOT_FOUND` (same for all roles). Update atomically `WHERE id=$1 AND archived_at IS NULL`; check one row; if race lost return 404.
- No physical `DELETE` SQL; `ga_app` has no DELETE privilege on `assets`. No `restore` route, deleted-assets table/view, or history record. Number sequence is not decremented/reused; future create gets a new value.
- Viewer access denied by TASK-005 guard (`403`). Admin UI confirmation handled in TASK-026.
- Security event: asset archived (asset id, number, actor). No notes/image bytes in logs. Response body empty (`204`).
- Cross-checks: category deletion guard (TASK-007) already counts archived rows; image endpoint (TASK-008) hides archived assets; map/list/search/nearby/dashboard queries exclude via `assets_visible`.
- Out-of-service assets are active and are **not** archived by this endpoint.

## Traceability
- **Features:** FEAT-007, FEAT-009, FEAT-004
- **Acceptance criteria implemented:** FEAT-007.AC1–AC4, AC6; FEAT-009.AC6 (normal read 404); FEAT-004.AC5 (archived row blocks category delete)
- **Rules/NFRs:** RULE-005, 011, 014; ADR-007
- **Screens:** SCR-006/SCR-009 (API); no archived-assets screen exists
- **Planned tests:** TC-023, TC-042, TC-043, TC-044, TC-045, TC-046, TC-125, TC-138
- **Code paths:** `apps/api/src/assets/archive.ts`, archive audit event test

## Definition of Done
- [ ] Archive sets flags/version/stamps, returns 204; archived row cannot be read or listed normally (404 all roles).
- [ ] No restore/list-deleted endpoint, DTO, table, view or UI route added; number never reused; category delete blocked includes archived row.
- [ ] Viewer denied via role guard; security event logged with redaction.
- [ ] Out-of-service active assets unaffected; archive dialog behavior coordinated with TASK-026.
- [ ] Traceability/ledger updated; human review sign-off; commit `TASK-011: ...`.
