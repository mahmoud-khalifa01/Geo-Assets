# TASK-002 – Database schema, migrations and bootstrap data

**Type:** Enabler · **Wave:** S0 – Foundations · **Status:** In progress — implementation complete; merged; pending human review · **Date:** 2026-12-23 (updated 2026-12-28)
**Estimate:** AI 6.5 h · Human review/QA 2.0 h · Total 8.5 h
**Dependencies:** TASK-001
**Basis:** [../02-data-physical.md](../02-data-physical.md), ADR-002, ADR-007, ADR-008, ADR-010

## Scope
- Plain SQL migrations implementing the final DDL in `02-data-physical.md`: extensions, enums, `users`, `sessions`, `categories`, `assets`, `asset_number_sequence`, `uploads`, `settings`, `assets_visible`.
- Role separation `ga_migrator` / `ga_app`; indexes (GiST location, partial active GiST, trigram name/number, browse/status/category), constraints and `security_invoker` view.
- Seed default `settings` values and bootstrap an initial Admin from environment variables (no default password); bootstrap/create the three initial bilingual categories if empty.
- Migration runner (up/down or forward-only documented) callable by local/CI; test fixtures can reset schema.

## Technical specification
- Asset number: singleton `asset_number_sequence.last_value`; helper increments in the asset-insert transaction and formats `GA-` + 8 digits. Unique constraint covers archived rows; no category prefix/field.
- Archive: `archived_at`/`archived_by`; `assets_visible` filters archived; FK category `on delete restrict`; no restore/deleted table/view.
- Constraints enforce username lowercase/length/pattern, category names 1–80, asset name 1–100, notes ≤1,000, one image key pair, location NOT NULL geography, check archived pair, status/category enums.
- **Explicitly absent:** entity reference, category code/parent/custom attributes, status/location history, audit table, `must_change_password`, deleted-assets list, offline/import/export tables.
- `ga_app` has no DELETE privilege on `assets`/`users`; archived category guard also checks all rows including archived (TASK-007).

## Traceability
- **Supporting features:** FEAT-001, FEAT-003, FEAT-004, FEAT-005, FEAT-006, FEAT-007, FEAT-009, FEAT-013, FEAT-014, FEAT-016, FEAT-019
- **Acceptance criteria implemented:** schema invariants support all asset/category/user ACs (primary data assertions exercised in TASK-004/006/007/009/010/011/014/015)
- **Rules/NFRs:** RULE-003, 005, 007, 010, 011, 013, 014, 015, 018, 019, 023, 026, 029, 030, 031; NFR-SEC-008, NFR-MAINT-001, NFR-HOST-001
- **Screens:** none
- **Planned tests:** TC-126 (data minimisation/schema), TC-133 (settings defaults) plus constraint tests used by API tasks
- **Code paths:** `apps/api/migrations/*.sql`, `apps/api/src/db`, bootstrap script

## Definition of Done
- [x] Migrations apply cleanly to an empty PostGIS database and are idempotent/forward-only as documented; rollback/restore procedure verified locally.
- [x] Constraint tests prove duplicate username/name rejection, unique archive-covered number, category FK block, archived view exclusion, and transaction-safe number increment.
- [x] No out-of-scope tables, columns, triggers or history; schema matches `02-data-physical.md`.
- [x] Bootstrap has no committed/default password; `APP_ENV` guard groundwork in place.
- [ ] Traceability/ledger notes updated; human review sign-off; commit `TASK-002: ...`. *(Traceability/ledger updated 2026-12-28; commit `0c2cfe6`, merged `2a8ee91`; human review pending.)*
