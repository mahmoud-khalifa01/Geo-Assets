import { queryOptions } from '@tanstack/react-query';
import type {
  AssetCreate,
  AssetDto,
  AssetPageDto,
  AssetPatch,
  CategoryCreate,
  CategoryDto,
  CategoryPatch,
  ClientConfigDto,
  DashboardDto,
  MapResultDto,
  NearbyResultDto,
  UploadResponse,
  UserCreate,
  UserDto,
  UserPageDto,
  UserPatch,
} from '@geo-assets/shared';
import { request } from './client';

type Id = string;
export type SearchValues = Record<string, string | readonly string[] | undefined>;

/** `status=a&status=b`; empty values are left out. */
export function toSearch(values: SearchValues): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(values)) {
    for (const item of Array.isArray(value) ? value : [value]) {
      if (item) params.append(key, item as string);
    }
  }
  return params.toString();
}

const read = <T>(path: string) => ({
  queryFn: ({ signal }: { signal: AbortSignal }) => request<T>('GET', path, { signal }),
});

export const configQuery = queryOptions({
  queryKey: ['config'],
  staleTime: Infinity,
  ...read<ClientConfigDto>('/config'),
});

export const categoriesQuery = queryOptions({
  queryKey: ['categories'],
  ...read<CategoryDto[]>('/categories'),
});

/** Every query whose result changes when an asset is saved or archived. */
export const ASSETS_KEY = ['assets'] as const;

export const assetQuery = (id: Id) =>
  queryOptions({ queryKey: [...ASSETS_KEY, 'one', id], ...read<AssetDto>(`/assets/${id}`) });

/** Sorted by the server in the language of the user. */
export const ASSET_LIST_KEY = [...ASSETS_KEY, 'list'] as const;

export const assetListQuery = (search: string) =>
  queryOptions({
    queryKey: [...ASSET_LIST_KEY, search],
    ...read<AssetPageDto>(`/assets?${search}`),
  });

/** For a map marker, which only knows its number. Null when the asset has been archived. */
export const assetByNumberQuery = (number: string) =>
  queryOptions({
    ...assetListQuery(toSearch({ q: number })),
    // The search also finds an asset that has this number in its name.
    select: ({ items }) => items.find((asset) => asset.number === number) ?? null,
  });

export const mapAssetsQuery = (search: string) =>
  queryOptions({
    queryKey: [...ASSETS_KEY, 'map', search],
    ...read<MapResultDto>(`/map/assets?${search}`),
  });

export const nearbyQuery = (values: {
  lat: number;
  lng: number;
  categoryId: Id;
  excludeId?: Id;
}) => {
  const search = toSearch({ ...values, lat: String(values.lat), lng: String(values.lng) });
  return queryOptions({
    queryKey: [...ASSETS_KEY, 'nearby', search],
    // Saving waits for it, so without a connection it has to fail at once.
    networkMode: 'always',
    retry: false,
    ...read<NearbyResultDto>(`/assets/nearby?${search}`),
  });
};

/** Always loaded again when the screen opens (FEAT-016.AC5). */
export const dashboardQuery = queryOptions({
  queryKey: [...ASSETS_KEY, 'dashboard'],
  staleTime: 0,
  gcTime: 0,
  ...read<DashboardDto>('/dashboard'),
});

export const USERS_KEY = ['users'] as const;
export const usersQuery = (search: string) =>
  queryOptions({ queryKey: [...USERS_KEY, search], ...read<UserPageDto>(`/users?${search}`) });

/** `version` makes the address new after an edit, so a replaced photo is not shown again. */
export const imageUrl = (asset: AssetDto, size: 'full' | 'thumb') =>
  `/api/v1/assets/${asset.id}/image?size=${size}&v=${asset.version}`;

export const assetsApi = {
  create: (body: AssetCreate) => request<AssetDto>('POST', '/assets', { body }),
  update: (id: Id, body: AssetPatch) => request<AssetDto>('PATCH', `/assets/${id}`, { body }),
  archive: (id: Id) => request<void>('DELETE', `/assets/${id}`),
  uploadImage: (file: File) => {
    const body = new FormData();
    body.append('file', file);
    return request<UploadResponse>('POST', '/uploads/images', { body });
  },
};

export const categoriesApi = {
  create: (body: CategoryCreate) => request<CategoryDto>('POST', '/categories', { body }),
  update: (id: Id, body: CategoryPatch) =>
    request<CategoryDto>('PATCH', `/categories/${id}`, { body }),
  remove: (id: Id) => request<void>('DELETE', `/categories/${id}`),
};

export const usersApi = {
  create: (body: UserCreate) => request<UserDto>('POST', '/users', { body }),
  update: (id: Id, body: UserPatch) => request<UserDto>('PATCH', `/users/${id}`, { body }),
  resetPassword: (id: Id, password: string) =>
    request<void>('POST', `/users/${id}/password`, { body: { password } }),
};
