# Non-functional test cases

Phase: Testing · Version 1 · 2026-12-30 · Results: [ledger](../../traceability/ledger.md). Conditions and targets: [NFR plan](../../03-technical-planning/04-nfr-plan.md). Test data and rules: [test plan](../README.md).

### TC-114 — Load with 20 users

**NFR-CAP-001** · P1 · Levels: P · – · TASK-030, 032

**Before:** D-SEED-10K + 50 accounts; conditions of the NFR plan.

**Steps**

1. k6 read profile, 5 minutes.
2. Single requests on D-SEED-50K for list, map and search.

**Expected**

- Errors below 1%, p95 within the NFR-PERF targets, no 5xx; 50K values recorded.

**Existing tests:** none. **Execution:** Measurement: k6.

### TC-115 — Speed and size of the map

**NFR-PERF-001** · P1 · Levels: P · – · TASK-013, 019, 032

**Before:** D-SEED-10K; 20 Mbps / 40 ms.

**Steps**

1. Measure to the first use of the map, three runs, cold cache.
2. Measure `/map/assets` with gzip at 10K and 50K.
3. Record the phone profile.

**Expected**

- 3 s or less on the desktop; 150 KB or less at 10K, 750 KB or less at 50K; phone value recorded.

**Existing tests:** none. **Execution:** Measurement: timing script.

### TC-116 — Speed of search and filter

**NFR-PERF-002** · P2 · Levels: P · – · TASK-012, 020, 032

**Before:** D-SEED-10K.

**Steps**

1. 20 different searches and filters in the browser; API values from TC-114.

**Expected**

- Screen p95 2 s or less; API p95 1 s or less.

**Existing tests:** none. **Execution:** Measurement: k6 + timing script.

### TC-117 — Speed of the nearby check

**NFR-PERF-003** · P2 · Levels: P · – · TASK-014, 032

**Before:** D-SEED-10K.

**Steps**

1. API values from TC-114; boundary data of TC-075.

**Expected**

- p95 1 s or less and correct results.

**Existing tests:** none. **Execution:** Measurement: k6.

### TC-118 — Speed of the dashboard

**NFR-PERF-004** · P2 · Levels: P · – · TASK-015, 029, 032

**Before:** D-SEED-10K.

**Steps**

1. Three cold loads; API values from TC-114; add the sums.

**Expected**

- 3 s or less; API p95 1 s or less; sums equal the total.

**Existing tests:** none. **Execution:** Measurement: k6 + timing script.

### TC-119 — Transport and browser security

**NFR-SEC-001** · P1 · Levels: S · – · TASK-031, 032

**Before:** Docker stack.

**Steps**

1. Connect with TLS 1.1, 1.2 and 1.3.
2. Read the headers of page and API and the cookie after sign-in.
3. List the requests of the map page.
4. Open the HTTP port.

**Expected**

- 1.1 refused.
- HSTS, CSP, `nosniff`; cookie `Secure; HttpOnly; SameSite=Lax; Path=/`.
- No foreign host but the tile server, no HTTP; HTTP redirects.

**Existing tests:** `tests/e2e/src/platform.spec.ts`. **Execution:** Automated.

### TC-120 — Passwords

**NFR-SEC-002** · P1 · Levels: U, I, S · – · TASK-004, 006, 032

**Steps**

1. Create users with each variant.
2. Read a stored hash.
3. Compare 30 answers for an unknown username with 30 for a wrong password.

**Variants:** 9, 10, 128 and 129 characters · no digit; no letter · Arabic letters only plus a digit

**Expected**

- Only values within the policy are accepted.
- Argon2id, 19 MiB, 2 iterations, own salt.
- No clear difference between the two medians (less than 20%).

**Existing tests:** `apps/api/src/__tests__/users.integration.test.ts`, `packages/shared/src/__tests__/schemas.test.ts`. **Execution:** Automated.

### TC-121 — Role and operation matrix

**NFR-SEC-003** · P1 · Levels: I, S · – · TASK-005, 032

**Before:** D-ASSETS.

**Steps**

