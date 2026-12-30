-- Fixes of test run 1 (CR-012).

-- The limits for names, notes and photos are part of the contract, not settings (BUG-019).
delete from settings where key in ('name_max_length', 'notes_max_length', 'image_max_bytes');

-- The name of a chosen file can contain personal data and was never shown.
alter table uploads drop column original_name;

-- Failed sign-ins for names without an account. They have to outlive a restart like the
-- counters in `users`, or the difference would show which names exist (BUG-024). People also
-- type passwords into the name field, so only a keyed hash is kept.
create table unknown_logins (
  username_hash  text        primary key,
  failures       integer     not null check (failures > 0),
  locked_until   timestamptz,
  updated_at     timestamptz not null
);
create index unknown_logins_updated_idx on unknown_logins (updated_at);

grant select, insert, update, delete on unknown_logins to ga_app;
