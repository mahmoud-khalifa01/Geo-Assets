# 02 – Physical Data Model (PostgreSQL + PostGIS)

Phase: Technical Planning · Version: 2 (final for the Technical Planning gate) · Date: 2026-12-23
Derived from [../02-design/03-data-model.md](../02-design/03-data-model.md), [03-security-and-compliance.md](03-security-and-compliance.md) and ADR-002/006/007/008. The DDL below is the specification for TASK-002; migrations are plain SQL files. Final schema has **no** status history, location history, audit module, entity reference, category code, deleted-assets table or forced-password-change flag.

```sql
create extension if not exists postgis;
create extension if not exists pg_trgm;
create extension if not exists pgcrypto;          -- gen_random_uuid() fallback; API may supply UUIDv7

-- enums ------------------------------------------------------------------
create type user_role     as enum ('admin', 'viewer');
create type record_state  as enum ('active', 'inactive');
create type asset_status  as enum ('good', 'needs_maintenance', 'out_of_service');
create type lang_code     as enum ('ar', 'en');

-- users (FEAT-001/002/003; RULE-001,003,023,026) --------------------------
create table users (
  id                  uuid primary key default gen_random_uuid(),
  name                varchar(100) not null check (length(btrim(name)) between 1 and 100),
  username            varchar(64)  not null unique
                      check (username = lower(username)
                             and username ~ '^[a-z0-9._-]{3,64}$'),
  password_hash       text         not null,          -- Argon2id encoded hash
  role                user_role    not null default 'viewer',
  state               record_state not null default 'active',
  failed_login_count  integer      not null default 0 check (failed_login_count >= 0),
  locked_until        timestamptz,
  last_sign_in_at     timestamptz,
  preferred_lang      lang_code    not null default 'ar',
  created_at          timestamptz  not null default now(),
  created_by          uuid         references users(id),
  updated_at          timestamptz  not null default now(),
  updated_by          uuid         references users(id)
);

-- sessions (FEAT-001; ADR-005) -------------------------------------------
-- token_hash = SHA-256 of the random 256-bit session id; raw id is only in the cookie.
create table sessions (
  token_hash          bytea        primary key,
  user_id             uuid         not null references users(id) on delete cascade,
  csrf_token          text         not null,
  created_at          timestamptz  not null default now(),
  last_seen_at        timestamptz  not null default now(),
  absolute_expires_at timestamptz  not null
);
create index sessions_user_idx on sessions (user_id);
create index sessions_expiry_idx on sessions (absolute_expires_at);

-- categories (FEAT-004; RULE-013,014) ------------------------------------
-- Flat categories only: no code, no parent, no custom attributes.
create table categories (
  id          uuid primary key default gen_random_uuid(),
  name_ar     varchar(80) not null check (length(btrim(name_ar)) between 1 and 80),
  name_en     varchar(80) not null check (length(btrim(name_en)) between 1 and 80),
  state       record_state not null default 'active',
  created_at  timestamptz not null default now(),
  created_by  uuid references users(id),
  updated_at  timestamptz not null default now(),
  updated_by  uuid references users(id)
);
create unique index categories_name_ar_uq on categories (lower(name_ar));
create unique index categories_name_en_uq on categories (lower(name_en));

-- assets (FEAT-005/006/007/009…015; RULE-005…011,016,017,029,030,031) ------
create table assets (
  id             uuid primary key default gen_random_uuid(),
  number         varchar(11)  not null unique
                 check (number ~ '^GA-[0-9]{8}$'),   -- ADR-008; global sequence, never reused
  name           varchar(100) not null check (length(btrim(name)) between 1 and 100),
  name_norm      text         not null,              -- normalised Arabic/Latin name for search (TASK-012)
  category_id    uuid         not null references categories(id) on delete restrict,
  status         asset_status not null,
  location       geography(Point, 4326) not null,    -- single point; old value replaced on edit
  notes          varchar(1000),                      -- not searched
  image_key      text,                               -- permanent object key, one optional image
  thumb_key      text,
  registered_at  timestamptz  not null default now(),
  version        integer      not null default 1 check (version >= 1),
  created_at     timestamptz  not null default now(),
  created_by     uuid         not null references users(id),
  updated_at     timestamptz  not null default now(),
  updated_by     uuid         not null references users(id),
  archived_at    timestamptz,                        -- soft delete; NULL = active
  archived_by    uuid references users(id),
  check ((archived_at is null) = (archived_by is null))
);
create index assets_category_idx       on assets (category_id);
create index assets_status_idx         on assets (status);
create index assets_registered_idx     on assets (registered_at desc, id);
create index assets_active_browse_idx  on assets (registered_at desc, id) where archived_at is null;
create index assets_location_gist      on assets using gist (location);
create index assets_location_active_gist on assets using gist (location) where archived_at is null;
create index assets_name_trgm          on assets using gin (name_norm gin_trgm_ops);
create index assets_number_trgm        on assets using gin (number gin_trgm_ops);

-- All normal reads (list, search, map, nearby, dashboard, image) use this view.
create view assets_visible with (security_invoker = true) as
  select * from assets where archived_at is null;

-- global asset-number sequence (ADR-008, Q-001) ----------------------------
-- One row, updated inside the asset-insert transaction. Rolled-back
-- transactions do not consume a number. No category prefix/counter.
create table asset_number_sequence (
  id          smallint primary key default 1 check (id = 1),
  last_value  integer  not null default 0 check (last_value >= 0 and last_value < 100000000)
);
insert into asset_number_sequence (id, last_value) values (1, 0);
-- next number: update asset_number_sequence set last_value = last_value + 1
--              where id = 1 returning 'GA-' || lpad(last_value::text, 8, '0');

-- staged uploads (FEAT-005 AC4, FEAT-006 AC6; ADR-006) ---------------------
create table uploads (
  id            uuid primary key default gen_random_uuid(),
  object_key    text        not null unique,
  thumb_key     text        not null,
  mime          text        not null check (mime in ('image/jpeg','image/png')),
  bytes         integer     not null check (bytes > 0 and bytes <= 5242880),
  width         integer     not null,
  height        integer     not null,
  uploaded_by   uuid        not null references users(id),
  asset_id      uuid        references assets(id),   -- NULL until attached; never shown for archived assets
  created_at    timestamptz not null default now(),
  expires_at    timestamptz not null default (now() + interval '1 hour')
);
create index uploads_expiry_idx on uploads (expires_at) where asset_id is null;
create index uploads_asset_idx on uploads (asset_id);

-- server-side settings (NFR-MAINT-001) -------------------------------------
create table settings (
  key         text primary key,
  value       jsonb       not null,
  updated_at  timestamptz not null default now(),
  updated_by  uuid references users(id)
);
insert into settings (key, value) values
  ('nearby_radius_m',        '10'::jsonb),
  ('session_idle_minutes',   '30'::jsonb),
  ('session_absolute_minutes', '720'::jsonb),
  ('lock_after_failures',    '5'::jsonb),
  ('lock_minutes',           '15'::jsonb),
  ('kingdom_bounds',         '{"minLat":16.0,"maxLat":32.5,"minLng":34.5,"maxLng":56.0}'::jsonb),
  ('map_style_url',          '{"value":"","note":"set by deployment env MAP_STYLE_URL"}'::jsonb),
  ('map_attribution',        '{"value":"© OpenStreetMap contributors","note":"set by deployment env MAP_ATTRIBUTION"}'::jsonb),
  ('map_provider',           '{"value":"osm","allowed":["osm","esri-hybrid"]}'::jsonb)
on conflict (key) do nothing;

-- failed sign-ins for names without an account (BUG-024); only an HMAC of the name; the key is not in the database ---
create table unknown_logins (
  username_hash  text        primary key,
  failures       integer     not null check (failures > 0),
  locked_until   timestamptz,
  updated_at     timestamptz not null          -- deleted after 7 days; at most about 10,000 rows
);
create index unknown_logins_updated_idx on unknown_logins (updated_at);

-- photos of the free public demo only (CR-008, ADR-013); empty with S3 storage ---
create table image_objects (
  key           text        primary key,
  content_type  text        not null check (content_type in ('image/jpeg','image/png')),
  body          bytea       not null,
  created_at    timestamptz not null default now()
);

-- No status_history table; no history trigger; no entity_ref; no category code;
-- no must_change_password; no deleted_assets view/table; no audit table.
```

