-- Default server-side settings (TASK-002, 02-data-physical.md)
-- No secrets here: map style/attribution values are placeholders overridden by env.

insert into settings (key, value) values
  ('nearby_radius_m',          '10'::jsonb),
  ('name_max_length',          '100'::jsonb),
  ('notes_max_length',         '1000'::jsonb),
  ('image_max_bytes',          '5242880'::jsonb),
  ('session_idle_minutes',     '30'::jsonb),
  ('session_absolute_minutes', '720'::jsonb),
  ('lock_after_failures',      '5'::jsonb),
  ('lock_minutes',             '15'::jsonb),
  ('kingdom_bounds',           '{"minLat":16.0,"maxLat":32.5,"minLng":34.5,"maxLng":56.0}'::jsonb),
  ('map_style_url',            '{"value":"","note":"set by deployment env MAP_STYLE_URL"}'::jsonb),
  ('map_attribution',          '{"value":"© OpenStreetMap contributors","note":"set by deployment env MAP_ATTRIBUTION"}'::jsonb),
  ('map_provider',             '{"value":"osm","allowed":["osm","esri-hybrid"]}'::jsonb)
on conflict (key) do nothing;
