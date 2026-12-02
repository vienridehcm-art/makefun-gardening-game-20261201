// Sunny Patch — the game loop and the glue. One clear job: main.
// Owns the animation frame, reads input, calls the world rules, plays sounds
// and asks the renderer to draw. The ?shot=... scenes live in shots.js.

import {
  CROPS,
  SCREEN_PAUSE,
  SCREEN_PLAY,
  SCREEN_SUMMARY,
  SCREEN_TITLE,
  TOOL_HARVEST,
  TOOL_SEED,
  TOOL_WATER,
  VIEW_HEIGHT,
  VIEW_WIDTH,
} from './config.js';
import { attachInput, createInput, takeActions, takeClick, takePressed } from './input.js';
import {
  EVENT_BOUGHT,
  EVENT_DAY_ENDED,
  EVENT_HARVESTED,
  EVENT_PLANTED,
  EVENT_SEASON_OVER,
  EVENT_WATERED,
  buySeed,
  cropById,
  endDay,
  freshState,
  harvestBed,
  plantSeed,
  seasonOf,
  waterBed,
} from './world.js';
import { bedRect, drawGame, hitRegion } from './render.js';
import { createAudio, playEffect, toggleMute, unlockAudio } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusLine = document.getElementById('status');

/** The live game: state, screen, input, audio, pops and toast. */
export function createGame() {
  return {
    state: freshState(),
    screen: SCREEN_TITLE,
    input: createInput(),
    audio: createAudio(),
    muted: false,
    pops: [],
    toast: null,
    shot: null,
  };
}

const game = createGame();
attachInput(game.input, canvas);
// Test hook: the play-test reads day, coins, basket and screen through this.
window.__sunnyPatch = game;

function addPop(x, y, text, colour) {
  game.pops.push({ x, y, text, colour, life: 60, maxLife: 60 });
  if (game.pops.length > 24) game.pops.shift();
}

function setToast(text) {
  game.toast = { text, life: 240 };
}

function bedCentre(index) {
  const r = bedRect(index);
  return { x: r.x + r.w / 2, y: r.y + r.h / 2 };
}

function announce(text) {
  if (statusLine !== null) statusLine.textContent = text;
}

function restartYear() {
  game.state = freshState();
  game.pops = [];
  game.toast = null;
  game.screen = SCREEN_PLAY;
  announce('A new year begins. Spring, day 1.');
}

function handleBedClick(index) {
  const state = game.state;
  const centre = bedCentre(index);
  // A ready crop is always picked first, whatever tool is held.
  const harvested = harvestBed(state, index);
  if (harvested.event & EVENT_HARVESTED) {
    playEffect(game.audio, 'harvest');
    playEffect(game.audio, 'coin');
    addPop(centre.x, centre.y - 30, `+${harvested.coins} 🪙`, '#b8860b');
    announce(`Harvested for ${harvested.coins} coins.`);
    return;
  }
  if (state.tool === TOOL_SEED) {
    const event = plantSeed(state, index);
    if (event & EVENT_PLANTED) {
      const crop = cropById(state.selectedCropId);
      playEffect(game.audio, 'plant');
      addPop(centre.x, centre.y - 30, `${crop.name} planted`, '#3f7d44');
      announce(`${crop.name} planted.`);
    } else {
      playEffect(game.audio, 'error');
    }
    return;
  }
  if (state.tool === TOOL_WATER) {
    const event = waterBed(state, index);
    if (event & EVENT_WATERED) {
      playEffect(game.audio, 'water');
      addPop(centre.x, centre.y - 30, '💧 watered', '#2f7fb8');
      announce('Bed watered.');
    } else {
      playEffect(game.audio, 'error');
    }
    return;
  }
  if (state.tool === TOOL_HARVEST) playEffect(game.audio, 'error');
}

function handleRegion(region) {
  const state = game.state;
  if (region.kind === 'bed') {
    handleBedClick(region.index);
  } else if (region.kind === 'seed') {
    state.selectedCropId = region.cropId;
    state.tool = TOOL_SEED;
    playEffect(game.audio, 'buy');
  } else if (region.kind === 'buy') {
    const event = buySeed(state, region.cropId);
    if (event & EVENT_BOUGHT) {
      const crop = cropById(region.cropId);
      playEffect(game.audio, 'buy');
      addPop(984, 580, `+1 ${crop.name} seed`, '#3f7d44');
    } else {
      playEffect(game.audio, 'error');
    }
  } else if (region.kind === 'tool') {
    state.tool = [TOOL_SEED, TOOL_WATER, TOOL_HARVEST][region.index];
    playEffect(game.audio, 'buy');
  } else if (region.kind === 'end-day') {
    finishDay();
  } else if (region.kind === 'pause') {
    game.screen = SCREEN_PAUSE;
  }
}

