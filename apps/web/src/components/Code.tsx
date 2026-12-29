import type { ReactNode } from 'react';

/** Asset numbers, usernames and coordinates: always left to right, also inside Arabic text. */
export const Code = ({ children }: { children: ReactNode }) => <bdi dir="ltr">{children}</bdi>;

/** WGS84 with six decimals, as stored. */
export const formatPoint = ({ lat, lng }: { lat: number; lng: number }): string =>
  `${lat.toFixed(6)}, ${lng.toFixed(6)}`;
