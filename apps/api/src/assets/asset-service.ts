import { sql } from 'kysely';
import {
  categorySelectionError,
  ErrorCode,
  HttpStatus,
  isInsideKingdom,
  normaliseSearchText,
  type AssetCreate,
  type AssetDto,
  type AssetPatch,
  type AssetStatusType,
  type GeoBounds,
  type GeoPoint,
  type RecordStateType,
} from '@geo-assets/shared';
import type { Clock } from '../clock.js';
import { nextAssetNumber } from '../db/asset-number.js';
import { inTransaction, type Db, type Trx } from '../db/database.js';
import { AppError } from '../http/app-error.js';
import type { SettingsStore } from '../settings/settings.js';
import type { UploadService } from '../uploads/upload-service.js';

export type { AssetDto };

export interface AssetRow {
  id: string;
  number: string;
  name: string;
  categoryId: string;
  categoryNameAr: string;
  categoryNameEn: string;
  categoryState: RecordStateType;
  status: AssetStatusType;
  notes: string | null;
  imageKey: string | null;
  registeredAt: Date;
  version: number;
  createdAt: Date;
  createdBy: string;
  updatedAt: Date;
  updatedBy: string;
  lat: number;
  lng: number;
}

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Selects an `AssetRow` from `assets_visible as a` joined to `categories as c`. */
export const DTO_COLUMNS = [
  'a.id',
  'a.number',
  'a.name',
  'a.category_id as categoryId',
  'c.name_ar as categoryNameAr',
  'c.name_en as categoryNameEn',
  'c.state as categoryState',
  'a.status',
  'a.notes',
  'a.image_key as imageKey',
  'a.registered_at as registeredAt',
  'a.version',
  'a.created_at as createdAt',
  'a.updated_at as updatedAt',
  sql<string>`(select name from users where id = a.created_by)`.as('createdBy'),
  sql<string>`(select name from users where id = a.updated_by)`.as('updatedBy'),
  sql<number>`round(ST_Y(a.location::geometry)::numeric, 6)::float8`.as('lat'),
  sql<number>`round(ST_X(a.location::geometry)::numeric, 6)::float8`.as('lng'),
] as const;

const assetNotFound = () => new AppError(HttpStatus.NotFound, ErrorCode.ASSET_NOT_FOUND);

const versionConflict = () => new AppError(HttpStatus.Conflict, ErrorCode.ASSET_VERSION_CONFLICT);

const outsideKingdom = () =>
  new AppError(HttpStatus.ValidationError, ErrorCode.OUTSIDE_KINGDOM, {
    fields: { location: ErrorCode.OUTSIDE_KINGDOM },
  });

function assertInsideKingdom(location: GeoPoint, bounds: GeoBounds): void {
  if (!isInsideKingdom(location, bounds)) throw outsideKingdom();
}

export function toAsset(row: AssetRow): AssetDto {
  return {
    id: row.id,
    number: row.number,
    name: row.name,
    category: {
      id: row.categoryId,
      nameAr: row.categoryNameAr,
      nameEn: row.categoryNameEn,
      state: row.categoryState,
    },
    status: row.status,
    location: { lat: Number(row.lat), lng: Number(row.lng) },
    notes: row.notes,
    hasImage: row.imageKey !== null,
    registeredAt: new Date(row.registeredAt).toISOString(),
    version: row.version,
    createdAt: new Date(row.createdAt).toISOString(),
    createdBy: row.createdBy,
    updatedAt: new Date(row.updatedAt).toISOString(),
    updatedBy: row.updatedBy,
  };
}

/** Reads the `Asset` DTO for an active asset; archived and missing rows are the same 404. */
export async function findAsset(db: Db | Trx, id: string): Promise<AssetDto> {
  if (!UUID_PATTERN.test(id)) throw assetNotFound();
  const row = await db
    .selectFrom('assets_visible as a')
    .innerJoin('categories as c', 'c.id', 'a.category_id')
    .select(DTO_COLUMNS)
    .where('a.id', '=', id)
    .executeTakeFirst();
  if (!row) throw assetNotFound();
  return toAsset(row);
}

export class AssetService {
  constructor(
    private readonly db: Db,
    private readonly uploads: UploadService,
    private readonly settings: SettingsStore,
    private readonly now: Clock
  ) {}

  async get(id: string): Promise<AssetDto> {
    return findAsset(this.db, id);
  }

  /**
   * Registers an active asset in one transaction: validates category and Kingdom bounds,
   * allocates the global number from the sequence, inserts the row, and optionally attaches
   * a staged upload. On any failure the actor's staged upload (if any) is discarded.
   */
  async create(actorId: string, input: AssetCreate): Promise<AssetDto> {
    const { imageUploadId } = input;
    try {
      const { kingdomBounds } = await this.settings.get();
      const { lat, lng } = input.location;
      assertInsideKingdom(input.location, kingdomBounds);

      return await inTransaction(this.db, async (trx) => {
        const category = await trx
          .selectFrom('categories')
          .select(['id', 'state'])
          .where('id', '=', input.categoryId)
          .forShare()
          .executeTakeFirst();
        if (!category) {
          throw new AppError(HttpStatus.ValidationError, ErrorCode.VALIDATION_ERROR, {
            fields: { categoryId: 'not_found' },
          });
        }
        const categoryError = categorySelectionError(category);
        if (categoryError) {
          throw new AppError(HttpStatus.ValidationError, categoryError, {
            fields: { categoryId: categoryError },
          });
        }

        const number = await nextAssetNumber(trx);
        const now = this.now();
        const inserted = await trx
          .insertInto('assets')
          .values({
            number,
            name: input.name,
            name_norm: normaliseSearchText(input.name),
            category_id: input.categoryId,
            status: input.status,
            location: sql`ST_SetSRID(ST_MakePoint(${lng}, ${lat}), 4326)::geography`,
            notes: input.notes ?? null,
            image_key: null,
            thumb_key: null,
            registered_at: now,
            version: 1,
            created_at: now,
            created_by: actorId,
            updated_at: now,
            updated_by: actorId,
          })
          .returning('id')
          .executeTakeFirstOrThrow();

        if (imageUploadId) {
          const attached = await this.uploads.claimForAsset(trx, {
            uploadId: imageUploadId,
            actorId,
            assetId: inserted.id,
          });
          await trx
            .updateTable('assets')
            .set({ image_key: attached.imageKey, thumb_key: attached.thumbKey })
            .where('id', '=', inserted.id)
            .execute();
        }

        return findAsset(trx, inserted.id);
      });
    } catch (error) {
      if (imageUploadId) {
        // Best-effort cleanup of the actor's own staged upload; never masks the original error.
        await this.uploads.discardStagedUpload(imageUploadId, actorId).catch(() => undefined);
      }
      throw error;
    }
  }

