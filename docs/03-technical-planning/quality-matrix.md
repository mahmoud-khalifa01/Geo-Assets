# Quality Matrix and Test Plan

Phase: Technical Planning · Version: draft 1 (provisional) · Date: 2026-12-19

Planned test cases are numbered once here: **TC-001 … TC-113** = one per acceptance criterion (feature order), **TC-114 … TC-133** = one per NFR. A test case may need several steps or data variants; it keeps one id. Levels per case are a plan and can be refined in the Testing phase. Automated tests carry their TC id as a name prefix, so results can be read straight into the traceability matrix.

## 1. Test levels and exit criteria

| Code | Level | Tool (proposed) | Exit criterion |
|------|-------|-----------------|----------------|
| U | Unit | Vitest | Business rules and validators ≥ 90% line coverage in `packages/shared` and domain services; all pass |
| I | API / integration | Fastify inject + real PostGIS container, contract tests vs OpenAPI | Every endpoint × role × documented error code covered; all pass |
| E | UI end-to-end | Playwright (Chromium, WebKit) with `ar` and `en` | Every acceptance criterion marked E passes in both languages |
| S | Security | role matrix test, abuse suites, ZAP baseline, ASVS L1 checklist | No open High/Critical finding; Medium accepted only by Owner + Quality reviewer |
| P | Performance | k6, Lighthouse/trace | NFR-PERF/CAP targets met on the 10,000-asset seed |
| A | Accessibility | axe-core + keyboard pass | No serious/critical axe violation on 14 screens (Should for POC) |
| L | Bilingual / RTL | key parity check, screenshots in RTL/LTR | 100% key parity; no truncated/overlapping text in either direction |
| M | Mobile | Playwright mobile emulation (360/390 px) + manual devices | Core flows pass at 360 px and on one real iOS and one real Android device |

**Release exit criteria (feed the Testing gate):** all TC for Must features pass; zero open Blocker/Critical bugs; ≤ 3 open Major bugs each with a workaround accepted by the Owner; all security-level cases pass; performance targets met; the 14 screens reviewed in Arabic and English.

## 2. Feature × level grid

Counts = number of acceptance criteria planned at that level.

| Feature | Title | U | I | E | S | P | A | L | M | ACs |
|---|---|---|---|---|---|---|---|---|---|---|
| FEAT-001 | Login and logout | · | 1 | 5 | 3 | · | · | · | · | 6 |
| FEAT-002 | Role-based access control | · | 2 | 4 | 2 | · | · | · | · | 6 |
| FEAT-003 | Manage users | · | 1 | 6 | 1 | · | · | · | · | 6 |
| FEAT-004 | Manage asset categories | · | 1 | 7 | 1 | · | · | 1 | · | 7 |
| FEAT-005 | Register asset | · | 3 | 7 | 1 | · | · | 1 | 1 | 8 |
| FEAT-006 | Edit asset | · | 4 | 6 | 1 | · | · | · | · | 8 |
| FEAT-007 | Delete and restore asset | · | 3 | 4 | 1 | · | · | · | · | 5 |
| FEAT-008 | Asset status history | · | 1 | 3 | · | · | · | · | · | 3 |
| FEAT-009 | View asset details | · | 1 | 4 | · | · | 2 | 2 | · | 4 |
| FEAT-010 | Map of all assets with status symbology | · | · | 7 | · | 1 | 1 | · | 1 | 7 |
| FEAT-011 | Asset information on map selection | · | 1 | 4 | · | · | · | · | 1 | 4 |
| FEAT-012 | Location picker (map and GPS) | · | 1 | 7 | 1 | · | · | · | 2 | 7 |
| FEAT-013 | Nearby asset detection | 2 | 1 | 8 | 1 | 1 | · | · | · | 8 |
| FEAT-014 | Search and filter | 1 | 1 | 6 | · | · | · | 1 | 1 | 6 |
| FEAT-015 | Assets list | · | 1 | 5 | · | 1 | · | · | 1 | 5 |
| FEAT-016 | Dashboard | 3 | 1 | 6 | · | 1 | · | · | 1 | 7 |
| FEAT-017 | Bilingual interface (Arabic / English) | 1 | · | 6 | 1 | · | · | 6 | · | 6 |
| FEAT-018 | Responsive and mobile experience | · | · | 5 | · | 1 | · | · | 4 | 5 |
| FEAT-019 | Demo data seeding (POC tooling) | 5 | 5 | · | · | · | · | · | · | 5 |

