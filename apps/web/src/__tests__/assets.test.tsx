import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import type { AssetDto, CategoryDto } from '@geo-assets/shared';
import { drafts } from '../features/assets/drafts';
import { INSIDE } from './fake-location-picker';
import { ADMIN, mockApi, problem, renderApp, signedInAs, VIEWER } from './render-app';
import { setScreen } from './screen-size';

const POLES: CategoryDto = {
  id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  nameAr: 'أعمدة الإنارة',
  nameEn: 'Light poles',
  state: 'active',
  assetCount: 1,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};
const OLD: CategoryDto = {
  ...POLES,
  id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
  nameAr: 'قديم',
  nameEn: 'Old',
  state: 'inactive',
};
const ASSET: AssetDto = {
  id: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
  number: 'GA-00000007',
  name: 'Pole عمود',
  category: POLES,
  status: 'needs_maintenance',
  location: { lat: 24.5, lng: 46.5 },
  notes: 'ملاحظة قديمة',
  hasImage: false,
  registeredAt: '2026-05-09T21:30:00.000Z',
  version: 3,
  createdAt: '2026-05-09T21:30:00.000Z',
  createdBy: 'Sara',
  updatedBy: 'Omar',
  updatedAt: '2026-05-10T10:00:00.000Z',
};
const NEARBY = {
  radiusMeters: 10,
  count: 1,
  more: false,
  items: [
    {
      id: ASSET.id,
      number: ASSET.number,
      name: ASSET.name,
      categoryId: POLES.id,
      status: ASSET.status,
      location: INSIDE,
      distanceMeters: 4.2,
    },
  ],
};
const NONE_NEARBY = { ...NEARBY, count: 0, items: [] };

const ok = (body: unknown) => () => ({ status: 200, body });
const list = (items: AssetDto[], total = items.length) =>
  ok({ items, page: 1, pageSize: 25, total, totalPages: Math.ceil(total / 25) });
const categories = { 'GET /categories': ok([POLES, OLD]) };
const one = { [`GET /assets/${ASSET.id}`]: ok(ASSET) };

type Mock = ReturnType<typeof mockApi>;
const calls = (api: Mock, method: string, path: string) =>
  api.mock.calls.filter(
    ([url, init]) => (init?.method ?? 'GET') === method && String(url).startsWith(`/api/v1${path}`)
  );
const bodyOf = (api: Mock, method: string, path: string) =>
  JSON.parse(String(calls(api, method, path).at(-1)?.[1]?.body)) as Record<string, unknown>;

beforeEach(() => drafts.clear());

describe('TASK-020 TASK-021 list and filters', () => {
  it('TC-086 TC-087 TC-088 shows the table, the total and sorts by a column', async () => {
    const api = mockApi({ ...signedInAs(VIEWER), 'GET /assets': list([ASSET], 1234) });
    const { location } = renderApp('/assets?status=good&page=2');
    const link = await screen.findByRole('link', { name: 'GA-00000007' });
    expect(link).toHaveAttribute('href', `/assets/${ASSET.id}`);
    expect(screen.getByText('عدد الأصول: 1,234')).toBeVisible();
    expect(screen.getByText('10/05/2026')).toBeVisible();
    expect(screen.getByText('صفحة 2 من 50')).toBeVisible();
    expect(screen.queryByRole('link', { name: 'إضافة أصل' })).toBeNull();

    await userEvent.click(screen.getByRole('button', { name: /^الاسم/ }));
    expect(location()).toBe('/assets?status=good&sort=name_asc');
    await waitFor(() =>
      expect(calls(api, 'GET', '/assets?status=good&pageSize=25&sort=name_asc')).toHaveLength(1)
    );
  });

  it('TC-089 shows cards instead of a table on a phone', async () => {
    setScreen(390);
    mockApi({ ...signedInAs(VIEWER), 'GET /assets': list([ASSET]) });
    renderApp('/assets');
    expect(await screen.findByRole('link', { name: /GA-00000007/ })).toBeVisible();
    expect(screen.queryByRole('table')).toBeNull();
  });

  it('TC-080 TC-083 searches after a pause in typing and clears everything', async () => {
    const api = mockApi({ ...signedInAs(VIEWER), 'GET /assets': list([ASSET]) });
    const { location } = renderApp('/assets?status=good&from=2026-01-01');
    await userEvent.type(await screen.findByRole('searchbox'), 'pole');
    await waitFor(() => expect(location()).toBe('/assets?q=pole&status=good&from=2026-01-01'));
    await waitFor(() =>
      expect(
        calls(api, 'GET', '/assets?q=pole&status=good&registeredFrom=2026-01-01')
      ).toHaveLength(1)
    );
    expect(calls(api, 'GET', '/assets?q=p&')).toHaveLength(0);
    await userEvent.click(screen.getByRole('button', { name: 'مسح عوامل التصفية' }));
    expect(location()).toBe('/assets');
    expect(screen.getByRole('searchbox')).toHaveValue('');
  });

  it('TC-081 filters by category and status at once on a large screen', async () => {
    mockApi({ ...signedInAs(VIEWER), ...categories, 'GET /assets': list([ASSET]) });
    const { location } = renderApp('/assets');
    await userEvent.click(await screen.findByRole('button', { name: 'التصفية' }));
    await userEvent.click(await screen.findByRole('checkbox', { name: 'قديم (غير مفعّل)' }));
    await userEvent.click(screen.getByRole('checkbox', { name: 'خارج الخدمة' }));
    expect(location()).toBe(`/assets?categoryId=${OLD.id}&status=out_of_service`);
  });

  it('TC-085 waits for Apply on a phone', async () => {
    setScreen(390);
    mockApi({ ...signedInAs(VIEWER), ...categories, 'GET /assets': list([ASSET]) });
    const { location } = renderApp('/assets');
    await userEvent.click(await screen.findByRole('button', { name: 'التصفية' }));
    await userEvent.click(await screen.findByRole('checkbox', { name: 'بحالة جيدة' }));
    expect(location()).toBe('/assets');
    await userEvent.click(screen.getByRole('button', { name: 'تطبيق' }));
    expect(location()).toBe('/assets?status=good');
  });

  it('TC-084 offers to clear the filter when nothing matches, and to add only to an Admin', async () => {
    mockApi(signedInAs(VIEWER));
    renderApp('/assets?q=zzz');
    expect(await screen.findByText('لا توجد أصول مطابقة للبحث.')).toBeVisible();
    await userEvent.click(screen.getAllByRole('button', { name: 'مسح عوامل التصفية' })[1]);
    expect(await screen.findByText('لا توجد أصول مسجلة بعد.')).toBeVisible();
    expect(screen.queryByRole('link', { name: 'إضافة أصل' })).toBeNull();
  });
});

