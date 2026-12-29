import { randomUUID } from 'node:crypto';
import {
  ErrorCode,
  HttpStatus,
  Limits,
  type AssetImageQuery,
  type UploadResponse,
} from '@geo-assets/shared';
import type { Clock } from '../clock.js';
import { inTransaction, type Db, type Trx } from '../db/database.js';
import { AppError } from '../http/app-error.js';
import { processImage } from '../media/image.js';
import type { StorageAdapter } from '../storage/types.js';

export interface StagedFile {
  buffer: Buffer;
  filename?: string;
}

export interface AttachedImage {
  uploadId: string;
  imageKey: string;
  thumbKey: string;
  mime: 'image/jpeg' | 'image/png';
  bytes: number;
  width: number;
  height: number;
}

interface StoredUpload {
  id: string;
  object_key: string;
  thumb_key: string;
}

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const assetNotFound = () => new AppError(HttpStatus.NotFound, ErrorCode.ASSET_NOT_FOUND);

/** Stable field reasons for an unusable `imageUploadId` on asset create/edit. */
const unusableUpload = (reason: string) =>
  new AppError(HttpStatus.ValidationError, ErrorCode.VALIDATION_ERROR, {
    fields: { imageUploadId: reason },
  });

function extensionFor(mime: 'image/jpeg' | 'image/png'): string {
  return mime === 'image/jpeg' ? 'jpg' : 'png';
}

function safeOriginalName(filename: string | undefined): string | null {
  if (!filename) return null;
  const base = filename.replace(/\0/g, '').split(/[\\/]/).pop()?.trim();
  return base ? base.slice(0, 255) : null;
}

export class UploadService {
  constructor(
    private readonly db: Db,
    private readonly storage: StorageAdapter,
    private readonly now: Clock
  ) {}

  /**
   * Validates, re-encodes and stores one image, then inserts its 1-hour staging row.
   * Objects written before a failure are removed so a failed upload leaves nothing behind.
   */
  async stage(actorId: string, file: StagedFile): Promise<UploadResponse> {
    const image = await processImage(file.buffer);
    const extension = extensionFor(image.mime);
    // Random keys only: the uploaded file name never appears in a key or a URL.
    const objectKey = `images/${randomUUID()}.${extension}`;
    const thumbKey = `thumbs/${randomUUID()}.${extension}`;
    const now = this.now();
    const expiresAt = new Date(now.getTime() + Limits.stagedUploadTtlHours * 60 * 60 * 1000);
    const written: string[] = [];

    try {
      await this.storage.put(objectKey, image.full, image.mime);
      written.push(objectKey);
      await this.storage.put(thumbKey, image.thumb, image.mime);
      written.push(thumbKey);

      const { id } = await this.db
        .insertInto('uploads')
        .values({
          object_key: objectKey,
          thumb_key: thumbKey,
          original_name: safeOriginalName(file.filename),
          mime: image.mime,
          bytes: image.full.length,
          width: image.width,
          height: image.height,
          uploaded_by: actorId,
          asset_id: null,
          created_at: now,
          expires_at: expiresAt,
        })
        .returning('id')
        .executeTakeFirstOrThrow();

      return {
        id,
        mime: image.mime,
        bytes: image.full.length,
        width: image.width,
        height: image.height,
        expiresAt: expiresAt.toISOString(),
      };
    } catch (error) {
      await this.deleteObjects(written);
      throw error;
    }
  }

  /**
   * Serves bytes for an active asset that has an image. Archived, missing, image-less assets
   * and missing objects all answer `404 ASSET_NOT_FOUND`; keys are looked up through
   * `assets_visible` joined to the current `uploads` row.
   */
  async getAssetImage(
    assetId: string,
    size: AssetImageQuery['size']
  ): Promise<{ bytes: Buffer; mime: 'image/jpeg' | 'image/png' }> {
    const row = await this.db
      .selectFrom('assets_visible as a')
      .innerJoin('uploads as u', (join) =>
        join.onRef('u.object_key', '=', 'a.image_key').onRef('u.asset_id', '=', 'a.id')
      )
      .select(['a.image_key', 'a.thumb_key', 'u.mime'])
      .where('a.id', '=', assetId)
      .executeTakeFirst();

    const key = size === 'thumb' ? row?.thumb_key : row?.image_key;
    if (!row || !key) throw assetNotFound();
    const bytes = await this.storage.get(key);
    if (!bytes) throw assetNotFound();
    return { bytes, mime: row.mime };
  }