## 1. Database roles and privileges

| Role | Purpose | Privileges |
|------|---------|------------|
| `ga_migrator` | Migrations and bootstrap DDL | Owns schema; runs plain SQL migrations |
| `ga_app` | API runtime | SELECT/INSERT/UPDATE on operational tables; no DELETE on `assets`, `users` or `categories` (assets archive via UPDATE; users/categories are state-managed; category DELETE allowed only when unreferenced, enforced in transaction); SELECT on `assets_visible`; full DML on `sessions`, `uploads` only as needed |

`assets_visible` is created with `security_invoker = true` so the caller's privileges apply. All asset reads (list, search, map, nearby, dashboard, details, image) query `assets_visible`; only the category-deletion reference check and the uniqueness constraint cover archived rows too.

## 2. Rules enforced in the database and services

| Rule | Implementation |
|------|----------------|
| Username unique and case-insensitive at login | `username` stored lowercase; `check` pattern; login applies `lower(btrim($1))`; unique constraint |
| One active Admin always exists (RULE-023) | Service transaction locks active Admin rows `FOR UPDATE`, refuses deactivation/demotion of the last one; refuses own deactivation and own role change; also enforced on `PATCH /users/{id}` and reset paths |
| Category names required/unique per language | `not null`, length checks, `categories_name_ar_uq` / `categories_name_en_uq`; API returns `DUPLICATE_NAME_AR` or `DUPLICATE_NAME_EN` |
| Category delete blocked by any asset incl. archived | `category_id` FK `on delete restrict`; service checks `exists (select 1 from assets where category_id=$1)` → `409 CATEGORY_IN_USE`; deactivation is always allowed |
| Category inactive use | API rejects choosing an inactive category on create/re-categorise with `CATEGORY_INACTIVE`; unchanged category on edit is allowed |
| Asset number unique/immutable/never reused | `number unique` covers archived rows; sequence only increments; `PATCH` never accepts `number`; category change does not touch it |
| Asset name/notes limits | `varchar(100)` + check; `varchar(1000)`; zod validation mirrors in `packages/shared` |
| Location required and inside Saudi Arabia | `not null` geography; service checks the outline of the Kingdom and the configured bounds before write and returns `422 OUTSIDE_KINGDOM`; the client uses the same shared function (CR-011) |
| One optional image | `image_key`/`thumb_key` single pair; `uploads` staging rows cleaned after 1 h and removed after commit on replace/remove/archive-not-needed (archive keeps image object for operator retention) |
| Archive only | `archived_at/by` set by `DELETE /assets/{id}` (archive); all normal reads through `assets_visible` return 404 for archived rows; no restore/delete-list code |
| Optimistic concurrency | `UPDATE assets SET ..., version = version + 1 WHERE id=$1 AND version=$2 AND archived_at IS NULL`; 0 rows → `409 ASSET_VERSION_CONFLICT` |
| Search fields only | GIN trigram indexes on `name_norm` and `number`; `notes` has no trigram index and is not searched |
| No history cores | No table, trigger, endpoint or screen records prior status/location values; `created/updated/registered/archived` stamps remain |

