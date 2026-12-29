export interface GeoBounds {
  minLat: number;
  maxLat: number;
  minLng: number;
  maxLng: number;
}

/** Inclusive on every side; the API and the location picker share this rule (RULE-010). */
export function isInsideBounds({ lat, lng }: { lat: number; lng: number }, b: GeoBounds): boolean {
  return lat >= b.minLat && lat <= b.maxLat && lng >= b.minLng && lng <= b.maxLng;
}
