import type { FastifyInstance } from 'fastify';
import {
  HttpStatus,
  PasswordResetSchema,
  UserCreateSchema,
  UserPatchSchema,
  UserQuerySchema,
} from '@geo-assets/shared';
import { currentUser } from '../auth/guard.js';
import { clearSessionCookie } from '../auth/web-transport.js';
import { IdParamsSchema } from '../http/params.js';
import type { ZodTypeProvider } from '../http/validation.js';
import { logSecurityEvent } from '../logging/security-events.js';
import type { UserService } from '../users/user-service.js';

const ADMIN = { roles: ['admin'] as const };

export function userRoutes(users: UserService) {
  return async (instance: FastifyInstance): Promise<void> => {
    const app = instance.withTypeProvider<ZodTypeProvider>();

    app.get('/users', { config: ADMIN, schema: { querystring: UserQuerySchema } }, (request) =>
      users.list(request.query)
    );

    app.post(
      '/users',
      { config: ADMIN, schema: { body: UserCreateSchema } },
      async (request, reply) => {
        const { id: actorId } = currentUser(request);
        const user = await users.create(actorId, request.body);
        logSecurityEvent(request.log, 'user_create', {
          actorId,
          targetId: user.id,
          reason: user.role,
        });
        return reply.status(HttpStatus.Created).send(user);
      }
    );

    app.patch(
      '/users/:id',
      { config: ADMIN, schema: { params: IdParamsSchema, body: UserPatchSchema } },
      async (request) => {
        const { id: actorId } = currentUser(request);
        const { user, before } = await users.update(actorId, request.params.id, request.body);
        const event = { actorId, targetId: user.id };
        if (user.role !== before.role) {
          logSecurityEvent(request.log, 'user_role_change', {
            ...event,
            reason: `${before.role} to ${user.role}`,
          });
        }
        if (user.state !== before.state) {
          logSecurityEvent(request.log, 'user_state_change', {
            ...event,
            reason: `${before.state} to ${user.state}`,
          });
        }
        return user;
      }
    );

    app.post(
      '/users/:id/password',
      { config: ADMIN, schema: { params: IdParamsSchema, body: PasswordResetSchema } },
      async (request, reply) => {
        const { id: actorId } = currentUser(request);
        const targetId = request.params.id;
        await users.resetPassword(actorId, targetId, request.body.password);
        logSecurityEvent(request.log, 'password_reset', { actorId, targetId });
        if (targetId === actorId) {
          clearSessionCookie(reply);
        }
        return reply.status(HttpStatus.NoContent).send();
      }
    );
  };
}