## 3. Key queries

### 3.1 Authentication and sessions

```sql
-- login lookup (username normalised to lowercase; password checked case-sensitively with Argon2id)
select id, name, username, password_hash, role, state, failed_login_count, locked_until
from users where username = lower(btrim($1));

-- session resolution (hash of cookie value); idle and absolute timeouts checked here
select s.user_id, s.csrf_token, s.last_seen_at, s.absolute_expires_at, u.role, u.state
from sessions s join users u on u.id = s.user_id
where s.token_hash = $1
  and s.absolute_expires_at > now()
  and greatest(s.last_seen_at, s.created_at) > now() - ($idle_minutes || ' minutes')::interval;
```

On failure: increment `failed_login_count`; at 5 set `locked_until = now() + 15 minutes`; return `423 ACCOUNT_LOCKED` with `retryAfterSeconds`. Unknown username still performs a dummy Argon2id verify; wrong password/username/deactivated account return the same generic `401 INVALID_CREDENTIALS`. Admin reset password updates `password_hash`, sets `locked_until = null`, `failed_login_count = 0` and deletes all sessions of that user in one transaction.

### 3.2 Nearby assets (same category only)

```sql
select a.id, a.number, a.name, a.category_id, a.status,
       ST_Y(a.location::geometry) as lat, ST_X(a.location::geometry) as lng,
       ST_Distance(a.location, $point::geography) as distance_m
from assets_visible a
where a.category_id = $categoryId
  and ($excludeId::uuid is null or a.id <> $excludeId::uuid)
  and ST_DWithin(a.location, $point::geography, $radius_m)
order by distance_m, a.id
limit 11;
```

