import type { AppConfig } from '../config.js';
import type { Db } from '../db/database.js';
import { DatabaseStorage } from './database.js';
import { S3Storage } from './s3.js';
import type { StorageAdapter } from './types.js';

export const createStorage = (config: AppConfig, db: Db): StorageAdapter =>
  config.imageStorage === 'database' ? new DatabaseStorage(db) : new S3Storage(config);
