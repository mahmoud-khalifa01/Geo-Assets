import { describe, expect, it } from 'vitest';
import { normaliseSearchText } from '../index.js';

describe('normaliseSearchText', () => {
  it('unifies Arabic letter variants and strips diacritics, tatweel and standalone hamza', () => {
    expect(normaliseSearchText('  أعمـــدةُ   الإنارة  ')).toBe('اعمده الاناره');
    expect(normaliseSearchText('إضاءة آمنة إدارة')).toBe('اضاه امنه اداره');
    expect(normaliseSearchText('مستشفى')).toBe('مستشفي');
    expect(normaliseSearchText('سماء')).toBe('سما');
    expect(normaliseSearchText('مؤسسة')).toBe('موسسه');
    expect(normaliseSearchText('رئيسي')).toBe('رييسي');
  });

  it('lower-cases Latin text, normalises presentation forms and collapses whitespace', () => {
    expect(normaliseSearchText('  Light   Pole  ')).toBe('light pole');
    expect(normaliseSearchText('LIGHT_POLE-12')).toBe('light_pole-12');
    expect(normaliseSearchText('\uFB01')).toBe('fi');
    expect(normaliseSearchText('a\n\tb')).toBe('a b');
  });
});
