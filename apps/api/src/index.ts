import { randomUUID } from 'node:crypto';
import Fastify, { LogController, type FastifyInstance } from 'fastify';
import fastifyCookie from '@fastify/cookie';
import type { AppConfig } from './config.js';
import type { Db } from './db/database.js';
import { installRouteRegistry } from './http/route-registry.js';
import { zodValidatorCompiler } from './http/validation.js';
import { loggerOptions } from './logging/logger.js';
import { errorHandler, notFoundHandler } from './middleware/error.js';
import { healthRoutes } from './routes/health.js';
import { SettingsStore } from './settings/settings.js';

export const API_PREFIX = '/api/v1';

/** Largest JSON body is an asset with 1,000 characters of notes; image upload sets its own limit. */
const JSON_BODY_LIMIT_BYTES = 64 * 1024;

declare module 'fastify' {
  interface FastifyInstance {
    settings: SettingsStore;
  }
  interface FastifyRequest {
    /** Signed-in user id for log lines; set when the session is resolved (TASK-004). */
    actorId: string | null;
  }
}

export interface AppDependencies {
  config: Pick<AppConfig, 'logLevel'>;
  db: Db;
  settings?: SettingsStore;
  logStream?: { write(line: string): void };
}

export async function buildApp({
  config,
  db,
  settings = new SettingsStore(db),
  logStream,
}: AppDependencies): Promise<FastifyInstance> {
  const app = Fastify({
    logger: loggerOptions(config.logLevel, logStream),
    genReqId: () => randomUUID(),
    bodyLimit: JSON_BODY_LIMIT_BYTES,
    requestTimeout: 30_000,
    // Only the operations in the contract exist: no implicit HEAD routes.
    exposeHeadRoutes: false,
    // Replaced by the single access line below, which never contains the raw URL or headers.
    logController: new LogController({ disableRequestLogging: true }),
    frameworkErrors: errorHandler,
  });

  app.decorate('settings', settings);
  app.decorateRequest('actorId', null);
  app.setValidatorCompiler(zodValidatorCompiler);
  app.setErrorHandler(errorHandler);
  app.setNotFoundHandler(notFoundHandler);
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
        actorId: request.actorId ?? undefined,
      },
      'request completed'
    );
  });

  await app.register(fastifyCookie);
  await app.register(healthRoutes(db), { prefix: API_PREFIX });

  return app;
}
