import { connect, type SecureVersion } from 'node:tls';
import {
  api,
  archive,
  createAsset,
  expect,
  signIn,
  startIn,
  test,
  unique,
  type Credentials,
} from './support';

const canvas = '.maplibregl-canvas';

test.beforeEach(async ({ page }) => startIn(page, 'en'));

test('TC-119 TLS 1.2 or later, security headers and session cookie', async ({ page, baseURL }) => {
  const { protocol, hostname, port, origin } = new URL(baseURL ?? '');
  test.skip(protocol !== 'https:', 'needs the Docker stack');

  const accepts = (version: SecureVersion) =>
    new Promise<boolean>((resolve) => {
      const socket = connect({
        host: hostname,
        port: Number(port || 443),
        rejectUnauthorized: false,
        minVersion: version,
        maxVersion: version,
        // Otherwise it is this client that refuses the old versions, not the server.
        ciphers: 'DEFAULT@SECLEVEL=0',
      });
      socket.once('secureConnect', () => (socket.destroy(), resolve(true)));
      socket.once('error', () => resolve(false));
    });
  expect(await accepts('TLSv1.1')).toBe(false);
  expect(await accepts('TLSv1.2')).toBe(true);
  expect(await accepts('TLSv1.3')).toBe(true);

  const foreign: string[] = [];
  page.on('request', (request) => {
    const url = new URL(request.url());
    if (url.protocol.startsWith('http') && url.origin !== origin) foreign.push(url.origin);
  });
  await signIn(page, '/login?next=/map');
  await expect(page.locator(canvas)).toBeVisible();
  expect(foreign.filter((from) => from !== 'https://tile.openstreetmap.org')).toEqual([]);

  const html = (await page.request.get('/')).headers();
  expect(html['strict-transport-security']).toMatch(/^max-age=\d+/);
  expect(html['x-content-type-options']).toBe('nosniff');
  expect(html['content-security-policy']).toContain("default-src 'self'");
  expect(html['content-security-policy']).toContain("frame-ancestors 'none'");
  expect(html['content-security-policy']).not.toMatch(/script-src|unsafe-eval/);
  const data = (await page.request.get('/api/v1/dashboard')).headers();
  expect(data['strict-transport-security']).toMatch(/^max-age=\d+/);
  expect(data['cache-control']).toContain('no-store');

  const [cookie, ...others] = await page.context().cookies();
  expect(others).toEqual([]);
  expect(cookie).toMatchObject({
    name: '__Host-ga_session',
    secure: true,
    httpOnly: true,
    sameSite: 'Lax',
    path: '/',
  });
  expect(await page.evaluate(() => document.cookie)).toBe('');
});

test('TC-010 a Viewer sees the same assets as an Admin', async ({ page, browser }) => {
  await signIn(page, '/login?next=/dashboard');
  const viewer: Credentials = {
    username: `e2e.${Date.now()}.${Math.floor(Math.random() * 1000)}`,
    password: 'Viewer12345',
  };
  const { id } = (await api(page, 'POST', '/users', {
    ...viewer,
    name: 'E2E Viewer',
    role: 'viewer',
  })) as { id: string };
  const name = unique('Shared');
  const asset = await createAsset(page, { name });

  const context = await browser.newContext();
  const other = await context.newPage();
  await startIn(other, 'en');
  await other.route(/tile\.openstreetmap\.org/, (route) => route.abort());
  await signIn(other, '/login?next=/map', viewer);
  await other.goto(`/map?q=${encodeURIComponent(name)}`);
  await expect(other.getByText('Assets: 1', { exact: true })).toBeVisible();
  await other.getByRole('link', { name: 'View as list' }).click();
  await expect(other.getByRole('link', { name: new RegExp(asset.number) })).toBeVisible();
  await context.close();
  await archive(page, asset);
  await api(page, 'PATCH', `/users/${id}`, { state: 'inactive' });
});

test('TC-032 the photo field leaves camera or gallery to the phone', async ({ page }) => {
  await signIn(page, '/login?next=/assets/new');
  const input = page.getByLabel('Photo (optional)');
  await expect(input).toHaveAttribute('accept', 'image/jpeg,image/png');
  // With `capture` a phone would open the camera at once and hide the gallery.
  expect(await input.getAttribute('capture')).toBeNull();
});