  /**
   * Edits an active asset with optimistic concurrency (`version`). Validation and the
   * write happen in one transaction; a stale version or a racing edit returns
   * `409 ASSET_VERSION_CONFLICT` without overwriting. Number, registration date and
   * created stamps never change. Image replacement/removal deletes old storage objects
   * only after the transaction commits.
   */
  async update(
    actorId: string,
    id: string,
    patch: AssetPatch
  ): Promise<{ asset: AssetDto; changedFields: string[] }> {
    const { imageUploadId, removeImage, version: expectedVersion } = patch;
    if (removeImage && imageUploadId) {
      throw new AppError(HttpStatus.ValidationError, ErrorCode.VALIDATION_ERROR, {
        fields: { removeImage: 'cannot_replace_and_remove' },
      });
    }

    const changedFields = Object.keys(patch)
      .filter((key) => key !== 'version' && patch[key as keyof AssetPatch] !== undefined)
      .sort();

    try {
      if (patch.location) {
        const { kingdomBounds } = await this.settings.get();
        assertInsideKingdom(patch.location, kingdomBounds);
      }

      const updated = await inTransaction(this.db, async (trx) => {
        // Lock the active row so concurrent edits serialize on the same version.
        const current = await trx
          .selectFrom('assets')
          .select(['id', 'category_id', 'image_key', 'thumb_key', 'version'])
          .where('id', '=', id)
          .where('archived_at', 'is', null)
          .forUpdate()
          .executeTakeFirst();
        if (!current) throw assetNotFound();
        if (current.version !== expectedVersion) throw versionConflict();

        if (patch.categoryId !== undefined && patch.categoryId !== current.category_id) {
          const category = await trx
            .selectFrom('categories')
            .select(['id', 'state'])
            .where('id', '=', patch.categoryId)
            .forShare()
            .executeTakeFirst();
          if (!category) {
            throw new AppError(HttpStatus.ValidationError, ErrorCode.VALIDATION_ERROR, {
              fields: { categoryId: 'not_found' },
            });
          }
          const categoryError = categorySelectionError(category);
          if (categoryError) {
            throw new AppError(HttpStatus.ValidationError, categoryError, {
              fields: { categoryId: categoryError },
            });
          }
        }

        const now = this.now();
        const changes: Record<string, unknown> = {
          version: current.version + 1,
          updated_at: now,
          updated_by: actorId,
        };

        if (patch.name !== undefined) {
          changes.name = patch.name;
          changes.name_norm = normaliseSearchText(patch.name);
        }
        if (patch.categoryId !== undefined) changes.category_id = patch.categoryId;
        if (patch.status !== undefined) changes.status = patch.status;
        if (patch.location !== undefined) {
          changes.location = sql`ST_SetSRID(ST_MakePoint(${patch.location.lng}, ${patch.location.lat}), 4326)::geography`;
        }
        if (patch.notes !== undefined) changes.notes = patch.notes;

        if (removeImage) {
          changes.image_key = null;
          changes.thumb_key = null;
        } else if (imageUploadId) {
          const attached = await this.uploads.claimForAsset(trx, {
            uploadId: imageUploadId,
            actorId,
            assetId: id,
          });
          changes.image_key = attached.imageKey;
          changes.thumb_key = attached.thumbKey;
        }

        const result = await trx
          .updateTable('assets')
          .set(changes)
          .where('id', '=', id)
          .where('version', '=', expectedVersion)
          .where('archived_at', 'is', null)
          .returning('id')
          .executeTakeFirst();
        if (!result) throw versionConflict();

        return findAsset(trx, id);
      });

      if (removeImage || imageUploadId) {
        await this.uploads.releaseAssetImage(id, imageUploadId).catch(() => undefined);
      }
      return { asset: updated, changedFields };
    } catch (error) {
      if (imageUploadId) {
        await this.uploads.discardStagedUpload(imageUploadId, actorId).catch(() => undefined);
      }
      throw error;
    }
  }

  /**
   * Archives an asset: it leaves every normal read, keeps its number and category reference,
   * and cannot be restored here (ADR-007). Its image objects stay in storage, unserved.
   * Archived, missing and lost-race cases are the same 404.
   */
  async archive(actorId: string, id: string): Promise<{ number: string }> {
    const now = this.now();
    const archived = await this.db
      .updateTable('assets')
      .set((eb) => ({
        archived_at: now,
        archived_by: actorId,
        version: eb('version', '+', 1),
        updated_at: now,
        updated_by: actorId,
      }))
      .where('id', '=', id)
      .where('archived_at', 'is', null)
      .returning('number')
      .executeTakeFirst();
    if (!archived) throw assetNotFound();
    return archived;
  }
}
