#!/bin/bash
# Local demo backup (TASK-031): database dump and image objects in one snapshot folder.
# Run it with: docker compose run --rm backup
set -euo pipefail

BACKUP_DIR=${BACKUP_DIR:-/backups}
MEDIA_DIR=${MEDIA_DIR:-/media}
KEEP=${BACKUP_KEEP:-14}
DATABASE=${PGDATABASE:-geo_assets}

snapshot=$(date -u +%Y%m%d-%H%M%S)
partial="$BACKUP_DIR/.partial-$snapshot"
trap 'rm -rf "$partial"; echo "Backup failed; earlier snapshots were not touched" >&2' ERR
mkdir -p "$partial"

# The dump comes first: an image added meanwhile is then an unused extra, not a missing file.
pg_dump --format=custom --file="$partial/database.dump" "$DATABASE"
tar -czf "$partial/media.tar.gz" -C "$MEDIA_DIR" --exclude=./.minio.sys/tmp .

{
  echo "snapshot=$snapshot"
  psql -qAt "$DATABASE" <<'SQL'
select 'assets=' || count(*) from assets;
select 'archived=' || count(*) from assets where archived_at is not null;
select 'images=' || count(*) from uploads where asset_id is not null;
select 'categories=' || count(*) from categories;
select 'users=' || count(*) from users;
SQL
} >"$partial/manifest.txt"
pg_restore --list "$partial/database.dump" >/dev/null
gzip --test "$partial/media.tar.gz"
(cd "$partial" && sha256sum database.dump media.tar.gz manifest.txt >SHA256SUMS)

# Complete from here on: the name without `.partial` is what restore and pruning look at.
mv "$partial" "$BACKUP_DIR/$snapshot"
trap - ERR

find "$BACKUP_DIR" -mindepth 1 -maxdepth 1 -type d -name '[0-9]*-[0-9]*' | sort -r |
  tail -n "+$((KEEP + 1))" | while read -r old; do
  rm -rf "$old"
  echo "Removed old snapshot $(basename "$old")"
done
echo "Saved $snapshot"
cat "$BACKUP_DIR/$snapshot/manifest.txt"
