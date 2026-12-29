import type { Db } from '../db/database.js';
import type { StorageAdapter } from './types.js';

/** Images in the `image_objects` table, for a demo host without object storage (CR-008). */
export class DatabaseStorage implements StorageAdapter {
  constructor(private readonly db: Db) {}

  async put(key: string, body: Buffer, contentType: string): Promise<void> {
    await this.db
      .insertInto('image_objects')
      .values({ key, body, content_type: contentType })
      .execute();
  }

  async get(key: string): Promise<Buffer | undefined> {
    const row = await this.db
      .selectFrom('image_objects')
      .select('body')
      .where('key', '=', key)
      .executeTakeFirst();
    return row?.body;
  }

  async delete(key: string): Promise<void> {
    await this.db.deleteFrom('image_objects').where('key', '=', key).execute();
  }
}
