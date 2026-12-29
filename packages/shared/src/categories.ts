import { ErrorCode, RecordState, type ErrorCode as ErrorCodeType } from './enums.js';

/** The category fields needed to decide whether it may be chosen for an asset. */
export interface CategorySelection {
  state: RecordState;
}

/**
 * RULE-014 / FEAT-004.AC6: an inactive category cannot be chosen for a new asset or when
 * changing an asset's category; existing assets keep it. Returns the stable error code
 * `CATEGORY_INACTIVE` when the category is not selectable, or `null` when it is.
 *
 * Shared so TASK-009 (create), TASK-010 (re-categorise) and the web client apply the same rule.
 */
export function categorySelectionError(category: CategorySelection): ErrorCodeType | null {
  return category.state === RecordState.active ? null : ErrorCode.CATEGORY_INACTIVE;
}

/** Convenience predicate for choosing categories; see `categorySelectionError`. */
export function isCategorySelectable(category: CategorySelection): boolean {
  return categorySelectionError(category) === null;
}
