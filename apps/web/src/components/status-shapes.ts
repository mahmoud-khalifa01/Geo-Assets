import type { AssetStatusType } from '@geo-assets/shared';

/** One 20x20 drawing per status, used by the page and by the map markers (RULE-020). */
export const STATUS_SHAPES: Record<AssetStatusType, { shape: string; glyph: string }> = {
  good: {
    shape: 'M1 10a9 9 0 1 0 18 0a9 9 0 1 0-18 0Z',
    glyph: 'm6 10.3 2.7 2.7L14 7.5',
  },
  needs_maintenance: {
    shape: 'M10 1.5 19 18H1Z',
    glyph: 'M10 8v4.5M10 15.2v.1',
  },
  out_of_service: {
    shape: 'M3.5 1.5h13a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2v-13a2 2 0 0 1 2-2Z',
    glyph: 'm6.5 6.5 7 7m0-7-7 7',
  },
};
