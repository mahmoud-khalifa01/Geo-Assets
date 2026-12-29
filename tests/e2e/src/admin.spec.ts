import {
  api,
  archive,
  createAsset,
  expect,
  expectAccessible,
  signIn,
  startIn,
  test,
  unique,
} from './support';

test.beforeEach(async ({ page }) => startIn(page, 'en'));

test('TC-019 TC-020 TC-021 TC-022 TC-023 TC-138 manages a category', async ({ page }) => {
  await signIn(page, '/login?next=/admin/categories');
  const name = unique('zz Cat');
  await page.getByRole('button', { name: 'Add category' }).click();
  await page.getByLabel('Arabic name').fill(`ع ${name}`);
  await page.getByLabel('English name').fill(name);
  await expectAccessible(page);
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByRole('dialog')).toBeHidden();

  await page.getByRole('button', { name: 'Add category' }).click();
  await page.getByLabel('Arabic name').fill(`${name} آخر`);
  await page.getByLabel('English name').fill(name.toUpperCase());
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByText('Another category has this English name.')).toBeVisible();
  await page.getByRole('button', { name: 'Cancel' }).click();

  const list = (await api(page, 'GET', '/categories')) as { id: string; nameEn: string }[];
  const id = list.find(({ nameEn }) => nameEn === name)?.id;
  await archive(page, await createAsset(page, { categoryId: id }));
  await page.reload();
  // Only an archived asset uses it, and that is enough to keep it (RULE-014).
  await page.getByRole('button', { name: `Delete: ${name}` }).click();
  const dialog = page.getByRole('dialog', { name: 'This category cannot be deleted' });
  await dialog.getByRole('button', { name: 'Deactivate' }).click();
  await expect(page.getByRole('button', { name: `Activate: ${name}` })).toBeVisible();

  const unused = unique('zz Unused');
  await api(page, 'POST', '/categories', { nameAr: `ع ${unused}`, nameEn: unused });
  await page.reload();
  await page.getByRole('button', { name: `Delete: ${unused}` }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Delete' }).click();
  await expect(page.getByRole('button', { name: `Delete: ${unused}` })).toHaveCount(0);
});

test('TC-007 TC-013 TC-016 TC-025 TC-040 TC-063 TC-096 TC-135 a Viewer from creation to deactivation', async ({
  page,
  browser,
}) => {
  await signIn(page, '/login?next=/admin/users');
  const username = `e2e.${Date.now()}.${Math.floor(Math.random() * 1000)}`;
  await page.getByRole('button', { name: 'Add user' }).click();
  await page.locator('[name=name]').fill('E2E Viewer');
  await page.locator('[name=username]').fill(username);
  await page.getByRole('button', { name: 'Generate a password' }).click();
  const password = await page.locator('[name=new-password]').inputValue();
  await expectAccessible(page);
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByRole('dialog')).toBeHidden();
  const asset = await createAsset(page);

  const context = await browser.newContext();
  const viewer = await context.newPage();
  await startIn(viewer, 'en');
  await viewer.route(/tile\.openstreetmap\.org/, (route) => route.abort());
  await signIn(viewer, `/assets/${asset.id}`, { username, password });
  await expect(viewer.getByRole('heading', { name: asset.name })).toBeVisible();
  await expect(viewer.getByRole('button', { name: 'Archive' })).toHaveCount(0);
  await viewer.goto(`/map?asset=${asset.number}`);
  await expect(viewer.getByRole('link', { name: 'View details' })).toBeVisible();
  await expect(viewer.getByRole('link', { name: /Edit|Add asset|Categories|Users/ })).toHaveCount(
    0
  );
  for (const path of [`/assets/${asset.id}/edit`, '/assets/new', '/admin/users']) {
    await viewer.goto(path);
    await expect(viewer.getByText("You don't have permission to view this page.")).toBeVisible();
  }
  await viewer.goto('/dashboard');
  await expect(viewer.getByRole('link', { name: /Total assets/ })).toBeVisible();

  // Search first: the new account may be on a later page.
  await page.getByRole('searchbox').fill(username);
  await expect(page.getByText('Users: 1', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Edit: E2E Viewer' }).click();
  await page.getByRole('switch').click();
  await page.getByRole('button', { name: 'Save' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Deactivate' }).click();
  await expect(page.getByRole('alertdialog')).toBeHidden();
  await viewer.getByRole('button', { name: 'Refresh' }).click();
  await expect(viewer.getByText(/Your session has ended/)).toBeVisible();
  await context.close();
  await archive(page, asset);
});
