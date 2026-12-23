# AI-Assisted Execution Plan

Phase: Technical Planning · Version: 1 (final for approval) · Date: 2026-12-23
Status: **Plan only** — Technical Planning is submitted for Project Owner approval. No implementation task has started.
Inputs: [tasks/README.md](tasks/README.md), [quality-matrix.md](quality-matrix.md), [01-architecture.md](01-architecture.md), [04-nfr-plan.md](04-nfr-plan.md), [risks.md](risks.md), [ADR index](adr/README.md).

## 1. Purpose and estimate model

This plan turns the 32 technical tasks (206 total hours) into an AI-assisted delivery approach with explicit AI work, human review/QA work, tools, tests, parallelisation and re-estimation rules.

| Measure | Value | Basis |
|---------|-------|-------|
| AI execution estimate | **158.5 h** = 19.8 ideal 8-hour AI days | Implementation/spec/unit tests/self-checks by AI agent |
| Human review/QA estimate | **47.5 h** = 5.9 ideal 8-hour human days | Technical/domain review, acceptance QA, device/usability/manual security/restore drills |
| Total effort | **206.0 h** | Sum of per-task estimates; replaces earlier 101 ideal developer days |
| AI execution window (estimate) | **~15–20 working days** | AI full-time equivalent; overlapping human reviews, some low-risk parallel work; one serial AI stream is ~20 days |
| Realistic end-to-end calendar | **~4–6 weeks (20–30 working days)** | Adds human review availability, feedback loops, multi-browser/device passes, performance/ZAP/usability sessions and contingency |

These are planning ranges, not commitments. Resourcing (number of AI agents/human reviewers), device availability and provider/scan behaviour are uncertain; re-estimate per §7.

**Excluded from the 47.5 h human estimate:** Project Owner gate meetings, procurement, production hosting/cloud contracting and real production data work. Those are not in scope (ADR-010).

## 2. Roles, tools and ownership

| Actor | Responsibility | Tools / outputs |
|-------|----------------|-----------------|
| AI coding agent | Read approved task spec/ADRs; implement code+tests within scope; run local checks; update OpenAPI/docs/ledger; produce traceable commits; self-review against DoD | Repository shell/editor, Node/pnpm, TypeScript, ESLint/Vitest, Docker Compose (later), Playwright, git |
| Human technical reviewer / QA | Review each task diff against spec/rules/NFRs; run focused checks; validate traceability/ledger; manual exploratory/mobile/device/usability checks; review scans/performance evidence; sign off DoD | GitHub/diff view, local/demo Compose URL, browsers/devices, k6/Lighthouse/ZAP/axe reports, backup drill checklist |
| Project Owner (approval gates) | Approve Technical Planning before any implementation; approve change requests and gate exceptions; never bypassed by AI | Gate records in [STATUS](../process/STATUS.md), [change log](../process/change-requests.md) |
| CI (future implementation) | Reproduce lint/typecheck/unit/contract/key-parity and scheduled E2E/security/perf jobs on local containers only | No production deploy or cloud credentials |

**Environment boundaries:** local/test/demo only; synthetic/demo data only; no production hosting, paid map service or cloud contract without an approved new decision/ADR. OSM default and Esri Hybrid alternative via `/config`; attribution always visible. No secrets in repo/logs.

**Tooling planned for implementation (not yet installed):** pnpm workspace, Fastify + Kysely + PostGIS, React/Vite/MapLibre GL JS, MinIO, Docker Compose + TLS reverse proxy, Vitest, Playwright (Chromium/WebKit/Firefox + AR/EN + mobile viewports), k6, Lighthouse/trace, OWASP ZAP baseline, axe-core, key-parity script, Node seed/backup/restore scripts, git/CI.

## 3. Delivery streams and waves

### 3.1 Streams

