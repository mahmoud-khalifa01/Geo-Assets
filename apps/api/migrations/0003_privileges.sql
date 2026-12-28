-- Runtime role privileges (TASK-002, 02-data-physical.md section 1)
-- ga_app is created by the environment setup / bootstrap role script, not here.
-- ga_app never gets DELETE on assets or users; categories DELETE is allowed
-- only for unreferenced categories (service transaction + FK restrict backstop).

grant usage on schema public to ga_app;

grant select, insert, update on users to ga_app;
grant select, insert, update on categories to ga_app;
grant delete on categories to ga_app;
grant select, insert, update on assets to ga_app;
grant select, insert, update on asset_number_sequence to ga_app;
grant select, insert, update, delete on sessions to ga_app;
grant select, insert, update, delete on uploads to ga_app;
grant select, insert, update on settings to ga_app;
grant select on assets_visible to ga_app;

-- Explicitly ensure no destructive privileges on retained entities.
revoke delete, truncate on assets from ga_app;
revoke delete, truncate on users from ga_app;
revoke delete, truncate on settings from ga_app;
