import { randomUUID } from 'node:crypto';
import { deflateSync } from 'node:zlib';
import AxeBuilder from '@axe-core/playwright';
import { expect, test as base, type Page } from '@playwright/test';

/*
 * The tests run against the real API and database: start `pnpm --filter api dev` first and
 * pass the credentials of a local Admin. Raise PER_IP_LOGIN_LIMIT for the API, as each test
 * signs in. They register their own assets and archive them again.
 */
export const ADMIN = {
  username: process.env.E2E_ADMIN_USERNAME ?? 'admin',
  password: process.env.E2E_ADMIN_PASSWORD ?? '',
};
export type Credentials = typeof ADMIN;

export const WIDTHS = [360, 390, 768, 1280, 1920];

const TILE_HOSTS = /tile\.openstreetmap\.org|arcgisonline\.com/;

function crc32(data: Buffer): number {
  let crc = ~0;
  for (const byte of data) {
    crc ^= byte;
    for (let k = 0; k < 8; k += 1) crc = crc & 1 ? (crc >>> 1) ^ 0xedb88320 : crc >>> 1;
  }
  return ~crc >>> 0;
}

/** A single-colour PNG, for map tiles and uploads. */
export function png(size = 64): Buffer {
  const chunk = (type: string, data: Buffer) => {
    const body = Buffer.concat([Buffer.from(type), data]);
    const length = Buffer.alloc(4);
    length.writeUInt32BE(data.length);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(crc32(body));
    return Buffer.concat([length, body, crc]);
  };
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  header.set([8, 2, 0, 0, 0], 8);
  const row = Buffer.concat([Buffer.from([0]), Buffer.alloc(size * 3, 0xe4)]);
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(Buffer.concat(Array<Buffer>(size).fill(row)))),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

/**
 * Public tile servers are not for automated tests, so tiles are answered here. A request or
 * script blocked by the Content-Security-Policy fails the test (Docker stack only).
 */
export const test = base.extend({
  context: async ({ context }, use) => {
    const body = png(256);
    await context.route(TILE_HOSTS, (route) => route.fulfill({ contentType: 'image/png', body }));
    const blocked: string[] = [];
    context.on('console', (message) => {
      if (message.text().includes('Content Security Policy')) blocked.push(message.text());
    });
    await use(context);
    expect(blocked).toEqual([]);
  },
});
export { expect };

test.beforeAll(() => {
  if (!ADMIN.password) throw new Error('Set E2E_ADMIN_PASSWORD to the local Admin password');
});

export async function signIn(page: Page, path = '/login', credentials: Credentials = ADMIN) {
  await page.goto(path);
  await page.locator('[name=username]').fill(credentials.username);
  await page.locator('[name=password]').fill(credentials.password);
  await page.locator('button[type=submit]').click();
  await expect(page.locator('.ga-shell')).toBeVisible();
}

/** Calls the API with the page's own session. */
export async function api(page: Page, method: string, path: string, data?: object) {
  const me = await page.request.get('/api/v1/auth/me');
  const { csrfToken } = (await me.json()) as { csrfToken: string };
  const response = await page.request.fetch(`/api/v1${path}`, {
    method,
    headers: { 'x-csrf-token': csrfToken },
    ...(data && { data }),
  });
  expect(response.ok(), `${method} ${path}: ${response.status()}`).toBe(true);
  return response.status() === 204 ? undefined : ((await response.json()) as unknown);
}

export const unique = (prefix: string) => `${prefix} ${randomUUID().slice(0, 8)}`;

export interface Asset {
  id: string;
  number: string;
  name: string;
}

/** A place of its own for each test, so that parallel tests never see each other's assets. */
export const somewhere = () => ({
  lat: Number((19 + Math.random() * 8).toFixed(6)),
  lng: Number((42 + Math.random() * 6).toFixed(6)),
});

export async function firstCategory(page: Page) {
  const list = (await api(page, 'GET', '/categories')) as {
    id: string;
    nameEn: string;
    state: string;
  }[];
  const category = list.find(({ state }) => state === 'active');
  if (!category) throw new Error('The tests need an active category');
  return category;
}

export async function createAsset(page: Page, values: object = {}): Promise<Asset> {
  const { id: categoryId } = await firstCategory(page);
  return (await api(page, 'POST', '/assets', {
    name: unique('E2E'),
    categoryId,
    status: 'good',
    location: somewhere(),
    ...values,
  })) as Asset;
}

export const archive = (page: Page, { id }: Asset) => api(page, 'DELETE', `/assets/${id}`);

/** The account remembers the language of an earlier test, so each test states its own. */
export async function startIn(page: Page, language: 'ar' | 'en') {
  await page.addInitScript((lang) => {
    if (!localStorage.getItem('ga.lang')) localStorage.setItem('ga.lang', lang);
  }, language);
}

export async function expectNoOverflow(page: Page) {
  // Polled: after a resize the layout for the new width needs a moment.
  await expect
    .poll(() =>
      page.evaluate(() => {
        const { scrollWidth, clientWidth } = document.documentElement;
        return scrollWidth - clientWidth;
      })
    )
    .toBeLessThanOrEqual(0);
}

/** Header controls sit side by side; an overlap does not show up as page overflow. */
export async function expectHeaderFits(page: Page) {
  const overlaps = await page.locator('header :is(a, button):visible').evaluateAll((elements) => {
    const boxes = elements
      .map((element) => element.getBoundingClientRect())
      .sort((a, b) => a.left - b.left);
    return boxes.filter((box, i) => i > 0 && box.left < boxes[i - 1].right - 1).length;
  });
  expect(overlaps).toBe(0);
}

export async function expectAccessible(page: Page) {
  // Wait out hover, focus and theme transitions: axe would measure a half-way colour.
  await page.waitForTimeout(300);
  await page.evaluate(() =>
    Promise.allSettled(
      document
        .getAnimations()
        .filter(({ effect }) => effect?.getComputedTiming().endTime !== Infinity)
        .map(({ finished }) => finished)
    )
  );
  const { violations } = await new AxeBuilder({ page }).analyze();
  const serious = violations.filter(({ impact }) => impact === 'serious' || impact === 'critical');
  const findings = serious.flatMap(({ id, nodes }) =>
    nodes.map(({ html, failureSummary }) => `${id}: ${html} ${failureSummary}`)
  );
  expect(findings).toEqual([]);
}

/** Real hit area of every visible control, counting a control's own `::after` extension. */
export async function smallTargets(page: Page) {
  return page.locator('a:visible, button:visible, input:visible').evaluateAll((elements) =>
    elements
      .filter((element) => !element.classList.contains('ga-skip'))
      // A checkbox or radio button is chosen by its whole row; the map credit is not a control.
      .filter((element) => !element.closest('.maplibregl-ctrl-attrib'))
      .map((element) => element.closest('.ddga-checkbox-row, .ddga-radio-row') ?? element)
      .map((element) => {
        const { width, height } = element.getBoundingClientRect();
        const inset = Math.min(
          0,
          parseFloat(getComputedStyle(element, '::after').insetBlockStart) || 0
        );
        return {
          name: element.textContent || element.getAttribute('aria-label') || element.outerHTML,
          width: width - 2 * inset,
          height: height - 2 * inset,
        };
      })
      .filter(({ width, height }) => width < 43.9 || height < 43.9)
  );
}

export async function expectFits(page: Page) {
  await expectNoOverflow(page);
  await expectHeaderFits(page);
  await expectAccessible(page);
  const { width } = page.viewportSize() ?? { width: 0 };
  if (width < 768) expect(await smallTargets(page)).toEqual([]);
}
