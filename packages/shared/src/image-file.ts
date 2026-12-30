export type ImageMime = 'image/jpeg' | 'image/png';

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

const uint32 = (bytes: Uint8Array, at: number): number =>
  ((bytes[at] << 24) | (bytes[at + 1] << 16) | (bytes[at + 2] << 8) | bytes[at + 3]) >>> 0;

/**
 * Walks the header segments up to the picture data and then looks for the end marker. Header
 * segments are skipped by their length, because a preview inside them has an end marker too.
 * Cameras may add data after the end, for example a video clip.
 */
function isCompleteJpeg(bytes: Uint8Array): boolean {
  let at = 2;
  while (at + 4 <= bytes.length && bytes[at] === 0xff) {
    if (bytes[at + 1] === 0xff) {
      at += 1;
      continue;
    }
    if (bytes[at + 1] === 0xda) {
      for (let i = at + 2; i + 1 < bytes.length; i += 1) {
        if (bytes[i] === 0xff && bytes[i + 1] === 0xd9) return true;
      }
      return false;
    }
    at += 2 + ((bytes[at + 2] << 8) | bytes[at + 3]);
  }
  return false;
}

/** Every chunk is there, and nothing follows the last one. */
function isCompletePng(bytes: Uint8Array): boolean {
  let at = PNG_SIGNATURE.length;
  while (at + 12 <= bytes.length) {
    const type = String.fromCharCode(...bytes.subarray(at + 4, at + 8));
    at += 12 + uint32(bytes, at);
    if (type === 'IEND') return at === bytes.length;
  }
  return false;
}

/**
 * The type of a complete JPEG or PNG file, from its content only: names and declared types prove
 * nothing. Null for everything else, including a file that was cut off.
 */
export function detectImageType(bytes: Uint8Array): ImageMime | null {
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && isCompleteJpeg(bytes)) return 'image/jpeg';
  if (PNG_SIGNATURE.every((byte, i) => bytes[i] === byte) && isCompletePng(bytes)) {
    return 'image/png';
  }
  return null;
}