  /**
   * Claims a staged upload for an asset inside the caller's asset transaction (TASK-009/010).
   * The row is locked so two concurrent saves cannot attach the same upload. Throws a
   * `422 VALIDATION_ERROR` with an `imageUploadId` reason when unusable.
   */
  async claimForAsset(
    trx: Trx,
    {
      uploadId,
      actorId,
      assetId,
    }: {
      uploadId: string;
      actorId: string;
      assetId: string;
    }
  ): Promise<AttachedImage> {
    if (!UUID_PATTERN.test(uploadId)) throw unusableUpload('not_found');
    const upload = await trx
      .selectFrom('uploads')
      .select([
        'id',
        'object_key',
        'thumb_key',
        'mime',
        'bytes',
        'width',
        'height',
        'uploaded_by',
        'asset_id',
        'expires_at',
      ])
      .where('id', '=', uploadId)
      .forUpdate()
      .executeTakeFirst();

    if (!upload) throw unusableUpload('not_found');
    if (upload.asset_id !== null) throw unusableUpload('already_attached');
    if (upload.uploaded_by !== actorId) throw unusableUpload('not_owner');
    if (upload.expires_at.getTime() <= this.now().getTime()) throw unusableUpload('expired');

    await trx
      .updateTable('uploads')
      .set({ asset_id: assetId })
      .where('id', '=', uploadId)
      .where('asset_id', 'is', null)
      .execute();

    return {
      uploadId: upload.id,
      imageKey: upload.object_key,
      thumbKey: upload.thumb_key,
      mime: upload.mime,
      bytes: upload.bytes,
      width: upload.width,
      height: upload.height,
    };
  }

  /**
   * Removes a still-staged upload and its objects after a failed asset save rolled back
   * (TASK-009 helper). An already-attached upload is left untouched. When `actorId` is
   * given, only that uploader's staged row is removed (so a failed save cannot discard
   * another Admin's upload).
   */
  async discardStagedUpload(uploadId: string, actorId?: string): Promise<void> {
    if (!UUID_PATTERN.test(uploadId)) return;
    const removed = await inTransaction(this.db, async (trx) => {
      let query = trx
        .selectFrom('uploads')
        .select(['id', 'object_key', 'thumb_key'])
        .where('id', '=', uploadId)
        .where('asset_id', 'is', null);
      if (actorId) query = query.where('uploaded_by', '=', actorId);
      const upload = await query.forUpdate().executeTakeFirst();
      if (!upload) return null;
      await trx.deleteFrom('uploads').where('id', '=', upload.id).execute();
      return upload;
    });
    if (removed) await this.deleteObjects([removed.object_key, removed.thumb_key]);
  }

  /**
   * Post-commit cleanup for an edited asset (TASK-010 helper): deletes replaced/removed upload
   * rows and their stored objects. Pass `keepUploadId` for a replacement to retain only the
   * newly attached upload.
   */
  async releaseAssetImage(assetId: string, keepUploadId?: string): Promise<void> {
    if (!UUID_PATTERN.test(assetId)) return;
    const stale = await inTransaction(this.db, async (trx) => {
      let query = trx.selectFrom('uploads').select(['id', 'object_key', 'thumb_key']);
      query = query.where('asset_id', '=', assetId);
      if (keepUploadId) query = query.where('id', '<>', keepUploadId);
      const rows = await query.forUpdate().execute();
      if (rows.length === 0) return rows;
      await trx
        .deleteFrom('uploads')
        .where(
          'id',
          'in',
          rows.map((row) => row.id)
        )
        .execute();
      return rows;
    });
    await this.deleteObjects(stale.flatMap((row) => [row.object_key, row.thumb_key]));
  }

  /** Best-effort delete of object keys after a committed change. */
  async deleteObjects(keys: Array<string | null | undefined>): Promise<void> {
    const distinct = [...new Set(keys.filter((key): key is string => Boolean(key)))];
    await Promise.allSettled(distinct.map((key) => this.storage.delete(key)));
  }

  /**
   * Deletes expired staged uploads (asset_id NULL) and their objects. Attached uploads are
   * never touched. Called by the server's periodic cleanup and directly in tests/on demand.
   */
  async cleanupExpiredStaged(): Promise<number> {
    const now = this.now();
    const expired = await inTransaction(this.db, async (trx) => {
      const rows = await trx
        .selectFrom('uploads')
        .select(['id', 'object_key', 'thumb_key'])
        .where('asset_id', 'is', null)
        .where('expires_at', '<=', now)
        .forUpdate()
        .skipLocked()
        .execute();
      if (rows.length > 0) {
        await trx
          .deleteFrom('uploads')
          .where(
            'id',
            'in',
            rows.map((row) => row.id)
          )
          .execute();
      }
      return rows;
    });
    await this.deleteObjects(expired.flatMap((row: StoredUpload) => [row.object_key, row.thumb_key]));
    return expired.length;
  }
}
