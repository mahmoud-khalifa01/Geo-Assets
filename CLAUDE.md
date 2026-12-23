# GeoAssets

Web application for registering, mapping and tracking field assets of a KSA public-facilities entity. Currently building a **POC** (local/test/demo only).

## How we work

The project follows a gated, traceable process: **Analysis → Design → Technical Planning → Implementation → Testing → Release**.

- Read [docs/process/PROCESS.md](docs/process/PROCESS.md) (reusable delivery core) and [docs/process/project-profile.md](docs/process/project-profile.md) (GeoAssets-specific scope, approvers, stack, paths, constraints and guardrails) first.
- Current phase, exact gate states and approval log: [docs/process/STATUS.md](docs/process/STATUS.md). Never start a phase before the previous gate is Approved in STATUS.md; never record an approval or test pass that did not happen.
- Use the phase skill in `.claude/skills/`; start with `geo-process` if unsure which phase is current. The skills are generic and reusable — project facts come from the profile, not the skill text.
- Never fill a business gap with a guess: write a question with options and a recommended default in the current phase's questions log (`docs/01-analysis/02-questions.md` during Analysis), then wait for the stakeholder answer.
- Every artifact carries a never-reused ID (BR, Q, FEAT, RULE, FEAT-nnn.ACn, NFR-*, SCR, ADR, TASK, TC, TR, BUG, CR, REL). Removed items stay listed as `Dropped` and are excluded from active counts.
- Live traceability: [docs/traceability/matrix.md](docs/traceability/matrix.md) holds requirement → FEAT/NFR → screen → task → planned/active TC → release; [docs/traceability/ledger.md](docs/traceability/ledger.md) holds actual task commits, append-only `TR-nnn` test result rows, `BUG-nnn`/fix/retest links and releases. No pre-filled passes; planned ≠ passed.
- Any new/changed requirement or discovered spec gap goes through [docs/process/change-requests.md](docs/process/change-requests.md) (`CR-nnn`) to the earliest affected phase — no silent scope additions.
- Client-facing questions/documents are in Arabic; technical process documents are in English (see profile).

## Sources

- Original brief: [docs/00-brief/brief.md](docs/00-brief/brief.md)
- Initial stakeholder question list (superseded by `02-questions.md`): `GeoAssets – Stakeholder Clarificati.txt`
- Process guidance from the owner (voice notes, transcribed): `voice-notes-transcript.txt`
