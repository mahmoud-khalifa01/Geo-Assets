import {
  archive,
  createAsset,
  expect,
  expectFits,
  expectNoOverflow,
  signIn,
  startIn,
  test,
  WIDTHS,
  type Asset,
} from './support';

test.beforeEach(async ({ page }) => startIn(page, 'ar'));

test('TC-001 TC-004 TC-006 signs in to the requested page and signs out', async ({ page }) => {
  await signIn(page, '/assets?q=1');
  await expect(page).toHaveURL(/\/assets\?q=1$/);
  await page.getByRole('button', { name: /حساب المستخدم/ }).click();
  await page.getByRole('menuitem', { name: 'تسجيل الخروج' }).click();
  await expect(page).toHaveURL(/\/login$/);
  await page.goto('/map');
  await expect(page).toHaveURL(/\/login\?next=%2Fmap$/);
});

test('TC-002 TC-103 shows the same generic error in both languages', async ({ page }) => {
  await page.goto('/login');
  // A new name each run: unknown names lock after 5 failures, like real accounts.
  await page.locator('[name=username]').fill(`nobody.${Date.now()}`);
  await page.locator('[name=password]').fill('wrong-password-1');
  await page.locator('button[type=submit]').click();
  await expect(page.getByRole('alert')).toContainText('اسم المستخدم أو كلمة المرور غير صحيحة.');
  await page.getByRole('button', { name: 'English' }).click();
  await expect(page.getByRole('alert')).toContainText('Username or password is incorrect.');
  await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
});

test('TC-100 CR-006 keeps the language, the theme and the sidebar after a reload', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await signIn(page, '/login?next=/dashboard');
  await page.getByRole('button', { name: 'English' }).click();
  await page.getByRole('button', { name: 'Dark mode' }).click();
  await page.getByRole('button', { name: 'Hide the sidebar' }).click();
  await expect(page.getByRole('navigation', { name: 'Main navigation' })).toBeHidden();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Main navigation' })).toBeHidden();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.getByRole('button', { name: 'Show the sidebar' }).click();
  await page.getByRole('link', { name: 'Users' }).click();
  await expect(page).toHaveURL(/\/admin\/users$/);
  await page.getByRole('button', { name: 'العربية' }).click();
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
});

const SCREENS = [
  ['login', '/login'],
  ['map', '/map'],
  ['list', '/assets'],
  ['details', '/assets/:id'],
  ['register', '/assets/new'],
  ['edit', '/assets/:id/edit'],
  ['dashboard', '/dashboard'],
  ['categories', '/admin/categories'],
  ['users', '/admin/users'],
  ['not found', '/unknown'],
] as const;

for (const [name, path] of SCREENS) {
  test(`TC-104 TC-105 TC-127 TC-129 ${name} fits every width, language and theme`, async ({
    page,
  }) => {
    test.setTimeout(180_000);
    let asset: Asset | undefined;
    if (name !== 'login') {
      await signIn(page, '/login?next=/dashboard');
      asset = await createAsset(page, {
        name: 'أصل طويل الاسم للتأكد من التفاف النص LongUnbrokenNameToCheckThatTheTextWrapsProperly',
        notes: 'Notes ملاحظات',
      });
    }
    await page.goto(path.replace(':id', asset?.id ?? ''));
    await expect(page.locator('h1')).toBeVisible();
    for (const theme of ['light', 'dark']) {
      for (const other of ['English', 'العربية']) {
        for (const width of WIDTHS) {
          await page.setViewportSize({ width, height: 800 });
          await expectFits(page);
        }
        await page.getByRole('button', { name: other }).click();
      }
      if (theme === 'light') await page.getByRole('button', { name: 'الوضع الداكن' }).click();
    }
    if (asset) await archive(page, asset);
  });
}

test('TC-105 TC-129 CR-006 the phone sidebar and filter sheet are accessible', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await signIn(page, '/login?next=/assets');
  const menu = page.getByRole('button', { name: 'إظهار القائمة الجانبية' });
  await menu.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog', { name: 'القائمة' })).toBeVisible();
  await expectFits(page);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(menu).toBeFocused();
  await page.getByRole('button', { name: 'التصفية' }).click();
  await expect(page.getByRole('dialog', { name: 'التصفية' })).toBeVisible();
  await expectNoOverflow(page);
  await expectFits(page);
});
