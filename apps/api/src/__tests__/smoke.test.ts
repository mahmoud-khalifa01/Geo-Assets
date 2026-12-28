import { describe, it, expect } from 'vitest';
import { buildApp } from '../index.js';

describe('API smoke test', () => {
  it('root route returns service info', async () => {
    const app = await buildApp();
    try {
      const res = await app.inject({
        method: 'GET',
        url: '/',
      });
      expect(res.statusCode).toBe(200);
      const body = res.json() as { service: string; status: string };
      expect(body.service).toBe('GeoAssets API');
      expect(body.status).toBe('ok');
    } finally {
      await app.close();
    }
  });

  it('health route returns ok', async () => {
    const app = await buildApp();
    try {
      const res = await app.inject({
        method: 'GET',
        url: '/health/',
      });
      expect(res.statusCode).toBe(200);
      const body = res.json() as { status: string; db: string };
      expect(body.status).toBe('ok');
    } finally {
      await app.close();
    }
  });
});
