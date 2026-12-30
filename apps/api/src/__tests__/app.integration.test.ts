import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createTestDatabase, type TestDatabase } from '../db/__tests__/test-database.js';
import { resetSchema, runMigrations } from '../db/migrator.js';
import { buildApp } from '../index.js';
import { testConfig } from './test-config.js';
import { SettingsStore } from '../settings/settings.js';

describe('TASK-003 API with a database', () => {
  let database: TestDatabase;

  beforeAll(async () => {
    database = await createTestDatabase('api');
  });

  beforeEach(async () => {
    await resetSchema(database.migrator);
    await runMigrations(database.migrator);
  });

  afterAll(async () => {
    await database?.drop();
  });

  const setValue = (key: string, value: unknown) =>
    database.app.query('update settings set value = $2 where key = $1', [
      key,
      JSON.stringify(value),
    ]);

  it('health reports a reachable database', async () => {
    const app = await buildApp({ config: testConfig, db: database.db });
    try {
      const res = await app.inject('/api/v1/health');
      expect(res.statusCode).toBe(200);
      expect(res.json()).toEqual({ status: 'ok', db: 'ok' });
    } finally {
      await app.close();
    }
  });

  it('TC-133 loads the seeded defaults', async () => {
    expect(await new SettingsStore(database.db).get()).toEqual({
      nearbyRadiusMeters: 10,
      sessionIdleMinutes: 30,
      sessionAbsoluteMinutes: 720,
      lockAfterFailures: 5,
      lockMinutes: 15,
      kingdomBounds: { minLat: 16, maxLat: 32.5, minLng: 34.5, maxLng: 56 },
      mapStyleUrl: '',
      mapAttribution: '© OpenStreetMap contributors',
      mapProvider: 'osm',
    });
  });

  it('TC-133 applies a changed setting within 60 seconds, without a restart', async () => {
    let now = 0;
    const settings = new SettingsStore(database.db, () => now);
    expect((await settings.get()).nearbyRadiusMeters).toBe(10);
    await setValue('nearby_radius_m', 25);
    now = 59_999;
    expect((await settings.get()).nearbyRadiusMeters).toBe(10);
    now = 60_000;
    expect((await settings.get()).nearbyRadiusMeters).toBe(25);
  });

  it('TC-133 BUG-005 keeps the last valid settings and reports a wrong one', async () => {
    let now = 0;
    const errors: unknown[] = [];
    const settings = new SettingsStore(
      database.db,
      () => now,
      (error) => errors.push(error)
    );
    const { lockMinutes } = await settings.get();
    await setValue('lock_minutes', 0);
    now = 60_000;
    expect((await settings.get()).lockMinutes).toBe(lockMinutes);
    expect(String(errors[0])).toMatch(/lock_minutes/);
    await setValue('lock_minutes', 7);
    now = 120_000;
    expect((await settings.get()).lockMinutes).toBe(7);
    await setValue('lock_minutes', lockMinutes);
  });

  it('TC-133 rejects missing, unknown and invalid settings, then recovers', async () => {
    const settings = new SettingsStore(database.db);
    await setValue('lock_minutes', -1);
    await expect(settings.get()).rejects.toThrow(/lock_minutes/);
    await setValue('lock_minutes', 15);
    await setValue('kingdom_bounds', { minLat: 40, maxLat: 16, minLng: 34, maxLng: 56 });
    await expect(settings.get()).rejects.toThrow(/kingdom_bounds/);
    await setValue('kingdom_bounds', { minLat: 16, maxLat: 32.5, minLng: 34.5, maxLng: 56 });
    expect((await settings.get()).lockMinutes).toBe(15);

    await database.app.query("insert into settings (key, value) values ('typo_key', '1')");
    await expect(new SettingsStore(database.db).get()).rejects.toThrow(/typo_key/);
    await database.migrator.query("delete from settings where key in ('typo_key', 'lock_minutes')");
    await expect(new SettingsStore(database.db).get()).rejects.toThrow(/lock_minutes/);
  });
});
