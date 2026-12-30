import { randomBytes } from 'node:crypto';
import { crc32, deflateSync } from 'node:zlib';
import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import { detectImageType, ErrorCode, HttpStatus, Limits } from '@geo-assets/shared';
import { AppError } from '../http/app-error.js';
import { processImage } from './image.js';
import { jpegFixture, pngFixture } from '../__tests__/image-fixtures.js';

async function expectAppError(promise: Promise<unknown>, status: number, code: string) {
  const error: unknown = await promise.then(
    () => undefined,
    (reason: unknown) => reason
  );
  expect(error).toBeInstanceOf(AppError);
  expect(error).toMatchObject({ status, code });
}

describe('TASK-008 image processing', () => {
  it('detects JPEG and PNG from magic bytes only', async () => {
    const jpeg = await jpegFixture({ width: 20, height: 20 });
    const png = await pngFixture({ width: 20, height: 20 });
    expect(detectImageType(jpeg)).toBe('image/jpeg');
    expect(detectImageType(png)).toBe('image/png');
    expect(
      detectImageType(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"></svg>'))
    ).toBeNull();
    expect(detectImageType(Buffer.from('GIF89a'))).toBeNull();
    expect(detectImageType(Buffer.alloc(0))).toBeNull();
  });

  it('re-encodes JPEG, applies orientation, strips EXIF/GPS, and makes a 256px thumbnail', async () => {
    const input = await jpegFixture({
      width: 1200,
      height: 800,
      orientation: 6,
      exifSentinel: 'GeoCamSecret',
    });
    const inputMeta = await sharp(input).metadata();
    expect(inputMeta.exif).toBeDefined();
    expect(inputMeta.exif?.includes(Buffer.from([0x25, 0x88]))).toBe(true);
    expect(inputMeta.orientation).toBe(6);

    const result = await processImage(input);
    expect(result.mime).toBe('image/jpeg');
    // Orientation 6 (90 degree rotation) swaps the dimensions.
    expect({ width: result.width, height: result.height }).toEqual({ width: 800, height: 1200 });

    const fullMeta = await sharp(result.full).metadata();
    expect(fullMeta.format).toBe('jpeg');
    expect({ width: fullMeta.width, height: fullMeta.height }).toEqual({
      width: 800,
      height: 1200,
    });
    expect(fullMeta.exif).toBeUndefined();
    expect(fullMeta.orientation).toBeUndefined();
    expect(fullMeta.icc).toBeUndefined();
    expect(fullMeta.xmp).toBeUndefined();
    expect(fullMeta.iptc).toBeUndefined();
    expect(result.full.includes(Buffer.from('GeoCamSecret'))).toBe(false);

    const thumbMeta = await sharp(result.thumb).metadata();
    expect(thumbMeta.format).toBe('jpeg');
    expect(Math.max(thumbMeta.width ?? 0, thumbMeta.height ?? 0)).toBe(Limits.imageThumbnailSize);
    expect({ width: thumbMeta.width, height: thumbMeta.height }).toEqual({
      width: 171,
      height: 256,
    });
    expect(thumbMeta.exif).toBeUndefined();
    expect(result.thumb.includes(Buffer.from('GeoCamSecret'))).toBe(false);
  });

  it('keeps aspect ratio and caps the longest edge at 4,000 px', async () => {
    const input = await jpegFixture({ width: 5000, height: 1000 });
    const result = await processImage(input);
    expect({ width: result.width, height: result.height }).toEqual({ width: 4000, height: 800 });
    const thumbMeta = await sharp(result.thumb).metadata();
    expect({ width: thumbMeta.width, height: thumbMeta.height }).toEqual({
      width: 256,
      height: 51,
    });
  });

  it('does not enlarge small images', async () => {
    const input = await jpegFixture({ width: 120, height: 80 });
    const result = await processImage(input);
    expect({ width: result.width, height: result.height }).toEqual({ width: 120, height: 80 });
    const thumbMeta = await sharp(result.thumb).metadata();
    expect({ width: thumbMeta.width, height: thumbMeta.height }).toEqual({
      width: 120,
      height: 80,
    });
  });

  it('re-encodes PNG including transparency and strips metadata', async () => {
    const input = await pngFixture({ width: 640, height: 480, alpha: true });
    const result = await processImage(input);
    expect(result.mime).toBe('image/png');
    expect({ width: result.width, height: result.height }).toEqual({ width: 640, height: 480 });
    const fullMeta = await sharp(result.full).metadata();
    expect(fullMeta.format).toBe('png');
    expect(fullMeta.hasAlpha).toBe(true);
    expect(fullMeta.exif).toBeUndefined();
    const thumbMeta = await sharp(result.thumb).metadata();
    expect({ width: thumbMeta.width, height: thumbMeta.height }).toEqual({
      width: 256,
      height: 192,
    });
  });

  it('TC-029 BUG-006 accepts a JPEG with camera data after its end and drops that data', async () => {
    const jpeg = await jpegFixture({ width: 64, height: 64 });
    const extra = Buffer.from('SEFT<html><script>alert(1)</script></html>');
    const { full, thumb } = await processImage(Buffer.concat([jpeg, extra]));
    expect(full.includes(Buffer.from('SEFT'))).toBe(false);
    expect(thumb.includes(Buffer.from('SEFT'))).toBe(false);
  });

  it('CR-012 keeps every colour of a PNG', async () => {
    const data = Buffer.from(
      Array.from({ length: 64 * 64 }, (_, i) => [i >> 4, i & 255, 90]).flat()
    );
    const input = await sharp(data, { raw: { width: 64, height: 64, channels: 3 } })
      .png()
      .toBuffer();
    const { full } = await processImage(input);
    expect(await sharp(full).raw().toBuffer()).toEqual(data);
  });

  it('CR-012 BUG-036 keeps every colour of a photo close to 5 MB', async () => {
    const [width, height] = [1952, 1464];
    const noise = randomBytes(width * height * 3);
    const data = noise.map(
      (byte, i) => 60 + 50 * Math.sin(i / 3 / width / 90) + ((i % width) / width) * 80 + (byte & 15)
    );
    const input = await sharp(data, { raw: { width, height, channels: 3 } })
      .png({ adaptiveFiltering: true, compressionLevel: 9 })
      .toBuffer();
    expect(input.length).toBeGreaterThan(4_000_000);
    expect(input.length).toBeLessThan(Limits.imageMaxBytes);
    const { full } = await processImage(input);
    expect((await sharp(full).raw().toBuffer()).equals(data)).toBe(true);
  });

  it('CR-012 stores a PNG with fewer colours when it would grow over 5 MB', async () => {
    const side = 1450;
    const noise = randomBytes(side * side * 3).map((byte) => byte & 0x3f);
    const input = await sharp(noise, { raw: { width: side, height: side, channels: 3 } })
      .png({ compressionLevel: 9 })
      .toBuffer();
    expect(input.length).toBeLessThan(Limits.imageMaxBytes);
    expect((await processImage(input)).full.length).toBeLessThanOrEqual(Limits.imageMaxBytes);
  });

  it('rejects unsupported, disguised, truncated and polyglot files with 415', async () => {
    const jpeg = await jpegFixture({ width: 64, height: 64 });
    const png = await pngFixture({ width: 64, height: 64 });
    const webp = await sharp(await jpegFixture({ width: 32, height: 32 }))
      .webp()
      .toBuffer();

    const cases: Array<[string, Buffer]> = [
      [
        'SVG',
        Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'),
      ],
      ['GIF', Buffer.from('GIF89a\x01\x00\x01\x00\x00\x00\x00;')],
      ['WebP', webp],
      ['text', Buffer.from('definitely not an image')],
      ['PNG signature only', Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])],
      ['truncated JPEG', jpeg.subarray(0, Math.floor(jpeg.length / 2))],
      ['JPEG without EOI', jpeg.subarray(0, jpeg.length - 2)],
      ['PNG + HTML polyglot', Buffer.concat([png, Buffer.from('<html>polyglot</html>')])],
    ];

    for (const [label, buffer] of cases) {
      await expectAppError(
        processImage(buffer),
        HttpStatus.ImageTypeNotAllowed,
        ErrorCode.IMAGE_TYPE_NOT_ALLOWED
      ).catch((error) => {
        throw new Error(`${label}: ${String(error)}`);
      });
    }
  });

  it('rejects inputs over 5 MB with 413 and checks size before type', async () => {
    await expectAppError(
      processImage(Buffer.alloc(Limits.imageMaxBytes + 1, 0x41)),
      HttpStatus.ImageTooLarge,
      ErrorCode.IMAGE_TOO_LARGE
    );
    // Exactly 5 MB is allowed by the byte limit, then fails magic-byte validation.
    await expectAppError(
      processImage(Buffer.alloc(Limits.imageMaxBytes, 0x41)),
      HttpStatus.ImageTypeNotAllowed,
      ErrorCode.IMAGE_TYPE_NOT_ALLOWED
    );
  });

  it('rejects a decompression-bomb PNG above the pixel limit with 413', async () => {
    const signature = Buffer.from('89504e470d0a1a0a', 'hex');
    const chunk = (type: string, data: Buffer) => {
      const length = Buffer.alloc(4);
      length.writeUInt32BE(data.length);
      const typed = Buffer.concat([Buffer.from(type, 'ascii'), data]);
      const checksum = Buffer.alloc(4);
      checksum.writeUInt32BE(crc32(typed) >>> 0);
      return Buffer.concat([length, typed, checksum]);
    };
    const width = 8000;
    const height = 8000;
    const header = Buffer.alloc(13);
    header.writeUInt32BE(width, 0);
    header.writeUInt32BE(height, 4);
    header[8] = 1; // 1-bit greyscale keeps the compressed fixture tiny (64 MP > 50 MP limit)
    const scanlines = Buffer.alloc(height * (1 + Math.ceil(width / 8)));
    const bomb = Buffer.concat([
      signature,
      chunk('IHDR', header),
      chunk('IDAT', deflateSync(scanlines, { level: 9 })),
      chunk('IEND', Buffer.alloc(0)),
    ]);
    expect(bomb.length).toBeLessThan(Limits.imageMaxBytes);
    await expectAppError(processImage(bomb), HttpStatus.ImageTooLarge, ErrorCode.IMAGE_TOO_LARGE);
  });
});
