---
name: analysis
description: Business analysis phase for GeoAssets. Use to digest the brief, find gaps, ask stakeholder questions, record answers, and produce approved features with business rules and acceptance criteria. Always runs first; nothing else starts until its gate is approved.
---

# analysis – Phase 1

Inputs: `docs/00-brief/brief.md`, raw notes, stakeholder answers. Outputs in `docs/01-analysis/`.
Frameworks used: BABOK elicitation + gap analysis, MoSCoW prioritisation, INVEST user stories, Given/When/Then (Gherkin) acceptance criteria, ISO/IEC 25010 for non-functional requirements.

**Hard rule: never resolve a business gap by guessing.** Ask. A recommended default may be proposed, but only an answer makes it a decision.

## Steps

1. **Digest the brief** → `01-brief-digest.md`
   - Split the brief into atomic business requirements `BR-nnn`, each quoting its source section. Do not add content that is not in the brief.
   - List actors, scope (in / out / unknown), constraints, assumptions, risks.
2. **Gap analysis** → `02-questions.md`
   - For every ambiguity, missing rule, conflict or hidden decision write `Q-nnn`: question, why it matters, options, recommended default, which BR/FEAT it blocks, priority (`Blocking` / `Non-blocking`), audience (`Client` / `Internal`).
   - Check the standard lenses: actors & permissions, data & lifecycle (create/edit/delete/history), business rules, integrations, reporting, non-functional (performance, security, availability, language, devices), data migration, hosting/regulation, POC scope.
3. **Q&A loop**
   - Present questions to the user. Record each answer verbatim under `Answer`, with date and who answered.
   - New answers may raise new questions → add them. Repeat until no `Blocking` question is open.
4. **Features** → `03-features.md` (only when no Blocking question is open)
   - Group into epics. Each `FEAT-nnn` has: title, actor, description, priority (MoSCoW), source `BR-…` and `Q-…`, business rules `RULE-nnn`, acceptance criteria `FEAT-nnn.ACn` in Given/When/Then, notes/out-of-scope.
   - Keep features independent, testable and small (INVEST). Every AC must be verifiable by a test.
   - Non-functional requirements go to `04-nfr.md` (measurable: numbers, not adjectives), each traced to BR.
5. **Coverage check**
   - Every `BR` has ≥ 1 FEAT/NFR or is `OOS` with a Q reference. Every FEAT has ≥ 1 BR. Update `docs/traceability/matrix.md`.
6. **Gate** – run `geo-process` traceability check, then request approval.

## Exit checklist
- [ ] No `Blocking` question open; all answers recorded.
- [ ] Every BR covered or marked OOS with reason.
- [ ] Every FEAT has actor, rules, ≥ 1 AC in Given/When/Then, priority and BR/Q source.
- [ ] NFRs measurable.
- [ ] Matrix updated. Assumptions list reviewed by the owner.
- [ ] Gate approved in STATUS.md.
