import { randomUUID } from 'node:crypto';
import Fastify, { LogController, type FastifyInstance } from 'fastify';
import fastifyCookie from '@fastify/cookie';
import fastifyMultipart from '@fastify/multipart';
import { Limits } from '@geo-assets/shared';
import { PasswordAuthenticator } from './auth/authenticator.js';
import { installAuthGuard } from './auth/guard.js';
import { RateLimiter } from './auth/rate-limiter.js';
import { SessionService } from './auth/session-service.js';
import { systemClock, type Clock } from './clock.js';
import type { AppConfig } from './config.js';
import type { Db } from './db/database.js';
import { installRouteRegistry } from './http/route-registry.js';
import { zodValidatorCompiler } from './http/validation.js';
import { loggerOptions } from './logging/logger.js';
import { errorHandler, notFoundHandler } from './middleware/error.js';
import { markApiDocsRoutes, registerApiDocs } from './docs.js';
import { API_PREFIX } from './http/constants.js';
import { AssetReads } from './assets/asset-reads.js';
import { AssetService } from './assets/asset-service.js';
import { CategoryService } from './categories/category-service.js';
import { assetRoutes } from './routes/assets.js';
import { authRoutes } from './routes/auth.js';
import { categoryRoutes } from './routes/categories.js';
import { configRoutes } from './routes/config.js';
import { healthRoutes } from './routes/health.js';
import { uploadRoutes } from './routes/uploads.js';
import { userRoutes } from './routes/users.js';
import { SettingsStore } from './settings/settings.js';
import { MemoryStorage } from './storage/memory.js';
import type { StorageAdapter } from './storage/types.js';
import { UploadService } from './uploads/upload-service.js';
import { UserService } from './users/user-service.js';

export { API_PREFIX };

/** Largest JSON body is an asset with 1,000 characters of notes; image upload sets its own limit. */
const JSON_BODY_LIMIT_BYTES = 64 * 1024;

declare module 'fastify' {
  interface FastifyInstance {
    settings: SettingsStore;
    uploads: UploadService;
  }
}

export interface AppDependencies {
  config: Pick<
    AppConfig,
    'databaseUrl' | 'logLevel' | 'perIpLoginLimit' | 'trustProxy' | 'apiDocsEnabled' | 'map'
  >;
  db: Db;
  /** Required in the running API (`server.ts` passes MinIO); defaults to memory for tests. */
  storage?: StorageAdapter;
  now?: Clock;
  logStream?: { write(line: string): void };
}

export async function buildApp({
  config,
  db,
  storage = new MemoryStorage(),
  now = systemClock,
  logStream,
}: AppDependencies): Promise<FastifyInstance> {
  const app = Fastify({
    logger: loggerOptions(config.logLevel, logStream),
    genReqId: () => randomUUID(),
    bodyLimit: JSON_BODY_LIMIT_BYTES,
    requestTimeout: 30_000,
    trustProxy: config.trustProxy ?? false,
    // Only the operations in the contract exist: no implicit HEAD routes.
    exposeHeadRoutes: false,
    // Replaced by the single access line below, which never contains the raw URL or headers.
    logController: new LogController({ disableRequestLogging: true }),
    frameworkErrors: errorHandler,
  });

  const settings = new SettingsStore(
    db,
    () => now().getTime(),
    (err) => app.log.error({ err }, 'settings not reloaded, the last valid ones stay in use')
  );
  const sessions = new SessionService(db, settings, now);
  const uploads = new UploadService(db, storage, now);
  const assets = new AssetService(db, uploads, settings, now);
  app.decorate('settings', settings);
  app.decorate('uploads', uploads);
  app.setValidatorCompiler(zodValidatorCompiler);
  app.setErrorHandler(errorHandler);
  app.setNotFoundHandler(notFoundHandler);
  if (config.apiDocsEnabled) markApiDocsRoutes(app);
  installRouteRegistry(app);

  app.addHook('onRequest', async (request, reply) => {
    reply.headers({
      'x-request-id': request.id,
      'x-content-type-options': 'nosniff',
      'referrer-policy': 'same-origin',
      'content-security-policy': "default-src 'none'; frame-ancestors 'none'",
      'cache-control': 'no-store',
    });
  });

  app.addHook('onResponse', async (request, reply) => {
    request.log.info(
      {
        event: 'http_request',
        method: request.method,
        route: request.routeOptions.url ?? null,
        status: reply.statusCode,
        latencyMs: Math.round(reply.elapsedTime),
        actorId: request.user?.id,
      },
      'request completed'
    );
  });

  // The cookie plugin parses in its own onRequest hook, so it must come before the guard.
  await app.register(fastifyCookie);
  // Only routes that consume multipart bodies request image parts; limits apply to them.
  await app.register(fastifyMultipart, {
    limits: {
      fileSize: Limits.imageMaxBytes,
      files: 1,
      fields: 0,
      parts: 1,
      fieldNameSize: 100,
      headerPairs: 200,
    },
    throwFileSizeLimit: true,
  });
  installAuthGuard(app, sessions);

  await app.register(healthRoutes(db), { prefix: API_PREFIX });
  await app.register(
    authRoutes({
      db,
      authenticator: new PasswordAuthenticator(db, settings, now, config.databaseUrl),
      sessions,
      loginLimiter: new RateLimiter(config.perIpLoginLimit, now),
      now,
    }),
    { prefix: API_PREFIX }
  );
  await app.register(userRoutes(new UserService(db, sessions, now)), { prefix: API_PREFIX });
  await app.register(categoryRoutes(new CategoryService(db, now)), { prefix: API_PREFIX });
  await app.register(assetRoutes(assets, new AssetReads(db, settings, now)), {
    prefix: API_PREFIX,
  });
  await app.register(configRoutes(settings, config.map), { prefix: API_PREFIX });
  await app.register(uploadRoutes(uploads), { prefix: API_PREFIX });
  if (config.apiDocsEnabled) await registerApiDocs(app);

  return app;
}
