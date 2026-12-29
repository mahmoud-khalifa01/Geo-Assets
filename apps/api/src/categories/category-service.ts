import { sql } from 'kysely';
import {
  ErrorCode,
  HttpStatus,
  type CategoryCreate,
  type CategoryPatch,
} from '@geo-assets/shared';
import type { Clock } from '../clock.js';
import { inTransaction, type Db, type Trx } from '../db/database.js';
import { violatesUnique } from '../db/query-helpers.js';
import { AppError } from '../http/app-error.js';

/** The `Category` schema of the contract; `assetCount` is computed, never stored. */
const CATEGORY_COLUMNS = [
  'id',
  'name_ar as nameAr',
  'name_en as nameEn',
  'state',
  'created_at as createdAt',
  'updated_at as updatedAt',
] as const;

/** Counts every asset row, archived included, so a non-zero count blocks deletion. */
const ASSET_COUNT = sql<number>`(
  select count(*)::int from assets where assets.category_id = categories.id
)`.as('assetCount');

const notFound = () => new AppError(HttpStatus.NotFound, ErrorCode.NOT_FOUND);

const duplicate = (field: 'nameAr' | 'nameEn') => {
  const code = field === 'nameAr' ? ErrorCode.DUPLICATE_NAME_AR : ErrorCode.DUPLICATE_NAME_EN;
  return new AppError(HttpStatus.Conflict, code, { fields: { [field]: code } });
};

/** Maps the per-language unique indexes to the field-specific conflict code. */
async function rejectDuplicateNames<T>(work: Promise<T>): Promise<T> {
  try {
    return await work;
  } catch (error) {
    if (violatesUnique(error, 'categories_name_ar_uq')) throw duplicate('nameAr');
    if (violatesUnique(error, 'categories_name_en_uq')) throw duplicate('nameEn');
    throw error;
  }
}

function isForeignKeyViolation(error: unknown): boolean {
  return (error as { code?: string }).code === '23503';
}

async function findCategory(db: Db | Trx, id: string) {
  const category = await db
    .selectFrom('categories')
    .select([...CATEGORY_COLUMNS, ASSET_COUNT])
    .where('id', '=', id)
    .executeTakeFirst();
  if (!category) throw notFound();
  return category;
}

export class CategoryService {
  constructor(
    private readonly db: Db,
    private readonly now: Clock
  ) {}

  /**
   * Returns every category, active and inactive, with its total asset count. The order is
   * stable: case-insensitive English name, then id as a tie-breaker.
   */
  list() {
    return this.db
      .selectFrom('categories')
      .select([...CATEGORY_COLUMNS, ASSET_COUNT])
      .orderBy(sql`lower(categories.name_en)`)
      .orderBy('categories.id')
      .execute();
  }

  async create(actorId: string, { nameAr, nameEn }: CategoryCreate) {
    const now = this.now();
    return rejectDuplicateNames(
      this.db
        .insertInto('categories')
        .values({
          name_ar: nameAr,
          name_en: nameEn,
          state: 'active',
          created_at: now,
          created_by: actorId,
          updated_at: now,
          updated_by: actorId,
        })
        .returning(CATEGORY_COLUMNS)
        .executeTakeFirstOrThrow()
        .then((category) => ({ ...category, assetCount: 0 }))
    );
  }

  async update(actorId: string, id: string, patch: CategoryPatch) {
    const work = inTransaction(this.db, async (trx) => {
      const updated = await trx
        .updateTable('categories')
        .set({
          ...(patch.nameAr !== undefined && { name_ar: patch.nameAr }),
          ...(patch.nameEn !== undefined && { name_en: patch.nameEn }),
          ...(patch.state !== undefined && { state: patch.state }),
          updated_at: this.now(),
          updated_by: actorId,
        })
        .where('id', '=', id)
        .returning('id')
        .executeTakeFirst();
      if (!updated) throw notFound();
      return findCategory(trx, id);
    });
    return rejectDuplicateNames(work);
  }

  /**
   * Deletes an unused category. Any asset row, archived included, blocks deletion with
   * `409 CATEGORY_IN_USE` (RULE-014); the FK restrict is the database backstop.
   */
  async delete(id: string): Promise<void> {
    await inTransaction(this.db, async (trx) => {
      const category = await trx
        .selectFrom('categories')
        .select('id')
        .where('id', '=', id)
        .forUpdate()
        .executeTakeFirst();
      if (!category) throw notFound();

      const asset = await trx
        .selectFrom('assets')
        .select('id')
        .where('category_id', '=', id)
        .limit(1)
        .executeTakeFirst();
      if (asset) throw new AppError(HttpStatus.Conflict, ErrorCode.CATEGORY_IN_USE);

      try {
        await trx.deleteFrom('categories').where('id', '=', id).execute();
      } catch (error) {
        if (isForeignKeyViolation(error)) {
          throw new AppError(HttpStatus.Conflict, ErrorCode.CATEGORY_IN_USE);
        }
        throw error;
      }
    });
  }
}
