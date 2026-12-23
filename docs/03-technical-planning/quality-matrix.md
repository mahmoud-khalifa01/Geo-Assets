# Quality Matrix and Test Plan

Phase: Technical Planning · Version: 2 (final for the Technical Planning gate) · Date: 2026-12-23
Sources: 121 active acceptance criteria in [03-features.md](../01-analysis/03-features.md), 20 NFRs in [04-nfr.md](../01-analysis/04-nfr.md), screens in [02-screens.md](../02-design/02-screens.md).

**Inventory:** TC-001…TC-144 are allocated. **141 active test cases** = 121 acceptance-criteria tests + 20 NFR tests. **3 dropped tests** (TC-047, TC-048, TC-049) belong to dropped FEAT-008 (status history); they stay listed as `Dropped` and are not executed. New tests added for the 2026-12-23 decisions are TC-134…TC-144. One active TC maps to one AC or one NFR; a test may contain several steps/variants. Planned, not executed: results will be recorded in [../traceability/ledger.md](../traceability/ledger.md).

## 1. Test levels, environments and exit criteria

| Code | Level | Tool / method | Exit criterion |
|------|-------|---------------|----------------|
| U | Unit | Vitest | Validators/domain ≥90% lines in `packages/shared` and rule services; all pass |
| I | API / integration | Fastify inject + real PostGIS test container; contract tests against `api/openapi.yaml` | Every operation × documented role/error code covered; all pass |
| E | UI end-to-end | Playwright (Chromium, WebKit, Firefox) in `ar` and `en` | Every E-level active criterion passes in both languages and both directions |
| S | Security | role/abuse suites, ZAP baseline, ASVS L1 checklist, header/upload tests | No open High/Critical; no open Medium unless accepted by Project Owner with workaround |
| P | Performance | k6 + Lighthouse/trace under documented conditions ([04-nfr-plan.md](04-nfr-plan.md)) | NFR-PERF/CAP targets met on 10,000-asset seed; budgets recorded |
| A | Accessibility | axe-core + keyboard smoke | No serious/critical axe violations on the 12 active screens (WCAG 2.2 AA is a Should for POC; waiver is a change request) |
| L | Bilingual / RTL | key-parity check + manual/visual review | 100% AR/EN key parity; no clipped/overlapping text; mixed text direction correct |
| M | Mobile | Playwright 360/390 px + real device/manual pass | Core flows pass; 44×44 targets; camera optional |

**Testing entry (future Testing gate):** approved Technical Planning, implementation tasks complete, CI green, seed environment available, no open Blocker/Critical bug.
**Release recommendation criteria (preview):** every Must-feature active TC executed with Pass; zero open Blocker/Critical; at most 3 open Major with accepted workaround; all S/P/A/L checks recorded; 12 active screens reviewed in AR/EN; dropped TCs 047/048/049 not counted. A failed TC creates `BUG-nnn` linked to TC → FEAT/AC → fixing task/fix commit → retest result.

## 2. Feature coverage summary

