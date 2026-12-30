import { loadConfig } from '../config.js';
import type { AppDependencies } from '../index.js';

export const testConfig: AppDependencies['config'] = {
  databaseUrl: 'test',
  logLevel: 'silent',
  perIpLoginLimit: 10,
  trustProxy: undefined,
  apiDocsEnabled: true,
  map: loadConfig({}).map,
};
