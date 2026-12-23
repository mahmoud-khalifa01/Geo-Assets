# Process Status

Updated: 2026-12-23 (Team-lead/owner review decisions received: all 33 questions answered, all 12 assumptions resolved; Analysis updated per decisions and submitted for approval; Design and Technical Planning marked Stale / Changes required)

## Phase gates

| # | Phase | State | Approved by | Date | Version (commit) |
|---|-------|-------|-------------|------|------------------|
| 1 | Analysis | **Waiting for approval** (updated per 2026-12-23 decisions; 18 active features + FEAT-008 dropped, 28 active rules, 20 NFRs, 121 active ACs; traceability check clean) | – | – | – |
| 2 | Design | **Changes required – Stale** (built on the 2026-12-19 provisional answers; update after Analysis gate) | – | – | – |
| 3 | Technical Planning | **Changes required – Stale** (built before gates; update after Design gate) | – | – | – |
| 4 | Implementation | Not started (must not start before Technical Planning approval) | – | – | – |
| 5 | Testing | Not started | – | – | – |
| 6 | Release | Not started | – | – | – |

States: `Not started` · `In progress` · `Waiting for approval` · `Approved` · `Changes required`

## Open items (process level)

| # | Item | Owner |
|---|------|-------|
| 1 | **Analysis gate approval** — Project Owner to review the updated [Analysis outputs](../01-analysis/) and approve or request changes. Project Owner is the approver for this trial; internal traceability/quality checks are the quality mechanism. A separate named Quality reviewer is optional if the owner wants to designate one. | Project Owner |
| 2 | After Analysis approval: update Design (screens, UI rules, Design System, prototype, data model) and Technical Planning (ADRs, API, tasks, tests, risks, execution plan) only where affected by the 2026-12-23 decisions; keep unaffected outputs. | AI + Project Owner |
| 3 | Technical Planning must finalise the engineering parameters left open by A-12: password policy (NFR-SEC-002), session timeout/cookie settings and login-attempt protection (NFR-SEC-004); also confirm nearby-detection performance target (NFR-PERF-003) and map provider/Esri Hybrid vs OSM configuration per Q-010. | Technical Planning |
| 4 | Future-only considerations (not current scope): production hosting/cloud, Saudi data residency, PDPL/NCA controls, SSO/Nafath/MFA, import/export, maintenance management, offline mode. Keep documented, do not implement. | Project Owner / future phases |

Resolved items:
- Review of 05-provisional-decisions.md with the team lead — completed 2026-12-23; see [05-provisional-decisions.md](../01-analysis/05-provisional-decisions.md).
- Stack (React/TypeScript/Node/Fastify/PostgreSQL/PostGIS/MapLibre) — approved in principle by owner; map provider OSM or Esri Hybrid acceptable; no paid services without prior approval.
- Document language — English for technical documents, Arabic for client-facing documents/questions (owner instruction).
- Quality reviewer — Project Owner is the approver this trial; internal review mechanisms are used.

## Approval log

- 2026-12-19 — Provisional working instruction by Project Owner (in chat): proceed on existing material; changes to be discussed with team lead. Not a gate approval.
- 2026-12-23 — Review decisions received from Project Owner / Team Lead (in chat): 33 questions answered, 12 assumptions resolved; recorded in [02-questions.md](../01-analysis/02-questions.md) and [05-provisional-decisions.md](../01-analysis/05-provisional-decisions.md). **No gate approval recorded yet.**

_No gate approvals yet._
