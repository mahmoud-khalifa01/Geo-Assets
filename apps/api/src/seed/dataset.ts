import { createHash } from 'node:crypto';
import {
  AssetStatus,
  normaliseSearchText,
  type AssetStatusType,
  type GeoBounds,
  isInsideKingdom,
} from '@geo-assets/shared';
import { BOOTSTRAP_CATEGORIES } from '../db/bootstrap.js';

export interface SeedAsset {
  id: string;
  name: string;
  nameNorm: string;
  /** Index into BOOTSTRAP_CATEGORIES. */
  category: number;
  status: AssetStatusType;
  lat: number;
  lng: number;
  notes: string | null;
  registeredAt: Date;
  updatedAt: Date;
}

/** Same-category assets a few metres apart, to demonstrate the nearby warning (FEAT-013). */
export const DUPLICATE_PAIRS = 30;
/** Assets of another category just as close, which must not cause a warning. */
const OTHER_CATEGORY_NEIGHBOURS = 10;
export const MIN_ASSETS = 200;

const DAY_MS = 24 * 60 * 60 * 1000;
const METRES_PER_DEGREE = 111_320;

/** City centres, moved a little inland on the coasts so that points do not fall in the sea. */
const CITIES = [
  { ar: 'الرياض', en: 'Riyadh', lat: 24.7136, lng: 46.6753, weight: 28 },
  { ar: 'جدة', en: 'Jeddah', lat: 21.543, lng: 39.24, weight: 18 },
  { ar: 'مكة المكرمة', en: 'Makkah', lat: 21.4225, lng: 39.8262, weight: 10 },
  { ar: 'المدينة المنورة', en: 'Madinah', lat: 24.4709, lng: 39.6122, weight: 9 },
  { ar: 'الدمام', en: 'Dammam', lat: 26.39, lng: 50.02, weight: 9 },
  { ar: 'بريدة', en: 'Buraydah', lat: 26.326, lng: 43.975, weight: 6 },
  { ar: 'تبوك', en: 'Tabuk', lat: 28.3835, lng: 36.5662, weight: 5 },
  { ar: 'أبها', en: 'Abha', lat: 18.2465, lng: 42.5117, weight: 5 },
  { ar: 'حائل', en: 'Hail', lat: 27.5114, lng: 41.7208, weight: 4 },
  { ar: 'نجران', en: 'Najran', lat: 17.5656, lng: 44.2289, weight: 3 },
  { ar: 'جازان', en: 'Jazan', lat: 16.92, lng: 42.62, weight: 3 },
] as const;
const CITY_SPREAD_DEGREES = 0.045;

/** Singular forms of BOOTSTRAP_CATEGORIES, in the same order. */
const ASSET_NAMES = [
  { ar: 'عمود إنارة', en: 'Light pole' },
  { ar: 'شجرة', en: 'Tree' },
  { ar: 'لوحة إرشادية', en: 'Sign' },
] as const;

/** Assets of each category per hundred, so that the dashboard shows realistic differences. */
const CATEGORY_SHARES = [47, 34, 19] as const;

/** 37 and 100 have no common factor: every 100 rows hold the exact shares, well mixed. */
function categoryOf(row: number): number {
  let left = (row * 37) % 100;
  return CATEGORY_SHARES.findIndex((share) => (left -= share) < 0);
}

const NOTES = {
  [AssetStatus.good]: ['بيانات تجريبية', 'Synthetic demo data'],
  [AssetStatus.needsMaintenance]: ['بيانات تجريبية: يحتاج إلى صيانة', 'Demo data: needs a visit'],
  [AssetStatus.outOfService]: ['بيانات تجريبية: خارج الخدمة', 'Demo data: out of service'],
} as const;

/** Mulberry32: small deterministic generator, so `--seed` always gives the same dataset. */
function createRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}

/**
 * Fixed id for a seeded row. Reset recomputes these ids, so it can only ever match rows that
 * the seed created, whatever happened to their other fields since.
 */