| Stream | Focus | Home tasks | Coordination contract |
|--------|-------|-----------|-----------------------|
| Platform/API/Data | Schema, API foundation, auth/RBAC, users/categories, assets, nearby, list/map/dashboard APIs, config | 002–007, 008–016 | `packages/shared` schemas/enums/limits; OpenAPI `x-roles`/`x-tasks`; DB migrations; error codes |
| Web/UI | Shell/i18n/design system, login, admin screens, map, filters, list, details, location, form, dialogs, dashboard | 017–029 | Shared contracts/design tokens; URL filter state; role visibility; AR/EN + RTL/LTR |
| Ops/Demo | Compose, TLS proxy, backups/restore, seed tooling | 030, 031 | Compose env, proxy CSP/map hosts, demo data reset |
| QA/Verification | E2E harness, security/perf/a11y/usability/NFR evidence | 032 (plus tests in every task) | TC ids as test-name prefixes; ledger evidence |

One task may touch a contract consumed by another; `packages/shared` changes require both sides' tests to pass. No two agents edit the same file concurrently.

### 3.2 Wave plan and totals

| Wave | Scope / entry | Tasks | AI h | Human h | Wave exit check |
|------|---------------|-------|------|---------|-----------------|
| **S0 – Foundations** | Empty repo → monorepo, schema, API/error/log/config base; Compose begins | 001, 002, 003, 031 (start) | 23.5 | 7.0 | CI/lint/tests green; migrations apply; OpenAPI lint; Compose boots with healthchecks |
| **S1 – Access and catalogue** | Auth/RBAC/users/categories APIs + shell + login + admin screens | 004, 005, 006, 007, 017, 018, 027, 028 | 42.0 | 12.5 | Auth/role/user/category tests pass; shell preserves language/role; Viewer has no admin UI |
| **S2 – Assets core** | Uploads, asset create/read/update/archive, nearby, config, details/picker/form/dialogs | 008, 009, 010, 011, 014, 016, 022, 023, 024, 025, 026 | 50.0 | 15.0 | Register/edit/archive end-to-end incl. image, location, nearby warning; 404 archived; no restore/history |
| **S3 – Map and search** | List/search API, compact map points, shared filters, list + MapLibre map screens | 012, 013, 019, 020, 021 | 25.0 | 7.0 | Map/list parity, clusters/symbols/legend/card, base-map error, mobile controls, payload/perf budget |
| **S4 – Dashboard, demo and QA** | Dashboard API/screen, 10k seed/reset, full test/security/perf/a11y evidence, backup/restore drill | 015, 029, 030, 032, 031 completion | 18.0 | 6.0 | Every active TC executed/recorded; NFR suite evidence; restore drill; traceability check clean before Testing gate |
| **Total** | | **32** | **158.5** | **47.5** | No open DoD item without change-request/waiver |

*Wave totals count each task once by home wave; TASK-031 starts S0 and finishes after TASK-016/030; TASK-032 runs continuously from after TASK-017/018 into S4.*

### 3.3 Dependency graph (execution view)

```
S0: 001 -> 002 -> 003 -----------------> 031 (starts Compose/TLS; finishes after 016+030)
                 |       |
                 v       v
S1:              007     004 -> 005 -> 006
                  |       |             \
                  |       v              v
                  |      017 -> 018       028
                  |       |
                  |       +-> 027 (after 007)
                  |       |
S2: 002+003 ------v       v
     008 -> 009 -> 010 -> 011
             |      \      \
             |       \      +-> 026 (also 022)
             +--------+-> 022
             |        +-> 024 (also 008, 023) -> 025 (also 014)
             +-> 014                 ^
             016 -> 023 ------------+
S3:           009 -> 012 -> 013 -> 019
                       \-> 020 ----^
                       \-> 021 (needs 020)
S4:                  009 -> 015 -> 029
     002/006/009 -> 030 -> 031/032 ; 032 verifies everything
```

Critical path: `001 → 002 → 003 → 004 → 005 → 007 → 009 → 012 → 013 → 019` alongside `004 → 017 → 020 → 019` and users `004 → 006 → 028`. Other branches are parallelisable once shared contracts exist.

## 4. Realistic parallelisation

### 4.1 One AI agent + one human reviewer (serial AI)

- AI executes one task at a time in dependency order; human reviews can overlap the next task when files/contracts are stable. This is the **single-stream** scenario: ~20 AI working days (158.5 ÷ 8), human review 5.9 days spread across waves, end-to-end 4–6 weeks with rework/QA wait.
- To avoid rework, the AI does not start a task whose contract is unapproved; it may write test-first skeletons for upcoming tasks only inside the same task branch.

