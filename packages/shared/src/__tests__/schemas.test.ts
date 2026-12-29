import { describe, it, expect } from 'vitest';
import {
  usernameSchema,
  passwordSchema,
  LoginRequestSchema,
  UserCreateSchema,
  UserPatchSchema,
  UserQuerySchema,
  AssetCreateSchema,
  AssetPatchSchema,
  AssetFilterSchema,
  AssetQuerySchema,
  NearbyQuerySchema,
  CategoryCreateSchema,
} from '../schemas.js';

describe('shared schemas', () => {
  describe('usernameSchema', () => {
    it('accepts valid lowercase usernames', () => {
      expect(() => usernameSchema.parse('admin_user')).not.toThrow();
      expect(() => usernameSchema.parse('user-1.name')).not.toThrow();
    });
    it('normalizes uppercase to lowercase', () => {
      expect(usernameSchema.parse('Admin')).toBe('admin');
    });
    it('rejects too short', () => {
      expect(() => usernameSchema.parse('ab')).toThrow();
    });
    it('transforms to lowercase and trims', () => {
      expect(usernameSchema.parse('  Admin_User  ')).toBe('admin_user');
    });
  });

  describe('passwordSchema', () => {
    it('accepts valid password', () => {
      expect(() => passwordSchema.parse('SecurePass123')).not.toThrow();
    });
    it('rejects missing letter', () => {
      expect(() => passwordSchema.parse('1234567890')).toThrow();
    });
    it('rejects missing digit', () => {
      expect(() => passwordSchema.parse('SecurePass')).toThrow();
    });
    it('rejects too short', () => {
      expect(() => passwordSchema.parse('Abc123')).toThrow();
    });
  });

  describe('LoginRequestSchema', () => {
    it('accepts valid login', () => {
      expect(() =>
        LoginRequestSchema.parse({ username: 'admin', password: 'SecurePass123' })
      ).not.toThrow();
    });
    it('rejects empty username', () => {
      expect(() => LoginRequestSchema.parse({ username: '', password: 'SecurePass123' })).toThrow();
    });
  });

  it('TC-120 applies the password policy without altering the value', () => {
    const ok = (value: string) => passwordSchema.safeParse(value).success;
    expect([ok('a'.repeat(9) + '1'), ok('a'.repeat(127) + '1')]).toEqual([true, true]);
    expect([ok('a'.repeat(8) + '1'), ok('a'.repeat(128) + '1')]).toEqual([false, false]);
    expect(passwordSchema.parse('  Spaces 1 kept  ')).toBe('  Spaces 1 kept  ');
  });

  it('UserPatchSchema needs at least one known field', () => {
    expect(UserPatchSchema.safeParse({}).success).toBe(false);
    expect(UserPatchSchema.safeParse({ email: 'a@b.c' }).success).toBe(false);
    expect(UserPatchSchema.parse({ name: '  Sara  ' })).toEqual({ name: 'Sara' });
  });

  it('UserQuerySchema applies defaults and rejects other page sizes', () => {
    expect(UserQuerySchema.parse({})).toEqual({ page: 1, pageSize: 25 });
    expect(UserQuerySchema.parse({ page: '3', pageSize: '100' })).toEqual({
      page: 3,
      pageSize: 100,
    });
    for (const bad of [{ pageSize: '10' }, { page: '0' }, { page: '1e18' }, { state: 'gone' }]) {
      expect(UserQuerySchema.safeParse(bad).success).toBe(false);
    }
  });

  describe('UserCreateSchema', () => {
    it('accepts valid user create', () => {
      expect(() =>
        UserCreateSchema.parse({
          name: 'أحمد علي',
          username: 'ahmed_ali',
          role: 'admin',
          password: 'SecurePass123',
        })
      ).not.toThrow();
    });
    it('rejects invalid role', () => {
      expect(() =>
        UserCreateSchema.parse({
          name: 'test',
          username: 'tester',
          role: 'superadmin',
          password: 'SecurePass123',
        })
      ).toThrow();
    });
  });

  describe('AssetCreateSchema', () => {
    const base = {
      name: 'عمود إنارة',
      categoryId: '550e8400-e29b-41d4-a716-446655440000',
      status: 'good',
      location: { lat: 24.7136, lng: 46.6753 },
    };
    it('accepts valid asset create and keeps name/notes text unchanged', () => {
      expect(() => AssetCreateSchema.parse(base)).not.toThrow();
      expect(
        AssetCreateSchema.parse({ ...base, name: '  اسم  ', notes: ' ملاحظة ' })
      ).toMatchObject({ name: '  اسم  ', notes: ' ملاحظة ' });
    });
    it('rejects missing or blank name and missing location', () => {
      for (const bad of [
        { ...base, name: '' },
        { ...base, name: '   ' },
        { ...base, name: 'a'.repeat(101) },
        { ...base, location: undefined },
        { ...base, location: { lat: 91, lng: 46 } },
        { ...base, location: { lat: 24, lng: 181 } },
        { name: base.name, categoryId: base.categoryId, status: base.status },
      ]) {
        expect(AssetCreateSchema.safeParse(bad).success).toBe(false);
      }
    });
    it('rejects server-only and unknown fields', () => {
      for (const extra of [
        { number: 'GA-99999999' },
        { version: 5 },
        { registeredAt: '2020-01-01T00:00:00Z' },
        { createdBy: 'x' },
        { history: [] },
      ]) {
        expect(AssetCreateSchema.safeParse({ ...base, ...extra }).success).toBe(false);
      }
    });
  });

  describe('AssetPatchSchema', () => {
    it('requires version', () => {
      expect(() => AssetPatchSchema.parse({ name: 'test' })).toThrow();
    });
    it('rejects empty patch', () => {
      expect(() => AssetPatchSchema.parse({ version: 1 })).toThrow();
    });
    it('accepts valid patch and preserves editable fields', () => {
      expect(() => AssetPatchSchema.parse({ version: 1, name: 'اسم جديد' })).not.toThrow();
      const parsed = AssetPatchSchema.parse({
        version: 3,
        name: '  اسم  ',
        location: { lat: 24.7, lng: 46.6 },
        notes: 'ملاحظة',
        removeImage: true,
      });
      expect(parsed.name).toBe('  اسم  ');
      expect(parsed.location).toEqual({ lat: 24.7, lng: 46.6 });
      expect(parsed.notes).toBe('ملاحظة');
    });
    it('rejects malformed, server-only and unknown patch fields', () => {
      for (const bad of [
        { version: 0, name: 'x' },
        { version: 1, name: '' },
        { version: 1, name: '   ' },
        { version: 1, name: 'a'.repeat(101) },
        { version: 1, notes: 'n'.repeat(1001) },
        { version: 1, location: { lat: 91, lng: 46 } },
        { version: 1, location: { lat: 24 } },
        { version: 1, number: 'GA-99999999' },
        { version: 1, registeredAt: '2020-01-01T00:00:00Z' },
        { version: 1, createdAt: '2020-01-01T00:00:00Z' },
        { version: 1, createdBy: 'x' },
        { version: 1, history: [] },
        { version: 1, entityRef: 'X-1' },
      ]) {
        expect(AssetPatchSchema.safeParse(bad).success, JSON.stringify(bad)).toBe(false);
      }
    });
  });

  describe('AssetQuerySchema', () => {
    it('defaults page and pageSize', () => {
      const result = AssetQuerySchema.parse({});
      expect(result.page).toBe(1);
      expect(result.pageSize).toBe(25);
      expect(result.sort).toBe('registeredAt_desc');
    });
    it('TC-081 reads a repeated and a single filter value the same way', () => {
      expect(AssetFilterSchema.parse({ status: 'good' }).status).toEqual(['good']);
      expect(AssetFilterSchema.parse({ status: ['good', 'out_of_service'] }).status).toEqual([
        'good',
        'out_of_service',
      ]);
      expect(AssetFilterSchema.parse({}).status).toBeUndefined();
    });
    it('TC-081 rejects unknown values and dates in the wrong order', () => {
      for (const bad of [
        { status: 'broken' },
        { categoryId: 'x' },
        { registeredFrom: '2026-02-30' },
        { registeredFrom: '2026-02-02', registeredTo: '2026-02-01' },
        { sort: 'notes_asc' },
        { page: 0 },
        { pageSize: '10' },
        { q: 'x'.repeat(101) },
      ]) {
        expect(AssetQuerySchema.safeParse(bad).success, JSON.stringify(bad)).toBe(false);
      }
    });
    it('accepts valid filters', () => {
      expect(() =>
        AssetQuerySchema.parse({
          q: 'عمود',
          categoryId: '550e8400-e29b-41d4-a716-446655440000',
          status: 'good',
          page: 2,
          pageSize: '50',
        })
      ).not.toThrow();
    });
  });

  it('TC-072 NearbyQuerySchema needs real coordinates', () => {
    const categoryId = '550e8400-e29b-41d4-a716-446655440000';
    expect(NearbyQuerySchema.parse({ lat: '24.5', lng: '46', categoryId })).toEqual({
      lat: 24.5,
      lng: 46,
      categoryId,
    });
    for (const lat of ['', ' ', 'abc', '91', 'Infinity', undefined]) {
      expect(NearbyQuerySchema.safeParse({ lat, lng: '46', categoryId }).success, lat).toBe(false);
    }
  });

  describe('CategoryCreateSchema', () => {
    it('accepts valid bilingual category', () => {
      expect(() =>
        CategoryCreateSchema.parse({
          nameAr: 'أعمدة الإنارة',
          nameEn: 'Light poles',
        })
      ).not.toThrow();
    });
    it('rejects empty names', () => {
      expect(() => CategoryCreateSchema.parse({ nameAr: '', nameEn: 'Test' })).toThrow();
    });
  });
});
