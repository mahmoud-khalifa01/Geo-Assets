import { randomUUID } from 'node:crypto';
import type { FastifyInstance } from 'fastify';
import { sql } from 'kysely';
import sharp from 'sharp';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { ErrorCode, HttpStatus, Limits, UploadResponseSchema } from '@geo-assets/shared';
import { SessionService } from '../auth/session-service.js';
import { SESSION_COOKIE } from '../auth/web-transport.js';
import { createTestDatabase, type TestDatabase } from '../db/__tests__/test-database.js';
import { inTransaction } from '../db/database.js';
import { resetSchema, runMigrations } from '../db/migrator.js';
import { buildApp } from '../index.js';
import { MemoryStorage } from '../storage/memory.js';
import { UploadService } from '../uploads/upload-service.js';
import { jpegFixture, pngFixture } from './image-fixtures.js';
import { testConfig } from './test-config.js';

type Session = { cookie: string; 'x-csrf-token': string };

interface MultipartPart {
  name: string;
  data: Buffer | string;
  filename?: string;
  contentType?: string;
}

interface UploadBody {
  id: string;
  mime: 'image/jpeg' | 'image/png';
  bytes: number;
  width: number;
  height: number;
  expiresAt: string;
}

const START = Date.parse('2026-12-29T09:00:00.000Z');
const HOUR_MS = 60 * 60 * 1000;
const UUID_SOURCE = '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}';

function multipart(parts: MultipartPart[]): { payload: Buffer; contentType: string } {
  const boundary = `----geoAssets${randomUUID().replace(/-/g, '')}`;
  const chunks: Buffer[] = [];
  for (const part of parts) {
    chunks.push(Buffer.from(`--${boundary}\r\n`));
    if (part.filename !== undefined) {
      chunks.push(
        Buffer.from(
          `Content-Disposition: form-data; name="${part.name}"; filename="${part.filename}"\r\n` +
            `Content-Type: ${part.contentType ?? 'application/octet-stream'}\r\n\r\n`
        )
      );
    } else {
      chunks.push(
        Buffer.from(`Content-Disposition: form-data; name="${part.name}"\r\n\r\n`)
      );
    }
    chunks.push(Buffer.isBuffer(part.data) ? part.data : Buffer.from(part.data));
    chunks.push(Buffer.from('\r\n'));
  }
  chunks.push(Buffer.from(`--${boundary}--\r\n`));
  return {
    payload: Buffer.concat(chunks),
    contentType: `multipart/form-data; boundary=${boundary}`,
  };
}

