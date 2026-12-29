import type { FastifyInstance } from 'fastify';
import type { UserRoleType } from '@geo-assets/shared';

export type RouteRole = UserRoleType | 'public';

export interface RegisteredRoute {
  method: string;
  url: string;
  roles: readonly RouteRole[];
}

declare module 'fastify' {
  interface FastifyContextConfig {
    /** Who may call the route; must match `x-roles` in api/openapi.yaml. */
    roles?: readonly RouteRole[];
    /** Developer documentation route (Swagger UI), not part of the business contract. */
    apiDocs?: boolean;
  }
  interface FastifyInstance {
    routeRegistry: RegisteredRoute[];
  }
}

/**
 * Records every route with its declared roles and refuses to register one without them.
 * auth/guard.ts enforces the roles on each request.
 */
export function installRouteRegistry(app: FastifyInstance): void {
  const registry: RegisteredRoute[] = [];
  app.decorate('routeRegistry', registry);
  app.addHook('onRoute', ({ method, url, config }) => {
    const roles = config?.roles;
    if (!roles || roles.length === 0) {
      throw new Error(`Route ${String(method)} ${url} does not declare its roles`);
    }
    for (const verb of [method].flat()) {
      registry.push({ method: verb, url, roles });
    }
  });
}
