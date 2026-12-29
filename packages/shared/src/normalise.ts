/**
 * Normalises Arabic/Latin text for asset search and the stored `assets.name_norm` column.
 *
 * Arabic: unifies alef/hamza forms, alef maqsura, ta marbuta and hamza on carriers, strips
 * diacritics and tatweel. Latin: lower-cases through `toLowerCase`. Whitespace is collapsed
 * and trimmed. The original asset text is never changed; only the search copy is normalised.
 */
export function normaliseSearchText(value: string): string {
  return value
    .normalize('NFKC')
    .toLowerCase()
    .replace(/\p{M}/gu, '')
    .replace(/\u0640/g, '')
    .replace(/[\u0622\u0623\u0625\u0671]/g, '\u0627')
    .replace(/\u0649/g, '\u064A')
    .replace(/\u0629/g, '\u0647')
    .replace(/\u0624/g, '\u0648')
    .replace(/\u0626/g, '\u064A')
    .replace(/\u0621/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}
