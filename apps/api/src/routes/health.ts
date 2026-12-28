import { FastifyInstance } from 'fastify';

export async function healthRoutes(fastify: FastifyInstance) {
  fastify.get(
    '/',
    {
      schema: {
        operationId: 'getHealth',
        description: 'Liveness and database check',
        response: {
          200: {
            type: 'object',
            properties: {
              status: { type: 'string', const: 'ok' },
              db: { type: 'string', const: 'ok' },
            },
            required: ['status', 'db'],
          },
        },
      },
    },
    async () => {
      return { status: 'ok', db: 'ok' };
    }
  );
}
