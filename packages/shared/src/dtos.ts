import type { AssetStatus, MapProvider, RecordState, UserRole } from './enums.js';
import type { GeoBounds } from './geo.js';

/** Response bodies of the contract (openapi.yaml), as both the API and the web app see them. */

export interface Page<T> {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface CategoryRefDto {
  id: string;
  nameAr: string;
  nameEn: string;
  state: RecordState;
}

export interface CategoryDto extends CategoryRefDto {
  /** Archived assets included, so a non-zero count blocks deletion. */
  assetCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface AssetDto {
  id: string;
  number: string;
  name: string;
  category: CategoryRefDto;
  status: AssetStatus;
  location: { lat: number; lng: number };
  notes: string | null;
  hasImage: boolean;
  registeredAt: string;
  version: number;
  createdAt: string;
  /** Name of the person, not the username. */
  createdBy: string;
  updatedAt: string;
  updatedBy: string;
}
export type AssetPageDto = Page<AssetDto>;

export interface UserDto {
  id: string;
  name: string;
  username: string;
  role: UserRole;
  state: RecordState;
  lastSignInAt: string | null;
  createdAt: string;
  updatedAt: string;
}
export type UserPageDto = Page<UserDto>;

/**
 * `[number, lng, lat, statusIndex, categoryIndex]`, kept short because there may be 50,000.
 * `number` is the counter of the asset number; `assetNumber` writes it out (CR-007).
 */
export type MapPoint = [number, number, number, number, number];

export interface MapResultDto {
  count: number;
  statusOrder: AssetStatus[];
  categories: CategoryRefDto[];
  points: MapPoint[];
}

export interface NearbyAssetDto {
  id: string;
  number: string;
  name: string;
  categoryId: string;
  status: AssetStatus;
  location: { lat: number; lng: number };
  distanceMeters: number;
}

export interface NearbyResultDto {
  radiusMeters: number;
  count: number;
  more: boolean;
  items: NearbyAssetDto[];
}

export interface DashboardDto {
  total: number;
  byStatus: Record<AssetStatus, number>;
  byCategory: {
    categoryId: string;
    nameAr: string;
    nameEn: string;
    state: RecordState;
    count: number;
  }[];
  generatedAt: string;
}

export interface ClientConfigDto {
  nearbyRadiusMeters: number;
  nameMaxLength: number;
  notesMaxLength: number;
  imageMaxBytes: number;
  kingdomBounds: GeoBounds;
  map: {
    provider: MapProvider;
    styleUrl: string;
    attribution: string;
  };
}
