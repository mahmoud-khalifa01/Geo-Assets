import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, beforeEach, vi } from 'vitest';
import { setScreen } from './__tests__/screen-size';

// jsdom has no WebGL. The map itself is covered by the Playwright tests.
vi.mock('./features/map/BaseMap', () => ({ default: () => null }));
vi.mock('maplibre-gl', () => ({ LngLatBounds: class {} }));
vi.mock('./features/map/LocationPicker', () => import('./__tests__/fake-location-picker'));
vi.mock('./features/map/PointMap', () => ({ default: () => null }));

// jsdom has neither; Radix menus and toasts call them.
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
};
Element.prototype.scrollIntoView ??= () => {};
Element.prototype.hasPointerCapture ??= () => false;

beforeEach(() => setScreen(1280));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  localStorage.clear();
});
