import { randomUUID } from 'node:crypto';
import type { FastifyInstance } from 'fastify';
import { sql } from 'kysely';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { ErrorCode, HttpStatus } from '@geo-assets/shared';
import { AssetService, type AssetDto } from '../assets/asset-service.js';
import { SessionService } from '../auth/session-service.js';
import { SESSION_COOKIE } from '../auth/web-transport.js';
import { createTestDatabase, type TestDatabase } from '../db/__tests__/test-database.js';
import type { Trx } from '../db/database.js';
import { resetSchema, runMigrations } from '../db/migrator.js';
import { buildApp } from '../index.js';
import { MemoryStorage } from '../storage/memory.js';
import { UploadService, type AttachedImage } from '../uploads/upload-service.js';
import { jpegFixture, pngFixture } from './image-fixtures.js';
import { testConfig } from './test-config.js';

type Session = { cookie: string; 'x-csrf-token': string };

interface CategoryDto {
  id: string;
  nameAr: string;
  nameEn: string;
  state: 'active' | 'inactive';
}

interface UploadBody {
  id: string;
  mime: string;
  bytes: number;
  width: number;
  height: number;
  expiresAt: string;
}

const START = Date.parse('2026-12-29T09:00:00.000Z');
const HOUR_MS = 60 * 60 * 1000;
const DTO_KEYS = [
  'category',
  'createdAt',
  'createdBy',
  'hasImage',
  'id',
  'location',
  'name',
  'notes',
  'number',
  'registeredAt',
  'status',
  'updatedAt',
  'updatedBy',
  'version',
];

function multipart(file: Buffer, filename = 'photo.jpg', contentType = 'image/jpeg') {
  const boundary = `----geoAssets${randomUUID().replace(/-/g, '')}`;
  const payload = Buffer.concat([
    Buffer.from(
      `--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="${filename}"\r\n` +
        `Content-Type: ${contentType}\r\n\r\n`
    ),
    file,
    Buffer.from(`\r\n--${boundary}--\r\n`),
  ]);
  return { payload, contentType: `multipart/form-data; boundary=${boundary}` };
}

