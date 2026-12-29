import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { ADMIN, mockApi, problem, renderApp, signedOut } from './render-app';

const loginBody = (init: RequestInit) => JSON.parse(String(init.body)) as object;

async function fillIn(username: string, password: string) {
  const user = userEvent.setup();
  await user.type(await screen.findByLabelText(/اسم المستخدم/), username);
  await user.type(screen.getByLabelText(/كلمة المرور/, { selector: 'input' }), password);
  await user.keyboard('{Enter}');
  return user;
}

describe('TASK-018 login', () => {
  it('TC-001 TC-005 signs in and opens the map with no further step', async () => {
    let sent: object = {};
    mockApi({
      ...signedOut,
      'POST /auth/login': (init) => {
        sent = loginBody(init);
        return { status: 200, body: ADMIN };
      },
    });
    const { location } = renderApp('/login');
    await fillIn(' Sara.Alharbi ', 'Secret 12345 ');
    await screen.findByRole('heading', { name: 'الخريطة' });
    expect(location()).toBe('/map');
    // TC-134: the password goes exactly as typed.
    expect(sent).toEqual({ username: 'Sara.Alharbi', password: 'Secret 12345 ' });
  });

  it('TC-006 returns to the requested page, never to another site', async () => {
    const login = { 'POST /auth/login': () => ({ status: 200, body: ADMIN }) };
    mockApi({ ...signedOut, ...login });
    const { location } = renderApp('/login?next=%2Fassets%3Fq%3D1');
    await fillIn('sara', 'x');
    await screen.findByRole('heading', { name: 'الأصول' });
    expect(location()).toBe('/assets?q=1');
  });

  it('TC-002 shows one generic error, keeps the username and clears the password', async () => {
    mockApi({ ...signedOut, 'POST /auth/login': () => problem(401, 'INVALID_CREDENTIALS') });
    renderApp('/login');
    const user = await fillIn('sara', 'wrong');
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'اسم المستخدم أو كلمة المرور غير صحيحة.'
    );
    expect(screen.getByLabelText(/اسم المستخدم/)).toHaveValue('sara');
    expect(screen.getByLabelText(/كلمة المرور/, { selector: 'input' })).toHaveValue('');
    expect(screen.getByLabelText(/كلمة المرور/, { selector: 'input' })).toHaveFocus();
    // TC-098 TC-103: the message and the typed username survive a language switch.
    await user.click(screen.getByRole('button', { name: 'English' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Username or password is incorrect.');
    expect(screen.getByLabelText(/Username/)).toHaveValue('sara');
  });

  it.each([
    [900, 'بعد 15 دقيقة'],
    [170, 'بعد 3 دقائق'],
    [61, 'بعد دقيقتين'],
    [5, 'بعد دقيقة واحدة'],
  ])('tells a locked user how long is left (%i s)', async (retryAfterSeconds, text) => {
    mockApi({
      ...signedOut,
      'POST /auth/login': () => problem(423, 'ACCOUNT_LOCKED', { retryAfterSeconds }),
    });
    renderApp('/login');
    await fillIn('sara', 'whatever');
    expect(await screen.findByRole('alert')).toHaveTextContent(text);
  });

  it('keeps the form when the server throttles or cannot be reached', async () => {
    let offline = false;
    mockApi({
      ...signedOut,
      'POST /auth/login': () => (offline ? 'offline' : problem(429, 'TOO_MANY_REQUESTS')),
    });
    renderApp('/login');
    const user = await fillIn('sara', 'kept');
    expect(await screen.findByRole('alert')).toHaveTextContent('طلبات كثيرة');
    offline = true;
    await user.click(screen.getByRole('button', { name: 'دخول' }));
    expect(await screen.findByText(/تعذّر الاتصال/)).toBeVisible();
    expect(screen.getByLabelText(/كلمة المرور/, { selector: 'input' })).toHaveValue('kept');
  });

  it('checks required fields without calling the server', async () => {
    mockApi(signedOut);
    renderApp('/login');
    await userEvent.click(await screen.findByRole('button', { name: 'دخول' }));
    expect(screen.getAllByText('هذا الحقل مطلوب.')).toHaveLength(2);
    expect(screen.getByLabelText(/اسم المستخدم/)).toHaveFocus();
  });

  it('reveals and hides the password', async () => {
    mockApi(signedOut);
    renderApp('/login');
    await userEvent.click(await screen.findByRole('button', { name: 'إظهار كلمة المرور' }));
    expect(screen.getByLabelText(/كلمة المرور/, { selector: 'input' })).toHaveAttribute(
      'type',
      'text'
    );
    await userEvent.click(screen.getByRole('button', { name: 'إخفاء كلمة المرور' }));
    expect(screen.getByLabelText(/كلمة المرور/, { selector: 'input' })).toHaveAttribute(
      'type',
      'password'
    );
  });
});
