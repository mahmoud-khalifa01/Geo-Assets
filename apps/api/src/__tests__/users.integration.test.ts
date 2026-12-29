import type { FastifyInstance } from 'fastify';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { hashPassword } from '../auth/password.js';
import { SessionService } from '../auth/session-service.js';
import { SESSION_COOKIE } from '../auth/web-transport.js';
import { systemClock } from '../clock.js';
import { createTestDatabase, type TestDatabase } from '../db/__tests__/test-database.js';
import { resetSchema, runMigrations } from '../db/migrator.js';
import { buildApp } from '../index.js';
import { testConfig } from './test-config.js';

const PASSWORD = 'Correct1Horse';
const NEW_PASSWORD = 'Another2Horse';
const MISSING_ID = '7b0c1c5e-3f0e-4c55-9b53-0d6c1c0f7a11';

type Session = { cookie: string; 'x-csrf-token': string };

describe('TASK-006 users API', () => {
  let database: TestDatabase;
  let app: FastifyInstance;
  let passwordHash: string;
  let output: string;
  let ids: { admin: string; second: string; viewer: string };
  let admin: Session;

  beforeAll(async () => {
    database = await createTestDatabase('users');
    passwordHash = await hashPassword(PASSWORD);
  });

  beforeEach(async () => {
    await resetSchema(database.migrator);
    await runMigrations(database.migrator);
    output = '';
    app = await buildApp({
      config: { ...testConfig, logLevel: 'info', perIpLoginLimit: 1000 },
      db: database.db,
      logStream: { write: (line) => void (output += line) },
    });
    const add = async (name: string, username: string, role: 'admin' | 'viewer') =>
      (
        await database.db
          .insertInto('users')
          .values({ name, username, role, password_hash: passwordHash })
          .returning('id')
          .executeTakeFirstOrThrow()
      ).id;
    ids = {
      admin: await add('Amal', 'amal', 'admin'),
      second: await add('Badr', 'badr', 'admin'),
      viewer: await add('سارة العتيبي', 'sara_1', 'viewer'),
    };
    admin = await session(ids.admin);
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
    headers: Session = admin
  ) => app.inject({ method, url: `/api/v1${path}`, headers, ...(payload && { payload }) });

  const login = (username: string, password: string) =>
    app.inject({ method: 'POST', url: '/api/v1/auth/login', payload: { username, password } });

  const isSignedIn = async (headers: Session) =>
    (await send('GET', '/auth/me', undefined, headers)).statusCode === 200;

  const row = (id: string) =>
    database.db.selectFrom('users').selectAll().where('id', '=', id).executeTakeFirstOrThrow();

  const securityEvents = () =>
    output
      .split('\n')
      .filter(Boolean)
      .map((line) => JSON.parse(line))
      .filter((line) => line.event === 'security');

  describe('create', () => {
    const valid = {
      name: ' Khalid ',
      username: ' Khalid.M ',
      role: 'viewer',
      password: NEW_PASSWORD,
    };

    it('TC-013 TC-005 creates a user who can sign in at once', async () => {
      const res = await send('POST', '/users', valid);
      expect(res.statusCode).toBe(201);
      expect(res.json()).toEqual({
        id: expect.any(String),
        name: 'Khalid',
        username: 'khalid.m',
        role: 'viewer',
        state: 'active',
        lastSignInAt: null,
        createdAt: expect.stringMatching(/Z$/),
        updatedAt: expect.stringMatching(/Z$/),
      });
      const stored = await row(res.json().id);
      expect(stored).toMatchObject({
        preferred_lang: 'ar',
        created_by: ids.admin,
        updated_by: ids.admin,
      });
      expect(stored.password_hash).toMatch(/^\$argon2id\$v=19\$m=19456,t=2,p=1\$/);
      const signedIn = await login('khalid.m', NEW_PASSWORD);
      expect(signedIn.statusCode).toBe(200);
      expect(Object.keys(signedIn.json())).not.toContain('mustChangePassword');
    });

    it('TC-014 rejects a used username in any letter case', async () => {
      const res = await send('POST', '/users', { ...valid, username: 'SARA_1' });
      expect(res.statusCode).toBe(409);
      expect(res.json().code).toBe('USERNAME_TAKEN');
    });

    it('TC-014 lets only one of two simultaneous requests take a username', async () => {
      const results = await Promise.all([
        send('POST', '/users', valid),
        send('POST', '/users', valid),
      ]);
      expect(results.map((res) => res.statusCode).sort()).toEqual([201, 409]);
    });

    it('names every invalid field', async () => {
      const res = await send('POST', '/users', {
        name: '   ',
        username: 'no spaces',
        role: 'owner',
        password: 'short1',
      });
      expect(res.statusCode).toBe(422);
      expect(Object.keys(res.json().fields)).toEqual(['name', 'username', 'role', 'password']);
    });

    it('answers 400, not 500, to text the database cannot store', async () => {
      const res = await send('POST', '/users', { ...valid, name: 'a\u0000b' });
      expect(res.statusCode).toBe(400);
      expect((await send('GET', '/users?q=%00')).statusCode).toBe(400);
    });
  });

  describe('update', () => {
    it('edits name and username, and can keep the same username', async () => {
      const res = await send('PATCH', `/users/${ids.viewer}`, { name: 'Sara', username: 'SARA_1' });
      expect(res.json()).toMatchObject({ name: 'Sara', username: 'sara_1', role: 'viewer' });
      expect((await row(ids.viewer)).updated_by).toBe(ids.admin);
      const taken = await send('PATCH', `/users/${ids.viewer}`, { username: 'Badr' });
      expect(taken.json()).toMatchObject({ status: 409, code: 'USERNAME_TAKEN' });
    });

    it('ignores fields that cannot be edited', async () => {
      const res = await send('PATCH', `/users/${ids.viewer}`, {
        name: 'Sara',
        password_hash: 'x',
        failed_login_count: 3,
      });
      expect(res.statusCode).toBe(200);
      expect(await row(ids.viewer)).toMatchObject({
        password_hash: passwordHash,
        failed_login_count: 0,
      });
    });

    it('TC-015 TC-012 changes a role without ending the session', async () => {
      const viewer = await session(ids.viewer);
      expect((await send('GET', '/users', undefined, viewer)).statusCode).toBe(403);
      await send('PATCH', `/users/${ids.viewer}`, { role: 'admin' });
      expect((await send('GET', '/users', undefined, viewer)).statusCode).toBe(200);
    });

    it('TC-015 TC-017 refuses own role change and own deactivation', async () => {
      const role = await send('PATCH', `/users/${ids.admin}`, { role: 'viewer' });
      expect(role.json()).toMatchObject({ status: 409, code: 'SELF_ROLE_CHANGE_FORBIDDEN' });
      const state = await send('PATCH', `/users/${ids.admin}`, { name: 'X', state: 'inactive' });
      expect(state.json()).toMatchObject({ status: 409, code: 'SELF_DEACTIVATION_FORBIDDEN' });
      expect(await row(ids.admin)).toMatchObject({ name: 'Amal', role: 'admin', state: 'active' });
      // Sending the current values is not a change.
      const same = await send('PATCH', `/users/${ids.admin}`, { role: 'admin', state: 'active' });
      expect(same.statusCode).toBe(200);
    });

    it.each([{ state: 'inactive' }, { role: 'viewer' }])(
      'TC-017 two Admins removing each other at once leaves one (%o)',
      async (patch) => {
        for (let round = 0; round < 10; round += 1) {
          await database.db
            .updateTable('users')
            .set({ role: 'admin', state: 'active' })
            .where('id', 'in', [ids.admin, ids.second])
            .execute();
          const [first, second] = [await session(ids.admin), await session(ids.second)];
          const results = await Promise.all([
            send('PATCH', `/users/${ids.second}`, patch, first),
            send('PATCH', `/users/${ids.admin}`, patch, second),
          ]);
          const statuses = results.map((res) => res.statusCode).sort();
          // The loser is refused as last Admin, or earlier because it already lost access.
          expect(statuses[0]).toBe(200);
          expect([401, 403, 409]).toContain(statuses[1]);
          const left = await database.db
            .selectFrom('users')
            .select('id')
            .where('role', '=', 'admin')
            .where('state', '=', 'active')
            .execute();
          expect(left).toHaveLength(1);
        }
      }
    );

    it('TC-016 TC-003 TC-136 deactivation signs out and blocks; reactivation restores', async () => {
      const open = [await session(ids.viewer), await session(ids.viewer)];
      const res = await send('PATCH', `/users/${ids.viewer}`, { state: 'inactive' });
      expect(res.json().state).toBe('inactive');
      for (const headers of open) expect(await isSignedIn(headers)).toBe(false);
      const refused = await login('sara_1', PASSWORD);
      expect(refused.json()).toMatchObject({ status: 401, code: 'INVALID_CREDENTIALS' });
      for (let i = 0; i < 5; i += 1) await login('sara_1', PASSWORD);

      const back = await send('PATCH', `/users/${ids.viewer}`, { state: 'active' });
      expect(back.json()).toMatchObject({ id: ids.viewer, username: 'sara_1', state: 'active' });
      // Old sessions stay ended, and attempts made meanwhile do not lock the account.
      for (const headers of open) expect(await isSignedIn(headers)).toBe(false);
      expect((await login('sara_1', PASSWORD)).statusCode).toBe(200);
    });

    it('answers 404 to unknown users and has no delete', async () => {
      const patch = await send('PATCH', `/users/${MISSING_ID}`, { state: 'inactive' });
      expect(patch.json()).toMatchObject({ status: 404, code: 'NOT_FOUND' });
      const reset = await send('POST', `/users/${MISSING_ID}/password`, { password: PASSWORD });
      expect(reset.statusCode).toBe(404);
      expect((await send('PATCH', '/users/1', { name: 'X' })).statusCode).toBe(422);
      expect((await send('DELETE', `/users/${ids.viewer}`)).statusCode).toBe(404);
      expect((await row(ids.viewer)).state).toBe('active');
    });
  });

  describe('password reset', () => {
    it('TC-135 replaces the password, lifts the lockout and signs out', async () => {
      const open = await session(ids.viewer);
      for (let i = 0; i < 5; i += 1) await login('sara_1', 'Wrong1Password');
      expect((await login('sara_1', PASSWORD)).statusCode).toBe(423);

      const res = await send('POST', `/users/${ids.viewer}/password`, { password: NEW_PASSWORD });
      expect(res.statusCode).toBe(204);
      expect(await isSignedIn(open)).toBe(false);
      expect((await login('sara_1', PASSWORD)).statusCode).toBe(401);
      expect((await login('sara_1', NEW_PASSWORD)).statusCode).toBe(200);
      expect(await isSignedIn(admin)).toBe(true);
    });

    it('TC-135 of the own account ends the own session', async () => {
      const res = await send('POST', `/users/${ids.admin}/password`, { password: NEW_PASSWORD });
      expect(res.statusCode).toBe(204);
      expect(String(res.headers['set-cookie'])).toContain(`${SESSION_COOKIE}=;`);
      expect(await isSignedIn(admin)).toBe(false);
    });

    it('TC-120 enforces the password policy', async () => {
      for (const password of ['Short1', 'OnlyLetters', '1234567890']) {
        const res = await send('POST', `/users/${ids.viewer}/password`, { password });
        expect(res.json()).toMatchObject({ status: 422, code: 'VALIDATION_ERROR' });
      }
      expect((await row(ids.viewer)).password_hash).toBe(passwordHash);
    });
  });

  describe('list', () => {
    const names = async (query: string) =>
      (await send('GET', `/users${query}`)).json().items.map((u: { name: string }) => u.name);

    it('TC-018 returns the listed fields only, without the password hash', async () => {
      await login('sara_1', PASSWORD);
      const res = await send('GET', '/users');
      expect(res.json()).toMatchObject({ page: 1, pageSize: 25, total: 3, totalPages: 1 });
      const sara = res.json().items.find((u: { id: string }) => u.id === ids.viewer);
      expect(Object.keys(sara).sort()).toEqual([
        'createdAt',
        'id',
        'lastSignInAt',
        'name',
        'role',
        'state',
        'updatedAt',
        'username',
      ]);
      expect(Date.parse(sara.lastSignInAt)).toBeGreaterThan(Date.now() - 60_000);
      expect(res.body).not.toContain('argon2');
    });

    it('TC-018 searches name and username, and filters by role and state', async () => {
      expect(await names('?q=AMAL')).toEqual(['Amal']);
      expect(await names(`?q=${encodeURIComponent('العتيبي')}`)).toEqual(['سارة العتيبي']);
      expect(await names('?q=sara')).toEqual(['سارة العتيبي']);
      expect(await names('?role=admin')).toEqual(['Amal', 'Badr']);
      expect(await names('?role=admin&q=bad')).toEqual(['Badr']);
      expect(await names('?state=inactive')).toEqual([]);
    });

    it('treats search wildcards as plain text', async () => {
      expect(await names('?q=%25')).toEqual([]);
      expect(await names('?q=a_1')).toEqual(['سارة العتيبي']);
      expect(await names('?q=a_a')).toEqual([]);
      expect(await names('?q=%5C')).toEqual([]);
    });

    it('pages through everyone exactly once', async () => {
      await database.db
        .insertInto('users')
        .values(
          Array.from({ length: 57 }, (_, i) => ({
            name: 'Same Name',
            username: `user.${i}`,
            password_hash: 'unused',
          }))
        )
        .execute();
      const seen = new Set<string>();
      for (const page of [1, 2, 3]) {
        const res = (await send('GET', `/users?page=${page}`)).json();
        expect(res).toMatchObject({ total: 60, totalPages: 3 });
        for (const { id } of res.items) seen.add(id);
      }
      expect(seen.size).toBe(60);
      expect((await send('GET', '/users?page=4')).json().items).toEqual([]);
    });
  });

  it('TC-125 logs who changed whom, without passwords', async () => {
    const created = await send('POST', '/users', {
      name: 'Khalid',
      username: 'khalid',
      role: 'viewer',
      password: NEW_PASSWORD,
    });
    const targetId = created.json().id;
    await send('PATCH', `/users/${targetId}`, { role: 'admin', state: 'inactive' });
    await send('PATCH', `/users/${targetId}`, { name: 'Renamed' });
    await send('POST', `/users/${targetId}/password`, { password: PASSWORD });
    await send('PATCH', `/users/${ids.admin}`, { role: 'viewer' });

    expect(securityEvents().map((e) => [e.type, e.reason])).toEqual([
      ['user_create', 'viewer'],
      ['user_role_change', 'viewer to admin'],
      ['user_state_change', 'active to inactive'],
      ['password_reset', undefined],
    ]);
    for (const event of securityEvents()) {
      expect(event).toMatchObject({ actorId: ids.admin, targetId });
    }
    expect(output).not.toMatch(/Correct1Horse|Another2Horse|argon2id/);
  });
});
