import type { FastifyInstance } from 'fastify';
import { sql } from 'kysely';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { SessionService } from '../auth/session-service.js';
import { SESSION_COOKIE } from '../auth/web-transport.js';
import { systemClock } from '../clock.js';
import { createTestDatabase, type TestDatabase } from '../db/__tests__/test-database.js';
import { resetSchema, runMigrations } from '../db/migrator.js';
import { buildApp } from '../index.js';
import { testConfig } from './test-config.js';

const MISSING_ID = '7b0c1c5e-3f0e-4c55-9b53-0d6c1c0f7a11';

type Session = { cookie: string; 'x-csrf-token': string };
type State = 'active' | 'inactive';
interface CategoryDto {
  id: string;
  nameAr: string;
  nameEn: string;
  state: State;
  assetCount: number;
  createdAt: string;
  updatedAt: string;
}
const CATEGORY_KEYS = [
  'assetCount',
  'createdAt',
  'id',
  'nameAr',
  'nameEn',
  'state',
  'updatedAt',
];

describe('TASK-007 categories API', () => {
  let database: TestDatabase;
  let app: FastifyInstance;
  let output: string;
  let ids: { admin: string; viewer: string };
  let admin: Session;
  let viewer: Session;
  let assetSerial = 0;

  beforeAll(async () => {
    database = await createTestDatabase('categories');
  });

  beforeEach(async () => {
    await resetSchema(database.migrator);
    await runMigrations(database.migrator);
    output = '';
    assetSerial = 0;
    app = await buildApp({
      config: { ...testConfig, logLevel: 'info', perIpLoginLimit: 1000 },
      db: database.db,
      logStream: { write: (line) => void (output += line) },
    });
    const add = async (name: string, username: string, role: 'admin' | 'viewer') =>
      (
        await database.db
          .insertInto('users')
          .values({ name, username, role, password_hash: 'unused' })
          .returning('id')
          .executeTakeFirstOrThrow()
      ).id;
    ids = {
      admin: await add('Amal', 'amal', 'admin'),
      viewer: await add('Sara', 'sara.one', 'viewer'),
    };
    admin = await session(ids.admin);
    viewer = await session(ids.viewer);
  });

  afterEach(() => app.close());
  afterAll(() => database?.drop());

  async function session(userId: string): Promise<Session> {
    const sessions = new SessionService(database.db, app.settings, systemClock);
    const token = await sessions.createSession(userId);
    const user = await sessions.resolveRequestUser(token);
    return { cookie: `${SESSION_COOKIE}=${token}`, 'x-csrf-token': user?.csrfToken ?? '' };
  }

  const send = (
    method: 'GET' | 'POST' | 'PATCH' | 'DELETE',
    path: string,
    payload?: object,
    headers?: Session
  ) =>
    app.inject({
      method,
      url: `/api/v1${path}`,
      ...(headers && { headers }),
      ...(payload && { payload }),
    });

  const create = async (nameAr: string, nameEn: string): Promise<CategoryDto> => {
    const res = await send('POST', '/categories', { nameAr, nameEn }, admin);
    expect(res.statusCode).toBe(201);
    return res.json() as CategoryDto;
  };

  const row = (id: string) =>
    database.db.selectFrom('categories').selectAll().where('id', '=', id).executeTakeFirst();

  const insertAsset = async (categoryId: string, archived = false) => {
    assetSerial += 1;
    const { id } = await database.db
      .insertInto('assets')
      .values({
        number: `GA-${String(assetSerial).padStart(8, '0')}`,
        name: `Asset ${assetSerial}`,
        name_norm: `asset ${assetSerial}`,
        category_id: categoryId,
        status: 'good',
        location: sql`ST_SetSRID(ST_MakePoint(46.6753, 24.7136), 4326)::geography`,
        created_by: ids.admin,
        updated_by: ids.admin,
        ...(archived && { archived_at: new Date(), archived_by: ids.admin }),
      })
      .returning('id')
      .executeTakeFirstOrThrow();
    return id;
  };

  const securityEvents = () =>
    output
      .split('\n')
      .filter(Boolean)
      .map((line) => JSON.parse(line))
      .filter((line) => line.event === 'security');

  describe('create', () => {
    it('TC-019 creates an active bilingual category available to Admin and Viewer', async () => {
      const res = await send(
        'POST',
        '/categories',
        { nameAr: 'أعمدة الإنارة', nameEn: 'Light poles' },
        admin
      );
      expect(res.statusCode).toBe(201);
      const created = res.json() as CategoryDto;
      expect(Object.keys(created).sort()).toEqual(CATEGORY_KEYS);
      expect(created).toEqual({
        id: expect.any(String),
        nameAr: 'أعمدة الإنارة',
        nameEn: 'Light poles',
        state: 'active',
        assetCount: 0,
        createdAt: expect.stringMatching(/Z$/),
        updatedAt: expect.stringMatching(/Z$/),
      });
      expect(await row(created.id)).toMatchObject({
        name_ar: 'أعمدة الإنارة',
        name_en: 'Light poles',
        state: 'active',
        created_by: ids.admin,
        updated_by: ids.admin,
      });

      for (const headers of [admin, viewer]) {
        const list = await send('GET', '/categories', undefined, headers);
        expect(list.statusCode).toBe(200);
        expect(list.json()).toEqual([created]);
      }
    });

    it('trims the ends, keeps inner text and case, and checks 80 characters after trim', async () => {
      const trimmed = await create('  أعمدة   الإنارة  ', '  Light   Poles  ');
      expect(trimmed).toMatchObject({
        nameAr: 'أعمدة   الإنارة',
        nameEn: 'Light   Poles',
      });

      const maxAr = 'أ'.repeat(80);
      const maxEn = 'B'.repeat(80);
      const atLimit = await create(` ${maxAr} `, ` ${maxEn} `);
      expect(atLimit).toMatchObject({ nameAr: maxAr, nameEn: maxEn });

      for (const payload of [
        { nameAr: 'أ'.repeat(81), nameEn: 'Ok' },
        { nameAr: 'Ok', nameEn: 'b'.repeat(81) },
        { nameAr: '   ', nameEn: 'Ok' },
        { nameAr: 'Ok', nameEn: '\t\n' },
        { nameEn: 'Ok' },
        { nameAr: 'Ok' },
        { nameAr: 5, nameEn: 'Ok' },
      ]) {
        const res = await send('POST', '/categories', payload, admin);
        expect(res.statusCode, JSON.stringify(payload)).toBe(422);
        expect(res.json()).toMatchObject({ status: 422, code: 'VALIDATION_ERROR' });
        expect(res.json().fields).toBeTypeOf('object');
      }
      expect((await send('GET', '/categories', undefined, admin)).json()).toHaveLength(2);
    });

    it('accepts no out-of-contract fields: no code, parent, attributes or stamps', async () => {
      const res = await send(
        'POST',
        '/categories',
        {
          nameAr: 'أشجار',
          nameEn: 'Trees',
          code: 'TR',
          parentId: MISSING_ID,
          state: 'inactive',
          assetCount: 99,
          createdAt: '2020-01-01T00:00:00.000Z',
          createdBy: MISSING_ID,
          customAttributes: { color: 'green' },
        },
        admin
      );
      expect(res.statusCode).toBe(201);
      const created = res.json() as CategoryDto;
      expect(Object.keys(created).sort()).toEqual(CATEGORY_KEYS);
      expect(created).toMatchObject({ state: 'active', assetCount: 0 });
      expect(Date.parse(created.createdAt)).toBeGreaterThan(Date.parse('2020-06-01T00:00:00.000Z'));
      // The physical table only has the approved category columns.
      const { rows } = await database.app.query<{ column_name: string }>(
        `select column_name from information_schema.columns
         where table_schema = 'public' and table_name = 'categories' order by ordinal_position`
      );
      expect(rows.map(({ column_name }) => column_name)).toEqual([
        'id',
        'name_ar',
        'name_en',
        'state',
        'created_at',
        'created_by',
        'updated_at',
        'updated_by',
      ]);
    });

    it('answers 400, not 500, to text the database cannot store', async () => {
      const res = await send('POST', '/categories', { nameAr: 'a\u0000b', nameEn: 'Ok' }, admin);
      expect(res.statusCode).toBe(400);
      expect(res.json()).toMatchObject({ status: 400, code: 'BAD_REQUEST' });
    });
  });

  describe('duplicate names', () => {
    it('TC-020 rejects duplicates per language, case-insensitively, naming the field', async () => {
      const first = await create('أعمدة الإنارة', 'Light poles');

      const duplicateAr = await send(
        'POST',
        '/categories',
        { nameAr: '  أعمدة الإنارة  ', nameEn: 'Other' },
        admin
      );
      expect(duplicateAr.statusCode).toBe(409);
      expect(duplicateAr.json()).toMatchObject({
        status: 409,
        code: 'DUPLICATE_NAME_AR',
        fields: { nameAr: 'DUPLICATE_NAME_AR' },
      });

      const duplicateEn = await send(
        'POST',
        '/categories',
        { nameAr: 'تصنيف آخر', nameEn: 'LIGHT POLES' },
        admin
      );
      expect(duplicateEn.statusCode).toBe(409);
      expect(duplicateEn.json()).toMatchObject({
        status: 409,
        code: 'DUPLICATE_NAME_EN',
        fields: { nameEn: 'DUPLICATE_NAME_EN' },
      });

      const listed = (await send('GET', '/categories', undefined, admin)).json();
      expect(listed.map((category: CategoryDto) => category.id)).toEqual([first.id]);
    });

    it('TC-020 lets only one of two simultaneous duplicate creates succeed', async () => {
      const payload = { nameAr: 'أشجار', nameEn: 'Trees' };
      const results = await Promise.all([
        send('POST', '/categories', payload, admin),
        send('POST', '/categories', payload, admin),
      ]);
      expect(results.map((res) => res.statusCode).sort()).toEqual([201, 409]);
      expect((await send('GET', '/categories', undefined, admin)).json()).toHaveLength(1);
    });
  });

  describe('update', () => {
    it('TC-021 edits Arabic and English names and reports who changed them', async () => {
      const created = await create('أعمدة', 'Poles');

      const res = await send(
        'PATCH',
        `/categories/${created.id}`,
        { nameAr: 'أعمدة الإنارة', nameEn: 'Light poles', code: 'LP', parentId: null },
        admin
      );
      expect(res.statusCode).toBe(200);
      const updated = res.json() as CategoryDto;
      expect(Object.keys(updated).sort()).toEqual(CATEGORY_KEYS);
      expect(updated).toMatchObject({
        id: created.id,
        nameAr: 'أعمدة الإنارة',
        nameEn: 'Light poles',
        state: 'active',
        assetCount: 0,
        createdAt: created.createdAt,
      });
      expect(Date.parse(updated.updatedAt)).toBeGreaterThanOrEqual(Date.parse(created.createdAt));
      expect(await row(created.id)).toMatchObject({
        name_ar: 'أعمدة الإنارة',
        name_en: 'Light poles',
        updated_by: ids.admin,
      });

      // Changing only one language leaves the other unchanged; changing only letter case of
      // the category's own name is allowed and keeps the entered case.
      const single = await send(
        'PATCH',
        `/categories/${created.id}`,
        { nameEn: 'LIGHT POLES' },
        admin
      );
      expect(single.statusCode).toBe(200);
      expect(single.json()).toMatchObject({ nameAr: 'أعمدة الإنارة', nameEn: 'LIGHT POLES' });

      const noCode = await send('PATCH', `/categories/${created.id}`, { code: 'X' }, admin);
      expect(noCode.statusCode).toBe(422);
      expect(await row(created.id)).toMatchObject({ name_en: 'LIGHT POLES' });
    });

    it('TC-020 rejects updating onto another category name and rolls nothing back partially', async () => {
      const first = await create('أعمدة', 'Poles');
      const second = await create('أشجار', 'Trees');

      const dupAr = await send(
        'PATCH',
        `/categories/${second.id}`,
        { nameAr: 'أعمدة', nameEn: 'Shrubs' },
        admin
      );
      expect(dupAr.statusCode).toBe(409);
      expect(dupAr.json()).toMatchObject({
        status: 409,
        code: 'DUPLICATE_NAME_AR',
        fields: { nameAr: 'DUPLICATE_NAME_AR' },
      });

      const dupEn = await send(
        'PATCH',
        `/categories/${second.id}`,
        { nameAr: 'شجيرات', nameEn: 'poles' },
        admin
      );
      expect(dupEn.statusCode).toBe(409);
      expect(dupEn.json()).toMatchObject({
        status: 409,
        code: 'DUPLICATE_NAME_EN',
        fields: { nameEn: 'DUPLICATE_NAME_EN' },
      });

      expect(await row(second.id)).toMatchObject({
        name_ar: 'أشجار',
        name_en: 'Trees',
      });
      expect(await row(first.id)).toMatchObject({ name_ar: 'أعمدة', name_en: 'Poles' });
    });

    it('validates the patch, the path id and existence', async () => {
      const created = await create('أعمدة', 'Poles');

      expect((await send('PATCH', `/categories/${created.id}`, {}, admin)).statusCode).toBe(422);
      expect(
        (await send('PATCH', `/categories/${created.id}`, { state: 'archived' }, admin)).statusCode
      ).toBe(422);
      expect((await send('PATCH', `/categories/${created.id}`, { nameAr: '  ' }, admin)).statusCode).toBe(
        422
      );
      expect((await send('PATCH', '/categories/1', { nameAr: 'x' }, admin)).statusCode).toBe(422);
      const missing = await send('PATCH', `/categories/${MISSING_ID}`, { nameAr: 'x' }, admin);
      expect(missing.statusCode).toBe(404);
      expect(missing.json()).toMatchObject({ status: 404, code: 'NOT_FOUND' });
    });
  });

  describe('list', () => {
    it('returns all categories in a stable order with computed counts', async () => {
      const zeta = await create('ز', 'zeta');
      const alpha = await create('أ', 'Alpha');
      const middle = await create('م', 'middle');
      const archivedOnly = await create('مؤرشفة', 'Old items');
      await insertAsset(zeta.id);
      await insertAsset(zeta.id, true);
      await insertAsset(archivedOnly.id, true);
      await send('PATCH', `/categories/${archivedOnly.id}`, { state: 'inactive' }, admin);

      const res = await send('GET', '/categories', undefined, viewer);
      expect(res.statusCode).toBe(200);
      const list = res.json() as CategoryDto[];
      expect(list.map((category) => category.nameEn)).toEqual([
        'Alpha',
        'middle',
        'Old items',
        'zeta',
      ]);
      for (const category of list) expect(Object.keys(category).sort()).toEqual(CATEGORY_KEYS);
      expect(list.find((category) => category.id === alpha.id)?.assetCount).toBe(0);
      expect(list.find((category) => category.id === zeta.id)?.assetCount).toBe(2);
      expect(list.find((category) => category.id === middle.id)?.assetCount).toBe(0);
      expect(list.find((category) => category.id === archivedOnly.id)).toMatchObject({
        state: 'inactive',
        assetCount: 1,
      });
      // Repeating the request returns the same order.
      expect((await send('GET', '/categories', undefined, admin)).json()).toEqual(list);
    });
  });

  describe('delete', () => {
    it('TC-022 deletes an unused category and logs category_delete', async () => {
      const created = await create('تصنيف مؤقت', 'Temporary');
      const res = await send('DELETE', `/categories/${created.id}`, undefined, admin);
      expect(res.statusCode).toBe(204);
      expect(res.body).toBe('');
      expect(await row(created.id)).toBeUndefined();
      expect((await send('GET', '/categories', undefined, admin)).json()).toEqual([]);

      expect(securityEvents()).toEqual([
        expect.objectContaining({
          type: 'category_delete',
          actorId: ids.admin,
          targetId: created.id,
        }),
      ]);
      expect(output).not.toContain('Temporary');
      expect(output).not.toContain('تصنيف مؤقت');

      const again = await send('DELETE', `/categories/${created.id}`, undefined, admin);
      expect(again.statusCode).toBe(404);
      expect(again.json()).toMatchObject({ status: 404, code: 'NOT_FOUND' });
    });

    it('TC-023 refuses deletion of a category used by an active asset, deactivation succeeds', async () => {
      const created = await create('أعمدة', 'Poles');
      await insertAsset(created.id);

      const blocked = await send('DELETE', `/categories/${created.id}`, undefined, admin);
      expect(blocked.statusCode).toBe(409);
      expect(blocked.json()).toMatchObject({ status: 409, code: 'CATEGORY_IN_USE' });
      expect(await row(created.id)).toBeDefined();

      const deactivated = await send(
        'PATCH',
        `/categories/${created.id}`,
        { state: 'inactive' },
        admin
      );
      expect(deactivated.statusCode).toBe(200);
      expect(deactivated.json()).toMatchObject({ state: 'inactive', assetCount: 1 });

      const stillBlocked = await send('DELETE', `/categories/${created.id}`, undefined, admin);
      expect(stillBlocked.statusCode).toBe(409);
      expect(stillBlocked.json()).toMatchObject({ code: 'CATEGORY_IN_USE' });
      expect(await row(created.id)).toBeDefined();

      const listed = (await send('GET', '/categories', undefined, admin)).json();
      expect(listed).toEqual([
        expect.objectContaining({ id: created.id, state: 'inactive', assetCount: 1 }),
      ]);
      expect(securityEvents()).toEqual([]);
    });

    it('TC-138 TC-023 refuses deletion when only an archived asset uses the category', async () => {
      const created = await create('أشجار', 'Trees');
      await insertAsset(created.id, true);

      const listed = (await send('GET', '/categories', undefined, admin)).json();
      expect(listed).toEqual([expect.objectContaining({ id: created.id, assetCount: 1 })]);

      const blocked = await send('DELETE', `/categories/${created.id}`, undefined, admin);
      expect(blocked.statusCode).toBe(409);
      expect(blocked.json()).toMatchObject({ status: 409, code: 'CATEGORY_IN_USE' });
      expect(await row(created.id)).toBeDefined();

      const reactivated = await send(
        'PATCH',
        `/categories/${created.id}`,
        { state: 'active' },
        admin
      );
      expect(reactivated.statusCode).toBe(200);
      expect(reactivated.json()).toMatchObject({ state: 'active', assetCount: 1 });
    });

    it('relies on the FK on delete restrict as the database backstop', async () => {
      const created = await create('أعمدة', 'Poles');
      await insertAsset(created.id, true);
      await expect(
        database.app.query('delete from categories where id = $1', [created.id])
      ).rejects.toMatchObject({ code: '23503' });
      expect(await row(created.id)).toBeDefined();
    });

    it('validates the path id and reports missing categories', async () => {
      expect((await send('DELETE', '/categories/1', undefined, admin)).statusCode).toBe(422);
      const missing = await send('DELETE', `/categories/${MISSING_ID}`, undefined, admin);
      expect(missing.statusCode).toBe(404);
      expect(missing.json()).toMatchObject({ status: 404, code: 'NOT_FOUND' });
      expect(securityEvents()).toEqual([]);
    });
  });

  describe('authorisation', () => {
    it('requires a signed-in user on every category operation', async () => {
      const created = await create('أعمدة', 'Poles');
      for (const [method, path, payload] of [
        ['GET', '/categories', undefined],
        ['POST', '/categories', { nameAr: 'أ', nameEn: 'A' }],
        ['PATCH', `/categories/${created.id}`, { nameAr: 'ب' }],
        ['DELETE', `/categories/${created.id}`, undefined],
      ] as const) {
        const res = await send(method, path, payload);
        expect(res.statusCode, `${method} ${path}`).toBe(401);
        expect(res.json()).toMatchObject({ code: 'UNAUTHENTICATED' });
      }
      expect(await row(created.id)).toMatchObject({ name_ar: 'أعمدة' });
    });

    it('lets the Viewer read but refuses category writes', async () => {
      const created = await create('أعمدة', 'Poles');
      expect((await send('GET', '/categories', undefined, viewer)).statusCode).toBe(200);

      for (const [method, path, payload] of [
        ['POST', '/categories', { nameAr: 'أشجار', nameEn: 'Trees' }],
        ['PATCH', `/categories/${created.id}`, { nameAr: 'أشجار' }],
        ['DELETE', `/categories/${created.id}`, undefined],
      ] as const) {
        const res = await send(method, path, payload, viewer);
        expect(res.statusCode, `${method} ${path}`).toBe(403);
        expect(res.json()).toMatchObject({ status: 403, code: 'FORBIDDEN' });
      }
      expect(await row(created.id)).toMatchObject({ name_ar: 'أعمدة' });
      expect((await send('GET', '/categories', undefined, admin)).json()).toHaveLength(1);
    });

    it('requires the CSRF token on category writes', async () => {
      const created = await create('أعمدة', 'Poles');
      const cookieOnly = { cookie: admin.cookie };
      for (const [method, path, payload] of [
        ['POST', '/categories', { nameAr: 'أشجار', nameEn: 'Trees' }],
        ['PATCH', `/categories/${created.id}`, { nameAr: 'أشجار' }],
        ['DELETE', `/categories/${created.id}`, undefined],
      ] as const) {
        const res = await send(method, path, payload, cookieOnly as Session);
        expect(res.statusCode, `${method} ${path}`).toBe(403);
        expect(res.json()).toMatchObject({ status: 403, code: 'INVALID_CSRF_TOKEN' });
      }
      expect(await row(created.id)).toMatchObject({ name_ar: 'أعمدة' });
    });
  });
});
