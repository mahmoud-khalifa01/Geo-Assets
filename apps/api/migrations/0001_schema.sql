-- GeoAssets physical schema (TASK-002, 02-data-physical.md)
-- Forward-only migration. Run as ga_migrator (schema owner).

-- Installed beforehand by db:init (PostGIS needs a superuser); no-ops here.
create extension if not exists postgis;
create extension if not exists pg_trgm;
create extension if not exists pgcrypto;

-- enums ----------------------------------------------------------------------
create type user_role     as enum ('admin', 'viewer');
create type record_state  as enum ('active', 'inactive');
create type asset_status  as enum ('good', 'needs_maintenance', 'out_of_service');
create type lang_code     as enum ('ar', 'en');

-- users (FEAT-001/002/003; RULE-001,003,023,026) -----------------------------
create table users (
  id                  uuid primary key default gen_random_uuid(),
  name                varchar(100) not null check (length(btrim(name)) between 1 and 100),
  username            varchar(64)  not null unique
                      check (username = lower(username)
                             and username ~ '^[a-z0-9._-]{3,64}$'),
  password_hash       text         not null,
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

-- sessions (FEAT-001; ADR-005) ----------------------------------------------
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

-- categories (FEAT-004; RULE-013,014) ---------------------------------------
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

-- assets (FEAT-005/006/007/009...015; RULE-005...011,016,017,029,030,031) ----
create table assets (
  id             uuid primary key default gen_random_uuid(),
  number         varchar(11)  not null unique
                 check (number ~ '^GA-[0-9]{8}$'),
  name           varchar(100) not null check (length(btrim(name)) between 1 and 100),
  name_norm      text         not null,
  category_id    uuid         not null references categories(id) on delete restrict,
  status         asset_status not null,
  location       geography(Point, 4326) not null,
  notes          varchar(1000),
  image_key      text,
  thumb_key      text,
  registered_at  timestamptz  not null default now(),
  version        integer      not null default 1 check (version >= 1),
  created_at     timestamptz  not null default now(),
  created_by     uuid         not null references users(id),
  updated_at     timestamptz  not null default now(),
  updated_by     uuid         not null references users(id),
  archived_at    timestamptz,
  archived_by    uuid references users(id),
  check ((archived_at is null) = (archived_by is null)),
  check ((image_key is null) = (thumb_key is null))
);
create index assets_category_idx        on assets (category_id);
create index assets_status_idx          on assets (status);
create index assets_registered_idx      on assets (registered_at desc, id);
create index assets_active_browse_idx   on assets (registered_at desc, id) where archived_at is null;
create index assets_location_gist       on assets using gist (location);
create index assets_location_active_gist on assets using gist (location) where archived_at is null;
create index assets_name_trgm           on assets using gin (name_norm gin_trgm_ops);
create index assets_number_trgm         on assets using gin (number gin_trgm_ops);

-- All normal reads (list, search, map, nearby, dashboard, image) use this view.
create view assets_visible with (security_invoker = true) as
  select * from assets where archived_at is null;

-- global asset-number sequence (ADR-008, Q-001) ------------------------------
create table asset_number_sequence (
  id          smallint primary key default 1 check (id = 1),
  last_value  integer  not null default 0 check (last_value >= 0 and last_value < 100000000)
);
insert into asset_number_sequence (id, last_value) values (1, 0);

-- staged uploads (FEAT-005 AC4, FEAT-006 AC6; ADR-006) -----------------------
create table uploads (
  id            uuid primary key default gen_random_uuid(),
  object_key    text        not null unique,
  thumb_key     text        not null,
  original_name text,
  mime          text        not null check (mime in ('image/jpeg','image/png')),
  bytes         integer     not null check (bytes > 0 and bytes <= 5242880),
  width         integer     not null,
  height        integer     not null,
  uploaded_by   uuid        not null references users(id),
  asset_id      uuid        references assets(id),
  created_at    timestamptz not null default now(),
  expires_at    timestamptz not null default (now() + interval '1 hour')
);
create index uploads_expiry_idx on uploads (expires_at) where asset_id is null;
create index uploads_asset_idx on uploads (asset_id);

-- server-side settings (NFR-MAINT-001) ---------------------------------------
create table settings (
  key         text primary key,
  value       jsonb       not null,
  updated_at  timestamptz not null default now(),
  updated_by  uuid references users(id)
);
