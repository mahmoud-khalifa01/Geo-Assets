#!/bin/sh
# Prepares the hosted database of the public demo (docs/runbooks/public-demo.md): roles, tables,
# first Admin and demo data. Repeating it is safe and keeps the same passwords.
set -eu
: "${DATABASE_ADMIN_URL:?Put the connection string of the database in backups/neon.env}"
OUT=/backups/public-demo.txt
secret() { node -e "console.log('Ga1' + require('crypto').randomBytes(18).toString('hex'))"; }

if [ -s "$OUT" ]; then
  . "$OUT"
else
  PG_MIGRATOR_PASSWORD=$(secret)
  PG_APP_PASSWORD=$(secret)
  BOOTSTRAP_ADMIN_PASSWORD=$(secret)
  DEMO_ADMIN_PASSWORD=$(secret)
  DEMO_VIEWER_PASSWORD=$(secret)
fi
export PG_MIGRATOR_PASSWORD PG_APP_PASSWORD BOOTSTRAP_ADMIN_PASSWORD
export DEMO_ADMIN_PASSWORD DEMO_VIEWER_PASSWORD
as_role() {
  ROLE=$1 SECRET=$2 node -e "
    const url = new URL(process.env.DATABASE_ADMIN_URL);
    url.username = process.env.ROLE;
    url.password = process.env.SECRET;
    url.pathname = '/geo_assets';
    console.log(url.toString());"
}
MIGRATOR_DATABASE_URL=$(as_role ga_migrator "$PG_MIGRATOR_PASSWORD")
DATABASE_URL=$(as_role ga_app "$PG_APP_PASSWORD")
export MIGRATOR_DATABASE_URL DATABASE_URL

if [ ! -s "$OUT" ]; then
  umask 077
  cat >"$OUT" <<EOF
# Secrets of the public demo. Keep this file private and never commit it.
# Accounts: admin / BOOTSTRAP_ADMIN_PASSWORD, demo.admin / DEMO_ADMIN_PASSWORD,
#           demo.viewer / DEMO_VIEWER_PASSWORD (the one to share)
BOOTSTRAP_ADMIN_PASSWORD='$BOOTSTRAP_ADMIN_PASSWORD'
DEMO_ADMIN_PASSWORD='$DEMO_ADMIN_PASSWORD'
DEMO_VIEWER_PASSWORD='$DEMO_VIEWER_PASSWORD'
PG_MIGRATOR_PASSWORD='$PG_MIGRATOR_PASSWORD'
PG_APP_PASSWORD='$PG_APP_PASSWORD'
# The value Render asks for:
DATABASE_URL='$DATABASE_URL'
EOF
fi

node dist/db/init-cli.js
node dist/db/migrate-cli.js
node dist/db/bootstrap-cli.js
node dist/seed/cli.js seed || echo 'Demo data was not added; see the line above.'
echo 'Done. Accounts and DATABASE_URL: backups/public-demo.txt'
