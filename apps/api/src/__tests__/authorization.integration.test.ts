import type { FastifyInstance, HTTPMethods } from 'fastify';
import { sql } from 'kysely';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { getVisibleAsset } from '../assets/visible-asset.js';
import { SessionService } from '../auth/session-service.js';
import { SESSION_COOKIE } from '../auth/web-transport.js';
import { systemClock } from '../clock.js';
import { createTestDatabase, type TestDatabase } from '../db/__tests__/test-database.js';
import { runMigrations } from '../db/migrator.js';
import { buildApp } from '../index.js';
import { isPending, loadContract } from './contract.js';
import { testConfig } from './test-config.js';

const { operations } = await loadContract();
const ID = '7b0c1c5e-3f0e-4c55-9b53-0d6c1c0f7a11';
const isWrite = (method: string) => method !== 'GET';

/**
 * Role x operation matrix over the whole contract. Finished operations run against their real
 * routes. Pending ones get a stub behind the real guard, which proves the guard for those
 * roles but not the future handler; the stub disappears when the task leaves PENDING_TASKS.
 */
describe('TASK-005 authorisation', () => {
  let database: TestDatabase;
  let app: FastifyInstance;
  let sessions: SessionService;
  let stubCalls: string[];
  const userIds = { admin: '', viewer: '' };

  beforeAll(async () => {
    database = await createTestDatabase('rbac');
    await runMigrations(database.migrator);
    for (const role of ['admin', 'viewer'] as const) {
      const { id } = await database.db
        .insertInto('users')
        .values({ name: role, username: `${role}.one`, password_hash: 'unused', role })
        .returning('id')
        .executeTakeFirstOrThrow();
      userIds[role] = id;
    }
    app = await buildApp({ config: { ...testConfig, perIpLoginLimit: 1000 }, db: database.db });
    for (const { key, method, url, roles } of operations.filter(isPending)) {
      app.route({
        method: method as HTTPMethods,
        url,
        config: { roles },
        handler: async () => {
          stubCalls.push(key);
          return {};
        },
      });
    }
    app.get<{ Params: { id: string } }>(
      '/test/assets/:id',
      { config: { roles: ['viewer'] } },
      (request) => getVisibleAsset(database.db, request.params.id)
    );
    sessions = new SessionService(database.db, app.settings, systemClock);
  });

  beforeEach(() => {
    stubCalls = [];
  });

  afterAll(async () => {
    await app?.close();
    await database?.drop();
  });

  async function signIn(role: 'admin' | 'viewer') {
    const token = await sessions.createSession(userIds[role]);
    const user = await sessions.resolveRequestUser(token);
    return { cookie: `${SESSION_COOKIE}=${token}`, 'x-csrf-token': user?.csrfToken ?? '' };
  }

  async function send(method: string, url: string, headers: Record<string, string> = {}) {
    const res = await app.inject({
      method: method as 'GET',
      url: url.replace(':id', ID),
      headers,
    });
    return { status: res.statusCode, code: res.body ? res.json().code : undefined };
  }

  const stubRan = (operation: (typeof operations)[number]) =>
    expect(stubCalls).toEqual(isPending(operation) ? [operation.key] : []);

  describe.each(operations)('$key', (operation) => {
    const { method, url, roles } = operation;

    if (roles.includes('public')) {
      it('TC-121 is open to anonymous callers', async () => {
        expect([401, 403, 404]).not.toContain((await send(method, url)).status);
      });
      return;
    }

    it('TC-121 anonymous: 401', async () => {
      expect(await send(method, url)).toEqual({ status: 401, code: 'UNAUTHENTICATED' });
      expect(stubCalls).toEqual([]);
    });

    it.each(['admin', 'viewer'] as const)('TC-008 TC-011 TC-121 role %s', async (role) => {
      const result = await send(method, url, await signIn(role));
      if (roles.includes(role)) {
        // A finished operation may legitimately answer 404 for the random id used here
        // (e.g. DELETE an unknown category); hasRoute proves the path is registered.
        expect([401, 403]).not.toContain(result.status);
        expect(app.hasRoute({ method: method as HTTPMethods, url })).toBe(true);
        stubRan(operation);
      } else {
        expect(result).toEqual({ status: 403, code: 'FORBIDDEN' });
        expect(stubCalls).toEqual([]);
      }
    });

    if (isWrite(method)) {
      it('TC-122 refuses a write without a CSRF token', async () => {
        const { cookie } = await signIn('admin');
        expect(await send(method, url, { cookie })).toEqual({
          status: 403,
          code: 'INVALID_CSRF_TOKEN',
        });
        expect(stubCalls).toEqual([]);
      });
    }
  });

  it('TC-008 gives the Viewer no write except logout and language', () => {
    const writes = operations.filter((o) => isWrite(o.method) && o.roles.includes('viewer'));
    expect(writes.map((o) => o.operationId).sort()).toEqual(['logout', 'setLanguage']);
  });

  it('TC-009 lets the Viewer read the dashboard, map, list, details and images', () => {
    const reads = operations.filter((o) => !isWrite(o.method) && o.roles.includes('viewer'));
    expect(reads.map((o) => o.operationId).sort()).toEqual([
      'getAsset',
      'getAssetImage',
      'getConfig',
      'getDashboard',
      'getMapAssets',
      'getMe',
      'listAssets',
      'listCategories',
    ]);
  });

  it('TC-012 applies a role change to an open session on the next request', async () => {
    const headers = await signIn('viewer');
    const setRole = (role: 'admin' | 'viewer') =>
      database.db.updateTable('users').set({ role }).where('id', '=', userIds.viewer).execute();
    expect((await send('GET', '/api/v1/users', headers)).status).toBe(403);
    await setRole('admin');
    expect((await send('GET', '/api/v1/users', headers)).status).toBe(200);
    await setRole('viewer');
    expect((await send('GET', '/api/v1/users', headers)).status).toBe(403);
  });

  it('has no endpoint for features that are out of scope', async () => {
    const headers = await signIn('admin');
    for (const [method, path] of [
      ['POST', '/auth/register'],
      ['PUT', '/auth/password'],
      ['POST', '/auth/change-password'],
      ['DELETE', '/users/:id'],
      ['POST', '/assets/:id/restore'],
      ['GET', '/assets/:id/history'],
      ['GET', '/audit'],
    ]) {
      expect(await send(method, `/api/v1${path}`, headers), path).toEqual({
        status: 404,
        code: 'NOT_FOUND',
      });
    }
  });

  it('cannot be bypassed by writing the path or method differently', async () => {
    for (const [method, url] of [
      ['GET', '/api/v1/users/'],
      ['GET', '//api/v1/users'],
      ['GET', '/api/v1/USERS'],
      ['GET', '/api/v1/%75sers'],
      ['GET', '/api/v1/auth/../users'],
      ['GET', '/api/v1/users;x=1'],
      ['GET', '/api/v1/users?roles=public'],
      ['HEAD', '/api/v1/users'],
      ['OPTIONS', '/api/v1/users'],
    ]) {
      const res = await app.inject({ method: method as 'GET', url });
      expect([401, 404], `${method} ${url}`).toContain(res.statusCode);
    }
    expect(stubCalls).toEqual([]);
  });

  it('TC-040 TC-046 TC-121 answers archived and missing assets identically', async () => {
    const { id: categoryId } = await database.db
      .insertInto('categories')
      .values({ name_ar: 'أعمدة', name_en: 'Poles' })
      .returning('id')
      .executeTakeFirstOrThrow();
    const { id } = await database.db
      .insertInto('assets')
      .values({
        number: 'GA-00000001',
        name: 'Pole',
        name_norm: 'pole',
        category_id: categoryId,
        status: 'out_of_service',
        location: sql`ST_SetSRID(ST_MakePoint(46.6753, 24.7136), 4326)::geography`,
        created_by: userIds.admin,
        updated_by: userIds.admin,
      })
      .returning('id')
      .executeTakeFirstOrThrow();

    const headers = await signIn('viewer');
    const get = (assetId: string) => app.inject({ url: `/test/assets/${assetId}`, headers });
    // An out-of-service asset stays visible (RULE-011).
    expect((await get(id)).json()).toMatchObject({ id, number: 'GA-00000001' });

    await database.db
      .updateTable('assets')
      .set({ archived_at: new Date(), archived_by: userIds.admin })
      .where('id', '=', id)
      .execute();
    const archived = await get(id);
    expect(archived.json()).toMatchObject({ status: 404, code: 'ASSET_NOT_FOUND' });
    expect((await get(ID)).body).toBe(archived.body);
  });
});
