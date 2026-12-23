---
name: geo-process
description: Orchestrates a gated, traceable project delivery process. Use at the start of any project work, when unsure which phase is current, before requesting an approval gate, or to run the live traceability check. Reads the reusable process, project profile, STATUS and traceability records, enforces gates, and names the next phase skill.
---

# geo-process – phase orchestrator

Read, in order:
1. `docs/process/PROCESS.md` — the reusable delivery core.
2. `docs/process/project-profile.md` — project-specific paths, approvers, IDs, constraints and tools.
3. `docs/process/STATUS.md` — current phase states and recorded approvals.
4. `docs/traceability/matrix.md` and `docs/traceability/ledger.md` — live traceability and results.

## 1. Determine the current phase and allowed work
- Current phase = the first phase in the profile/process order whose state is not `Approved`.
- Report to the user: current phase, state, open questions/items, next required action, and the phase skill to use.
- If asked to do work from a phase whose predecessor is not `Approved`: **do not do it**. Name the open gate and what is missing. Reading, questions, clarifications and drafting change requests are always allowed.
- Completed upstream phases may still have `Stale` dependent outputs after a change request; treat stale areas as not approved until re-approved.

## 2. Live traceability check (run before every gate request)
Using the project profile's active/dropped IDs and the chain in `PROCESS.md`:
- No orphan and no uncovered item across Requirement/BR → FEAT/NFR (RULE, AC) → SCR → TASK → TC → TR → BUG/fix/retest → REL, as applicable to the current phase.
- Planned test cases cover every active AC and NFR; active items are not marked dropped and dropped items are excluded from counts; no ID reused or missing from its source doc.
- Matrix and ledger are current for this phase: task links, executed TR rows, bug/fix/retest links, no pre-filled passes.
- Report `clean` or a short list of concrete violations with file/ID references. A violation blocks the gate unless an approver records an approved waiver/CR.

## 3. Request a gate
Produce a concise gate summary:
- outputs with links (and what changed since the last version),
- active/dropped inventory counts if relevant,
- open items, risks and any change requests,
- traceability result,
- explicit question: **approved** or **changes required**?
Ask the designated approver(s) from the profile. Record only the actual decision in `STATUS.md` (state, approver, date, version/commit) and the approval log. Never assume, simulate or backdate approval.

## 4. Change requests and state hygiene
- A change affecting an earlier phase goes to `docs/process/change-requests.md` as `CR-nnn`: what/why, affected IDs, earliest phase, impact. Mark dependent downstream items `Stale` and set the earliest phase to `Changes required` in `STATUS.md`.
- After approval, update only affected artifacts, re-run traceability and re-submit the gate. Removed items stay listed as `Dropped`; IDs are never reused.
- Keep STATUS/ledger truthful: planned ≠ executed, submitted ≠ approved, in progress ≠ done.
