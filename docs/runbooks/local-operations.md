# Runbook: local and demo operations (TASK-031)

For the Docker Compose stack on one computer, with synthetic data only. There is no production
hosting, no high availability and no off-site copy: if this computer is lost, so are the backups.

## Prerequisites

- Docker Desktop (or Docker Engine with Compose v2).
- `.env` in the repository root, copied from `.env.example`, with `BOOTSTRAP_ADMIN_PASSWORD` set.
  Never commit it.

## Start, stop, state

| Command | Effect |
|---------|--------|
| `docker compose up -d --build` | Build and start; open https://localhost:8443 |
| `docker compose ps -a` | State of each service (`setup` ends with exit code 0) |
| `docker compose logs setup api web` | Startup problems |
| `docker compose down` | Stop; data is kept |
| `docker compose down -v` | Stop and **delete all data**, the certificate included |

http://localhost:8080 only redirects to HTTPS.

## Certificate

The `web` container creates a self-signed certificate for `localhost` on its first start and keeps
it in the `certs` volume. The browser therefore warns once; choose to continue. To remove the
warning on Windows, trust the certificate for your own account:

```powershell
docker compose cp web:/etc/nginx/certs/tls.crt geoassets.crt
certutil -user -addstore Root geoassets.crt
# undo
certutil -user -delstore Root "GeoAssets local demo"
```

To use a certificate of your own (for example from `mkcert localhost`), copy it to
`/etc/nginx/certs/tls.crt` and `tls.key` in the `web` container and restart that container.

HSTS is limited to five minutes on purpose: it applies to every port of `localhost`, so a long
value would also force other local projects onto HTTPS.

## Demo data

```bash
docker compose run --rm seed seed              # 10,000 assets, demo.admin and demo.viewer
docker compose run --rm seed seed --count 500  # smaller
docker compose run --rm seed reset --confirm   # remove the seeded data only
```

The passwords come from `DEMO_ADMIN_PASSWORD` and `DEMO_VIEWER_PASSWORD` in `.env`; without them
they are generated and printed once. The seed refuses a database that already has assets, or
accounts made in the application. The bootstrap Admin and categories may be there.

`reset` keeps assets registered during the demo. A demo account or category that such an asset
refers to stays as well.

## Base map

`MAP_PROVIDER` in `.env` is `osm` (default, low-volume demo use only) or `esri-hybrid`. Run
`docker compose up -d` afterwards. The Content-Security-Policy allows the tile host of the chosen
provider only. A style of your own needs `MAP_STYLE_URL`, `MAP_ATTRIBUTION` (the credit its
provider requires) and `MAP_EXTRA_HOSTS` (its hosts). Paid services need approval first.

## Backup

```bash
docker compose run --rm backup
```

Each run creates `backups/<UTC date-time>/` with the database dump, the image objects, a manifest
of record counts and SHA-256 checksums. The application keeps running. The 14 newest complete
snapshots are kept (`BACKUP_KEEP` changes this). A failed run removes only its own partial folder.

For a daily backup, let Task Scheduler or cron run the command in the repository folder.
Snapshots contain password hashes and all asset data: treat the folder as confidential. It is
excluded from git and from the Docker build.

## Restore

**This deletes the current database and images.** Take a backup first if they matter.

```bash
docker compose stop web api minio
docker compose run --rm restore                          # lists the snapshots
docker compose run --rm restore <snapshot> --confirm
docker compose up -d
```

The script stops without changing anything when a checksum is wrong or the application is still
running. Afterwards it compares the record counts with the manifest. On an empty installation run
`docker compose up -d` once before, so that the database roles exist.

Then check by hand: sign in, the asset count on the dashboard, the map, and one asset with a photo.

## Restore drill record

| Date | Snapshot | Environment | Result | Operator |
|------|----------|-------------|--------|----------|
| 2026-12-29 | scripts only | Linux, PostgreSQL 16 without containers, 10,095 assets, a stand-in image folder | Counts, image file and role privileges restored; damaged snapshot, running application, missing `--confirm` and production all refused; pruning kept 14 | AI |
| 2026-12-30 | 20261229-225224 | Docker stack on Windows (separate project), 10,001 assets, one photo in MinIO | Counts and photo identical after the restore; the asset added after the backup was gone | AI |
