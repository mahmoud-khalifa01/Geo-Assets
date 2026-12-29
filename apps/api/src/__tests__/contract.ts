import { readFile } from 'node:fs/promises';
import { parse } from 'yaml';
import type { RouteRole } from '../http/route-registry.js';
import { API_PREFIX } from '../index.js';

const CONTRACT = new URL(
  '../../../../docs/03-technical-planning/api/openapi.yaml',
  import.meta.url
);
const METHODS = ['get', 'post', 'put', 'patch', 'delete'];

/**
 * Tasks whose operations are in the contract but not built yet. Remove a task here when its
 * routes are added; the inventory test fails until routes and list agree.
 */
export const PENDING_TASKS = [
  'TASK-007',
  'TASK-008',
  'TASK-009',
  'TASK-010',
  'TASK-011',
  'TASK-012',
  'TASK-013',
  'TASK-014',
  'TASK-015',
  'TASK-016',
];

export interface Operation {
  /** Method and Fastify path, e.g. `GET /api/v1/assets/:id`. */
  key: string;
  method: string;
  url: string;
  operationId: string;
  roles: RouteRole[];
  features: string[];
  tasks: string[];
}

export interface Contract {
  document: {
    servers: { url: string }[];
    info: Record<string, unknown>;
    paths: Record<string, Record<string, unknown>>;
  };
  operations: Operation[];
}

export const isPending = ({ tasks }: Operation) =>
  tasks.some((task) => PENDING_TASKS.includes(task));

export async function loadContract(): Promise<Contract> {
  const document = parse(await readFile(CONTRACT, 'utf8'));
  const paths: [string, Record<string, Record<string, unknown>>][] = Object.entries(document.paths);
  const operations = paths.flatMap(([path, item]) =>
    METHODS.filter((name) => item[name]).map((name) => {
      const method = name.toUpperCase();
      const url = API_PREFIX + path.replace(/\{(\w+)\}/g, ':$1');
      const operation = item[name];
      return {
        key: `${method} ${url}`,
        method,
        url,
        operationId: operation.operationId as string,
        roles: operation['x-roles'] as RouteRole[],
        features: operation['x-features'] as string[],
        tasks: operation['x-tasks'] as string[],
      };
    })
  );
  return { document, operations };
}
