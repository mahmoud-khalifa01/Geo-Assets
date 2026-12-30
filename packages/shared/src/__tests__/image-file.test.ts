import { describe, expect, it } from 'vitest';
import { detectImageType } from '../index.js';

const SOI = [0xff, 0xd8];
const EOI = [0xff, 0xd9];
const SCAN = [0xff, 0xda, 0x00, 0x02, 0x11, 0x22];
/** A header segment with a preview picture inside, which has an end marker of its own. */
const PREVIEW = [0xff, 0xe1, 0x00, 0x06, ...SOI, ...EOI];
const PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const IEND = [0, 0, 0, 0, 0x49, 0x45, 0x4e, 0x44, 1, 2, 3, 4];

describe('detectImageType (TC-029)', () => {
  it.each([
    ['JPEG', [...SOI, ...SCAN, ...EOI], 'image/jpeg'],
    ['JPEG with camera data after the end', [...SOI, ...SCAN, ...EOI, 1, 2, 3], 'image/jpeg'],
    ['PNG', [...PNG, ...IEND], 'image/png'],
    ['cut JPEG with a preview', [...SOI, ...PREVIEW, ...SCAN], null],
    ['JPEG header only', [...SOI, 0xff], null],
    ['cut PNG', PNG, null],
    ['PNG with data after the end', [...PNG, ...IEND, 1], null],
    ['text', [0x68, 0x65, 0x6c, 0x6c, 0x6f], null],
    ['nothing', [], null],
  ])('%s', (_name, bytes, expected) => {
    expect(detectImageType(new Uint8Array(bytes))).toBe(expected);
  });
});