describe('TASK-022 TASK-026 details and archive', () => {
  it('TC-050 TC-053 TC-101 TC-139 shows the asset; a language switch leaves its text alone', async () => {
    mockApi({
      ...signedInAs(VIEWER),
      ...one,
      'PUT /auth/language': ok({ lang: 'en' }),
    });
    renderApp(`/assets/${ASSET.id}`);
    expect(await screen.findByRole('heading', { name: 'Pole عمود' })).toHaveAttribute(
      'dir',
      'auto'
    );
    expect(screen.getByText('أعمدة الإنارة')).toBeVisible();
    expect(screen.getByText('24.500000, 46.500000')).toBeVisible();
    expect(screen.getByText('لا توجد صورة')).toBeVisible();
    await userEvent.click(screen.getByRole('button', { name: 'English' }));
    expect(screen.getByText('Light poles')).toBeVisible();
    expect(screen.getAllByText('Needs maintenance')).toHaveLength(2);
    expect(screen.getByText('ملاحظة قديمة')).toBeVisible();
    expect(screen.queryByText(/history/i)).toBeNull();
  });

  it('TC-051 gives edit and archive to an Admin only', async () => {
    mockApi({ ...signedInAs(VIEWER), ...one });
    renderApp(`/assets/${ASSET.id}`);
    await screen.findByRole('heading', { name: ASSET.name });
    expect(screen.queryByRole('link', { name: 'تعديل' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'أرشفة' })).toBeNull();
  });

  it.each([
    [404, 'ASSET_NOT_FOUND'],
    [422, 'VALIDATION_ERROR'],
  ])('TC-044 shows not found for a missing asset (%i)', async (status, code) => {
    mockApi({ ...signedInAs(ADMIN), [`GET /assets/${ASSET.id}`]: () => problem(status, code) });
    renderApp(`/assets/${ASSET.id}`);
    expect(await screen.findByRole('heading', { name: 'الصفحة غير موجودة' })).toBeVisible();
  });

  it('TC-042 TC-043 archives after a confirmation that names the asset', async () => {
    let down = true;
    const api = mockApi({
      ...signedInAs(ADMIN),
      ...one,
      [`DELETE /assets/${ASSET.id}`]: () => (down ? 'offline' : { status: 204 }),
    });
    const { location } = renderApp(`/assets/${ASSET.id}`);
    await userEvent.click(await screen.findByRole('button', { name: 'أرشفة' }));
    const dialog = await screen.findByRole('alertdialog');
    expect(dialog).toHaveTextContent('GA-00000007');
    expect(dialog).toHaveTextContent('لا يمكن استرجاعه');
    const confirm = within(dialog).getByRole('button', { name: 'أرشفة الأصل' });
    await userEvent.click(confirm);
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('تعذّر الاتصال بالخادم');
    down = false;
    await userEvent.click(confirm);
    await waitFor(() => expect(location()).toBe('/assets'));
    expect(calls(api, 'DELETE', `/assets/${ASSET.id}`)).toHaveLength(2);
    expect(calls(api, 'GET', `/assets/${ASSET.id}`)).toHaveLength(1);
  });

  it('TC-043 has no text about restoring, history or a list of archived assets', async () => {
    const { translationKeys } = await import('@geo-assets/shared');
    const keys = Object.keys(translationKeys).join(' ');
    expect(keys).not.toMatch(/restore\b|history|deleted_assets|change_password/);
  });
});

