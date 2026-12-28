import type { FastifySchemaCompiler, FastifyTypeProvider } from 'fastify';
import type { z } from '@geo-assets/shared';

/** Gives handlers typed `body`, `query` and `params` from the route's zod schemas. */
export interface ZodTypeProvider extends FastifyTypeProvider {
  validator: this['schema'] extends z.ZodTypeAny ? z.output<this['schema']> : unknown;
}

/** Validates requests with zod; the parsed value (unknown fields stripped) replaces the input. */
export const zodValidatorCompiler: FastifySchemaCompiler<z.ZodTypeAny> =
  ({ schema }) =>
  (data) => {
    const result = schema.safeParse(data);
    return result.success ? { value: result.data } : { error: result.error };
  };
