import { describe, expect, it } from 'vitest';
import { safeReturnTo } from '../app/return-to';
import { formatDate, formatDateTime } from '../i18n/format';

describe('safeReturnTo', () => {
  const origin = 'https://ga.test';

  it.each([
    ['/assets?q=1#x', '/assets?q=1#x'],
    [null, '/map'],
    ['/', '/map'],
    ['/login?next=/map', '/map'],
    ['https://evil.test/a', '/map'],
    ['//evil.test/a', '/map'],
    ['/\\evil.test', '/map'],
    ['/\t/evil.test', '/map'],
    ['javascript:alert(1)', '/map'],
    ['/../..//evil.test/', '/map'],
    ['/./\\evil.test/', '/map'],
  ])('TC-006 BUG-026 %s → %s', (next, expected) => {
    expect(safeReturnTo(next, origin)).toBe(expected);
  });
});

describe('dates', () => {
  it('TC-102 uses DD/MM/YYYY, digits 0-9 and Riyadh time', () => {
    expect(formatDate('2026-12-31T21:30:00Z')).toBe('01/01/2027');
    expect(formatDateTime('2026-12-31T21:05:00Z')).toBe('01/01/2027 00:05');
  });
});
