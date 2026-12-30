import type { FastifyInstance } from 'fastify';
import { sql } from 'kysely';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  assetNumber,
  normaliseSearchText,
  type AssetPageDto,
  type AssetStatusType,
  type DashboardDto,
  type MapResultDto,
  type NearbyResultDto,
} from '@geo-assets/shared';
import { SessionService } from '../auth/session-service.js';
import { SESSION_COOKIE } from '../auth/web-transport.js';
import { loadConfig } from '../config.js';
import { createTestDatabase, type TestDatabase } from '../db/__tests__/test-database.js';
import { resetSchema, runMigrations } from '../db/migrator.js';
import { buildApp } from '../index.js';
import { MemoryStorage } from '../storage/memory.js';
import { testConfig } from './test-config.js';

type Headers = Record<string, string>;

const NOW = new Date('2026-12-29T09:00:00.000Z');
const ORIGIN = { lat: 24.7136, lng: 46.6753 };

describe('Asset reads and archive API', () => {
  let database: TestDatabase;
  let app: FastifyInstance;
  let output: string;
  let admin: Headers;
  let viewer: Headers;
  let adminId: string;
  let poles: string;
  let trees: string;
  let lastNumber: number;

  beforeAll(async () => {
    database = await createTestDatabase('asset-reads');
  });

  beforeEach(async () => {
    output = '';
    lastNumber = 0;
    await resetSchema(database.migrator);
    await runMigrations(database.migrator);
    app = await start();
    const user = async (username: string, role: 'admin' | 'viewer') => {
      const { id } = await database.db
        .insertInto('users')
        .values({ name: username, username, role, password_hash: 'unused' })
        .returning('id')
        .executeTakeFirstOrThrow();
      const sessions = new SessionService(database.db, app.settings, () => NOW);
      const token = await sessions.createSession(id);
      const csrf = (await sessions.resolveRequestUser(token))?.csrfToken ?? '';
      return { id, headers: { cookie: `${SESSION_COOKIE}=${token}`, 'x-csrf-token': csrf } };
    };
    ({ id: adminId, headers: admin } = await user('amal', 'admin'));
    ({ headers: viewer } = await user('sara', 'viewer'));
    poles = await category('أعمدة الإنارة', 'Light poles');
    trees = await category('أشجار', 'Trees');
  });

  afterEach(async () => {
    await app?.close();
  });

  afterAll(async () => {
    await database?.drop();
  });

  const start = (map = testConfig.map) =>
    buildApp({
      config: { ...testConfig, logLevel: 'info', map },
      db: database.db,
      storage: new MemoryStorage(),
      now: () => NOW,
      logStream: { write: (line) => void (output += line) },
    });

  async function category(nameAr: string, nameEn: string, state: 'active' | 'inactive' = 'active') {
    const { id } = await database.db
      .insertInto('categories')
      .values({ name_ar: nameAr, name_en: nameEn, state })
      .returning('id')
      .executeTakeFirstOrThrow();
    return id;
  }

  /** Inserts directly, so that tests control dates, archiving and exact positions. */
  async function asset(
    values: {
      name?: string;
      notes?: string;
      categoryId?: string;
      status?: AssetStatusType;
      registeredAt?: string;
      /** Metres from ORIGIN, placed by PostGIS itself: to the east unless `bearing` says else. */
      east?: number;
      bearing?: number;
      archived?: boolean;
    } = {}
  ): Promise<string> {
    lastNumber += 1;
    const name = values.name ?? `Asset ${lastNumber}`;
    const { id } = await database.db
      .insertInto('assets')
      .values({
        number: `GA-${String(lastNumber).padStart(8, '0')}`,
        name,
        name_norm: normaliseSearchText(name),
        category_id: values.categoryId ?? poles,
        status: values.status ?? 'good',
        location: sql`ST_Project(ST_SetSRID(ST_MakePoint(${ORIGIN.lng}, ${ORIGIN.lat}), 4326)::geography, ${values.east ?? 0}::float8, radians(${values.bearing ?? 90}::float8))`,
        notes: values.notes ?? null,
        registered_at: new Date(values.registeredAt ?? NOW),
        created_by: adminId,
        updated_by: adminId,
        ...(values.archived && { archived_at: NOW, archived_by: adminId }),
      })
      .returning('id')
      .executeTakeFirstOrThrow();
    return id;
  }

  async function get<T>(url: string, headers = viewer): Promise<T> {
    const res = await app.inject({ url: `/api/v1${url}`, headers });
    expect(res.statusCode, res.body).toBe(200);
    return res.json() as T;
  }
  const failure = async (url: string, headers = viewer) =>
    (await app.inject({ url: `/api/v1${url}`, headers })).statusCode;

  const names = async (query: string, headers = viewer) =>
    (await get<AssetPageDto>(`/assets?${query}`, headers)).items.map((item) => item.name);
  const search = (q: string) => names(`q=${encodeURIComponent(q)}&sort=number_asc`);

  const nearby = (query = '', headers = admin) =>
    get<NearbyResultDto>(
      `/assets/nearby?lat=${ORIGIN.lat}&lng=${ORIGIN.lng}&categoryId=${poles}${query}`,
      headers
    );

  describe('TASK-012 list', () => {
    it('TC-080 finds by name or number with Arabic and case variants, never by notes', async () => {
      await asset({ name: 'إنارةُ شارع الأمير', notes: 'مضخة' });
      await asset({ name: 'Riyadh POLE 100%', notes: 'pump' });
      await asset({ name: 'مستشفى_1' });

      expect(await search('اناره')).toEqual(['إنارةُ شارع الأمير']);
      expect(await search('الامير')).toEqual(['إنارةُ شارع الأمير']);
      expect(await search('مستشفي')).toEqual(['مستشفى_1']);
      expect(await search('riyadh pole')).toEqual(['Riyadh POLE 100%']);
      expect(await search('ga-00000002')).toEqual(['Riyadh POLE 100%']);
      expect(await search('0003')).toEqual(['مستشفى_1']);
      expect(await search('مضخة')).toEqual([]);
      expect(await search('pump')).toEqual([]);
      expect(await search('  ')).toHaveLength(3);
    });

    it('TC-080 treats wildcards, quotes and bare diacritics as plain text', async () => {
      await asset({ name: '100% done' });
      await asset({ name: 'a_b' });
      await asset({ name: 'other' });
      expect(await search('%')).toEqual(['100% done']);
      expect(await search('_')).toEqual(['a_b']);
      expect(await search("' or 1=1 --")).toEqual([]);
      expect(await search('\\')).toEqual([]);
      expect(await search('\u064B')).toEqual([]);
    });

    it('TC-081 combines search, categories, statuses and dates with AND', async () => {
      await asset({
        name: 'match',
        status: 'needs_maintenance',
        registeredAt: '2026-05-10T10:00Z',
      });
      await asset({ name: 'match status', registeredAt: '2026-05-10T10:00Z' });
      await asset({ name: 'match date', status: 'needs_maintenance' });
      await asset({
        name: 'match category',
        categoryId: trees,
        status: 'needs_maintenance',
        registeredAt: '2026-05-10T10:00Z',
      });
      const dates = 'registeredFrom=2026-05-01&registeredTo=2026-05-31';
      expect(await names(`q=match&categoryId=${poles}&status=needs_maintenance&${dates}`)).toEqual([
        'match',
      ]);
      expect(await names(`categoryId=${poles}&categoryId=${trees}&${dates}`)).toHaveLength(3);
      expect(await names('status=good&status=needs_maintenance')).toHaveLength(4);
    });

    it('TC-081 reads dates as whole days in Riyadh, both ends included', async () => {
      await asset({ name: 'before', registeredAt: '2026-05-09T20:59:59.999Z' });
      await asset({ name: 'first', registeredAt: '2026-05-09T21:00:00.000Z' });
      await asset({ name: 'last', registeredAt: '2026-05-10T20:59:59.999Z' });
      await asset({ name: 'after', registeredAt: '2026-05-10T21:00:00.000Z' });
      const day = 'registeredFrom=2026-05-10&registeredTo=2026-05-10';
      expect(await names(`${day}&sort=number_asc`)).toEqual(['first', 'last']);
    });

    it('TC-086 TC-088 pages newest first with a total, without repeats or gaps', async () => {
      for (let i = 0; i < 30; i += 1) await asset({ name: `n${i}` });
      await asset({ name: 'newest', registeredAt: '2026-12-30T00:00Z' });

      const first = await get<AssetPageDto>('/assets');
      expect(first).toMatchObject({ page: 1, pageSize: 25, total: 31, totalPages: 2 });
      expect(first.items[0].name).toBe('newest');
      const second = await get<AssetPageDto>('/assets?page=2');
      expect(new Set([...first.items, ...second.items].map((item) => item.id)).size).toBe(31);
      expect(await get('/assets?page=9&pageSize=50')).toMatchObject({ items: [], total: 31 });
      expect((await get<AssetPageDto>('/assets?pageSize=100')).items).toHaveLength(31);
    });

    it('TC-087 sorts by every column in both directions', async () => {
      await asset({ name: 'b', categoryId: trees, registeredAt: '2026-01-02T00:00Z' });
      await asset({ name: 'c', status: 'out_of_service', registeredAt: '2026-01-03T00:00Z' });
      await asset({ name: 'A', status: 'needs_maintenance', registeredAt: '2026-01-01T00:00Z' });

      for (const [field, ascending] of [
        ['number', ['b', 'c', 'A']],
        ['name', ['A', 'b', 'c']],
        ['status', ['b', 'A', 'c']],
        ['registeredAt', ['A', 'b', 'c']],
      ] as const) {
        expect(await names(`sort=${field}_asc`), field).toEqual(ascending);
        expect(await names(`sort=${field}_desc`), field).toEqual([...ascending].reverse());
      }
    });

    it('TC-087 sorts categories by their name in the user language', async () => {
      await asset({ name: 'tree', categoryId: trees });
      await asset({ name: 'pole', categoryId: poles });
      const setLang = (lang: 'ar' | 'en') =>
        database.db.updateTable('users').set({ preferred_lang: lang }).execute();
      await setLang('en');
      expect(await names('sort=category_asc')).toEqual(['pole', 'tree']);
      await setLang('ar');
      expect(await names('sort=category_asc')).toEqual(['tree', 'pole']);
    });

    it('TC-044 TC-144 never lists archived assets, on any page or filter', async () => {
      await asset({ name: 'gone', archived: true });
      await asset({ name: 'here', status: 'out_of_service' });
      expect(await names('')).toEqual(['here']);
      expect(await search('gone')).toEqual([]);
      expect(await search('GA-00000001')).toEqual([]);
    });

    it('returns the asset with its category, inactive ones included', async () => {
      const old = await category('قديم', 'Old', 'inactive');
      await asset({ categoryId: old, notes: 'hello' });
      expect((await get<AssetPageDto>('/assets')).items[0]).toMatchObject({
        number: 'GA-00000001',
        category: { id: old, nameAr: 'قديم', nameEn: 'Old', state: 'inactive' },
        location: ORIGIN,
        notes: 'hello',
        hasImage: false,
        version: 1,
      });
    });

    it('refuses invalid parameters', async () => {
      for (const query of [
        'status=broken',
        'categoryId=1',
        'sort=notes_asc',
        'page=0',
        'pageSize=1000',
        'registeredFrom=2026-13-01',
        'registeredFrom=2026-02-02&registeredTo=2026-02-01',
      ]) {
        expect([400, 422], query).toContain(await failure(`/assets?${query}`));
        if (!/sort|page/.test(query)) {
          expect([400, 422], query).toContain(await failure(`/map/assets?${query}`));
        }
      }
    });
  });

  describe('TASK-013 map', () => {
    it('TC-054 TC-057 returns every active asset in the compact form', async () => {
      await asset({ categoryId: trees, status: 'out_of_service' });
      await asset({ archived: true });
      expect(await get('/map/assets')).toEqual({
        count: 1,
        statusOrder: ['good', 'needs_maintenance', 'out_of_service'],
        categories: [{ id: trees, nameAr: 'أشجار', nameEn: 'Trees', state: 'active' }],
        points: [[1, ORIGIN.lng, ORIGIN.lat, 2, 0]],
      });
    });

    it('TC-058 TC-082 returns exactly the assets of the list for the same filter', async () => {
      for (let i = 0; i < 12; i += 1) {
        await asset({
          name: i % 2 ? 'odd' : 'even',
          categoryId: i % 3 ? poles : trees,
          status: i % 4 ? 'good' : 'needs_maintenance',
        });
      }
      for (const query of ['', 'q=odd', `categoryId=${trees}`, `q=even&status=needs_maintenance`]) {
        const map = await get<MapResultDto>(`/map/assets?${query}`);
        const list = await get<AssetPageDto>(`/assets?${query}`);
        expect(map.count).toBe(list.total);
        expect(map.points.map(([number]) => assetNumber(number))).toEqual(
          list.items.map(({ number }) => number).sort()
        );
        for (const [number, , , status, category] of map.points) {
          const item = list.items.find((candidate) => candidate.number === assetNumber(number));
          expect(map.statusOrder[status]).toBe(item?.status);
          expect(map.categories[category].id).toBe(item?.category.id);
        }
      }
    });

    it('is empty when nothing matches', async () => {
      expect(await get('/map/assets?q=none')).toMatchObject({
        count: 0,
        categories: [],
        points: [],
      });
    });
  });

  describe('TASK-014 nearby', () => {
    it('TC-075 includes exactly 10.0 m and leaves out 10.1 m', async () => {
      await asset({ name: '10.1', east: 10.1 });
      await asset({ name: '10.0', east: 10 });
      await asset({ name: '9.9', east: 9.9 });
      const result = await nearby();
      expect(result).toMatchObject({ radiusMeters: 10, count: 2, more: false });
      expect(result.items.map((item) => item.name)).toEqual(['9.9', '10.0']);
      expect(result.items[1].distanceMeters).toBeCloseTo(10, 3);
    });

    it('TC-075 BUG-020 includes 10.0 m in every direction', async () => {
      for (let bearing = 0; bearing < 360; bearing += 5) {
        await asset({ name: `10.0 at ${bearing}`, east: 10, bearing });
        const { items } = await nearby();
        expect(items, `bearing ${bearing}`).toHaveLength(1);
        await database.migrator.query('delete from assets');
      }
    });

    it('TC-072 TC-074 TC-076 compares active assets of the same category only', async () => {
      const id = await asset({ status: 'out_of_service', east: 4 });
      await asset({ categoryId: trees, east: 1 });
      await asset({ archived: true, east: 1 });
      const { items } = await nearby();
      expect(items).toEqual([
        {
          id,
          number: 'GA-00000001',
          name: 'Asset 1',
          categoryId: poles,
          status: 'out_of_service',
          location: { lat: expect.closeTo(ORIGIN.lat, 5), lng: expect.closeTo(46.67534, 5) },
          distanceMeters: expect.closeTo(4, 3),
        },
      ]);
    });

    it('TC-077 leaves out the asset being edited', async () => {
      const id = await asset();
      expect((await nearby(`&excludeId=${id}`)).items).toEqual([]);
    });

    it('TC-072 returns the ten nearest and says when there are more', async () => {
      for (let i = 0; i < 10; i += 1) await asset({ east: i * 0.5 });
      expect(await nearby()).toMatchObject({ count: 10, more: false });
      await asset({ name: 'farthest', east: 9 });
      const result = await nearby();
      expect(result).toMatchObject({ count: 10, more: true });
      expect(result.items.map((item) => item.name)).not.toContain('farthest');
    });

    it('TC-133 follows the configured radius', async () => {
      await asset({ east: 15 });
      expect((await nearby()).count).toBe(0);
      await database.app.query(`update settings set value = '20' where key = 'nearby_radius_m'`);
      await app.close();
      app = await start();
      expect(await nearby()).toMatchObject({ radiusMeters: 20, count: 1 });
    });

    it('is for Admins and needs valid coordinates', async () => {
      const query = (lat: string) => `/assets/nearby?lat=${lat}&lng=46&categoryId=${poles}`;
      expect(await failure(query('24'))).toBe(403);
      for (const lat of ['', 'x', '91']) {
        expect([400, 422]).toContain(await failure(query(lat), admin));
      }
    });
  });

  describe('TASK-015 dashboard', () => {
    it('TC-091 TC-092 TC-093 TC-094 counts active assets and always adds up', async () => {
      const usedOld = await category('قديم', 'Used old', 'inactive');
      await category('غير مستخدم', 'Unused old', 'inactive');
      await asset();
      await asset({ status: 'out_of_service' });
      await asset({ categoryId: usedOld });
      await asset({ archived: true });

      const result = await get<DashboardDto>('/dashboard');
      expect(result).toMatchObject({
        total: 3,
        byStatus: { good: 2, needs_maintenance: 0, out_of_service: 1 },
        generatedAt: NOW.toISOString(),
      });
      const counts = Object.fromEntries(result.byCategory.map((c) => [c.nameEn, c.count]));
      expect(counts).toEqual({ 'Light poles': 2, 'Used old': 1, Trees: 0 });
    });

    it('TC-091 is all zeros for an empty database', async () => {
      await database.migrator.query('delete from categories');
      expect(await get('/dashboard')).toEqual({
        total: 0,
        byStatus: { good: 0, needs_maintenance: 0, out_of_service: 0 },
        byCategory: [],
        generatedAt: NOW.toISOString(),
      });
    });
  });

  describe('TASK-016 client configuration', () => {
    it('TC-054 TC-133 returns limits, bounds and the OpenStreetMap default', async () => {
      expect(await get('/config')).toEqual({
        nearbyRadiusMeters: 10,
        nameMaxLength: 100,
        notesMaxLength: 1000,
        imageMaxBytes: 5242880,
        kingdomBounds: { minLat: 16, maxLat: 32.5, minLng: 34.5, maxLng: 56 },
        map: {
          provider: 'osm',
          styleUrl: '/maps/osm-raster-style.json',
          attribution: '© OpenStreetMap contributors',
        },
      });
    });

    it('TC-133 switches the base map by configuration alone', async () => {
      await app.close();
      app = await start(loadConfig({ MAP_PROVIDER: 'esri-hybrid' }).map);
      expect(await get('/config')).toMatchObject({
        map: {
          provider: 'esri-hybrid',
          styleUrl: '/maps/esri-hybrid-style.json',
          attribution: expect.stringContaining('Esri'),
        },
      });
    });
  });

  describe('TASK-011 archive', () => {
    const archive = (id: string, headers = admin) =>
      app.inject({ method: 'DELETE', url: `/api/v1/assets/${id}`, headers });

    it('TC-042 TC-044 TC-095 removes the asset from every read and keeps its row', async () => {
      const id = await asset();
      expect((await get<DashboardDto>('/dashboard')).total).toBe(1);
      const res = await archive(id);
      expect([res.statusCode, res.body]).toEqual([204, '']);

      for (const headers of [admin, viewer]) {
        expect(await failure(`/assets/${id}`, headers)).toBe(404);
        expect(await failure(`/assets/${id}/image`, headers)).toBe(404);
      }
      expect((await get<AssetPageDto>('/assets')).total).toBe(0);
      expect((await get<MapResultDto>('/map/assets')).count).toBe(0);
      expect((await nearby()).count).toBe(0);
      expect((await get<DashboardDto>('/dashboard')).total).toBe(0);

      const row = await database.db
        .selectFrom('assets')
        .selectAll()
        .where('id', '=', id)
        .executeTakeFirstOrThrow();
      expect(row).toMatchObject({
        number: 'GA-00000001',
        archived_at: NOW,
        archived_by: adminId,
        updated_at: NOW,
        updated_by: adminId,
        version: 2,
      });
    });

    it('TC-044 answers 404 for a missing asset, a second and a concurrent archive', async () => {
      const id = await asset();
      const statuses = (await Promise.all([archive(id), archive(id)])).map((r) => r.statusCode);
      expect(statuses.sort()).toEqual([204, 404]);
      const again = await archive(id);
      const missing = await archive('7b0c1c5e-3f0e-4c55-9b53-0d6c1c0f7a11');
      expect(again.json()).toMatchObject({ status: 404, code: 'ASSET_NOT_FOUND' });
      expect(missing.body).toBe(again.body);
      expect(await failure('/assets/not-a-uuid', admin)).not.toBe(500);
    });

    it('TC-046 refuses the Viewer', async () => {
      const id = await asset();
      expect((await archive(id, viewer)).statusCode).toBe(403);
      expect(await failure(`/assets/${id}`)).toBe(200);
    });

    it('TC-045 TC-138 keeps the number used and the category in use', async () => {
      const create = async () => {
        const res = await app.inject({
          method: 'POST',
          url: '/api/v1/assets',
          headers: admin,
          payload: { name: 'x', categoryId: poles, status: 'good', location: ORIGIN },
        });
        expect(res.statusCode, res.body).toBe(201);
        return res.json() as { id: string; number: string };
      };
      const first = await create();
      await archive(first.id);
      expect((await create()).number).toBe('GA-00000002');

      lastNumber = 100;
      const used = await category('مستخدم', 'Used');
      await archive(await asset({ categoryId: used }));
      const res = await app.inject({
        method: 'DELETE',
        url: `/api/v1/categories/${used}`,
        headers: admin,
      });
      expect(res.json()).toMatchObject({ status: 409, code: 'CATEGORY_IN_USE' });
    });

    it('TC-125 logs who archived which asset, without its content', async () => {
      const id = await asset({ name: 'Secret name', notes: 'Secret notes' });
      await archive(id);
      const events = output
        .split('\n')
        .filter((line) => line.includes('asset_archive'))
        .map((line) => JSON.parse(line));
      expect(events).toMatchObject([
        { event: 'security', actorId: adminId, targetId: id, reason: 'GA-00000001' },
      ]);
      expect(output).not.toContain('Secret');
    });
  });
});
