import Fastify from 'fastify';
import fastifyCookie from '@fastify/cookie';
import fastifyCsrf from '@fastify/csrf-protection';
import fastifySwagger from '@fastify/swagger';
import fastifySwaggerUi from '@fastify/swagger-ui';
import { config } from './config.js';
import { healthRoutes } from './routes/health.js';
import { authRoutes } from './routes/auth.js';
import { errorHandler } from './middleware/error.js';

export async function buildApp() {
  const app = Fastify({
    logger: true,
    requestTimeout: 30_000,
    keepAliveTimeout: 5_000,
  });

  // Core plugins
  await app.register(fastifyCookie, {
    secret: config.sessionSecret,
    parseOptions: {},
  });

  await app.register(fastifyCsrf, {
    cookieKey: 'csrf_token',
    sessionKey: 'csrf_token',
    cookieOpts: {
      path: '/',
      sameSite: 'lax',
      secure: config.env === 'production',
      httpOnly: true,
    },
  });

  // Swagger documentation
  await app.register(fastifySwagger, {
    openapi: {
      info: {
        title: 'GeoAssets API',
        description: 'GeoAssets POC API (local/demo only)',
        version: '0.1.0',
      },
    },
  });

  await app.register(fastifySwaggerUi, {
    routePrefix: '/docs',
    uiConfig: {
      docExpansion: 'list',
      deepLinking: false,
    },
  });

  // Error handler
  app.setErrorHandler(errorHandler);

  // Health routes (public)
  await app.register(healthRoutes, { prefix: '/health' });

  // Auth routes (public + session)
  await app.register(authRoutes, { prefix: '/auth' });

  // Root route
  app.get('/', async () => {
    return { service: 'GeoAssets API', env: config.env, status: 'ok' };
  });

  return app;
}
