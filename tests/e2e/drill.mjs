/**
 * Restore drill (TC-132): `create` before the backup, `later` after it, `check` after the restore.
 * `zap` signs in for the security scan (TC-124).
 */
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';

const BASE = `${process.env.E2E_BASE_URL}/api/v1`;
const STATE = '/results/drill.json';
const mode = process.argv[2];

const login = await fetch(`${BASE}/auth/login`, {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({
    username: process.env.E2E_ADMIN_USERNAME,
    password: process.env.E2E_ADMIN_PASSWORD,
  }),
});
if (!login.ok) throw new Error(`Login: ${login.status}`);
const cookie = login.headers.getSetCookie()[0].split(';')[0];
const { csrfToken } = await login.json();

async function call(method, path, body) {
  const isForm = body instanceof FormData;
  const response = await fetch(BASE + path, {
    method,
    headers: {
      cookie,
      'x-csrf-token': csrfToken,
      ...(body && !isForm && { 'content-type': 'application/json' }),
    },
    ...(body && { body: isForm ? body : JSON.stringify(body) }),
  });
  if (!response.ok) throw new Error(`${method} ${path}: ${response.status}`);
  return response;
}
const total = async () => (await (await call('GET', '/dashboard')).json()).total;
const photoHash = async (id) =>
  createHash('sha256')
    .update(Buffer.from(await (await call('GET', `/assets/${id}/image`)).arrayBuffer()))
    .digest('hex');

async function create(name) {
  const png = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
    'base64'
  );
  const form = new FormData();
  form.append('file', new Blob([png], { type: 'image/png' }), 'photo.png');
  const upload = await (await call('POST', '/uploads/images', form)).json();
  const categories = await (await call('GET', '/categories')).json();
  const asset = await call('POST', '/assets', {
    name,
    categoryId: categories.find(({ state }) => state === 'active').id,
    status: 'good',
    location: { lat: 24.5, lng: 46.5 },
    imageUploadId: upload.id,
  });
  return asset.json();
}

if (mode === 'create') {
  const { id, number } = await create('Restore drill');
  const state = { id, number, total: await total(), photo: await photoHash(id) };
  await writeFile(STATE, JSON.stringify(state));
  console.log('created', state);
} else if (mode === 'later') {
  console.log('added after the backup', (await create('Not in the backup')).number);
} else if (mode === 'zap') {
  const site = new URL(BASE).host;
  await writeFile(
    '/results/zap.env',
    `export ZAP_AUTH_HEADER=Cookie ZAP_AUTH_HEADER_VALUE='${cookie}' ZAP_AUTH_HEADER_SITE=${site}\n`
  );
} else {
  const before = JSON.parse(await readFile(STATE, 'utf8'));
  const after = { total: await total(), photo: await photoHash(before.id) };
  if (after.total !== before.total || after.photo !== before.photo) {
    throw new Error(`Restore differs: ${JSON.stringify({ before, after })}`);
  }
  console.log('restored', before.number, after);
}
