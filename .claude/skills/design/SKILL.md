---
name: design
description: UX/UI and conceptual design phase for any project using this workflow. Use after the Analysis gate is approved to produce user flows, screen inventory, wireframes or a clickable prototype, conceptual data model, UI/bilingual/accessibility/mobile rules and design system, all traced to approved features.
---

# design – Phase 2

Precondition: Analysis = `Approved` in `STATUS.md`. Read `PROCESS.md`, `project-profile.md`, and the approved analysis outputs. Record outputs in the design folder defined in the profile (default `docs/02-design/`).

Apply relevant frameworks: information architecture and user flows, usability heuristics, accessibility guidelines (e.g. WCAG 2.2 AA), mobile-first responsive design, and the language/direction rules in the profile.

## Steps
1. **Information architecture and navigation** → `01-ia-and-flows.md`
   - Map each actor/role, navigation, route-level permissions and primary tasks; note role changes, session expiry, not-found and forbidden paths.
2. **User flows** for every active feature: happy path plus failure, validation, empty, permission and edge paths derived from its ACs. Each flow cites `FEAT-nnn`.
3. **Screen inventory** → `02-screens.md`
   - Each `SCR-nnn`: purpose, actors, features/ACs covered, content, actions, states (loading, empty, error, no-permission, success), responsive/mobile behavior, accessibility notes. Mark removed screens `Dropped`; keep them visible in the index but out of coverage counts.
   - Every active UI feature has ≥1 active screen; every active UI AC is reachable in a screen or explicitly identified as server/data behavior verified elsewhere.
4. **Wireframes / clickable prototype** → `wireframes/` (low-fi HTML or images) for active screens, desktop and mobile. Validate role visibility, RTL/LTR mirroring, validation messages, dialogs and empty/error states. Remove dropped screens from the prototype.
5. **Conceptual data model** → `03-data-model.md`: entities, attributes, relationships, enumerations, lifecycle/archive behavior and constraints. Stay technology-neutral (no DB/stack choice).
6. **UI rules and design system** → `04-ui-rules.md` (+ `05-design-system.md` if the profile requires reusable components)
   - Content languages, user-entered text direction, numerals/dates, status not conveyed by colour alone, touch target sizes, focus/error accessibility, responsive breakpoints, copy tone.
   - Design tokens/components must be implementable in the stack profile or left open for Technical Planning ADRs.
7. **Coverage and traceability**
   - Fill the SCR column in `docs/traceability/matrix.md`; add reverse SCR→FEAT check and dropped registry. Resolve any AC not represented.
8. **Gate** — run `geo-process` traceability check and request approval; record decision in `STATUS.md`.

## Exit checklist
- [ ] All active screens have states, both interface languages/directions where required, and responsive behavior specified.
- [ ] Every active UI feature/AC is covered by a screen or explicitly non-UI; dropped screens excluded from active prototype.
- [ ] Conceptual data model covers every field/lifecycle rule in approved features.
- [ ] Prototype/wireframes reviewed at desktop and mobile widths.
- [ ] Design system/UI rules and traceability matrix updated; traceability check clean.
- [ ] Gate decision recorded before Technical Planning starts.
