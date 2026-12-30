import sharp from 'sharp';
import { detectImageType, ErrorCode, HttpStatus, Limits, type ImageMime } from '@geo-assets/shared';
import { AppError } from '../http/app-error.js';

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

/**
 * Tried in this order until the stored PNG is within the limit. Which filter compresses better
 * depends on the picture; fewer colours are the last resort, instead of refusing the photo.
 */
const PNG_ATTEMPTS = [
  { palette: false, adaptiveFiltering: true, compressionLevel: 6 },
  { palette: false, adaptiveFiltering: false, compressionLevel: 9 },
  { palette: false, adaptiveFiltering: true, compressionLevel: 9 },
  { palette: true, effort: 1 },
];

const notAllowed = () =>
  new AppError(HttpStatus.ImageTypeNotAllowed, ErrorCode.IMAGE_TYPE_NOT_ALLOWED);
const tooLarge = () => new AppError(HttpStatus.ImageTooLarge, ErrorCode.IMAGE_TOO_LARGE);

/** Sharp rejects input over `limitInputPixels`; that is an oversize image, not a bad type. */
function isPixelLimitError(error: unknown): boolean {
  return error instanceof Error && /pixel limit/i.test(error.message);
}

const encode = (pipeline: SharpPipeline, mime: ImageMime): SharpPipeline =>
  mime === 'image/jpeg'
    ? pipeline.jpeg({ quality: Limits.imageQuality })
    : pipeline.png(PNG_ATTEMPTS[0]);

/**
 * Validates by magic bytes, rejects unsupported and incomplete images, then re-encodes the
 * full image and a thumbnail, which also drops anything hidden in or after the picture. Decoding uses bounded pixel count and `failOn: error`; output
 * carries no EXIF/XMP/ICC metadata because sharp strips it unless explicitly kept.
 */
export async function processImage(buffer: Buffer): Promise<ProcessedImage> {
  if (buffer.length > Limits.imageMaxBytes) throw tooLarge();
  const mime = detectImageType(buffer);
  if (!mime) throw notAllowed();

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
      sharp(buffer, inputOptions).rotate().resize({
        width: Limits.imageMaxWidth,
        height: Limits.imageMaxHeight,
        fit: 'inside',
        withoutEnlargement: true,
      }),
      mime
    );
    let { data, info } = await full.toBuffer({ resolveWithObject: true });
    if (mime === 'image/png') {
      for (const options of PNG_ATTEMPTS.slice(1)) {
        if (data.length <= Limits.imageMaxBytes) break;
        ({ data, info } = await full.png(options).toBuffer({ resolveWithObject: true }));
      }
    }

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