describe('TASK-009 assets create and read API', () => {
  let database: TestDatabase;
  let storage: MemoryStorage;
  let app: FastifyInstance;
  let output: string;
  let ids: { admin: string; secondAdmin: string; viewer: string };
  let admin: Session;
  let secondAdmin: Session;
  let viewer: Session;
  let activeCategoryId: string;
  let clockNow: number;

  const now = () => new Date(clockNow);

  beforeAll(async () => {
    database = await createTestDatabase('assets');
  });

  beforeEach(async () => {
    clockNow = START;
    output = '';
    storage = new MemoryStorage();
    await resetSchema(database.migrator);
    await runMigrations(database.migrator);
    app = await buildApp({
      config: { ...testConfig, logLevel: 'info', perIpLoginLimit: 1000 },
      db: database.db,
      storage,
      now,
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
      secondAdmin: await add('Badr', 'badr', 'admin'),
      viewer: await add('Sara', 'sara.one', 'viewer'),
    };
    admin = await session(ids.admin);
    secondAdmin = await session(ids.secondAdmin);
    viewer = await session(ids.viewer);
    const category = await send('POST', '/categories', { nameAr: 'أعمدة الإنارة', nameEn: 'Light poles' }, admin);
    expect(category.statusCode).toBe(201);
    activeCategoryId = (category.json() as CategoryDto).id;
  });

  afterEach(async () => {
    await app?.close();
  });

  afterAll(async () => {
    await database?.drop();
  });

  async function session(userId: string): Promise<Session> {
    const sessions = new SessionService(database.db, app.settings, now);
    const token = await sessions.createSession(userId);
    const user = await sessions.resolveRequestUser(token);
    return { cookie: `${SESSION_COOKIE}=${token}`, 'x-csrf-token': user?.csrfToken ?? '' };
  }

  const send = (
    method: 'GET' | 'POST' | 'PATCH',
    path: string,
    payload?: object,
    headers?: Record<string, string>
  ) =>
    app.inject({
      method,
      url: `/api/v1${path}`,
      ...(headers && { headers }),
      ...(payload && { payload }),
    });

  function payload(overrides: Record<string, unknown> = {}) {
    return {
      name: 'عمود إنارة',
      categoryId: activeCategoryId,
      status: 'good',
      location: { lat: 24.7136, lng: 46.6753 },
      ...overrides,
    };
  }

  const createAsset = (body: object, headers: Record<string, string> = admin) =>
    send('POST', '/assets', body, headers);

  async function createOk(overrides: Record<string, unknown> = {}): Promise<AssetDto> {
    const res = await createAsset(payload(overrides));
    expect(res.statusCode, res.body).toBe(201);
    return res.json() as AssetDto;
  }

  const assetRows = () => database.db.selectFrom('assets').selectAll().execute();

  async function sequenceValue() {
    const row = await database.db
      .selectFrom('asset_number_sequence')
      .select('last_value')
      .where('id', '=', 1)
      .executeTakeFirstOrThrow();
    return row.last_value;
  }

  async function uploadImage(buffer?: Buffer, headers: Session = admin): Promise<UploadBody> {
    const bytes = buffer ?? (await pngFixture({ width: 120, height: 90 }));
    const { payload: body, contentType } = multipart(bytes);
    const res = await app.inject({
      method: 'POST',
      url: '/api/v1/uploads/images',
      headers: { ...headers, 'content-type': contentType },
      payload: body,
    });
    expect(res.statusCode, res.body).toBe(201);
    return res.json() as UploadBody;
  }

  const securityEvents = () =>
    output
      .split('\n')
      .filter(Boolean)
      .map((line) => JSON.parse(line))
      .filter((line) => line.event === 'security');

  it('TC-027 TC-050 TC-139 creates a valid asset with generated number, stamps, rounded location and readable notes', async () => {
    const created = await createOk({
      name: '  برج اتصالات  ',
      status: 'needs_maintenance',
      notes: 'ملاحظة سرية للمراجعة',
      location: { lat: 24.713612345, lng: 46.675312345 },
    });
    expect(Object.keys(created).sort()).toEqual(DTO_KEYS);
    expect(Object.keys(created.category).sort()).toEqual(['id', 'nameAr', 'nameEn', 'state']);
    expect(Object.keys(created.location).sort()).toEqual(['lat', 'lng']);
    expect(created).toEqual({
      id: expect.any(String),
      number: 'GA-00000001',
      name: '  برج اتصالات  ',
      category: {
        id: activeCategoryId,
        nameAr: 'أعمدة الإنارة',
        nameEn: 'Light poles',
        state: 'active',
      },
      status: 'needs_maintenance',
      location: { lat: 24.713612, lng: 46.675312 },
      notes: 'ملاحظة سرية للمراجعة',
      hasImage: false,
      registeredAt: new Date(START).toISOString(),
      version: 1,
      createdAt: new Date(START).toISOString(),
      createdBy: expect.any(String),
      updatedAt: new Date(START).toISOString(),
      updatedBy: expect.any(String),
    });
    expect(JSON.stringify(created)).not.toMatch(/imageKey|thumbKey|password/);

    const [row] = await assetRows();
    expect(row).toMatchObject({
      id: created.id,
      number: 'GA-00000001',
      name: '  برج اتصالات  ',
      name_norm: 'برج اتصالات',
      category_id: activeCategoryId,
      status: 'needs_maintenance',
      notes: 'ملاحظة سرية للمراجعة',
      image_key: null,
      thumb_key: null,
      version: 1,
      created_by: ids.admin,
      updated_by: ids.admin,
      archived_at: null,
      archived_by: null,
    });
    expect(await sequenceValue()).toBe(1);
    const point = await database.db
      .selectFrom('assets')
      .select([
        sql<number>`round(ST_Y(location::geometry)::numeric, 6)::float8`.as('lat'),
        sql<number>`round(ST_X(location::geometry)::numeric, 6)::float8`.as('lng'),
      ])
      .where('id', '=', created.id)
      .executeTakeFirstOrThrow();
    expect(point).toEqual({ lat: 24.713612, lng: 46.675312 });

    for (const headers of [admin, viewer]) {
      const read = await send('GET', `/assets/${created.id}`, undefined, headers);
      expect(read.statusCode).toBe(200);
      expect(read.json()).toEqual(created);
    }

    // TC-125: the security event carries ids/number only, never name/notes content.
    const events = securityEvents().filter((entry) => entry.type === 'asset_create');
    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({
      type: 'asset_create',
      actorId: ids.admin,
      targetId: created.id,
      reason: 'GA-00000001',
    });
    expect(output).not.toContain('ملاحظة سرية');
    expect(output).not.toContain('برج اتصالات');
  });

  it('TC-028 rejects missing mandatory fields with per-field errors and creates nothing', async () => {
    const cases: Array<{ label: string; body: Record<string, unknown>; field: string }> = [
      { label: 'name', body: payload({ name: undefined }), field: 'name' },
      { label: 'categoryId', body: payload({ categoryId: undefined }), field: 'categoryId' },
      { label: 'status', body: payload({ status: undefined }), field: 'status' },
      { label: 'location', body: payload({ location: undefined }), field: 'location' },
    ];
    for (const testCase of cases) {
      const res = await createAsset(testCase.body);
      expect(res.statusCode, testCase.label).toBe(HttpStatus.ValidationError);
      const problem = res.json() as { code: string; fields: Record<string, string> };
      expect(problem.code, testCase.label).toBe(ErrorCode.VALIDATION_ERROR);
      expect(problem.fields, testCase.label).toHaveProperty(testCase.field);
    }
    const empty = await createAsset({});
    expect(empty.statusCode).toBe(422);
    expect(empty.json().fields).toEqual(
      expect.objectContaining({ name: expect.any(String), categoryId: expect.any(String) })
    );
    expect(await assetRows()).toEqual([]);
    expect(await sequenceValue()).toBe(0);
  });

  it('TC-028 rejects malformed location and server-only fields without creating anything', async () => {
    for (const badLocation of [
      { lat: 91, lng: 46 },
      { lat: 24, lng: -181 },
      { lat: '24', lng: 46 },
      { lat: 24 },
      { lat: 24, lng: 46, extra: 1 },
    ]) {
      const res = await createAsset(payload({ location: badLocation }));
      expect(res.statusCode, JSON.stringify(badLocation)).toBe(422);
      const problem = res.json() as { code: string; fields: Record<string, string> };
      expect(problem.code, JSON.stringify(badLocation)).toBe(ErrorCode.VALIDATION_ERROR);
      expect(
        Object.keys(problem.fields).some((key) => key === 'location' || key.startsWith('location.')),
        JSON.stringify(badLocation)
      ).toBe(true);
    }
    for (const extra of [
      { number: 'GA-99999999' },
      { version: 9 },
      { registeredAt: '2020-01-01T00:00:00.000Z' },
      { createdAt: '2020-01-01T00:00:00.000Z' },
      { createdBy: ids.viewer },
      { entityRef: 'X-1' },
      { categoryCode: 'LP' },
    ]) {
      const res = await createAsset(payload(extra));
      expect(res.statusCode, JSON.stringify(extra)).toBe(422);
      expect(res.json()).toMatchObject({ code: ErrorCode.VALIDATION_ERROR });
    }
    expect(await assetRows()).toEqual([]);
    expect(await sequenceValue()).toBe(0);
  });

  it('TC-031 TC-140 keeps Arabic/English text unchanged and enforces name/notes length limits', async () => {
    const longName = 'أ'.repeat(100);
    const longNotes = 'ن'.repeat(1000);
    const created = await createOk({
      name: `  ${'اسم '.repeat(19)}اسم  `.slice(0, 100),
      notes: 'سطر أول\nسطر ثانٍ',
    });
    expect(created.name).toBe(`  ${'اسم '.repeat(19)}اسم  `.slice(0, 100));
    expect(created.notes).toBe('سطر أول\nسطر ثانٍ');

    const atLimit = await createOk({ name: longName, notes: longNotes });
    expect(atLimit.name).toBe(longName);
    expect(atLimit.notes).toBe(longNotes);

    const reopen = await send('GET', `/assets/${atLimit.id}`, undefined, admin);
    expect(reopen.json()).toMatchObject({ name: longName, notes: longNotes });

    const checks: Array<{ body: object; field: string }> = [
      { body: payload({ name: '' }), field: 'name' },
      { body: payload({ name: '   ' }), field: 'name' },
      { body: payload({ name: 'a'.repeat(101) }), field: 'name' },
      { body: payload({ notes: 'n'.repeat(1001) }), field: 'notes' },
    ];
    for (const check of checks) {
      const res = await createAsset(check.body);
      expect(res.statusCode, check.field).toBe(422);
      expect(res.json()).toMatchObject({
        code: ErrorCode.VALIDATION_ERROR,
        fields: { [check.field]: expect.any(String) },
      });
    }
    expect(await assetRows()).toHaveLength(2);
    expect(await sequenceValue()).toBe(2);
  });

  it('TC-141 accepts places in the Kingdom, refuses neighbours and follows the configured bounds', async () => {
    const khafji = { lat: 28.4342, lng: 48.4989 };
    expect((await createOk({ location: khafji })).location).toEqual(khafji);
    const farasan = { lat: 16.7029, lng: 42.1185 };
    expect((await createOk({ location: farasan })).location).toEqual(farasan);

    for (const location of [
      { lat: 29.3759, lng: 47.9774 }, // Kuwait City
      { lat: 25.2854, lng: 51.531 }, // Doha
      { lat: 31.9539, lng: 35.9106 }, // Amman
      { lat: 32.500001, lng: 46 },
      { lat: 0, lng: 0 },
    ]) {
      const res = await createAsset(payload({ location }));
      expect(res.statusCode, JSON.stringify(location)).toBe(422);
      expect(res.json()).toMatchObject({
        code: ErrorCode.OUTSIDE_KINGDOM,
        status: 422,
        fields: { location: ErrorCode.OUTSIDE_KINGDOM },
      });
    }
    expect(await assetRows()).toHaveLength(2);

    // The settings can narrow the area further.
    await database.db
      .updateTable('settings')
      .set({ value: { minLat: 25, maxLat: 26, minLng: 40, maxLng: 42 } })
      .where('key', '=', 'kingdom_bounds')
      .execute();
    const narrowApp = await buildApp({
      config: { ...testConfig, logLevel: 'silent' },
      db: database.db,
      storage,
      now,
    });
    try {
      const oldAdmin = await (async () => {
        const sessions = new SessionService(database.db, narrowApp.settings, now);
        const token = await sessions.createSession(ids.admin);
        const user = await sessions.resolveRequestUser(token);
        return { cookie: `${SESSION_COOKIE}=${token}`, 'x-csrf-token': user?.csrfToken ?? '' };
      })();
      const rejected = await narrowApp.inject({
        method: 'POST',
        url: '/api/v1/assets',
        headers: oldAdmin,
        payload: payload({ location: { lat: 24.7136, lng: 46.6753 } }),
      });
      expect(rejected.statusCode).toBe(422);
      expect(rejected.json()).toMatchObject({ code: ErrorCode.OUTSIDE_KINGDOM });
      const accepted = await narrowApp.inject({
        method: 'POST',
        url: '/api/v1/assets',
        headers: oldAdmin,
        payload: payload({ location: { lat: 25.5, lng: 41 } }),
      });
      expect(accepted.statusCode).toBe(201);
    } finally {
      await narrowApp.close();
    }
  });

  it('TC-030 two concurrent Admin saves in the same category both succeed with different numbers', async () => {
    const [first, second] = await Promise.all([
      createAsset(payload({ name: 'أصل متزامن أ' }), admin),
      createAsset(payload({ name: 'أصل متزامن ب' }), secondAdmin),
    ]);
    expect(first.statusCode, first.body).toBe(201);
    expect(second.statusCode, second.body).toBe(201);
    const numbers = [first.json().number, second.json().number].sort();
    expect(numbers).toEqual(['GA-00000001', 'GA-00000002']);
    expect(await assetRows()).toHaveLength(2);
    expect(await sequenceValue()).toBe(2);
    expect(new Set((await assetRows()).map((row) => row.number)).size).toBe(2);
  });

  it('enforces active category selection and keeps inactive categories on existing assets', async () => {
    const created = await createOk();
    const patched = await send(
      'PATCH',
      `/categories/${activeCategoryId}`,
      { state: 'inactive' },
      admin
    );
    expect(patched.statusCode).toBe(200);

    const rejected = await createAsset(payload({ name: 'أصل جديد' }));
    expect(rejected.statusCode).toBe(422);
    expect(rejected.json()).toMatchObject({
      code: ErrorCode.CATEGORY_INACTIVE,
      fields: { categoryId: ErrorCode.CATEGORY_INACTIVE },
    });

    const missing = await createAsset(payload({ categoryId: randomUUID() }));
    expect(missing.statusCode).toBe(422);
    expect(missing.json()).toMatchObject({
      code: ErrorCode.VALIDATION_ERROR,
      fields: { categoryId: 'not_found' },
    });

    const read = await send('GET', `/assets/${created.id}`, undefined, viewer);
    expect(read.statusCode).toBe(200);
    expect(read.json().category).toMatchObject({
      id: activeCategoryId,
      state: 'inactive',
    });
    expect(await assetRows()).toHaveLength(1);
    expect(await sequenceValue()).toBe(1);
  });

  it('TC-079 registers nearby assets in the same category without proximity blocking', async () => {
    const location = { lat: 24.7136, lng: 46.6753 };
    const first = await createOk({ name: 'أصل قريب 1', location });
    const second = await createOk({ name: 'أصل قريب 2', location });
    expect(first.number).toBe('GA-00000001');
    expect(second.number).toBe('GA-00000002');
    expect(await assetRows()).toHaveLength(2);
  });

  it('TC-043 TC-044 TC-045 hides archived/missing assets and never reuses an archived number', async () => {
    const first = await createOk({ name: 'أصل لأرشفة' });
    expect(first.number).toBe('GA-00000001');
    await database.db
      .updateTable('assets')
      .set({ archived_at: now(), archived_by: ids.admin })
      .where('id', '=', first.id)
      .execute();

    for (const headers of [admin, viewer]) {
      const archivedRead = await send('GET', `/assets/${first.id}`, undefined, headers);
      expect(archivedRead.statusCode).toBe(404);
      expect(archivedRead.json()).toMatchObject({ code: ErrorCode.ASSET_NOT_FOUND });
      const missingRead = await send('GET', `/assets/${randomUUID()}`, undefined, headers);
      expect(missingRead.statusCode).toBe(404);
      expect(missingRead.json()).toMatchObject({ code: ErrorCode.ASSET_NOT_FOUND });
    }
    for (const [method, path] of [
      ['POST', `/assets/${first.id}/restore`],
      ['GET', `/assets/${first.id}/history`],
    ] as const) {
      const absent = await send(method, path, method === 'POST' ? {} : undefined, admin);
      expect(absent.statusCode).toBe(404);
      expect(absent.json()).toMatchObject({ code: ErrorCode.NOT_FOUND });
    }

    const second = await createOk({ name: 'أصل جديد بعد الأرشفة' });
    expect(second.number).toBe('GA-00000002');
    expect(await sequenceValue()).toBe(2);
  });

  it('TC-027 attaches a staged image in the asset transaction and serves it through the private route', async () => {
    const upload = await uploadImage();
    const created = await createOk({ imageUploadId: upload.id });
    expect(created.hasImage).toBe(true);

    const [uploadRow] = await database.db
      .selectFrom('uploads')
      .selectAll()
      .where('id', '=', upload.id)
      .execute();
    expect(uploadRow?.asset_id).toBe(created.id);
    const [assetRow] = await assetRows();
    expect(assetRow?.image_key).toBe(uploadRow?.object_key);
    expect(assetRow?.thumb_key).toBe(uploadRow?.thumb_key);

    const image = await send('GET', `/assets/${created.id}/image`, undefined, viewer);
    expect(image.statusCode).toBe(200);
    expect(image.headers['content-type']).toBe('image/png');
    expect(image.headers['cache-control']).toBe('private, no-store');
    expect(image.rawPayload.equals((await storage.get(uploadRow!.object_key))!)).toBe(true);
  });

  it('rejects unavailable uploaded images without harming the owner or the asset', async () => {
    const upload = await uploadImage();

    const notOwner = await createAsset(payload({ imageUploadId: upload.id }), secondAdmin);
    expect(notOwner.statusCode).toBe(422);
    expect(notOwner.json()).toMatchObject({
      code: ErrorCode.VALIDATION_ERROR,
      fields: { imageUploadId: 'not_owner' },
    });
    expect(await assetRows()).toEqual([]);
    const stillStaged = await database.db
      .selectFrom('uploads')
      .selectAll()
      .where('id', '=', upload.id)
      .executeTakeFirstOrThrow();
    expect(stillStaged.asset_id).toBeNull();
    expect(await storage.get(stillStaged.object_key)).toBeDefined();

    const created = await createOk({ imageUploadId: upload.id });
    expect(created.hasImage).toBe(true);

    const reused = await createAsset(payload({ imageUploadId: upload.id }));
    expect(reused.statusCode).toBe(422);
    expect(reused.json()).toMatchObject({
      code: ErrorCode.VALIDATION_ERROR,
      fields: { imageUploadId: 'already_attached' },
    });
    expect(await assetRows()).toHaveLength(1);

    const missing = await createAsset(payload({ imageUploadId: randomUUID() }));
    expect(missing.statusCode).toBe(422);
    expect(missing.json().fields).toEqual({ imageUploadId: 'not_found' });
  });

  it('expired staged image is rejected with a field error and cleaned up', async () => {
    const upload = await uploadImage();
    const [uploadRow] = await database.db
      .selectFrom('uploads')
      .selectAll()
      .where('id', '=', upload.id)
      .execute();
    clockNow = START + 2 * HOUR_MS;
    admin = await session(ids.admin);

    const res = await createAsset(payload({ imageUploadId: upload.id }));
    expect(res.statusCode).toBe(422);
    expect(res.json()).toMatchObject({
      code: ErrorCode.VALIDATION_ERROR,
      fields: { imageUploadId: 'expired' },
    });
    expect(await assetRows()).toEqual([]);
    expect(await sequenceValue()).toBe(0);
    expect(
      await database.db.selectFrom('uploads').select('id').where('id', '=', upload.id).execute()
    ).toEqual([]);
    expect(await storage.get(uploadRow!.object_key)).toBeUndefined();
    expect(await storage.get(uploadRow!.thumb_key)).toBeUndefined();
  });

  it('failed save after claiming the image rolls back the asset/number and removes staged objects', async () => {
    class FailAfterClaimUploads extends UploadService {
      override async claimForAsset(
        trx: Trx,
        args: Parameters<UploadService['claimForAsset']>[1]
      ): Promise<AttachedImage> {
        await super.claimForAsset(trx, args);
        throw new Error('simulated asset save failure');
      }
    }
    const upload = await uploadImage();
    const [uploadRow] = await database.db
      .selectFrom('uploads')
      .selectAll()
      .where('id', '=', upload.id)
      .execute();
    const failingUploads = new FailAfterClaimUploads(database.db, storage, now);
    const failingAssets = new AssetService(database.db, failingUploads, app.settings, now);
    await expect(
      failingAssets.create(ids.admin, {
        name: 'أصل فاشل',
        categoryId: activeCategoryId,
        status: 'good',
        location: { lat: 24.7136, lng: 46.6753 },
        imageUploadId: upload.id,
      })
    ).rejects.toThrow('simulated asset save failure');

    expect(await assetRows()).toEqual([]);
    expect(await sequenceValue()).toBe(0);
    expect(await database.db.selectFrom('uploads').selectAll().execute()).toEqual([]);
    expect(await storage.get(uploadRow!.object_key)).toBeUndefined();
    expect(await storage.get(uploadRow!.thumb_key)).toBeUndefined();

    const next = await createOk({ name: 'أصل بعد الفشل' });
    expect(next.number).toBe('GA-00000001');
  });

  it('failed save without image discards the actor-owned staged upload on validation failure', async () => {
    const upload = await uploadImage();
    const [uploadRow] = await database.db
      .selectFrom('uploads')
      .selectAll()
      .where('id', '=', upload.id)
      .execute();
    const res = await createAsset(payload({ imageUploadId: upload.id, location: { lat: 0, lng: 0 } }));
    expect(res.statusCode).toBe(422);
    expect(await assetRows()).toEqual([]);
    expect(
      await database.db.selectFrom('uploads').select('id').where('id', '=', upload.id).execute()
    ).toEqual([]);
    expect(await storage.get(uploadRow!.object_key)).toBeUndefined();
    expect(await storage.get(uploadRow!.thumb_key)).toBeUndefined();
  });

  it('enforces Admin-only writes and CSRF for asset registration', async () => {
    const viewerAttempt = await createAsset(payload(), viewer);
    expect(viewerAttempt.statusCode).toBe(403);
    expect(viewerAttempt.json()).toMatchObject({ code: ErrorCode.FORBIDDEN });

    const anonymous = await createAsset(payload(), {});
    expect(anonymous.statusCode).toBe(401);
    expect(anonymous.json()).toMatchObject({ code: ErrorCode.UNAUTHENTICATED });

    const noCsrf = await app.inject({
      method: 'POST',
      url: '/api/v1/assets',
      headers: { cookie: admin.cookie },
      payload: payload(),
    });
    expect(noCsrf.statusCode).toBe(403);
    expect(noCsrf.json()).toMatchObject({ code: ErrorCode.INVALID_CSRF_TOKEN });
    expect(await assetRows()).toEqual([]);
  });

  it('keeps valid JPEG assets consistent too', async () => {
    const jpeg = await jpegFixture({ width: 180, height: 120 });
    const upload = await uploadImage(jpeg);
    const created = await createOk({ imageUploadId: upload.id });
    expect(created.hasImage).toBe(true);
    const image = await send('GET', `/assets/${created.id}/image?size=thumb`, undefined, viewer);
    expect(image.statusCode).toBe(200);
    expect(image.headers['content-type']).toBe('image/jpeg');
  });
});
