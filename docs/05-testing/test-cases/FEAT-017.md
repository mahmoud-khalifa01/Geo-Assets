# FEAT-017 — Bilingual interface (Arabic / English): test cases

Phase: Testing · Version 1 · 2026-12-30 · Results: [ledger](../../traceability/ledger.md). Test data and rules: [test plan](../README.md).

### TC-098 — Language switch keeps place and data

**FEAT-017.AC1** · P1 · Levels: E, L · SCR-003 · TASK-004, 017, 024

**Before:** A1 on the registration form, half filled, with an error showing and a photo chosen.

**Steps**

1. Switch the language.

**Variants:** list on page 3 with filters · login with an error

**Expected**

- All text, messages, categories and statuses change; page, filters, typed data, photo and pin are kept.

**Existing tests:** `apps/web/src/__tests__/assets.test.tsx`, `apps/web/src/__tests__/login.test.tsx`, `apps/web/src/__tests__/shell.test.tsx`. **Execution:** Automated below E; new E2E.

> Criterion: Given any screen, when the user switches the language, then all interface text, validation messages, category names and status names change to the chosen language without losing the user's place or unsaved form data.

### TC-099 — Direction of the layout

**FEAT-017.AC2** · P1 · Levels: E, L · SCR-003 · TASK-017

**Steps**

1. Visit all 12 screens in both languages.

**Expected**

- Arabic: right-to-left with mirrored arrows, sidebar right. English: left-to-right. Numbers, coordinates and asset numbers read correctly in both.

**Existing tests:** `apps/web/src/__tests__/shell.test.tsx`. **Execution:** Automated below E; new E2E.

> Criterion: Given Arabic, then the layout is right-to-left (navigation, forms, tables, icons that imply direction are mirrored); given English, left-to-right.

### TC-100 — Language is remembered

**FEAT-017.AC3** · P1 · Levels: I, E, S, L · SCR-003 · TASK-004, 017, 018

**Before:** New browser profile.

**Steps**

1. Open the login page.
2. Switch to English; sign out; close and reopen the browser.

**Variants:** new account on a new device · account set to English on a new device

**Expected**

- Arabic first; English afterwards on this device.

**Existing tests:** `apps/api/src/__tests__/auth.integration.test.ts`, `apps/web/src/__tests__/shell.test.tsx`, `tests/e2e/src/shell-login.spec.ts`. **Execution:** Automated.

> Criterion: Given the user's choice, then it is retained on the device across sessions; a new user sees Arabic (RULE-025).

### TC-101 — Text in the other language

**FEAT-017.AC4** · P2 · Levels: E, L · SCR-006, SCR-007 · TASK-022, 024

**Before:** Asset with English name in the Arabic interface and the reverse; mixed notes.

**Steps**

1. Look at list, card, details, dialogs and form.

**Expected**

- Each text has its own direction; brackets and numbers are in the right place; nothing is altered.

**Existing tests:** `apps/web/src/__tests__/assets.test.tsx`. **Execution:** Automated below E; new E2E.

> Criterion: Given user-entered text in a different language than the interface, then it displays with the correct text direction and is not altered.

### TC-102 — Dates and digits

**FEAT-017.AC5** · P2 · Levels: U, E, L · SCR-003 · TASK-017

**Before:** Assets registered at 20:59 and 21:01 UTC.

**Steps**

1. Look at list, details, dashboard and filters in both languages.

**Variants:** browser time zone New York

**Expected**

- DD/MM/YYYY in Riyadh time, so the two dates differ; digits 0-9; no Hijri date.

**Existing tests:** `apps/web/src/__tests__/units.test.ts`. **Execution:** Automated below E; new E2E.

> Criterion: Given dates and numbers, then dates use Gregorian `DD/MM/YYYY` in Riyadh time and digits 0–9 consistently (no Hijri display).

### TC-103 — Login in both languages

**FEAT-017.AC6** · P1 · Levels: E, L · SCR-001 · TASK-018

**Before:** Signed out.

**Steps**

1. Use the login page in both languages, with an error.

**Expected**

- All text including the error is translated; the direction is right.

**Existing tests:** `apps/web/src/__tests__/login.test.tsx`, `tests/e2e/src/shell-login.spec.ts`. **Execution:** Automated.

> Criterion: Given the login page, then it is also available in both languages.
