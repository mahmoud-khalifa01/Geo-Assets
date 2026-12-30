import {
  api,
  archive,
  createAsset,
  expect,
  expectAccessible,
  png,
  signIn,
  somewhere,
  startIn,
  test,
  unique,
} from './support';

const canvas = '.maplibregl-canvas';

test.beforeEach(async ({ page }) => startIn(page, 'en'));

test('TC-026 TC-027 TC-034 TC-039 TC-042 TC-052 TC-065 TC-066 TC-095 TC-106 an asset from registration to archive', async ({
  page,
}) => {
  await signIn(page, '/login?next=/assets/new');
  test.setTimeout(90_000);
  // Sorted last, so that no other test picks this category as the first one.
  const nameEn = unique('zz Flow');
  const { id: categoryId } = (await api(page, 'POST', '/categories', {
    nameAr: `ع ${nameEn}`,
    nameEn,
  })) as { id: string };
  await page.reload();
  const name = unique('عمود Pole');

  await expect(page.locator(canvas)).toBeVisible();
  await page.locator(canvas).click({ position: { x: 90 + Math.random() * 60, y: 170 } });
  await expect(page.locator('output')).toHaveText(/^\d{2}\.\d{6}, \d{2}\.\d{6}$/);
  const placed = await page.locator('output').textContent();
  await page.locator('.maplibregl-marker').dragTo(page.locator(canvas), {
    targetPosition: { x: 100 + Math.random() * 50, y: 190 },
  });
  await expect(page.locator('output')).not.toHaveText(placed ?? '');

  await page.getByLabel('Name').fill(name);
  await page.getByRole('combobox', { name: 'Category' }).click();
  await page.getByRole('option', { name: nameEn }).click();
  await page
    .getByLabel('Photo (optional)')
    .setInputFiles({ name: 'photo.png', mimeType: 'image/png', buffer: png() });
  await page.getByRole('button', { name: 'Save' }).click();

  await expect(page.getByRole('heading', { name })).toBeVisible();
  const photo = page.getByRole('img', { name: 'Photo of the asset' });
  await expect(photo).toBeVisible();
  expect(await photo.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBe(64);
  await expect(page.getByText(/^GA-\d{8}$/)).toBeVisible();

  await page.getByRole('link', { name: 'Edit' }).click();
  await page.getByRole('radio', { name: 'Needs maintenance' }).click();
  await page.getByRole('button', { name: 'Remove the photo' }).click();
  await page.getByLabel('Notes').fill('ملاحظة\nsecond line');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByText('No photo')).toBeVisible();
  await expect(page.getByText('second line')).toBeVisible();

  const count = page.getByRole('link', { name: nameEn });
  await page.goto('/dashboard');
  await expect(count).toContainText(`${nameEn}1 (`);

  await page.goto(`/assets?q=${encodeURIComponent(name)}`);
  await expect(page.getByText('Assets: 1', { exact: true })).toBeVisible();
  await page.getByRole('link', { name: /GA-\d{8}/ }).click();
  await page.getByRole('button', { name: 'Archive' }).click();
  const dialog = page.getByRole('alertdialog');
  await expect(dialog).toContainText(name);
  await expectAccessible(page);
  await dialog.getByRole('button', { name: 'Archive asset' }).click();
  await expect(page.getByRole('heading', { name: 'Assets' })).toBeVisible();
  await page.goto(`/assets?q=${encodeURIComponent(name)}`);
  await expect(page.getByText('No assets match your search.')).toBeVisible();
  await page.goto('/dashboard');
  await expect(count).toContainText(`${nameEn}0 (`);
  await api(page, 'PATCH', `/categories/${categoryId}`, { state: 'inactive' });
});

test('TC-033 TC-071 TC-073 TC-079 warns about a similar asset nearby, without blocking', async ({
  page,
}) => {
  await signIn(page, '/login?next=/dashboard');
  const place = somewhere();
  const first = await createAsset(page, { location: place });
  const second = await createAsset(page, { location: { ...place, lat: place.lat + 0.01 } });

  // Move the second asset onto the first one by editing it through the picker.
  await page.context().grantPermissions(['geolocation']);
  await page.context().setGeolocation({ latitude: place.lat, longitude: place.lng });
  await page.goto(`/assets/${second.id}/edit`);
  await page.getByRole('button', { name: 'Use my location' }).click();
  await expect(page.locator('output')).toContainText(place.lat.toFixed(6));
  await expect(page.getByText(/same category already exist within 10 m/)).toBeVisible();
  await page.getByRole('button', { name: 'Save' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toContainText(first.number);
  await expect(dialog.getByRole('button', { name: 'Continue anyway' })).toBeDisabled();
  await expectAccessible(page);

  const [tab] = await Promise.all([
    page.context().waitForEvent('page'),
    dialog.getByRole('link', { name: `View asset ${first.number} in a new tab` }).click(),
  ]);
  await expect(tab.getByRole('heading', { name: first.name })).toBeVisible();
  await tab.close();

  await dialog.getByRole('checkbox').click();
  await dialog.getByRole('button', { name: 'Continue anyway' }).click();
  await expect(page.getByRole('heading', { name: second.name })).toBeVisible();
  await archive(page, first);
  await archive(page, second);
});

test('TC-068 TC-069 TC-070 blocks a missing or foreign place; the map works without GPS', async ({
  page,
}) => {
  await signIn(page, '/login?next=/assets/new');
  await page.getByRole('button', { name: 'Use my location' }).click();
  await expect(page.getByText(/Use the map instead\./).first()).toBeVisible();
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByText('Choose the asset location on the map.')).toBeVisible();
  for (let i = 0; i < 2; i += 1) {
    await page.getByRole('button', { name: 'Zoom out' }).click();
    await page.waitForTimeout(700);
  }
  const box = await page.locator(canvas).boundingBox();
  // The far corner of the starting view lies outside the Kingdom.
  await page.locator(canvas).click({ position: { x: 4, y: (box?.height ?? 300) - 40 } });
  await expect(page.getByText(/This location is outside the Kingdom/)).toBeVisible();
});

test('TC-041 does not overwrite a newer version', async ({ page }) => {
  await signIn(page, '/login?next=/dashboard');
  const asset = await createAsset(page);
  await page.goto(`/assets/${asset.id}/edit`);
  await page.getByLabel('Name').fill('Mine');
  await api(page, 'PATCH', `/assets/${asset.id}`, { version: 1, name: 'Theirs' });
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByText(/changed by someone else/)).toBeVisible();
  await expect(page.getByLabel('Name')).toHaveValue('Mine');
  await page.getByRole('button', { name: 'Reload' }).click();
  await expect(page.getByLabel('Name')).toHaveValue('Theirs');
  await archive(page, asset);
});

