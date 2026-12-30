import { sql } from 'kysely';
import {
  AssetStatus,
  normaliseSearchText,
  type AssetFilter,
  type AssetPageDto,
  type AssetQuery,
  type AssetSortField,
  type DashboardDto,
  type LanguageType,
  type MapPoint,
  type MapResultDto,
  type NearbyQuery,
  type NearbyResultDto,
} from '@geo-assets/shared';
import type { Clock } from '../clock.js';
import type { Db } from '../db/database.js';
import { containsPattern } from '../db/query-helpers.js';
import type { SettingsStore } from '../settings/settings.js';
import { DTO_COLUMNS, toAsset } from './asset-service.js';

/** Also the sort order of the `asset_status` enum. */
const STATUS_ORDER = [AssetStatus.good, AssetStatus.needsMaintenance, AssetStatus.outOfService];
const NEARBY_LIMIT = 10;
/** One millimetre, so that rounding cannot hide an asset at exactly the radius (RULE-015). */
const DISTANCE_TOLERANCE_M = 0.001;

const startOfDayInRiyadh = (date: string) => new Date(`${date}T00:00:00+03:00`);
const startOfNextDayInRiyadh = (date: string) =>
  new Date(startOfDayInRiyadh(date).getTime() + 24 * 60 * 60 * 1000);

/** Active assets matching the criteria (all combined with AND). List and map both start here. */
function filteredAssets(
  db: Db,
  { q, categoryId, status, registeredFrom, registeredTo }: AssetFilter
) {
  let query = db
    .selectFrom('assets_visible as a')
    .innerJoin('categories as c', 'c.id', 'a.category_id');
  if (q) {
    const name = normaliseSearchText(q);
    query = query.where((eb) =>
      eb.or([
        eb('a.number', 'ilike', containsPattern(q)),
        // Text made only of diacritics normalises to nothing, which would match every name.
        ...(name ? [eb('a.name_norm', 'like', containsPattern(name))] : []),
      ])
    );
  }
  if (categoryId?.length) query = query.where('a.category_id', 'in', categoryId);
  if (status?.length) query = query.where('a.status', 'in', status);
  if (registeredFrom) {
    query = query.where('a.registered_at', '>=', startOfDayInRiyadh(registeredFrom));
  }
  if (registeredTo) {
    query = query.where('a.registered_at', '<', startOfNextDayInRiyadh(registeredTo));
  }
  return query;
}

/** Read-only queries over active assets: list, map, nearby check and dashboard. */
export class AssetReads {
  constructor(
    private readonly db: Db,
    private readonly settings: SettingsStore,
    private readonly now: Clock
  ) {}

  async list(
    { sort, page, pageSize, ...filter }: AssetQuery,
    lang: LanguageType
  ): Promise<AssetPageDto> {
    const columns = {
      registeredAt: 'a.registered_at',
      number: 'a.number',
      name: 'a.name_norm',
      category: lang === 'ar' ? 'c.name_ar' : 'c.name_en',
      status: 'a.status',
    } as const satisfies Record<AssetSortField, string>;
    const [field, direction] = sort.split('_') as [AssetSortField, 'asc' | 'desc'];
    const query = filteredAssets(this.db, filter);

    const [rows, { total }] = await Promise.all([
      query
        .select(DTO_COLUMNS)
        .orderBy(columns[field], direction)
        // Unique, so that equal values never move between pages.
        .orderBy('a.number', direction)
        .limit(pageSize)
        .offset((page - 1) * pageSize)
        .execute(),
      query
        .select((eb) => eb.cast<number>(eb.fn.countAll(), 'integer').as('total'))
        .executeTakeFirstOrThrow(),
    ]);
    return {
      items: rows.map(toAsset),
      page,
      pageSize,
      total,
      totalPages: Math.ceil(total / pageSize),
    };
  }

