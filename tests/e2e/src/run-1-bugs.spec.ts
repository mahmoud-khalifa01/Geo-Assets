import { t } from '../../../packages/shared/src/i18n';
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
  type Asset,
} from './support';

/** The browser bugs of test run 1, each in both languages. */
const canvas = '.maplibregl-canvas';
const FULL_SECOND = 1000;

for (const lang of ['ar', 'en'] as const) {
  const text = (key: string, values = {}) => t(key, lang, values);

  test.describe(lang, () => {
    test.beforeEach(async ({ page }) => startIn(page, lang));

    test('BUG-001 TC-041 a refused save shows its message on the screen', async ({ page }) => {
      await signIn(page, '/login?next=/dashboard');
      const asset = await createAsset(page);
      await page.goto(`/assets/${asset.id}/edit`);
      await page.getByLabel(text('common.notes')).fill('mine');
      await api(page, 'PATCH', `/assets/${asset.id}`, { version: 1, name: 'Theirs' });
      await page.getByRole('button', { name: text('common.save'), exact: true }).click();
      await expect(page.getByText(text('asset.conflict'))).toBeInViewport({ ratio: 1 });
      const box = await page.getByText(text('asset.conflict')).boundingBox();
      const header = await page.locator('header').boundingBox();
      expect(box?.y).toBeGreaterThanOrEqual((header?.y ?? 0) + (header?.height ?? 0));
      await archive(page, asset);
    });

    test('BUG-002 TC-072 warns about an asset registered a moment ago', async ({ page }) => {
      await signIn(page, '/login?next=/dashboard');
      const place = somewhere();
      const mine = await createAsset(page, { location: { ...place, lat: place.lat + 0.01 } });
      await page.context().grantPermissions(['geolocation']);
      await page.context().setGeolocation({ latitude: place.lat, longitude: place.lng });
      await page.goto(`/assets/${mine.id}/edit`);
      const checked = page.waitForResponse(/nearby/);
      await page.getByRole('button', { name: text('location.use_mine') }).click();
      await checked;
      const other = await createAsset(page, { location: place });
      await page.getByRole('button', { name: text('common.save'), exact: true }).click();
      await expect(page.getByRole('dialog')).toContainText(other.number);
      await archive(page, other);
      await archive(page, mine);
    });

    for (const width of [360, 1280]) {
      test(`BUG-003 TC-054 the first view shows the whole Kingdom at ${width} px`, async ({
        page,
      }) => {
        await page.setViewportSize({ width, height: 740 });
        await signIn(page, '/login?next=/map');
        const name = unique('corner');
        const corners: Asset[] = [];
        for (const [lat, lng] of [
          [29.2, 35.0],
          [31.6, 38.7],
          [17.0, 42.7],
          [21.6, 55.2],
        ]) {
          corners.push(await createAsset(page, { name, location: { lat, lng } }));
        }
        await page.goto(`/map?q=${encodeURIComponent(name)}`);
        await expect(
          page.getByText(text('asset.count', { total: 4 }), { exact: true })
        ).toBeVisible();
        await page.waitForTimeout(FULL_SECOND);
        // The tiles of the tests are plain grey, so the marker colour gives their positions.
        const picture = (await page.locator('.ga-map').screenshot({ scale: 'css' })).toString(
          'base64'
        );
        const found = await page.evaluate(async (data) => {
          const image = new Image();
          image.src = `data:image/png;base64,${data}`;
          await image.decode();
          const { width, height } = image;
          const context = Object.assign(document.createElement('canvas'), {
            width,
            height,
          }).getContext('2d') as CanvasRenderingContext2D;
          context.drawImage(image, 0, 0);
          const { data: pixels } = context.getImageData(0, 0, width, height);
          const markers: [number, number][] = [];
          for (let i = 0; i < pixels.length; i += 4) {
            const isMarker = pixels[i] === 6 && pixels[i + 1] === 118 && pixels[i + 2] === 71;
            const x = (i / 4) % width;
            const y = Math.floor(i / 4 / width);
            if (isMarker && !markers.some(([mx, my]) => Math.hypot(mx - x, my - y) < 40)) {
              markers.push([x, y]);
            }
          }
          return markers.length;
        }, picture);
        // One more in the legend when it is open.
        const legend = await page.locator('.ga-legend[open]').count();
        expect(found - legend).toBe(4);
        for (const corner of corners) await archive(page, corner);
      });
    }

    test('BUG-004 TC-129 the pin is placed and moved with the keyboard', async ({ page }) => {
      await signIn(page, '/login?next=/assets/new');
      const output = page.locator('output');
      await page.locator(canvas).focus();
      await page.keyboard.press('Enter');
      await expect(output).toHaveText(/^\d{2}\.\d{6}, \d{2}\.\d{6}$/);
      const first = await output.textContent();
      await page.keyboard.press('Shift+ArrowRight');
      await page.keyboard.press('Space');
      await expect(output).not.toHaveText(first ?? '');
      const [lat, lng] = ((await output.textContent()) ?? '').split(', ').map(Number);
      const [lat0, lng0] = (first ?? '').split(', ').map(Number);
      expect(Math.abs(lat - lat0)).toBeLessThan(0.001);
      expect(lng).toBeGreaterThan(lng0);
    });

    test('BUG-007 saving offline fails at once and is not sent later', async ({
      page,
      context,
    }) => {
      await signIn(page, '/login?next=/admin/categories');
      await page.getByRole('button', { name: text('category.add') }).click();
      const name = unique('zz offline');
      await page.locator('[name=nameAr]').fill(`ع ${name}`);
      await page.locator('[name=nameEn]').fill(name);
      await context.setOffline(true);
      await page.getByRole('button', { name: text('common.save'), exact: true }).click();
      await expect(page.getByText(text('error.network'))).toBeVisible();
      await expect(page.getByRole('button', { name: text('common.cancel') })).toBeEnabled();
      await context.setOffline(false);
      await page.waitForTimeout(2 * FULL_SECOND);
      const list = (await api(page, 'GET', '/categories')) as { nameEn: string }[];
      expect(list.filter(({ nameEn }) => nameEn === name)).toEqual([]);

      await page.goto('/assets/new');
      await page.locator(canvas).focus();
      await page.keyboard.press('Enter');
      await page.getByLabel(text('common.name')).fill(name);
      await context.setOffline(true);
      await page.getByRole('combobox', { name: text('common.category') }).click();
      await page.getByRole('option').first().click();
      await page.getByRole('button', { name: text('common.save'), exact: true }).click();
      await expect(page.getByText(text('error.network'))).toBeInViewport();
      await context.setOffline(false);
      await page.waitForTimeout(2 * FULL_SECOND);
      await expect(page).toHaveURL(/\/assets\/new$/);
    });

    test('BUG-008 TC-087 sorting by category follows the language', async ({ page }) => {
      await signIn(page, '/login?next=/assets?sort=category_asc');
      await expect(page.locator('.ga-results')).toBeVisible();
      const again = page.waitForResponse((response) =>
        /\/assets\?.*sort=category_asc/.test(response.url())
      );
      await page.getByRole('button', { name: lang === 'ar' ? 'English' : 'العربية' }).click();
      expect((await again).ok()).toBe(true);
    });

    test('BUG-009 TC-050 shows who registered and who changed the asset', async ({ page }) => {
      await signIn(page, '/login?next=/dashboard');
      const asset = await createAsset(page);
      await page.goto(`/assets/${asset.id}`);
      const facts = page.locator('.ga-facts');
      await expect(facts.getByText(text('common.createdBy'))).toBeVisible();
      await expect(facts.getByText(text('common.updatedBy'))).toBeVisible();
      await archive(page, asset);
    });

    test('BUG-010 BUG-011 BUG-028 BUG-029 TC-104 dialogs keep names and buttons whole', async ({
      page,
    }) => {
      await page.setViewportSize({ width: 360, height: 740 });
      await signIn(page, '/login?next=/dashboard');
      const place = somewhere();
      const long = await createAsset(page, { name: 'W'.repeat(100), location: place });
      const spaced = await createAsset(page, {
        name: 'Pole  12   A',
        location: { ...place, lat: place.lat + 0.01 },
      });
      const whole = async () => {
        const dialog = page.locator('.ga-dialog');
        await page.waitForTimeout(FULL_SECOND / 2);
        const cut = await dialog.locator('.ddga-button').evaluateAll((buttons) =>
          buttons
            .filter((button) => {
              const label = button.querySelector('.ddga-button__text') ?? button;
              const { left, right } = button.getBoundingClientRect();
              return left < 0 || right > innerWidth || label.scrollWidth > label.clientWidth + 1;
            })
            .map((button) => button.textContent)
        );
        expect(cut).toEqual([]);
      };
      await page.goto(`/assets/${long.id}`);
      await page.getByRole('button', { name: text('archive.action') }).click();
      await expect(page.getByRole('alertdialog')).toBeVisible();
      await whole();

      await page.goto(`/assets/${spaced.id}`);
      expect(await page.getByRole('heading', { level: 1 }).innerText()).toBe('Pole  12   A');

      await page.context().grantPermissions(['geolocation']);
      await page.context().setGeolocation({ latitude: place.lat, longitude: place.lng });
      await page.goto(`/assets/${spaced.id}/edit`);
      await page.getByRole('button', { name: text('location.use_mine') }).click();
      await expect(page.locator('output')).toContainText(place.lat.toFixed(6));
      await page.getByRole('button', { name: text('common.save'), exact: true }).click();
      await expect(page.getByRole('dialog')).toContainText(long.number);
      await whole();
      const [name, category] = await Promise.all([
        page.locator('.ga-nearby strong').boundingBox(),
        page.locator('.ga-nearby .ga-inline').boundingBox(),
      ]);
      expect(category?.y).toBeGreaterThanOrEqual((name?.y ?? 0) + (name?.height ?? 0));
      await expectAccessible(page);
      await archive(page, long);
      await archive(page, spaced);
    });

    test('BUG-012 TC-127 screen readers hear the language of the interface', async ({ page }) => {
      await signIn(page, '/login?next=/dashboard');
      const asset = await createAsset(page);
      await page.goto(`/assets/${asset.id}`);
      await expect(page.locator('.maplibregl-marker')).toBeAttached();
      const labels = await page
        .locator('[aria-label], [title]')
        .evaluateAll((elements) =>
          elements.flatMap((element) => [
            element.getAttribute('aria-label') ?? '',
            element.getAttribute('title') ?? '',
          ])
        );
      expect(labels.join()).not.toMatch(/Toggle attribution|Map marker|Notifications \(\{/);
      expect(labels).toContain(text('toast.region', { hotkey: 'F8' }));
      await archive(page, asset);
    });

    test('BUG-013 BUG-030 TC-029 TC-028 a wrong file is refused at once; errors are summed up', async ({
      page,
    }) => {
      await signIn(page, '/login?next=/assets/new');
      const input = page.locator('input[type=file]');
      for (const [name, body] of [
        ['text.jpg', Buffer.from('not a picture')],
        ['cut.png', png().subarray(0, 60)],
        ['drawing.png', Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>')],
      ] as const) {
        const mimeType = name.endsWith('png') ? 'image/png' : 'image/jpeg';
        await input.setInputFiles({ name, mimeType, buffer: body });
        await expect(page.getByText(text('image.invalid'))).toBeVisible();
        await expect(page.locator('.ga-photo-field img')).toHaveCount(0);
        await input.setInputFiles({ name: 'ok.png', mimeType: 'image/png', buffer: png() });
        await expect(page.locator('.ga-photo-field img')).toBeVisible();
        await page.getByRole('button', { name: text('image.remove') }).click();
      }
      await page.getByRole('button', { name: text('common.save'), exact: true }).click();
      const fields = [text('common.location'), text('common.name'), text('common.category')];
      await expect(
        page.getByText(
          text('form.errors_summary', { fields: fields.join(lang === 'ar' ? '، ' : ', ') })
        )
      ).toBeVisible();
    });

    test('BUG-015 TC-129 the focused control is not behind a fixed bar', async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 800 });
      await signIn(page, '/login?next=/assets');
      const hidden = () =>
        page.evaluate(() => {
          const element = document.activeElement as HTMLElement;
          const box = element.getBoundingClientRect();
          // A scrolling table takes the focus as a whole.
          if (box.height > innerHeight / 2) return null;
          const top = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2);
          return element === document.body || element.contains(top) || top?.contains(element)
            ? null
            : element.outerHTML.slice(0, 120);
        });
      for (const path of ['/assets', '/assets/new']) {
        await page.goto(path);
        await page.locator('main').focus();
        for (const key of ['Tab', 'Shift+Tab']) {
          for (let i = 0; i < 22; i += 1) {
            await page.keyboard.press(key);
            expect(await hidden(), `${path} ${key}`).toBeNull();
          }
        }
      }
    });

    test('BUG-016 TC-129 the focus never gets lost', async ({ page }) => {
      await signIn(page, '/login?next=/assets?status=good');
      const focused = () => page.evaluate(() => document.activeElement?.tagName);
      await page.locator('.ga-chip').first().click();
      await expect(page).toHaveURL(/\/assets$/);
      expect(await focused()).not.toBe('BODY');

      const name = unique('zz Unused');
      await api(page, 'POST', '/categories', { nameAr: name, nameEn: name });
      await page.goto('/admin/categories');
      await page.getByRole('button', { name: `${text('common.delete')}: ${name}` }).click();
      await page
        .getByRole('alertdialog')
        .getByRole('button', { name: text('common.delete') })
        .click();
      await expect(page.getByRole('alertdialog')).toBeHidden();
      expect(await focused()).not.toBe('BODY');

      const place = somewhere();
      const first = await createAsset(page, { location: place });
      const second = await createAsset(page, { location: { ...place, lat: place.lat + 0.01 } });
      await page.context().grantPermissions(['geolocation']);
      await page.context().setGeolocation({ latitude: place.lat, longitude: place.lng });
      await page.route(/nearby/, async (route) => {
        await new Promise((resolve) => setTimeout(resolve, 700));
        await route.continue();
      });
      await page.goto(`/assets/${second.id}/edit`);
      await page.getByRole('button', { name: text('location.use_mine') }).click();
      const save = page.getByRole('button', { name: text('common.save'), exact: true });
      await save.focus();
      await page.keyboard.press('Enter');
      await expect(page.getByRole('dialog')).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(page.getByRole('dialog')).toBeHidden();
      await expect(save).toBeFocused();
      await archive(page, first);
      await archive(page, second);
    });

    test('BUG-017 BUG-018 BUG-031 BUG-032 TC-129 contrast, menus and spacing', async ({ page }) => {
      await page.setViewportSize({ width: 360, height: 740 });
      await signIn(page, '/login?next=/assets/new');
      const contrast = await page.evaluate(() => {
        const rgb = (color: string) => (color.match(/[\d.]+/g) ?? []).slice(0, 3).map(Number);
        const light = (color: string) => {
          const [r, g, b] = rgb(color).map((v) =>
            v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4
          );
          return 0.2126 * r + 0.7152 * g + 0.0722 * b;
        };
        const panel = light(
          getComputedStyle(document.querySelector('.ga-panel') as Element).backgroundColor
        );
        return ['.ddga-text-input', '.ddga-select-trigger', '.ddga-textarea'].map((selector) => {
          const border = light(
            getComputedStyle(document.querySelector(selector) as Element).borderTopColor
          );
          return (Math.max(panel, border) + 0.05) / (Math.min(panel, border) + 0.05);
        });
      });
      for (const ratio of contrast) expect(ratio).toBeGreaterThanOrEqual(3);

      const gaps = await page.locator('header :is(a, button):visible').evaluateAll((elements) => {
        const boxes = elements
          .map((element) => element.getBoundingClientRect())
          .sort((a, b) => a.left - b.left);
        return boxes.slice(1).map((box, i) => box.left - boxes[i].right);
      });
      for (const gap of gaps) expect(gap).toBeGreaterThanOrEqual(7.9);

      await page.locator('.ga-user').click();
      await expect(page.getByRole('menu')).toBeVisible();
      await expectAccessible(page);
      await page.keyboard.press('Escape');
      const category = page.getByRole('combobox', { name: text('common.category') });
      await category.click();
      await expect(page.getByRole('option').first()).toBeVisible();
      await expectAccessible(page);
      await page.keyboard.press('Escape');
      await expect(category).toBeFocused();

      await page.getByRole('button', { name: text('theme.dark') }).click();
      await page.getByRole('button', { name: text('common.save'), exact: true }).hover();
      await expectAccessible(page);
    });

    test('BUG-034 TC-053 reaching the header by keyboard does not move the page', async ({
      page,
    }) => {
      await page.setViewportSize({ width: 1280, height: 600 });
      await signIn(page, '/login?next=/assets');
      await expect(page.getByRole('table')).toBeVisible();
      await page.evaluate(() => window.scrollTo(0, 500));
      await page.locator('.ga-header button').last().focus();
      await page.keyboard.press('Shift+Tab');
      await page.waitForTimeout(FULL_SECOND / 2);
      expect(await page.evaluate(() => window.scrollY)).toBe(500);
    });

    test('BUG-035 TC-029 saving at once does not lose the photo', async ({ page }) => {
      await page.addInitScript(() => {
        const read = File.prototype.arrayBuffer;
        File.prototype.arrayBuffer = async function slow(this: File) {
          await new Promise((resolve) => setTimeout(resolve, 3000));
          return read.call(this);
        };
      });
      await signIn(page, '/login?next=/dashboard');
      const asset = await createAsset(page);
      await page.goto(`/assets/${asset.id}/edit`);
      await page
        .locator('input[type=file]')
        .setInputFiles({ name: 'ok.png', mimeType: 'image/png', buffer: png() });
      await page.getByRole('button', { name: text('common.save'), exact: true }).click();
      await expect(page.getByRole('img', { name: text('asset.image_alt') })).toBeVisible();
      await archive(page, asset);
    });

    test('BUG-026 TC-006 a prepared sign-in link opens the start page', async ({ page }) => {
      await signIn(page, '/login?next=%2F..%2F%2Fevil.example%2F');
      await expect(page).toHaveURL(/\/map$/);
    });
  });
}

test('BUG-021 BUG-022 TC-119 TC-123 one entrance with its headers; a problem for a huge photo', async ({
  page,
  baseURL,
}) => {
  test.skip(!baseURL?.startsWith('https'), 'Docker stack only');
  const entrance = await page.request.get('/index.html', { maxRedirects: 0 });
  expect([entrance.status(), entrance.headers().location]).toEqual([301, '/']);
  await signIn(page);
  const me = await page.request.get('/api/v1/auth/me');
  const { csrfToken } = (await me.json()) as { csrfToken: string };
  const response = await page.request.post('/api/v1/uploads/images', {
    headers: { 'x-csrf-token': csrfToken },
    multipart: {
      file: { name: 'a.jpg', mimeType: 'image/jpeg', buffer: Buffer.alloc(7 * 1024 * 1024) },
    },
  });
  expect(response.status()).toBe(413);
  expect(response.headers()['content-type']).toContain('application/problem+json');
  expect(await response.json()).toMatchObject({ code: 'IMAGE_TOO_LARGE' });
});
