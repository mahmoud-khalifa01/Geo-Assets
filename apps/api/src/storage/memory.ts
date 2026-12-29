import type { StorageAdapter } from './types.js';

interface StoredObject {
  body: Buffer;
  contentType: string;
}

/** In-memory storage for tests and local unit checks; never used by the server. */
export class MemoryStorage implements StorageAdapter {
  private readonly objects = new Map<string, StoredObject>();

  async put(key: string, body: Buffer, contentType: string): Promise<void> {
    this.objects.set(key, { body: Buffer.from(body), contentType });
  }

  async get(key: string): Promise<Buffer | undefined> {
    const object = this.objects.get(key);
    return object && Buffer.from(object.body);
  }

  async delete(key: string): Promise<void> {
    this.objects.delete(key);
  }

  keys(): string[] {
    return [...this.objects.keys()].sort();
  }

  contentType(key: string): string | undefined {
    return this.objects.get(key)?.contentType;
  }
}
