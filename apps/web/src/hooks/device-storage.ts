/** Small per-device choices. Storage may be blocked, so a choice then lasts for the visit only. */
export function readDevice(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function saveDevice(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Nothing to do: the current page keeps the choice in memory.
  }
}
