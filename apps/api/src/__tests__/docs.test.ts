import { parse } from 'yaml';
import { afterEach, describe, expect, it } from 'vitest';
import { createDatabase, type Db } from '../db/database.js';
import { API_DOCS_PREFIX } from '../docs.js';
import { buildApp } from '../index.js';
import { loadContract } from './contract.js';
import { testConfig } from './test-config.js';

describe('Swagger UI API documentation', () => {
  let app: Awaited<ReturnType<typeof buildApp>> | undefined;
  let db: Db | undefined;

  afterEach(async () => {
    await app?.close();
    await db?.destroy();
    app = undefined;
    db = undefined;
  });

  async function build(apiDocsEnabled = true) {
    db = createDatabase('postgresql://unused@127.0.0.1:1/none');
    app = await buildApp({ config: { ...testConfig, apiDocsEnabled }, db });
    return app;
  }

  it('serves Swagger UI HTML without signing in, with or without the trailing slash', async () => {
    await build();
    for (const path of [API_DOCS_PREFIX, `${API_DOCS_PREFIX}/`]) {
      const res = await app!.inject(path);
      expect(res.statusCode, path).toBe(200);
      expect(res.headers['content-type']).toContain('text/html');
      expect(res.body).toContain('<title>GeoAssets API</title>');
      expect(res.body).toContain('/static/swagger-ui-bundle.js');
      expect(res.headers['content-security-policy']).toContain("script-src 'self'");
    }
  });

  it('publishes the same contract as docs/03-technical-planning/api/openapi.yaml', async () => {
    await build();
    const json = await app!.inject({ url: `${API_DOCS_PREFIX}/json` });
    expect(json.statusCode).toBe(200);
    const published = json.json() as { info: Record<string, unknown>; paths: Record<string, unknown> };
    const { document } = await loadContract();
    expect(Object.keys(published.paths).sort()).toEqual(Object.keys(document.paths).sort());
    expect(published.info).toMatchObject({ title: 'GeoAssets API', version: document.info.version });

    const yaml = await app!.inject({ url: `${API_DOCS_PREFIX}/yaml` });
    expect(yaml.statusCode).toBe(200);
    expect(Object.keys(parse(yaml.body).paths).sort()).toEqual(Object.keys(document.paths).sort());
  });

  it('serves the UI static assets', async () => {
    await build();
    for (const file of ['swagger-ui-bundle.js', 'swagger-ui.css', 'swagger-initializer.js']) {
      const res = await app!.inject({ url: `${API_DOCS_PREFIX}/static/${file}` });
      expect(res.statusCode, file).toBe(200);
      expect(res.body.length, file).toBeGreaterThan(100);
    }
  });

  it('can be turned off; the routes then answer 404', async () => {
    await build(false);
    for (const path of [API_DOCS_PREFIX, `${API_DOCS_PREFIX}/`, `${API_DOCS_PREFIX}/json`]) {
      const res = await app!.inject(path);
      expect(res.statusCode, path).toBe(404);
    }
  });

  it('keeps the docs routes out of the business route contract', async () => {
    await build();
    const docsRoutes = app!.routeRegistry.filter(({ url }) => url.startsWith(API_DOCS_PREFIX));
    expect(docsRoutes.length).toBeGreaterThan(0);
    expect(docsRoutes.every(({ roles }) => roles.includes('public'))).toBe(true);
  });
});
