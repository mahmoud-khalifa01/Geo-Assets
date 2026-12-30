# FEAT-005 — Register asset: test cases

Phase: Testing · Version 1 · 2026-12-30 · Results: [ledger](../../traceability/ledger.md). Test data and rules: [test plan](../README.md).

### TC-026 — Registration form content

**FEAT-005.AC1** · P2 · Levels: I, E · SCR-007 · TASK-024

**Before:** A1 on `/assets/new`.

**Steps**

1. Compare fields, required marks and defaults with SCR-007.
2. Send `number` and `registeredAt` through the API.

**Expected**

- Name, category, status (Good chosen), location, photo and notes; number and date say "generated on save".
- API refuses the two server fields.

**Existing tests:** `apps/web/src/__tests__/assets.test.tsx`, `tests/e2e/src/assets.spec.ts`. **Execution:** Automated; new I. The browser test runs in English only.

> Criterion: Given an Admin on the registration form, then they can enter name, category, status (Good pre-selected), notes, image and location; asset number and registration date are read-only/system-generated.

### TC-027 — Register a valid asset

**FEAT-005.AC2** · P1 · Levels: I, E · SCR-007 · TASK-009, 012, 013, 015, 019, 024, 029

**Before:** A1; numbers and dashboard counts noted.

**Steps**

1. Fill the mandatory fields and save.
2. Look in list, map, search and dashboard.

**Variants:** Mandatory fields only · All fields with JPEG · All fields with PNG

**Expected**

- Details open with a new number `GA-` + 8 digits, today's date in Riyadh time, created by/at.
- Present in list, map and search; total, category and status counts each +1.

**Existing tests:** `apps/api/src/__tests__/assets.integration.test.ts`, `apps/web/src/__tests__/assets.test.tsx`, `tests/e2e/src/assets.spec.ts`. **Execution:** Automated. The browser test runs in English only.

> Criterion: Given valid mandatory fields, when the Admin saves, then the asset is created with an auto-generated unique number (RULE-005), registration date set to now (RULE-009), created-by/at set (RULE-018), and it appears in list, map and dashboard counts.

### TC-028 — Missing mandatory fields

**FEAT-005.AC3** · P1 · Levels: I, E · SCR-007 · TASK-009, 024

**Before:** A1 on the form.

**Steps**

1. Save with each variant.

**Variants:** Everything empty · name missing · name of spaces only · category missing · location missing · API without status

**Expected**

- Each missing field has its own message; the first one gets the focus; nothing is created and no number is used.

**Existing tests:** `apps/api/src/__tests__/assets.integration.test.ts`, `apps/web/src/__tests__/assets.test.tsx`. **Execution:** Automated below E; new E2E.

> Criterion: Given a missing mandatory field (name, category, status or location), when the Admin saves, then inline errors identify each missing field, and nothing is created.

### TC-029 — Unsuitable photos are refused

**FEAT-005.AC4** · P1 · Levels: I, E, S · SCR-007 · TASK-008, 024

**Before:** D-IMG; A1 on the form.

**Steps**

1. Choose each file.
2. Send each file directly to `POST /uploads/images`.

**Variants:** SVG named `.png` · GIF · text file named `.jpg` · truncated JPEG · 5 MB + 1 byte · exactly 5 MB (accepted)

**Expected**

- A message with the allowed types and size; the rest of the form is kept.
- API: 415 `IMAGE_TYPE_NOT_ALLOWED` or 413 `IMAGE_TOO_LARGE`; nothing stored.

**Existing tests:** `apps/api/src/__tests__/uploads.integration.test.ts`, `apps/web/src/__tests__/assets.test.tsx`. **Execution:** Automated below E; new E2E.

> Criterion: Given an image that is not JPG/PNG or exceeds 5 MB, when selected, then it is rejected with a message stating the allowed types and size.

### TC-030 — Two Admins register at the same moment

**FEAT-005.AC5** · P1 · Levels: I · SCR-007 · TASK-009

**Before:** A1 and A2 with sessions.

**Steps**

1. Send 20 registrations of one category in parallel, half from each.

**Expected**

- All succeed; 20 different numbers.

