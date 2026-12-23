# Project Profile — GeoAssets

The reusable workflow lives in [PROCESS.md](PROCESS.md) and `.claude/skills/`. This file holds **only project-specific facts**. Skills read it; they do not embed these details. Items below are current as of 2026-12-23; the authoritative detailed artifacts are linked, not duplicated in full.

## 1. Project identity and context

- **Project:** GeoAssets — web application for registering, mapping and tracking field assets of a KSA public-facilities entity.
- **Current stage:** Proof of Concept (POC), gated delivery; technical documents in English, client-facing questions/documents in Arabic.
- **Application languages:** Arabic (default, RTL) and English (LTR), switchable in the interface.
- **Users/roles:** **Admin** (System Administrator) and **Viewer** (read-only user). Any authenticated user = Admin or Viewer.
- **Hosting boundary:** local/test/demo via Docker Compose only. No production hosting, cloud contract, paid map service/key or real data without a new approved ADR and Project Owner approval.
- **Sources of truth:** [brief](../00-brief/brief.md), [analysis v2](../01-analysis/01-brief-digest.md), [questions/answers](../01-analysis/02-questions.md), [features/rules/ACs](../01-analysis/03-features.md), [NFRs](../01-analysis/04-nfr.md), [decisions](../01-analysis/05-provisional-decisions.md), [design v2](../02-design/02-screens.md), [technical planning](../03-technical-planning/01-architecture.md).

## 2. Approval and governance

- **Gate approver:** On 2026-12-23 the Project Owner instructed that the Project Owner is the approver for this trial; internal traceability/quality checks are used. A separate Quality reviewer remains optional if the owner later designates one. Record actual written decisions; do not invent a reviewer or approval.
- **Status record:** [STATUS.md](STATUS.md) is the single state log. No phase starts without its gate approval recorded there (with approver, date, commit/version).
- **Change log:** [change-requests.md](change-requests.md), IDs `CR-nnn`.
- **Assumption IDs:** `A-01…A-12` were analyst assumptions; all 12 were resolved in `05-provisional-decisions.md` and are historical references only.
- **Commit hygiene:** traceable commits (`TASK-nnn: summary` during implementation); no secrets/demo passwords in repo or logs.

## 3. Current approved-scope inventory (2026-12-23 Analysis v2 basis)

- **18 active features** (`FEAT-001…007`, `FEAT-009…019`); **FEAT-008** (status history, Q-005) is `Dropped`.
- **28 active rules**; dropped rules `RULE-006`, `RULE-012`, `RULE-028`. **121 active acceptance criteria**.
- **20 NFRs** under `NFR-CAP`, `PERF`, `SEC`, `I18N`, `USA`, `COMP`, `HOST`, `AVAIL`, `MAINT` (see `04-nfr.md`).
- **12 active screens** (`SCR-001`, `003…009`, `011…014`); dropped screens **SCR-002** (change password / first-login) and **SCR-010** (deleted/archived assets list) are not built.
- **32 tasks** (`TASK-001…032`), **24 OpenAPI operations**, **141 active test cases** (`TC-001…046`, `050…113`, `134…144`) + 3 **dropped** (`TC-047…049` from FEAT-008); NFR tests `TC-114…133`.
- **32 tasks estimate:** 158.5 AI hours + 47.5 human review/QA hours; see [execution plan](../03-technical-planning/05-execution-plan.md).
- If these counts change, update artifacts and [traceability records](../traceability/matrix.md) through the normal change process.

## 4. Scope guardrails (hard exclusions unless changed by approved CR/ADR)

- **Authentication/security:** username + password only. Usernames lowercase `^[a-z0-9._-]{3,64}$`, unique, matched case-insensitively; passwords case-sensitive, 10–128 chars with at least one letter and one digit, Argon2id; generic `401 INVALID_CREDENTIALS`; lockout 5 failures → 15 min, per-IP login limit 10/min; session idle 30 min/absolute 12 h, cookie `__Host-ga_session` (HttpOnly, Secure, SameSite=Lax, Path=/), `X-CSRF-Token`; no forced first-login change, no self-service password change, no email login, no SSO/Nafath/MFA registration/login adapters; Admin sets/resets passwords (reset clears lockout and revokes sessions; own reset ends own session); deactivation blocks sign-in/revokes sessions and is reversible, accounts never deleted; last active Admin and self role/deactivation protections.
- **Asset identity/archive:** global singleton transaction sequence `asset_number_sequence`, format `GA-00000001` (8 digits), immutable/never reused; category change keeps number. Archive is `archived_at`/`archived_by`; `assets_visible` excludes archived for list/map/search/dashboard/nearby/details/image; normal reads of archived assets return `404` for all roles; **no restore, no archived-assets list/screen/endpoint, no status or location history, no audit UI/table**. Archived rows stay and block category deletion.
- **Categories/data model:** flat categories only, Arabic and English names 1–80 required, unique per language, `assetCount` includes archived, no category code/parent/subcategory/custom attributes; used category cannot be deleted, can be deactivated; inactive not offered for new/recategorised assets but existing keep/display it. No entity reference field.
- **Map/data:** MapLibre GL JS; two local style presets configured by env and exposed via `/config`: OSM default local/demo and Esri Hybrid alternative; attribution always visible; no paid map service/key/cloud contract without approval; initial view Saudi Arabia; compact point list + client clustering (ADR-004); payload budgets ≤150 KB gzip @10k and ≤750 KB gzip @50k; vector-tile fallback only via ADR/CR review. All assets/coordinates are inside Saudi Arabia.
- **Nearby detection:** same category only, active assets, excludes edited asset; configured radius default 10 m (inclusive `ST_DWithin`); runs on registration and location/category changes; warning only with explicit confirmation tick; never blocks saving.
- **Out of scope:** import/export, maintenance workflows, offline mode, deleted/archived assets screen, entity reference, category code, status/location history, SSO/Nafath/MFA, email, production hosting/cloud/data-residency/PDPL/NCA implementation (future ADR), paid map services.
- **Demo data:** seed creates three initial categories, demo Admin/Viewer accounts and ~10,000 synthetic assets + same-category near-duplicate pairs ≤10 m; reset removes seeded data; refuses production configuration; no history records.
- **Backups/ops:** local `pg_dump` + MinIO copy, 14-day retention, restore drill; single local host, no HA/offsite in POC.