test('TC-059 TC-067 the map follows touch and goes to the position of the phone', async ({
  page,
  browserName,
  hasTouch,
}) => {
  await signIn(page, '/login?next=/assets/new');
  await page.context().grantPermissions(['geolocation']);
  await page.context().setGeolocation({ latitude: 24.7, longitude: 46.7 });
  await page.getByRole('button', { name: 'Use my location' }).click();
  await expect(page.locator('output')).toHaveText('24.700000, 46.700000');
  // Still adjustable afterwards.
  const pin = page.locator('.maplibregl-marker');
  await page.waitForTimeout(1500);
  await pin.dragTo(page.locator(canvas), { targetPosition: { x: 100, y: 190 } });
  await expect(page.locator('output')).not.toHaveText('24.700000, 46.700000');

  await page.goto('/map');
  await expect(page.locator(canvas)).toBeVisible();
  const view = page.locator('.maplibregl-canvas');
  const before = await view.screenshot();
  await page.getByRole('button', { name: 'Go to my location' }).click();
  await page.waitForTimeout(2000);
  expect((await view.screenshot()).equals(before)).toBe(false);

  // Only Chromium can be given two fingers.
  if (browserName !== 'chromium' || !hasTouch) return;
  const box = await page.locator(canvas).boundingBox();
  if (!box) throw new Error('No map');
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  const client = await page.context().newCDPSession(page);
  const gesture = async (from: number[][], to: number[][]) => {
    const start = await view.screenshot();
    const at = (points: number[][]) => points.map(([dx, dy], id) => ({ x: x + dx, y: y + dy, id }));
    await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: at(from) });
    for (let step = 1; step <= 8; step += 1) {
      const points = from.map((point, i) => point.map((v, k) => v + ((to[i][k] - v) * step) / 8));
      await client.send('Input.dispatchTouchEvent', {
        type: 'touchMove',
        touchPoints: at(points),
      });
      await page.waitForTimeout(30);
    }
    await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await page.waitForTimeout(1200);
    expect((await view.screenshot()).equals(start)).toBe(false);
  };
  await gesture([[0, 0]], [[90, 70]]);
  await gesture(
    [
      [-90, 0],
      [90, 0],
    ],
    [
      [-20, 0],
      [20, 0],
    ]
  );
});

test('TC-129 signs in, switches language, filters and archives with the keyboard only', async ({
  page,
  browserName,
  isMobile,
}) => {
  test.skip(browserName === 'webkit' || isMobile, 'Tab skips links in Safari by default');
  test.setTimeout(90_000);
  const keys = page.keyboard;
  /** Moves forward until the wanted element has the focus, as a person would. */
  const tabTo = async (target: ReturnType<typeof page.locator>) => {
    for (let i = 0; i < 60; i += 1) {
      if (await target.evaluate((element) => element === document.activeElement)) {
        const outline = await target.evaluate((element) => {
          const { outlineStyle, boxShadow, borderColor } = getComputedStyle(element);
          return outlineStyle !== 'none' || boxShadow !== 'none' || borderColor !== '';
        });
        expect(outline).toBe(true);
        return;
      }
      await keys.press('Tab');
    }
    throw new Error('Not reachable with Tab');
  };

  await page.goto('/login?next=/assets');
  await tabTo(page.locator('[name=username]'));
  await keys.type(process.env.E2E_ADMIN_USERNAME ?? 'admin');
  await tabTo(page.locator('[name=password]'));
  await keys.type(process.env.E2E_ADMIN_PASSWORD ?? '');
  await keys.press('Enter');
  await expect(page.locator('.ga-shell')).toBeVisible();

  await tabTo(page.getByRole('button', { name: 'العربية' }));
  await keys.press('Enter');
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await tabTo(page.getByRole('button', { name: 'English' }));
  await keys.press('Enter');
  await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');

  await tabTo(page.getByRole('button', { name: 'Filters', exact: true }));
  await keys.press('Enter');
  await tabTo(page.getByRole('checkbox', { name: 'Out of service' }));
  await keys.press('Space');
  await keys.press('Escape');
  await expect(page).toHaveURL(/status=out_of_service/);

  const asset = await createAsset(page);
  await page.goto(`/assets/${asset.id}`);
  const button = page.getByRole('button', { name: 'Archive', exact: true });
  await tabTo(button);
  await keys.press('Enter');
  await expect(page.getByRole('alertdialog')).toBeVisible();
  await keys.press('Escape');
  await expect(page.getByRole('alertdialog')).toBeHidden();
  await expect(button).toBeFocused();
  await keys.press('Enter');
  await tabTo(page.getByRole('alertdialog').getByRole('button', { name: 'Archive asset' }));
  await keys.press('Enter');
  await expect(page.getByRole('heading', { name: 'Assets' })).toBeVisible();
});
