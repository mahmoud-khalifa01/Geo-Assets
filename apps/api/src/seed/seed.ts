import type { Pool, PoolClient } from 'pg';
import { assetNumber, passwordSchema } from '@geo-assets/shared';
import { hashPassword } from '../auth/password.js';
import { BOOTSTRAP_CATEGORIES } from '../db/bootstrap.js';
import { SettingsStore } from '../settings/settings.js';
import type { Db } from '../db/database.js';
import { buildDataset, seedId } from './dataset.js';

export const DEFAULT_ASSET_COUNT = 10_000;
const BATCH_SIZE = 1_000;
const ALLOWED_ENVS = ['local', 'demo', 'test'];

export const DEMO_USERS = [
  { username: 'demo.admin', name: 'مدير تجريبي', role: 'admin' },
  { username: 'demo.viewer', name: 'مستعرض تجريبي', role: 'viewer' },
] as const;
type DemoUsername = (typeof DEMO_USERS)[number]['username'];

/** `env` must be set explicitly: a default is not proof that this is a demo system. */
export function assertSeedAllowed(env: string | undefined): void {
  if (!env || !ALLOWED_ENVS.includes(env)) {
    throw new Error(
      `Seed tools only run with APP_ENV set to local, demo or test (got "${env ?? ''}")`
    );
  }
}

async function inTransaction<T>(pool: Pool, work: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query('begin');
    const result = await work(client);
    await client.query('commit');
    return result;
  } catch (error) {
    await client.query('rollback');
    throw error;
  } finally {
    client.release();
  }
}

const countOf = async (client: PoolClient, sql: string, values: unknown[] = []) =>
  (await client.query<{ count: number }>(sql, values)).rows[0].count;

/** The bootstrap Admin and categories may be there; anything made in the application may not. */
async function assertEmpty(client: PoolClient): Promise<void> {
  const assets = await countOf(client, 'select count(*)::int as count from assets');
  if (assets > 0) {
    throw new Error(`The database already has ${assets} assets. Seeding needs an empty one.`);
  }
  const users = await countOf(
    client,
    'select count(*)::int as count from users where created_by is not null or username = any($1)',
    [DEMO_USERS.map((user) => user.username)]
  );
  if (users > 0) {
    throw new Error('The database already has user accounts. Seeding needs an empty one.');
  }
}

async function ensureCategories(client: PoolClient, adminId: string): Promise<string[]> {
  const ids: string[] = [];
  for (const { nameAr, nameEn } of BOOTSTRAP_CATEGORIES) {
    const found = await client.query<{ id: string }>(
      `select id from categories where lower(name_en) = lower($1) and state = 'active'`,
      [nameEn]
    );
    if (found.rowCount) {
      ids.push(found.rows[0].id);
      continue;
    }
    const id = seedId('category', nameEn);
    await client.query(
      `insert into categories (id, name_ar, name_en, created_by, updated_by)
       values ($1, $2, $3, $4, $4)`,
      [id, nameAr, nameEn, adminId]
    );
    ids.push(id);
  }
  return ids;
}

export interface SeedOptions {
  env: string | undefined;
  passwords: Record<DemoUsername, string>;
  count?: number;
  seed?: number;
  now?: Date;
}

