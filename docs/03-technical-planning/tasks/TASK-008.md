# TASK-008 – Image upload pipeline and private storage adapter

**Type:** Backend · **Wave:** S2 – Assets core · **Status:** In progress — implementation complete; pending human review · **Date:** 2026-12-23 (updated 2026-12-29)
**Estimate:** AI 6.5 h · Human review/QA 1.5 h · Total 8.0 h
**Dependencies:** TASK-003
**Basis:** ADR-006, OpenAPI `/uploads/images` and `/assets/{id}/image`, FEAT-005.AC4, FEAT-006.AC6, FEAT-009, NFR-SEC-005

## Scope
- Implement `POST /uploads/images` (Admin only, one optional image ≤5 MB, JPEG/PNG), staging row, re-encoding, thumbnail and storage abstraction.
- Implement `GET /assets/{id}/image` (Admin/Viewer) serving active asset image/thumb privately; archived/missing/no-image → 404.
- Storage adapter: MinIO (S3 API) in local/test/demo; in-memory/temp-dir adapter for unit tests. Cleanup for expired staged uploads and after failed/replaced/removed images; archive keeps image objects per schema while the normal image route hides them.
- Helpers consumed by TASK-009/010 for attached/replaced/removed images and post-commit deletion.

## Technical specification
- **Upload:** `multipart/form-data` field `file`; server/proxy body cap allows 5 MB; >5 MB → `413 IMAGE_TOO_LARGE`. Detect type from magic bytes (JPEG `FF D8 FF`, PNG signature), not extension/Content-Type; unsupported/SVG/GIF/polyglot → `415 IMAGE_TYPE_NOT_ALLOWED`.
- **Re-encode with `sharp`:** auto-orient, longest edge ≤4,000 px, JPEG/PNG quality 85, **all metadata stripped (EXIF incl. GPS)**; thumbnail 256 px longest edge. Random object keys (crypto) for original-reencoded and thumbnail; original filename never used as key or served.
- **Staging:** `uploads` row with object/thumb keys, mime, bytes, dimensions, uploaded_by, `asset_id NULL`, `expires_at = now()+1h`. Return `{id, mime, bytes,width,height,expiresAt}`. Only uploader/Admin can attach; attaching done in asset transaction (TASK-009/010).
- **Serving:** authenticated both roles; query `assets_visible` active join uploads/asset keys; missing/archived/no image → `404 ASSET_NOT_FOUND`; return bytes with exact safe Content-Type, `Cache-Control: private, no-store`, `X-Content-Type-Options: nosniff`; optional `size=thumb` returns thumbnail.
- **Cleanup:** scheduled/on-demand delete expired staged upload keys and rows; failed asset save deletes staged objects; replacing/removing image marks old keys for deletion after commit; no public bucket/static path; no multiple images/SVG/GIF/video.
- Security: never log file bytes; limit decompression/bomb inputs via sharp settings; tests include invalid/truncated data handling as 415/422 without crash.

## Traceability
- **Features:** FEAT-005, FEAT-006, FEAT-009
- **Acceptance criteria implemented:** FEAT-005.AC4; FEAT-006.AC6; FEAT-009.AC3 (image/placeholder backend contract)
- **Rules/NFRs:** RULE-016, NFR-SEC-005, NFR-SEC-008, ADR-006
- **Screens:** SCR-007 (upload/preview), SCR-006 (image/placeholder), SCR-004/005 (thumbnail)
- **Planned tests:** TC-029, TC-039, TC-123
- **Code paths:** `apps/api/src/media/image.ts`, `apps/api/src/storage/{types,memory,s3}.ts`, `apps/api/src/uploads/upload-service.ts`, `apps/api/src/routes/uploads.ts`, `apps/api/src/{index,server}.ts`, `packages/shared/src/{limits,schemas,index}.ts`

## Definition of Done
- [x] Magic-byte type detection, size/type errors, EXIF-GPS stripping, thumbnail, private headers and expired staged cleanup verified by tests.
- [x] Failed save/attach does not orphan objects; replaced/removed image URL no longer served; archived asset image 404.
- [x] Storage adapter configured by env for local/Compose (MinIO) only; no cloud contract or public bucket.
- [x] No multiple-image, SVG/GIF or metadata-retaining path; security logs redact content.
- [ ] Traceability/ledger updated; human review sign-off; commit `TASK-008: ...`. *(Traceability/ledger updated 2026-12-29; commit `fbf2f7d`; human review pending.)*
