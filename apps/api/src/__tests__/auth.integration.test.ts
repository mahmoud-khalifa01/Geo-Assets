import type { FastifyInstance, InjectOptions } from 'fastify';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { CLEARED_LOCKOUT, forgetUnknownLogins } from '../auth/authenticator.js';
import { hashPassword } from '../auth/password.js';
import { SessionService } from '../auth/session-service.js';
import { createTestDatabase, type TestDatabase } from '../db/__tests__/test-database.js';
import { resetSchema, runMigrations } from '../db/migrator.js';
import { buildApp } from '../index.js';
import { testConfig } from './test-config.js';

const PASSWORD = 'Correct1Horse';
const MINUTE = 60_000;

describe('TASK-004 authentication API', () => {
  let database: TestDatabase;
  let app: FastifyInstance;
  let passwordHash: string;
  let output: string;
  let clock: number;
  let nextIp: number;

  const now = () => new Date(clock);
  const advance = (ms: number) => void (clock += ms);

  const startApp = (config = {}) =>
    buildApp({
      config: { ...testConfig, logLevel: 'info', ...config },
      db: database.db,
      now,
      logStream: { write: (line) => void (output += line) },
    });

  beforeAll(async () => {
    database = await createTestDatabase('auth');
    await runMigrations(database.migrator);
    passwordHash = await hashPassword(PASSWORD);
  });

  beforeEach(async () => {
    await resetSchema(database.migrator);
    await runMigrations(database.migrator);
    output = '';
    clock = Date.parse('2027-01-01T08:00:00Z');
    nextIp = 1;
    await database.db
      .insertInto('users')
      .values([
        { name: 'Admin', username: 'admin.one', password_hash: passwordHash, role: 'admin' },
        { name: 'Viewer', username: 'viewer.one', password_hash: passwordHash },
        { name: 'Old', username: 'old.one', password_hash: passwordHash, state: 'inactive' },
      ])
      .execute();
    app = await startApp();
  });

  afterEach(() => app.close());
  afterAll(() => database?.drop());

  /** Each login comes from its own address, so only the rate-limit test meets that limit. */
  const login = (username: string, password = PASSWORD, options: InjectOptions = {}) =>
    app.inject({
      method: 'POST',
      url: '/api/v1/auth/login',
      payload: { username, password },
      remoteAddress: `10.0.0.${nextIp++}`,
      ...options,
    });

  async function signIn(username = 'viewer.one') {
    const res = await login(username);
    expect(res.statusCode).toBe(200);
    const cookie = `${res.cookies[0].name}=${res.cookies[0].value}`;
    return { cookie, csrf: res.json().csrfToken as string, token: res.cookies[0].value };
  }

  const call = (method: 'GET' | 'POST' | 'PUT', path: string, cookie: string, csrf?: string) =>
    app.inject({
      method,
      url: `/api/v1/auth/${path}`,
      headers: { cookie, ...(csrf && { 'x-csrf-token': csrf }) },
      ...(path === 'language' && { payload: { lang: 'en' } }),
    });

  const userRow = (username: string) =>
    database.db
      .selectFrom('users')
      .selectAll()
      .where('username', '=', username)
      .executeTakeFirstOrThrow();

  const sessionCount = async () =>
    (await database.db.selectFrom('sessions').select('user_id').execute()).length;

  describe('login', () => {
    it.each(['admin.one', 'viewer.one'])('TC-001 signs in %s', async (username) => {
      const res = await login(username);
      expect(res.statusCode).toBe(200);
      const user = await userRow(username);
      expect(res.json()).toEqual({
        id: user.id,
        name: user.name,
        username,
        role: user.role,
        lang: 'ar',
        csrfToken: expect.stringMatching(/^[\w-]{43}$/),
      });
      expect(user.last_sign_in_at).toEqual(now());
    });

    it('TC-122 sets a __Host- cookie and stores only its hash', async () => {
      const res = await login('viewer.one');
      const header = String(res.headers['set-cookie']);
      expect(header).toMatch(/^__Host-ga_session=[\w-]{43};/);
      for (const flag of ['HttpOnly', 'Secure', 'SameSite=Lax', 'Path=/']) {
        expect(header).toContain(flag);
      }
      expect(header).not.toMatch(/Domain|Expires|Max-Age/);
      const session = await database.db
        .selectFrom('sessions')
        .selectAll()
        .executeTakeFirstOrThrow();
      expect(session.token_hash).toHaveLength(32);
      expect(session.token_hash.toString()).not.toContain(res.cookies[0].value);
    });

    it('TC-134 ignores username case and spaces, but not password case', async () => {
      expect((await login('  Viewer.ONE ')).statusCode).toBe(200);
      expect((await login('viewer.one', PASSWORD.toLowerCase())).statusCode).toBe(401);
      expect((await login('viewer.one', `${PASSWORD} `)).statusCode).toBe(401);
    });

    it('TC-002 TC-003 answers every failure identically and creates no session', async () => {
      const failures = await Promise.all([
        login('viewer.one', 'Wrong1Password'),
        login('nobody.here'),
        login('old.one'),
        login('not a valid name!'),
        login('nul\u0000byte'),
      ]);
      for (const res of failures) {
        expect(res.statusCode).toBe(401);
        expect(res.json()).toEqual({
          type: 'about:blank',
          title: 'Unauthorized',
          status: 401,
          code: 'INVALID_CREDENTIALS',
        });
        expect(res.headers['set-cookie']).toBeUndefined();
      }
      expect(await sessionCount()).toBe(0);
    });

    it('rejects an incomplete body with field reasons', async () => {
      const res = await login('ab', '');
      expect(res.statusCode).toBe(422);
      expect(Object.keys(res.json().fields)).toEqual(['username', 'password']);
    });

    it('replaces the previous session of the same browser', async () => {
      const first = await signIn();
      const res = await login('viewer.one', PASSWORD, { headers: { cookie: first.cookie } });
      expect(res.statusCode).toBe(200);
      expect((await call('GET', 'me', first.cookie)).statusCode).toBe(401);
      expect(await sessionCount()).toBe(1);
    });
  });

  describe('lockout', () => {
    // Real, unknown and inactive accounts must be indistinguishable all the way through.
    it.each(['viewer.one', 'nobody.here', 'old.one'])(
      'TC-122 locks %s for 15 minutes after 5 failures',
      async (username) => {
        const attempt = async () => {
          const res = await login(username, 'Wrong1Password');
          return [res.statusCode, res.json().code, res.json().retryAfterSeconds];
        };
        for (let i = 0; i < 4; i += 1) {
          expect(await attempt()).toEqual([401, 'INVALID_CREDENTIALS', undefined]);
        }
        expect(await attempt()).toEqual([423, 'ACCOUNT_LOCKED', 900]);
        advance(5 * MINUTE);
        // The correct password does not help, and trying does not extend the lock.
        const locked = await login(username);
        expect([locked.statusCode, locked.json().retryAfterSeconds]).toEqual([423, 600]);
        advance(10 * MINUTE);
        // Counting starts over instead of locking again at once.
        expect(await attempt()).toEqual([401, 'INVALID_CREDENTIALS', undefined]);
      }
    );

    it('TC-122 a successful login resets the failure count', async () => {
      for (let i = 0; i < 4; i += 1) await login('viewer.one', 'Wrong1Password');
      expect((await login('viewer.one')).statusCode).toBe(200);
      expect(await userRow('viewer.one')).toMatchObject(CLEARED_LOCKOUT);
      expect((await login('viewer.one', 'Wrong1Password')).statusCode).toBe(401);
    });

    it.each(['viewer.one', 'nobody.here'])(
      'TC-122 parallel attempts cannot get past the limit (%s)',
      async (username) => {
        const results = await Promise.all(
          Array.from({ length: 8 }, () => login(username, 'Wrong1Password'))
        );
        const statuses = results.map((res) => res.statusCode).sort();
        expect(statuses).toEqual([401, 401, 401, 401, 423, 423, 423, 423]);
        expect((await login(username)).statusCode).toBe(423);
      }
    );

    it('TC-122 BUG-024 a restart does not show which usernames exist', async () => {
      for (const username of ['viewer.one', 'nobody.here']) {
        for (let i = 0; i < 4; i += 1) await login(username, 'Wrong1Password');
      }
      await app.close();
      app = await startApp();
      for (const username of ['viewer.one', 'nobody.here']) {
        expect((await login(username, 'Wrong1Password')).statusCode).toBe(423);
      }
      const { rows } = await database.app.query('select * from unknown_logins');
      expect(JSON.stringify(rows)).not.toContain('nobody');
    });

    it('TC-122 BUG-025 the correct password looks like the others while the account is locked', async () => {
      for (let round = 0; round < 5; round += 1) {
        await database.app.query('update users set failed_login_count = 4, locked_until = null');
        const [correct, ...wrong] = await Promise.all(
          [PASSWORD, ...Array<string>(5).fill('Wrong1Password')].map((password) =>
            login('viewer.one', password)
          )
        );
        // Either it was first and signed in, or it is refused like every attempt after the lock.
        expect([200, 423]).toContain(correct.statusCode);
        if (correct.statusCode === 423) {
          expect(wrong.map((res) => res.statusCode)).toEqual([423, 423, 423, 423, 423]);
        }
      }
    });

    it('CR-012 forgets unknown names after 7 days, and the oldest of more than 10,000', async () => {
      await login('nobody.here', 'Wrong1Password');
      const count = async () =>
        (await database.app.query('select 1 from unknown_logins')).rows.length;
      await forgetUnknownLogins(database.db, new Date(clock + 6 * 24 * 60 * MINUTE));
      expect(await count()).toBe(1);
      await forgetUnknownLogins(database.db, new Date(clock + 8 * 24 * 60 * MINUTE));
      expect(await count()).toBe(0);
      await database.app.query(
        `insert into unknown_logins select 'h' || i, 1, null, $1::timestamptz + i * interval '1 ms'
         from generate_series(1, 10003) i`,
        [new Date(clock)]
      );
      await forgetUnknownLogins(database.db, new Date(clock));
      expect(await count()).toBe(10_000);
      const { rows } = await database.app.query('select min(updated_at) as oldest from unknown_logins');
      expect(rows[0].oldest).toEqual(new Date(clock + 4));
    });

    it('TC-133 follows changed lockout settings', async () => {
      await database.app.query(
        "update settings set value = '2' where key in ('lock_after_failures', 'lock_minutes')"
      );
      await login('viewer.one', 'Wrong1Password');
      const res = await login('viewer.one', 'Wrong1Password');
      expect(res.json()).toMatchObject({ code: 'ACCOUNT_LOCKED', retryAfterSeconds: 120 });
    });
  });

  describe('per-address limit', () => {
    it('TC-122 allows 10 login requests a minute per address, valid or not', async () => {
      const from = { remoteAddress: '192.0.2.1' };
      for (let i = 0; i < 10; i += 1) {
        expect((await login('', '', from)).statusCode).toBe(422);
      }
      const blocked = await login('viewer.one', PASSWORD, from);
      expect(blocked.statusCode).toBe(429);
      expect(blocked.json()).toMatchObject({ code: 'TOO_MANY_REQUESTS', retryAfterSeconds: 60 });
      expect((await login('viewer.one')).statusCode).toBe(200);
      advance(MINUTE);
      expect((await login('viewer.one', PASSWORD, from)).statusCode).toBe(200);
    });

    it('uses X-Forwarded-For only from a trusted proxy', async () => {
      const statuses = async () => {
        const codes = [];
        for (let i = 0; i < 11; i += 1) {
          const headers = { 'x-forwarded-for': `198.51.100.${i}` };
          codes.push((await login('', '', { remoteAddress: '127.0.0.1', headers })).statusCode);
        }
        return codes;
      };
      expect((await statuses()).at(-1)).toBe(429);
      await app.close();
      app = await startApp({ trustProxy: 'loopback' });
      expect((await statuses()).at(-1)).toBe(422);
    });
  });

  describe('session', () => {
    it('TC-006 answers 401 without a session or with an unknown one', async () => {
      for (const cookie of ['', '__Host-ga_session=', '__Host-ga_session=forged']) {
        const res = await call('GET', 'me', cookie);
        expect(res.json()).toMatchObject({ status: 401, code: 'UNAUTHENTICATED' });
      }
    });

    it('GET /auth/me returns the same identity as login', async () => {
      const { cookie, csrf } = await signIn('admin.one');
      const res = await call('GET', 'me', cookie);
      expect(res.json()).toMatchObject({ username: 'admin.one', role: 'admin', csrfToken: csrf });
    });

    it('TC-004 logout ends the session and clears the cookie', async () => {
      const { cookie, csrf } = await signIn();
      const other = await signIn();
      const res = await call('POST', 'logout', cookie, csrf);
      expect(res.statusCode).toBe(204);
      expect(String(res.headers['set-cookie'])).toMatch(/^__Host-ga_session=;.*(Max-Age=0|1970).*/);
      expect((await call('GET', 'me', cookie)).statusCode).toBe(401);
      expect((await call('GET', 'me', other.cookie)).statusCode).toBe(200);
    });

    it('TC-122 expires after 30 idle minutes, counted from the last request', async () => {
      const { cookie } = await signIn();
      advance(29 * MINUTE);
      expect((await call('GET', 'me', cookie)).statusCode).toBe(200);
      advance(29 * MINUTE);
      expect((await call('GET', 'me', cookie)).statusCode).toBe(200);
      advance(30 * MINUTE);
      expect((await call('GET', 'me', cookie)).statusCode).toBe(401);
    });

    it('TC-122 expires after 12 hours even when used all the time', async () => {
      const { cookie } = await signIn();
      for (let elapsed = 20; elapsed < 720; elapsed += 20) {
        advance(20 * MINUTE);
        expect((await call('GET', 'me', cookie)).statusCode).toBe(200);
      }
      advance(20 * MINUTE);
      expect((await call('GET', 'me', cookie)).statusCode).toBe(401);
      await signIn();
      expect(await sessionCount()).toBe(1);
    });

    it('TC-122 deactivation and role changes apply on the next request', async () => {
      const { cookie } = await signIn();
      const update = (values: { role?: 'admin'; state?: 'inactive' }) =>
        database.db.updateTable('users').set(values).where('username', '=', 'viewer.one').execute();
      await update({ role: 'admin' });
      expect((await call('GET', 'me', cookie)).json().role).toBe('admin');
      await update({ state: 'inactive' });
      expect((await call('GET', 'me', cookie)).statusCode).toBe(401);
    });

    it('TC-122 revokes every session of one user only', async () => {
      const mine = [await signIn(), await signIn()];
      const other = await signIn('admin.one');
      const { id } = await userRow('viewer.one');
      await new SessionService(database.db, app.settings, now).revokeAllUserSessions(id);
      for (const { cookie } of mine) {
        expect((await call('GET', 'me', cookie)).statusCode).toBe(401);
      }
      expect((await call('GET', 'me', other.cookie)).statusCode).toBe(200);
    });
  });

  it('TC-122 refuses writes without the CSRF token of the same session', async () => {
    const { cookie } = await signIn();
    const other = await signIn();
    for (const csrf of [undefined, 'wrong', other.csrf]) {
      const res = await call('PUT', 'language', cookie, csrf);
      expect(res.json()).toMatchObject({ status: 403, code: 'INVALID_CSRF_TOKEN' });
    }
    expect((await call('POST', 'logout', cookie)).statusCode).toBe(403);
    expect((await userRow('viewer.one')).preferred_lang).toBe('ar');
  });

  it('TC-100 saves the language for later sessions', async () => {
    const { cookie, csrf } = await signIn();
    const res = await call('PUT', 'language', cookie, csrf);
    expect(res.json()).toEqual({ lang: 'en' });
    expect((await login('viewer.one')).json().lang).toBe('en');
    const invalid = await app.inject({
      method: 'PUT',
      url: '/api/v1/auth/language',
      headers: { cookie, 'x-csrf-token': csrf },
      payload: { lang: 'fr' },
    });
    expect(invalid.json()).toMatchObject({ status: 422, fields: { lang: 'invalid_value' } });
  });

  it('closes a route to roles it does not list', async () => {
    app.get('/admin-only', { config: { roles: ['admin'] } }, async () => 'ok');
    const get = async (username: string) => {
      const { cookie } = await signIn(username);
      return app.inject({ url: '/admin-only', headers: { cookie } });
    };
    expect((await get('admin.one')).body).toBe('ok');
    expect((await get('viewer.one')).json()).toMatchObject({ status: 403, code: 'FORBIDDEN' });
  });

  it('TC-125 logs security events with reasons but no credentials', async () => {
    const { cookie, csrf, token } = await signIn();
    await call('POST', 'logout', cookie, csrf);
    await login('old.one');
    for (let i = 0; i < 5; i += 1) await login('Typed1Password', 'Wrong1Password');

    const { id } = await userRow('viewer.one');
    const { id: oldId } = await userRow('old.one');
    const events = output
      .split('\n')
      .filter(Boolean)
      .map((line) => JSON.parse(line))
      .filter((line) => line.event === 'security');
    expect(events.map((e) => [e.type, e.actorId ?? e.targetId, e.reason])).toEqual([
      ['login_success', id, undefined],
      ['logout', id, undefined],
      ['login_failure', oldId, 'inactive_account'],
      ...Array.from({ length: 5 }, () => ['login_failure', undefined, 'unknown_username']),
      ['login_lockout', undefined, 'unknown_username'],
    ]);
    for (const secret of [PASSWORD, 'Wrong1Password', 'Typed1Password', token, csrf]) {
      expect(output.toLowerCase()).not.toContain(secret.toLowerCase());
    }
  });
});
