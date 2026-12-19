---
name: geo-process
description: Orchestrates the GeoAssets delivery process. Use at the start of any GeoAssets work, when unsure which phase is current, before asking for an approval gate, or to run the traceability check. Reads docs/process/STATUS.md, enforces gates and names the phase skill to use next.
---

# geo-process – phase orchestrator

Process definition: `docs/process/PROCESS.md`. State: `docs/process/STATUS.md`. Matrix: `docs/traceability/matrix.md`.

## 1. Find the current phase
1. Read `docs/process/STATUS.md`.
2. Current phase = the first phase whose state is not `Approved`.
3. Tell the user: current phase, its state, open questions/items, and the skill to use (`analysis`, `design`, `technical-planning`, `implementation`, `testing`, `release`).

## 2. Enforce the gate rule
- If the user asks for work belonging to a phase whose predecessor is not `Approved`, **do not do it**. Say which gate is open and what is missing.
- Exception: reading, questions and change requests are always allowed.

## 3. Traceability check (run before every gate request)
For the phase being closed, verify against `docs/process/PROCESS.md` → *Traceability chain*:
- no orphan artifact (no upstream link) and no uncovered upstream item (no downstream link, unless marked `OOS` with a Q reference);
- matrix columns for this phase are filled and IDs exist in their source documents;
- items marked `Stale` are resolved.
Report the result as a short list of violations (or "clean").

## 4. Request the gate
Produce a gate summary: outputs (with links), changes since last version, open items and risks, traceability result. Ask the approvers (Project Owner + Quality reviewer) for *approved* / *changes required*. After the answer, record it in STATUS.md (state, approver, date, commit) and the Approval log.

## 5. Change requests
A change that affects an earlier phase goes into `docs/process/change-requests.md` (ID `CR-nnn`, what, why, affected IDs). Mark dependent downstream IDs `Stale` in the matrix and set the earliest affected phase back to `Changes required`.