describe('TASK-008 uploads API and image helpers', () => {
  let database: TestDatabase;
  let storage: MemoryStorage;
  let app: FastifyInstance;
  let output: string;
  let ids: { admin: string; secondAdmin: string; viewer: string };
  let admin: Session;
  let viewer: Session;
  let clockNow: number;
  let assetSerial: number;

  const now = () => new Date(clockNow);

  beforeAll(async () => {
    database = await createTestDatabase('uploads');
  });

  beforeEach(async () => {
    clockNow = START;
    assetSerial = 0;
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
    viewer = await session(ids.viewer);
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

  async function uploadRequest(parts: MultipartPart[], auth: Session = admin) {
    const { payload, contentType } = multipart(parts);
    return app.inject({
      method: 'POST',
      url: '/api/v1/uploads/images',
      headers: { ...auth, 'content-type': contentType },
      payload,
    });
  }

  function uploadFile(
    buffer: Buffer,
    {
      filename = 'photo.jpg',
      contentType = 'image/jpeg',
      auth = admin,
      name = 'file',
    }: { filename?: string; contentType?: string; auth?: Session; name?: string } = {}
  ) {
    return uploadRequest(
      [{ name, filename, contentType, data: buffer }],
      auth
    );
  }

  async function uploadOk(
    buffer: Buffer,
    options: Parameters<typeof uploadFile>[1] = {}
  ): Promise<UploadBody> {
    const res = await uploadFile(buffer, options);
    expect(res.statusCode, res.body).toBe(201);
    const body = res.json() as UploadBody;
    expect(UploadResponseSchema.parse(body)).toEqual(body);
    return body;
  }

  async function uploadRows() {
    return database.db.selectFrom('uploads').selectAll().orderBy('created_at').execute();
  }

  async function insertAsset(image?: { imageKey: string; thumbKey: string }) {
    assetSerial += 1;
    const serial = assetSerial;
    const categoryId = (
      await database.db
        .insertInto('categories')
        .values({ name_ar: `فئة ${serial}`, name_en: `Category ${serial}` })
        .returning('id')
        .executeTakeFirstOrThrow()
    ).id;
    const { id: assetId } = await database.db
      .insertInto('assets')
      .values({
        ...assetValues(categoryId, serial),
        image_key: image?.imageKey ?? null,
        thumb_key: image?.thumbKey ?? null,
      })
      .returning('id')
      .executeTakeFirstOrThrow();
    return { assetId, categoryId };
  }

  function assetValues(categoryId: string, serial: number) {
    return {
      number: `GA-${String(serial).padStart(8, '0')}`,
      name: `Asset ${serial}`,
      name_norm: `asset ${serial}`,
      category_id: categoryId,
      status: 'good' as const,
      location: sql`ST_SetSRID(ST_MakePoint(46.6753, 24.7136), 4326)::geography`,
      created_by: ids.admin,
      updated_by: ids.admin,
    };
  }

  async function attachUpload(assetId: string, uploadId: string) {
    return inTransaction(database.db, async (trx) => {
      const attached = await app.uploads.claimForAsset(trx, {
        uploadId,
        actorId: ids.admin,
        assetId,
      });
      await trx
        .updateTable('assets')
        .set({ image_key: attached.imageKey, thumb_key: attached.thumbKey })
        .where('id', '=', assetId)
        .execute();
      return attached;
    });
  }

  function getImage(
    assetId: string,
    query = '',
    auth: Session | Record<string, string> = viewer
  ) {
    return app.inject({
      method: 'GET',
      url: `/api/v1/assets/${assetId}/image${query}`,
      headers: auth,
    });
  }

  it('TC-029 rejects SVG/GIF/text/truncated/polyglot and over-5MB uploads', async () => {
    const jpeg = await jpegFixture({ width: 96, height: 96 });
    const cases: Array<{
      label: string;
      buffer: Buffer;
      status: number;
      code: string;
    }> = [
      {
        label: 'SVG',
        buffer: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg">SVG_SECRET_MARKER</svg>'),
        status: HttpStatus.ImageTypeNotAllowed,
        code: ErrorCode.IMAGE_TYPE_NOT_ALLOWED,
      },
      {
        label: 'GIF',
        buffer: Buffer.from('GIF89a\x01\x00\x01\x00\x00\x00\x00;'),
        status: HttpStatus.ImageTypeNotAllowed,
        code: ErrorCode.IMAGE_TYPE_NOT_ALLOWED,
      },
      {
        label: 'text',
        buffer: Buffer.from('hello, not an image'),
        status: HttpStatus.ImageTypeNotAllowed,
        code: ErrorCode.IMAGE_TYPE_NOT_ALLOWED,
      },
      {
        label: 'truncated JPEG',
        buffer: jpeg.subarray(0, Math.floor(jpeg.length / 2)),
        status: HttpStatus.ImageTypeNotAllowed,
        code: ErrorCode.IMAGE_TYPE_NOT_ALLOWED,
      },
      {
        label: 'JPEG/HTML polyglot',
        buffer: Buffer.concat([
          jpeg,
          Buffer.from('<html><script>POLYGLOT_MARKER</script></html>'),
        ]),
        status: HttpStatus.ImageTypeNotAllowed,
        code: ErrorCode.IMAGE_TYPE_NOT_ALLOWED,
      },
      {
        label: 'oversize',
        buffer: Buffer.alloc(Limits.imageMaxBytes + 1, 0x41),
        status: HttpStatus.ImageTooLarge,
        code: ErrorCode.IMAGE_TOO_LARGE,
      },
    ];

    for (const testCase of cases) {
      const res = await uploadFile(testCase.buffer, {
        filename: 'photo.jpg',
        contentType: 'image/jpeg',
      });
      expect(res.statusCode, `${testCase.label}: ${res.body}`).toBe(testCase.status);
      const problem = res.json() as { code: string; status: number };
      expect(problem.code, testCase.label).toBe(testCase.code);
      expect(problem.status, testCase.label).toBe(testCase.status);
    }

    expect(await uploadRows()).toEqual([]);
    expect(storage.keys()).toEqual([]);
    expect(output).not.toContain('SVG_SECRET_MARKER');
    expect(output).not.toContain('POLYGLOT_MARKER');
  });

  it('TC-029 accepts JPEG and PNG by magic bytes, ignoring filename and Content-Type', async () => {
    const jpeg = await jpegFixture({ width: 1200, height: 800 });
    const jpegBody = await uploadOk(jpeg, { filename: 'notes.txt', contentType: 'text/plain' });
    expect(jpegBody.mime).toBe('image/jpeg');
    expect({ width: jpegBody.width, height: jpegBody.height }).toEqual({
      width: 1200,
      height: 800,
    });
    expect(jpegBody.bytes).toBeGreaterThan(0);
    expect(jpegBody.expiresAt).toBe(new Date(START + HOUR_MS).toISOString());

    const first = (await uploadRows())[0]!;
    expect(first).toMatchObject({
      mime: 'image/jpeg',
      width: 1200,
      height: 800,
      bytes: jpegBody.bytes,
      uploaded_by: ids.admin,
      asset_id: null,
      original_name: 'notes.txt',
    });
    expect(first.id).toBe(jpegBody.id);
    expect(first.created_at.toISOString()).toBe(new Date(START).toISOString());
    expect(first.expires_at.toISOString()).toBe(jpegBody.expiresAt);
    expect(first.object_key).toMatch(new RegExp(`^images/${UUID_SOURCE}\\.jpg$`));
    expect(first.thumb_key).toMatch(new RegExp(`^thumbs/${UUID_SOURCE}\\.jpg$`));
    expect(first.object_key).not.toContain('notes');

    const full = await storage.get(first.object_key);
    const thumb = await storage.get(first.thumb_key);
    expect(full?.length).toBe(jpegBody.bytes);
    expect(full?.subarray(0, 3)).toEqual(Buffer.from([0xff, 0xd8, 0xff]));
    expect(full?.equals(jpeg)).toBe(false);
    expect(thumb?.length).toBeGreaterThan(0);
    expect(storage.contentType(first.object_key)).toBe('image/jpeg');
    expect(storage.contentType(first.thumb_key)).toBe('image/jpeg');

    const png = await pngFixture({ width: 640, height: 480, alpha: true });
    const pngBody = await uploadOk(png, { filename: 'photo.jpg', contentType: 'image/jpeg' });
    expect(pngBody.mime).toBe('image/png');
    expect({ width: pngBody.width, height: pngBody.height }).toEqual({
      width: 640,
      height: 480,
    });

    const rows = await uploadRows();
    expect(rows).toHaveLength(2);
    const second = rows[1]!;
    expect(second.mime).toBe('image/png');
    expect(second.object_key).toMatch(new RegExp(`^images/${UUID_SOURCE}\\.png$`));
    expect(second.thumb_key).toMatch(new RegExp(`^thumbs/${UUID_SOURCE}\\.png$`));
    const pngFull = await storage.get(second.object_key);
    expect(pngFull?.subarray(0, 8)).toEqual(Buffer.from('89504e470d0a1a0a', 'hex'));
    expect(storage.contentType(second.object_key)).toBe('image/png');
    const pngMeta = await sharp(pngFull!).metadata();
    expect(pngMeta.format).toBe('png');
    expect(pngMeta.hasAlpha).toBe(true);
    const pngThumb = await sharp((await storage.get(second.thumb_key))!).metadata();
    expect({ width: pngThumb.width, height: pngThumb.height }).toEqual({
      width: 256,
      height: 192,
    });
    expect(storage.keys()).toHaveLength(4);
  });

  it('TC-123 strips EXIF/GPS, auto-orients, caps at 4,000px, makes 256px thumbnail and hides original name in keys', async () => {
    const jpeg = await jpegFixture({
      width: 1200,
      height: 800,
      orientation: 6,
      exifSentinel: 'GeoCamSecret',
    });
    const inputMeta = await sharp(jpeg).metadata();
    expect(inputMeta.exif?.includes(Buffer.from([0x25, 0x88]))).toBe(true);

    const body = await uploadOk(jpeg, { filename: 'GeoCamSecret original.jpg' });
    expect({ width: body.width, height: body.height }).toEqual({ width: 800, height: 1200 });
    const uploaded = (await uploadRows())[0]!;
    expect(uploaded.object_key).toMatch(new RegExp(`^images/${UUID_SOURCE}\\.jpg$`));
    expect(uploaded.thumb_key).toMatch(new RegExp(`^thumbs/${UUID_SOURCE}\\.jpg$`));
    expect(uploaded.object_key).not.toContain('GeoCam');
    expect(uploaded.thumb_key).not.toContain('GeoCam');
    expect(uploaded.original_name).toBe('GeoCamSecret original.jpg');

    const full = (await storage.get(uploaded.object_key))!;
    const thumb = (await storage.get(uploaded.thumb_key))!;
    const fullMeta = await sharp(full).metadata();
    expect({ width: fullMeta.width, height: fullMeta.height }).toEqual({
      width: 800,
      height: 1200,
    });
    expect(fullMeta.exif).toBeUndefined();
    expect(fullMeta.orientation).toBeUndefined();
    expect(fullMeta.icc).toBeUndefined();
    expect(fullMeta.xmp).toBeUndefined();
    expect(fullMeta.iptc).toBeUndefined();
    expect(full.includes(Buffer.from('GeoCamSecret'))).toBe(false);

    const thumbMeta = await sharp(thumb).metadata();
    expect(Math.max(thumbMeta.width ?? 0, thumbMeta.height ?? 0)).toBe(Limits.imageThumbnailSize);
    expect(thumbMeta.exif).toBeUndefined();
    expect(thumb.includes(Buffer.from('GeoCamSecret'))).toBe(false);
    expect(output).not.toContain('GeoCamSecret');

    const large = await jpegFixture({ width: 5000, height: 1000 });
    const largeBody = await uploadOk(large, { filename: 'large.jpg' });
    expect({ width: largeBody.width, height: largeBody.height }).toEqual({
      width: 4000,
      height: 800,
    });
    const rows = await uploadRows();
    const largeRow = rows.find((row) => row.id === largeBody.id)!;
    const largeThumbMeta = await sharp((await storage.get(largeRow.thumb_key))!).metadata();
    expect(Math.max(largeThumbMeta.width ?? 0, largeThumbMeta.height ?? 0)).toBe(256);
  });

  it('TC-123 validates multipart field/file shape and admin-only access', async () => {
    const jpeg = await jpegFixture({ width: 64, height: 64 });

    const missing = await uploadRequest([]);
    expect(missing.statusCode).toBe(HttpStatus.ValidationError);
    expect(missing.json()).toMatchObject({
      code: ErrorCode.VALIDATION_ERROR,
      fields: { file: 'required' },
    });

    const wrongName = await uploadFile(jpeg, { name: 'image' });
    expect(wrongName.statusCode).toBe(HttpStatus.ValidationError);
    expect(wrongName.json()).toMatchObject({
      code: ErrorCode.VALIDATION_ERROR,
      fields: { file: 'invalid_type' },
    });

    const twoFiles = await uploadRequest([
      { name: 'file', filename: 'a.jpg', contentType: 'image/jpeg', data: jpeg },
      { name: 'file', filename: 'b.jpg', contentType: 'image/jpeg', data: jpeg },
    ]);
    expect(twoFiles.statusCode, twoFiles.body).toBe(HttpStatus.ValidationError);
    expect(twoFiles.json()).toMatchObject({
      code: ErrorCode.VALIDATION_ERROR,
      fields: { file: 'invalid_type' },
    });

    const jsonBody = await app.inject({
      method: 'POST',
      url: '/api/v1/uploads/images',
      headers: { ...admin, 'content-type': 'application/json' },
      payload: '{}',
    });
    expect(jsonBody.statusCode).toBe(HttpStatus.BadRequest);
    expect(jsonBody.json()).toMatchObject({ code: ErrorCode.BAD_REQUEST });

    const viewerUpload = await uploadFile(jpeg, { auth: viewer });
    expect(viewerUpload.statusCode).toBe(HttpStatus.Forbidden);
    expect(viewerUpload.json()).toMatchObject({ code: ErrorCode.FORBIDDEN });

    expect(await uploadRows()).toEqual([]);
    expect(storage.keys()).toEqual([]);
  });

  it('TC-123 serves full/thumb images privately and hides missing, archived or image-less assets', async () => {
    const jpeg = await jpegFixture({ width: 640, height: 480 });
    const stagedJpeg = await uploadOk(jpeg);
    const { assetId } = await insertAsset();
    const attached = await attachUpload(assetId, stagedJpeg.id);
    const row = (await uploadRows())[0]!;
    const full = (await storage.get(row.object_key))!;
    const thumb = (await storage.get(row.thumb_key))!;

    const fullRes = await getImage(assetId, '', admin);
    expect(fullRes.statusCode).toBe(200);
    expect(fullRes.rawPayload.equals(full)).toBe(true);
    expect(fullRes.headers['content-type']).toBe('image/jpeg');
    expect(fullRes.headers['cache-control']).toBe('private, no-store');
    expect(fullRes.headers['x-content-type-options']).toBe('nosniff');
    expect(fullRes.headers['content-length']).toBe(String(full.length));

    const thumbRes = await getImage(assetId, '?size=thumb', viewer);
    expect(thumbRes.statusCode).toBe(200);
    expect(thumbRes.rawPayload.equals(thumb)).toBe(true);
    expect(thumbRes.rawPayload.length).toBeLessThan(full.length);
    expect(thumbRes.headers['content-type']).toBe('image/jpeg');
    expect(thumbRes.headers['cache-control']).toBe('private, no-store');
    expect(thumbRes.headers['x-content-type-options']).toBe('nosniff');

    const badQuery = await getImage(assetId, '?size=original', viewer);
    expect(badQuery.statusCode).toBe(HttpStatus.ValidationError);
    expect(badQuery.json()).toMatchObject({ code: ErrorCode.VALIDATION_ERROR });

    const pngStaged = await uploadOk(await pngFixture({ width: 320, height: 240 }), {
      filename: 'image.png',
      contentType: 'image/png',
    });
    const pngAsset = await insertAsset();
    await attachUpload(pngAsset.assetId, pngStaged.id);
    const pngRow = (await uploadRows()).find((candidate) => candidate.id === pngStaged.id)!;
    const pngRes = await getImage(pngAsset.assetId, '', viewer);
    expect(pngRes.statusCode).toBe(200);
    expect(pngRes.headers['content-type']).toBe('image/png');
    expect(pngRes.headers['cache-control']).toBe('private, no-store');
    expect(pngRes.headers['x-content-type-options']).toBe('nosniff');
    expect(pngRes.rawPayload.equals((await storage.get(pngRow.object_key))!)).toBe(true);

    const anonymous = await getImage(assetId, '', {});
    expect(anonymous.statusCode).toBe(HttpStatus.Unauthorized);
    expect(anonymous.json()).toMatchObject({ code: ErrorCode.UNAUTHENTICATED });

    const imageLess = await insertAsset();
    const imageLessRes = await getImage(imageLess.assetId, '', viewer);
    expect(imageLessRes.statusCode).toBe(HttpStatus.NotFound);
    expect(imageLessRes.json()).toMatchObject({ code: ErrorCode.ASSET_NOT_FOUND });
    const missingRes = await getImage(randomUUID(), '', viewer);
    expect(missingRes.statusCode).toBe(HttpStatus.NotFound);
    expect(missingRes.json()).toMatchObject({ code: ErrorCode.ASSET_NOT_FOUND });

    // Archiving hides the image route but keeps stored objects and the upload row.
    await database.db
      .updateTable('assets')
      .set({ archived_at: now(), archived_by: ids.admin })
      .where('id', '=', assetId)
      .execute();
    const archivedRes = await getImage(assetId, '', viewer);
    expect(archivedRes.statusCode).toBe(HttpStatus.NotFound);
    expect(archivedRes.json()).toMatchObject({ code: ErrorCode.ASSET_NOT_FOUND });
    expect(await storage.get(row.object_key)).toBeDefined();
    expect(await storage.get(row.thumb_key)).toBeDefined();

    // A missing stored object also answers 404 without leaking internals.
    const goneStaged = await uploadOk(await jpegFixture({ width: 200, height: 200 }));
    const goneAsset = await insertAsset();
    await attachUpload(goneAsset.assetId, goneStaged.id);
    const goneRow = (await uploadRows()).find((candidate) => candidate.id === goneStaged.id)!;
    await storage.delete(goneRow.object_key);
    const goneRes = await getImage(goneAsset.assetId, '', viewer);
    expect(goneRes.statusCode).toBe(HttpStatus.NotFound);
    expect(goneRes.json()).toMatchObject({ code: ErrorCode.ASSET_NOT_FOUND });
    void attached;
  });

  it('TC-123 cleans expired staged uploads without touching attached or fresh ones', async () => {
    const oldStaged = await uploadOk(await jpegFixture({ width: 100, height: 100 }));
    const attachedBody = await uploadOk(await jpegFixture({ width: 120, height: 90 }));
    const { assetId } = await insertAsset();
    await attachUpload(assetId, attachedBody.id);
    const rowsBefore = await uploadRows();
    const oldRow = rowsBefore.find((row) => row.id === oldStaged.id)!;
    const attachedRow = rowsBefore.find((row) => row.id === attachedBody.id)!;

    clockNow = START + 2 * HOUR_MS;
    // The idle session timed out while the clock moved; sign in again for the remaining calls.
    admin = await session(ids.admin);
    viewer = await session(ids.viewer);
    const fresh = await uploadOk(await pngFixture({ width: 80, height: 60 }), {
      filename: 'fresh.png',
      contentType: 'image/png',
    });

    const removed = await app.uploads.cleanupExpiredStaged();
    expect(removed).toBe(1);
    const remaining = await uploadRows();
    expect(remaining.map((row) => row.id).sort()).toEqual([attachedBody.id, fresh.id].sort());
    expect(await storage.get(oldRow.object_key)).toBeUndefined();
    expect(await storage.get(oldRow.thumb_key)).toBeUndefined();
    expect(await storage.get(attachedRow.object_key)).toBeDefined();
    expect(await storage.get(attachedRow.thumb_key)).toBeDefined();
    expect(await app.uploads.cleanupExpiredStaged()).toBe(0);

    // Attached uploads are served even after their staging expiry.
    const imageRes = await getImage(assetId, '', viewer);
    expect(imageRes.statusCode).toBe(200);
  });

  it('TC-123 failed storage writes and failed staging inserts leave no rows or objects', async () => {
    const jpeg = await jpegFixture({ width: 64, height: 64 });

    class FailOnThumbStorage extends MemoryStorage {
      override async put(key: string, body: Buffer, contentType: string): Promise<void> {
        if (key.startsWith('thumbs/')) throw new Error('simulated storage failure');
        await super.put(key, body, contentType);
      }
    }

    const failingStorage = new FailOnThumbStorage();
    const failingService = new UploadService(database.db, failingStorage, now);
    await expect(
      failingService.stage(ids.admin, { buffer: jpeg, filename: 'a.jpg' })
    ).rejects.toThrow('simulated storage failure');
    expect(failingStorage.keys()).toEqual([]);
    expect(await uploadRows()).toEqual([]);

    const service = new UploadService(database.db, storage, now);
    // A valid UUID that is not a user makes the insert fail after both objects were written.
    await expect(
      service.stage(randomUUID(), { buffer: jpeg, filename: 'b.jpg' })
    ).rejects.toThrow();
    expect(storage.keys()).toEqual([]);
    expect(await uploadRows()).toEqual([]);
  });

  it('TC-123 failed asset save rolls back attachment and staged cleanup removes objects', async () => {
    const staged = await uploadOk(await jpegFixture({ width: 160, height: 120 }));
    const row = (await uploadRows())[0]!;
    const categoryId = (
      await database.db
        .insertInto('categories')
        .values({ name_ar: 'فئة مؤقتة', name_en: 'Temporary category' })
        .returning('id')
        .executeTakeFirstOrThrow()
    ).id;

    await expect(
      inTransaction(database.db, async (trx) => {
        const { id: assetId } = await trx
          .insertInto('assets')
          .values(assetValues(categoryId, 1))
          .returning('id')
          .executeTakeFirstOrThrow();
        await app.uploads.claimForAsset(trx, {
          uploadId: staged.id,
          actorId: ids.admin,
          assetId,
        });
        throw new Error('asset save failed');
      })
    ).rejects.toThrow('asset save failed');

    expect(await database.db.selectFrom('assets').selectAll().execute()).toEqual([]);
    const stillStaged = (await uploadRows())[0]!;
    expect(stillStaged.id).toBe(staged.id);
    expect(stillStaged.asset_id).toBeNull();
    expect(await storage.get(row.object_key)).toBeDefined();
    expect(await storage.get(row.thumb_key)).toBeDefined();

    await app.uploads.discardStagedUpload(staged.id);
    expect(await uploadRows()).toEqual([]);
    expect(await storage.get(row.object_key)).toBeUndefined();
    expect(await storage.get(row.thumb_key)).toBeUndefined();
    await app.uploads.discardStagedUpload(staged.id);
    await app.uploads.discardStagedUpload('not-a-uuid');
  });

  it('TC-039 replacing/removing an image serves the new image and deletes replaced/removed objects', async () => {
    const firstBody = await uploadOk(
      await jpegFixture({ width: 320, height: 240, color: { r: 220, g: 30, b: 30 } })
    );
    const firstRow = (await uploadRows())[0]!;
    const firstFull = (await storage.get(firstRow.object_key))!;
    const firstThumb = (await storage.get(firstRow.thumb_key))!;
    const { assetId } = await insertAsset();
    await attachUpload(assetId, firstBody.id);
    const oldKeys = [firstRow.object_key, firstRow.thumb_key];

    expect((await getImage(assetId, '', viewer)).rawPayload.equals(firstFull)).toBe(true);

    const secondBody = await uploadOk(
      await jpegFixture({ width: 640, height: 420, color: { r: 20, g: 60, b: 230 } }),
      { filename: 'replacement.jpg' }
    );
    const secondRow = (await uploadRows()).find((row) => row.id === secondBody.id)!;
    const secondFull = (await storage.get(secondRow.object_key))!;
    const secondThumb = (await storage.get(secondRow.thumb_key))!;

    const attached = await inTransaction(database.db, async (trx) => {
      const claimed = await app.uploads.claimForAsset(trx, {
        uploadId: secondBody.id,
        actorId: ids.admin,
        assetId,
      });
      await trx
        .updateTable('assets')
        .set({
          image_key: claimed.imageKey,
          thumb_key: claimed.thumbKey,
          version: sql`version + 1`,
        })
        .where('id', '=', assetId)
        .execute();
      return claimed;
    });
    expect(attached.imageKey).toBe(secondRow.object_key);
    await app.uploads.releaseAssetImage(assetId, secondBody.id);

    for (const key of oldKeys) expect(await storage.get(key)).toBeUndefined();
    const rowsAfterReplace = await uploadRows();
    expect(rowsAfterReplace.map((row) => row.id)).toEqual([secondBody.id]);
    expect(rowsAfterReplace[0]!.asset_id).toBe(assetId);
    const replacedRes = await getImage(assetId, '', viewer);
    expect(replacedRes.statusCode).toBe(200);
    expect(replacedRes.rawPayload.equals(secondFull)).toBe(true);
    expect(replacedRes.rawPayload.equals(firstFull)).toBe(false);
    expect((await getImage(assetId, '?size=thumb', viewer)).rawPayload.equals(secondThumb)).toBe(
      true
    );

    // Removing the image clears asset keys and post-commit cleanup deletes the remaining row/objects.
    await database.db
      .updateTable('assets')
      .set({ image_key: null, thumb_key: null, version: sql`version + 1` })
      .where('id', '=', assetId)
      .execute();
    await app.uploads.releaseAssetImage(assetId);
    expect(await uploadRows()).toEqual([]);
    expect(await storage.get(secondRow.object_key)).toBeUndefined();
    expect(await storage.get(secondRow.thumb_key)).toBeUndefined();
    const removedRes = await getImage(assetId, '', viewer);
    expect(removedRes.statusCode).toBe(HttpStatus.NotFound);
    expect(removedRes.json()).toMatchObject({ code: ErrorCode.ASSET_NOT_FOUND });
    void firstThumb;
  });

  it('claimForAsset rejects unusable uploads and discardStagedUpload leaves attached uploads alone', async () => {
    const staged = await uploadOk(await jpegFixture({ width: 100, height: 100 }));
    const row = (await uploadRows())[0]!;
    const { assetId } = await insertAsset();

    const claimError = (uploadId: string, actorId = ids.admin) =>
      inTransaction(database.db, (trx) =>
        app.uploads.claimForAsset(trx, { uploadId, actorId, assetId })
      );

    await expect(claimError('not-a-uuid')).rejects.toMatchObject({
      status: HttpStatus.ValidationError,
      code: ErrorCode.VALIDATION_ERROR,
      options: { fields: { imageUploadId: 'not_found' } },
    });
    await expect(claimError(randomUUID())).rejects.toMatchObject({
      status: HttpStatus.ValidationError,
      options: { fields: { imageUploadId: 'not_found' } },
    });
    await expect(claimError(staged.id, ids.secondAdmin)).rejects.toMatchObject({
      status: HttpStatus.ValidationError,
      options: { fields: { imageUploadId: 'not_owner' } },
    });

    await attachUpload(assetId, staged.id);
    await expect(claimError(staged.id)).rejects.toMatchObject({
      status: HttpStatus.ValidationError,
      options: { fields: { imageUploadId: 'already_attached' } },
    });

    // Discarding an attached upload is a no-op.
    await app.uploads.discardStagedUpload(staged.id);
    expect((await uploadRows())[0]?.id).toBe(staged.id);
    expect(await storage.get(row.object_key)).toBeDefined();

    const expiring = await uploadOk(await jpegFixture({ width: 90, height: 90 }));
    clockNow = START + HOUR_MS + 1;
    await expect(claimError(expiring.id)).rejects.toMatchObject({
      status: HttpStatus.ValidationError,
      options: { fields: { imageUploadId: 'expired' } },
    });
  });
});
