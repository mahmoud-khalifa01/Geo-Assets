-- Image storage inside the database, for the free public demo only (CR-008): its host has no
-- persistent disk and no object storage. Stays empty when IMAGE_STORAGE is `s3`.
create table image_objects (
  key           text        primary key,
  content_type  text        not null check (content_type in ('image/jpeg','image/png')),
  body          bytea       not null,
  created_at    timestamptz not null default now()
);

grant select, insert, delete on image_objects to ga_app;
