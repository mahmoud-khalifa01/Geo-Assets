import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { bootstrap } from '../db/bootstrap.js';
import { createTestDatabase, type TestDatabase } from '../db/__tests__/test-database.js';
import { resetSchema, runMigrations } from '../db/migrator.js';
import { DUPLICATE_PAIRS } from '../seed/dataset.js';
import { resetDemo, seedDemo } from '../seed/seed.js';

const passwords = { 'demo.admin': 'SeedTest12345', 'demo.viewer': 'SeedTest67890' };

describe('TASK-030 demo data', () => {
  let database: TestDatabase;

  beforeAll(async () => {
    database = await createTestDatabase('seed');
  });

  beforeEach(async () => {
    await resetSchema(database.migrator);
    await runMigrations(database.migrator);
  });

  afterAll(async () => {
    await database?.drop();
  });

  const seed = (options: Partial<Parameters<typeof seedDemo>[2]> = {}) =>
    seedDemo(database.migrator, database.db, { env: 'test', passwords, count: 500, ...options });
  const reset = (env: string | undefined = 'test') => resetDemo(database.migrator, { env });
  const one = async (sql: string) => (await database.migrator.query(sql)).rows[0];

  it('TC-109 TC-110 TC-113 fills an empty database by the asset rules', async () => {
    expect(await seed()).toEqual({ assets: 500, users: 2, categories: 3 });

    expect(
      await one(`select count(*) filter (where status = 'good')::int as good,
                        count(*) filter (where status = 'needs_maintenance')::int as maintenance,
                        count(*) filter (where status = 'out_of_service')::int as out,
                        count(distinct category_id)::int as categories,
                        count(distinct number)::int as numbers,
                        min(number) as first, max(number) as last from assets`)
    ).toEqual({
      good: 350,
      maintenance: 100,
      out: 50,
      categories: 3,
      numbers: 500,
      first: 'GA-00000001',
      last: 'GA-00000500',
    });
    expect(
      await one(`select count(*)::int as bad from assets
                 where version <> 1 or archived_at is not null or image_key is not null
                    or registered_at > now() or created_at <> registered_at
                    or updated_at < created_at or updated_at > now()
                    or ST_Y(location::geometry) not between 16 and 32.5
                    or ST_X(location::geometry) not between 34.5 and 56`)
    ).toEqual({ bad: 0 });
    // Numbers were given out in registration order, as the application does.
    expect(
      await one(`select count(*)::int as bad from (
                   select registered_at < lag(registered_at) over (order by number) as wrong
                   from assets) t where wrong`)
    ).toEqual({ bad: 0 });

    const pairs = await one(`select count(*)::int as count from assets a join assets b
      on a.id < b.id and a.category_id = b.category_id and ST_DWithin(a.location, b.location, 10)`);
    expect(pairs.count).toBeGreaterThanOrEqual(DUPLICATE_PAIRS);
    expect(await one('select last_value from asset_number_sequence')).toEqual({ last_value: 500 });
    expect(
      (await database.migrator.query('select username, role from users order by 1')).rows
    ).toEqual([
      { username: 'demo.admin', role: 'admin' },
      { username: 'demo.viewer', role: 'viewer' },
    ]);
    expect(await one('select password_hash from users limit 1')).toEqual({
      password_hash: expect.stringMatching(/^\$argon2id\$/),
    });
  });

  it('TC-109 gives the same data for the same seed and works beside the bootstrap Admin', async () => {
    await bootstrap(database.migrator, {
      username: 'boss',
      password: 'Bootstrap12345',
      env: 'test',
    });
    const now = new Date();
    const digest = `select md5(string_agg(name || status || ST_AsText(location), ',' order by number))
                    as md5 from assets`;
    await seed({ seed: 7, now });
    const first = await one(digest);
    expect((await one('select count(*)::int as n from categories')).n).toBe(3);
    await reset();
    await seed({ seed: 7, now });
    expect(await one(digest)).toEqual(first);
  });

  it('TC-111 reset removes the seeded data only', async () => {
    await bootstrap(database.migrator, {
      username: 'boss',
      password: 'Bootstrap12345',
      env: 'test',
    });
    await seed();
    expect(await reset()).toEqual({
      assets: 500,
      users: 2,
      categories: 0,
      remaining: 0,
      imageKeys: [],
    });
    expect(
      await one(`select (select count(*)::int from users) as users,
                        (select count(*)::int from categories) as categories,
                        (select last_value from asset_number_sequence) as last_value`)
    ).toEqual({ users: 1, categories: 3, last_value: 0 });
  });

  it('TC-111 reset keeps an asset made during the demo and what it refers to', async () => {
    await seed();
    await database.migrator.query(`
      insert into assets (number, name, name_norm, category_id, status, location, created_by, updated_by)
      select 'GA-00000501', 'Mine', 'mine', category_id, 'good', location, created_by, created_by
      from assets limit 1`);
    await database.migrator.query('update asset_number_sequence set last_value = 501');
    expect(await reset()).toMatchObject({ assets: 500, users: 1, categories: 2, remaining: 1 });
    expect(await one('select number from assets')).toEqual({ number: 'GA-00000501' });
    expect(await one('select last_value from asset_number_sequence')).toEqual({ last_value: 501 });
  });

  it('TC-109 refuses a database that is already in use', async () => {
    await seed();
    await expect(seed()).rejects.toThrow(/already has 500 assets/);
    await reset();
    const { adminId } = await bootstrap(database.migrator, {
      username: 'boss',
      password: 'Bootstrap12345',
      env: 'test',
    });
    await database.migrator.query(
      `insert into users (name, username, password_hash, created_by) values ('A', 'made.here', 'x', $1)`,
      [adminId]
    );
    await expect(seed()).rejects.toThrow(/already has user accounts/);
  });

  it('TC-112 TC-126 TC-131 refuses production and an unstated environment', async () => {
    for (const env of ['production', 'staging', '', undefined]) {
      await expect(seed({ env })).rejects.toThrow(/APP_ENV/);
      await expect(resetDemo(database.migrator, { env })).rejects.toThrow(/APP_ENV/);
    }
    expect((await one('select count(*)::int as n from users')).n).toBe(0);
  });
});
