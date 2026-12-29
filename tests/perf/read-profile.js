/*
 * k6 read profile of the non-functional plan (NFR-CAP-001, NFR-PERF-002..004): 20 virtual
 * users for 5 minutes on list, search, map, dashboard and nearby. Fill the database with
 * `pnpm --filter api seed` first, and raise PER_IP_LOGIN_LIMIT, as every user signs in.
 *
 *   k6 run -e USERNAME=demo.admin -e PASSWORD=... tests/perf/read-profile.js
 */
import { check, sleep } from 'k6';
import http from 'k6/http';

const BASE = `${__ENV.BASE_URL || 'https://localhost:8443'}/api/v1`;
const p95 = (limit) => [`p(95)<${limit}`];

export const options = {
  vus: Number(__ENV.VUS || 20),
  duration: __ENV.DURATION || '5m',
  insecureSkipTLSVerify: true,
  thresholds: {
    http_req_failed: ['rate<0.01'],
    checks: ['rate>0.99'],
    'http_req_duration{name:list}': p95(1000),
    'http_req_duration{name:search}': p95(1000),
    'http_req_duration{name:map}': p95(1000),
    'http_req_duration{name:nearby}': p95(1000),
    'http_req_duration{name:dashboard}': p95(1000),
  },
};

export function setup() {
  const response = http.post(
    `${BASE}/auth/login`,
    JSON.stringify({ username: __ENV.USERNAME, password: __ENV.PASSWORD }),
    { headers: { 'content-type': 'application/json' } }
  );
  if (response.status !== 200) throw new Error(`Login failed: ${response.status}`);
  const cookie = `__Host-ga_session=${response.cookies['__Host-ga_session'][0].value}`;
  const categories = http.get(`${BASE}/categories`, { headers: { cookie } }).json();
  return { cookie, categoryId: categories[0].id };
}

const SEARCHES = ['عمود', 'الرياض', 'tree', 'GA-0000', 'لوحة إرشادية', 'jeddah'];
const pick = (list) => list[Math.floor(Math.random() * list.length)];

export default function ({ cookie, categoryId }) {
  const get = (name, path) => {
    const response = http.get(`${BASE}${path}`, {
      headers: { cookie, 'accept-encoding': 'gzip' },
      tags: { name },
    });
    check(response, { 'status is 200': ({ status }) => status === 200 });
    sleep(0.5 + Math.random());
  };
  get('list', `/assets?page=${1 + Math.floor(Math.random() * 100)}&sort=name_asc`);
  get('search', `/assets?q=${encodeURIComponent(pick(SEARCHES))}&status=good`);
  get('map', '/map/assets');
  const lat = 24.7 + Math.random() / 20;
  const lng = 46.65 + Math.random() / 20;
  get('nearby', `/assets/nearby?lat=${lat}&lng=${lng}&categoryId=${categoryId}`);
  get('dashboard', '/dashboard');
}
