// Sunny Patch — the screenshot scenes behind ?shot=cover|action|harvest|title.
// Each one plays the real rules forward from a fresh year with a fixed script
// (plant, water, end the day), so the frame is what a real game looks like and
// the same seed always gives the same frame. No autopilot: the script is the play.

import { SCREEN_PLAY, SCREEN_TITLE, TOOL_HARVEST, TOOL_SEED, TOOL_WATER } from './config.js';
import { bedRect } from './render.js';
import { buySeed, endDay, freshState, harvestBed, plantSeed, waterBed } from './world.js';

/** Plant a crop in a bed, buying a seed first when the pouch is empty. */
function plantAt(game, index, cropId) {
  const state = game.state;
  state.tool = TOOL_SEED;
  state.selectedCropId = cropId;
  if (state.seeds[cropId] <= 0) buySeed(state, cropId);
  plantSeed(state, index);
}

/** Water one bed. */
function waterAt(game, index) {
  game.state.tool = TOOL_WATER;
  waterBed(game.state, index);
}

/** Water every bed that holds a crop. */
function waterAll(game) {
  for (let i = 0; i < game.state.beds.length; i += 1) {
    if (game.state.beds[i].cropId !== null) waterAt(game, i);
  }
}

/** End the day and set a toast line like the real game does. */
function sleep(game) {
  const { summary } = endDay(game.state);
  const parts = [];
  if (summary.grew > 0) parts.push(`${summary.grew} crops grew overnight`);
  if (summary.ready > 0) parts.push(`${summary.ready} ready to pick`);
  game.toast = { text: parts.join(' · '), life: 240 };
}

/** Park the mouse over a bed so the watering can shows in the frame. */
function hoverBed(game, index) {
  const r = bedRect(index);
  game.input.mouseX = r.x + r.w / 2;
  game.input.mouseY = r.y + r.h / 2;
}

/** The cover: a mid-game Spring garden at several growth stages, can in hand. */
function stageCover(game) {
  plantAt(game, 0, 'lettuce');
  plantAt(game, 1, 'lettuce');
  plantAt(game, 2, 'carrot');
  plantAt(game, 3, 'tomato');
  plantAt(game, 4, 'pumpkin');
  waterAll(game);
  sleep(game);
  plantAt(game, 5, 'lettuce');
  waterAll(game);
  sleep(game);
  waterAll(game);
  sleep(game);
  // One fresh sprout for the earliest stage, planted this morning.
  plantAt(game, 6, 'lettuce');
  waterAt(game, 6);
  game.state.tool = TOOL_WATER;
  hoverBed(game, 7);
  game.pops.push({ x: 640, y: 200, text: '💧 watered', colour: '#2f7fb8', life: 60, maxLife: 60 });
  return { screen: SCREEN_PLAY, time: 1200 };
}

/** Watering in progress: beds freshly watered, the can over the next bed. */
function stageAction(game) {
  plantAt(game, 0, 'lettuce');
  plantAt(game, 1, 'carrot');
  plantAt(game, 2, 'tomato');
  plantAt(game, 3, 'pumpkin');
  waterAll(game);
  sleep(game);
  plantAt(game, 4, 'lettuce');
  waterAt(game, 0);
  waterAt(game, 1);
  waterAt(game, 2);
  game.state.tool = TOOL_WATER;
  hoverBed(game, 3);
  game.pops.push({ x: 700, y: 220, text: '💧 watered', colour: '#2f7fb8', life: 60, maxLife: 60 });
  return { screen: SCREEN_PLAY, time: 900 };
}

/** Harvest time: ripe crops sparkling, two just picked, coins in the pouch. */
function stageHarvest(game) {
  plantAt(game, 0, 'lettuce');
  plantAt(game, 1, 'lettuce');
  plantAt(game, 2, 'carrot');
  plantAt(game, 3, 'tomato');
  waterAll(game);
  sleep(game);
  waterAll(game);
  sleep(game);
  waterAll(game);
  sleep(game);
  // Pick two ripe beds; the rest stay sparkling and ready.
  game.state.tool = TOOL_HARVEST;
  const first = harvestBed(game.state, 0);
  const second = harvestBed(game.state, 2);
  const earned = first.coins + second.coins;
  const r = bedRect(1);
  game.pops.push({ x: r.x + r.w / 2, y: r.y + 30, text: `+${earned} 🪙`, colour: '#b8860b', life: 60, maxLife: 60 });
  game.toast = { text: `Sold at the farm stand — ${earned} coins for this morning's pick.`, life: 240 };
  hoverBed(game, 1);
  return { screen: SCREEN_PLAY, time: 1500 };
}

/**
 * Set `game` to the named scene (cover, action, harvest or title; any other
 * name is title) and return the screen to draw and a fixed clock for the frame.
 */
export function stageShot(name, game, seed) {
  game.state = freshState();
  game.pops = [];
  game.toast = null;
  game.input.mouseX = 640;
  game.input.mouseY = 360;
  void seed;
  if (name === 'cover') return stageCover(game);
  if (name === 'action') return stageAction(game);
  if (name === 'harvest') return stageHarvest(game);
  return { screen: SCREEN_TITLE, time: 800 };
}
