/** `7` → `GA-00000007` (ADR-008). */
export const assetNumber = (counter: number): string => `GA-${String(counter).padStart(8, '0')}`;
