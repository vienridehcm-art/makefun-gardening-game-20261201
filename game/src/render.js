// Sunny Patch — everything the player sees. One clear job: drawing.
// Canvas 2D art, drawn fresh each frame: the garden, the crops at each stage,
// the watering can, the HUD (coins, calendar, inventories, tools) and the screens.

import {
  CROPS,
  DAYS_PER_SEASON,
  GARDEN,
  GRID_COLS,
  GRID_ROWS,
  MOISTURE_FULL,
  SCREEN_PAUSE,
  SCREEN_PLAY,
  SCREEN_SUMMARY,
  SCREEN_TITLE,
  SEASONS,
  TOOL_HARVEST,
  TOOL_SEED,
  TOOL_WATER,
  VIEW_HEIGHT,
  VIEW_WIDTH,
} from './config.js';
import { bedIsReady, bedStage, bonusCropOf, cropById, dayInSeason, growthNeeded, seasonOf, sellPriceOf } from './world.js';

const SKY_TOP = '#bfe8ff';
const SKY_BOTTOM = '#eafbe7';
const GRASS = '#7ec850';
const GRASS_DARK = '#67ad42';
const SOIL_DRY = '#8a5a33';
const SOIL_WET = '#5e3a1e';
const PANEL = 'rgba(255, 253, 240, 0.94)';
const INK = '#2f3a24';
const MUTED = '#6b7a5e';
const ACCENT = '#e07a2f';
const GOLD = '#f4b400';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function leaf(ctx, x, y, size, angle, colour) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.ellipse(0, -size * 0.5, size * 0.32, size * 0.55, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** The rectangle of a bed, by index. */
export function bedRect(index) {
  const col = index % GRID_COLS;
  const row = Math.floor(index / GRID_COLS);
  return {
    x: GARDEN.x + col * (GARDEN.cellW + GARDEN.gapX),
    y: GARDEN.y + row * (GARDEN.cellH + GARDEN.gapY),
    w: GARDEN.cellW,
    h: GARDEN.cellH,
  };
}

/** The rectangle of a seed card, by crop index. */
export function seedCardRect(index) {
  return { x: 300 + index * 168, y: 544, w: 158, h: 136 };
}

/** The three tool buttons, in order: seeds, water, harvest. */
export function toolButtonRect(index) {
  return { x: 24 + index * 88, y: 544, w: 78, h: 136 };
}

export function endDayButtonRect() {
  return { x: 1070, y: 12, w: 118, h: 40 };
}

export function pauseButtonRect() {
  return { x: 1196, y: 12, w: 60, h: 40 };
}

/** Which named region, if any, a canvas point sits in. */
export function hitRegion(game, x, y) {
  if (game.screen !== SCREEN_PLAY) return { kind: 'none' };
  for (let i = 0; i < GRID_COLS * GRID_ROWS; i += 1) {
    const r = bedRect(i);
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return { kind: 'bed', index: i };
  }
  for (let i = 0; i < CROPS.length; i += 1) {
    const r = seedCardRect(i);
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
      // The little "+" in the card's corner buys a seed; the rest selects it.
      if (x >= r.x + r.w - 34 && y <= r.y + 34) return { kind: 'buy', cropId: CROPS[i].id };
      return { kind: 'seed', cropId: CROPS[i].id };
    }
  }
  for (let i = 0; i < 3; i += 1) {
    const r = toolButtonRect(i);
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return { kind: 'tool', index: i };
  }
  const end = endDayButtonRect();
  if (x >= end.x && x <= end.x + end.w && y >= end.y && y <= end.y + end.h) return { kind: 'end-day' };
  const pause = pauseButtonRect();
  if (x >= pause.x && x <= pause.x + pause.w && y >= pause.y && y <= pause.y + pause.h) return { kind: 'pause' };
  return { kind: 'none' };
}

