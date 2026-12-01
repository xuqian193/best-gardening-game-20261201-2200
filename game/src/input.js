// Mouse + keyboard input: tracks the pointer, the selected tool and crop,
// and turns key presses into game actions. The canvas click zones (plots,
// seed bar, market rows, buttons) live here as pure hit-tests over LAYOUT.
import { CROPS, LAYOUT, plotRect, ROWS, COLS } from './config.js';
import { TOOL_SEED, TOOL_WATER, TOOL_HAND, TOOL_SHOVEL } from './world.js';

export const ACTION_NONE = 0;
export const ACTION_END_DAY = 1;

export function createInput(canvas) {
  const input = {
    mouse: { x: -100, y: -100, inside: false },
    click: null, // {x,y} consumed once per frame by main
    keys: new Set(), // physically held keys (for "held" state only)
    // FIFO queue of keydown keys, consumed once per frame by main.
    // A quick tap (down+up inside one frame gap) must survive until the
    // next frame reads it, so keyup never removes a queued press.
    pressed: [],
  };
  function toLocal(e) {
    const r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) * (canvas.width / r.width), y: (e.clientY - r.top) * (canvas.height / r.height) };
  }
  canvas.addEventListener('mousemove', (e) => { const p = toLocal(e); input.mouse.x = p.x; input.mouse.y = p.y; input.mouse.inside = true; });
  canvas.addEventListener('mouseleave', () => { input.mouse.inside = false; });
  canvas.addEventListener('mousedown', (e) => { const p = toLocal(e); input.click = p; });
  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    const k = e.key.toLowerCase();
    if (input.keys.has(k)) return; // already held down: no auto-repeat flood
    input.keys.add(k);
    input.pressed.push(k);
  });
  // keyup only clears the held state; a queued press stays until consumed.
  window.addEventListener('keyup', (e) => input.keys.delete(e.key.toLowerCase()));
  return input;
}
export function consumeClick(input) { const c = input.click; input.click = null; return c; }
export function consumeKey(input, key) {
  const i = input.pressed.indexOf(key);
  if (i >= 0) { input.pressed.splice(i, 1); return true; }
  return false;
}
// Hit-tests ---------------------------------------------------------------
export function plotAtPoint(x, y) {
  for (let r = 0; r < ROWS; r += 1) for (let c = 0; c < COLS; c += 1) {
    const rect = plotRect(r, c);
    if (x >= rect.x && x < rect.x + rect.w && y >= rect.y && y < rect.y + rect.h) return { row: r, col: c };
  }
  return null;
}
export function seedSlotAt(x, y) {
  if (y < 548 || y > 548 + 56) return -1;
  const i = Math.floor((x - 40) / 158);
  return i >= 0 && i < CROPS.length ? i : -1;
}
export function harvestSlotAt(x, y) {
  if (y < 640 || y > 640 + 48) return -1;
  const i = Math.floor((x - 40) / 158);
  return i >= 0 && i < CROPS.length ? i : -1;
}
export function inRect(x, y, r) { return x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h; }
export function toolForKey(key) {
  if (key === 'q' || key === 'w') return TOOL_WATER;
  if (key === 'h') return TOOL_HAND;
  if (key === 'x') return TOOL_SHOVEL;
  if (key === 'b') return TOOL_SEED;
  return null;
}
export function cropForKey(key) {
  const n = Number.parseInt(key, 10);
  return n >= 1 && n <= CROPS.length ? CROPS[n - 1].id : null;
}
export { TOOL_SEED, TOOL_WATER, TOOL_HAND, TOOL_SHOVEL };