Returns up to 10 items plus `more` when an 11th row exists. `ST_DWithin` is inclusive at exactly 10.0 m. Only active, same-category assets are compared; archived and other-category assets are excluded.

### 3.3 Archive and category delete

```sql
-- archive (soft delete): no row removal, number remains reserved
update assets
   set archived_at = now(), archived_by = $actor, updated_at = now(), updated_by = $actor,
       version = version + 1
 where id = $id and version = $version and archived_at is null
 returning id, number, archived_at;

-- category deletion guard includes archived assets
select exists (select 1 from assets where category_id = $categoryId);
```

`DELETE /categories/{id}` runs the guard and the delete in one transaction; the FK `on delete restrict` is the backstop. `GET /assets/{id}` and `GET /assets/{id}/image` select from `assets_visible`, so archived assets return `404 ASSET_NOT_FOUND` for both roles.

### 3.4 List/map filter and dashboard

- Shared filter SQL uses `assets_visible` plus optional `name_norm ILIKE '%'||normalise($q)||'%'` OR `number ILIKE '%'||$q||'%'`, category ids, status list and `registered_at` date range in `Asia/Riyadh` (inclusive dates).
- `/map/assets` selects compact rows from the same filtered set, ordered by `id`, rounded to 6 decimals; no pagination.
- Dashboard: total and status counts from `assets_visible` (statuses zero-filled in the response); category counts include every active category (even zero) and inactive categories that still have active assets. No caching.
- Category list returns `assetCount` counting all assets including archived (so a non-zero count explains why deletion is blocked).

## 4. Initial and demo data (bootstrap/seed only)

Bootstrap inserts default `settings`, three active categories with Arabic/English names (`أعمدة الإنارة`/`Light poles`, `أشجار`/`Trees`, `لوحات إرشادية`/`Signs`) and one initial Admin whose username and initial password come from environment variables (no default password committed). Demo seed CLI (`pnpm seed --assets 10000 --seed 42`, TASK-030) uses the domain services, creates demo users with documented demo-only usernames/passwords, and refuses when `APP_ENV` is not local/demo/test (never production). Demo seed data are synthetic; no real personal data.

## 5. Storage, backup and retention

- Image objects live in MinIO (S3-compatible) under random keys; original filenames are not stored. Re-encoded objects and thumbnails are accessible only through the authenticated API image route with `Cache-Control: private`.
- Local/POC backup (TASK-031): nightly `pg_dump` custom format plus a copy of the MinIO bucket, retained 14 days on a local backup volume; restore is a documented `pg_restore` + object-copy drill. There is no HA, replication or SLA (ADR-010).
- No real production data is hosted. If production hosting is approved later, retention, residency, access review and PDPL/NCA requirements require a new ADR and updated schema/ops plan.

## 6. Volumes and growth

Initial: 10,000 assets, ≤ 10,000 images, 50 user accounts (not a concurrent-session target), 3–20 categories. Design point: 50,000 assets. No history or audit rows grow with edits; `sessions` are short-lived and purged on expiry/logout; staged `uploads` expire after one hour.
