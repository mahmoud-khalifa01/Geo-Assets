---
name: analysis
description: Requirements analysis phase for any project using this workflow. Use first to digest the brief, find gaps, ask stakeholder questions, record answers, and produce features, business rules, acceptance criteria and measurable non-functional requirements. Always runs first; no other phase starts until its gate is approved.
---

# analysis – Phase 1

Read `docs/process/PROCESS.md` and `docs/process/project-profile.md` for output paths, client/technical languages, domain guardrails and approvers. Inputs: the brief and raw source notes named in the profile.

Suggested frameworks (adapt as needed): BABOK elicitation and gap analysis, MoSCoW prioritisation, INVEST features, Given/When/Then acceptance criteria, ISO/IEC 25010 for NFRs.

**Hard rule: never resolve a business gap by guessing.** Ask. You may propose options with a recommended default, but only a recorded stakeholder answer makes a decision. Technical implementation choices belong to Technical Planning unless a business answer depends on them.

## Steps
1. **Digest the brief** → `01-brief-digest.md`
   - Split sources into atomic business requirements (`BR-nnn` or the profile's prefix), each quoting its source section. Do not invent content absent from the brief.
   - List actors, in/out/unknown scope, constraints, assumptions, risks and glossary.
2. **Gap analysis** → `02-questions.md`
   - For every ambiguity, conflict, missing rule or hidden decision write `Q-nnn`: question, why it matters, options, recommended default, which requirement/feature it blocks, priority (`Blocking` / `Non-blocking`), audience (client / internal).
   - Check the standard lenses: actors and permissions; data and lifecycle (create/edit/archive/delete/history/restore); business rules and calculations; integrations; reporting/search; non-functional (performance, capacity, security, privacy, availability, language/RTL, accessibility, devices/compatibility); data migration/import-export; hosting/residency/regulatory; POC vs full scope.
3. **Q&A loop**
   - Present questions to the user in the client-facing language set by the profile. Record each answer verbatim with date and who answered; do not paraphrase away conditions.
   - New answers may open new questions; repeat until no `Blocking` question is open. Track provisional analyst assumptions separately and do not treat them as answers.
4. **Features, rules, ACs** → `03-features.md` (when no Blocking question is open)
   - Group into epics. Each `FEAT-nnn`: title, actor, description, priority (MoSCoW), source requirement/question, business rules `RULE-nnn`, acceptance criteria `FEAT-nnn.ACn` (Given/When/Then or verifiable statements), out-of-scope notes.
   - Keep features small, independent, testable and free of implementation technology. Every AC must be objectively verifiable by a test. IDs are never reused; removed features/rules/ACs stay marked `Dropped`.
   - NFRs go to `04-nfr.md` with measurable targets, test conditions where possible, and source trace. If the brief lacks a numeric target, flag it as proposed/needs approval rather than silently committing.
5. **Coverage and traceability**
   - Every requirement has ≥1 active FEAT/NFR or is explicitly out of scope with the answer reference.
   - Every FEAT traces to requirement(s) and has ≥1 AC or explicit enabler/out-of-scope reason.
   - Update `docs/traceability/matrix.md` and note active/dropped counts. No downstream columns filled yet.
6. **Gate** — run the `geo-process` traceability check and request Project Owner (and any assigned Quality reviewer) approval in `STATUS.md`.

## Exit checklist
- [ ] No Blocking question open; all answers recorded in the questions log.
- [ ] Every requirement covered or marked out of scope with reason/reference.
- [ ] Every active FEAT has actor, rules, priority, source and ≥1 verifiable AC; dropped items marked.
- [ ] NFRs measurable and sourced.
- [ ] Matrix/current status updated; traceability check clean.
- [ ] Gate decision recorded in STATUS.md before Design starts.
