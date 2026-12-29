#!/bin/bash
# Replaces the local demo data with a snapshot (TASK-031). See docs/runbooks/local-operations.md.
# Run it with: docker compose run --rm restore <snapshot> --confirm
set -euo pipefail

BACKUP_DIR=${BACKUP_DIR:-/backups}
MEDIA_DIR=${MEDIA_DIR:-/media}
DATABASE=${PGDATABASE:-geo_assets}

fail() {
  echo "$1" >&2
  exit 1
}

case "${APP_ENV:-}" in
  local | demo | test) ;;
  *) fail 'Restore only runs with APP_ENV set to local, demo or test' ;;
esac
snapshot=${1:-}
if [[ -z $snapshot || ! -d $BACKUP_DIR/$snapshot ]]; then
  echo 'Available snapshots:' >&2
  (cd "$BACKUP_DIR" && ls -d [0-9]*-[0-9]* >&2 2>/dev/null) || true
  fail 'Usage: restore <snapshot> --confirm'
fi
[[ ${2:-} == --confirm ]] ||
  fail "This deletes the current database and images. Add --confirm to restore $snapshot."

cd "$BACKUP_DIR/$snapshot"
sha256sum --quiet --check SHA256SUMS || fail 'The snapshot is damaged; nothing was changed'

# Both would keep writing to the data that is being replaced.
for service in ${RUNNING_CHECK-api:3000 minio:9000}; do
  if timeout 2 bash -c "</dev/tcp/${service/://}" 2>/dev/null; then
    fail "Stop the application first: docker compose stop web api minio"
  fi
done

export PGOPTIONS='--client-min-messages=warning'
psql -qv ON_ERROR_STOP=1 postgres \
  -c "drop database if exists \"$DATABASE\" with (force)" \
  -c "create database \"$DATABASE\" owner ga_migrator"
pg_restore --exit-on-error --dbname="$DATABASE" database.dump
find "$MEDIA_DIR" -mindepth 1 -delete
tar -xzf media.tar.gz -C "$MEDIA_DIR"

restored=$(
  grep '^snapshot=' manifest.txt
  psql -qAt "$DATABASE" <<'SQL'
select 'assets=' || count(*) from assets;
select 'archived=' || count(*) from assets where archived_at is not null;
select 'images=' || count(*) from uploads where asset_id is not null;
select 'categories=' || count(*) from categories;
select 'users=' || count(*) from users;
SQL
)
echo "$restored"
[[ $restored == "$(cat manifest.txt)" ]] || fail 'The restored counts differ from the snapshot'
echo 'Restored. Start the application: docker compose up -d'