### 4.2 Two AI streams (recommended if available)

- **Stream A (Platform):** 002–016; **Stream B (Web):** 017–029 after auth/shell contracts exist; QA/Ops support from 030–032. Shared files (`packages/shared`, OpenAPI, shared i18n resources, route contracts) are changed only on Platform stream with Web tests run before merge.
- Earliest credible overlap: after S0, Stream A does 004→005→006/007 while Stream B builds 017 shell and 018 login against the approved auth/me contract; after 007 Web builds 027; after 009 Platform builds 010/011/012/014/016 while Web builds 022/023 and then 024→025/026; after 013/016/020 Web builds 019; after 012 Web builds 021/020.
- Maximum useful concurrency is **2–3 workers** (two AI + one human reviewer/QA). More agents increase integration/contract conflicts and review queue time more than they shorten the critical path.

### 4.3 Human workload timing

- Human 47.5 h = about 5.9 ideal days, intentionally not front-loaded. Rough distribution: S0 review/schema/OpenAPI/compose ~7.0 h; S1 review/tests/accessibility smoke ~12.5 h; S2 review/manual form/mobile/nearby/archive ~15.0 h; S3 map/search/perf/visual ~7.0 h; S4 dashboard/demo/NFR/security/backup drill ~6.0 h.
- Reviews should happen at each task hand-off, with a wave review at each wave exit. Manual device/usability sessions (NFR-USA-001/002, browser matrix) are scheduled in S3–S4 and depend on external participants/devices; if unavailable, E2E responsive/browser evidence plus documented limitation and change-request before claiming completion.

## 5. Task execution loop and quality controls

1. **Entry:** previous dependency DoD signed off; task spec, linked AC/TC ids and ADRs read; confirm no open change-request alters scope.
2. **AI implementation:** implement only the task scope (including absences such as no status history/restore/entity reference/category code/offline/SSO/MFA/email/import-export/maintenance/production hosting); keep shared contracts/types consistent; add/update tests with `TC-nnn` prefixes; run lint/typecheck/unit/integration; update OpenAPI/docs only when contract changes.
3. **Self-check:** script checks active ID/traceability links (FEAT→AC→TASK→TC, no references to dropped items), key parity, error/log redaction; inspect diff for scope creep.
4. **Human review:** compare diff/tests with the task file and quality matrix; run targeted tests; verify AC/TC traceability and UI in AR/EN + RTL/LTR, desktop/mobile where applicable; record findings; accept or return with comments (AI rework counts against re-estimation trigger if material).
5. **Commit/sign-off:** one traceable commit per task or small set (`TASK-nnn: ...`), no secrets; ledger/matrix status updated (planned → in progress → done; test results planned → actual only when executed); no fake approvals.

**Security/quality builds into the loop:**
- Per-task planned tests from [quality-matrix.md](quality-matrix.md); every active AC is covered by at least one task and test.
- Dedicated security checks: TASK-004/005/006/008 tests + TASK-032 ZAP/ASVS/role matrix/abuse/log tests; no High/Critical unresolved.
- Performance checks: TASK-012–015 targets + TASK-032 k6/Lighthouse/traces; budgets at 10k/50k assets; map payload ≤150/750 KB gzip.
- Accessibility/bilingual: design-system checks in tasks + TASK-032 axe/keyboard/RTL key parity across the 12 active screens.
- Ops: TASK-031 backup/restore drill before Testing gate; local/demo only.
- Change control: missing/wrong requirement found during implementation/testing becomes a [change request](../process/change-requests.md) and re-approved spec/estimate before coding, not a silent scope addition.

## 6. Test strategy per layer and evidence

