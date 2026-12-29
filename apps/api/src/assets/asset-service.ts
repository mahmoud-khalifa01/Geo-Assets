import { sql } from 'kysely';
import {
  categorySelectionError,
  ErrorCode,
  HttpStatus,
  normaliseSearchText,
  type AssetCreate,
  type AssetStatusType,
  type RecordStateType,
} from '@geo-assets/shared';
import type { Clock } from '../clock.js';
import { nextAssetNumber } from '../db/asset-number.js';
import { inTransaction, type Db, type Trx } from '../db/database.js';
import { AppError } from '../http/app-error.js';
import type { SettingsStore } from '../settings/settings.js';
import type { UploadService } from '../uploads/upload-service.js';

/** The `Asset` schema of the contract (TASK-009). */
export interface AssetDto {
  id: string;
  number: string;
  name: string;
  category: {
    id: string;
    nameAr: string;
    nameEn: string;
    state: RecordStateType;
  };
  status: AssetStatusType;
  location: { lat: number; lng: number };
  notes: string | null;
  hasImage: boolean;
  registeredAt: string;
  version: number;
  createdAt: string;
  updatedAt: string;
}

interface AssetRow {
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
  updatedAt: Date;
  lat: number;
  lng: number;
}

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const DTO_COLUMNS = [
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
  sql<number>`round(ST_Y(a.location::geometry)::numeric, 6)::float8`.as('lat'),
  sql<number>`round(ST_X(a.location::geometry)::numeric, 6)::float8`.as('lng'),
] as const;

const assetNotFound = () => new AppError(HttpStatus.NotFound, ErrorCode.ASSET_NOT_FOUND);

function toAsset(row: AssetRow): AssetDto {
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
    updatedAt: new Date(row.updatedAt).toISOString(),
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
      const outside =
        !Number.isFinite(lat) ||
        !Number.isFinite(lng) ||
        lat < kingdomBounds.minLat ||
        lat > kingdomBounds.maxLat ||
        lng < kingdomBounds.minLng ||
        lng > kingdomBounds.maxLng;
      if (outside) {
        throw new AppError(HttpStatus.ValidationError, ErrorCode.OUTSIDE_KINGDOM, {
          fields: { location: ErrorCode.OUTSIDE_KINGDOM },
        });
      }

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
}
