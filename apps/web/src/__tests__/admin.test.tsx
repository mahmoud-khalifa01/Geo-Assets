import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import type { CategoryDto, UserDto } from '@geo-assets/shared';
import { ADMIN, mockApi, problem, renderApp, signedInAs, VIEWER } from './render-app';

const ok = (body: unknown) => () => ({ status: 200, body });
const stamps = { createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z' };

const POLES: CategoryDto = {
  id: 'p',
  nameAr: 'أعمدة',
  nameEn: 'Poles',
  state: 'active',
  assetCount: 3,
  ...stamps,
};
const TREES: CategoryDto = { ...POLES, id: 't', nameAr: 'أشجار', nameEn: 'Trees', assetCount: 0 };

const SELF: UserDto = {
  id: ADMIN.id,
  name: ADMIN.name,
  username: ADMIN.username,
  role: 'admin',
  state: 'active',
  lastSignInAt: '2026-12-29T09:05:00.000Z',
  ...stamps,
};
const OMAR: UserDto = {
  ...SELF,
  id: 'o',
  name: 'Omar',
  username: 'omar',
  role: 'viewer',
  lastSignInAt: null,
};

type Mock = ReturnType<typeof mockApi>;
const bodyOf = (api: Mock, method: string) =>
  JSON.parse(
    String(api.mock.calls.filter(([, init]) => init?.method === method).at(-1)?.[1]?.body)
  ) as Record<string, unknown>;

describe('TASK-027 categories', () => {
  const start = (handlers = {}) => {
    const api = mockApi({
      ...signedInAs(ADMIN),
      'GET /categories': ok([POLES, TREES]),
      ...handlers,
    });
    renderApp('/admin/categories');
    return api;
  };

  it('TC-019 TC-020 requires both names and says which one is taken', async () => {
    let taken = true;
    const api = start({
      'POST /categories': () =>
        taken ? problem(409, 'DUPLICATE_NAME_EN') : { status: 201, body: TREES },
    });
    await userEvent.click(await screen.findByRole('button', { name: 'إضافة تصنيف' }));
    const dialog = await screen.findByRole('dialog');
    const submit = within(dialog).getByRole('button', { name: 'حفظ' });
    await userEvent.click(submit);
    expect(within(dialog).getAllByText('هذا الحقل مطلوب.')).toHaveLength(2);
    await userEvent.type(within(dialog).getByLabelText(/الاسم بالعربية/), 'جديد');
    await userEvent.type(within(dialog).getByLabelText(/الاسم بالإنجليزية/), 'Trees');
    await userEvent.click(submit);
    expect(await within(dialog).findByText(/بهذا الاسم الإنجليزي/)).toBeVisible();
    expect(within(dialog).getByLabelText(/الاسم بالعربية/)).toHaveValue('جديد');
    taken = false;
    await userEvent.click(submit);
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(bodyOf(api, 'POST')).toEqual({ nameAr: 'جديد', nameEn: 'Trees' });
  });

  it('TC-022 deletes an unused category after a confirmation', async () => {
    const api = start({ 'DELETE /categories/t': () => ({ status: 204 }) });
    await userEvent.click(await screen.findByRole('button', { name: 'حذف: أشجار' }));
    const dialog = await screen.findByRole('alertdialog');
    expect(api.mock.calls.some(([, init]) => init?.method === 'DELETE')).toBe(false);
    await userEvent.click(within(dialog).getByRole('button', { name: 'حذف' }));
    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
  });

  it.each([
    ['known from the list', 'أعمدة', 'p'],
    ['refused by the server', 'أشجار', 't'],
  ])('TC-023 TC-138 offers to deactivate a used category, %s', async (_case, name, id) => {
    const api = start({
      'DELETE /categories/t': () => problem(409, 'CATEGORY_IN_USE'),
      [`PATCH /categories/${id}`]: ok(POLES),
    });
    await userEvent.click(await screen.findByRole('button', { name: `حذف: ${name}` }));
    if (id === 't') {
      const confirm = await screen.findByRole('alertdialog');
      await userEvent.click(within(confirm).getByRole('button', { name: 'حذف' }));
    }
    const dialog = await screen.findByRole('dialog', { name: 'لا يمكن حذف هذا التصنيف' });
    await userEvent.click(within(dialog).getByRole('button', { name: 'إيقاف' }));
    await waitFor(() => expect(bodyOf(api, 'PATCH')).toEqual({ state: 'inactive' }));
  });
});

describe('TASK-028 users', () => {
  const start = (handlers = {}) => {
    const api = mockApi({
      ...signedInAs(ADMIN),
      'GET /users': ok({ items: [SELF, OMAR], page: 1, pageSize: 25, total: 2, totalPages: 1 }),
      ...handlers,
    });
    return { api, ...renderApp('/admin/users') };
  };

  it('TC-018 lists the accounts with their last sign-in', async () => {
    start();
    expect(await screen.findByText('29/12/2026 12:05')).toBeVisible();
    expect(screen.getByText('لم يسجل الدخول بعد')).toBeVisible();
  });

  it('TC-013 TC-014 creates a user with a generated password and reports a taken username', async () => {
    let taken = true;
    const { api } = start({
      'POST /users': () => (taken ? problem(409, 'USERNAME_TAKEN') : { status: 201, body: OMAR }),
    });
    await userEvent.click(await screen.findByRole('button', { name: 'إضافة مستخدم' }));
    const dialog = await screen.findByRole('dialog');
    await userEvent.type(within(dialog).getByLabelText(/^\*?\s*الاسم/), 'Omar');
    await userEvent.type(within(dialog).getByLabelText(/اسم المستخدم/), 'omar');
    await userEvent.click(within(dialog).getByRole('button', { name: 'إنشاء كلمة مرور' }));
    await userEvent.click(within(dialog).getByRole('button', { name: 'حفظ' }));
    expect(await within(dialog).findByText('اسم المستخدم مستخدم بالفعل.')).toBeVisible();
    taken = false;
    await userEvent.click(within(dialog).getByRole('button', { name: 'حفظ' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(bodyOf(api, 'POST')).toEqual({
      name: 'Omar',
      username: 'omar',
      role: 'viewer',
      password: expect.stringMatching(/^(?=.*\d)(?=.*[A-Za-z]).{16}$/),
    });
  });

  it('TC-015 TC-017 locks the own role and state, and explains the last Admin', async () => {
    const { api } = start({ 'PATCH /users/o': () => problem(409, 'LAST_ADMIN') });
    await userEvent.click(await screen.findByRole('button', { name: `تعديل: ${ADMIN.name}` }));
    let dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByRole('radio', { name: 'مدير النظام' })).toBeDisabled();
    expect(within(dialog).getByRole('switch')).toBeDisabled();
    await userEvent.click(within(dialog).getByRole('button', { name: 'إلغاء' }));

    await userEvent.click(screen.getByRole('button', { name: 'تعديل: Omar' }));
    dialog = await screen.findByRole('dialog');
    await userEvent.click(within(dialog).getByRole('switch'));
    await userEvent.click(within(dialog).getByRole('button', { name: 'حفظ' }));
    const confirm = await screen.findByRole('alertdialog');
    await userEvent.click(within(confirm).getByRole('button', { name: 'إيقاف الحساب' }));
    expect(await screen.findByText(/آخر مدير نظام نشط/)).toBeVisible();
    expect(bodyOf(api, 'PATCH')).toMatchObject({ role: 'viewer', state: 'inactive' });
  });

  it('TC-135 resetting the own password leads back to login', async () => {
    const { location } = start({
      [`POST /users/${ADMIN.id}/password`]: () => ({ status: 204 }),
    });
    await userEvent.click(
      await screen.findByRole('button', { name: `تعيين كلمة مرور: ${ADMIN.name}` })
    );
    const dialog = await screen.findByRole('dialog');
    const submit = within(dialog).getByRole('button', { name: 'تعيين كلمة مرور' });
    await userEvent.type(within(dialog).getByLabelText(/كلمة المرور الجديدة/), 'short');
    await userEvent.click(submit);
    expect(within(dialog).getByText(/^استخدم من 10 إلى 128/)).toBeVisible();
    await userEvent.type(within(dialog).getByLabelText(/كلمة المرور الجديدة/), '-enough-1');
    await userEvent.click(submit);
    await waitFor(() => expect(location()).toMatch(/^\/login/));
  });
});

describe('TASK-029 dashboard', () => {
  it('TC-009 TC-091 TC-092 TC-093 TC-096 shows every count, linked to the filtered list', async () => {
    mockApi({
      ...signedInAs(VIEWER),
      'GET /dashboard': ok({
        total: 1200,
        byStatus: { good: 1200, needs_maintenance: 0, out_of_service: 0 },
        byCategory: [
          { categoryId: 'p', nameAr: 'أعمدة', nameEn: 'Poles', state: 'inactive', count: 1200 },
          { categoryId: 't', nameAr: 'أشجار', nameEn: 'Trees', state: 'active', count: 0 },
        ],
        generatedAt: '2026-12-29T09:00:00.000Z',
      }),
    });
    renderApp('/dashboard');
    const total = await screen.findByRole('link', { name: /إجمالي الأصول/ });
    expect(total).toHaveTextContent('1,200');
    expect(screen.getByRole('link', { name: /خارج الخدمة/ })).toHaveAttribute(
      'href',
      '/assets?status=out_of_service'
    );
    const trees = screen.getByRole('link', { name: /أشجار/ });
    expect(trees).toHaveTextContent('0 (0.0%)');
    expect(trees).toHaveAttribute('href', '/assets?categoryId=t');
    expect(screen.getByRole('link', { name: /أعمدة/ })).toHaveTextContent('غير مفعّل');
    expect(screen.getByText('29/12/2026 12:00')).toBeVisible();
    expect(screen.queryByRole('link', { name: 'إضافة أصل' })).toBeNull();
  });
});
