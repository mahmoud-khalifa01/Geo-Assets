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
});
