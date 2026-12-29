import sharp from 'sharp';
import { ErrorCode, HttpStatus, Limits } from '@geo-assets/shared';
import { AppError } from '../http/app-error.js';

export type ImageMime = 'image/jpeg' | 'image/png';

export interface ProcessedImage {
  mime: ImageMime;
  /** Re-encoded full image with all metadata removed. */
  full: Buffer;
  width: number;
  height: number;
  /** 256 px longest-edge thumbnail, also metadata-free. */
  thumb: Buffer;
}

type SharpPipeline = ReturnType<typeof sharp>;

const JPEG_MAGIC = Buffer.from([0xff, 0xd8, 0xff]);
const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

const notAllowed = () =>
  new AppError(HttpStatus.ImageTypeNotAllowed, ErrorCode.IMAGE_TYPE_NOT_ALLOWED);
const tooLarge = () => new AppError(HttpStatus.ImageTooLarge, ErrorCode.IMAGE_TOO_LARGE);

/** Detects the image type from content bytes only; file name and Content-Type are ignored. */
export function detectImageType(buffer: Buffer): ImageMime | null {
  if (buffer.length >= JPEG_MAGIC.length && buffer.subarray(0, 3).equals(JPEG_MAGIC)) {
    return 'image/jpeg';
  }
  if (buffer.length >= PNG_MAGIC.length && buffer.subarray(0, 8).equals(PNG_MAGIC)) {
    return 'image/png';
  }
  return null;
}

function pngStructureIsComplete(buffer: Buffer): boolean {
  let offset = PNG_MAGIC.length;
  while (offset + 12 <= buffer.length) {
    const length = buffer.readUInt32BE(offset);
    const type = buffer.subarray(offset + 4, offset + 8).toString('ascii');
    const end = offset + 12 + length;
    if (end > buffer.length) return false;
    if (type === 'IEND') return end === buffer.length;
    offset = end;
  }
  return false;
}

function jpegStructureIsComplete(buffer: Buffer): boolean {
  const eoi = buffer.lastIndexOf(Buffer.from([0xff, 0xd9]));
  if (eoi < 2) return false;
  // Appended data after the image is how image/markup polyglots are built. Only harmless
  // spacing is tolerated after the end marker.
  for (let i = eoi + 2; i < buffer.length; i += 1) {
    const byte = buffer[i];
    if (byte !== 0x00 && byte !== 0x09 && byte !== 0x0a && byte !== 0x0d && byte !== 0x20) {
      return false;
    }
  }
  return true;
}

/** Sharp rejects input over `limitInputPixels`; that is an oversize image, not a bad type. */
function isPixelLimitError(error: unknown): boolean {
  return error instanceof Error && /pixel limit/i.test(error.message);
}

function encode(pipeline: SharpPipeline, mime: ImageMime): SharpPipeline {
  return mime === 'image/jpeg'
    ? pipeline.jpeg({ quality: Limits.imageQuality })
    : pipeline.png({ quality: Limits.imageQuality, compressionLevel: 9 });
}

/**
 * Validates by magic bytes, rejects unsupported/corrupt/polyglot images, then re-encodes the
 * full image and a thumbnail. Decoding uses bounded pixel count and `failOn: error`; output
 * carries no EXIF/XMP/ICC metadata because sharp strips it unless explicitly kept.
 */
export async function processImage(buffer: Buffer): Promise<ProcessedImage> {
  if (buffer.length > Limits.imageMaxBytes) throw tooLarge();
  const mime = detectImageType(buffer);
  if (!mime) throw notAllowed();
  if (mime === 'image/png' ? !pngStructureIsComplete(buffer) : !jpegStructureIsComplete(buffer)) {
    throw notAllowed();
  }

  const expectedFormat = mime === 'image/jpeg' ? 'jpeg' : 'png';
  const inputOptions = {
    failOn: 'error' as const,
    limitInputPixels: Limits.imageMaxInputPixels,
    animated: false,
  };

  try {
    const metadata = await sharp(buffer, inputOptions).metadata();
    if (
      metadata.format !== expectedFormat ||
      !metadata.width ||
      !metadata.height ||
      (metadata.pages !== undefined && metadata.pages > 1)
    ) {
      throw notAllowed();
    }

    // `.rotate()` applies EXIF orientation before the metadata is stripped.
    const full = encode(
      sharp(buffer, inputOptions)
        .rotate()
        .resize({
          width: Limits.imageMaxWidth,
          height: Limits.imageMaxHeight,
          fit: 'inside',
          withoutEnlargement: true,
        }),
      mime
    );
    const { data, info } = await full.toBuffer({ resolveWithObject: true });

    if (
      data.length > Limits.imageMaxBytes ||
      info.width > Limits.imageMaxWidth ||
      info.height > Limits.imageMaxHeight
    ) {
      throw tooLarge();
    }

    const thumb = await encode(
      sharp(data, { failOn: 'error', limitInputPixels: Limits.imageMaxInputPixels }).resize({
        width: Limits.imageThumbnailSize,
        height: Limits.imageThumbnailSize,
        fit: 'inside',
        withoutEnlargement: true,
      }),
      mime
    ).toBuffer();

    return { mime, full: data, width: info.width, height: info.height, thumb };
  } catch (error) {
    if (error instanceof AppError) throw error;
    if (isPixelLimitError(error)) throw tooLarge();
    throw notAllowed();
  }
}
