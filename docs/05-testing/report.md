# Test report

Phase: Testing · Version 2, after the fixes and run 2 · 2026-12-30 · Build: `da9e626` with the fixes of run 1 (the commit that adds migration 0005)

## 1. Recommendation

**Conditional: ready for a demonstration, not yet for release.** No case fails and no Blocker, Critical or Major bug is open. These points are missing:

1. The checks that need Docker, other browsers, real phones and people (section 4).
2. A person's review of the bugs and of a sample of the results (TQ-04).
3. The dependency audit in CI (BUG-023).

This is a recommendation; the gate decision belongs to the Project Owner.

## 2. Results

Last result of each of the 141 active cases:

| | Pass | Fail | Blocked |
|---|------|------|---------|
| Run 1, build `da9e626` | 115 | 17 | 9 |
| **After the fixes and run 2** | **131** | **0** | **10** |

Every attempt has a row in the [ledger](../traceability/ledger.md); the dropped cases TC-047 to 049 are not counted. Evidence: [run 1](runs/2026-12-30-run-1/README.md), [run 2](runs/2026-12-30-run-2/README.md). Run 2 repeated the failed cases and those near the changed code; the other results come from run 1.

TC-119 and TC-124 failed in run 1. Their bugs are fixed or accepted, but both also have a step on Docker, so they are blocked now.

## 3. Bugs

39 found: 6 Major, 26 Minor, 7 Trivial. 38 are closed and BUG-023 is accepted for the POC. All are in the [ledger, section 3](../traceability/ledger.md).

| Bug | Major problem in run 1 | Now |
|-----|------------------------|-----|
| BUG-001 | The message of a refused save was off the screen | The page goes to the message |
| BUG-002 | No warning about a similar asset registered less than 30 s before | The check runs again at every save, also after a lost answer |
| BUG-003 | The first map view did not show the whole Kingdom | It fits the Kingdom at every window size |
| BUG-004 | The pin could not be placed with the keyboard | Arrows move the map, Enter places the pin |
| BUG-005 | One wrong value in the settings table stopped the application | The last valid settings stay in use and the wrong one is logged |
| BUG-006 | JPEG photos with camera data at the end were refused | Accepted; the extra data is removed. To be confirmed with an original phone photo |

Six smaller bugs (BUG-034 to 039) were caused by the fixes, found in the retest and fixed. The last seven fixes (these six and BUG-031) were checked by the test lead only.

## 4. Still open cases

| Cases | Missing | Owner |
|-------|---------|-------|
| TC-107, 130 | Firefox, WebKit and Edge on this build; real phones | Test lead (browsers, on the computer of the Project Owner), Project Owner (phones) |
| TC-119, 124, 132 | On Docker: redirect of the HTTP port, ZAP scan, backup and restore with MinIO | Test lead (on the computer of the Project Owner) |
| TC-032, 059, 067, 106 | Real Android phone and iPhone; the emulated phone passed | Project Owner (TQ-03) |
| TC-128 | Five people | Project Owner (TQ-03) |

## 5. Decisions

The Project Owner approved the recommendations for TQ-05 to TQ-15 in chat on 2026-12-30; they are in [CR-012](../process/change-requests.md). Known limits accepted for the POC: Saudi islands farther than 12 km from the coast are refused (TQ-09), and anyone can keep a known username locked with wrong passwords (TQ-11).

## 6. Non-functional results

| Area | Result | Target |
|------|--------|--------|
| 20 users, 5 minutes, 10,000 assets | 5,817 requests, 0 failed; slowest API p95 114 ms (map) | errors < 1%, p95 ≤ 1,000 ms |
| Map ready, desktop (20 loads) | p95 1.2 s, slowest 1.6 s | 3 s |
| Dashboard, desktop (20 loads) | p95 0.9 s | 3 s |
| Search on screen | p95 0.5 s | 2 s |
| Map data at 10,000 / 50,000 assets | 112 / 559 KB | 150 / 750 KB |
| Sign-in time, unknown user against wrong password | medians differ by 1 to 4% | < 20% |
| Roles | 24 operations × 6 callers, no violation | no violation |
| Kingdom border (CR-011) | 47 Saudi places accepted, 62 others refused | as CR-011 |
| Accessibility | Run 1: axe on 332 states, seven findings, all fixed. Run 2: no serious finding in the states that were repeated | no serious finding |

## 7. Limits of this run

- Run 1 and the first retest were done by AI agents. The Project Owner then stopped using them because of their cost; the final build was checked by the AI that also wrote the application. A person has not yet reviewed the failures and a sample of the results, as TQ-04 requires.
- Run 2 is a regression of the changed parts, not a repetition of all 141 cases.
- Not run on Docker, not with MinIO, not with real map tiles. The machine had 2 vCPU instead of 4.
- Session and lockout times were tested by moving database timestamps, not by waiting.
- No real screen reader was used.