Levels: **U** Unit · **I** API / integration · **E** UI end-to-end · **S** Security · **P** Performance · **A** Accessibility · **L** Bilingual / RTL · **M** Mobile

## 3. Acceptance criteria → test cases

| TC | Acceptance criterion | Summary | Levels | Implemented by |
|----|----------------------|---------|--------|----------------|
| TC-001 | FEAT-001.AC1 | Given an active user, when they submit correct credentials, then they are signed in and land on… | E | TASK-004, TASK-018 |
| TC-002 | FEAT-001.AC2 | Given wrong email or password, when submitted, then a single generic error is shown that does n… | E, S | TASK-004, TASK-018 |
| TC-003 | FEAT-001.AC3 | Given a deactivated user, when they submit correct credentials, then sign-in is refused with th… | I, S | TASK-004, TASK-018 |
| TC-004 | FEAT-001.AC4 | Given a signed-in user, when they sign out, then the session ends and any protected page redire… | E, S | TASK-004, TASK-017, TASK-018 |
| TC-005 | FEAT-001.AC5 | Given a user with a temporary password, when they sign in, then they must set a new password (p… | E | TASK-004, TASK-018 |
| TC-006 | FEAT-001.AC6 | Given an unauthenticated visitor, when they open any protected URL, then they are redirected to… | E | TASK-017, TASK-018 |
| TC-007 | FEAT-002.AC1 | Given a Viewer, when they browse any screen, then no create/edit/delete/restore controls and no… | E | TASK-017 |
| TC-008 | FEAT-002.AC2 | Given a Viewer, when they call any write endpoint directly (create, edit, delete, restore, cate… | I, S | TASK-005 |
| TC-009 | FEAT-002.AC3 | Given a Viewer, when they request the dashboard (UI or API), then access is denied (RULE-024). | I, S | TASK-005 |
| TC-010 | FEAT-002.AC4 | Given a Viewer, when they open the map or list, then they see all non-deleted assets (RULE-027). | E | TASK-012 |
| TC-011 | FEAT-002.AC5 | Given an Admin, when they use any feature, then access is granted. | E | TASK-005 |
| TC-012 | FEAT-002.AC6 | Given a user whose role was changed, when their next request arrives, then the new role applies. | E | TASK-005, TASK-006 |
| TC-013 | FEAT-003.AC1 | Given an Admin, when they create a user with name, unique email, role and temporary password, t… | E | TASK-006, TASK-028 |
| TC-014 | FEAT-003.AC2 | Given an existing email, when an Admin creates a user with it, then the creation is rejected wi… | E | TASK-006, TASK-028 |
| TC-015 | FEAT-003.AC3 | Given a user, when an Admin changes their role, then the change is saved (FEAT-002 AC6). | E | TASK-006, TASK-028 |
| TC-016 | FEAT-003.AC4 | Given an active user, when an Admin deactivates them, then they cannot sign in and their open s… | E, S | TASK-006, TASK-028 |
| TC-017 | FEAT-003.AC5 | Given the only active Admin, when someone tries to deactivate or demote them, then the action i… | I, E | TASK-006, TASK-028 |
| TC-018 | FEAT-003.AC6 | Given the users list, when an Admin opens it, then it shows name, email, role, state and last s… | E | TASK-006, TASK-028 |
| TC-019 | FEAT-004.AC1 | Given an Admin, when they create a category with Arabic name, English name and code, then it is… | E, L | TASK-007, TASK-027 |
| TC-020 | FEAT-004.AC2 | Given an existing name or code, when an Admin saves a category that duplicates it, then it is r… | E | TASK-007, TASK-027 |
| TC-021 | FEAT-004.AC3 | Given a category with no assets, when an Admin edits its code, then it is saved; given a catego… | E, S | TASK-007, TASK-027 |
| TC-022 | FEAT-004.AC4 | Given a category used by no asset, when an Admin deletes it and confirms, then it is removed. | E | TASK-007, TASK-027 |
| TC-023 | FEAT-004.AC5 | Given a category used by any asset, when an Admin tries to delete it, then deletion is refused … | I, E | TASK-007, TASK-027 |
| TC-024 | FEAT-004.AC6 | Given an inactive category, when an Admin registers or re-categorises an asset, then the catego… | E | TASK-007, TASK-027 |
| TC-025 | FEAT-004.AC7 | Given a Viewer, when they open the category list, then it is read-only or not available (FEAT-0… | E | TASK-027 |
| TC-026 | FEAT-005.AC1 | Given an Admin on the registration form, then they can enter name, category, status (Good pre-s… | I, E | TASK-024 |
| TC-027 | FEAT-005.AC2 | Given valid mandatory fields, when the Admin saves, then the asset is created with a number per… | I, E | TASK-009 |
| TC-028 | FEAT-005.AC3 | Given a missing mandatory field (name, category, status or location), when the Admin saves, the… | E | TASK-009, TASK-024 |
| TC-029 | FEAT-005.AC4 | Given an image that is not JPG/PNG or exceeds 5 MB, when selected, then it is rejected with a m… | E, S | TASK-008, TASK-024 |
| TC-030 | FEAT-005.AC5 | Given two Admins registering assets of the same category at the same time, when both save, then… | I | TASK-009 |
| TC-031 | FEAT-005.AC6 | Given a name and notes in Arabic or English, when saved and reopened, then the text is unchange… | E, L | TASK-009, TASK-024 |
| TC-032 | FEAT-005.AC7 | Given a mobile browser, when the Admin taps the image field, then they can take a photo with th… | E, M | TASK-024 |
| TC-033 | FEAT-005.AC8 | Given the location is within the nearby radius of existing assets, when the Admin saves, then F… | E | TASK-014, TASK-024, TASK-025 |
| TC-034 | FEAT-006.AC1 | Given an existing asset, when an Admin edits name, category, status, notes, entity reference, i… | E | TASK-010, TASK-024 |
| TC-035 | FEAT-006.AC2 | Given the edit form, then asset number and registration date are shown read-only. | I, E | TASK-010, TASK-024 |
| TC-036 | FEAT-006.AC3 | Given a category change, when saved, then the asset keeps its original number (RULE-029). | I | TASK-010, TASK-024 |
| TC-037 | FEAT-006.AC4 | Given a status change, when saved, then a status-history entry with from, to, timestamp and use… | I | TASK-010 |
| TC-038 | FEAT-006.AC5 | Given a location change, when saved, then the old location is replaced and not kept (RULE-010),… | E | TASK-010, TASK-014, TASK-024, TASK-025 |
| TC-039 | FEAT-006.AC6 | Given an Admin removes the image, when saved, then the asset has no image and the file is no lo… | E | TASK-008, TASK-010, TASK-024 |
| TC-040 | FEAT-006.AC7 | Given a Viewer, when they attempt to open the edit form or submit an edit, then access is denie… | I, E, S | TASK-005, TASK-017, TASK-024 |
| TC-041 | FEAT-006.AC8 | Given two Admins editing the same asset, when the second saves after the first, then the second… | E | TASK-010, TASK-024 |
| TC-042 | FEAT-007.AC1 | Given an asset, when an Admin deletes it and confirms in a dialog that names the asset, then it… | E | TASK-011, TASK-026 |
| TC-043 | FEAT-007.AC2 | Given deleted assets exist, when an Admin opens the Deleted assets view, then they see them wit… | E | TASK-011, TASK-026 |
| TC-044 | FEAT-007.AC3 | Given a restored asset, then it reappears with the same number, data, image and status history,… | I, E | TASK-011, TASK-026 |
| TC-045 | FEAT-007.AC4 | Given a deleted asset, when a new asset is registered in the same category, then the number of … | I | TASK-011, TASK-026 |
| TC-046 | FEAT-007.AC5 | Given a Viewer, when they try to delete, restore or view deleted assets (UI or API), then acces… | I, E, S | TASK-011, TASK-022, TASK-026 |
| TC-047 | FEAT-008.AC1 | Given an asset's details, when opened, then a status-history section lists entries newest first… | E | TASK-010, TASK-022 |
| TC-048 | FEAT-008.AC2 | Given any user, when they try to change or delete a history entry, then no such control exists … | I, E | TASK-010 |
| TC-049 | FEAT-008.AC3 | Given an asset deleted then restored, then its history is complete and unchanged. | E | TASK-009 |
| TC-050 | FEAT-009.AC1 | Given any user opens an asset, then they see number, name, entity reference (if any), category … | I, E, A, L | TASK-009, TASK-022 |
| TC-051 | FEAT-009.AC2 | Given an Admin, then edit and delete actions are shown; given a Viewer, they are not. | E | TASK-022 |
| TC-052 | FEAT-009.AC3 | Given an asset without image, then a neutral placeholder is shown. | E | TASK-009, TASK-022 |
| TC-053 | FEAT-009.AC4 | Given the interface language is switched, then labels, category and status names change languag… | E, A, L | TASK-022 |
| TC-054 | FEAT-010.AC1 | Given a user opens the map, then it shows all non-deleted assets in view over the base map, ini… | E | TASK-013, TASK-019 |
| TC-055 | FEAT-010.AC2 | Given assets of the three statuses, then each is drawn with a different colour and shape/icon, … | E, A | TASK-019 |
| TC-056 | FEAT-010.AC3 | Given thousands of assets in a small area, then they are clustered with a count, and zooming in… | E, P | TASK-019 |
| TC-057 | FEAT-010.AC4 | Given an out-of-service asset, then it is displayed by default with its own symbol. | E | TASK-019 |
| TC-058 | FEAT-010.AC5 | Given active search/filters (FEAT-014), then only matching assets are drawn. | E | TASK-013, TASK-019 |
| TC-059 | FEAT-010.AC6 | Given a mobile device, then the map supports touch pan, pinch zoom and a locate-me button. | E, M | TASK-019 |
| TC-060 | FEAT-010.AC7 | Given the base-map provider is unreachable, then a clear message is shown and the asset list st… | E | TASK-016, TASK-019 |
| TC-061 | FEAT-011.AC1 | Given a marker, when a user selects it, then a card shows number, name, category, status, thumb… | I, E | TASK-019 |
| TC-062 | FEAT-011.AC2 | Given a cluster, when selected, then the map zooms into it. | E | TASK-019 |
| TC-063 | FEAT-011.AC3 | Given an Admin, then the card also offers *Edit*; given a Viewer, it does not. | E | TASK-019 |
| TC-064 | FEAT-011.AC4 | Given a card is open, when the user selects another marker or taps the map background, then the… | E, M | TASK-019 |
| TC-065 | FEAT-012.AC1 | Given the location field, when the Admin clicks/taps the map, then a single pin is placed (or m… | E, M | TASK-023 |
| TC-066 | FEAT-012.AC2 | Given a placed pin, when the Admin drags it, then the coordinates update. | E | TASK-023 |
| TC-067 | FEAT-012.AC3 | Given the Admin taps *Use my location*, when the browser grants permission, then the pin is pla… | E, M | TASK-023 |
| TC-068 | FEAT-012.AC4 | Given permission is denied or no position is available, then a message explains it and manual p… | I, E, S | TASK-023 |
| TC-069 | FEAT-012.AC5 | Given a pin outside the Kingdom's bounds, then a warning is shown and saving is still possible … | E | TASK-023 |
| TC-070 | FEAT-012.AC6 | Given no pin has been placed, when the Admin tries to save, then the form is rejected (RULE-007… | E | TASK-023 |
| TC-071 | FEAT-012.AC7 | Given a location is chosen, then FEAT-013 evaluates nearby assets. | E | TASK-023, TASK-025 |
| TC-072 | FEAT-013.AC1 | Given an Admin sets a location within 10 m of one or more existing assets, then a warning appea… | U, I, E | TASK-014, TASK-025 |
| TC-073 | FEAT-013.AC2 | Given the warning, then the Admin can open a listed asset (without losing the form data), conti… | E | TASK-025 |
| TC-074 | FEAT-013.AC3 | Given no asset within 10 m, then no warning appears. | E | TASK-014 |
| TC-075 | FEAT-013.AC4 | Given an asset at exactly 10.0 m, then it is reported; given one at 10.1 m, it is not (boundary… | U, E | TASK-014 |
| TC-076 | FEAT-013.AC5 | Given deleted assets near the point, then they are not reported. | E | TASK-014 |
| TC-077 | FEAT-013.AC6 | Given an edit that changes the location, then detection runs and excludes the edited asset itse… | E | TASK-014 |
| TC-078 | FEAT-013.AC7 | Given 10,000 assets, then the result appears within the limit in NFR-PERF-003. | E, P | TASK-014 |
| TC-079 | FEAT-013.AC8 | Given the Admin continued despite a warning, then the asset is saved normally (the warning neve… | E, S | TASK-025 |
| TC-080 | FEAT-014.AC1 | Given a text query, then assets whose number, name, notes or entity reference contain it are ma… | U, I, E, L | TASK-012, TASK-020 |
| TC-081 | FEAT-014.AC2 | Given filters for category (multiple), status (multiple) and registration date range, then only… | E | TASK-012, TASK-020 |
| TC-082 | FEAT-014.AC3 | Given any change in search/filter, then the list and the map show the same result set, with a r… | E | TASK-012, TASK-020 |
| TC-083 | FEAT-014.AC4 | Given *Clear filters*, then all criteria reset and all assets show. | E | TASK-012, TASK-020 |
| TC-084 | FEAT-014.AC5 | Given no match, then a friendly empty state is shown with a clear-filters action. | E | TASK-012, TASK-020 |
| TC-085 | FEAT-014.AC6 | Given the filter panel on mobile, then it opens as a full-width panel and keeps the map or list… | E, M | TASK-020 |
| TC-086 | FEAT-015.AC1 | Given a user opens the list, then non-deleted assets appear paginated (25 per page, selectable … | E | TASK-012, TASK-021 |
| TC-087 | FEAT-015.AC2 | Given column headers, then the list can be sorted by number, name, category, status and registr… | I, E | TASK-012, TASK-021 |
| TC-088 | FEAT-015.AC3 | Given filters from FEAT-014, then the list respects them and shows the total count. | E | TASK-012, TASK-021 |
| TC-089 | FEAT-015.AC4 | Given a row or card is selected, then asset details open (FEAT-009); on a phone each asset is a… | E, M | TASK-021 |
| TC-090 | FEAT-015.AC5 | Given 10,000 assets, then paging, sorting and filtering stay within NFR-PERF-002. | E, P | TASK-012, TASK-021 |
| TC-091 | FEAT-016.AC1 | Given an Admin opens the dashboard, then they see the total number of assets. | I | TASK-015, TASK-029 |
| TC-092 | FEAT-016.AC2 | Given active categories and categories with assets, then counts by category are shown (includin… | U, E | TASK-015, TASK-029 |
| TC-093 | FEAT-016.AC3 | Given the three statuses, then counts by status are shown for all three, including zeros. | U, E | TASK-015, TASK-029 |
| TC-094 | FEAT-016.AC4 | Given soft-deleted assets, then they are excluded; the sum by category and the sum by status ea… | U, E | TASK-015, TASK-029 |
| TC-095 | FEAT-016.AC5 | Given an asset is registered, changed or deleted, when the dashboard is reloaded, then the new … | E | TASK-015, TASK-029 |
| TC-096 | FEAT-016.AC6 | Given a Viewer, then the dashboard is not available (FEAT-002 AC3). | E | TASK-015, TASK-029 |
| TC-097 | FEAT-016.AC7 | Given the dashboard loads, then it follows NFR-PERF-004 and is readable on mobile. | E, P, M | TASK-029 |
| TC-098 | FEAT-017.AC1 | Given any screen, when the user switches the language, then all interface text, validation mess… | E, L | TASK-017 |
| TC-099 | FEAT-017.AC2 | Given Arabic, then the layout is right-to-left (navigation, forms, tables, icons that imply dir… | E, L | TASK-017 |
| TC-100 | FEAT-017.AC3 | Given the user's choice, then it persists across sessions; a new user sees Arabic (RULE-025). | E, S, L | TASK-004, TASK-017 |
| TC-101 | FEAT-017.AC4 | Given user-entered text in a different language than the interface, then it displays with the c… | E, L | TASK-022, TASK-024 |
| TC-102 | FEAT-017.AC5 | Given dates and numbers, then they are formatted consistently for the language (digit style: We… | U, E, L | TASK-017 |
| TC-103 | FEAT-017.AC6 | Given the login page, then it is also available in both languages. | E, L | TASK-018 |
| TC-104 | FEAT-018.AC1 | Given widths from 360 px to 1920 px, then every screen is usable with no horizontal page scroll… | E, P, M | TASK-017 |
| TC-105 | FEAT-018.AC2 | Given touch devices, then interactive controls have a target of at least 44×44 px. | E, M | TASK-017 |
| TC-106 | FEAT-018.AC3 | Given a phone, then an Admin can register an asset end-to-end (photo, GPS location, fields) wit… | E, M | TASK-019, TASK-024 |
| TC-107 | FEAT-018.AC4 | Given the supported browsers in NFR-COMP-001, then all features work. | E | TASK-032 |
| TC-108 | FEAT-018.AC5 | Given a first-time user, then the main tasks (find an asset, register an asset, read the dashbo… | E, M | TASK-017 |
| TC-109 | FEAT-019.AC1 | Given an empty non-production environment, when the seed command runs, then it creates the 3 in… | U, I | TASK-030 |
| TC-110 | FEAT-019.AC2 | Given the seed, then statuses and categories are distributed (e.g. 70% good, 20% needs maintena… | U, I | TASK-030 |
| TC-111 | FEAT-019.AC3 | Given the seed ran, then a reset command removes the seeded data. | U, I | TASK-030 |
| TC-112 | FEAT-019.AC4 | Given a production configuration, then the seed command refuses to run. | U, I | TASK-030 |
| TC-113 | FEAT-019.AC5 | Given seeded assets, then their numbers, registration dates, history and audit stamps follow RU… | U, I | TASK-030 |

## 4. Non-functional test cases

| TC | NFR | Method and target | Level | Implemented by |
|----|-----|-------------------|-------|----------------|
| TC-114 | NFR-CAP-001 | Load test: 50 concurrent users on the 10,000-asset seed; spot check at 50,000 | P | TASK-030, TASK-032 |
| TC-115 | NFR-PERF-001 | Map first render ≤ 3 s desktop / ≤ 5 s throttled 4G phone with 10,000 assets; payload ≤ 150 KB gzip | P | TASK-013, TASK-019 |
| TC-116 | NFR-PERF-002 | p95 ≤ 1 s for list/search/filter/sort at 10,000 assets (k6) | P | TASK-012 |
| TC-117 | NFR-PERF-003 | p95 ≤ 1 s for nearby detection at 10,000 assets (k6) | P | TASK-014 |
| TC-118 | NFR-PERF-004 | Dashboard ≤ 2 s at 10,000 assets | P | TASK-015 |
| TC-119 | NFR-SEC-001 | TLS 1.2+, HSTS, secure cookies – SSL scan and header check | S | TASK-031 |
| TC-120 | NFR-SEC-002 | Password hashing parameters, policy unit tests, no plaintext in DB | U, S | TASK-004 |
| TC-121 | NFR-SEC-003 | Automated role × endpoint matrix over every registered route | I, S | TASK-005 |
| TC-122 | NFR-SEC-004 | Idle/absolute expiry, lockout, cookie attributes (fake clock) | I, S | TASK-004 |
| TC-123 | NFR-SEC-005 | Upload abuse suite incl. EXIF-GPS removal | I, S | TASK-008 |
| TC-124 | NFR-SEC-006 | OWASP ZAP baseline + ASVS L1 checklist (injection, XSS, CSRF, access control) | S | TASK-003, TASK-032 |
| TC-125 | NFR-SEC-007 | Audit stamps present; status history cannot be altered | I | TASK-009, TASK-010 |
| TC-126 | NFR-SEC-008 | Data inventory review; seed refuses production | I | TASK-030 |
| TC-127 | NFR-I18N-001 | AR/EN key parity, no hard-coded text, visual RTL/LTR review of all 14 screens | L | TASK-017 |
| TC-128 | NFR-USA-001 | Moderated test with 5 target users: ≥ 4 succeed unaided; register ≤ 2 min | Manual | – |
| TC-129 | NFR-USA-002 | axe-core on all screens + manual keyboard pass (WCAG 2.2 AA) | A | TASK-017, TASK-032 |
| TC-130 | NFR-COMP-001 | Playwright Chromium/WebKit + manual Edge, iOS Safari, Android Chrome | M, E | TASK-032 |
| TC-131 | NFR-HOST-001 | Release checklist: hosting/region matches the Q-015 decision recorded in an ADR | Manual | TASK-031 |
| TC-132 | NFR-AVAIL-001 | Backup runs nightly; restore drill performed once | Manual | TASK-031 |
| TC-133 | NFR-MAINT-001 | Changing `nearby_radius_m` setting changes behaviour with no code change | I | TASK-003, TASK-014 |

## 5. Test data and environments

- **Dataset:** the seed from TASK-030: 10,000 assets (70/20/10 status split, 3 categories, ≈ 2% near-duplicate pairs), `demo.admin`, `demo.viewer`; plus small hand-built fixtures for boundary cases (9.9 / 10.0 / 10.1 m, Arabic and Latin names, emoji, 2,000-character notes, image fixtures: valid, oversized, wrong type, polyglot, with EXIF GPS).
- **Environments:** CI (ephemeral, containers), POC (shared, demo data only). Performance and security scans run against POC.
- **Devices:** Chrome, Edge (desktop), Safari (macOS + iOS), Chrome Android; widths 360, 390, 768, 1280, 1920.
- **Languages:** every E-level case runs in `ar` and `en`.

## 6. Bug handling (preview of the Testing phase)

Severity: Blocker (cannot use core flow / data loss / security hole) · Critical · Major · Minor · Trivial. Every failed TC creates a `BUG-nnn` linked to the TC, FEAT and fixing TASK; a bug that exposes a missing or wrong requirement becomes a change request instead of a silent fix.
