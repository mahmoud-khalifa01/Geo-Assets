import { FastifyInstance } from 'fastify';

export async function authRoutes(fastify: FastifyInstance) {
  // Placeholder routes — implemented in TASK-004
  fastify.get(
    '/login',
    {
      schema: {
        operationId: 'loginPlaceholder',
        description: 'Placeholder — login implemented in TASK-004',
      },
    },
    async () => {
      return { message: 'Login endpoint — implemented in TASK-004' };
    }
  );

  fastify.get(
    '/logout',
    {
      schema: {
        operationId: 'logoutPlaceholder',
        description: 'Placeholder — logout implemented in TASK-004',
      },
    },
    async () => {
      return { message: 'Logout endpoint — implemented in TASK-004' };
    }
  );

  fastify.get(
    '/me',
    {
      schema: {
        operationId: 'mePlaceholder',
        description: 'Placeholder — /auth/me implemented in TASK-004',
      },
    },
    async () => {
      return { message: 'Auth me endpoint — implemented in TASK-004' };
    }
  );

  fastify.put(
    '/language',
    {
      schema: {
        operationId: 'languagePlaceholder',
        description: 'Placeholder — language preference implemented in TASK-004',
      },
    },
    async () => {
      return { message: 'Language endpoint — implemented in TASK-004' };
    }
  );
}
