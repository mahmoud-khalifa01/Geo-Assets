import { describe, expect, it } from 'vitest';
import { loadConfig } from '../config.js';

describe('TASK-003 environment configuration', () => {
  it('applies local defaults and treats empty values as not set', () => {
    expect(loadConfig({ API_PORT: '', MINIO_USE_SSL: 'true' })).toMatchObject({
      env: 'demo',
      apiPort: 3000,
      minioUseSsl: true,
    });
  });

  it('names invalid variables without printing their values', () => {
    const load = () => loadConfig({ API_PORT: 'abc', DATABASE_URL: 'my-secret-value' });
    expect(load).toThrow(/API_PORT, DATABASE_URL/);
    expect(load).not.toThrow(/my-secret-value/);
  });

  it('does not fall back to demo credentials in production', () => {
    expect(() => loadConfig({ APP_ENV: 'production' })).toThrow(
      /DATABASE_URL, MINIO_ACCESS_KEY, MINIO_SECRET_KEY/
    );
  });

  it('enables API docs outside production unless explicitly turned off', () => {
    expect(loadConfig({}).apiDocsEnabled).toBe(true);
    expect(loadConfig({ API_DOCS_ENABLED: 'false' }).apiDocsEnabled).toBe(false);
    expect(
      loadConfig({
        APP_ENV: 'production',
        DATABASE_URL: 'postgresql://u:p@localhost:5432/db',
        MINIO_ACCESS_KEY: 'key',
        MINIO_SECRET_KEY: 'secret',
      }).apiDocsEnabled
    ).toBe(false);
  });

  it('TC-060 TC-133 always pairs a base map with the credit of its provider', () => {
    const osm = {
      styleUrl: '/maps/osm-raster-style.json',
      attribution: '© OpenStreetMap contributors',
    };
    expect(loadConfig({}).map).toMatchObject(osm);
    // As written in earlier .env files.
    expect(
      loadConfig({
        MAP_PROVIDER: 'esri-hybrid',
        MAP_STYLE_URL: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
        MAP_ATTRIBUTION: 'OpenStreetMap',
      }).map
    ).toMatchObject({
      styleUrl: '/maps/esri-hybrid-style.json',
      attribution: expect.stringContaining('Esri'),
    });
    const custom = { MAP_STYLE_URL: 'https://maps.test/style.json', MAP_ATTRIBUTION: '© Test' };
    expect(loadConfig(custom).map).toMatchObject({
      styleUrl: custom.MAP_STYLE_URL,
      attribution: '© Test',
    });
    expect(() => loadConfig({ ...custom, MAP_ATTRIBUTION: ' ' })).toThrow(/MAP_ATTRIBUTION/);
    expect(() => loadConfig({ MAP_PROVIDER: 'google' })).toThrow(/MAP_PROVIDER/);
  });
});
