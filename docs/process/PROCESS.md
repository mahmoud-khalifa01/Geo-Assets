# Project Delivery Process — Reusable Core

This is the reusable delivery core. It describes **how** any project using this template moves through the phases. Project-specific facts (owner, paths, domain rules, stack, constraints, IDs in use) live in [project-profile.md](project-profile.md); never bake them into a skill.

Every phase has a skill file under `.claude/skills/<phase>/SKILL.md` and an explicit approval **gate**.

```
Analysis → Design → Technical Planning → Implementation → Testing → Release
   ^          |            |                  |              |         |
   └──────────┴────────────┴── change requests return to the earliest affected phase ──┘
```

## Principles

1. **Gated:** no phase starts before the previous gate is approved in [STATUS.md](STATUS.md). Record the approval decision (who, when, what version/commit). An instruction to "continue", an in-progress edit or an AI claim is not an approval.
2. **Ask, don't assume:** never fill a business gap with a guess. Write a question with options, a recommended default and what it blocks; wait for the stakeholder answer and record it. Technical implementation choices are made only inside approved phase rules and recorded as ADRs.
3. **Traceable:** every artifact has a unique ID that is never reused; every downstream item links to its source. Removed items stay listed as `Dropped`.
4. **Repo is the source of truth:** decisions, artifacts, approvals, test results and deviations live in the repository, not only in chat.
5. **Skills drive the work:** follow the current phase skill so work is repeatable and reviewable.
6. **Approved scope only:** do not add requested-sounding extras, do not silently stretch requirements, and do not record approvals or test results that did not happen. Missing/wrong requirements found later go through change control.
7. **Evidence over claims:** planned tests are not passed tests. Results are recorded only after execution, with environment/commit/evidence.

## Phase map (defaults; project profile may adjust paths/approvers)

| # | Phase | Skill | Default output location | Gate approver(s) |
|---|-------|-------|-------------------------|------------------|
| 1 | Analysis | `analysis` | `docs/01-analysis/` | Project Owner (+ Quality reviewer if assigned) |
| 2 | Design | `design` | `docs/02-design/` | Project Owner (+ Quality reviewer if assigned) |
| 3 | Technical Planning | `technical-planning` | `docs/03-technical-planning/` | Project Owner (+ Quality reviewer if assigned) |
| 4 | Implementation | `implementation` | source code + `docs/04-implementation/` | Project Owner / designated technical reviewer |
| 5 | Testing | `testing` | `docs/05-testing/` + results ledger | Project Owner (+ Quality reviewer if assigned) |
| 6 | Release | `release` | `docs/06-release/` | Project Owner (+ Quality reviewer if assigned) |

The orchestrator skill is `geo-process`: it reads `STATUS.md` and `project-profile.md`, enforces gates, runs the traceability check and names the next phase skill. The skill names are fixed workflow names; project content always comes from the profile.

## ID scheme (generic)

