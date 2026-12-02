// Sunny Patch — the garden's state and rules. One clear job: the world.
// No drawing here, no sound here: just beds, crops, moisture, coins and days.

import {
  BED_COUNT,
  CROPS,
  DAYS_PER_SEASON,
  MOISTURE_DRY_PER_NIGHT,
  MOISTURE_FULL,
  MOISTURE_WATERED_GROWTH,
  SEASON_BONUS,
  SEASONS,
  START_COINS,
  TOOL_SEED,
  TOOL_WATER,
  TOTAL_DAYS,
} from './config.js';

export const EVENT_NONE = 0;
export const EVENT_PLANTED = 1;
export const EVENT_WATERED = 2;
export const EVENT_HARVESTED = 4;
export const EVENT_BOUGHT = 8;
export const EVENT_DAY_ENDED = 16;
export const EVENT_SEASON_OVER = 32;

/** Find a crop definition by its id. */
export function cropById(id) {
  return CROPS.find((crop) => crop.id === id);
}

/** The season name for a 1-based day number. */
export function seasonOf(day) {
  return SEASONS[Math.floor((day - 1) / DAYS_PER_SEASON) % SEASONS.length];
}

/** The day within its season, 1-based. */
export function dayInSeason(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}

/** The season's bonus crop id. */
export function bonusCropOf(day) {
  return SEASON_BONUS[seasonOf(day)];
}

/** How many watered nights a crop needs before it is ready, this season. */
export function growthNeeded(crop, day) {
  const needed = crop.growthDays - (crop.id === bonusCropOf(day) ? 1 : 0);
  return Math.max(needed, 1);
}

/** What a crop sells for, this season (the bonus crop pays double). */
export function sellPriceOf(crop, day) {
  return crop.sellPrice * (crop.id === bonusCropOf(day) ? 2 : 1);
}

/** A fresh bed: empty soil, dry. */
function freshBed() {
  return { cropId: null, growth: 0, moisture: 0, justWatered: 0, justPlanted: 0, justHarvested: 0 };
}

/** A fresh game state. */
export function freshState() {
  const seeds = {};
  const harvest = {};
  for (const crop of CROPS) {
    seeds[crop.id] = crop.startSeeds;
    harvest[crop.id] = 0;
  }
  return {
    day: 1,
    coins: START_COINS,
    coinsEarned: 0,
    totalHarvested: 0,
    beds: Array.from({ length: BED_COUNT }, freshBed),
    seeds,
    harvest,
    selectedCropId: 'lettuce',
    tool: TOOL_SEED,
    lastSummary: null,
  };
}

/** Visible growth stage of a bed: 0 sprout, 1 growing, 2 ready. */
export function bedStage(state, bed) {
  if (bed.cropId === null) return -1;
  const crop = cropById(bed.cropId);
  const needed = growthNeeded(crop, state.day);
  if (bed.growth >= needed) return 2;
  if (bed.growth >= Math.ceil(needed / 2)) return 1;
  return 0;
}

/** True when the bed holds a crop that is ready to pick. */
export function bedIsReady(state, bed) {
  return bed.cropId !== null && bedStage(state, bed) === 2;
}

/**
 * Plant the selected seed in a bed. Returns an event mask; 0 when nothing happened
 * (bed occupied, no seed of that kind, or the tool is not a seed).
 */
export function plantSeed(state, bedIndex) {
  const bed = state.beds[bedIndex];
  if (bed === null || bed === undefined || bed.cropId !== null) return EVENT_NONE;
  if (state.tool !== TOOL_SEED) return EVENT_NONE;
  const cropId = state.selectedCropId;
  if (state.seeds[cropId] <= 0) return EVENT_NONE;
  state.seeds[cropId] -= 1;
  bed.cropId = cropId;
  bed.growth = 0;
  bed.justPlanted = 1;
  return EVENT_PLANTED;
}

/** Water a bed: fill its moisture. Returns an event mask. */
export function waterBed(state, bedIndex) {
  const bed = state.beds[bedIndex];
  if (bed === null || bed === undefined) return EVENT_NONE;
  if (state.tool !== TOOL_WATER) return EVENT_NONE;
  if (bed.moisture >= MOISTURE_FULL) return EVENT_NONE;
  bed.moisture = MOISTURE_FULL;
  bed.justWatered = 1;
  return EVENT_WATERED;
}

/**
 * Harvest a ready crop: it goes into the harvest basket and sells at once.
 * Returns { event, coins } so the caller can pop the number and chime.
 */
export function harvestBed(state, bedIndex) {
  const bed = state.beds[bedIndex];
  if (bed === null || bed === undefined || bed.cropId === null) return { event: EVENT_NONE, coins: 0 };
  // A ready crop is picked by any click on its bed: harvesting always wins over
  // the other tools, so a ripe crop is never watered or planted over by mistake.
  if (!bedIsReady(state, bed)) return { event: EVENT_NONE, coins: 0 };
  const crop = cropById(bed.cropId);
  const coins = sellPriceOf(crop, state.day);
  state.coins += coins;
  state.coinsEarned += coins;
  state.harvest[crop.id] += 1;
  state.totalHarvested += 1;
  bed.cropId = null;
  bed.growth = 0;
  bed.justHarvested = 1;
  return { event: EVENT_HARVESTED, coins };
}

/** Buy one seed of a crop when the player can afford it. */
export function buySeed(state, cropId) {
  const crop = cropById(cropId);
  if (crop === undefined) return EVENT_NONE;
  if (state.coins < crop.seedPrice) return EVENT_NONE;
  state.coins -= crop.seedPrice;
  state.seeds[cropId] += 1;
  return EVENT_BOUGHT;
}

/**
 * End the day: every watered bed grows, every bed dries, the calendar moves on.
 * Returns an event mask plus an overnight summary for the toast line.
 */
export function endDay(state) {
  let grew = 0;
  let thirsty = 0;
  let ready = 0;
  for (const bed of state.beds) {
    bed.justWatered = 0;
    bed.justPlanted = 0;
    bed.justHarvested = 0;
    if (bed.cropId === null) {
      bed.moisture = Math.max(0, bed.moisture - MOISTURE_DRY_PER_NIGHT);
      continue;
    }
    const wasReady = bedIsReady(state, bed);
    if (bed.moisture > 0) {
      bed.growth += MOISTURE_WATERED_GROWTH;
      grew += 1;
    } else {
      thirsty += 1;
    }
    bed.moisture = Math.max(0, bed.moisture - MOISTURE_DRY_PER_NIGHT);
    if (!wasReady && bedIsReady(state, bed)) ready += 1;
  }
  const seasonOver = state.day >= TOTAL_DAYS;
  if (!seasonOver) state.day += 1;
  const summary = { grew, thirsty, ready, seasonOver, day: state.day };
  state.lastSummary = summary;
  return { event: seasonOver ? EVENT_DAY_ENDED | EVENT_SEASON_OVER : EVENT_DAY_ENDED, summary };
}
