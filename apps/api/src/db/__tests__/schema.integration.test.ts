import { cp, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import argon2 from 'argon2';
import { Pool, type PoolClient } from 'pg';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { config } from '../../config.js';
import { nextAssetNumber } from '../asset-number.js';
import { bootstrap } from '../bootstrap.js';
import { defaultMigrationsDir, resetSchema, runMigrations } from '../migrator.js';
import {
  dropDatabaseIfExists,
  ensureExtensions,
  ensureRolesAndDatabase,
  withDatabase,
} from '../roles.js';

const DATABASE = `geo_assets_test_${process.pid}`;
const ADMIN = { username: 'Admin.User', password: 'Integration1Test', env: 'test' };
const MIGRATIONS = ['0001_schema.sql', '0002_settings.sql', '0003_privileges.sql'];

function roleUrl(role: string, password: string): string {
  const url = new URL(withDatabase(config.databaseAdminUrl, DATABASE));
  url.username = role;
  url.password = encodeURIComponent(password);
  return url.toString();
}

describe('TASK-002 database schema, migrations and bootstrap', () => {
  let server: Pool;
  let migrator: Pool;
  let app: Pool;
  let adminId: string;
  let categoryId: string;

  async function insertAsset(client: Pool | PoolClient, number: string): Promise<string> {
    const result = await client.query<{ id: string }>(
      `insert into assets
         (number, name, name_norm, category_id, status, location, created_by, updated_by)
       values ($1, 'Pole', 'pole', $2, 'good',
               ST_SetSRID(ST_MakePoint(46.6753, 24.7136), 4326)::geography, $3, $3)
       returning id`,
      [number, categoryId, adminId]
    );
    return result.rows[0].id;
  }

  beforeAll(async () => {
    server = new Pool({ connectionString: config.databaseAdminUrl });
    await ensureRolesAndDatabase(server, {
      migratorPassword: config.pgMigratorPassword,
      appPassword: config.pgAppPassword,
      databaseName: DATABASE,
    });
    const targetAdmin = new Pool({
      connectionString: withDatabase(config.databaseAdminUrl, DATABASE),
    });
    await ensureExtensions(targetAdmin);
    await targetAdmin.end();
    migrator = new Pool({ connectionString: roleUrl('ga_migrator', config.pgMigratorPassword) });
    app = new Pool({ connectionString: roleUrl('ga_app', config.pgAppPassword) });
  });

  beforeEach(async () => {
    await resetSchema(migrator);
    await runMigrations(migrator);
    adminId = (await bootstrap(migrator, ADMIN)).adminId;
    categoryId = (await app.query<{ id: string }>('select id from categories limit 1')).rows[0].id;
  });

  afterAll(async () => {
    await app?.end();
    await migrator?.end();
    await dropDatabaseIfExists(server, DATABASE);
    await server.end();
  });

  describe('migration runner', () => {
    it('applies every file once and is a no-op when re-run', async () => {
      await resetSchema(migrator);
      expect(await runMigrations(migrator)).toEqual(MIGRATIONS);
      expect(await runMigrations(migrator)).toEqual([]);
    });

    it('ignores line-ending changes but rejects an edited applied file', async () => {
      const dir = await mkdtemp(path.join(tmpdir(), 'ga-migrations-'));
      try {
        await cp(defaultMigrationsDir(), dir, { recursive: true });
        const file = path.join(dir, '0002_settings.sql');
        const lf = (await readFile(file, 'utf8')).replace(/\r\n/g, '\n');
        await writeFile(file, lf.replace(/\n/g, '\r\n'));
        expect(await runMigrations(migrator, { migrationsDir: dir })).toEqual([]);
        await writeFile(file, `${lf}-- edited\n`);
        await expect(runMigrations(migrator, { migrationsDir: dir })).rejects.toThrow(/checksum/);
      } finally {
        await rm(dir, { recursive: true, force: true });
      }
    });

    it('rolls back a failing migration completely', async () => {
      const dir = await mkdtemp(path.join(tmpdir(), 'ga-migrations-'));
      try {
        await cp(defaultMigrationsDir(), dir, { recursive: true });
        await writeFile(
          path.join(dir, '0004_bad.sql'),
          'create table half_done (id int); select 1/0;'
        );
        await expect(runMigrations(migrator, { migrationsDir: dir })).rejects.toThrow(/0004_bad/);
        const left = await migrator.query("select to_regclass('half_done') as t");
        expect(left.rows[0].t).toBeNull();
      } finally {
        await rm(dir, { recursive: true, force: true });
      }
    });
  });

  describe('schema scope', () => {
    it('TC-126 contains only the approved tables and no out-of-scope columns', async () => {
      const tables = await migrator.query<{ name: string }>(
        `select c.relname as name from pg_class c
          where c.relnamespace = 'public'::regnamespace and c.relkind in ('r', 'v')
            and pg_get_userbyid(c.relowner) = 'ga_migrator' order by 1`
      );
      expect(tables.rows.map((row) => row.name)).toEqual([
        'asset_number_sequence',
        'assets',
        'assets_visible',
        'categories',
        'schema_migrations',
        'sessions',
        'settings',
        'uploads',
        'users',
      ]);
      const forbidden = await migrator.query(
        `select table_name, column_name from information_schema.columns
          where table_name in ('users', 'categories', 'assets')
            and column_name ~ '(email|phone|entity|parent|must_change|code$)'`
      );
      expect(forbidden.rows).toEqual([]);
    });

    it('TC-133 seeds the default settings', async () => {
      const result = await app.query<{ key: string; value: unknown }>(
        'select key, value from settings'
      );
      const settings = Object.fromEntries(result.rows.map((row) => [row.key, row.value]));
      expect(Object.keys(settings)).toHaveLength(12);
      expect(settings).toMatchObject({
        nearby_radius_m: 10,
        name_max_length: 100,
        notes_max_length: 1000,
        image_max_bytes: 5242880,
        session_idle_minutes: 30,
        session_absolute_minutes: 720,
        lock_after_failures: 5,
        lock_minutes: 15,
        kingdom_bounds: { minLat: 16, maxLat: 32.5, minLng: 34.5, maxLng: 56 },
      });
    });
  });

  describe('constraints', () => {
    it('rejects duplicate and non-normalised usernames', async () => {
      const insert = "insert into users (name, username, password_hash) values ('X', $1, 'h')";
      await expect(app.query(insert, ['admin.user'])).rejects.toMatchObject({ code: '23505' });
      await expect(app.query(insert, ['Upper.Case'])).rejects.toMatchObject({ code: '23514' });
    });

    it('rejects duplicate category names per language, ignoring case', async () => {
      const insert = 'insert into categories (name_ar, name_en) values ($1, $2)';
      await expect(app.query(insert, ['جديد', 'LIGHT POLES'])).rejects.toMatchObject({
        constraint: 'categories_name_en_uq',
      });
      await expect(app.query(insert, ['أشجار', 'New'])).rejects.toMatchObject({
        constraint: 'categories_name_ar_uq',
      });
    });

    it('requires a location and a complete image key pair', async () => {
      const id = await insertAsset(app, 'GA-00000001');
      await expect(
        app.query('update assets set location = null where id = $1', [id])
      ).rejects.toMatchObject({ code: '23502' });
      await expect(
        app.query("update assets set image_key = 'only-one' where id = $1", [id])
      ).rejects.toMatchObject({ code: '23514' });
    });

    it('hides archived assets but keeps their number and category reserved', async () => {
      const id = await insertAsset(app, 'GA-00000001');
      await expect(
        app.query('update assets set archived_at = now() where id = $1', [id])
      ).rejects.toMatchObject({ code: '23514' });
      await app.query('update assets set archived_at = now(), archived_by = $2 where id = $1', [
        id,
        adminId,
      ]);
      expect((await app.query('select 1 from assets_visible')).rowCount).toBe(0);
      await expect(insertAsset(app, 'GA-00000001')).rejects.toMatchObject({ code: '23505' });
      await expect(
        app.query('delete from categories where id = $1', [categoryId])
      ).rejects.toMatchObject({ code: '23503' });
    });
  });

  describe('runtime role', () => {
    it('cannot delete assets or users, or change the schema', async () => {
      for (const sql of ['delete from assets', 'delete from users', 'create table x (id int)']) {
        await expect(app.query(sql)).rejects.toMatchObject({ code: '42501' });
      }
    });

    it('can delete an unreferenced category', async () => {
      const result = await app.query('delete from categories where id = $1', [categoryId]);
      expect(result.rowCount).toBe(1);
    });
  });

  describe('asset number sequence', () => {
    async function register(commit: boolean): Promise<string> {
      const client = await app.connect();
      try {
        await client.query('begin');
        const number = await nextAssetNumber(client);
        await insertAsset(client, number);
        await client.query(commit ? 'commit' : 'rollback');
        return number;
      } finally {
        client.release();
      }
    }

    it('does not consume a number when the transaction rolls back', async () => {
      expect(await register(true)).toBe('GA-00000001');
      expect(await register(false)).toBe('GA-00000002');
      expect(await register(true)).toBe('GA-00000002');
    });

    it('stays unique and gapless under concurrent inserts', async () => {
      const numbers = await Promise.all(Array.from({ length: 30 }, () => register(true)));
      expect([...numbers].sort()).toEqual(
        Array.from({ length: 30 }, (_, i) => `GA-${String(i + 1).padStart(8, '0')}`)
      );
    });
  });

  describe('bootstrap', () => {
    it('creates one Admin with an Argon2id hash and three categories, once', async () => {
      const again = await bootstrap(migrator, ADMIN);
      expect(again).toEqual({ adminId, adminCreated: false, categoriesCreated: 0 });
      const users = await app.query('select username, role, state, password_hash from users');
      expect(users.rows).toHaveLength(1);
      expect(users.rows[0]).toMatchObject({
        username: 'admin.user',
        role: 'admin',
        state: 'active',
      });
      expect(users.rows[0].password_hash).toMatch(/^\$argon2id\$v=19\$m=19456,t=2,p=1\$/);
      expect(await argon2.verify(users.rows[0].password_hash, ADMIN.password)).toBe(true);
      expect((await app.query('select 1 from categories')).rowCount).toBe(3);
    });

    it('TC-126 refuses production, a missing password and a weak password', async () => {
      await expect(bootstrap(migrator, { ...ADMIN, env: 'production' })).rejects.toThrow(
        /refusing/
      );
      await expect(bootstrap(migrator, { ...ADMIN, password: '' })).rejects.toThrow(/required/);
      await expect(bootstrap(migrator, { ...ADMIN, password: 'short1' })).rejects.toThrow();
    });
  });
});