function drawSky(ctx, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW_HEIGHT);
  sky.addColorStop(0, SKY_TOP);
  sky.addColorStop(0.55, SKY_BOTTOM);
  sky.addColorStop(1, '#dff3c2');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  // The sun, drifting slowly across the sky with the frame clock.
  const sunX = 1080 + Math.sin(time * 0.00005) * 40;
  const sunY = 78;
  ctx.fillStyle = '#ffd94d';
  ellipse(ctx, sunX, sunY, 34, 34);
  ctx.fillStyle = 'rgba(255, 217, 77, 0.25)';
  ellipse(ctx, sunX, sunY, 52, 52);
  // A few lazy clouds.
  ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
  for (let i = 0; i < 3; i += 1) {
    const cx = 180 + i * 320 + Math.sin(time * 0.00008 + i * 2) * 18;
    const cy = 52 + i * 14;
    ellipse(ctx, cx, cy, 52, 18);
    ellipse(ctx, cx + 34, cy + 6, 38, 14);
    ellipse(ctx, cx - 36, cy + 7, 34, 13);
  }
  // Grass field under the garden.
  ctx.fillStyle = GRASS;
  ctx.fillRect(0, 96, VIEW_WIDTH, VIEW_HEIGHT - 96);
  ctx.fillStyle = GRASS_DARK;
  for (let i = 0; i < 40; i += 1) {
    const gx = (i * 137) % VIEW_WIDTH;
    const gy = 560 + ((i * 89) % 140);
    ctx.fillRect(gx, gy, 3, 10);
  }
}

function drawCrop(ctx, crop, stage, cx, baseY, size, time, wobble) {
  const sway = Math.sin(time * 0.002 + wobble) * 2;
  ctx.save();
  ctx.translate(cx + sway, baseY);
  if (stage === 0) {
    // Sprout: two small leaves poking out of the soil.
    leaf(ctx, -6, -8, 14, -0.5, crop.leafColour);
    leaf(ctx, 6, -8, 14, 0.5, crop.leafColour);
    ctx.fillStyle = '#4e9a51';
    ctx.fillRect(-1, -10, 2, 10);
  } else if (stage === 1) {
    // Growing: a stem with leaves, the fruit just a hint.
    ctx.strokeStyle = crop.leafColour;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(4, -22, 0, -34);
    ctx.stroke();
    leaf(ctx, -10, -20, 20, -0.7, crop.leafColour);
    leaf(ctx, 10, -26, 20, 0.7, crop.leafColour);
    leaf(ctx, 0, -34, 16, 0, crop.leafColour);
    ctx.fillStyle = crop.fruitColour;
    ellipse(ctx, 2, -30, 5, 5);
  } else {
    // Ready: the full plant, fruit bright and obvious, with a sparkle.
    if (crop.id === 'lettuce') {
      ctx.fillStyle = crop.leafColour;
      ellipse(ctx, -12, -14, 16, 13);
      ellipse(ctx, 12, -14, 16, 13);
      ellipse(ctx, 0, -22, 18, 15);
      ctx.fillStyle = crop.fruitColour;
      ellipse(ctx, 0, -18, 10, 8);
    } else if (crop.id === 'carrot') {
      leaf(ctx, -8, -26, 26, -0.5, crop.leafColour);
      leaf(ctx, 8, -26, 26, 0.5, crop.leafColour);
      leaf(ctx, 0, -32, 24, 0, crop.leafColour);
      ctx.fillStyle = crop.fruitColour;
      ctx.beginPath();
      ctx.moveTo(-9, -8);
      ctx.lineTo(9, -8);
      ctx.lineTo(0, 14);
      ctx.closePath();
      ctx.fill();
    } else if (crop.id === 'tomato') {
      ctx.strokeStyle = crop.leafColour;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(-6, -24, 0, -44);
      ctx.stroke();
      leaf(ctx, -12, -22, 18, -0.8, crop.leafColour);
      leaf(ctx, 12, -30, 18, 0.8, crop.leafColour);
      ctx.fillStyle = crop.fruitColour;
      ellipse(ctx, -10, -34, 9, 9);
      ellipse(ctx, 10, -26, 9, 9);
      ellipse(ctx, 0, -42, 10, 10);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
      ellipse(ctx, -12, -37, 3, 3);
    } else {
      // Pumpkin: a big round fruit on the ground with a leafy vine.
      ctx.strokeStyle = crop.leafColour;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-20, -4);
      ctx.quadraticCurveTo(0, -16, 22, -6);
      ctx.stroke();
      leaf(ctx, 18, -14, 18, 0.6, crop.leafColour);
      ctx.fillStyle = crop.fruitColour;
      ellipse(ctx, 0, -12, 24, 17);
      ctx.strokeStyle = '#c96a00';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, -12, 12, 17, 0, -Math.PI / 2, Math.PI / 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(0, -12, 12, 17, 0, Math.PI / 2, Math.PI * 1.5);
      ctx.stroke();
      ctx.fillStyle = '#2e6b34';
      ctx.fillRect(-2, -32, 4, 6);
    }
    // Sparkle that says "ready to pick".
    const twinkle = 0.5 + 0.5 * Math.sin(time * 0.006 + wobble);
    ctx.fillStyle = `rgba(255, 255, 255, ${0.4 + twinkle * 0.5})`;
    ctx.font = '16px sans-serif';
    ctx.fillText('✦', 26, -40);
  }
  ctx.restore();
  void size;
}