| Feature | Title | Active ACs | Active TCs | Main levels |
|---------|-------|------------|------------|-------------|
| FEAT-001 | Login and logout | 7 | TC-001…006, TC-134 | U, I, E, S |
| FEAT-002 | Role-based access control | 6 | TC-007…012 | I, E, S |
| FEAT-003 | Manage users | 8 | TC-013…018, TC-135, TC-136 | U, I, E, S |
| FEAT-004 | Manage asset categories | 7 | TC-019…025 | U, I, E, L, S |
| FEAT-005 | Register asset | 10 | TC-026…033, TC-140, TC-141 | U, I, E, S, M, L |
| FEAT-006 | Edit asset | 10 | TC-034…041, TC-142, TC-143 | U, I, E, S, M |
| FEAT-007 | Archive asset (soft delete) | 6 | TC-042, 043, 045, 046, 137, 138 | U, I, E, S |
| FEAT-009 | View asset details | 6 | TC-044, 050…053, 139 | U, I, E, A, L, S |
| FEAT-010 | Map of all assets with status symbology | 7 | TC-054…060 | E, P, A, M |
| FEAT-011 | Asset information on map selection | 4 | TC-061…064 | I, E, M |
| FEAT-012 | Location picker (map and GPS) | 7 | TC-065…071 | U, I, E, S, M |
| FEAT-013 | Nearby asset detection | 8 | TC-072…079 | U, I, E, P, S |
| FEAT-014 | Search and filter | 6 | TC-080…085 | U, I, E, L, M |
| FEAT-015 | Assets list | 6 | TC-086…090, TC-144 | I, E, P, M |
| FEAT-016 | Dashboard | 7 | TC-091…097 | U, I, E, P, M |
| FEAT-017 | Bilingual interface (Arabic / English) | 6 | TC-098…103 | U, E, S, L |
| FEAT-018 | Responsive and mobile experience | 5 | TC-104…108 | E, P, M |
| FEAT-019 | Demo data seeding (POC tooling) | 5 | TC-109…113 | U, I |
| **Total active** | **18 features** | **121** | **121** | |

Non-functional: **20** active TCs (TC-114…TC-133 below). Dropped: FEAT-008 with TC-047…049.

## 3. Acceptance-criteria test cases (numeric order)

