import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { setScreen } from './screen-size';
import { ADMIN, mockApi, problem, renderApp, signedInAs, signedOut, VIEWER } from './render-app';

const ok = () => ({ status: 200, body: { lang: 'en' } });

describe('TASK-017 shell', () => {
  it('TC-006 sends an anonymous visitor to login and remembers the URL', async () => {
    mockApi(signedOut);
    const { location } = renderApp('/assets?status=good');
    await screen.findByRole('heading', { name: 'تسجيل الدخول' });
    expect(location()).toBe('/login?next=%2Fassets%3Fstatus%3Dgood');
    expect(screen.queryByText(/انتهت الجلسة/)).not.toBeInTheDocument();
  });

  it('TC-007 TC-096 shows a Viewer no administration or create controls', async () => {
    mockApi(signedInAs(VIEWER));
    renderApp('/map');
    await screen.findByRole('heading', { name: 'الخريطة' });
    expect(screen.queryByText('الإدارة')).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'إضافة أصل' })).not.toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: 'لوحة المؤشرات' })).not.toHaveLength(0);
  });

  it.each(['/assets/new', '/assets/1/edit', '/admin/categories', '/admin/users'])(
    'TC-040 refuses %s to a Viewer',
    async (path) => {
      mockApi(signedInAs(VIEWER));
      renderApp(path);
      expect(await screen.findByText('ليست لديك صلاحية لعرض هذه الصفحة.')).toBeVisible();
    }
  );

  it('TC-011 gives an Admin the administration links', async () => {
    mockApi(signedInAs(ADMIN));
    const { location } = renderApp('/map');
    await userEvent.click(await screen.findByRole('link', { name: 'المستخدمون' }));
    expect(location()).toBe('/admin/users');
    expect(await screen.findByRole('heading', { name: 'المستخدمون' })).toBeVisible();
  });

  it('TC-098 TC-099 TC-100 switches language in place and saves it with the CSRF token', async () => {
    const api = mockApi({ ...signedInAs(ADMIN), 'PUT /auth/language': ok });
    const { location } = renderApp('/assets?q=1');
    await userEvent.click(await screen.findByRole('button', { name: 'English' }));
    expect(screen.getByRole('heading', { name: 'Assets' })).toBeVisible();
    expect(document.documentElement).toHaveAttribute('dir', 'ltr');
    expect(document.documentElement).toHaveAttribute('lang', 'en');
    expect(document.title).toBe('Assets · GeoAssets');
    expect(location()).toBe('/assets?q=1');
    expect(localStorage.getItem('ga.lang')).toBe('en');
    const put = api.mock.calls.find(([, init]) => init?.method === 'PUT');
    expect(new Headers(put?.[1]?.headers).get('x-csrf-token')).toBe('csrf-1');
  });

  it('TC-100 follows the account language only when the device has no choice', async () => {
    mockApi(signedInAs({ ...ADMIN, lang: 'en' }));
    renderApp('/map');
    expect(await screen.findByRole('heading', { name: 'Map' })).toBeVisible();
  });

  it('TC-100 keeps the device choice over the account language', async () => {
    localStorage.setItem('ga.lang', 'ar');
    mockApi(signedInAs({ ...ADMIN, lang: 'en' }));
    renderApp('/map');
    expect(await screen.findByRole('heading', { name: 'الخريطة' })).toBeVisible();
  });

  it('TC-004 signs out to a plain login page', async () => {
    mockApi({ ...signedInAs(ADMIN), 'POST /auth/logout': () => ({ status: 204 }) });
    const { location } = renderApp('/assets');
    await userEvent.click(await screen.findByRole('button', { name: /حساب المستخدم/ }));
    await userEvent.click(await screen.findByRole('menuitem', { name: 'تسجيل الخروج' }));
    await screen.findByRole('heading', { name: 'تسجيل الدخول' });
    expect(location()).toBe('/login');
  });

  it('stays signed in and says so when sign-out cannot reach the server', async () => {
    mockApi({ ...signedInAs(ADMIN), 'POST /auth/logout': () => 'offline' });
    renderApp('/dashboard');
    await userEvent.click(await screen.findByRole('button', { name: /حساب المستخدم/ }));
    await userEvent.click(await screen.findByRole('menuitem', { name: 'تسجيل الخروج' }));
    expect(await screen.findByText(/تعذّر الاتصال بالخادم/)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'لوحة المؤشرات' })).toBeVisible();
  });

  it('explains an expired session and keeps the return URL', async () => {
    mockApi({
      ...signedInAs(ADMIN),
      'PUT /auth/language': () => problem(401, 'UNAUTHENTICATED'),
    });
    const { location } = renderApp('/dashboard');
    await userEvent.click(await screen.findByRole('button', { name: 'English' }));
    expect(await screen.findByText(/Your session has ended/)).toBeVisible();
    expect(location()).toBe('/login?next=%2Fdashboard');
  });

  it('offers a retry when the server is down, then continues', async () => {
    let down = true;
    mockApi({
      'GET /auth/me': () => (down ? { status: 503 } : { status: 200, body: ADMIN }),
    });
    renderApp('/map');
    const retry = await screen.findByRole('button', { name: 'إعادة المحاولة' }, { timeout: 8000 });
    down = false;
    await userEvent.click(retry);
    expect(await screen.findByRole('heading', { name: 'الخريطة' })).toBeVisible();
  }, 12_000);

  it('shows not found inside the shell for an unknown page', async () => {
    mockApi(signedInAs(VIEWER));
    renderApp('/nope');
    expect(await screen.findByRole('heading', { name: 'الصفحة غير موجودة' })).toBeVisible();
  });

  it('announces a lost connection', async () => {
    mockApi(signedInAs(ADMIN));
    renderApp('/map');
    await screen.findByRole('heading', { name: 'الخريطة' });
    Object.defineProperty(navigator, 'onLine', { configurable: true, value: false });
    window.dispatchEvent(new Event('offline'));
    await waitFor(() => expect(screen.getByText(/لن يتم حفظ التغييرات/)).toBeVisible());
    Object.defineProperty(navigator, 'onLine', { configurable: true, value: true });
    window.dispatchEvent(new Event('online'));
    await waitFor(() => expect(screen.queryByText(/لن يتم حفظ التغييرات/)).toBeNull());
  });

  it('CR-006 hides and shows the sidebar, and remembers the choice', async () => {
    mockApi(signedInAs(ADMIN));
    renderApp('/dashboard');
    const hide = await screen.findByRole('button', { name: 'إخفاء القائمة الجانبية' });
    expect(hide).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('navigation', { name: 'التنقل الرئيسي' })).toBeVisible();
    await userEvent.click(hide);
    expect(screen.queryByRole('navigation', { name: 'التنقل الرئيسي' })).toBeNull();
    expect(localStorage.getItem('ga.sidebar')).toBe('closed');
    await userEvent.click(screen.getByRole('button', { name: 'إظهار القائمة الجانبية' }));
    expect(screen.getByRole('navigation', { name: 'التنقل الرئيسي' })).toBeVisible();
  });

  it('CR-006 TC-108 opens the links over the page on a phone and closes them after a choice', async () => {
    setScreen(390);
    mockApi(signedInAs(VIEWER));
    const { location } = renderApp('/map');
    await userEvent.click(await screen.findByRole('button', { name: 'إظهار القائمة الجانبية' }));
    const dialog = await screen.findByRole('dialog', { name: 'القائمة' });
    await userEvent.click(within(dialog).getByRole('link', { name: 'لوحة المؤشرات' }));
    expect(location()).toBe('/dashboard');
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('CR-006 switches to dark mode and remembers it; the system decides until then', async () => {
    setScreen(1280, { dark: true });
    mockApi(signedInAs(ADMIN));
    renderApp('/dashboard');
    await userEvent.click(await screen.findByRole('button', { name: 'الوضع الفاتح' }));
    expect(document.documentElement).toHaveAttribute('data-theme', 'light');
    expect(localStorage.getItem('ga.theme')).toBe('light');
    await userEvent.click(screen.getByRole('button', { name: 'الوضع الداكن' }));
    expect(document.documentElement).toHaveAttribute('data-theme', 'dark');
  });

  it('TC-058 TC-082 keeps the filter between the map and the list, not elsewhere', async () => {
    mockApi(signedInAs(ADMIN));
    const { location } = renderApp('/assets?q=1&status=good&page=3');
    await userEvent.click(await screen.findByRole('link', { name: 'الخريطة' }));
    expect(location()).toBe('/map?q=1&status=good');
    expect(await screen.findByRole('link', { name: 'لوحة المؤشرات' })).toHaveAttribute(
      'href',
      '/dashboard'
    );
  });
});
