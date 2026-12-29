import type { ComponentProps } from 'react';
import type LocationPicker from '../features/map/LocationPicker';

export const INSIDE = { lat: 24.7136, lng: 46.6753 };
export const OUTSIDE = { lat: 48.85, lng: 2.35 };

/** Stands in for a click on the map. */
export default function FakeLocationPicker({ onChange }: ComponentProps<typeof LocationPicker>) {
  return (
    <>
      <button type="button" onClick={() => onChange(INSIDE)}>
        inside
      </button>
      <button type="button" onClick={() => onChange(OUTSIDE)}>
        outside
      </button>
    </>
  );
}
