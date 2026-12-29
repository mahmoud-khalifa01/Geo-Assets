/** Makes `matchMedia` answer as a screen of this width. Call it before rendering. */
export function setScreen(width: number, { dark = false }: { dark?: boolean } = {}): void {
  const matches = (query: string): boolean => {
    if (query.includes('prefers-color-scheme')) return query.includes('dark') === dark;
    const [, sign, limit] = /width (<|>=) (\d+)px/.exec(query) ?? [];
    if (!limit) return false;
    return sign === '<' ? width < Number(limit) : width >= Number(limit);
  };
  window.matchMedia = (query) =>
    ({
      media: query,
      matches: matches(query),
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
      onchange: null,
    }) as MediaQueryList;
}