**Existing tests:** `apps/api/src/__tests__/assets.integration.test.ts`. **Execution:** Automated.

> Criterion: Given two Admins registering assets of the same category at the same time, when both save, then the two numbers are different and neither fails.

### TC-031 — Text is stored as typed

**FEAT-005.AC6** · P1 · Levels: I, E, L · SCR-007 · TASK-009, 024

**Before:** A1.

**Steps**

1. Save name and notes of the variant; reopen in details and in the form.

**Variants:** Arabic with diacritics and tatweel · English · mixed with numbers and brackets · two spaces inside and at the ends · line breaks in notes · `<b>x</b>` and `'; --` · emoji

**Expected**

- Every character is unchanged; HTML is shown as text; line breaks are kept.

**Existing tests:** `apps/api/src/__tests__/assets.integration.test.ts`, `apps/web/src/__tests__/assets.test.tsx`. **Execution:** Automated below E; new E2E.

> Criterion: Given a name and notes in Arabic or English, when saved and reopened, then the text is unchanged (RULE-019).

### TC-032 — Camera is optional on a phone

**FEAT-005.AC7** · P2 · Levels: E, M · SCR-007 · TASK-024

**Before:** Real phone; A1.

**Steps**

1. Tap the photo field.
2. Take a photo; then repeat with the gallery; then save without a photo.

**Variants:** Android Chrome · iPhone Safari

**Expected**

- Camera and file choice are offered; all three ways can be saved.

**Existing tests:** `tests/e2e/src/platform.spec.ts`. **Execution:** Automated + real devices. The browser test runs in English only.

> Criterion: Given a mobile browser, when the Admin taps the image field, then they can take a photo with the camera or choose a file; camera use is optional.

### TC-033 — Nearby check runs before registration is saved

**FEAT-005.AC8** · P1 · Levels: E · SCR-007, SCR-008 · TASK-014, 024, 025

**Before:** D-NEAR.

**Steps**

1. Register a light pole at P0.

**Expected**

- The warning appears and no asset exists yet; it is created only after *Continue anyway*.

**Existing tests:** `apps/web/src/__tests__/assets.test.tsx`, `tests/e2e/src/assets.spec.ts`. **Execution:** Automated. The browser test runs in English only.

> Criterion: Given the location is within 10 m of an existing non-archived asset of the same category, when the Admin saves, then FEAT-013 applies before the save completes.

### TC-140 — Length limits at registration

**FEAT-005.AC9** · P2 · Levels: I, E · SCR-007 · TASK-009, 024

**Before:** A1.

**Steps**

1. Save with each variant in the form and through the API.

**Variants:** name 100 / 101 characters · notes 1,000 / 1,001 characters · Arabic text of the same lengths

**Expected**

- 100 and 1,000 are saved; 101 and 1,001 get an inline message and nothing is created; API 422.

**Existing tests:** `apps/api/src/__tests__/assets.integration.test.ts`, `apps/web/src/__tests__/assets.test.tsx`. **Execution:** Automated below E; new E2E.

> Criterion: Given a name longer than 100 characters or notes longer than 1,000 characters, when the Admin saves, then inline validation rejects it and nothing is created (RULE-030).

### TC-141 — Registration outside the Kingdom

**FEAT-005.AC10** · P1 · Levels: I, E, S · SCR-007 · TASK-009, 023, 024

**Before:** A1; D-POINTS.

**Steps**

1. Place the pin at each point and save.
2. Send each point through the API.

**Variants:** Far outside: Cairo, London, Sana'a · Neighbours: Kuwait City, Doha, Manama, Abu Dhabi, Amman · Inside near the border: Al Khafji, Al Batha, Haql, Najran · Islands: Farasan

**Expected**

- Outside points: a clear message, no save, API 422 `OUTSIDE_KINGDOM`.
- Inside points are accepted.

**Existing tests:** `apps/api/src/__tests__/assets.integration.test.ts`, `apps/web/src/__tests__/assets.test.tsx`, `packages/shared/src/__tests__/geo.test.ts`. **Execution:** Automated below E; new E2E.

> Criterion: Given a location outside Saudi Arabia, when the Admin tries to save, then it is rejected with a clear message and nothing is created (RULE-010).
