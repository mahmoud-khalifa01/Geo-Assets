import type { Clock } from '../clock.js';

const WINDOW_MS = 60_000;

/**
 * Fixed one-minute window per key, kept in memory: the POC runs a single API process.
 * Returns 0 when the request is allowed, otherwise the seconds until the window ends.
 */
export class RateLimiter {
  private readonly windows = new Map<string, { count: number; endsAt: number }>();

  constructor(
    private readonly limit: number,
    private readonly now: Clock
  ) {}

  hit(key: string): number {
    const now = this.now().getTime();
    for (const [other, { endsAt }] of this.windows) {
      // Insertion order is also expiry order, so stop at the first live window.
      if (endsAt > now) break;
      this.windows.delete(other);
    }
    const window = this.windows.get(key) ?? { count: 0, endsAt: now + WINDOW_MS };
    window.count += 1;
    this.windows.set(key, window);
    return window.count <= this.limit ? 0 : Math.ceil((window.endsAt - now) / 1000);
  }
}
