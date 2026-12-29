import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import fastifySwagger from '@fastify/swagger';
import fastifySwaggerUi from '@fastify/swagger-ui';
import type { FastifyInstance } from 'fastify';
import { API_PREFIX } from './http/constants.js';

/** Developer documentation. Enabled outside production unless API_DOCS_ENABLED=false. */
export const API_DOCS_PREFIX = `${API_PREFIX}/docs`;

/** The API contract stays the single source of truth for the published documentation. */
const CONTRACT_PATH = fileURLToPath(
  new URL('../../../docs/03-technical-planning/api/openapi.yaml', import.meta.url)
);

/**
 * Marks the Swagger UI routes as public documentation before the route registry checks that
 * every route declares its roles. Must be called before installRouteRegistry().
 */
export function markApiDocsRoutes(app: FastifyInstance): void {
  app.addHook('onRoute', (route) => {
    const { url } = route;
    if (url === API_DOCS_PREFIX || url.startsWith(`${API_DOCS_PREFIX}/`)) {
      route.config = { ...route.config, roles: ['public'], apiDocs: true };
    }
  });
}

export async function registerApiDocs(app: FastifyInstance): Promise<void> {
  await app.register(fastifySwagger, {
    mode: 'static',
    specification: { path: CONTRACT_PATH, baseDir: dirname(CONTRACT_PATH) }
  });
  await app.register(fastifySwaggerUi, {
    routePrefix: API_DOCS_PREFIX,
    uiConfig: {
      docExpansion: 'list',
      deepLinking: true
    },
    theme: { title: 'GeoAssets API' },
    staticCSP: true
  });
}
