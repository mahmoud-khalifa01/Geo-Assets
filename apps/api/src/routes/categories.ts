import type { FastifyInstance } from 'fastify';
import { CategoryCreateSchema, CategoryPatchSchema, HttpStatus } from '@geo-assets/shared';
import { currentUser } from '../auth/guard.js';
import type { CategoryService } from '../categories/category-service.js';
import { IdParamsSchema } from '../http/params.js';
import type { ZodTypeProvider } from '../http/validation.js';
import { logSecurityEvent } from '../logging/security-events.js';

const SIGNED_IN = { roles: ['admin', 'viewer'] as const };
const ADMIN = { roles: ['admin'] as const };

export function categoryRoutes(categories: CategoryService) {
  return async (instance: FastifyInstance): Promise<void> => {
    const app = instance.withTypeProvider<ZodTypeProvider>();

    app.get('/categories', { config: SIGNED_IN }, () => categories.list());

    app.post(
      '/categories',
      { config: ADMIN, schema: { body: CategoryCreateSchema } },
      async (request, reply) => {
        const { id: actorId } = currentUser(request);
        const category = await categories.create(actorId, request.body);
        return reply.status(HttpStatus.Created).send(category);
      }
    );

    app.patch(
      '/categories/:id',
      { config: ADMIN, schema: { params: IdParamsSchema, body: CategoryPatchSchema } },
      (request) => {
        const { id: actorId } = currentUser(request);
        return categories.update(actorId, request.params.id, request.body);
      }
    );

    app.delete(
      '/categories/:id',
      { config: ADMIN, schema: { params: IdParamsSchema } },
      async (request, reply) => {
        const { id: actorId } = currentUser(request);
        const targetId = request.params.id;
        await categories.delete(targetId);
        logSecurityEvent(request.log, 'category_delete', { actorId, targetId });
        return reply.status(HttpStatus.NoContent).send();
      }
    );
  };
}
