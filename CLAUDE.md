# GeoAssets

Web application for registering, mapping and tracking field assets (KSA public-facilities entity). Currently building a **POC**.

## How we work

The project follows a gated, traceable process: **Analysis → Design → Technical Planning → Implementation → Testing → Release**.

- Read [docs/process/PROCESS.md](docs/process/PROCESS.md) first. Current phase and approvals: [docs/process/STATUS.md](docs/process/STATUS.md).
- Use the phase skill in `.claude/skills/` (start with `geo-process` if unsure which phase is current).
- Never start a phase before the previous gate is approved in STATUS.md.
- Never fill a business gap with a guess: write a question in `docs/01-analysis/02-questions.md` with options and a recommended default, then wait for the answer.
- Every artifact carries an ID (BR, Q, FEAT, RULE, SCR, ADR, TASK, TC, BUG, REL) and is linked in [docs/traceability/matrix.md](docs/traceability/matrix.md).

## Sources

- Original brief: [docs/00-brief/brief.md](docs/00-brief/brief.md)
- Initial stakeholder question list (superseded by `02-questions.md`): `GeoAssets – Stakeholder Clarificati.txt`
- Process guidance from the owner (voice notes, transcribed): `voice-notes-transcript.txt`
