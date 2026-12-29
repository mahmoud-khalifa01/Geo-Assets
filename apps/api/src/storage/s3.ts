import type { Readable } from 'node:stream';
import { Client } from 'minio';
import type { AppConfig } from '../config.js';
import type { StorageAdapter } from './types.js';

/** The subset of the MinIO client used here, so tests can pass a fake client. */
export interface S3ClientLike {
  bucketExists(bucket: string): Promise<boolean>;
  makeBucket(bucket: string, region?: string): Promise<void>;
  putObject(
    bucket: string,
    key: string,
    body: Buffer,
    size: number,
    metadata?: Record<string, string>
  ): Promise<unknown>;
  getObject(bucket: string, key: string): Promise<Readable>;
  removeObject(bucket: string, key: string): Promise<void>;
}

export interface MinioEndpoint {
  endPoint: string;
  port: number;
  useSSL: boolean;
}

/** `MINIO_ENDPOINT` is `host` or `host:port`; SSL comes from `MINIO_USE_SSL` (or a URL scheme). */
export function parseMinioEndpoint(endpoint: string, useSsl: boolean): MinioEndpoint {
  const hasScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(endpoint);
  const url = new URL(hasScheme ? endpoint : `${useSsl ? 'https' : 'http'}://${endpoint}`);
  const ssl = hasScheme ? url.protocol === 'https:' : useSsl;
  return {
    endPoint: url.hostname,
    port: url.port ? Number(url.port) : ssl ? 443 : 80,
    useSSL: ssl,
  };
}

const NOT_FOUND_CODES = new Set(['NoSuchKey', 'NoSuchObject', 'NotFound', 'NoSuchBucket']);

function isNotFound(error: unknown): boolean {
  const { code, statusCode } = error as { code?: string; statusCode?: number };
  return (code !== undefined && NOT_FOUND_CODES.has(code)) || statusCode === 404;
}

/** MinIO/S3 storage. Objects stay private: no bucket policy is ever set by this adapter. */
export class S3Storage implements StorageAdapter {
  private readonly client: S3ClientLike;
  private bucketReady?: Promise<void>;

  constructor(
    config: Pick<
      AppConfig,
      'minioEndpoint' | 'minioAccessKey' | 'minioSecretKey' | 'minioBucket' | 'minioUseSsl'
    >,
    client?: S3ClientLike
  ) {
    const endpoint = parseMinioEndpoint(config.minioEndpoint, config.minioUseSsl);
    this.client =
      client ??
      new Client({
        endPoint: endpoint.endPoint,
        port: endpoint.port,
        useSSL: endpoint.useSSL,
        accessKey: config.minioAccessKey,
        secretKey: config.minioSecretKey,
      });
    this.bucket = config.minioBucket;
  }

  private readonly bucket: string;

  private ensureBucket(): Promise<void> {
    if (!this.bucketReady) {
      this.bucketReady = (async () => {
        if (!(await this.client.bucketExists(this.bucket))) {
          try {
            await this.client.makeBucket(this.bucket);
          } catch (error) {
            const { code } = error as { code?: string };
            if (code !== 'BucketAlreadyOwnedByYou' && code !== 'BucketAlreadyExists') throw error;
          }
        }
      })().catch((error) => {
        this.bucketReady = undefined;
        throw error;
      });
    }
    return this.bucketReady;
  }

  async put(key: string, body: Buffer, contentType: string): Promise<void> {
    await this.ensureBucket();
    await this.client.putObject(this.bucket, key, body, body.length, {
      'Content-Type': contentType,
    });
  }

  async get(key: string): Promise<Buffer | undefined> {
    try {
      const stream = await this.client.getObject(this.bucket, key);
      const chunks: Buffer[] = [];
      for await (const chunk of stream) chunks.push(Buffer.from(chunk as Buffer));
      return Buffer.concat(chunks);
    } catch (error) {
      if (isNotFound(error)) return undefined;
      throw error;
    }
  }

  async delete(key: string): Promise<void> {
    try {
      await this.client.removeObject(this.bucket, key);
    } catch (error) {
      if (!isNotFound(error)) throw error;
    }
  }
}
