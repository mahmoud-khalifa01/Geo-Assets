import type { FastifyInstance } from 'fastify';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ErrorCode, z } from '@geo-assets/shared';
import { createDatabase, type Db } from '../db/database.js';
import { AppError } from '../http/app-error.js';
import type { ZodTypeProvider } from '../http/validation.js';
import { buildApp } from '../index.js';
import { testConfig } from './test-config.js';
import { logSecurityEvent, SECURITY_EVENTS } from '../logging/security-events.js';

const PUBLIC = { roles: ['public'] as const };

describe('TASK-003 API foundation', () => {
  let app: FastifyInstance;
  let db: Db;
  let output: string;

  const logs = (): Record<string, unknown>[] =>
    output
      .split('\n')
      .filter(Boolean)
      .map((line) => JSON.parse(line));

  beforeEach(async () => {
    output = '';
    // Nothing listens on port 1: these tests must not need a database.
    db = createDatabase('postgresql://ga_app:db-secret@127.0.0.1:1/none');
    app = await buildApp({
      config: { ...testConfig, logLevel: 'info' },
      db,
      logStream: { write: (line) => void (output += line) },
    });
    app.withTypeProvider<ZodTypeProvider>().post(
      '/echo/:id',
      {
        config: PUBLIC,
        schema: {
          params: z.object({ id: z.uuid() }),
          body: z.object({ name: z.string().min(1).max(5), at: z.object({ lat: z.number() }) }),
        },
      },
      async (request) => request.body
    );
    app.get('/crash', { config: PUBLIC }, async () => {
      throw new Error('select * from users failed');
    });
    app.get('/zod-bug', { config: PUBLIC }, async () => z.string().parse(1));
    app.get('/locked', { config: PUBLIC }, async () => {
      throw new AppError(423, ErrorCode.ACCOUNT_LOCKED, { retryAfterSeconds: 900 });
    });
  });

  afterEach(async () => {
    await app.close();
    await db.destroy();
  });

  const ID = '7b0c1c5e-3f0e-4c55-9b53-0d6c1c0f7a11';

  describe('problem+json errors', () => {
    it('returns 422 with a stable reason per invalid field', async () => {
      const res = await app.inject({
        method: 'POST',
        url: `/echo/${ID}`,
        payload: { name: '', at: { lat: 'x' } },
      });
      expect(res.statusCode).toBe(422);
      expect(res.headers['content-type']).toContain('application/problem+json');
      expect(res.json()).toEqual({
        type: 'about:blank',
        title: 'Unprocessable Entity',
        status: 422,
        code: 'VALIDATION_ERROR',
        fields: { name: 'too_small', 'at.lat': 'invalid_type' },
      });
    });

    it('validates path parameters and strips unknown body fields', async () => {
      const payload = { name: 'Pole', at: { lat: 24 } };
      const bad = await app.inject({ method: 'POST', url: '/echo/1', payload });
      expect(bad.json()).toMatchObject({ status: 422, fields: { id: 'invalid_format' } });
      const good = await app.inject({
        method: 'POST',
        url: `/echo/${ID}`,
        payload: { ...payload, number: 'GA-00000009' },
      });
      expect(good.json()).toEqual(payload);
    });

    it.each([
      ['malformed JSON', { payload: '{"name":' }, 400, 'BAD_REQUEST'],
      ['oversized body', { payload: `"${'x'.repeat(70_000)}"` }, 413, 'PAYLOAD_TOO_LARGE'],
      ['unsupported type', { payload: '<a/>', type: 'text/xml' }, 415, 'UNSUPPORTED_MEDIA_TYPE'],
    ])(
      'maps %s',
      async (
        _name,
        { payload, type = 'application/json' }: { payload: string; type?: string },
        status,
        code
      ) => {
        const res = await app.inject({
          method: 'POST',
          url: `/echo/${ID}`,
          headers: { 'content-type': type },
          payload,
        });
        expect(res.statusCode).toBe(status);
        expect(res.headers['content-type']).toContain('application/problem+json');
        expect(res.json()).toMatchObject({ status, code });
      }
    );

    it('returns problems for unknown routes, methods and malformed URLs', async () => {
      const missing = await app.inject('/api/v1/nope');
      expect(missing.json()).toMatchObject({ status: 404, code: 'NOT_FOUND' });
      const method = await app.inject({ method: 'DELETE', url: '/api/v1/health' });
      expect(method.json()).toMatchObject({ status: 404, code: 'NOT_FOUND' });
      const url = await app.inject('/api/%zz');
      expect(url.headers['content-type']).toContain('application/problem+json');
      expect(url.json()).toMatchObject({ status: 400, code: 'BAD_REQUEST' });
    });

    it.each(['/crash', '/zod-bug'])('hides internals on unexpected errors (%s)', async (url) => {
      const res = await app.inject(url);
      expect(res.statusCode).toBe(500);
      expect(res.json()).toEqual({
        type: 'about:blank',
        title: 'Internal Server Error',
        status: 500,
        code: 'INTERNAL_ERROR',
      });
      // The client gets only the id that finds the details in the server log.
      const entry = logs().find((line) => line.msg === 'request failed');
      expect(entry?.reqId).toBe(res.headers['x-request-id']);
    });

    it('sends the retry delay in the body and header', async () => {
      const res = await app.inject('/locked');
      expect(res.json()).toMatchObject({ code: 'ACCOUNT_LOCKED', retryAfterSeconds: 900 });
      expect(res.headers['retry-after']).toBe('900');
    });

    it('reports an unreachable database as 503 without connection details', async () => {
      const res = await app.inject('/api/v1/health');
      expect(res.statusCode).toBe(503);
      expect(res.json()).toMatchObject({ status: 503, code: 'SERVICE_UNAVAILABLE' });
      expect(res.body).not.toContain('127.0.0.1');
      expect(output).not.toContain('db-secret');
    });
  });

  it('sets security headers and no CORS header', async () => {
    const { headers } = await app.inject({
      url: '/api/v1/health',
      headers: { origin: 'https://evil.example' },
    });
    expect(headers).toMatchObject({
      'x-content-type-options': 'nosniff',
      'referrer-policy': 'same-origin',
      'cache-control': 'no-store',
      'content-security-policy': "default-src 'none'; frame-ancestors 'none'",
    });
    expect(headers['access-control-allow-origin']).toBeUndefined();
  });

  describe('logging', () => {
    it('TC-125 never logs credentials or bodies sent with a request', async () => {
      await app.inject({
        method: 'POST',
        url: `/echo/${ID}?token=query-secret`,
        headers: {
          cookie: '__Host-ga_session=cookie-secret',
          authorization: 'Bearer bearer-secret',
          'x-csrf-token': 'csrf-secret',
        },
        payload: { name: 'body-secret' },
      });
      expect(output).not.toMatch(/(query|cookie|bearer|csrf|body)-secret/);
      expect(logs().find((line) => line.event === 'http_request')).toMatchObject({
        method: 'POST',
        route: '/echo/:id',
        status: 422,
        latencyMs: expect.any(Number),
        reqId: expect.any(String),
      });
    });

    it('TC-125 redacts sensitive fields that code logs by mistake', () => {
      const secrets = {
        password: 'leak',
        password_hash: 'leak',
        csrfToken: 'leak',
        token: 'leak',
        cookie: 'leak',
        authorization: 'leak',
        'x-csrf-token': 'leak',
        'set-cookie': 'leak',
      };
      app.log.info(secrets);
      app.log.info({ user: secrets });
      app.log.info({ req: { headers: secrets } });
      app.log.error({ err: Object.assign(new Error('duplicate'), { detail: 'leak' }) });
      expect(logs()).toHaveLength(4);
      expect(output).not.toContain('leak');
    });

    it('TC-125 emits every security event with its technical fields', () => {
      for (const type of SECURITY_EVENTS) {
        logSecurityEvent(app.log, type, { actorId: 'a', targetId: 't', reason: 'r' });
      }
      expect(logs().map((line) => line.type)).toEqual([...SECURITY_EVENTS]);
      expect(logs()[0]).toMatchObject({
        event: 'security',
        actorId: 'a',
        targetId: 't',
        reason: 'r',
        time: expect.any(Number),
      });
    });
  });

  it('refuses to register a route without declared roles', () => {
    expect(() => app.get('/open', async () => 'x')).toThrow(/does not declare its roles/);
  });
});
