import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { MapProvider, z } from '@geo-assets/shared';

// The .env file lives at the repository root, while pnpm runs this package from apps/api.
dotenv.config({ path: fileURLToPath(new URL('../../../.env', import.meta.url)) });

const port = (fallback: number) => z.coerce.number().int().min(1).max(65535).default(fallback);

/**
 * Deployment configuration only. Business limits (session timeouts, lockout, nearby radius,
 * Kingdom bounds...) live in the `settings` table and are read through SettingsStore.
 */
const envSchema = z.object({
  APP_ENV: z.enum(['local', 'demo', 'test', 'production']).default('demo'),
  API_PORT: port(3000),
  /** Set to `false` to hide Swagger UI outside production as well. */
  API_DOCS_ENABLED: z.enum(['true', 'false']).optional(),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
  DATABASE_URL: z.url().default('postgresql://ga_app:ga_app_password@localhost:5432/geo_assets'),
  DATABASE_ADMIN_URL: z.url().default('postgresql://postgres:postgres@localhost:5432/postgres'),
  MIGRATOR_DATABASE_URL: z
    .url()
    .default('postgresql://ga_migrator:ga_migrator_password@localhost:5432/geo_assets'),
  PG_MIGRATOR_PASSWORD: z.string().default('ga_migrator_password'),
  PG_APP_PASSWORD: z.string().default('ga_app_password'),
  PG_DATABASE: z.string().default('geo_assets'),
  /** `database` is for a small demo host without object storage. */
  IMAGE_STORAGE: z.enum(['s3', 'database']).default('s3'),
  MINIO_ENDPOINT: z.string().default('localhost:9000'),
  MINIO_ACCESS_KEY: z.string().default('minioadmin'),
  MINIO_SECRET_KEY: z.string().default('minioadmin'),
  MINIO_BUCKET: z.string().default('geo-assets-images'),
  MINIO_USE_SSL: z.enum(['true', 'false']).default('false'),
  /** Proxy addresses allowed to set X-Forwarded-For, e.g. `loopback,uniquelocal`. */
  TRUST_PROXY: z.string().optional(),
  PER_IP_LOGIN_LIMIT: z.coerce.number().int().positive().default(10),
  MAP_PROVIDER: z.enum(MapProvider).default('osm'),
  /** Another MapLibre style; by default the web app's own style for MAP_PROVIDER is used. */
  MAP_STYLE_URL: z.string().optional(),
  MAP_ATTRIBUTION: z.string().trim().min(1).optional(),
  MAP_INITIAL_CENTER_LAT: z.coerce.number().min(-90).max(90).default(23.8859),
  MAP_INITIAL_CENTER_LNG: z.coerce.number().min(-180).max(180).default(45.0792),
  MAP_INITIAL_ZOOM: z.coerce.number().min(0).max(24).default(5),
});

/** Styles served by the web app (`apps/web/public/maps`) and the credit each provider requires. */
const MAP_PRESETS = {
  osm: {
    styleUrl: '/maps/osm-raster-style.json',
    attribution: '© OpenStreetMap contributors',
  },
  'esri-hybrid': {
    styleUrl: '/maps/esri-hybrid-style.json',
    attribution: 'Tiles © Esri, Maxar, Earthstar Geographics, and the GIS User Community',
  },
} as const;

/** Local defaults above are demo credentials, so production must supply its own. */
const REQUIRED_IN_PRODUCTION = ['DATABASE_URL', 'MINIO_ACCESS_KEY', 'MINIO_SECRET_KEY'] as const;

export function loadConfig(source: NodeJS.ProcessEnv = process.env) {
  // `KEY=` in a .env file means "not set".
  const values = Object.fromEntries(Object.entries(source).filter(([, value]) => value !== ''));
  const parsed = envSchema.safeParse(values);
  if (!parsed.success) {
    // Name the variables only: their values may be secrets.
    const names = [...new Set(parsed.error.issues.map((issue) => issue.path.join('.')))];
    throw new Error(`Invalid environment configuration: ${names.join(', ')}`);
  }
  const env = parsed.data;
  if (env.APP_ENV === 'production') {
    const missing = REQUIRED_IN_PRODUCTION.filter((name) => values[name] === undefined);
    if (missing.length > 0) {
      throw new Error(`Missing environment configuration: ${missing.join(', ')}`);
    }
  }

  // Earlier .env files hold a tile template here, which is not a style document.
  const customStyle = env.MAP_STYLE_URL?.includes('{z}') ? undefined : env.MAP_STYLE_URL;
  if (customStyle && !env.MAP_ATTRIBUTION) {
    throw new Error('Missing environment configuration: MAP_ATTRIBUTION');
  }
  const preset = MAP_PRESETS[env.MAP_PROVIDER];

  return {
    env: env.APP_ENV,
    apiPort: env.API_PORT,
    apiDocsEnabled: env.APP_ENV !== 'production' && env.API_DOCS_ENABLED !== 'false',
    logLevel: env.LOG_LEVEL,
    databaseUrl: env.DATABASE_URL,
    databaseAdminUrl: env.DATABASE_ADMIN_URL,
    migratorDatabaseUrl: env.MIGRATOR_DATABASE_URL,
    pgMigratorPassword: env.PG_MIGRATOR_PASSWORD,
    pgAppPassword: env.PG_APP_PASSWORD,
    pgDatabase: env.PG_DATABASE,
    imageStorage: env.IMAGE_STORAGE,
    minioEndpoint: env.MINIO_ENDPOINT,
    minioAccessKey: env.MINIO_ACCESS_KEY,
    minioSecretKey: env.MINIO_SECRET_KEY,
    minioBucket: env.MINIO_BUCKET,
    minioUseSsl: env.MINIO_USE_SSL === 'true',
    trustProxy: env.TRUST_PROXY,
    perIpLoginLimit: env.PER_IP_LOGIN_LIMIT,
    map: {
      provider: env.MAP_PROVIDER,
      styleUrl: customStyle ?? preset.styleUrl,
      // A preset always shows its own provider's credit; the setting belongs to a custom style.
      attribution: (customStyle && env.MAP_ATTRIBUTION) || preset.attribution,
      initialCenter: { lat: env.MAP_INITIAL_CENTER_LAT, lng: env.MAP_INITIAL_CENTER_LNG },
      initialZoom: env.MAP_INITIAL_ZOOM,
    },
  };
}

export type AppConfig = ReturnType<typeof loadConfig>;

export const config = loadConfig();