describe('TASK-023 TASK-024 TASK-025 asset form', () => {
  const admin = { ...signedInAs(ADMIN), ...categories };
  const save = () => userEvent.click(screen.getByRole('button', { name: 'حفظ' }));
  const nameField = () => screen.findByLabelText(/^\*?\s*الاسم/);

  async function fillNew() {
    await userEvent.type(await nameField(), '  عمود Pole ');
    await userEvent.click(await screen.findByRole('button', { name: 'inside' }));
    await userEvent.click(screen.getByRole('combobox', { name: /التصنيف/ }));
    await userEvent.click(await screen.findByRole('option', { name: 'أعمدة الإنارة' }));
  }

  it('TC-026 TC-028 TC-070 names every missing field and sends nothing', async () => {
    const api = mockApi(admin);
    renderApp('/assets/new');
    await nameField();
    expect(screen.getByRole('radio', { name: 'بحالة جيدة' })).toBeChecked();
    expect(screen.getAllByText('يُنشأ عند الحفظ')).toHaveLength(2);
    await save();
    expect(await screen.findByText('حدّد موقع الأصل على الخريطة.')).toBeVisible();
    expect(screen.getAllByText('هذا الحقل مطلوب.')).toHaveLength(2);
    expect(calls(api, 'POST', '')).toHaveLength(0);
  });

  it('TC-024 offers active categories only', async () => {
    mockApi(admin);
    renderApp('/assets/new');
    await nameField();
    await userEvent.click(screen.getByRole('combobox', { name: /التصنيف/ }));
    expect(await screen.findAllByRole('option')).toHaveLength(1);
  });

  it('TC-140 TC-141 refuses long text and a place outside the Kingdom', async () => {
    const api = mockApi(admin);
    renderApp('/assets/new');
    await fillNew();
    await userEvent.clear(await nameField());
    await userEvent.click(await nameField());
    await userEvent.paste('x'.repeat(101));
    await userEvent.click(screen.getByLabelText('ملاحظات'));
    await userEvent.paste('x'.repeat(1001));
    await userEvent.click(screen.getByRole('button', { name: 'outside' }));
    await save();
    expect(screen.getByText('الاسم لا يتجاوز 100 حرف.')).toBeVisible();
    expect(screen.getByText('الملاحظات لا تتجاوز 1000 حرف.')).toBeVisible();
    expect(screen.getByText(/هذا الموقع خارج المملكة/)).toBeVisible();
    expect(calls(api, 'POST', '')).toHaveLength(0);
  });

  it('TC-027 TC-031 TC-074 saves the text as typed and opens the new asset', async () => {
    const api = mockApi({
      ...admin,
      'GET /assets/nearby': ok(NONE_NEARBY),
      'POST /assets': () => ({ status: 201, body: ASSET }),
    });
    const { location } = renderApp('/assets/new');
    await fillNew();
    await save();
    await waitFor(() => expect(location()).toBe(`/assets/${ASSET.id}`));
    expect(bodyOf(api, 'POST', '/assets')).toEqual({
      name: '  عمود Pole ',
      categoryId: POLES.id,
      status: 'good',
      location: INSIDE,
      notes: null,
    });
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('TC-033 TC-072 TC-073 TC-079 warns about a similar asset and saves after the tick', async () => {
    const api = mockApi({
      ...admin,
      'GET /assets/nearby': ok(NEARBY),
      'POST /assets': () => ({ status: 201, body: ASSET }),
    });
    const { location } = renderApp('/assets/new');
    await fillNew();
    await save();
    let dialog = await screen.findByRole('dialog', { name: /على بُعد 10 م/ });
    expect(dialog).toHaveTextContent('GA-00000007');
    expect(dialog).toHaveTextContent('على بُعد 4.2 م');
    const view = within(dialog).getByRole('link', { name: /GA-00000007/ });
    expect(view).toHaveAttribute('target', '_blank');
    expect(within(dialog).getByRole('button', { name: 'متابعة على أي حال' })).toBeDisabled();

    await userEvent.click(within(dialog).getByRole('button', { name: 'إلغاء وتعديل الموقع' }));
    expect(await nameField()).toHaveValue('  عمود Pole ');
    expect(calls(api, 'POST', '/assets')).toHaveLength(0);

    await save();
    dialog = await screen.findByRole('dialog', { name: /على بُعد 10 م/ });
    await userEvent.click(within(dialog).getByRole('checkbox'));
    await userEvent.click(within(dialog).getByRole('button', { name: 'متابعة على أي حال' }));
    await waitFor(() => expect(location()).toBe(`/assets/${ASSET.id}`));
  });

  it('TC-029 refuses a file that is not a JPG or PNG up to 5 MB, before any upload', async () => {
    mockApi(admin);
    renderApp('/assets/new');
    const input = await screen.findByLabelText('الصورة (اختيارية)');
    const user = userEvent.setup({ applyAccept: false });
    await user.upload(input, new File(['<svg/>'], 'a.svg', { type: 'image/svg+xml' }));
    expect(screen.getByRole('alert')).toHaveTextContent('5 ميجابايت');
    const large = new File([new Uint8Array(5_242_881)], 'a.png', { type: 'image/png' });
    await user.upload(input, large);
    expect(screen.getByRole('alert')).toHaveTextContent('5 ميجابايت');
  });

  it('TC-034 TC-035 TC-077 sends only what changed, without a nearby check', async () => {
    const api = mockApi({ ...admin, ...one, [`PATCH /assets/${ASSET.id}`]: ok(ASSET) });
    renderApp(`/assets/${ASSET.id}/edit`);
    expect(await screen.findByText('GA-00000007')).toBeVisible();
    await userEvent.click(screen.getByRole('radio', { name: 'خارج الخدمة' }));
    await save();
    await waitFor(() =>
      expect(bodyOf(api, 'PATCH', '/assets')).toEqual({ status: 'out_of_service', version: 3 })
    );
    expect(calls(api, 'GET', '/assets/nearby')).toHaveLength(0);
  });

  it('TC-038 TC-077 checks a moved asset against the others only', async () => {
    const api = mockApi({
      ...admin,
      ...one,
      'GET /assets/nearby': ok(NONE_NEARBY),
      [`PATCH /assets/${ASSET.id}`]: ok(ASSET),
    });
    renderApp(`/assets/${ASSET.id}/edit`);
    await userEvent.click(await screen.findByRole('button', { name: 'inside' }));
    await save();
    await waitFor(() =>
      expect(bodyOf(api, 'PATCH', '/assets')).toEqual({ location: INSIDE, version: 3 })
    );
    expect(String(calls(api, 'GET', '/assets/nearby')[0][0])).toContain(`excludeId=${ASSET.id}`);
  });

  it('TC-041 explains a newer version and loads it only on request', async () => {
    let current = ASSET;
    mockApi({
      ...admin,
      [`GET /assets/${ASSET.id}`]: () => ({ status: 200, body: current }),
      [`PATCH /assets/${ASSET.id}`]: () => problem(409, 'ASSET_VERSION_CONFLICT'),
    });
    renderApp(`/assets/${ASSET.id}/edit`);
    await userEvent.type(await nameField(), '!');
    await save();
    expect(await screen.findByText(/تم تعديل هذا الأصل بواسطة مستخدم آخر/)).toBeVisible();
    expect(await nameField()).toHaveValue('Pole عمود!');
    current = { ...ASSET, name: 'Newer', version: 4 };
    await userEvent.click(screen.getByRole('button', { name: 'إعادة التحميل' }));
    await waitFor(async () => expect(await nameField()).toHaveValue('Newer'));
    expect(screen.queryByText(/استعدنا بياناتك/)).toBeNull();
  });

  it('TC-098 keeps the entered data when the language changes', async () => {
    mockApi({ ...admin, 'PUT /auth/language': ok({ lang: 'en' }) });
    renderApp('/assets/new');
    await userEvent.type(await nameField(), 'عمود');
    await userEvent.click(screen.getByRole('button', { name: 'English' }));
    expect(screen.getByLabelText(/Name/)).toHaveValue('عمود');
  });

  it('keeps the entered data when the session ends during a save', async () => {
    mockApi({
      ...admin,
      'GET /assets/nearby': ok(NONE_NEARBY),
      'POST /assets': () => problem(401, 'UNAUTHENTICATED'),
      'POST /auth/login': ok(ADMIN),
    });
    const { location } = renderApp('/assets/new');
    await fillNew();
    await save();
    await userEvent.type(await screen.findByLabelText(/اسم المستخدم/), 'sara');
    await userEvent.type(screen.getByLabelText(/كلمة المرور/, { selector: 'input' }), 'x{Enter}');
    expect(await nameField()).toHaveValue('  عمود Pole ');
    expect(location()).toBe('/assets/new');
    await userEvent.click(screen.getByRole('button', { name: 'تجاهل التغييرات' }));
    expect(await nameField()).toHaveValue('');
  });
});
