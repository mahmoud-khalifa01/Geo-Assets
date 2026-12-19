---
name: design
description: UX/UI and conceptual design phase for GeoAssets. Use after the Analysis gate is approved to produce user flows, screen inventory, wireframes/prototype, conceptual data model, and Arabic/English (RTL/LTR) and mobile rules, all traced to approved features.
---

# design – Phase 2

Precondition: Analysis = `Approved` in STATUS.md. Inputs: `docs/01-analysis/` (features, rules, NFRs). Outputs in `docs/02-design/`.
Frameworks: user flows + information architecture, Nielsen heuristics, mobile-first responsive design, WCAG 2.2 AA, Material/Apple map UX conventions, bidirectional (RTL/LTR) layout rules.

## Steps
1. **Information architecture & navigation** per actor (Admin vs Viewer), `01-ia-and-flows.md`.
2. **User flows** for each feature (happy path + the failure/edge paths from its AC). Each flow cites `FEAT-nnn`.
3. **Screen inventory** `02-screens.md`: `SCR-nnn` with purpose, actor, FEAT(s), content, actions, and every state (empty, loading, error, no-permission, success). Map screens also define marker styling per status, clustering, popup content, and the duplicate-warning interaction.
4. **Wireframes / clickable prototype** in `wireframes/` (low-fi HTML or images), one per SCR, for desktop and mobile.
5. **Conceptual data model** `03-data-model.md`: entities, attributes, relationships, enumerations (e.g. statuses) – no technology choices here.
6. **UI rules** `04-ui-rules.md`: bilingual content rules (labels, user-entered text, numerals, dates), RTL mirroring, status colour + icon (never colour only), touch targets, accessibility, copy tone.
7. **Traceability**: fill the SCR column in the matrix. Every UI FEAT has ≥ 1 SCR; every SCR cites ≥ 1 FEAT.
8. **Gate** – `geo-process` traceability check, then approval.

## Exit checklist
- [ ] All screens have all states and both languages/directions considered.
- [ ] Every AC of every UI feature is reachable in some SCR.
- [ ] Data model covers every field and rule in the features.
- [ ] Prototype reviewed by the owner on desktop and mobile widths.
- [ ] Matrix updated; gate approved.