1. Call all 24 operations as anonymous, Viewer and Admin.
2. Call undocumented methods and addresses.

**Variants:** archived and missing ids

**Expected**

- 401 / 403 / success as in the contract; 404 for archived; nothing beyond the contract exists.

**Existing tests:** `apps/api/src/__tests__/authorization.integration.test.ts`, `apps/api/src/__tests__/openapi.test.ts`. **Execution:** Automated.

### TC-122 — Sessions, lockout and CSRF

**NFR-SEC-004** · P1 · Levels: I, S · – · TASK-004, 005, 006, 032

**Before:** Changeable clock.

**Steps**

1. Idle 29 and 31 minutes; active use for 12 hours.
2. Fail 5 times, wait 15 minutes.
3. 11 sign-ins in a minute from one address.
4. Writes without, with a wrong and with another session's CSRF token.

**Variants:** lockout of an unknown username · reset by a correct sign-in after 4 failures · false `X-Forwarded-For`

**Expected**

- Ends after 30 idle minutes and after 12 hours.
- 423 with the waiting time, also for unknown names; free again afterwards.
- 429 for the 11th; a false header does not help.
- 403 `INVALID_CSRF_TOKEN`.

**Existing tests:** `apps/api/src/__tests__/auth.integration.test.ts`, `apps/api/src/__tests__/authorization.integration.test.ts`. **Execution:** Automated.

### TC-123 — Uploads

**NFR-SEC-005** · P1 · Levels: I, S · – · TASK-008, 032

**Before:** D-IMG.

**Steps**

1. Upload each file; read the stored object and the image address.
2. Leave an upload unused for an hour.

**Variants:** JPEG and PNG · SVG in disguise · more than 5 MB · JPEG with GPS data and rotation · 6,000 px wide · 50 megapixels and more · address without a session; as Viewer; for an archived asset

**Expected**

- Valid ones are re-encoded without GPS data, upright, 4,000 px at most, with a 256 px thumbnail; `private, no-store`.
- Others refused; unused uploads are deleted; 401 / 200 / 404.

**Existing tests:** `apps/api/src/__tests__/uploads.integration.test.ts`, `apps/api/src/db/__tests__/schema.integration.test.ts`. **Execution:** Automated.

### TC-124 — Dependencies, ZAP and ASVS

**NFR-SEC-006** · P1 · Levels: S · – · TASK-003, 032

**Before:** Docker stack with synthetic data.

**Steps**

1. `pnpm audit`.
2. ZAP plan `tests/security/zap.yaml`.
3. Review the ASVS level 1 checklist against the running system.

**Expected**

- No open high or critical finding; medium ones accepted by the Project Owner in writing.

**Existing tests:** none. **Execution:** Audit, ZAP, checklist.

### TC-125 — Logs

**NFR-SEC-007** · P1 · Levels: I, S · – · TASK-003, 004, 006, 009, 010, 011, 032

**Before:** Log level info.

**Steps**

1. Sign in, fail, get locked, sign out, create a user, change role and state, reset a password, create, edit and archive an asset, delete a category.
2. Search the log for the passwords, cookie, CSRF token, notes and usernames used.

**Expected**

- One event for each action with ids; none of the searched values.
- No history or audit table; stamps filled.

**Existing tests:** `apps/api/src/__tests__/app.test.ts`, `apps/api/src/__tests__/asset-reads.integration.test.ts`, `apps/api/src/__tests__/assets-update.integration.test.ts`, `apps/api/src/__tests__/assets.integration.test.ts`, `apps/api/src/__tests__/auth.integration.test.ts`, `apps/api/src/__tests__/users.integration.test.ts`. **Execution:** Automated.

### TC-126 — Data minimisation

**NFR-SEC-008** · P2 · Levels: I, S · – · TASK-002, 030, 031, 032

**Steps**

1. List tables and columns; watch the browser requests of a whole session; search the repository for real data.

**Expected**

- No email, phone or tracking; no analytics host; demo data only; seed refuses production (TC-112).

