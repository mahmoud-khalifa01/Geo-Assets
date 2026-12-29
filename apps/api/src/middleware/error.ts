import { STATUS_CODES } from 'node:http';
import type { FastifyError, FastifyReply, FastifyRequest } from 'fastify';
import { ErrorCode, HttpStatus, z, type ErrorCodeType, type Problem } from '@geo-assets/shared';
import { AppError, type AppErrorOptions } from '../http/app-error.js';

const PG_INVALID_CHARACTER = '22021';

const CLIENT_ERROR_CODES: Record<number, ErrorCodeType> = {
  [HttpStatus.NotFound]: ErrorCode.NOT_FOUND,
  [HttpStatus.ImageTooLarge]: ErrorCode.PAYLOAD_TOO_LARGE,
  [HttpStatus.ImageTypeNotAllowed]: ErrorCode.UNSUPPORTED_MEDIA_TYPE,
  [HttpStatus.TooManyRequests]: ErrorCode.TOO_MANY_REQUESTS,
};

function sendProblem(
  reply: FastifyReply,
  status: number,
  code: ErrorCodeType,
  { detail, fields, retryAfterSeconds }: AppErrorOptions = {}
): FastifyReply {
  const problem: Problem = {
    type: 'about:blank',
    title: STATUS_CODES[status] ?? 'Error',
    status,
    code,
    ...(detail !== undefined && { detail }),
    ...(fields !== undefined && { fields }),
    ...(retryAfterSeconds !== undefined && { retryAfterSeconds }),
  };
  if (retryAfterSeconds !== undefined) {
    reply.header('retry-after', retryAfterSeconds);
  }
  return reply.status(status).type('application/problem+json').send(JSON.stringify(problem));
}

/**
 * Maps each invalid field to a stable reason (`too_small`, `invalid_type`...). The web app
 * translates reasons, so no server-side text in one language reaches the user.
 */
function fieldReasons(error: z.ZodError): Record<string, string> {
  const fields: Record<string, string> = {};
  for (const issue of error.issues) {
    fields[issue.path.join('.') || '_'] ??= issue.code;
  }
  return fields;
}

export function errorHandler(
  error: FastifyError | AppError | z.ZodError,
  request: FastifyRequest,
  reply: FastifyReply
): FastifyReply {
  if (error instanceof AppError) {
    if (error.status >= 500) {
      request.log.error({ err: error.cause ?? error }, 'request failed');
    }
    return sendProblem(reply, error.status, error.code, error.options);
  }
  // Only request validation carries a context; a ZodError thrown elsewhere is a server bug.
  if (error instanceof z.ZodError && 'validationContext' in error) {
    return sendProblem(reply, HttpStatus.ValidationError, ErrorCode.VALIDATION_ERROR, {
      fields: fieldReasons(error),
    });
  }
  // PostgreSQL text cannot hold a NUL character, so this is bad input rather than a fault.
  if ('code' in error && error.code === PG_INVALID_CHARACTER) {
    return sendProblem(reply, HttpStatus.BadRequest, ErrorCode.BAD_REQUEST);
  }
  // Fastify's own rejections: malformed JSON, body too large, unsupported content type...
  const status = 'statusCode' in error ? error.statusCode : undefined;
  if (status !== undefined && status >= 400 && status < 500) {
    return sendProblem(reply, status, CLIENT_ERROR_CODES[status] ?? ErrorCode.BAD_REQUEST);
  }
  request.log.error({ err: error }, 'request failed');
  return sendProblem(reply, HttpStatus.ServerError, ErrorCode.INTERNAL_ERROR);
}

export function notFoundHandler(_request: FastifyRequest, reply: FastifyReply): FastifyReply {
  return sendProblem(reply, HttpStatus.NotFound, ErrorCode.NOT_FOUND);
}
