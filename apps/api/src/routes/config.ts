import type { FastifyInstance } from 'fastify';
import { Limits, type ClientConfigDto } from '@geo-assets/shared';
import type { AppConfig } from '../config.js';
import type { SettingsStore } from '../settings/settings.js';

export type MapSettings = AppConfig['map'];

/** What the web app needs to know: the area and radius from `settings`, base map from the environment. */
export function configRoutes(settings: SettingsStore, map: MapSettings) {
  return async (app: FastifyInstance): Promise<void> => {
    app.get(
      '/config',
      { config: { roles: ['admin', 'viewer'] } },
      async (): Promise<ClientConfigDto> => {
        const { nearbyRadiusMeters, kingdomBounds } = await settings.get();
        return {
          nearbyRadiusMeters,
          nameMaxLength: Limits.assetNameMaxLength,
          notesMaxLength: Limits.assetNotesMaxLength,
          imageMaxBytes: Limits.imageMaxBytes,
          kingdomBounds,
          map,
        };
      }
    );
  };
}
