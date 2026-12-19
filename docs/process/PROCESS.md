# GeoAssets – Delivery Process

This is the single description of how GeoAssets is built. Every phase has a **skill** (`.claude/skills/<name>/SKILL.md`) that encodes how the phase is done, and a **gate** (an explicit approval) that must be passed before the next phase starts.

```
Analysis → Design → Technical Planning → Implementation → Testing → Release
   ▲          │            │                  │              │         │
   └──────────┴────────────┴── change requests go back to the earliest affected phase ──┘
```

## Principles

1. **Gated.** No phase starts before the previous gate is approved in [STATUS.md](STATUS.md). Approval is recorded (who, when, what version).
2. **Ask, don't assume.** The AI never fills a business gap with its own guess. It writes a question (with options and a recommended default), waits for the answer, and records it.
3. **Traceable.** Every artifact has an ID and points back to the artifact it came from. The chain is never broken (see below).
4. **Repo is the source of truth.** Everything lives in `docs/` or in code. Nothing lives only in chat.
5. **Skills drive the work.** Each phase is executed by following its skill, so the result is repeatable and reviewable.

## Phases, skills, outputs, gates

| # | Phase | Skill | Output folder | Gate approvers |
|---|-------|-------|---------------|----------------|
| 1 | Analysis | `analysis` | `docs/01-analysis/` | Project Owner + Quality reviewer |
| 2 | Design | `design` | `docs/02-design/` | Project Owner + Quality reviewer |
| 3 | Technical Planning | `technical-planning` | `docs/03-technical-planning/` | Project Owner + Quality reviewer |
| 4 | Implementation | `implementation` | `src/` + `docs/04-implementation/` | Project Owner (per release scope) |
| 5 | Testing | `testing` | `docs/05-testing/` | Project Owner + Quality reviewer |
| 6 | Release | `release` | `docs/06-release/` | Project Owner + Quality reviewer |

The orchestrating skill `geo-process` tells you which phase is current, checks the gate rules and runs the traceability check.

> Open item: who exactly is the "Quality reviewer" is not confirmed (the voice note was unclear). Recorded in STATUS.md until confirmed.

## ID scheme

| Prefix | Artifact | Created in |
|--------|----------|-----------|
| `BR-nnn` | Business requirement, one atomic statement taken from the brief | Analysis |
| `Q-nnn` | Question to stakeholder / internal, with the recorded answer | Analysis |
| `FEAT-nnn` | Feature (description, actor, rules, acceptance criteria) | Analysis |
| `RULE-nnn` | Business rule, referenced by features | Analysis |
| `FEAT-nnn.ACn` | Acceptance criterion of a feature (Given / When / Then) | Analysis |
| `SCR-nnn` | Screen / UI state | Design |
| `ADR-nnn` | Architecture decision record | Technical Planning |
| `TASK-nnn` | Implementable task with its technical specification | Technical Planning |
| `TC-nnn` | Test case | Testing (planned in the Quality Matrix) |
| `BUG-nnn` | Defect | Testing |
| `REL-x.y.z` | Release (semantic version) | Release |

IDs are never reused. A removed item is marked `Dropped`, not deleted.

## Traceability chain

```
BR → FEAT (RULE, AC) → SCR → TASK → TC → BUG
                  └──────────────────────→ REL
```

Rules (violations are gate blockers):

- Every **FEAT** traces to ≥ 1 **BR**. Every **BR** is covered by ≥ 1 FEAT or explicitly marked out of scope with the answer that decided it.
- Every **SCR** traces to ≥ 1 **FEAT**. Every UI feature has ≥ 1 SCR.
- Every **TASK** traces to ≥ 1 **FEAT** (and ≥ 1 **SCR** when it has UI). Every FEAT has ≥ 1 TASK. *Enabler* tasks (infrastructure, tooling) carry no acceptance criteria of their own: they list the FEATs they enable and the NFRs they serve.
- Every **TC** traces to ≥ 1 **AC** (and its FEAT, TASK). Every AC has ≥ 1 TC.
- Every **BUG** traces to the **TC** that found it (or to a FEAT if found by exploration), and its fixing TASK/commit.
- Every **REL** lists the FEATs it contains and the TC results that justify it.

The living record is [../traceability/matrix.md](../traceability/matrix.md). Each phase updates its columns before asking for its gate.

## Gate protocol

1. The phase skill's **exit checklist** is complete.
2. The AI summarises: what was produced, what changed since last version, open items and risks.
3. Approvers answer *approved* / *changes required*. The AI records the decision in [STATUS.md](STATUS.md) with date and version (git commit).
4. Only then the next phase skill may start.

## Change control

A change found in a later phase (e.g. a new rule during testing) is written as a **change request** in `docs/process/change-requests.md` and sent back to the earliest affected phase. Downstream artifacts that depend on it are marked `Stale` in the matrix until re-approved.

## Repository layout

```
.claude/skills/            one skill per phase + geo-process orchestrator
docs/
  00-brief/                original brief (verbatim) and raw stakeholder notes
  01-analysis/             brief digest, questions log, features, rules, NFRs
  02-design/               flows, screens, data model (conceptual), UI rules
  03-technical-planning/   architecture, ADRs, API, tasks + specs, Quality Matrix, risks
  04-implementation/       implementation log, deviations
  05-testing/              test cases, execution reports, bug log
  06-release/              release notes, deployment & rollback plan
  process/                 this file, STATUS.md, change-requests.md
  traceability/            matrix.md
src/                       application code (created in Implementation)
```
