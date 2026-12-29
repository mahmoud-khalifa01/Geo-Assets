import type { AssetDto } from '@geo-assets/shared';
import type { AssetValues } from './asset-form';

/**
 * Unsaved forms, kept while the application is open: a session that ends, or a wrong click,
 * must not cost the user the entered data (FEAT-017.AC1, NFR-USA-001). Memory only, because a
 * photo and notes do not belong in the browser's storage.
 */
export interface Draft {
  values: AssetValues;
  /** The version that was being edited, so that a newer one is still noticed on save. */
  asset?: AssetDto | undefined;
}

export const drafts = new Map<string, Draft>();
export const draftKey = (userId: string, assetId = 'new'): string => `${userId}:${assetId}`;
