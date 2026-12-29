import sharp from 'sharp';

export interface JpegFixtureOptions {
  width?: number;
  height?: number;
  orientation?: number;
  /** When set, writes EXIF (including a GPS IFD pointer and this make value) into the image. */
  exifSentinel?: string;
  color?: { r: number; g: number; b: number };
}

export async function jpegFixture({
  width = 1200,
  height = 800,
  orientation,
  exifSentinel,
  color = { r: 180, g: 70, b: 40 },
}: JpegFixtureOptions = {}): Promise<Buffer> {
  let pipeline = sharp({ create: { width, height, channels: 3, background: color } }).jpeg({
    quality: 95,
  });
  if (exifSentinel) {
    pipeline = pipeline.withExif({
      IFD0: { Make: exifSentinel, Model: 'GeoCam Test' },
      IFD3: {
        GPSLatitudeRef: 'N',
        GPSLatitude: '24/1 42/1 0/1',
        GPSLongitudeRef: 'E',
        GPSLongitude: '46/1 40/1 0/1',
      },
    });
  }
  if (orientation !== undefined || exifSentinel) {
    pipeline = pipeline.withMetadata(orientation !== undefined ? { orientation } : {});
  }
  return pipeline.toBuffer();
}

export interface PngFixtureOptions {
  width?: number;
  height?: number;
  alpha?: boolean;
  color?: { r: number; g: number; b: number };
}

export async function pngFixture({
  width = 640,
  height = 480,
  alpha = false,
  color = { r: 20, g: 110, b: 190 },
}: PngFixtureOptions = {}): Promise<Buffer> {
  const channels = alpha ? 4 : 3;
  const background = alpha ? { ...color, alpha: 0.5 } : color;
  return sharp({ create: { width, height, channels, background } }).png().toBuffer();
}
