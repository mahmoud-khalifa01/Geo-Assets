import type { FastifyInstance } from 'fastify';
import { AssetCreateSchema, AssetPatchSchema, HttpStatus } from '@geo-assets/shared';
import type { AssetService } from '../assets/asset-service.js';
import { currentUser } from '../auth/guard.js';
import { IdParamsSchema } from '../http/params.js';
import type { ZodTypeProvider } from '../http/validation.js';
import { logSecurityEvent } from '../logging/security-events.js';

const SIGNED_IN = { roles: ['admin', 'viewer'] as const };
const ADMIN = { roles: ['admin'] as const };

export function assetRoutes(assets: AssetService) {
  return async (instance: FastifyInstance): Promise<void> => {
    const app = instance.withTypeProvider<ZodTypeProvider>();

    app.post(
      '/assets',
      { config: ADMIN, schema: { body: AssetCreateSchema } },
      async (request, reply) => {
        const { id: actorId } = currentUser(request);
        const asset = await assets.create(actorId, request.body);
        // Security event carries ids/number only: never name, notes or image bytes.
        logSecurityEvent(request.log, 'asset_create', {
          actorId,
          targetId: asset.id,
          reason: asset.number,
        });
        return reply.status(HttpStatus.Created).send(asset);
      }
    );

    app.get(
      '/assets/:id',
      { config: SIGNED_IN, schema: { params: IdParamsSchema } },
      (request) => assets.get(request.params.id)
    );

    app.patch(
      '/assets/:id',
      {
        config: ADMIN,
        schema: { params: IdParamsSchema, body: AssetPatchSchema },
      },
      async (request) => {
        const { id: actorId } = currentUser(request);
        const { asset, changedFields } = await assets.update(
          actorId,
          request.params.id,
          request.body
        );
        // Only field names are logged: never values, notes, names or image bytes.
        logSecurityEvent(request.log, 'asset_update', {
          actorId,
          targetId: asset.id,
          reason: changedFields.join(','),
        });
        return asset;
      }
    );
  };
}
