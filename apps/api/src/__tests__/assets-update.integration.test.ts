import { randomUUID } from 'node:crypto';
import type { FastifyInstance } from 'fastify';
import { sql } from 'kysely';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { ErrorCode } from '@geo-assets/shared';
import type { AssetDto } from '../assets/asset-service.js';
import { SessionService } from '../auth/session-service.js';
import { SESSION_COOKIE } from '../auth/web-transport.js';
import { createTestDatabase, type TestDatabase } from '../db/__tests__/test-database.js';
import { resetSchema, runMigrations } from '../db/migrator.js';
import { buildApp } from '../index.js';
import { MemoryStorage } from '../storage/memory.js';
import { pngFixture } from './image-fixtures.js';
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

function multipart(file: Buffer, filename = 'photo.png', contentType = 'image/png') {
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

describe('TASK-010 assets edit API', () => {
  let database: TestDatabase;
  let storage: MemoryStorage;
  let app: FastifyInstance;
  let output: string;
  let ids: { admin: string; secondAdmin: string; viewer: string };
  let admin: Session;
  let secondAdmin: Session;
  let viewer: Session;
  let categoryId: string;
  let otherCategoryId: string;
  let clockNow: number;

  const now = () => new Date(clockNow);

  beforeAll(async () => {
    database = await createTestDatabase('assets-update');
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
    categoryId = await createCategory('أعمدة الإنارة', 'Light poles');
    otherCategoryId = await createCategory('أشجار', 'Trees');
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
    headers: Record<string, string> = admin
  ) =>
    app.inject({
      method,
      url: `/api/v1${path}`,
      headers,
      ...(payload && { payload }),
    });

  async function createCategory(nameAr: string, nameEn: string): Promise<string> {
    const res = await send('POST', '/categories', { nameAr, nameEn });
    expect(res.statusCode, res.body).toBe(201);
    return (res.json() as CategoryDto).id;
  }

  async function createOk(overrides: Record<string, unknown> = {}): Promise<AssetDto> {
    const res = await send('POST', '/assets', {
      name: 'عمود إنارة',
      categoryId,
      status: 'good',
      location: { lat: 24.7136, lng: 46.6753 },
      ...overrides,
    });
    expect(res.statusCode, res.body).toBe(201);
    return res.json() as AssetDto;
  }

  const patch = (id: string, body: object, headers: Record<string, string> = admin) =>
    send('PATCH', `/assets/${id}`, body, headers);

  async function uploadImage(buffer?: Buffer, headers: Session = admin): Promise<UploadBody> {
    const bytes = buffer ?? (await pngFixture({ width: 100, height: 80 }));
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

  const uploadRow = (id: string) =>
    database.db.selectFrom('uploads').selectAll().where('id', '=', id).executeTakeFirst();

  const assetRow = (id: string) =>
    database.db.selectFrom('assets').selectAll().where('id', '=', id).executeTakeFirstOrThrow();

  const securityEvents = () =>
    output
      .split('\n')
      .filter(Boolean)
      .map((line) => JSON.parse(line))
      .filter((line) => line.event === 'security');

  async function pointOf(id: string) {
    return database.db
      .selectFrom('assets')
      .select([
        sql<number>`round(ST_Y(location::geometry)::numeric, 6)::float8`.as('lat'),
        sql<number>`round(ST_X(location::geometry)::numeric, 6)::float8`.as('lng'),
      ])
      .where('id', '=', id)
      .executeTakeFirstOrThrow();
  }

  it('TC-034 TC-035 TC-036 TC-037 TC-038 TC-125 TC-137 edits mutable fields, keeps server fields and logs field names only', async () => {
    const created = await createOk({
      name: '  برج قديم  ',
      notes: 'ملاحظة قديمة',
      status: 'good',
    });
    expect(created.number).toBe('GA-00000001');
    expect(created.version).toBe(1);

    clockNow = START + 2 * 60_000;
    const edited = await patch(created.id, {
      version: 1,
      name: '  برج جديد  ',
      categoryId: otherCategoryId,
      status: 'out_of_service',
      location: { lat: 21.485811234, lng: 39.192511234 },
      notes: 'ملاحظة سرية محدثة',
    });
    expect(edited.statusCode, edited.body).toBe(200);
    const updated = edited.json() as AssetDto;
    expect(Object.keys(updated).sort()).toEqual(
      [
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
      ]
    );
    expect(updated).toMatchObject({
      id: created.id,
      number: created.number,
      name: '  برج جديد  ',
      category: { id: otherCategoryId, nameAr: 'أشجار', nameEn: 'Trees', state: 'active' },
      status: 'out_of_service',
      location: { lat: 21.485811, lng: 39.192511 },
      notes: 'ملاحظة سرية محدثة',
      hasImage: false,
      registeredAt: created.registeredAt,
      createdAt: created.createdAt,
      updatedAt: new Date(clockNow).toISOString(),
      version: 2,
    });

    const row = await assetRow(created.id);
    expect(row).toMatchObject({
      number: 'GA-00000001',
      name: '  برج جديد  ',
      name_norm: 'برج جديد',
      category_id: otherCategoryId,
      status: 'out_of_service',
      notes: 'ملاحظة سرية محدثة',
      version: 2,
      created_by: ids.admin,
      updated_by: ids.admin,
      registered_at: new Date(START),
      updated_at: new Date(clockNow),
    });
    expect(await pointOf(created.id)).toEqual({ lat: 21.485811, lng: 39.192511 });

    // TC-137: an out-of-service asset stays active and readable for both roles.
    for (const headers of [admin, viewer]) {
      const read = await send('GET', `/assets/${created.id}`, undefined, headers);
      expect(read.statusCode).toBe(200);
      expect(read.json()).toEqual(updated);
    }

    // TC-125: only changed field names appear, never values or notes.
    const events = securityEvents().filter((entry) => entry.type === 'asset_update');
    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({
      type: 'asset_update',
      actorId: ids.admin,
      targetId: created.id,
      reason: 'categoryId,location,name,notes,status',
    });
    expect(output).not.toContain('برج جديد');
    expect(output).not.toContain('ملاحظة سرية');

    // Current-value replacement only: clearing notes is allowed; no history exists.
    const cleared = await patch(created.id, { version: 2, notes: null, status: 'good' });
    expect(cleared.statusCode, cleared.body).toBe(200);
    expect(cleared.json()).toMatchObject({ notes: null, status: 'good', version: 3 });
    expect((await assetRow(created.id)).notes).toBeNull();

    // TC-035: server-controlled fields are rejected and never change.
    for (const immutable of [
      { number: 'GA-99999999' },
      { registeredAt: '2020-01-01T00:00:00.000Z' },
      { createdAt: '2020-01-01T00:00:00.000Z' },
      { createdBy: ids.viewer },
      { history: [] },
      { entityRef: 'X-1' },
    ]) {
      const res = await patch(created.id, { version: 3, ...immutable });
      expect(res.statusCode, JSON.stringify(immutable)).toBe(422);
      expect(res.json()).toMatchObject({ code: ErrorCode.VALIDATION_ERROR });
    }
    expect(await patch(created.id, { version: 3 })).toMatchObject({ statusCode: 422 });
    const after = await assetRow(created.id);
    expect(after).toMatchObject({
      number: 'GA-00000001',
      version: 3,
      registered_at: new Date(START),
      created_by: ids.admin,
    });
    expect(await pointOf(created.id)).toEqual({ lat: 21.485811, lng: 39.192511 });
  });

  it('TC-036 keeps an unchanged inactive category but rejects changing to an inactive or missing category', async () => {
    const created = await createOk();
    expect(
      (await send('POST', '/categories', { nameAr: 'تصنيف جديد', nameEn: 'New category' })).statusCode
    ).toBe(201);
    const inactive = await send('PATCH', `/categories/${otherCategoryId}`, { state: 'inactive' });
    expect(inactive.statusCode).toBe(200);
    const deactivateOwn = await send('PATCH', `/categories/${categoryId}`, { state: 'inactive' });
    expect(deactivateOwn.statusCode).toBe(200);

    // Name-only edit keeps the existing inactive category.
    const nameOnly = await patch(created.id, { version: 1, name: 'اسم معدل' });
    expect(nameOnly.statusCode, nameOnly.body).toBe(200);
    expect(nameOnly.json()).toMatchObject({
      number: 'GA-00000001',
      name: 'اسم معدل',
      category: { id: categoryId, state: 'inactive' },
      version: 2,
    });

    // Sending the unchanged inactive category explicitly is allowed too.
    const sameCategory = await patch(created.id, { version: 2, categoryId, status: 'good' });
    expect(sameCategory.statusCode, sameCategory.body).toBe(200);
    expect(sameCategory.json()).toMatchObject({ category: { id: categoryId }, version: 3 });

    const blocked = await patch(created.id, { version: 3, categoryId: otherCategoryId });
    expect(blocked.statusCode).toBe(422);
    expect(blocked.json()).toMatchObject({
      code: ErrorCode.CATEGORY_INACTIVE,
      fields: { categoryId: ErrorCode.CATEGORY_INACTIVE },
    });

    const missing = await patch(created.id, { version: 3, categoryId: randomUUID() });
    expect(missing.statusCode).toBe(422);
    expect(missing.json()).toMatchObject({
      code: ErrorCode.VALIDATION_ERROR,
      fields: { categoryId: 'not_found' },
    });

    const activeCategory = await createCategory('مبانٍ', 'Buildings');
    const changed = await patch(created.id, { version: 3, categoryId: activeCategory });
    expect(changed.statusCode, changed.body).toBe(200);
    expect(changed.json()).toMatchObject({
      id: created.id,
      number: 'GA-00000001',
      category: { id: activeCategory, state: 'active' },
      version: 4,
    });
    expect((await assetRow(created.id)).number).toBe('GA-00000001');
  });

  it('TC-041 rejects stale versions with 409 and lets only one concurrent edit win', async () => {
    const created = await createOk({ name: 'نسخة أولى' });

    const first = await patch(created.id, { version: 1, name: 'تعديل أول' });
    expect(first.statusCode, first.body).toBe(200);
    expect(first.json().version).toBe(2);

    clockNow = START + 60_000;
    const stale = await patch(created.id, { version: 1, name: 'تعديل قديم' }, secondAdmin);
    expect(stale.statusCode).toBe(409);
    expect(stale.json()).toMatchObject({ code: ErrorCode.ASSET_VERSION_CONFLICT });
    const afterStale = await assetRow(created.id);
    expect(afterStale).toMatchObject({ name: 'تعديل أول', version: 2, updated_by: ids.admin });

    // Two simultaneous saves from version 2: exactly one gets 200, the other 409.
    clockNow = START + 2 * 60_000;
    const results = await Promise.all([
      patch(created.id, { version: 2, name: 'تعديل متزامن أ' }, admin),
      patch(created.id, { version: 2, name: 'تعديل متزامن ب' }, secondAdmin),
    ]);
    expect(results.map((res) => res.statusCode).sort()).toEqual([200, 409]);
    const winner = results.find((res) => res.statusCode === 200)!;
    const loser = results.find((res) => res.statusCode === 409)!;
    expect(loser.json()).toMatchObject({ code: ErrorCode.ASSET_VERSION_CONFLICT });
    const winningName = (winner.json() as AssetDto).name;
    const row = await assetRow(created.id);
    expect(row).toMatchObject({
      name: winningName,
      version: 3,
      updated_at: new Date(clockNow),
    });
    const reloaded = await send('GET', `/assets/${created.id}`, undefined, viewer);
    expect(reloaded.json()).toMatchObject({ name: winningName, version: 3 });
  });

  it('TC-142 rejects outside-Kingdom edits and keeps the previous location', async () => {
    const created = await createOk({ location: { lat: 24.7136, lng: 46.6753 } });
    clockNow = START + 60_000;
    for (const location of [
      { lat: 26.2285, lng: 50.586 }, // Manama
      { lat: 24.4539, lng: 54.3773 }, // Abu Dhabi
      { lat: 32.500001, lng: 46 },
      { lat: 0, lng: 0 },
    ]) {
      const res = await patch(created.id, { version: 1, location, name: 'لن يحفظ' });
      expect(res.statusCode, JSON.stringify(location)).toBe(422);
      expect(res.json()).toMatchObject({
        code: ErrorCode.OUTSIDE_KINGDOM,
        fields: { location: ErrorCode.OUTSIDE_KINGDOM },
      });
    }
    const row = await assetRow(created.id);
    expect(row).toMatchObject({ name: 'عمود إنارة', version: 1, updated_at: new Date(START) });
    expect(await pointOf(created.id)).toEqual({ lat: 24.7136, lng: 46.6753 });
  });

  it('TC-143 rejects over-limit/blank name and over-limit notes without changing the asset', async () => {
    const created = await createOk({ notes: 'قديمة' });
    const cases: Array<{ body: Record<string, unknown>; field: string }> = [
      { body: { version: 1, name: '' }, field: 'name' },
      { body: { version: 1, name: '   ' }, field: 'name' },
      { body: { version: 1, name: 'a'.repeat(101) }, field: 'name' },
      { body: { version: 1, notes: 'n'.repeat(1001) }, field: 'notes' },
    ];
    for (const testCase of cases) {
      const res = await patch(created.id, testCase.body);
      expect(res.statusCode, testCase.field).toBe(422);
      expect(res.json()).toMatchObject({
        code: ErrorCode.VALIDATION_ERROR,
        fields: { [testCase.field]: expect.any(String) },
      });
    }
    const limits = await patch(created.id, {
      version: 1,
      name: 'أ'.repeat(100),
      notes: 'ن'.repeat(1000),
    });
    expect(limits.statusCode, limits.body).toBe(200);
    expect(limits.json()).toMatchObject({ name: 'أ'.repeat(100), notes: 'ن'.repeat(1000) });
    const unchangedChecks = await patch(created.id, { version: 2, name: 'a'.repeat(101) });
    expect(unchangedChecks.statusCode).toBe(422);
    expect((await assetRow(created.id)).name).toBe('أ'.repeat(100));
  });

  it('TC-039 removes an image, clears keys, deletes the upload and makes the image URL 404', async () => {
    const upload = await uploadImage();
    const [uploaded] = [await uploadRow(upload.id)];
    const created = await createOk({ imageUploadId: upload.id });
    expect(created.hasImage).toBe(true);
    expect((await send('GET', `/assets/${created.id}/image`, undefined, viewer)).statusCode).toBe(200);

    clockNow = START + 60_000;
    const removed = await patch(created.id, { version: 1, removeImage: true });
    expect(removed.statusCode, removed.body).toBe(200);
    expect(removed.json()).toMatchObject({ hasImage: false, version: 2 });
    expect((await send('GET', `/assets/${created.id}/image`, undefined, viewer)).statusCode).toBe(404);
    expect(await uploadRow(upload.id)).toBeUndefined();
    expect(await storage.get(uploaded!.object_key)).toBeUndefined();
    expect(await storage.get(uploaded!.thumb_key)).toBeUndefined();
    const row = await assetRow(created.id);
    expect(row.image_key).toBeNull();
    expect(row.thumb_key).toBeNull();
  });

  it('TC-039 replaces an image, serves the new one and cleans up replaced objects', async () => {
    const firstUpload = await uploadImage(await pngFixture({ width: 90, height: 70 }));
    const firstRow = await uploadRow(firstUpload.id);
    const created = await createOk({ imageUploadId: firstUpload.id });

    const secondUpload = await uploadImage(
      await pngFixture({ width: 140, height: 100, color: { r: 20, g: 90, b: 200 } })
    );
    const secondRow = await uploadRow(secondUpload.id);
    const replaced = await patch(created.id, { version: 1, imageUploadId: secondUpload.id });
    expect(replaced.statusCode, replaced.body).toBe(200);
    expect(replaced.json()).toMatchObject({ hasImage: true, version: 2 });

    expect(await uploadRow(firstUpload.id)).toBeUndefined();
    expect(await storage.get(firstRow!.object_key)).toBeUndefined();
    expect(await storage.get(firstRow!.thumb_key)).toBeUndefined();
    expect((await uploadRow(secondUpload.id))?.asset_id).toBe(created.id);
    const row = await assetRow(created.id);
    expect(row.image_key).toBe(secondRow!.object_key);
    expect(row.thumb_key).toBe(secondRow!.thumb_key);

    const served = await send('GET', `/assets/${created.id}/image`, undefined, viewer);
    expect(served.statusCode).toBe(200);
    expect(served.rawPayload.equals((await storage.get(secondRow!.object_key))!)).toBe(true);
  });

  it('rejects unusable replacement uploads without damaging the asset or other uploads', async () => {
    const firstUpload = await uploadImage();
    const created = await createOk({ imageUploadId: firstUpload.id });

    const notOwnerUpload = await uploadImage(undefined, secondAdmin);
    const notOwnerRow = await uploadRow(notOwnerUpload.id);
    const notOwner = await patch(created.id, {
      version: 1,
      imageUploadId: notOwnerUpload.id,
    });
    expect(notOwner.statusCode).toBe(422);
    expect(notOwner.json()).toMatchObject({
      code: ErrorCode.VALIDATION_ERROR,
      fields: { imageUploadId: 'not_owner' },
    });
    // Another Admin's staged upload is never discarded by a failed save.
    expect((await uploadRow(notOwnerUpload.id))?.asset_id).toBeNull();
    expect(await storage.get(notOwnerRow!.object_key)).toBeDefined();
    expect((await assetRow(created.id)).version).toBe(1);

    const otherAssetUpload = await uploadImage();
    const otherAsset = await createOk({ name: 'أصل آخر', imageUploadId: otherAssetUpload.id });
    const reused = await patch(created.id, {
      version: 1,
      imageUploadId: otherAssetUpload.id,
    });
    expect(reused.statusCode).toBe(422);
    expect(reused.json()).toMatchObject({
      fields: { imageUploadId: 'already_attached' },
    });
    expect((await assetRow(otherAsset.id)).image_key).toBeDefined();
    expect((await assetRow(created.id)).image_key).toBe(
      (await uploadRow(firstUpload.id))!.object_key
    );

    const conflict = await patch(created.id, {
      version: 1,
      imageUploadId: notOwnerUpload.id,
      removeImage: false,
    });
    expect(conflict.statusCode).toBe(422);
    const both = await patch(created.id, {
      version: 1,
      imageUploadId: notOwnerUpload.id,
      removeImage: true,
    });
    expect(both.statusCode).toBe(422);
    expect(both.json()).toMatchObject({
      code: ErrorCode.VALIDATION_ERROR,
      fields: { removeImage: 'cannot_replace_and_remove' },
    });
  });

  it('expired replacement upload is rejected and cleaned up', async () => {
    const created = await createOk();
    const upload = await uploadImage();
    const row = await uploadRow(upload.id);
    clockNow = START + 2 * HOUR_MS;
    admin = await session(ids.admin);

    const res = await patch(created.id, { version: 1, imageUploadId: upload.id });
    expect(res.statusCode).toBe(422);
    expect(res.json()).toMatchObject({
      code: ErrorCode.VALIDATION_ERROR,
      fields: { imageUploadId: 'expired' },
    });
    expect(await uploadRow(upload.id)).toBeUndefined();
    expect(await storage.get(row!.object_key)).toBeUndefined();
    expect(await storage.get(row!.thumb_key)).toBeUndefined();
    expect((await assetRow(created.id)).version).toBe(1);
  });

  it('failed stale-version save with a staged upload cleans up the upload', async () => {
    const created = await createOk();
    const upload = await uploadImage();
    const row = await uploadRow(upload.id);

    const res = await patch(created.id, { version: 99, imageUploadId: upload.id });
    expect(res.statusCode).toBe(409);
    expect(res.json()).toMatchObject({ code: ErrorCode.ASSET_VERSION_CONFLICT });
    expect(await uploadRow(upload.id)).toBeUndefined();
    expect(await storage.get(row!.object_key)).toBeUndefined();
    expect(await storage.get(row!.thumb_key)).toBeUndefined();
    expect((await assetRow(created.id)).version).toBe(1);
  });

  it('rejects archived and missing assets with the same 404', async () => {
    const created = await createOk();
    await database.db
      .updateTable('assets')
      .set({ archived_at: now(), archived_by: ids.admin })
      .where('id', '=', created.id)
      .execute();
    const archived = await patch(created.id, { version: 1, name: 'تعديل' });
    expect(archived.statusCode).toBe(404);
    expect(archived.json()).toMatchObject({ code: ErrorCode.ASSET_NOT_FOUND });
    const missing = await patch(randomUUID(), { version: 1, name: 'تعديل' });
    expect(missing.statusCode).toBe(404);
    expect(missing.json()).toMatchObject({ code: ErrorCode.ASSET_NOT_FOUND });
    const malformed = await patch('not-a-uuid', { version: 1, name: 'تعديل' });
    expect(malformed.statusCode).toBe(422);
    expect(malformed.json()).toMatchObject({ code: ErrorCode.VALIDATION_ERROR });
  });

  it('enforces Admin-only writes, CSRF and malformed body handling', async () => {
    const created = await createOk();
    const viewerAttempt = await patch(created.id, { version: 1, name: 'تعديل' }, viewer);
    expect(viewerAttempt.statusCode).toBe(403);
    expect(viewerAttempt.json()).toMatchObject({ code: ErrorCode.FORBIDDEN });

    const anonymous = await patch(created.id, { version: 1, name: 'تعديل' }, {});
    expect(anonymous.statusCode).toBe(401);
    expect(anonymous.json()).toMatchObject({ code: ErrorCode.UNAUTHENTICATED });

    const noCsrf = await app.inject({
      method: 'PATCH',
      url: `/api/v1/assets/${created.id}`,
      headers: { cookie: admin.cookie },
      payload: { version: 1, name: 'تعديل' },
    });
    expect(noCsrf.statusCode).toBe(403);
    expect(noCsrf.json()).toMatchObject({ code: ErrorCode.INVALID_CSRF_TOKEN });

    for (const badBody of [{}, { version: 1 }, { version: 1, name: 'x', extra: true }]) {
      const res = await patch(created.id, badBody);
      expect(res.statusCode, JSON.stringify(badBody)).toBe(422);
      expect(res.json()).toMatchObject({ code: ErrorCode.VALIDATION_ERROR });
    }
    expect((await assetRow(created.id)).version).toBe(1);
  });
});