**Existing tests:** `apps/api/src/__tests__/seed.integration.test.ts`, `apps/api/src/db/__tests__/schema.integration.test.ts`. **Execution:** Inspection + automated.

### TC-127 — Completeness of both languages

**NFR-I18N-001** · P1 · Levels: U, E, L · – · TASK-001, 017, 027, 029, 032

**Steps**

1. Key parity check.
2. Open all 12 screens in both languages on desktop and phone, with errors, dialogs and empty states; look for text of the other language.

**Expected**

- Same keys; no untranslated or fixed text; nothing cut off.

**Existing tests:** `tests/e2e/src/shell-login.spec.ts`. **Execution:** Key parity script + new language sweep.

### TC-128 — Usability with five people

**NFR-USA-001** · P2 · Levels: Manual, E · – · TASK-024, 032

**Before:** Five target users; phone with the public demo.

**Steps**

1. Follow `docs/runbooks/manual-checks.md`.

**Expected**

- At least 4 of 5 finish tasks 1 and 2 alone; a trained Admin registers on a phone within 2 minutes.

**Existing tests:** none. **Execution:** Manual: people.

### TC-129 — Accessibility

**NFR-USA-002** · P1 · Levels: A · – · TASK-017, 024, 032

**Before:** D-ASSETS.

**Steps**

1. axe on all 12 screens, dialogs and sheets.
2. Sign in, register, archive, filter and switch language with the keyboard only.

**Variants:** both languages · light and dark · desktop and phone

**Expected**

- No serious or critical finding.
- Every step is possible, the focus is visible and returns after a dialog; the map has the list as an alternative.

**Existing tests:** `tests/e2e/src/platform.spec.ts`, `tests/e2e/src/shell-login.spec.ts`. **Execution:** Automated.

### TC-130 — Compatibility at phone and desktop size

**NFR-COMP-001** · P2 · Levels: E, M · – · TASK-032

**Before:** Docker stack.

**Steps**

1. As TC-107, at 360 and 390 px as well.

**Variants:** Chromium · Firefox · WebKit · Edge · real Android · real iPhone

**Expected**

- No blocked core flow and no side scrolling.

**Existing tests:** none. **Execution:** Automated in 4 browsers + real devices.

### TC-131 — Local hosting only

**NFR-HOST-001** · P2 · Levels: Manual, I · – · TASK-016, 030, 031, 032

**Before:** Commit under test.

**Steps**

1. Read Compose files, CI, `render.yaml` and scripts for deployments and cloud calls.
2. Run the seed guard (TC-112).

**Expected**

- Nothing deploys by itself; CR-008 is only prepared and not active; no paid service.

**Existing tests:** `apps/api/src/__tests__/seed.integration.test.ts`. **Execution:** Inspection + automated.

### TC-132 — Backup and restore

**NFR-AVAIL-001** · P1 · Levels: Manual, I · – · TASK-031, 032

**Before:** Docker stack with MinIO and one photo.

**Steps**

1. `create`, backup, `later`, restore, `check` of `tests/e2e/drill.mjs`.
2. Restore a damaged snapshot; restore while the application runs.

**Expected**

- Assets, users and photo as at the backup; the later asset is gone.
- Both wrong cases refused without a change.

**Existing tests:** none. **Execution:** Scripted drill on Docker.

### TC-133 — Settings without code changes

**NFR-MAINT-001** · P2 · Levels: I · – · TASK-002, 003, 004, 014, 016, 031, 032

**Steps**

1. Set the nearby radius to 20 m; idle time to 5 minutes; map provider to `esri-hybrid`.
2. Set an invalid value.

**Expected**

- Each change works within 60 seconds or after a restart for environment values, in API and form.
- The invalid value is reported and does not break the running system.

**Existing tests:** `apps/api/src/__tests__/app.integration.test.ts`, `apps/api/src/__tests__/asset-reads.integration.test.ts`, `apps/api/src/__tests__/auth.integration.test.ts`, `apps/api/src/__tests__/config.test.ts`, `apps/api/src/db/__tests__/schema.integration.test.ts`. **Execution:** Automated.
