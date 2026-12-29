import { Readable } from 'node:stream';
import { describe, expect, it } from 'vitest';
import { MemoryStorage } from './memory.js';
import { S3Storage, parseMinioEndpoint, type S3ClientLike } from './s3.js';

class FakeS3Client implements S3ClientLike {
  readonly objects = new Map<string, { body: Buffer; metadata?: Record<string, string> }>();
  readonly calls: string[] = [];
  bucketExistsResult = false;
  makeBucketError?: unknown;
  getError?: unknown;
  deleteError?: unknown;

  async bucketExists(bucket: string): Promise<boolean> {
    this.calls.push(`bucketExists:${bucket}`);
    return this.bucketExistsResult;
  }

  async makeBucket(bucket: string): Promise<void> {
    this.calls.push(`makeBucket:${bucket}`);
    if (this.makeBucketError) throw this.makeBucketError;
  }

  async putObject(
    bucket: string,
    key: string,
    body: Buffer,
    size: number,
    metadata?: Record<string, string>
  ): Promise<unknown> {
    this.calls.push(`put:${bucket}/${key}:${size}:${metadata?.['Content-Type']}`);
    this.objects.set(`${bucket}/${key}`, { body: Buffer.from(body), metadata });
    return {};
  }

  async getObject(bucket: string, key: string): Promise<Readable> {
    this.calls.push(`get:${bucket}/${key}`);
    if (this.getError) throw this.getError;
    const object = this.objects.get(`${bucket}/${key}`);
    if (!object) {
      throw Object.assign(new Error('missing'), { code: 'NoSuchKey', statusCode: 404 });
    }
    return Readable.from([object.body.subarray(0, 3), object.body.subarray(3)]);
  }

  async removeObject(bucket: string, key: string): Promise<void> {
    this.calls.push(`remove:${bucket}/${key}`);
    if (this.deleteError) throw this.deleteError;
    this.objects.delete(`${bucket}/${key}`);
  }
}

const config = {
  minioEndpoint: 'localhost:9000',
  minioAccessKey: 'key',
  minioSecretKey: 'secret',
  minioBucket: 'private-images',
  minioUseSsl: false,
};

describe('TASK-008 storage adapters', () => {
  it('stores, reads, overwrites and deletes in the memory adapter', async () => {
    const storage = new MemoryStorage();
    await storage.put('images/a.jpg', Buffer.from('one'), 'image/jpeg');
    await storage.put('images/a.jpg', Buffer.from('two'), 'image/png');
    expect(storage.keys()).toEqual(['images/a.jpg']);
    expect(storage.contentType('images/a.jpg')).toBe('image/png');
    expect((await storage.get('images/a.jpg'))?.toString()).toBe('two');
    await storage.delete('images/a.jpg');
    await storage.delete('images/missing.jpg');
    expect(await storage.get('images/a.jpg')).toBeUndefined();
  });

  it('parses MinIO endpoints with or without scheme and TLS from config', () => {
    expect(parseMinioEndpoint('localhost:9000', false)).toEqual({
      endPoint: 'localhost',
      port: 9000,
      useSSL: false,
    });
    expect(parseMinioEndpoint('minio.internal', true)).toEqual({
      endPoint: 'minio.internal',
      port: 443,
      useSSL: true,
    });
    expect(parseMinioEndpoint('minio.internal', false)).toEqual({
      endPoint: 'minio.internal',
      port: 80,
      useSSL: false,
    });
    expect(parseMinioEndpoint('http://minio:9000', true)).toEqual({
      endPoint: 'minio',
      port: 9000,
      useSSL: false,
    });
    expect(parseMinioEndpoint('https://storage.example', false)).toEqual({
      endPoint: 'storage.example',
      port: 443,
      useSSL: true,
    });
  });

  it('puts private objects with exact Content-Type and creates the bucket once', async () => {
    const client = new FakeS3Client();
    const storage = new S3Storage(config, client);
    await storage.put('images/a.jpg', Buffer.from('abc'), 'image/jpeg');
    await storage.put('thumbs/a.jpg', Buffer.from('de'), 'image/jpeg');
    expect(client.calls).toEqual([
      'bucketExists:private-images',
      'makeBucket:private-images',
      'put:private-images/images/a.jpg:3:image/jpeg',
      'put:private-images/thumbs/a.jpg:2:image/jpeg',
    ]);
    expect(client.objects.get('private-images/images/a.jpg')?.metadata).toEqual({
      'Content-Type': 'image/jpeg',
    });
  });

  it('tolerates an existing or concurrently created bucket', async () => {
    const existing = new FakeS3Client();
    existing.bucketExistsResult = true;
    await new S3Storage(config, existing).put('images/a.jpg', Buffer.from('abc'), 'image/jpeg');
    expect(existing.calls).toEqual([
      'bucketExists:private-images',
      'put:private-images/images/a.jpg:3:image/jpeg',
    ]);

    const race = new FakeS3Client();
    race.makeBucketError = Object.assign(new Error('exists'), { code: 'BucketAlreadyOwnedByYou' });
    await new S3Storage(config, race).put('images/a.jpg', Buffer.from('abc'), 'image/jpeg');
    expect(race.calls).toEqual([
      'bucketExists:private-images',
      'makeBucket:private-images',
      'put:private-images/images/a.jpg:3:image/jpeg',
    ]);
  });

  it('returns undefined for missing objects and rethrows storage failures', async () => {
    const client = new FakeS3Client();
    const storage = new S3Storage(config, client);
    await storage.put('images/a.jpg', Buffer.from('hello world'), 'image/jpeg');
    expect((await storage.get('images/a.jpg'))?.toString()).toBe('hello world');
    expect(await storage.get('images/missing.jpg')).toBeUndefined();
    await storage.delete('images/a.jpg');
    expect(await storage.get('images/a.jpg')).toBeUndefined();
    await storage.delete('images/missing.jpg');
    expect(client.calls).toContain('remove:private-images/images/missing.jpg');

    client.getError = Object.assign(new Error('down'), { code: 'InternalError', statusCode: 500 });
    await expect(storage.get('images/a.jpg')).rejects.toThrow('down');

    client.deleteError = Object.assign(new Error('denied'), { code: 'AccessDenied', statusCode: 403 });
    await expect(storage.delete('images/a.jpg')).rejects.toThrow('denied');
  });
});
