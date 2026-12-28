import { sql } from 'kysely';
import type { Trx } from './database.js';

/**
 * Allocates the next global asset number (ADR-008), e.g. `GA-00000001`.
 * Must be called in the asset-insert transaction: the row lock serialises concurrent
 * inserts, and a rollback returns the number unused.
 */
export async function nextAssetNumber(trx: Trx): Promise<string> {
  const row = await trx
    .updateTable('asset_number_sequence')
    .set((eb) => ({ last_value: eb('last_value', '+', 1) }))
    .where('id', '=', 1)
    .returning(sql<string>`'GA-' || lpad(last_value::text, 8, '0')`.as('number'))
    .executeTakeFirst();
  if (!row) {
    throw new Error('asset_number_sequence row is missing; run the database migrations');
  }
  return row.number;
}
