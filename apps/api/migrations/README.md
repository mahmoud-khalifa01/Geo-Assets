# Database migrations

Plain SQL, forward-only migrations for GeoAssets (PostgreSQL 16 + PostGIS).
Migrator role owns the schema and runs them in filename order; runtime API uses `ga_app`.

## Apply

```bash
# DATABASE_ADMIN_URL points to a superuser database used only to create roles/test db.
# MIGRATOR_DATABASE_URL points to the target database as ga_migrator.
pnpm --filter api db:init     # create roles, database and extensions (superuser DATABASE_ADMIN_URL)
pnpm --filter api db:migrate  # apply pending migrations
pnpm --filter api db:bootstrap
```

Each applied file is recorded in `schema_migrations` (filename, SHA-256 checksum, applied_at).
Re-applying is a no-op; editing an already-applied file is rejected by checksum.
There is no down migration: rollback/restore is `pg_dump` / `pg_restore` (verified in TASK-002
implementation evidence; Compose backup/restore runbook follows in TASK-031).

## Test

```bash
pnpm test:db   # integration tests; creates and drops its own geo_assets_test_* database
```

Needs a reachable PostgreSQL 16 + PostGIS server; set `DATABASE_ADMIN_URL` if it is not the default.

## Files

- `0001_schema.sql` — extensions, enums, tables, indexes, `assets_visible` view, sequence row.
- `0002_settings.sql` — default server-side settings.
- `0003_privileges.sql` — grants for `ga_app` (no DELETE on assets/users).