| Layer | When | Owner | Evidence |
|-------|------|-------|----------|
| Unit (Vitest) | Every task | AI + human review | Rule/validator tests ≥90% lines in shared/rule services; TC ids |
| API/contract/integration | Every backend task | AI + reviewer | 24 OpenAPI ops × roles/errors; PostGIS real test container; contract lint |
| UI E2E (Playwright) | Each UI task; full matrix in TASK-032 | AI + human QA | AR/EN RTL/LTR, desktop/mobile viewports, Chromium/WebKit/Firefox; TC-prefixed test titles |
| Security | Per-task + TASK-032 | AI runs, human reviews | Role matrix, abuse/fake-clock, upload/EXIF, log redaction, `npm audit` triage, ZAP baseline, ASVS L1 checklist |
| Performance | After APIs/seed; TASK-032 | AI runs, human reviews | Documented hardware/network; k6 10k + 50k spot check; Lighthouse/traces; gzip payload budget |
| Accessibility/bilingual | UI tasks + TASK-032 | AI + human | axe-core 12 screens × AR/EN × desktop/phone; keyboard smoke; key parity; RTL visual review |
| Usability/device | S3–S4 (TASK-032) | Human | 5-user moderated protocol; phone Admin register ≤2 min; manual Edge/iOS/Android where available; limitations logged |
| Ops/config/restore | TASK-031/032 | AI scripts, human executes drill | TLS/headers/upload cap; backup checksum/retention; clean-volume restore; changes via settings/env without code |

Test cases remain **Planned** until their validating run is recorded in [ledger.md](../traceability/ledger.md); TASK-032 is the consolidation point, not a substitute for the independent Testing phase gate.

## 7. Re-estimation, risks and change control

**Re-estimate the remaining plan at every wave exit** and immediately when any of these triggers fires:
- Any task or wave actual AI/human hours exceed estimate by **>20%** (or trend indicates likely overrun).
- A contract/schema/API change affects two or more downstream tasks.
- Map provider/style/attribution, CSP, or performance/payload budget fails (e.g. map payload >150 KB @10k or >750 KB @50k, search/nearby targets missed) requiring redesign.
- Security scan finds High/Critical, or privacy/compliance issue requires architectural change.
- Device/usability/backup drill resources unavailable or failed, or any change request alters scope/acceptance criteria.
- AI/human capacity changes (fewer/more streams) or review queue grows beyond one wave.

**Re-estimation process:** record trigger/date in ledger/status; update task estimates, wave totals, critical path and calendar range; obtain Project Owner approval for any scope/date/acceptance change via [change-requests.md](../process/change-requests.md); never overwrite history—superseded tasks/TCs stay marked `Dropped` and IDs are never reused.

**Top execution risks (detail in [risks.md](risks.md)):**

| Risk | Mitigation | Trigger/owner |
|------|------------|---------------|
| AI estimate optimism (new stack/MapLibre/PostGIS/Playwright) | Small vertical slices; tests each task; re-estimate at wave | >20% variance / AI+reviewer |
| Map provider/CSP/attribution or tile availability | Two local presets via env/config; attribution always; error fallback; no paid service without approval | Fails TC-060/115; reviewer |
| Performance/payload budget at 10k/50k | Indexed queries; compact map points; measure early; ADR-004 vector-tile fallback only via change | TC-114–118 fail; AI+reviewer |
| Security/compliance gaps | Server-side RBAC, generic errors, lockout/session/CSRF, upload sanitisation, log redaction, ZAP/ASVS in S4 | High/Critical finding; reviewer |
| Human review/device/usability bottleneck | Schedule 47.5 h alongside AI; E2E emulation + documented manual gaps; no fake sign-off | Review queue >1 wave; Project Owner |
| Browser/device coverage limitations | Playwright WebKit/Firefox/Chromium; manual device list where available; limitations recorded | TASK-032; Project Owner accepts residual |
| Local-only hosting/backup risk (single host, no HA/offsite) | Documented 14-day local backups + restore drill; production hosting future ADR; no real/sensitive data | ADR-010; Project Owner |

## 8. Entry and exit conditions

- **Entry to Implementation:** Technical Planning gate approved by Project Owner (this plan and linked specs/tasks/tests/ADRs). Until then tasks stay `Planned`; no coding, no fake approvals.
- **Wave exit:** all tasks in wave meet DoD; planned tests executed and evidence linked; open issues logged in ledger; re-estimation done if triggered; human sign-off.
- **Exit to Testing gate:** all 32 tasks done; traceability check clean; 141 active TCs executed or explicitly logged with pass/fail/bug evidence; NFR/ops evidence complete; no open Blocker/Critical bug; testing entry criteria in [quality-matrix.md](quality-matrix.md) satisfied. Testing then independently derives/executes tests and logs bugs/retests per the testing skill; Release follows only after Testing approval.
