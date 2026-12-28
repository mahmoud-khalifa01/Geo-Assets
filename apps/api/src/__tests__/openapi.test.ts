import { readFile } from 'node:fs/promises';
import { Validator } from '@seriousme/openapi-schema-validator';
import { beforeAll, describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import { createDatabase } from '../db/database.js';
import { API_PREFIX, buildApp } from '../index.js';
import { testConfig } from './test-config.js';

const CONTRACT = new URL(
  '../../../../docs/03-technical-planning/api/openapi.yaml',
  import.meta.url
);
const METHODS = ['get', 'post', 'put', 'patch', 'delete'];

interface Operation {
  operationId: string;
  'x-roles': string[];
  'x-features': string[];
  'x-tasks': string[];
}

describe('TASK-003 OpenAPI contract', () => {
  let contract: { servers: { url: string }[]; paths: Record<string, Record<string, Operation>> };
  let operations: { key: string; operation: Operation }[];

  beforeAll(async () => {
    contract = parse(await readFile(CONTRACT, 'utf8'));
    operations = Object.entries(contract.paths).flatMap(([path, item]) =>
      METHODS.filter((method) => item[method]).map((method) => ({
        key: `${method.toUpperCase()} ${API_PREFIX}${path.replace(/\{(\w+)\}/g, ':$1')}`,
        operation: item[method],
      }))
    );
  });

  it('is a valid OpenAPI 3.1 document', async () => {
    const validator = new Validator();
    const result = await validator.validate(structuredClone(contract));
    expect(result.errors ?? []).toEqual([]);
    expect(validator.version).toBe('3.1');
    // Throws when a $ref does not resolve.
    validator.resolveRefs();
  });

  it('keeps 24 uniquely named operations, each with roles, features and tasks', () => {
    expect(contract.servers).toEqual([{ url: API_PREFIX }]);
    expect(operations).toHaveLength(24);
    expect(new Set(operations.map((o) => o.operation.operationId)).size).toBe(24);
    for (const { key, operation } of operations) {
      const roles = operation['x-roles'];
      expect([['public'], ['admin'], ['admin', 'viewer']], key).toContainEqual(roles);
      expect(Array.isArray(operation['x-features']), key).toBe(true);
      expect(
        operation['x-tasks'].every((task) => /^TASK-0\d\d$/.test(task)),
        key
      ).toBe(true);
    }
  });

  it('covers every implemented route with the same roles', async () => {
    const db = createDatabase('postgresql://unused@127.0.0.1:1/none');
    const app = await buildApp({ config: testConfig, db });
    try {
      const allowed = new Map(operations.map((o) => [o.key, o.operation['x-roles']]));
      expect(app.routeRegistry.length).toBeGreaterThan(0);
      for (const { method, url, roles } of app.routeRegistry) {
        expect(allowed.get(`${method} ${url}`), `${method} ${url}`).toEqual(roles);
      }
    } finally {
      await app.close();
      await db.destroy();
    }
  });
});
