import type { FastifyInstance, FastifyRequest } from 'fastify';
import { ErrorCode, HttpStatus } from '@geo-assets/shared';
import { AppError } from '../http/app-error.js';
import type { RouteRole } from '../http/route-registry.js';
import type { RequestUser, SessionService } from './session-service.js';
import { hasValidCsrfToken, readSessionToken } from './web-transport.js';

declare module 'fastify' {
  interface FastifyRequest {
    /** Signed-in user; null on public routes. In handlers use `currentUser(request)`. */
    user: RequestUser | null;
  }
}

function requireRole(user: RequestUser, roles: readonly RouteRole[]): void {
  if (!roles.includes(user.role)) {
    throw new AppError(HttpStatus.Forbidden, ErrorCode.FORBIDDEN);
  }
}

/**
 * Protects every route that is not declared `public`, before its body is read. A new route
 * is therefore closed unless it says otherwise.
 */
export function installAuthGuard(app: FastifyInstance, sessions: SessionService): void {
  app.decorateRequest('user', null);
  app.addHook('onRequest', async (request) => {
    if (request.is404) return;
    const roles = request.routeOptions.config.roles ?? [];
    if (roles.includes('public')) return;

    const token = readSessionToken(request);
    const user = token && (await sessions.resolveRequestUser(token));
    if (!user) {
      throw new AppError(HttpStatus.Unauthorized, ErrorCode.UNAUTHENTICATED);
    }
    request.user = user;
    requireRole(user, roles);
    if (!hasValidCsrfToken(request, user.csrfToken)) {
      throw new AppError(HttpStatus.Forbidden, ErrorCode.INVALID_CSRF_TOKEN);
    }
  });
}

export function currentUser(request: FastifyRequest): RequestUser {
  if (!request.user) {
    throw new Error('currentUser() was called on a public route');
  }
  return request.user;
}