| TC | AC | Test summary / expected result | Levels | Planned in |
|----|----|--------------------------------|--------|------------|
| TC-001 | FEAT-001.AC1 | Active user signs in with correct credentials; lands on Map for Admin and Viewer | I, E | TASK-004, TASK-018 |
| TC-002 | FEAT-001.AC2 | Wrong username or password → one generic error, no session, no username enumeration | I, E, S | TASK-004, TASK-018 |
| TC-003 | FEAT-001.AC3 | Deactivated account with correct password refused with the same generic error | I, S | TASK-004, TASK-006 |
| TC-004 | FEAT-001.AC4 | Sign out ends session; protected page redirects to login | I, E, S | TASK-004, TASK-017, TASK-018 |
| TC-005 | FEAT-001.AC7 | Admin-set/reset password signs user in directly; no forced password-change step | I, E | TASK-004, TASK-006, TASK-018, TASK-028 |
| TC-006 | FEAT-001.AC5 | Unauthenticated protected URL redirects to login and returns to that URL after sign-in | I, E | TASK-004, TASK-017, TASK-018 |
| TC-007 | FEAT-002.AC1 | Viewer sees no create/edit/archive/user/category controls on any screen; read-only screens incl. Dashboard available | E | TASK-017, TASK-018 |
| TC-008 | FEAT-002.AC2 | Viewer calls every write/admin endpoint directly → `403 FORBIDDEN`; nothing changes | I, S | TASK-005 |
| TC-009 | FEAT-002.AC3 | Viewer opens Dashboard (UI and API) and read-only access is granted | I, E, S | TASK-005, TASK-015, TASK-029 |
| TC-010 | FEAT-002.AC4 | Viewer map/list shows all active assets | E | TASK-017, TASK-019, TASK-021 |
| TC-011 | FEAT-002.AC5 | Admin is granted every permitted action; self-protection exceptions remain refused | I, E | TASK-005, TASK-006, TASK-017 |
| TC-012 | FEAT-002.AC6 | Role change applies on the user's next request without re-login | I, E | TASK-005, TASK-006 |
| TC-013 | FEAT-003.AC1 | Admin creates user with name, username, role, initial password; user can sign in | E | TASK-006, TASK-028 |
| TC-014 | FEAT-003.AC2 | Duplicate username in any letter case rejected with clear message | I, E | TASK-006, TASK-028 |
| TC-015 | FEAT-003.AC3 | Admin changes another user's role; own-role change refused | I, E | TASK-006, TASK-028 |
| TC-016 | FEAT-003.AC4 | Deactivation blocks sign-in and ends open sessions; reactivation restores access | I, E, S | TASK-005, TASK-006, TASK-028 |
| TC-017 | FEAT-003.AC5 | Last active Admin cannot be deactivated/demoted; Admin cannot deactivate self | I, E | TASK-006, TASK-028 |
| TC-018 | FEAT-003.AC7 | Users list shows name, username, role, state, last sign-in; search by name or username | E | TASK-006, TASK-028 |
| TC-019 | FEAT-004.AC1 | Admin creates category with mandatory Arabic and English names; available and shown in UI language | I, E, L | TASK-007, TASK-027 |
| TC-020 | FEAT-004.AC2 | Duplicate Arabic name or duplicate English name rejected naming the duplicated field | I, E | TASK-007, TASK-027 |
| TC-021 | FEAT-004.AC3 | Admin edits Arabic/English names; saved and shown; no code field exists | I, E, S | TASK-007, TASK-027 |
| TC-022 | FEAT-004.AC4 | Unused category delete + confirm → removed | I, E | TASK-007, TASK-027 |
| TC-023 | FEAT-004.AC5 | Category used by any asset incl. archived → `409 CATEGORY_IN_USE`, deactivation succeeds | I, E | TASK-007, TASK-011, TASK-027 |
| TC-024 | FEAT-004.AC6 | Inactive category not offered for create/re-categorisation; existing assets keep/display it | E | TASK-007, TASK-024, TASK-027 |
| TC-025 | FEAT-004.AC7 | Viewer reads category names in details/filters; no management controls | E | TASK-017, TASK-027 |
| TC-026 | FEAT-005.AC1 | Registration form has name, category, status (Good preselected), notes, image, location; number/date read-only | I, E | TASK-024 |
| TC-027 | FEAT-005.AC2 | Valid save generates unique number, registration date, created stamps; appears in list, map and dashboard | I, E | TASK-009, TASK-012, TASK-013, TASK-015, TASK-019, TASK-024, TASK-029 |
| TC-028 | FEAT-005.AC3 | Missing name/category/status/location → inline errors per field, nothing created | I, E | TASK-009, TASK-024 |
| TC-029 | FEAT-005.AC4 | Non-JPG/PNG or >5 MB image rejected with allowed types/size message | I, E, S | TASK-008, TASK-024 |
| TC-030 | FEAT-005.AC5 | Concurrent same-category saves by two Admins both succeed with different numbers | I | TASK-009 |
| TC-031 | FEAT-005.AC6 | Arabic/English name and notes saved and reopened unchanged | I, E, L | TASK-009, TASK-024 |
| TC-032 | FEAT-005.AC7 | On mobile, tapping image field offers camera or file choice; camera is optional | E, M | TASK-024 |
| TC-033 | FEAT-005.AC8 | Location within configured radius of same-category active asset triggers nearby flow before save completes | E | TASK-014, TASK-024, TASK-025 |
| TC-034 | FEAT-006.AC1 | Admin edits name, category, status, notes, image, location; saved with updated-by/at | I, E | TASK-010, TASK-024 |
| TC-035 | FEAT-006.AC2 | Edit form shows number and registration date read-only | I, E | TASK-010, TASK-024 |
| TC-036 | FEAT-006.AC3 | Category change preserves original asset number | I | TASK-010 |
| TC-037 | FEAT-006.AC4 | Status change updates current status only; no history record/section | I | TASK-010 |
| TC-038 | FEAT-006.AC5 | Location/category change runs nearby excluding self; old location replaced, no history; neither changed → no detection | E | TASK-010, TASK-014, TASK-024, TASK-025 |
| TC-039 | FEAT-006.AC6 | Removing image clears it and old image URL no longer served | I, E | TASK-008, TASK-010, TASK-024 |
| TC-040 | FEAT-006.AC7 | Viewer cannot open edit form or submit edit (`403` / redirect) | I, E, S | TASK-005, TASK-017, TASK-024 |
| TC-041 | FEAT-006.AC8 | Second concurrent save with stale version → `409 ASSET_VERSION_CONFLICT` and reload warning; no overwrite | I, E | TASK-010, TASK-024 |
| TC-042 | FEAT-007.AC1 | Archive confirmed in named dialog; asset disappears from list, map, search, dashboard, nearby | E | TASK-011, TASK-026 |
| TC-043 | FEAT-007.AC2 | No archived-assets screen/list/restore action or endpoint exists | I, E, S | TASK-009, TASK-011, TASK-026 |
| TC-044 | FEAT-009.AC6 | Archived/missing asset normal read (UI detail + API) returns `404` for every role | I, E, S | TASK-009, TASK-011, TASK-022 |
| TC-045 | FEAT-007.AC3 | Registering a new asset in the same category does not reuse an archived asset's number | I | TASK-009, TASK-011 |
| TC-046 | FEAT-007.AC4 | Viewer archive attempt via UI or API denied | I, E, S | TASK-005, TASK-011, TASK-026 |
| TC-047 | FEAT-008.AC1 — **Dropped** | Status history section — dropped with FEAT-008 (Q-005, 2026-12-23) | – | – |
| TC-048 | FEAT-008.AC2 — **Dropped** | History edit/delete — dropped with FEAT-008 | – | – |
| TC-049 | FEAT-008.AC3 — **Dropped** | History after archive/restore — dropped with FEAT-008 | – | – |
| TC-050 | FEAT-009.AC1 | Details show number, name, category (UI language), status, location coords + small map, image/placeholder, notes, date, created/updated metadata; no history section | I, E, A, L | TASK-009, TASK-022 |
| TC-051 | FEAT-009.AC2 | Admin sees Edit and Archive; Viewer sees neither | E | TASK-017, TASK-022 |
| TC-052 | FEAT-009.AC3 | Asset without image shows neutral placeholder | E | TASK-022 |
| TC-053 | FEAT-009.AC4 | Switching language translates labels/category/status; name and notes stay as entered | E, A, L | TASK-022 |
| TC-054 | FEAT-010.AC1 | Map shows all active assets in view over base map, initially framed on Saudi Arabia | E | TASK-013, TASK-019 |
| TC-055 | FEAT-010.AC2 | Three statuses use distinct colour + shape/icon; legend explains them | E, A | TASK-019 |
| TC-056 | FEAT-010.AC3 | Thousands in a small area cluster with count; zoom splits clusters into individual markers | E, P | TASK-013, TASK-019 |
| TC-057 | FEAT-010.AC4 | Out-of-service assets shown by default with their own symbol | E | TASK-019 |
| TC-058 | FEAT-010.AC5 | Active search/filters draw only matching assets and stay in sync with list | E | TASK-013, TASK-019, TASK-020 |
| TC-059 | FEAT-010.AC6 | Mobile map supports touch pan, pinch zoom and locate-me control | E, M | TASK-019 |
| TC-060 | FEAT-010.AC7 | Base-map unreachable → clear non-blocking message; asset list still works | E | TASK-016, TASK-019 |
| TC-061 | FEAT-011.AC1 | Selecting marker opens card with number, name, category, status, thumbnail (if any), View details | I, E | TASK-019 |
| TC-062 | FEAT-011.AC2 | Selecting a cluster zooms in | E | TASK-019 |
| TC-063 | FEAT-011.AC3 | Card offers Edit for Admin only; not for Viewer | E | TASK-019 |
| TC-064 | FEAT-011.AC4 | Selecting another marker changes card; tapping background closes it | E, M | TASK-019 |
| TC-065 | FEAT-012.AC1 | Click/tap map places/moves one pin and shows WGS84 lat/lng at 6 decimals | E, M | TASK-023 |
| TC-066 | FEAT-012.AC2 | Dragging a placed pin updates coordinates | E | TASK-023 |
| TC-067 | FEAT-012.AC3 | Use my location with permission places pin, centres map; pin still adjustable | E, M | TASK-023 |
| TC-068 | FEAT-012.AC4 | Permission denied/no position → explanatory message; manual placement still works | I, E, S | TASK-023 |
| TC-069 | FEAT-012.AC5 | Pin outside Saudi Arabia shows error and blocks save | I, E | TASK-016, TASK-023, TASK-024 |
| TC-070 | FEAT-012.AC6 | Saving with no pin rejected with inline error | E | TASK-023, TASK-024 |
| TC-071 | FEAT-012.AC7 | Chosen location triggers nearby evaluation | E | TASK-023, TASK-025 |
| TC-072 | FEAT-013.AC1 | Same-category active asset within 10 m → warning lists number, name, category, status, distance; matches highlighted | U, I, E | TASK-014, TASK-025 |
| TC-073 | FEAT-013.AC2 | From warning, Admin can open listed asset without losing form data, continue after explicit tick, or cancel/adjust pin | E | TASK-025 |
| TC-074 | FEAT-013.AC3 | No active same-category asset within radius → no warning; other categories never compared | U, I, E | TASK-014, TASK-025 |
| TC-075 | FEAT-013.AC4 | Boundary: exactly 10.0 m reported; 10.1 m not reported | U, I | TASK-014 |
| TC-076 | FEAT-013.AC5 | Archived nearby assets are not reported | I, E | TASK-014 |
| TC-077 | FEAT-013.AC6 | Edit changing location or category runs detection excluding edited asset; changing neither does not run | I, E | TASK-014, TASK-024, TASK-025 |
| TC-078 | FEAT-013.AC7 | Nearby result at 10,000 assets meets NFR-PERF-003 | E, P | TASK-014, TASK-032 |
| TC-079 | FEAT-013.AC8 | Continuing despite warning saves asset normally; warning never blocks | I, E, S | TASK-009, TASK-025 |
| TC-080 | FEAT-014.AC1 | Text query matches active asset name or number only, with Arabic normalisation; notes not searched | U, I, E, L | TASK-012, TASK-020 |
| TC-081 | FEAT-014.AC2 | Category, status and registration date-range filters combine with query using AND | I, E | TASK-012, TASK-020 |
| TC-082 | FEAT-014.AC3 | Any search/filter change yields the same result set in list and map with a result count | E | TASK-012, TASK-013, TASK-019, TASK-020, TASK-021 |
| TC-083 | FEAT-014.AC4 | Clear filters resets all criteria and shows all active assets | E | TASK-020 |
| TC-084 | FEAT-014.AC5 | No match → friendly empty state with Clear filters | E | TASK-020 |
| TC-085 | FEAT-014.AC6 | Mobile filter panel opens full-width and keeps map/list state after apply | E, M | TASK-020 |
| TC-086 | FEAT-015.AC1 | List shows active assets paginated 25/50/100, newest registration first | E | TASK-012, TASK-021 |
| TC-087 | FEAT-015.AC2 | Sort by number, name, category, status and registration date works both directions | I, E | TASK-012, TASK-021 |
| TC-088 | FEAT-015.AC3 | List respects filters and shows total count | E | TASK-012, TASK-021 |
| TC-089 | FEAT-015.AC4 | Selecting row/card opens details; on phone each asset is a card, not a wide table | E, M | TASK-021 |
| TC-090 | FEAT-015.AC5 | Paging/sorting/filtering at 10,000 assets meets NFR-PERF-002 | E, P | TASK-012, TASK-021, TASK-032 |
| TC-091 | FEAT-016.AC1 | Dashboard available to Admin and Viewer and shows total active assets | I, E | TASK-015, TASK-029 |
| TC-092 | FEAT-016.AC2 | Counts by category include active categories with zero and inactive categories with active assets | U, E | TASK-015, TASK-029 |
| TC-093 | FEAT-016.AC3 | All three status counts shown including zeros | U, E | TASK-015, TASK-029 |
| TC-094 | FEAT-016.AC4 | Archived excluded; category sum and status sum each equal total; out-of-service included | U, E | TASK-015, TASK-029 |
| TC-095 | FEAT-016.AC5 | After register/change/archive, reload shows updated counts | I, E | TASK-015, TASK-029 |
| TC-096 | FEAT-016.AC6 | Viewer dashboard is read-only with management controls hidden | E | TASK-015, TASK-017, TASK-029 |
| TC-097 | FEAT-016.AC7 | Dashboard meets NFR-PERF-004 and is readable on mobile | E, P, M | TASK-029, TASK-032 |
| TC-098 | FEAT-017.AC1 | Switching language changes all UI text, validation, categories, status names without losing place or unsaved form data | E, L | TASK-004, TASK-017, TASK-024 |
| TC-099 | FEAT-017.AC2 | Arabic layout is RTL with directional icons mirrored; English is LTR | E, L | TASK-017 |
| TC-100 | FEAT-017.AC3 | Language choice persists on device across sessions; new user defaults to Arabic | I, E, S, L | TASK-004, TASK-017, TASK-018 |
| TC-101 | FEAT-017.AC4 | User text in another language displays correct auto direction and is not altered | E, L | TASK-022, TASK-024 |
| TC-102 | FEAT-017.AC5 | Dates Gregorian `DD/MM/YYYY` Riyadh time; digits 0–9; no Hijri display | U, E, L | TASK-017 |
| TC-103 | FEAT-017.AC6 | Login page available in both languages and directions | E, L | TASK-018 |
| TC-104 | FEAT-018.AC1 | 360–1920 px widths usable with no horizontal page scroll or overlap | E, P, M | TASK-017 |
| TC-105 | FEAT-018.AC2 | Interactive touch targets ≥44×44 px | E, M | TASK-017 |
| TC-106 | FEAT-018.AC3 | Phone: Admin registers asset end-to-end (optional photo, map/GPS, fields) | E, M | TASK-019, TASK-023, TASK-024, TASK-025 |
| TC-107 | FEAT-018.AC4 | Features work in supported Chrome, Edge, Firefox, Safari incl. mobile browsers | E, M | TASK-032 |
| TC-108 | FEAT-018.AC5 | First-time user reaches main tasks from home navigation within two taps/clicks | E, M | TASK-017, TASK-019, TASK-021, TASK-029 |
| TC-109 | FEAT-019.AC1 | Seed on empty non-production env creates 3 initial categories, Admin + Viewer demo accounts, ~10,000 assets inside KSA | U, I | TASK-030 |
| TC-110 | FEAT-019.AC2 | Seed has 70/20/10 status distribution, mixed categories, same-category near-duplicate pairs ≤10 m | U, I | TASK-030 |
| TC-111 | FEAT-019.AC3 | Seed reset command removes seeded data | U, I | TASK-030 |
| TC-112 | FEAT-019.AC4 | Seed refuses to run with production configuration | U, I | TASK-030 |
| TC-113 | FEAT-019.AC5 | Seeded assets follow number/date/metadata rules; no history or audit rows created | U, I | TASK-030 |
| TC-134 | FEAT-001.AC6 | Username matched case-insensitively; password remains case-sensitive | I, E, S | TASK-004, TASK-018 |
| TC-135 | FEAT-003.AC6 | Admin password reset: new password works, old fails, no forced change, lockout cleared, sessions end | I, E | TASK-006, TASK-028 |
| TC-136 | FEAT-003.AC8 | Deactivation does not delete account; reactivation restores the same account | I, E | TASK-006, TASK-028 |
| TC-137 | FEAT-007.AC5 | Out-of-service asset that is not archived stays visible in list, map and dashboard | E | TASK-010, TASK-019, TASK-029 |
| TC-138 | FEAT-007.AC6 | Archived asset in a category blocks that category's deletion | I, E | TASK-007, TASK-011, TASK-027 |
| TC-139 | FEAT-009.AC5 | Notes are visible to every signed-in user permitted to view the active asset | I, E | TASK-009, TASK-022 |
| TC-140 | FEAT-005.AC9 | Name >100 chars or notes >1,000 chars rejected inline; nothing created | I, E | TASK-009, TASK-024 |
| TC-141 | FEAT-005.AC10 | Location outside Saudi Arabia rejected with clear error; nothing created | I, E, S | TASK-009, TASK-023, TASK-024 |
| TC-142 | FEAT-006.AC9 | Edit with location outside Saudi Arabia rejected; previous location remains | I, E | TASK-010, TASK-023, TASK-024 |
| TC-143 | FEAT-006.AC10 | Edit with name >100 or notes >1,000 rejected inline | I, E | TASK-010, TASK-024 |
| TC-144 | FEAT-015.AC6 | Archived assets never appear in list (filters/pages included) | I, E | TASK-012, TASK-021 |

