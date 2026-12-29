import { ErrorCode, HttpStatus } from '@geo-assets/shared';
import type { Db, Trx } from '../db/database.js';
import { AppError } from '../http/app-error.js';

/**
 * Loads an asset for use by a route. Archived and missing assets give the same 404, so an
 * archived asset cannot be detected (FEAT-007.AC2). The location is left out because the
 * raw geography value is unusable; select it with ST_* functions where needed.
 */
export async function getVisibleAsset(db: Db | Trx, id: string) {
  const asset = await db
    .selectFrom('assets_visible')
    .select(['id', 'number', 'name', 'category_id', 'status', 'image_key', 'thumb_key', 'version'])
    .where('id', '=', id)
    .executeTakeFirst();
  if (!asset) {
    throw new AppError(HttpStatus.NotFound, ErrorCode.ASSET_NOT_FOUND);
  }
  return asset;
}
