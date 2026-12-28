import type { PoolClient } from 'pg';

/**
 * Allocates the next global asset number (ADR-008), e.g. `GA-00000001`.
 * Must be called on the client that holds the asset-insert transaction: the row lock
 * serialises concurrent inserts, and a rollback returns the number unused.
 */
export async function nextAssetNumber(client: PoolClient): Promise<string> {
  const result = await client.query<{ number: string }>(
    `update asset_number_sequence
        set last_value = last_value + 1
      where id = 1
      returning 'GA-' || lpad(last_value::text, 8, '0') as number`
  );
  const row = result.rows[0];
  if (!row) {
    throw new Error('asset_number_sequence row is missing; run the database migrations');
  }
  return row.number;
}
