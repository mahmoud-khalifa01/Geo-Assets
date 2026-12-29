/**
 * Private object storage for asset images. Implementations must never expose public URLs or
 * static paths; callers stream bytes through the authenticated image route.
 */
export interface StorageAdapter {
  put(key: string, body: Buffer, contentType: string): Promise<void>;
  /** Returns undefined when the object does not exist. */
  get(key: string): Promise<Buffer | undefined>;
  /** Idempotent: deleting a missing object is not an error. */
  delete(key: string): Promise<void>;
}