  async map(filter: AssetFilter): Promise<MapResultDto> {
    const rows = await filteredAssets(this.db, filter)
      .select([
        sql<number>`substr(a.number, 4)::int`.as('number'),
        'a.status',
        'c.id as categoryId',
        'c.name_ar as nameAr',
        'c.name_en as nameEn',
        'c.state',
        sql<number>`round(ST_X(a.location::geometry)::numeric, 6)::float8`.as('lng'),
        sql<number>`round(ST_Y(a.location::geometry)::numeric, 6)::float8`.as('lat'),
      ])
      .orderBy('a.number')
      .execute();

    const byId = new Map(
      rows.map(({ categoryId: id, nameAr, nameEn, state }) => [id, { id, nameAr, nameEn, state }])
    );
    const categories = [...byId.values()].sort((a, b) => (a.id < b.id ? -1 : 1));
    const categoryIndex = new Map(categories.map(({ id }, index) => [id, index]));
    const points = rows.map((row): MapPoint => [
      row.number,
      row.lng,
      row.lat,
      STATUS_ORDER.indexOf(row.status),
      categoryIndex.get(row.categoryId) ?? 0,
    ]);
    return { count: points.length, statusOrder: STATUS_ORDER, categories, points };
  }

  /** Active assets of the same category within the configured radius, nearest first (RULE-011). */
  async nearby({ lat, lng, categoryId, excludeId }: NearbyQuery): Promise<NearbyResultDto> {
    const { nearbyRadiusMeters } = await this.settings.get();
    const point = sql`ST_SetSRID(ST_MakePoint(${lng}, ${lat}), 4326)::geography`;
    let query = this.db
      .selectFrom('assets_visible as a')
      .select([
        'a.id',
        'a.number',
        'a.name',
        'a.category_id as categoryId',
        'a.status',
        sql<number>`round(ST_Y(a.location::geometry)::numeric, 6)::float8`.as('lat'),
        sql<number>`round(ST_X(a.location::geometry)::numeric, 6)::float8`.as('lng'),
        sql<number>`ST_Distance(a.location, ${point})`.as('distanceMeters'),
      ])
      .where('a.category_id', '=', categoryId)
      .where(
        sql<boolean>`ST_DWithin(a.location, ${point}, ${nearbyRadiusMeters + DISTANCE_TOLERANCE_M})`
      )
      .orderBy('distanceMeters')
      .orderBy('a.id')
      .limit(NEARBY_LIMIT + 1);
    if (excludeId) query = query.where('a.id', '<>', excludeId);

    const rows = await query.execute();
    const items = rows.slice(0, NEARBY_LIMIT).map(({ lat, lng, ...asset }) => ({
      ...asset,
      location: { lat, lng },
    }));
    return {
      radiusMeters: nearbyRadiusMeters,
      count: items.length,
      more: rows.length > NEARBY_LIMIT,
      items,
    };
  }

  /** One statement gives every count, so the totals always agree with each other. */
  async dashboard(): Promise<DashboardDto> {
    const count = (status: string) =>
      sql<number>`(count(a.id) filter (where a.status = ${status}))::int`;
    const rows = await this.db
      .selectFrom('categories as c')
      .leftJoin('assets_visible as a', 'a.category_id', 'c.id')
      .select([
        'c.id as categoryId',
        'c.name_ar as nameAr',
        'c.name_en as nameEn',
        'c.state',
        sql<number>`count(a.id)::int`.as('count'),
        count('good').as('good'),
        count('needs_maintenance').as('needsMaintenance'),
        count('out_of_service').as('outOfService'),
      ])
      .groupBy('c.id')
      .having((eb) => eb.or([eb('c.state', '=', 'active'), eb(eb.fn.count('a.id'), '>', 0)]))
      .orderBy('count', 'desc')
      .orderBy('c.id')
      .execute();

    const sum = (key: 'count' | 'good' | 'needsMaintenance' | 'outOfService') =>
      rows.reduce((total, row) => total + row[key], 0);
    return {
      total: sum('count'),
      byStatus: {
        good: sum('good'),
        needs_maintenance: sum('needsMaintenance'),
        out_of_service: sum('outOfService'),
      },
      byCategory: rows.map(({ categoryId, nameAr, nameEn, state, count }) => ({
        categoryId,
        nameAr,
        nameEn,
        state,
        count,
      })),
      generatedAt: this.now().toISOString(),
    };
  }
}
