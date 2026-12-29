# Runbook: free public demo (CR-008, ADR-013)

One public address for showing the POC, with **synthetic data only**. It is not a production
environment: no real data, no availability promise, and the security tests (TASK-032) are still
open.

| Part | Service | Free plan limits (checked 2026-12-29) |
|------|---------|----------------------------------------|
| Web app and API, one container | [Render](https://render.com/docs/free), Frankfurt | 512 MB memory; sleeps after 15 minutes without visitors, the next visit takes about a minute; 750 hours a month |
| Database and photos | [Neon](https://neon.com/pricing), PostgreSQL 16 with PostGIS | 0.5 GB storage; 100 compute hours a month; sleeps after 5 minutes, wakes by itself |

## Set up once

1. **Neon** (your own account): create a project with **PostgreSQL 16** in **Frankfurt**. Under
   *Connect*, turn **connection pooling off** and copy the connection string.
2. Create the file `backups/neon.env` (ignored by git) with one line:

   ```
   DATABASE_ADMIN_URL=<the connection string>
   ```

3. Prepare the database. This creates the roles, tables, the first Admin and 10,000 demo assets:

   ```
   docker compose -f deploy/cloud-setup.yml run --rm --build setup
   ```

   The accounts and the value for Render are now in `backups/public-demo.txt`. Keep it private.
4. Push the repository to GitHub.
5. **Render** (your own account): *New > Blueprint*, choose the repository and its branch. Render
   reads `render.yaml` and asks for `DATABASE_URL`: paste the value from `backups/public-demo.txt`.
6. When the deploy is live, open the `onrender.com` address and sign in.

Share the address with the account `demo.viewer`, which can only read. Do not share the Admin
accounts: anyone who has one can change the data and upload photos.

## Afterwards

| Task | How |
|------|-----|
| New version | Push, then *Manual Deploy* in Render. If `apps/api/migrations` changed, repeat step 3 first |
| Before a meeting | Open the address a few minutes early, so that it is awake |
| Take it offline | *Suspend* in Render |
| Remove it | Delete the service in Render and the project in Neon, then `backups/neon.env` and `backups/public-demo.txt` |

## Differences from the Docker Compose stack

- Photos are stored in the table `image_objects` (`IMAGE_STORAGE=database`), because Render's free
  plan has no disk. They stay private and go through the same API route. They count towards the
  0.5 GB of Neon.
- nginx and the API share one container (target `cloud` in `Dockerfile`). Render provides HTTPS.
- API documentation is off (`API_DOCS_ENABLED=false`).
- There are no backups. The demo data can be created again with step 3 on a new Neon project.
