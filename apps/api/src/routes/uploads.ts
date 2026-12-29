import '@fastify/multipart';
import type { FastifyInstance } from 'fastify';
import { AssetImageQuerySchema, ErrorCode, HttpStatus } from '@geo-assets/shared';
import { currentUser } from '../auth/guard.js';
import { AppError } from '../http/app-error.js';
import { IdParamsSchema } from '../http/params.js';
import type { ZodTypeProvider } from '../http/validation.js';
import type { UploadService } from '../uploads/upload-service.js';

const SIGNED_IN = { roles: ['admin', 'viewer'] as const };
const ADMIN = { roles: ['admin'] as const };

const validationFileError = (reason: string) =>
  new AppError(HttpStatus.ValidationError, ErrorCode.VALIDATION_ERROR, {
    fields: { file: reason },
  });

const badRequest = () => new AppError(HttpStatus.BadRequest, ErrorCode.BAD_REQUEST);

export function uploadRoutes(uploads: UploadService) {
  return async (instance: FastifyInstance): Promise<void> => {
    const app = instance.withTypeProvider<ZodTypeProvider>();

    app.post('/uploads/images', { config: ADMIN }, async (request, reply) => {
      const { id: actorId } = currentUser(request);
      if (!request.isMultipart()) throw badRequest();

      const multipartErrors = instance.multipartErrors;
      const mapParseError = (error: unknown): unknown => {
        if (error instanceof AppError) return error;
        if (error instanceof multipartErrors.RequestFileTooLargeError) {
          return new AppError(HttpStatus.ImageTooLarge, ErrorCode.IMAGE_TOO_LARGE);
        }
        if (
          error instanceof multipartErrors.FilesLimitError ||
          error instanceof multipartErrors.FieldsLimitError ||
          error instanceof multipartErrors.PartsLimitError ||
          error instanceof multipartErrors.PrototypeViolationError
        ) {
          return validationFileError('invalid_type');
        }
        if (
          error instanceof multipartErrors.InvalidMultipartContentTypeError ||
          error instanceof multipartErrors.PrematureCloseError
        ) {
          return badRequest();
        }
        // Malformed/truncated multipart bodies reach here from busboy.
        return badRequest();
      };

      let file: { buffer: Buffer; filename?: string } | undefined;
      try {
        for await (const part of request.parts()) {
          if (part.type !== 'file') throw validationFileError('invalid_type');
          if (part.fieldname !== 'file' || file) {
            part.file.resume();
            throw validationFileError('invalid_type');
          }
          const buffer = await part.toBuffer();
          file = { buffer, filename: part.filename };
        }
      } catch (error) {
        throw mapParseError(error);
      }

      if (!file) throw validationFileError('required');

      const staged = await uploads.stage(actorId, file);
      return reply.status(HttpStatus.Created).send(staged);
    });

    app.get(
      '/assets/:id/image',
      {
        config: SIGNED_IN,
        schema: { params: IdParamsSchema, querystring: AssetImageQuerySchema },
      },
      async (request, reply) => {
        const { bytes, mime } = await uploads.getAssetImage(request.params.id, request.query.size);
        return reply
          .header('content-type', mime)
          .header('content-length', String(bytes.length))
          .header('cache-control', 'private, no-store')
          .header('x-content-type-options', 'nosniff')
          .send(bytes);
      }
    );
  };
}