## 4. Non-functional test cases

| TC | NFR | Method and target | Levels | Planned in |
|----|-----|-------------------|--------|------------|
| TC-114 | NFR-CAP-001 | Seed 10,000 assets + 50 accounts; k6 20-VU mixed read profile 5 min within PERF targets and <1% errors; spot check 50,000 assets on list/map/search | P | TASK-030, TASK-032 |
| TC-115 | NFR-PERF-001 | Map first interactive ≤3 s desktop under documented conditions; page open ≤3 s; record phone 4G diagnostic; map payload ≤150 KB gzip @10k, ≤750 KB @50k | P | TASK-013, TASK-019, TASK-032 |
| TC-116 | NFR-PERF-002 | Search/filter UI result ≤2 s p95; API p95 ≤1 s at 10,000 assets | P | TASK-012, TASK-020, TASK-032 |
| TC-117 | NFR-PERF-003 | Nearby API p95 ≤1 s at 10,000 assets (expected <100 ms) incl. boundary fixture | P | TASK-014, TASK-032 |
| TC-118 | NFR-PERF-004 | Dashboard UI ≤3 s and API p95 ≤1 s at 10,000 assets; sums equal total | P | TASK-015, TASK-029, TASK-032 |
| TC-119 | NFR-SEC-001 | TLS 1.2+, no mixed content, HSTS/CSP present, session cookie Secure/HttpOnly/SameSite=Lax/Path=/; verified against local/demo TLS proxy | S | TASK-031, TASK-032 |
| TC-120 | NFR-SEC-002 | Policy unit tests (10–128, letter+digit, case-sensitive); stored hash Argon2id with expected params/no plaintext; unknown-username vs wrong-password timing comparable | U, I, S | TASK-004, TASK-006, TASK-032 |
| TC-121 | NFR-SEC-003 | Automated role × operation matrix over all 24 OpenAPI operations and routes: anonymous 401, Viewer write/admin 403, Admin allowed, archived 404 | I, S | TASK-005, TASK-032 |
| TC-122 | NFR-SEC-004 | Fake-clock idle 30 min/absolute 12 h expiry; 5 failures → 15 min lockout; per-IP 10/min; logout/deactivation/reset revocation; CSRF missing/wrong 403; generic 401 body/timing | I, S | TASK-004, TASK-005, TASK-006, TASK-032 |
| TC-123 | NFR-SEC-005 | Uploads: valid JPEG/PNG accepted; SVG/disguised type rejected; >5 MB 413; EXIF GPS removed in stored output; thumbnail generated; private headers; staged cleanup; archived image 404 | I, S | TASK-008, TASK-032 |
| TC-124 | NFR-SEC-006 | Dependency audit + OWASP ZAP baseline against local/demo URL + ASVS L1 checklist: no high/critical unresolved | S | TASK-003, TASK-032 |
| TC-125 | NFR-SEC-007 | Security events emitted; password/cookie/CSRF/token values absent from logs; technical stamps present; schema has no status-history/audit table | I, S | TASK-003, TASK-004, TASK-006, TASK-009, TASK-010, TASK-011, TASK-032 |
| TC-126 | NFR-SEC-008 | Data inventory check (no email/analytics); schema fields limited; seed refuses production; synthetic demo data only | I, S | TASK-002, TASK-030, TASK-031, TASK-032 |
| TC-127 | NFR-I18N-001 | AR/EN key parity; no hard-coded text; all 12 active screens desktop/phone in both languages/directions; no clipping/overlap | U, E, L | TASK-001, TASK-017, TASK-027, TASK-029, TASK-032 |
| TC-128 | NFR-USA-001 | Moderated test with 5 target users: ≥4 unaided on register + find on map; trained Admin register on phone ≤2 min | Manual, E | TASK-024, TASK-032 |
| TC-129 | NFR-USA-002 | axe-core on all 12 active screens AR/EN desktop/phone: no serious/critical; keyboard smoke of login, register, archive, filter, language | A | TASK-017, TASK-024, TASK-032 |
| TC-130 | NFR-COMP-001 | Playwright Chromium/WebKit/Firefox desktop+mobile 360/390; manual Edge, iOS Safari, Android Chrome where available | E, M | TASK-032 |
| TC-131 | NFR-HOST-001 | Inspect Compose/CI config: local/test/demo only, no production deploy/cloud calls; seed refuses production; architecture checklist | Manual, I | TASK-016, TASK-030, TASK-031, TASK-032 |
| TC-132 | NFR-AVAIL-001 | Backup DB + media; restore into clean volumes; verify assets/users/images and smoke; documented restore drill | Manual, I | TASK-031, TASK-032 |
| TC-133 | NFR-MAINT-001 | Change settings (nearby radius, limits, session timeout) and map env config; behaviour changes without code edits | I | TASK-002, TASK-003, TASK-004, TASK-014, TASK-016, TASK-031, TASK-032 |

