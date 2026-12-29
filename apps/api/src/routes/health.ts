import type { FastifyInstance } from 'fastify';
import { ErrorCode, HttpStatus } from '@geo-assets/shared';
import { pingDatabase, type Db } from '../db/database.js';
import { AppError } from '../http/app-error.js';

export function healthRoutes(db: Db) {
  return async (app: FastifyInstance): Promise<void> => {
    app.get('/health', { config: { roles: ['public'] } }, async () => {
      try {
        await pingDatabase(db);
      } catch (cause) {
        throw new AppError(HttpStatus.ServiceUnavailable, ErrorCode.SERVICE_UNAVAILABLE, { cause });
      }
      return { status: 'ok', db: 'ok' };
    });
  };
}
