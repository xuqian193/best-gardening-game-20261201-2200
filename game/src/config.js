// Sunpatch Hollow — configuration: crops, seasons, prices, layout.
// Every number here is the game's own balance; keep them self-consistent:
// seed price < sell price, longer crops pay more per day, in-season bonus +50%.
export const W = 1280;
export const H = 720;

export const CROPS = [
  { id: 'radish',    name: 'Radish',    days: 2, seedPrice: 3,  sell: 8,  leaf: '#3f9e4d', fruit: '#e14b5a', desc: 'Quick cash' },
  { id: 'lettuce',   name: 'Lettuce',   days: 3, seedPrice: 4,  sell: 12, leaf: '#7cc24a', fruit: '#a8d94e', desc: 'Crisp leaves' },
  { id: 'carrot',    name: 'Carrot',    days: 4, seedPrice: 6,  sell: 18, leaf: '#4da34a', fruit: '#f08a1d', desc: 'Sweet roots' },
  { id: 'tomato',    name: 'Tomato',    days: 5, seedPrice: 9,  sell: 28, leaf: '#3d8f3a', fruit: '#e23b2e', desc: 'Sun-ripened' },
  { id: 'sunflower', name: 'Sunflower', days: 6, seedPrice: 12, sell: 40, leaf: '#4a9e3f', fruit: '#f7c948', desc: 'Tall & golden' },
  { id: 'pumpkin',   name: 'Pumpkin',   days: 7, seedPrice: 18, sell: 60, leaf: '#3e8f3e', fruit: '#ef7d1a', desc: 'Big reward' },
];
export const CROP_BY_ID = Object.fromEntries(CROPS.map((c) => [c.id, c]));
export const STAGE_NAMES = ['Seed', 'Sprout', 'Young plant', 'Mature'];

export const SEASONS = [
  { id: 'spring', name: 'Spring', icon: '🌱', color: '#7cc24a', inSeason: ['radish', 'lettuce'] },
  { id: 'summer', name: 'Summer', icon: '☀️', color: '#f7c948', inSeason: ['tomato', 'sunflower'] },
  { id: 'autumn', name: 'Autumn', icon: '🍂', color: '#e07b2e', inSeason: ['pumpkin', 'carrot'] },
  { id: 'winter', name: 'Winter', icon: '❄️', color: '#9cc8e8', inSeason: ['carrot', 'lettuce'] },
];
export const DAYS_PER_SEASON = 7;
export const DAYS_PER_YEAR = 28;
export const SEASON_BONUS = 0.5; // +50% sell price in season
export const WEATHERS = [
  { id: 'sunny',  icon: '☀️', label: 'Sunny',  dry: 40 },
  { id: 'cloudy', icon: '⛅', label: 'Cloudy', dry: 20 },
  { id: 'rainy',  icon: '🌧️', label: 'Rainy', dry: 0 },
];

export const START_COINS = 60;
export const START_SEEDS = { radish: 4, lettuce: 3, carrot: 2, tomato: 2, sunflower: 1, pumpkin: 1 };
export const WEED_CHANCE = 0.10;   // per planted plot per day
export const WILT_CHANCE = 0.25;   // per bone-dry plot per day
export const ROWS = 4;
export const COLS = 6;

// Shared layout: render, input and main all read these numbers.
export const LAYOUT = {
  topBar: { x: 0, y: 0, w: 1280, h: 72 },
  garden: { x: 56, y: 96, cellW: 108, cellH: 92, gapX: 8, gapY: 8 },
  rightPanel: { x: 792, y: 96, w: 432, h: 392 },
  bottomBar: { x: 24, y: 508, w: 1232, h: 196 },
  endDayBtn: { x: 792, y: 424, w: 432, h: 64 },
};
export function plotRect(row, col) {
  const g = LAYOUT.garden;
  return { x: g.x + col * (g.cellW + g.gapX), y: g.y + row * (g.cellH + g.gapY), w: g.cellW, h: g.cellH };
}
export function seasonOf(day) { // day is 1-based across the year
  return SEASONS[Math.floor(((day - 1) % DAYS_PER_YEAR) / DAYS_PER_SEASON)];
}
export function dayInSeason(day) { return ((day - 1) % DAYS_PER_SEASON) + 1; }
export function effectiveDays(crop, season) {
  if (season.inSeason.includes(crop.id)) return Math.max(1, crop.days - 1);
  return crop.days + 1; // off-season grows one day slower
}
export function sellPrice(crop, season) {
  return season.inSeason.includes(crop.id) ? Math.round(crop.sell * (1 + SEASON_BONUS)) : crop.sell;
}
