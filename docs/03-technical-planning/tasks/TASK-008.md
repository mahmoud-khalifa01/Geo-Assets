# TASK-008 – Image upload pipeline and storage adapter

- **Type:** Backend
- **Estimate:** 4 ideal days
- **Depends on:** TASK-003
- **Status:** Planned (provisional)

## Traceability
- **Implements:** FEAT-005 (AC4), FEAT-006 (AC6)
- **Enables:** FEAT-005, FEAT-006
- **Screens:** –
- **Rules:** RULE-016
- **NFRs:** NFR-SEC-005

## Technical specification
- `StorageAdapter` interface (`put`, `get`, `delete`) with S3 implementation (MinIO locally) and a filesystem implementation for tests.
- `POST /uploads/images` (multipart, ≤ 5 MB enforced at proxy and API): detect type from magic bytes (JPEG/PNG only → `415 IMAGE_TYPE_NOT_ALLOWED`), size → `413 IMAGE_TOO_LARGE`; decode and **re-encode with sharp** (auto-orient, ≤ 4000 px, quality 85, **metadata removed incl. EXIF GPS**), create 256 px thumbnail; store under random keys; insert `uploads` row (expires 1 h).
- Service methods used by asset create/edit: attach (move staged → permanent, tie to asset), replace, remove (delete objects after commit).
- `GET /assets/{id}/image?size=thumb|full` authenticated, honours soft-delete visibility, `Cache-Control: private, max-age=3600`.
- Janitor job (cron/interval) deleting expired uploads and their objects.
- Tests: wrong type, renamed `.exe`, polyglot, oversized, corrupt, EXIF-GPS present → absent in output.

## Acceptance (derived from the linked acceptance criteria)
- **FEAT-005.AC4** – Given an image that is not JPG/PNG or exceeds 5 MB, when selected, then it is rejected with a message stating the allowed types and size.
- **FEAT-006.AC6** – Given an Admin removes the image, when saved, then the asset has no image and the file is no longer reachable by URL.

## Planned tests
TC-029, TC-039

## Definition of done
- [ ] Specification above implemented; no behaviour outside linked FEAT/RULE (otherwise raise a change request).
- [ ] Automated tests written and passing for every linked acceptance criterion (test names start with their `TC-nnn`).
- [ ] Lint, type-check and build pass in CI; no new high/critical dependency advisories.
- [ ] All user-visible strings exist in Arabic and English (UI tasks) / stable error codes documented in OpenAPI (API tasks).
- [ ] Traceability matrix TASK column updated with the code location; ADR/docs updated if a decision changed.
