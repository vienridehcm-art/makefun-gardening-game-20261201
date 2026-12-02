// Sunny Patch — mouse and keyboard. One clear job: input.
// Tracks the pointer in canvas coordinates and turns keys into named actions
// the main loop consumes; it never touches game state itself.

import { VIEW_HEIGHT, VIEW_WIDTH } from './config.js';

export const ACTION_NONE = 'none';
export const ACTION_PAUSE = 'pause';
export const ACTION_MUTE = 'mute';
export const ACTION_END_DAY = 'end-day';
export const ACTION_RESTART = 'restart';
export const ACTION_START = 'start';

/** Create the input state; call attach(canvas) once, then poll each frame. */
export function createInput() {
  return {
    mouseX: 0,
    mouseY: 0,
    mouseDown: false,
    clicks: [],
    keys: new Set(),
    pressed: new Set(),
    actionQueue: [],
  };
}

function toCanvas(canvas, clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((clientX - rect.left) / rect.width) * VIEW_WIDTH,
    y: ((clientY - rect.top) / rect.height) * VIEW_HEIGHT,
  };
}

/** Wire the canvas and keyboard listeners. Safe to call once per page load. */
export function attachInput(input, canvas) {
  canvas.addEventListener('pointermove', (event) => {
    const point = toCanvas(canvas, event.clientX, event.clientY);
    input.mouseX = point.x;
    input.mouseY = point.y;
  });
  canvas.addEventListener('pointerdown', (event) => {
    const point = toCanvas(canvas, event.clientX, event.clientY);
    input.mouseX = point.x;
    input.mouseY = point.y;
    input.mouseDown = true;
    // Queue every click: a fast second click must not overwrite the first.
    input.clicks.push({ x: point.x, y: point.y });
  });
  canvas.addEventListener('pointerup', () => {
    input.mouseDown = false;
  });
  canvas.addEventListener('pointerleave', () => {
    input.mouseDown = false;
  });
  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const key = event.key.toLowerCase();
    input.keys.add(key);
    input.pressed.add(key);
    if (key === 'p' || key === 'escape') input.actionQueue.push(ACTION_PAUSE);
    else if (key === 'm') input.actionQueue.push(ACTION_MUTE);
    else if (key === ' ' || key === 'enter') input.actionQueue.push(ACTION_END_DAY);
    else if (key === 'r') input.actionQueue.push(ACTION_RESTART);
  });
  window.addEventListener('keyup', (event) => {
    input.keys.delete(event.key.toLowerCase());
  });
  window.addEventListener('blur', () => {
    input.keys.clear();
    input.mouseDown = false;
  });
}

/** Take the oldest queued click since the last frame (null if none). */
export function takeClick(input) {
  const click = input.clicks.shift();
  return click === undefined ? null : click;
}

/** Take and clear the keys pressed since the last frame (a quick tap is never missed). */
export function takePressed(input) {
  const pressed = input.pressed;
  input.pressed = new Set();
  return pressed;
}

/** Take and clear the queued one-shot actions since the last frame. */
export function takeActions(input) {
  const actions = input.actionQueue;
  input.actionQueue = [];
  return actions;
}

/** True while the named key is held down. */
export function keyHeld(input, key) {
  return input.keys.has(key);
}
