import { KINGDOM_RINGS } from './kingdom-border.js';

export interface GeoBounds {
  minLat: number;
  maxLat: number;
  minLng: number;
  maxLng: number;
}

const rings = KINGDOM_RINGS.map((ring) =>
  ring.split(' ').map((point) => point.split(',').map(Number) as [number, number])
);

/** Counts how often a line going east from the point crosses the outline: odd means inside. */
function isInsideBorder(lat: number, lng: number): boolean {
  let inside = false;
  for (const ring of rings) {
    let [previousLng, previousLat] = ring[ring.length - 1];
    for (const [nextLng, nextLat] of ring) {
      if (
        nextLat > lat !== previousLat > lat &&
        lng < ((previousLng - nextLng) * (lat - nextLat)) / (previousLat - nextLat) + nextLng
      ) {
        inside = !inside;
      }
      [previousLng, previousLat] = [nextLng, nextLat];
    }
  }
  return inside;
}

/**
 * The API and the location picker share this rule (RULE-010). The configured bounds are inclusive
 * and can only narrow the area further.
 */
export function isInsideKingdom({ lat, lng }: { lat: number; lng: number }, b: GeoBounds): boolean {
  return (
    lat >= b.minLat &&
    lat <= b.maxLat &&
    lng >= b.minLng &&
    lng <= b.maxLng &&
    isInsideBorder(lat, lng)
  );
}