export function seedId(kind: 'asset' | 'user' | 'category', key: string | number): string {
  const hex = createHash('sha256').update(`geo-assets-seed:${kind}:${key}`).digest('hex');
  return [
    hex.slice(0, 8),
    hex.slice(8, 12),
    `4${hex.slice(13, 16)}`,
    `a${hex.slice(17, 20)}`,
    hex.slice(20, 32),
  ].join('-');
}

const round6 = (value: number) => Math.round(value * 1e6) / 1e6;

/** 70% good, 20% needs maintenance, 10% out of service, exact to the rounded totals. */
function statuses(count: number, random: () => number): AssetStatusType[] {
  const maintenance = Math.round(count * 0.2);
  const outOfService = Math.round(count * 0.1);
  const list = Array.from({ length: count }, (_, i): AssetStatusType => {
    if (i < maintenance) return AssetStatus.needsMaintenance;
    return i < maintenance + outOfService ? AssetStatus.outOfService : AssetStatus.good;
  });
  for (let i = count - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

export function buildDataset({
  count,
  seed,
  now,
  bounds,
}: {
  count: number;
  seed: number;
  now: Date;
  bounds: GeoBounds;
}): SeedAsset[] {
  if (!Number.isInteger(count) || count < MIN_ASSETS) {
    throw new Error(`count must be a whole number of at least ${MIN_ASSETS}`);
  }
  const random = createRandom(seed);
  const gaussian = () => Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random());
  const totalWeight = CITIES.reduce((sum, city) => sum + city.weight, 0);
  const pickCity = () => {
    let left = random() * totalWeight;
    return CITIES.find((city) => (left -= city.weight) < 0) ?? CITIES[0];
  };

  const statusOf = statuses(count, random);
  const firstNeighbour = count - DUPLICATE_PAIRS - OTHER_CATEGORY_NEIGHBOURS;
  const start = now.getTime() - 365 * DAY_MS;
  const assets: SeedAsset[] = [];
  const cities: (typeof CITIES)[number][] = [];

  for (let i = 0; i < count; i += 1) {
    // The last rows are placed 3-8 m from an earlier asset instead of at random.
    const original = i >= firstNeighbour ? assets[i - firstNeighbour] : undefined;
    const city = original ? cities[i - firstNeighbour] : pickCity();
    cities.push(city);
    let category = categoryOf(i);
    let lat = city.lat + gaussian() * CITY_SPREAD_DEGREES;
    let lng = city.lng + gaussian() * CITY_SPREAD_DEGREES;
    if (original) {
      const sameCategory = i - firstNeighbour < DUPLICATE_PAIRS;
      category = sameCategory
        ? original.category
        : (original.category + 1) % BOOTSTRAP_CATEGORIES.length;
      const metres = 3 + random() * 5;
      const angle = random() * 2 * Math.PI;
      lat = original.lat + (metres * Math.sin(angle)) / METRES_PER_DEGREE;
      lng =
        original.lng +
        (metres * Math.cos(angle)) / (METRES_PER_DEGREE * Math.cos((original.lat * Math.PI) / 180));
    }
    lat = round6(lat);
    lng = round6(lng);
    if (!isInsideKingdom({ lat, lng }, bounds)) {
      throw new Error(`Seed point ${lat},${lng} is outside the configured Kingdom bounds`);
    }

    const { ar, en } = ASSET_NAMES[category];
    const arabic = random() < 0.8;
    const name = arabic ? `${ar} ${i + 1} - ${city.ar}` : `${en} ${i + 1} - ${city.en}`;
    const status = statusOf[i];
    // Numbers are given out in order, so registration dates rise with them.
    const registeredAt = new Date(start + ((i + random()) / count) * 364 * DAY_MS);
    const changed = random() < 0.3;
    assets.push({
      id: seedId('asset', i),
      name,
      nameNorm: normaliseSearchText(name),
      category,
      status,
      lat,
      lng,
      notes: random() < 0.4 ? NOTES[status][arabic ? 0 : 1] : null,
      registeredAt,
      updatedAt: changed
        ? new Date(registeredAt.getTime() + random() * (now.getTime() - registeredAt.getTime()))
        : registeredAt,
    });
  }
  return assets;
}
