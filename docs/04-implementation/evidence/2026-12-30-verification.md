# Verification of TASK-031 and TASK-032, 2026-12-30

Run by the implementer (AI) on the uncommitted code after `794800d`. These are not TR rows: the
independent Testing phase has not started.

**Environment:** Windows 11 with Docker Desktop, the real images of `docker-compose.yml` in a separate
project (`geo-assets-test`), 10,000 demo assets, nginx with TLS and the Content-Security-Policy. Browsers
ran on Windows against that stack. Chromium ran on Linux against the same build without containers.

## Browsers (TC-107, TC-130)

28 tests per browser; 10 of them cover 5 widths, 2 languages and 2 themes with axe.

| Browser | Passed | Skipped | Remarks |
|---------|--------|---------|---------|
| Firefox 162 | 28 | 0 | First run 27: the test left Firefox's location question open. The test setup now answers it |
| Microsoft Edge (installed version) | 28 | 0 | |
| WebKit 27.2 (engine of Safari), desktop | 27 | 1 | See below |
| WebKit 27.2, phone size with touch | 27 | 1 | See below |
| Chromium, desktop and Pixel 5 emulation, 56 tests | 55 | 1 | The last test was run again after the server had been stopped too early |

- Skipped: the keyboard test. Safari does not move to links with Tab by default, and a phone has no Tab.
- **WebKit widths:** on Windows, Playwright's WebKit divides the page width by the display scaling (125%
  here: 288 px instead of 360). The runs above asked for widths 1.25 times larger, so that the page had the
  intended ones, and used touch without the full iPhone emulation. The
  `e2e` service of `tests/compose.yml` runs WebKit on Linux, where this should not happen; it was not run.
- **Contrast finding, not a defect:** under load, axe measured colours half-way through the change to dark
  mode. The test now waits for running transitions; 12 repeats passed.
- **Not covered:** a real iPhone or Android phone. See [manual checks](../../runbooks/manual-checks.md).

## Defect found and fixed

After closing a dialog, the filter sheet or the phone's sidebar with the keyboard, the focus was lost
instead of returning to the button that opened it (NFR-USA-002, TC-129). Fixed with
`apps/web/src/hooks/useReturnFocus.ts`; `platform.spec.ts` and `shell-login.spec.ts` check it.

## Security (TC-119, TC-124)

- **Headers, TLS and cookie:** pass in every browser run. TLS 1.1 is refused.
- **OWASP ZAP 2.17.1**, spider and active scan of the pages and all 24 operations, signed in as Admin:
  no high finding, no answer with status 5xx. One medium finding: `style-src 'unsafe-inline'`, which the
  component library needs for its scroll lock. Scripts have no such exception.
  Writes were stopped by the missing CSRF header, so their bodies were not attacked while signed in.
  The small ZAP image was used; it holds fewer rules than the full one.
- **ASVS level 1:** [checklist](2026-12-30-asvs-l1.md). Before real data: leaked-password check and
  multi-factor sign-in.
- **Dependencies:** `parse5` fixed (jsdom 28). One high finding is left, `decode-uri-component` through
  `minio` 8.0.7, its latest version. The client only calls `stringify` of that library, never the
  affected decoding.

## Backup and restore (TC-132)

On the Docker stack with real MinIO: one asset with a photo was added, a backup taken, another asset
added, and the backup restored. The later asset was gone, the total was 10,001 again and the photo was
identical (same SHA-256).

## Load (TC-114, 116, 117, 118)

k6, 20 virtual users, 5 minutes: 5,892 requests, 0 failed.

| Request | p95 | Target |
|---------|-----|--------|
| List | 63 ms | 1,000 ms |
| Search | 21 ms | 1,000 ms |
| Map points | 84 ms | 1,000 ms |
| Nearby | 16 ms | 1,000 ms |
| Dashboard | 18 ms | 1,000 ms |

## Open

| Item | Why |
|------|-----|
| Usability test with five people (TC-128) | Needs people; protocol and table are in the manual checks |
| Physical phones (TC-107, TC-130) | Needs the devices |
| Nightly CI run of the slow suites | Not wanted for now (Project Owner, 2026-12-30); they run by hand with `tests/compose.yml` |
| Independent Testing phase and human review | Next gate |