test('TC-054 TC-055 TC-056 TC-061 TC-062 TC-063 TC-064 clusters split and markers open a card', async ({
  page,
}) => {
  await signIn(page, '/login?next=/dashboard');
  const name = unique('Cluster');
  const place = somewhere();
  // About 20 m apart: one cluster at the zoom of "zoom to results", two markers closer in.
  const assets = [
    await createAsset(page, { name, location: place }),
    await createAsset(page, { name, location: { ...place, lng: place.lng + 0.0002 } }),
  ];
  await page.goto(`/map?q=${encodeURIComponent(name)}`);
  await expect(page.getByText('Assets: 2', { exact: true })).toBeVisible();
  await expect(page.getByText('© OpenStreetMap contributors')).toBeVisible();
  const legend = page.locator('.ga-legend');
  if (!(await legend.evaluate((details: HTMLDetailsElement) => details.open))) {
    await legend.locator('summary').click();
  }
  for (const status of ['Good condition', 'Needs maintenance', 'Out of service']) {
    await expect(legend.getByText(status)).toBeVisible();
  }
  await legend.locator('summary').click();

  await page.getByRole('button', { name: 'Zoom to results' }).click();
  await page.waitForTimeout(3000);
  const map = page.locator(canvas);
  const centre = async () => {
    const box = await map.boundingBox();
    return { x: (box?.width ?? 0) / 2, y: (box?.height ?? 0) / 2 };
  };
  const card = page.getByRole('region', { name: 'Selected asset' });
  await map.click({ position: await centre() });
  await page.waitForTimeout(2000);
  await expect(card).toBeHidden();

  // The markers are now on both sides of the centre.
  const { x, y } = await centre();
  const open = async (side: 1 | -1) => {
    for (let distance = 0; distance <= 120; distance += 12) {
      await map.click({ position: { x: x + side * distance, y } });
      await page.waitForTimeout(150);
      if (await card.isVisible()) return card.getByText(/^GA-\d{8}$/).textContent();
    }
    throw new Error('No marker found');
  };
  expect(await open(-1)).toBe(assets[0].number);
  await expect(card.getByRole('link', { name: 'Edit' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(card).toBeHidden();
  expect(await open(1)).toBe(assets[1].number);
  await map.click({ position: { x, y: 20 } });
  await expect(card).toBeHidden();
  for (const asset of assets) await archive(page, asset);
});

test('TC-060 keeps the assets and the list when the base map is unreachable', async ({ page }) => {
  await page.route(/tile\.openstreetmap\.org/, (route) => route.abort());
  await signIn(page, '/login?next=/map');
  await expect(page.getByText(/The base map could not be loaded/)).toBeVisible();
  await expect(page.getByText(/^Assets: /)).toBeVisible();
  await page.unroute(/tile\.openstreetmap\.org/);
  // The map also recovers by itself when it asks for a new tile, so the button may be gone.
  await page
    .getByRole('button', { name: 'Try again' })
    .click({ timeout: 3000 })
    .catch(() => undefined);
  await expect(page.getByText(/The base map could not be loaded/)).toBeHidden();
  await page.getByRole('link', { name: 'View as list' }).click();
  await expect(page).toHaveURL(/\/assets$/);
});

test('TC-080 TC-081 TC-082 TC-083 the list and the map show the same filtered assets', async ({
  page,
}) => {
  await signIn(page, '/login?next=/dashboard');
  const name = unique('مضخة Pump');
  const asset = await createAsset(page, { name, status: 'out_of_service' });
  await page.goto('/assets');
  await page.getByRole('searchbox').fill(name.replace('ة', 'ه').toUpperCase());
  await expect(page.getByText('Assets: 1', { exact: true })).toBeVisible();
  await page.getByRole('link', { name: 'View on the map' }).click();
  await expect(page).toHaveURL(/\/map\?q=/);
  await expect(page.getByText('Assets: 1', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Filters', exact: true }).click();
  await page.getByRole('checkbox', { name: 'Good condition' }).click();
  const apply = page.getByRole('button', { name: 'Apply' });
  if (await apply.isVisible()) await apply.click();
  else await page.keyboard.press('Escape');
  await expect(page.getByText('No assets match your search.')).toBeVisible();
  await page.getByRole('button', { name: 'Clear filters' }).first().click();
  await expect(page).toHaveURL(/\/map$/);
  await archive(page, asset);
});
