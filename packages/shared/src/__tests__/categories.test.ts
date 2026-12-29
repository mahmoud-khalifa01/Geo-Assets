import { describe, expect, it } from 'vitest';
import {
  CategoryCreateSchema,
  CategoryPatchSchema,
  categorySelectionError,
  isCategorySelectable,
} from '../index.js';

describe('category schemas and inactive validation', () => {
  it('trims surrounding whitespace and keeps inner text and letter case unchanged', () => {
    expect(
      CategoryCreateSchema.parse({
        nameAr: '  أعمدة   الإنارة  ',
        nameEn: '  Light   Poles  ',
      })
    ).toEqual({ nameAr: 'أعمدة   الإنارة', nameEn: 'Light   Poles' });
  });

  it('checks the 1-80 length after trimming', () => {
    const max = 'a'.repeat(80);
    expect(
      CategoryCreateSchema.safeParse({ nameAr: 'أ'.repeat(80), nameEn: max }).success
    ).toBe(true);
    expect(
      CategoryCreateSchema.safeParse({ nameAr: ` ${'أ'.repeat(80)} `, nameEn: ` ${max} ` }).success
    ).toBe(true);
    expect(
      CategoryCreateSchema.safeParse({ nameAr: 'أ'.repeat(81), nameEn: max }).success
    ).toBe(false);
    expect(CategoryCreateSchema.safeParse({ nameAr: 'أ', nameEn: 'a'.repeat(81) }).success).toBe(
      false
    );
    for (const blank of ['', '   ', '\t\n']) {
      expect(CategoryCreateSchema.safeParse({ nameAr: blank, nameEn: 'Test' }).success).toBe(false);
      expect(CategoryCreateSchema.safeParse({ nameAr: 'اختبار', nameEn: blank }).success).toBe(false);
    }
  });

  it('PATCH accepts at least one known field and ignores fields outside the contract', () => {
    expect(CategoryPatchSchema.parse({ nameAr: '  أعمدة  ', code: 'LP', parentId: null })).toEqual({
      nameAr: 'أعمدة',
    });
    expect(CategoryPatchSchema.parse({ state: 'inactive' })).toEqual({ state: 'inactive' });
    for (const bad of [{}, { code: 'LP' }, { state: 'deleted' }, { nameEn: ' ' }]) {
      expect(CategoryPatchSchema.safeParse(bad).success).toBe(false);
    }
  });

  it('TC-024 exports inactive-category validation for asset services', () => {
    expect(categorySelectionError({ state: 'active' })).toBeNull();
    expect(categorySelectionError({ state: 'inactive' })).toBe('CATEGORY_INACTIVE');
    expect(isCategorySelectable({ state: 'active' })).toBe(true);
    expect(isCategorySelectable({ state: 'inactive' })).toBe(false);
  });
});
