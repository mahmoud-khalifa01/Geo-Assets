import { describe, expect, it } from 'vitest';
import { isInsideKingdom } from '../geo.js';

const BOUNDS = { minLat: 16, maxLat: 32.5, minLng: 34.5, maxLng: 56 };

describe('TC-069 TC-141 TC-142 isInsideKingdom', () => {
  it.each([
    ['Riyadh', 24.7136, 46.6753],
    ['Al Khafji', 28.4342, 48.4989],
    ['Al Batha', 24.2167, 51.45],
    ['Haql', 29.2889, 34.9386],
    ['Al Hadithah', 31.44, 37.15],
    ['Najran', 17.4917, 44.1322],
    ['Sharurah', 17.485, 47.114],
    ['Jeddah corniche', 21.6028, 39.105],
    ['Jazan port', 16.8894, 42.5411],
    ['Farasan island', 16.7029, 42.1185],
    ['Tarout island', 26.5706, 50.0403],
  ])('accepts %s', (_place, lat, lng) => {
    expect(isInsideKingdom({ lat, lng }, BOUNDS)).toBe(true);
  });

  it.each([
    ['Kuwait City', 29.3759, 47.9774],
    ['An Nuwaisib, Kuwait', 28.57, 48.39],
    ['Doha', 25.2854, 51.531],
    ['Manama', 26.2285, 50.586],
    ['Abu Dhabi', 24.4539, 54.3773],
    ['Amman', 31.9539, 35.9106],
    ['Aqaba', 29.532, 35.0063],
    ["Sa'dah, Yemen", 16.94, 43.7639],
    ['the open Red Sea', 21, 38],
    ['the open Gulf', 27, 51],
    ['Tiran island', 27.95, 34.56],
    ['Sanafir island', 27.94, 34.68],
    ['Cairo', 30.0444, 31.2357],
    ['London', 51.5074, -0.1278],
  ])('refuses %s', (_place, lat, lng) => {
    expect(isInsideKingdom({ lat, lng }, BOUNDS)).toBe(false);
  });

  it('lets the settings narrow the area, limits included', () => {
    const narrow = { minLat: 24, maxLat: 25, minLng: 46, maxLng: 47 };
    expect(isInsideKingdom({ lat: 24, lng: 46 }, narrow)).toBe(true);
    expect(isInsideKingdom({ lat: 25, lng: 47 }, narrow)).toBe(true);
    expect(isInsideKingdom({ lat: 25.000001, lng: 46.5 }, narrow)).toBe(false);
    expect(isInsideKingdom({ lat: 21.6, lng: 39.2 }, narrow)).toBe(false);
  });
});
