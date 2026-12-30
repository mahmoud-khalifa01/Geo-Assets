import { MapProvider, z } from '@geo-assets/shared';
import type { Db } from '../db/database.js';

const CACHE_TTL_MS = 60_000;

const count = z.number().int().positive();

/** Upper limits match the column sizes and checks in migrations/0001_schema.sql. */
const settingsSchema = z.strictObject({
  nearby_radius_m: z.number().min(1),
  session_idle_minutes: count,
  session_absolute_minutes: count,
  lock_after_failures: count,
  lock_minutes: count,
  kingdom_bounds: z
    .object({
      minLat: z.number().min(-90).max(90),
      maxLat: z.number().min(-90).max(90),
      minLng: z.number().min(-180).max(180),
      maxLng: z.number().min(-180).max(180),
    })
    .refine((b) => b.minLat < b.maxLat && b.minLng < b.maxLng, 'min must be below max'),
  map_style_url: z.object({ value: z.string() }),
  map_attribution: z.object({ value: z.string().min(1) }),
  map_provider: z.object({ value: z.enum(MapProvider) }),
});

function parseSettings(rows: { key: string; value: unknown }[]) {
  const parsed = settingsSchema.safeParse(Object.fromEntries(rows.map((r) => [r.key, r.value])));
  if (!parsed.success) {
    const problems = parsed.error.issues.map(
      (issue) => `${issue.path.join('.') || 'settings'}: ${issue.message}`
    );
    throw new Error(`Invalid settings in database: ${problems.join('; ')}`);
  }
  const s = parsed.data;
  return {
    nearbyRadiusMeters: s.nearby_radius_m,
    sessionIdleMinutes: s.session_idle_minutes,
    sessionAbsoluteMinutes: s.session_absolute_minutes,
    lockAfterFailures: s.lock_after_failures,
    lockMinutes: s.lock_minutes,
    kingdomBounds: s.kingdom_bounds,
    mapStyleUrl: s.map_style_url.value,
    mapAttribution: s.map_attribution.value,
    mapProvider: s.map_provider.value,
  };
}

export type Settings = Readonly<ReturnType<typeof parseSettings>>;

/**
 * Reads the `settings` table and caches it for 60 s, so changes apply without a restart. A wrong
 * value must not stop a running system: it is reported and the last valid settings stay in use.
 */
export class SettingsStore {
  private cached?: { value: Promise<Settings>; expiresAt: number };
  private lastValid?: Settings;

  constructor(
    private readonly db: Db,
    private readonly now: () => number = Date.now,
    private readonly onError: (error: unknown) => void = () => undefined
  ) {}

  get(): Promise<Settings> {
    if (this.cached && this.now() < this.cached.expiresAt) {
      return this.cached.value;
    }
    const entry = { value: this.load(), expiresAt: this.now() + CACHE_TTL_MS };
    this.cached = entry;
    entry.value.catch(() => {
      // Never cache a failure: the next call retries.
      if (this.cached === entry) this.cached = undefined;
    });
    return entry.value;
  }

  private async load(): Promise<Settings> {
    try {
      const rows = await this.db.selectFrom('settings').select(['key', 'value']).execute();
      this.lastValid = parseSettings(rows);
    } catch (error) {
      if (!this.lastValid) throw error;
      this.onError(error);
    }
    return this.lastValid;
  }
}