| Prefix | Artifact | Created in | Notes |
|--------|----------|-----------|-------|
| `BR-nnn` / `REQ-nnn` | Business requirement / requirement (use the project profile's choice) | Analysis | Atomic, sourced from the brief; no invented requirements |
| `Q-nnn` | Stakeholder question with recorded answer | Analysis | Never delete answered questions |
| `FEAT-nnn` | Feature (actor, rules, priority, acceptance criteria) | Analysis | Dropped features remain listed |
| `RULE-nnn` | Business rule | Analysis | Referenced by features |
| `FEAT-nnn.ACn` | Acceptance criterion (Given/When/Then or verifiable statement) | Analysis | IDs never renumbered; dropped ACs kept marked |
| `NFR-<CAT>-nnn` | Non-functional requirement with measurable target | Analysis | Project may choose another stable NFR format |
| `SCR-nnn` | Screen / UI state | Design | Dropped screens remain listed |
| `ADR-nnn` | Architecture decision record | Technical Planning | One decision per ADR, with alternatives/consequences |
| `TASK-nnn` | Implementable task with technical specification, tests and DoD | Technical Planning | Enablers list features/NFRs they support |
| `TC-nnn` | Test case (planned in Quality Matrix; details in Testing) | Technical Planning (planned) / Testing (detailed) | Active vs Dropped; one ID per planned case, variants stay under it |
| `TR-nnn` | Test result/run row in the live ledger | Implementation verification / Testing | Append-only; every attempt/retest gets a new row |
| `BUG-nnn` | Defect found against a TC or requirement | Testing (or earlier verification) | Linked to TC, AC/FEAT/NFR, fix TASK/commit and retest TR |
| `CR-nnn` | Change request | Any phase | Logged in `change-requests.md`; routes back to earliest phase |
| `REL-x.y.z` | Release | Release | Tied to included features/NFRs and passing results |

Project profile may define additional prefixes (for example `A-nn` assumptions). IDs are never reused; removed items are marked `Dropped`, not deleted.

## Traceability chain (live)

```
Requirement (BR/REQ) → FEAT (RULE, AC) and/or NFR
FEAT → SCR (when UI exists) → TASK
AC / NFR → TC → TR (Test Result) → BUG → fix (TASK + commit) → retest TR
FEAT + NFR + passing TR → REL
```

Rules (a violation is a gate blocker unless explicitly waived by the approver and linked to a CR):

- Every `BR/REQ` is covered by ≥1 active FEAT/NFR, or marked out of scope with the question/answer reference.
- Every `FEAT` traces to ≥1 requirement and has rules, ≥1 verifiable AC and priority. Every active UI FEAT has ≥1 active `SCR`; every `SCR` cites ≥1 FEAT.
- Every `TASK` traces to ≥1 FEAT/SCR or, if an enabler, lists the features/NFRs it enables and serves. Every active FEAT has ≥1 TASK.
- Every active `AC` and every active `NFR` has ≥1 active `TC`. Every active `TC` traces to ≥1 AC or NFR (and its FEAT/TASK). Plan one TC id per AC/NFR at minimum; combined scenarios may be covered without leaving any AC uncovered.
- Every `TR` traces to a `TC`, a commit/build and environment; planned tests with no run have **no** TR (do not pre-fill passes).
- Every failed `TR` creates a `BUG-nnn` linked to the TC, AC/FEAT/NFR, TASK and failure evidence. Every bug fix links a commit/TASK, and every retest is a **new** TR linked to the original failure and bug; prior failed rows remain.
- Every `REL` lists included FEATs/NFRs, included tasks/commits, passing TR rows that justify them, and known open bugs. Open Blocker/Critical bugs exclude release unless an approved CR/waiver exists.
- Dropped artifacts remain listed with `Dropped` and are excluded from active counts, coverage and pass rates.

**Live records:**
- `docs/traceability/matrix.md` — requirement → FEAT/NFR → SCR → TASK → planned/active TC → release, with current phase state and Stale markers.
- `docs/traceability/ledger.md` — append-only **result ledger**: task implementation/links, `TR` test runs, bugs, fix commits, retests and release links. This is the single place for “what was actually verified, when, on which commit, with what evidence”.
- `docs/process/change-requests.md` — change log and affected IDs.
- `docs/process/STATUS.md` — phase states and approval records.

Each phase updates its own columns/rows before requesting a gate; no phase overwrites historical results from another phase.

## Gate protocol

1. Phase skill exit checklist complete; branch is committed and clean.
2. AI/team runs the traceability check from `geo-process` and summarises: outputs with links, changes since last version, open items/risks, active/dropped counts where relevant, and exact traceability result.
3. Approvers answer **approved** or **changes required** (with specific points). Silence, an instruction to continue other work, or a draft is not approval.
4. Record the decision in `STATUS.md`: state, approver name/role, date, version/commit hash, and add one line to the approval log. Only then may the next phase skill start. For change-request approval, record the decision in `change-requests.md` too.
5. On `changes required`, update only affected outputs, mark downstream artifacts `Stale`, re-check traceability, and resubmit the same gate.

## Change control

When a new/changed requirement, scope gap, technical constraint or test finding conflicts with approved artifacts:

1. Create `CR-nnn` in `change-requests.md`: date, requester, what/why, affected BR/FEAT/AC/NFR/SCR/ADR/TASK/TC, earliest phase that must change, impact on effort/calendar/tests, proposed disposition.
2. Mark dependent downstream rows/artifacts `Stale` in the matrix/ledger and set the earliest phase back to `Changes required` in `STATUS.md`.
3. Get approval from the gate approver(s) for that earliest phase before implementing the change. Downstream phases must not be marked approved while depending on stale inputs.
4. Update the upstream artifact, re-check traceability, and cascade updates downstream (re-estimate/change tasks/tests). Keep IDs stable; mark removed items `Dropped`; never reuse IDs.
5. Record approval, resulting commit/version and closure in `change-requests.md`. Bugs that reveal a missing/wrong requirement are handled as CRs, not merely code fixes.

## Repository layout (default template)

```
.claude/skills/                 reusable phase skills + orchestrator
docs/
  00-brief/                     original brief and raw notes (verbatim)
  01-analysis/                  brief digest, questions log, features/rules/ACs, NFRs, decisions
  02-design/                    IA/flows, screens, wireframes/prototype, conceptual data model, UI rules/design system
  03-technical-planning/        architecture, data, APIs, security, NFR plan, ADRs, quality matrix, tasks, risks, execution plan
  04-implementation/            implementation log, deviations
  05-testing/                   detailed test cases, run summaries, bug reports, test report
  06-release/                   release notes, deployment and rollback plan
  process/                      this PROCESS.md (core), project-profile.md, STATUS.md, change-requests.md
  traceability/                 matrix.md, ledger.md
```

The project profile may add source folders or rename outputs, but the process records above must remain discoverable.
