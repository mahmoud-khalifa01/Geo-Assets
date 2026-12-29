import { Validator } from '@seriousme/openapi-schema-validator';
import { beforeAll, describe, expect, it } from 'vitest';
import { createDatabase } from '../db/database.js';
import { API_DOCS_PREFIX } from '../docs.js';
import { API_PREFIX, buildApp } from '../index.js';
import { isPending, loadContract, PENDING_TASKS, type Contract } from './contract.js';
import { testConfig } from './test-config.js';

describe('TASK-003 OpenAPI contract', () => {
  let contract: Contract;

  beforeAll(async () => {
    contract = await loadContract();
  });

  it('is a valid OpenAPI 3.1 document', async () => {
    const validator = new Validator();
    const result = await validator.validate(structuredClone(contract.document));
    expect(result.errors ?? []).toEqual([]);
    expect(validator.version).toBe('3.1');
    // Throws when a $ref does not resolve.
    validator.resolveRefs();
  });

  it('keeps 24 uniquely named operations, each with roles, features and tasks', () => {
    expect(contract.document.servers).toEqual([{ url: API_PREFIX }]);
    const { operations } = contract;
    expect(operations).toHaveLength(24);
    expect(new Set(operations.map((o) => o.operationId)).size).toBe(24);
    for (const { key, roles, features, tasks } of operations) {
      expect([['public'], ['admin'], ['admin', 'viewer']], key).toContainEqual(roles);
      expect(Array.isArray(features), key).toBe(true);
      expect(tasks.length, key).toBeGreaterThan(0);
      expect(
        tasks.every((task) => /^TASK-0\d\d$/.test(task)),
        key
      ).toBe(true);
    }
  });

  it('TC-121 implements exactly the operations of finished tasks, with the same roles', async () => {
    const db = createDatabase('postgresql://unused@127.0.0.1:1/none');
    const app = await buildApp({ config: testConfig, db });
    try {
      const implemented = app.routeRegistry
        .filter(({ url }) => !url.startsWith(API_DOCS_PREFIX))
        .map(({ method, url, roles }) => `${method} ${url} [${roles.join(', ')}]`);
      const expected = contract.operations
        .filter((operation) => !isPending(operation))
        .map(({ key, roles }) => `${key} [${roles.join(', ')}]`);
      expect(implemented.sort()).toEqual(expected.sort());
    } finally {
      await app.close();
      await db.destroy();
    }
  });

  it('lists only tasks that still own operations as pending', () => {
    const owners = new Set(contract.operations.flatMap((o) => o.tasks));
    expect(PENDING_TASKS.filter((task) => !owners.has(task))).toEqual([]);
  });
});
