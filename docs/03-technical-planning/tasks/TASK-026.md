# TASK-026 – Archive confirmation dialog and archived-screen cleanup (SCR-009)

**Type:** Frontend · **Wave:** S2 – Assets core · **Status:** In progress — implementation complete; pending human review · **Date:** 2026-12-23 (updated 2026-12-29)
**Estimate:** AI 2.0 h · Human review/QA 0.5 h · Total 2.5 h
**Dependencies:** TASK-011, TASK-022
**Basis:** FEAT-007, ADR-007, design SCR-009, Q-004

## Scope
- Build the archive confirmation dialog from asset details: names the asset (`number` + `name`), explains it disappears from map/list/search/dashboard/nearby, cannot be restored in the application and its number is never reused.
- Buttons *Archive asset* (danger) and *Cancel*; calls `DELETE /assets/{id}`; loading/error/success handling; Viewer never sees it.
- Ensure dropped archived-assets screen (SCR-010) and all restore/archived-list/history UI/routes/strings are absent; no navigation entry for them.

## Technical specification
- **Dialog:** desktop centred modal; phone bottom sheet; `role=alertdialog` focus trap/restore, Escape = cancel, 44 px buttons; text localised AR/EN; asset name/notes not translated; name uses `dir=auto`; danger action styled from design system. Confirm message explicitly says no restore and number never reused; no restore action exists.
- **Submit:** on confirm disable buttons/show progress; `DELETE /assets/{id}` → 204: close, navigate `/assets` (or details previous list) with localised success toast “Asset archived”; remove from any cached local query data; no attempt to read archived asset. 404 → treat as not found, close and navigate not-found/list (asset may already be archived); 403 → forbidden message; network/5xx → keep dialog, show retryable error, do not claim success.
- **Cleanup:** verify no route/screen/component/i18n key for deleted-assets list/restore (SCR-010 dropped), no status-history section, no “Deleted assets”/“Restore” navigation. Add a lightweight route-list/string scan test or review checklist ensuring those paths are absent; existing `/assets/:id` normal read for archived returns not-found (TASK-022). Details header Archive only for Admin; Viewer read-only.
- **Accessibility/bilingual:** labels and confirm/cancel in both languages and directions, focus returns to trigger on cancel, success toast `aria-live`; no focus loss.

## Traceability
- **Features:** FEAT-007, FEAT-009
- **Acceptance criteria implemented:** FEAT-007.AC1 (confirmation dialog), FEAT-007.AC2 (no archived screen/restore), FEAT-007.AC4 (Viewer no control)
- **Rules/NFRs:** RULE-005, 011; NFR-I18N-001, NFR-USA-002, ADR-007
- **Screens:** SCR-009, SCR-014 (not found); SCR-010 does not exist
- **Planned tests:** TC-042, TC-043, TC-046
- **Code paths:** `apps/web/src/features/assets/ArchiveDialog.tsx`, route/i18n cleanup

## Definition of Done
- [ ] Confirm dialog names asset and consequences, archives via API, navigates with success toast; cancel/Escape/404/403/error states work; Viewer has no Archive control.
- [ ] No archived-assets/restore screen, route, component, nav item or translation strings exist; no status-history UI.
- [ ] Focus/keyboard/aria and AR/EN RTL/LTR verified at desktop and phone widths.
- [ ] Traceability/ledger updated; human review sign-off; commit `TASK-026: ...`.