function drawWateringCan(ctx, x, y, scale, tilt) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.scale(scale, scale);
  // Body
  ctx.fillStyle = '#5b8c5a';
  roundRect(ctx, -22, -16, 44, 30, 8);
  ctx.fill();
  ctx.fillStyle = '#4a7a49';
  roundRect(ctx, -22, 8, 44, 6, 3);
  ctx.fill();
  // Spout, tipped down
  ctx.strokeStyle = '#5b8c5a';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(20, -6);
  ctx.lineTo(40, 6);
  ctx.stroke();
  ctx.fillStyle = '#7fb069';
  ellipse(ctx, 42, 8, 7, 5);
  // Handle
  ctx.strokeStyle = '#3f6b3e';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(-24, -2, 12, Math.PI / 2, Math.PI * 1.5);
  ctx.stroke();
  // Water drops falling from the spout
  ctx.fillStyle = '#4aa8dd';
  ellipse(ctx, 46, 20, 3, 5);
  ellipse(ctx, 50, 32, 2, 4);
  ctx.restore();
}

function drawBed(ctx, state, index, time) {
  const bed = state.beds[index];
  const r = bedRect(index);
  const wet = bed.moisture / MOISTURE_FULL;
  ctx.fillStyle = '#6b4a26';
  roundRect(ctx, r.x - 4, r.y - 4, r.w + 8, r.h + 8, 14);
  ctx.fill();
  const soil = ctx.createLinearGradient(r.x, r.y, r.x, r.y + r.h);
  soil.addColorStop(0, wet > 0.4 ? SOIL_WET : SOIL_DRY);
  soil.addColorStop(1, wet > 0.4 ? '#4a2c14' : '#6e4525');
  ctx.fillStyle = soil;
  roundRect(ctx, r.x, r.y, r.w, r.h, 10);
  ctx.fill();
  // Furrows in the soil.
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.15)';
  ctx.lineWidth = 3;
  for (let i = 1; i < 4; i += 1) {
    ctx.beginPath();
    ctx.moveTo(r.x + 14, r.y + (r.h / 4) * i);
    ctx.lineTo(r.x + r.w - 14, r.y + (r.h / 4) * i);
    ctx.stroke();
  }
  if (bed.cropId !== null) {
    const crop = cropById(bed.cropId);
    const stage = bedStage(state, bed);
    drawCrop(ctx, crop, stage, r.x + r.w / 2, r.y + r.h - 26, 1, time, index * 1.7);
    // A ready crop gets a soft golden ring so it is easy to spot.
    if (stage === 2) {
      ctx.strokeStyle = 'rgba(244, 180, 0, 0.9)';
      ctx.lineWidth = 3;
      ctx.setLineDash([8, 6]);
      roundRect(ctx, r.x + 4, r.y + 4, r.w - 8, r.h - 8, 8);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    // Growth dots under the crop: filled for each watered night so far.
    const needed = growthNeeded(crop, state.day);
    for (let i = 0; i < needed; i += 1) {
      ctx.fillStyle = i < bed.growth ? '#ffe66d' : 'rgba(255, 255, 255, 0.35)';
      ellipse(ctx, r.x + r.w / 2 - ((needed - 1) * 9) + i * 18, r.y + r.h - 10, 5, 5);
    }
  } else {
    // An empty bed shows a faint dotted outline inviting a seed.
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 6]);
    roundRect(ctx, r.x + 10, r.y + 10, r.w - 20, r.h - 20, 8);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  // Moisture bar along the bed's bottom edge.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
  roundRect(ctx, r.x + 12, r.y + r.h - 22, r.w - 24, 6, 3);
  ctx.fill();
  if (wet > 0) {
    ctx.fillStyle = wet > 0.5 ? '#4aa8dd' : '#7cc0e8';
    roundRect(ctx, r.x + 12, r.y + r.h - 22, (r.w - 24) * wet, 6, 3);
    ctx.fill();
  }
  // Fresh-action flash: a quick white ring that fades with the animation clock.
  const flash = Math.max(bed.justPlanted, bed.justWatered, bed.justHarvested);
  if (flash > 0) {
    ctx.strokeStyle = `rgba(255, 255, 255, ${flash * 0.8})`;
    ctx.lineWidth = 4;
    roundRect(ctx, r.x + 2, r.y + 2, r.w - 4, r.h - 4, 10);
    ctx.stroke();
  }
}

