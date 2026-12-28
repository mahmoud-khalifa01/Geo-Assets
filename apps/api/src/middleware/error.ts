import { FastifyError, FastifyReply, FastifyRequest } from 'fastify';
import { HttpStatus } from '@geo-assets/shared';

export async function errorHandler(
  error: FastifyError,
  request: FastifyRequest,
  reply: FastifyReply
): Promise<void> {
  const statusCode = error.statusCode || HttpStatus.ServerError;

  request.log.error(error);

  // Don't leak internal error details to client
  const isProduction = process.env.APP_ENV === 'production';
  const message = isProduction ? 'Internal server error' : error.message;

  reply.status(statusCode).send({
    type: 'about:blank',
    title: statusCode === 500 ? 'Internal Server Error' : 'Error',
    status: statusCode,
    code: 'INTERNAL_ERROR',
    detail: message,
  });
}
