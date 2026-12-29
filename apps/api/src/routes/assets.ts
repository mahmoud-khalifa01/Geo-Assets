import type { FastifyInstance } from 'fastify';
import {
  AssetCreateSchema,
  AssetFilterSchema,
  AssetPatchSchema,
  AssetQuerySchema,
  HttpStatus,
  NearbyQuerySchema,
} from '@geo-assets/shared';
import type { AssetReads } from '../assets/asset-reads.js';
import type { AssetService } from '../assets/asset-service.js';
import { currentUser } from '../auth/guard.js';
import { IdParamsSchema } from '../http/params.js';
import type { ZodTypeProvider } from '../http/validation.js';
import { logSecurityEvent } from '../logging/security-events.js';

const SIGNED_IN = { roles: ['admin', 'viewer'] as const };
const ADMIN = { roles: ['admin'] as const };

export function assetRoutes(assets: AssetService, reads: AssetReads) {
  return async (instance: FastifyInstance): Promise<void> => {
    const app = instance.withTypeProvider<ZodTypeProvider>();

    app.get(
      '/assets',
      { config: SIGNED_IN, schema: { querystring: AssetQuerySchema } },
      (request) => reads.list(request.query, currentUser(request).lang)
    );

    app.get(
      '/map/assets',
      { config: SIGNED_IN, schema: { querystring: AssetFilterSchema } },
      (request) => reads.map(request.query)
    );

    app.get(
      '/assets/nearby',
      { config: ADMIN, schema: { querystring: NearbyQuerySchema } },
      (request) => reads.nearby(request.query)
    );

    app.get('/dashboard', { config: SIGNED_IN }, () => reads.dashboard());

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

    app.get('/assets/:id', { config: SIGNED_IN, schema: { params: IdParamsSchema } }, (request) =>
      assets.get(request.params.id)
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

    app.delete(
      '/assets/:id',
      { config: ADMIN, schema: { params: IdParamsSchema } },
      async (request, reply) => {
        const { id: actorId } = currentUser(request);
        const targetId = request.params.id;
        const { number } = await assets.archive(actorId, targetId);
        logSecurityEvent(request.log, 'asset_archive', { actorId, targetId, reason: number });
        return reply.status(HttpStatus.NoContent).send();
      }
    );
  };
}