## 5. Test data and fixtures

- **Seed dataset (TASK-030):** 10,000 active synthetic assets, categories 70/20/10 status split, 3 initial categories, same-category near-duplicate pairs ≤10 m, `demo.admin`/`demo.viewer` synthetic accounts (demo-only, documented as non-real). Reset command removes seeded data.
- **Hand-built fixtures:** distances 9.9 m, 10.0 m (included), 10.1 m; same-category vs other-category vs archived near points; Arabic search variants (alef/hamza, ya/alef-maqsura, ta-marbuta, diacritics, tatweel); Latin case variants; mixed Arabic/Latin user text; name length 100/101; notes length 1,000/1,001; dates around Riyadh midnight and month boundaries; images: valid JPEG/PNG, wrong type/SVG disguised, oversized >5 MB, JPEG/PNG with EXIF GPS, image-less asset; category names at 80/81 characters; usernames 3/64 and duplicate case; last-admin and own-account scenarios; version conflict pair; 50,000-asset spot-check dataset.
- **Environments:** CI ephemeral containers; local/demo Compose only (no production hosting). Performance and ZAP scans run against local/demo with synthetic data only.
- **Devices/browsers:** Chrome/Firefox/WebKit (Playwright) plus manual Edge, iOS Safari and Android Chrome where available; widths 360, 390, 768, 1280, 1920.
- **Languages:** every E-level case runs in both `ar` (RTL) and `en` (LTR).

## 6. Bug and retest handling (future Testing phase)

Severity: **Blocker** (core flow unusable / data loss / security hole) · **Critical** · **Major** · **Minor** · **Trivial**. Every failed active TC creates `BUG-nnn` linked to `TC → FEAT/AC → fixing TASK`; fix commit linked in `ledger.md`; retest uses the same TC ID plus a new attempt row. A missing/wrong requirement discovered by a test becomes a change request first, not a silent change to an approved spec. TC-047/048/049 remain dropped and are never part of pass/fail counts.