function drawTopBar(ctx, state, game) {
  ctx.fillStyle = PANEL;
  roundRect(ctx, 12, 8, VIEW_WIDTH - 24, 52, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(47, 58, 36, 0.25)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.font = 'bold 26px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('🌱 Sunny Patch', 26, 36);
  // Coins.
  ctx.fillStyle = '#fff7d6';
  roundRect(ctx, 268, 16, 150, 36, 10);
  ctx.fill();
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#b8860b';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText(`🪙 ${state.coins}`, 282, 35);
  // Season calendar: name, day, progress bar.
  const season = seasonOf(state.day);
  const inSeason = dayInSeason(state.day);
  const bonus = cropById(bonusCropOf(state.day));
  ctx.fillStyle = INK;
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText(`${season}  •  Day ${inSeason} of ${DAYS_PER_SEASON}`, 448, 28);
  ctx.fillStyle = MUTED;
  ctx.font = '15px sans-serif';
  ctx.fillText(`Season bonus: ${bonus.name} pays double & grows faster`, 448, 50);
  // Season progress bar under the calendar text, with the year-day beside it.
  ctx.fillStyle = '#dfe8cf';
  roundRect(ctx, 760, 22, 150, 12, 6);
  ctx.fill();
  ctx.fillStyle = season === 'Spring' ? '#8fce62' : season === 'Summer' ? '#f4b400' : season === 'Autumn' ? '#e07a2f' : '#7fb3d5';
  roundRect(ctx, 760, 22, 150 * (inSeason / DAYS_PER_SEASON), 12, 6);
  ctx.fill();
  ctx.fillStyle = MUTED;
  ctx.font = '14px sans-serif';
  ctx.fillText(`Day ${state.day} of ${SEASONS.length * DAYS_PER_SEASON}`, 920, 33);
  // End Day button.
  const end = endDayButtonRect();
  ctx.fillStyle = '#3f7d44';
  roundRect(ctx, end.x, end.y, end.w, end.h, 10);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 17px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('🌙 End Day', end.x + end.w / 2, end.y + end.h / 2 + 1);
  // Pause button.
  const pause = pauseButtonRect();
  ctx.fillStyle = '#e8e2cf';
  roundRect(ctx, pause.x, pause.y, pause.w, pause.h, 10);
  ctx.fill();
  ctx.fillStyle = INK;
  ctx.fillText('II', pause.x + pause.w / 2, pause.y + pause.h / 2 + 1);
  ctx.textAlign = 'left';
  // Mute state, on the bonus line's row so it never collides with the bar.
  ctx.fillStyle = MUTED;
  ctx.font = '14px sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(game.muted ? '🔇 muted (M)' : '🔊 sound on (M)', 1058, 50);
  ctx.textAlign = 'left';
}

function drawToolButton(ctx, game, index, label, drawIcon) {
  const r = toolButtonRect(index);
  const tools = [TOOL_SEED, TOOL_WATER, TOOL_HARVEST];
  const active = game.state.tool === tools[index];
  ctx.fillStyle = active ? '#ffe9a8' : PANEL;
  roundRect(ctx, r.x, r.y, r.w, r.h, 12);
  ctx.fill();
  ctx.strokeStyle = active ? ACCENT : 'rgba(47, 58, 36, 0.25)';
  ctx.lineWidth = active ? 3 : 1;
  ctx.stroke();
  drawIcon(ctx, r.x + r.w / 2, r.y + 44);
  ctx.fillStyle = INK;
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(label, r.x + r.w / 2, r.y + 92);
  ctx.fillStyle = MUTED;
  ctx.font = '12px sans-serif';
  ctx.fillText(index === 0 ? '1-4 seeds' : index === 1 ? 'W key' : 'H key', r.x + r.w / 2, r.y + 112);
  ctx.textAlign = 'left';
}

function drawSeedIcon(ctx, crop, x, y) {
  ctx.fillStyle = crop.seedColour;
  ellipse(ctx, x - 6, y + 4, 6, 8);
  ellipse(ctx, x + 6, y + 4, 6, 8);
  ellipse(ctx, x, y - 4, 6, 8);
  ctx.fillStyle = 'rgba(255,255,255,0.4)';
  ellipse(ctx, x - 2, y - 6, 2, 2);
}

function drawBottomBar(ctx, state, game, time) {
  ctx.fillStyle = 'rgba(255, 253, 240, 0.92)';
  roundRect(ctx, 12, 532, VIEW_WIDTH - 24, 164, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(47, 58, 36, 0.2)';
  ctx.lineWidth = 1;
  ctx.stroke();
  // Tool buttons.
  drawToolButton(ctx, game, 0, 'Plant', (c, x, y) => drawSeedIcon(c, cropById(state.selectedCropId), x, y));
  drawToolButton(ctx, game, 1, 'Water', (c, x, y) => drawWateringCan(c, x, y, 0.9, -0.25));
  drawToolButton(ctx, game, 2, 'Harvest', (c, x, y) => {
    c.fillStyle = '#e63946';
    ellipse(c, x, y, 12, 12);
    c.fillStyle = '#fff';
    c.font = 'bold 14px sans-serif';
    c.textAlign = 'center';
    c.fillText('✂', x, y + 5);
    c.textAlign = 'left';
  });
  // Seed inventory cards.
  ctx.fillStyle = INK;
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText('Seed pouch — click a card to pick it, + to buy more', 300, 544 + 14);
  for (let i = 0; i < CROPS.length; i += 1) {
    const crop = CROPS[i];
    const r = seedCardRect(i);
    const selected = state.selectedCropId === crop.id && state.tool === TOOL_SEED;
    const isBonus = bonusCropOf(state.day) === crop.id;
    ctx.fillStyle = selected ? '#ffe9a8' : '#ffffff';
    roundRect(ctx, r.x, r.y, r.w, r.h, 12);
    ctx.fill();
    ctx.strokeStyle = selected ? ACCENT : 'rgba(47, 58, 36, 0.25)';
    ctx.lineWidth = selected ? 3 : 1;
    ctx.stroke();
    drawSeedIcon(ctx, crop, r.x + 26, r.y + 30);
    ctx.fillStyle = INK;
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText(crop.name, r.x + 48, r.y + 26);
    ctx.fillStyle = MUTED;
    ctx.font = '13px sans-serif';
    ctx.fillText(`[${crop.key}] ${crop.growthDays}d · sells ${sellPriceOf(crop, state.day)}🪙`, r.x + 12, r.y + 52);
    ctx.fillText(`seed ${crop.seedPrice}🪙`, r.x + 12, r.y + 72);
    ctx.fillStyle = INK;
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText(`× ${state.seeds[crop.id]}`, r.x + 12, r.y + 100);
    if (isBonus) {
      ctx.fillStyle = '#b8860b';
      ctx.font = 'bold 12px sans-serif';
      ctx.fillText('★ BONUS', r.x + 62, r.y + 100);
    }
    // The buy button in the card's corner.
    ctx.fillStyle = state.coins >= crop.seedPrice ? '#3f7d44' : '#9aa78f';
    roundRect(ctx, r.x + r.w - 34, r.y + 6, 28, 28, 8);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 18px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('+', r.x + r.w - 20, r.y + 25);
    ctx.textAlign = 'left';
  }
  // Harvest basket.
  const bx = 984;
  ctx.fillStyle = '#fff7d6';
  roundRect(ctx, bx, 544, 272, 136, 12);
  ctx.fill();
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText('🧺 Harvest basket', bx + 14, 570);
  ctx.font = '14px sans-serif';
  let hy = 592;
  for (const crop of CROPS) {
    ctx.fillStyle = MUTED;
    ctx.fillText(`${crop.name}: × ${state.harvest[crop.id]}`, bx + 14, hy);
    hy += 18;
  }
  ctx.fillStyle = INK;
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText(`Picked: ${state.totalHarvested} · Earned: ${state.coinsEarned}🪙`, bx + 14, hy + 2);
  // Hint line in the clear gap between the beds (outer edge 496) and the
  // toolbar panel (top 532): glyphs span about 507-521, clear of both.
  ctx.fillStyle = MUTED;
  ctx.font = '14px sans-serif';
  ctx.fillText('Click a bed to plant, water or pick • Space ends the day • P pauses • R restarts', 24, 518);
  void time;
}

function drawPops(ctx, game) {
  ctx.textAlign = 'center';
  for (const pop of game.pops) {
    const age = 1 - pop.life / pop.maxLife;
    ctx.globalAlpha = Math.max(0, pop.life / pop.maxLife);
    ctx.fillStyle = pop.colour;
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText(pop.text, pop.x, pop.y - age * 34);
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'left';
}

function drawToast(ctx, game) {
  if (game.toast === null || game.toast.life <= 0) return;
  ctx.globalAlpha = Math.min(1, game.toast.life / 30);
  ctx.fillStyle = 'rgba(47, 58, 36, 0.92)';
  const text = game.toast.text;
  ctx.font = '16px sans-serif';
  const w = ctx.measureText(text).width + 32;
  roundRect(ctx, (VIEW_WIDTH - w) / 2, 76, w, 34, 10);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'center';
  ctx.fillText(text, VIEW_WIDTH / 2, 98);
  ctx.textAlign = 'left';
  ctx.globalAlpha = 1;
}

function drawCursorCan(ctx, game) {
  if (game.state.tool !== TOOL_WATER || game.screen !== SCREEN_PLAY) return;
  drawWateringCan(ctx, game.input.mouseX, game.input.mouseY - 8, 1.1, -0.35);
}

function drawTitle(ctx, game, time) {
  drawSky(ctx, time);
  // A little show garden behind the title card.
  for (let i = 0; i < 6; i += 1) {
    const crop = CROPS[i % CROPS.length];
    const x = 180 + i * 190;
    drawCrop(ctx, crop, 2, x, 560, 1, time, i * 1.3);
    ctx.fillStyle = SOIL_DRY;
    ellipse(ctx, x, 566, 70, 14);
  }
  ctx.fillStyle = 'rgba(255, 253, 240, 0.95)';
  roundRect(ctx, 290, 130, 700, 400, 20);
  ctx.fill();
  ctx.strokeStyle = ACCENT;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.textAlign = 'center';
  ctx.font = 'bold 64px sans-serif';
  ctx.fillText('🌱 Sunny Patch', 640, 220);
  ctx.font = '20px sans-serif';
  ctx.fillStyle = MUTED;
  ctx.fillText('Grow a garden through four seasons — plant, water, pick, and sell.', 640, 262);
  ctx.fillText('Lettuce is fast, pumpkin pays best.', 640, 292);
  ctx.fillText('Each season rewards one crop double.', 640, 318);
  ctx.fillStyle = INK;
  ctx.font = 'bold 20px sans-serif';
  const blink = 0.6 + 0.4 * Math.sin(time * 0.004);
  ctx.globalAlpha = blink;
  ctx.fillText('Click or press Enter to start', 640, 362);
  ctx.globalAlpha = 1;
  ctx.font = '16px sans-serif';
  ctx.fillStyle = MUTED;
  ctx.fillText('Mouse: pick seeds & tools, click beds to plant, water and pick', 640, 412);
  ctx.fillText('Keys: 1-4 seeds · W water · H harvest · Space end day · P pause · M mute', 640, 438);
  ctx.fillText('Watered beds grow overnight. Dry beds sleep. Ripe crops sparkle — click to pick!', 640, 464);
  ctx.fillText('The year ends after Winter, Day 10. How rich can your harvest be?', 640, 490);
  ctx.textAlign = 'left';
  void game;
}

function drawPause(ctx) {
  ctx.fillStyle = 'rgba(20, 30, 16, 0.55)';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  ctx.fillStyle = PANEL;
  roundRect(ctx, 440, 260, 400, 180, 16);
  ctx.fill();
  ctx.fillStyle = INK;
  ctx.textAlign = 'center';
  ctx.font = 'bold 36px sans-serif';
  ctx.fillText('Paused', 640, 330);
  ctx.font = '18px sans-serif';
  ctx.fillStyle = MUTED;
  ctx.fillText('Press P or click to keep gardening', 640, 372);
  ctx.fillText('M mutes · R restarts the year', 640, 400);
  ctx.textAlign = 'left';
}

function drawSummary(ctx, state) {
  ctx.fillStyle = 'rgba(20, 30, 16, 0.45)';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  ctx.fillStyle = PANEL;
  roundRect(ctx, 330, 110, 620, 500, 20);
  ctx.fill();
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.textAlign = 'center';
  ctx.font = 'bold 40px sans-serif';
  ctx.fillText('🌻 The Year Is Done!', 640, 178);
  ctx.font = '20px sans-serif';
  ctx.fillText('Four seasons of planting, watering and picking.', 640, 214);
  let y = 262;
  ctx.font = 'bold 22px sans-serif';
  for (const crop of CROPS) {
    ctx.fillStyle = MUTED;
    ctx.fillText(`${crop.name} harvested: × ${state.harvest[crop.id]}`, 640, y);
    y += 34;
  }
  ctx.fillStyle = INK;
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText(`Total harvest: ${state.totalHarvested} crops`, 640, y + 8);
  ctx.fillText(`Coins earned: ${state.coinsEarned} 🪙`, 640, y + 44);
  ctx.fillText(`Coins in the pouch: ${state.coins} 🪙`, 640, y + 80);
  ctx.font = '18px sans-serif';
  ctx.fillStyle = MUTED;
  const blink = 0.6 + 0.4 * Math.sin(Date.now() * 0.004);
  ctx.globalAlpha = blink;
  ctx.fillText('Press R or click to plant a new year', 640, y + 128);
  ctx.globalAlpha = 1;
  ctx.textAlign = 'left';
}

/** Draw one frame of the whole game. */
export function drawGame(ctx, game, time) {
  ctx.clearRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  if (game.screen === SCREEN_TITLE) {
    drawTitle(ctx, game, time);
    return;
  }
  drawSky(ctx, time);
  for (let i = 0; i < GRID_COLS * GRID_ROWS; i += 1) drawBed(ctx, game.state, i, time);
  drawTopBar(ctx, game.state, game);
  drawBottomBar(ctx, game.state, game, time);
  drawPops(ctx, game);
  drawToast(ctx, game);
  drawCursorCan(ctx, game);
  if (game.screen === SCREEN_PAUSE) drawPause(ctx);
  if (game.screen === SCREEN_SUMMARY) drawSummary(ctx, game.state);
}
