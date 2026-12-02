// Sunny Patch — every number that tunes the garden lives here.
// One clear job: constants, crop definitions and the season calendar.

export const VIEW_WIDTH = 1280;
export const VIEW_HEIGHT = 720;

export const GRID_COLS = 4;
export const GRID_ROWS = 3;
export const BED_COUNT = GRID_COLS * GRID_ROWS;

// Garden bed area on the canvas. Beds end at y=492 (outer edge 496) so the
// hint line (baseline 518) and the bottom toolbar (532-696) sit in clear
// space with a 24px margin to the 720px bottom edge — nothing is clipped.
export const GARDEN = { x: 96, y: 112, cellW: 272, cellH: 120, gapX: 10, gapY: 10 };

export const DAYS_PER_SEASON = 10;
export const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];
export const TOTAL_DAYS = DAYS_PER_SEASON * SEASONS.length;

// Soil moisture: watering fills a bed to full; each night it dries by this much.
// A plant only grows overnight when its bed still holds some moisture.
export const MOISTURE_FULL = 100;
export const MOISTURE_DRY_PER_NIGHT = 55;
export const MOISTURE_WATERED_GROWTH = 1;

// Crops: name, days to ripen, seed price, sale price, seed colour, leaf colour,
// fruit colour and the emoji-free glyph drawn on the seed card.
// growthDays is the number of watered nights needed to reach "ready".
export const CROPS = [
  {
    id: 'lettuce',
    name: 'Lettuce',
    key: '1',
    seedPrice: 2,
    sellPrice: 6,
    growthDays: 2,
    seedColour: '#7fb069',
    leafColour: '#8fce62',
    fruitColour: '#b7e39a',
    startSeeds: 3,
  },
  {
    id: 'carrot',
    name: 'Carrot',
    key: '2',
    seedPrice: 4,
    sellPrice: 12,
    growthDays: 3,
    seedColour: '#e07a2f',
    leafColour: '#4e9a51',
    fruitColour: '#ff8c42',
    startSeeds: 2,
  },
  {
    id: 'tomato',
    name: 'Tomato',
    key: '3',
    seedPrice: 6,
    sellPrice: 18,
    growthDays: 4,
    seedColour: '#c94f43',
    leafColour: '#3f7d44',
    fruitColour: '#e63946',
    startSeeds: 1,
  },
  {
    id: 'pumpkin',
    name: 'Pumpkin',
    key: '4',
    seedPrice: 10,
    sellPrice: 40,
    growthDays: 6,
    seedColour: '#e08a1e',
    leafColour: '#2e6b34',
    fruitColour: '#f48c06',
    startSeeds: 0,
  },
];

// The season's bonus crop: it ripens one watered night sooner and sells for double.
// This is the real choice: plant the bonus crop now, or plant what is fast and cheap.
export const SEASON_BONUS = {
  Spring: 'lettuce',
  Summer: 'tomato',
  Autumn: 'pumpkin',
  Winter: 'carrot',
};

export const START_COINS = 30;

// Growth stages shown on a bed, in order. A crop's stage is its watered-night
// count mapped onto these three visible steps.
export const STAGES = ['sprout', 'growing', 'ready'];

export const TOOL_SEED = 'seed';
export const TOOL_WATER = 'water';
export const TOOL_HARVEST = 'harvest';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSE = 'pause';
export const SCREEN_SUMMARY = 'summary';
