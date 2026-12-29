import { render } from '@testing-library/react';
import { createMemoryRouter } from 'react-router-dom';
import { vi } from 'vitest';
import App from '../App';
import type { Me } from '../api/client';
import { routes } from '../app/routes';

export const ADMIN: Me = {
  id: '11111111-1111-4111-8111-111111111111',
  name: 'سارة الحربي',
  username: 'sara.alharbi',
  role: 'admin',
  lang: 'ar',
  csrfToken: 'csrf-1',
};
export const VIEWER: Me = { ...ADMIN, name: 'Omar', username: 'omar', role: 'viewer' };

type Reply = { status: number; body?: unknown } | 'offline';
type Handler = (init: RequestInit, url: string) => Reply;

export const problem = (status: number, code: string, extra: object = {}): Reply => ({
  status,
  body: { type: 'about:blank', title: code, status, code, ...extra },
});

const page = { items: [], page: 1, pageSize: 25, total: 0, totalPages: 0 };
const ok = (body: unknown) => () => ({ status: 200, body });

/** An empty system: what every screen may ask for. Tests replace what they are about. */
const EMPTY_SYSTEM: Record<string, Handler> = {
  'GET /config': ok({
    nearbyRadiusMeters: 10,
    nameMaxLength: 100,
    notesMaxLength: 1000,
    imageMaxBytes: 5242880,
    kingdomBounds: { minLat: 16, maxLat: 32.5, minLng: 34.5, maxLng: 56 },
    map: {
      provider: 'osm',
      styleUrl: '/maps/osm-raster-style.json',
      attribution: 'x',
      initialCenter: { lat: 24, lng: 45 },
      initialZoom: 5,
    },
  }),
  'GET /categories': ok([]),
  'GET /assets': ok(page),
  'GET /map/assets': ok({ count: 0, statusOrder: [], categories: [], points: [] }),
  'GET /dashboard': ok({
    total: 0,
    byStatus: { good: 0, needs_maintenance: 0, out_of_service: 0 },
    byCategory: [],
    generatedAt: '2026-12-29T09:00:00.000Z',
  }),
  'GET /users': ok(page),
};

/** Answers `fetch` per "METHOD /path", with or without its query; anything not listed fails the test loudly. */
export function mockApi(handlers: Record<string, Handler>) {
  const mock = vi.fn(async (url: RequestInfo | URL, init: RequestInit = {}) => {
    const key = `${init.method ?? 'GET'} ${String(url).replace('/api/v1', '')}`;
    const known = { ...EMPTY_SYSTEM, ...handlers };
    const handler = known[key] ?? known[key.replace(/\?.*/, '')];
    if (!handler) throw new Error(`Unexpected request: ${key}`);
    const reply = handler(init, String(url));
    if (reply === 'offline') throw new TypeError('Failed to fetch');
    return new Response(reply.status === 204 ? null : JSON.stringify(reply.body ?? {}), {
      status: reply.status,
    });
  });
  vi.stubGlobal('fetch', mock);
  return mock;
}

export const signedInAs = (me: Me) => ({ 'GET /auth/me': () => ({ status: 200, body: me }) });
export const signedOut = {
  'GET /auth/me': () => problem(401, 'UNAUTHENTICATED'),
};

export function renderApp(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(<App router={router} />);
  const location = () => `${router.state.location.pathname}${router.state.location.search}`;
  return { router, location };
}