/** Fills an empty demo database. `pool` connects as the schema owner, `db` as either role. */
export async function seedDemo(
  pool: Pool,
  db: Db,
  { env, passwords, count = DEFAULT_ASSET_COUNT, seed = 1, now = new Date() }: SeedOptions
) {
  assertSeedAllowed(env);
  const { kingdomBounds } = await new SettingsStore(db).get();
  const assets = buildDataset({ count, seed, now, bounds: kingdomBounds });
  const hashes = await Promise.all(
    DEMO_USERS.map(({ username }) => hashPassword(passwordSchema.parse(passwords[username])))
  );

  return inTransaction(pool, async (client) => {
    // Holding the number sequence also stops a second seed or a registration in the meantime.
    const { rows } = await client.query<{ last_value: number }>(
      'select last_value from asset_number_sequence where id = 1 for update'
    );
    await assertEmpty(client);

    const adminId = seedId('user', DEMO_USERS[0].username);
    for (const [i, { username, name, role }] of DEMO_USERS.entries()) {
      await client.query(
        `insert into users (id, name, username, password_hash, role, created_by, updated_by)
         values ($1, $2, $3, $4, $5, $6, $6)`,
        [seedId('user', username), name, username, hashes[i], role, adminId]
      );
    }
    const categoryIds = await ensureCategories(client, adminId);

    const firstNumber = rows[0].last_value + 1;
    for (let start = 0; start < assets.length; start += BATCH_SIZE) {
      const batch = assets.slice(start, start + BATCH_SIZE).map((asset, i) => ({
        ...asset,
        number: assetNumber(firstNumber + start + i),
        categoryId: categoryIds[asset.category],
      }));
      await client.query(
        `insert into assets (id, number, name, name_norm, category_id, status, location, notes,
                             registered_at, created_at, created_by, updated_at, updated_by)
         select id, number, name, "nameNorm", "categoryId", status,
                ST_SetSRID(ST_MakePoint(lng, lat), 4326)::geography, notes,
                "registeredAt", "registeredAt", $2, "updatedAt", $2
         from jsonb_to_recordset($1::jsonb) as t(
           id uuid, number text, name text, "nameNorm" text, "categoryId" uuid,
           status asset_status, lat float8, lng float8, notes text,
           "registeredAt" timestamptz, "updatedAt" timestamptz)`,
        [JSON.stringify(batch), adminId]
      );
    }
    await client.query('update asset_number_sequence set last_value = $1 where id = 1', [
      firstNumber + assets.length - 1,
    ]);
    return { assets: assets.length, users: DEMO_USERS.length, categories: categoryIds.length };
  });
}

/** Deletes a row that nothing else refers to; keeps it and answers false otherwise. */
async function deleteIfUnused(client: PoolClient, table: 'users' | 'categories', id: string) {
  await client.query('savepoint candidate');
  try {
    const result = await client.query(`delete from ${table} where id = $1`, [id]);
    await client.query('release savepoint candidate');
    return (result.rowCount ?? 0) > 0;
  } catch (error) {
    if ((error as { code?: string }).code !== '23503') throw error;
    await client.query('rollback to savepoint candidate');
    return false;
  }
}

/**
 * Removes what the seed created and nothing else. Returns the image keys of seeded assets that
 * were given a photo later, for the caller to delete from storage after this has committed.
 */
export async function resetDemo(pool: Pool, { env }: { env: string | undefined }) {
  assertSeedAllowed(env);
  return inTransaction(pool, async (client) => {
    const { rows } = await client.query<{ last_value: number }>(
      'select last_value from asset_number_sequence where id = 1 for update'
    );
    // Ids are derived from the row's position, so an upper limit on positions is enough.
    const ids = Array.from({ length: rows[0].last_value }, (_, i) => seedId('asset', i));
    const uploads = await client.query<{ object_key: string; thumb_key: string }>(
      'delete from uploads where asset_id = any($1::uuid[]) returning object_key, thumb_key',
      [ids]
    );
    const assets = await client.query('delete from assets where id = any($1::uuid[])', [ids]);

    let categories = 0;
    for (const { nameEn } of BOOTSTRAP_CATEGORIES) {
      if (await deleteIfUnused(client, 'categories', seedId('category', nameEn))) categories += 1;
    }
    let users = 0;
    for (const { username } of [...DEMO_USERS].reverse()) {
      if (await deleteIfUnused(client, 'users', seedId('user', username))) users += 1;
    }

    const remaining = await countOf(client, 'select count(*)::int as count from assets');
    if (remaining === 0) {
      await client.query('update asset_number_sequence set last_value = 0 where id = 1');
    }
    return {
      assets: assets.rowCount ?? 0,
      users,
      categories,
      remaining,
      imageKeys: uploads.rows.flatMap((row) => [row.object_key, row.thumb_key]),
    };
  });
}