## 5. Approved technology and architecture choices

Decisions and alternatives are in [03-technical-planning/01-architecture.md](../03-technical-planning/01-architecture.md) and [ADR-001…011](../03-technical-planning/adr/README.md). Summary:
- pnpm monorepo; TypeScript strict; `apps/web` React + Vite; `apps/api` Fastify + Kysely; `packages/shared` zod schemas/enums/limits/errors/i18n.
- PostgreSQL + PostGIS + `pg_trgm`/`pgcrypto`; plain SQL migrations; role separation `ga_migrator` / `ga_app`; view `assets_visible`.
- MinIO (S3 API) private image storage; sharp re-encoding (JPEG/PNG ≤5 MB, metadata/EXIF-GPS stripped, thumbnail); staged uploads TTL 1 h.
- MapLibre GL JS; client clustering; `/config` for map provider/limits; proxy/TLS and security headers via local Compose.
- Tests/tooling: Vitest, Fastify inject + real PostGIS container, Playwright (AR/EN, desktop/mobile, Chromium/WebKit/Firefox), k6/Lighthouse, OWASP ZAP baseline, axe-core, key-parity script; CI local-container only, no deploy job.
- Local tools/quirks (dev machine): PowerShell has `rg` unavailable and script execution policy blocks `npx.ps1`; use `cmd /c "npx ..."` or `.cmd` shims. Use Node scripts/grep/read tools for checks.

## 6. Artifact locations and traceability conventions

```
docs/00-brief/                  brief.md + raw notes
docs/01-analysis/               brief digest, questions, features/rules/ACs, NFRs, decisions
docs/02-design/                 IA/flows, screens, data model, UI rules, design system, wireframes/index.html prototype
docs/03-technical-planning/     architecture, data-physical, security, nfr-plan, risks, ADRs, api/openapi.yaml,
                                quality-matrix.md, tasks/TASK-001…032 + README, 05-execution-plan.md
docs/04-implementation/         log/deviations (to be created in Implementation)
docs/05-testing/                detailed TCs, runs, bugs, report (to be created in Testing)
docs/06-release/                release notes/deployment/rollback (to be created in Release)
docs/process/                   PROCESS.md (core), project-profile.md (this), STATUS.md, change-requests.md
docs/traceability/              matrix.md (requirement→FEAT/NFR→SCR→TASK→TC→release), ledger.md (live results/bugs/fixes)
.claude/skills/                 reusable skills (no GeoAssets specifics)
```

- **Requirement prefix:** `BR-nnn` (24 requirements). **Feature/rule IDs:** `FEAT-nnn`, `RULE-nnn`, `FEAT-nnn.ACn`. **NFR format:** `NFR-<CAT>-nnn`.
- **Test/data records:** `TC-nnn` planned in quality matrix; `TR-nnn` append-only result row in `ledger.md`; `BUG-nnn`; `CR-nnn`; `REL-x.y.z`.
- **Dropped registry:** FEAT-008, RULE-006/012/028, SCR-002/010, TC-047/048/049. Keep visible in indexes/matrix/ledger but exclude from active coverage/pass counts.
- **No pre-filled passes:** before implementation/testing, ledger test results remain pending/no rows. TASK-032 builds suites; independent Testing gate later executes/records TRs and bugs.

## 7. Phase-specific reminders

- **Analysis:** use Arabic for client-facing questions; English for technical docs; every AC verifiable; unresolved blocking questions stop progress.
- **Design:** wireframe/prototype must cover only active screens; AR/EN RTL/LTR, status by colour + shape/icon not colour only, 44 px touch targets, mobile-first checks.
- **Technical Planning:** 32 task specs, Quality Matrix (141 active TCs), risks, ADRs, execution plan, OpenAPI lint and traceability check; no implementation before approval.
- **Implementation:** one TASK file at a time, stay in scope, test TC ids prefixed, no deviations without CR, update ledger implementation/links; no production/paid services.
- **Testing:** derive detailed TC files from AC/NFRs, execute per matrix, append TRs, log BUGs with retest TRs, produce report with go/no-go; do not count dropped TCs.
- **Release:** POC releases local/demo only; no go-live until Testing gate approved and hosting decision exists; smoke/rollback reviewed; update REL/matrix/ledger.

## 8. Profile maintenance

- Owner: Project Owner (or delegate recorded in STATUS).
- Update this file when a gate approves a change to project facts, scope or tooling; link affected approvals/CRs. Do not put transient status here (use `STATUS.md`) or copy full requirement text (link authoritative docs).