function finishDay() {
  const { event, summary } = endDay(game.state);
  playEffect(game.audio, 'day');
  if (event & EVENT_SEASON_OVER) {
    game.screen = SCREEN_SUMMARY;
    announce(`The year is done. ${game.state.totalHarvested} crops harvested, ${game.state.coinsEarned} coins earned.`);
    return;
  }
  const season = seasonOf(game.state.day);
  const parts = [];
  if (summary.grew > 0) parts.push(`${summary.grew} crop${summary.grew === 1 ? '' : 's'} grew overnight`);
  if (summary.ready > 0) parts.push(`${summary.ready} ready to pick`);
  if (summary.thirsty > 0) parts.push(`${summary.thirsty} thirsty bed${summary.thirsty === 1 ? '' : 's'} slept dry`);
  setToast(`${season}, day ${game.state.day} — ${parts.length > 0 ? parts.join(' · ') : 'a quiet night'}.`);
  announce(`Day ${game.state.day} of the year. ${parts.join('. ')}`);
}

function handleKeys() {
  const actions = takeActions(game.input);
  for (const action of actions) {
    if (action === 'mute') {
      game.muted = toggleMute(game.audio);
    } else if (action === 'pause') {
      if (game.screen === SCREEN_PLAY) game.screen = SCREEN_PAUSE;
      else if (game.screen === SCREEN_PAUSE) game.screen = SCREEN_PLAY;
    } else if (action === 'end-day') {
      if (game.screen === SCREEN_TITLE) {
        game.screen = SCREEN_PLAY;
        unlockAudio(game.audio);
      } else if (game.screen === SCREEN_PLAY) {
        finishDay();
      } else if (game.screen === SCREEN_SUMMARY) {
        restartYear();
      }
    } else if (action === 'restart') {
      if (game.screen !== SCREEN_TITLE) restartYear();
    }
  }
  if (game.screen !== SCREEN_PLAY) return;
  const pressed = takePressed(game.input);
  for (const crop of CROPS) {
    if (pressed.has(crop.key)) {
      game.state.selectedCropId = crop.id;
      game.state.tool = TOOL_SEED;
    }
  }
  if (pressed.has('w')) game.state.tool = TOOL_WATER;
  if (pressed.has('h')) game.state.tool = TOOL_HARVEST;
}

/** One frame: input, rules, animation clocks, draw. */
function frame(time) {
  handleKeys();
  // Drain every click queued since the last frame: a slow frame must not
  // leave real clicks waiting behind it (or let a later action overtake them).
  for (let n = 0; n < 20; n += 1) {
    const click = takeClick(game.input);
    if (click === null) break;
    unlockAudio(game.audio);
    if (game.screen === SCREEN_TITLE) {
      game.screen = SCREEN_PLAY;
    } else if (game.screen === SCREEN_PAUSE) {
      game.screen = SCREEN_PLAY;
    } else if (game.screen === SCREEN_SUMMARY) {
      restartYear();
    } else if (game.screen === SCREEN_PLAY) {
      handleRegion(hitRegion(game, click.x, click.y));
    }
  }
  // Animation clocks tick down every frame.
  for (const bed of game.state.beds) {
    if (bed.justPlanted > 0) bed.justPlanted = Math.max(0, bed.justPlanted - 0.02);
    if (bed.justWatered > 0) bed.justWatered = Math.max(0, bed.justWatered - 0.02);
    if (bed.justHarvested > 0) bed.justHarvested = Math.max(0, bed.justHarvested - 0.02);
  }
  for (let i = game.pops.length - 1; i >= 0; i -= 1) {
    game.pops[i].life -= 1;
    if (game.pops[i].life <= 0) game.pops.splice(i, 1);
  }
  if (game.toast !== null) {
    game.toast.life -= 1;
    if (game.toast.life <= 0) game.toast = null;
  }
  drawGame(ctx, game, time);
  requestAnimationFrame(frame);
}

/** Start the game; a ?shot= scene stages a deterministic frame instead. */
function boot() {
  canvas.width = VIEW_WIDTH;
  canvas.height = VIEW_HEIGHT;
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (shot !== null) {
    const seed = Number(params.get('seed') ?? '1') || 1;
    game.shot = stageShot(shot, game, seed);
    game.screen = game.shot.screen;
    // A staged shot draws one frame and then sits still, so the screenshot is stable.
    drawGame(ctx, game, game.shot.time);
    return;
  }
  requestAnimationFrame(frame);
}

boot();
