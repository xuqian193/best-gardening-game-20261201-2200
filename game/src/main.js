// Sunpatch Hollow — boot + main loop: input every frame, world rules on
// clicks/keys, renderer paints. ?shot=spring|planting|harvest|autumn stages
// that scene instead of running the loop, paints it and sets __shotReady.
import { CROPS, LAYOUT, plotRect } from './config.js';
import { createRandom } from './random.js';
import { createWorld, TOOL_SEED, TOOL_WATER, TOOL_HAND, TOOL_SHOVEL } from './world.js';
import { createInput, consumeClick, consumeKey, plotAtPoint, seedSlotAt, harvestSlotAt, inRect, toolForKey, cropForKey } from './input.js';
import { createRenderer, toolButtonRect, marketRowRect, seedSlotRect } from './render.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const input = createInput(canvas);
const audio = createAudio();
const state = world.state;

window.__world = world; // playtest hook: tests drive the real game object
window.__shotReady = false;

function announce(text) { if (status) status.textContent = text; }
function react(ev) {
  if (!ev || !ev.ok) { if (ev && ev.why) { world.say(ev.why); audio.error(); } return; }
  if (ev.kind === 'plant') { const r = plotRect(ev.row, ev.col); renderer.spawnSoil(r.x + r.w / 2, r.y + r.h - 20); audio.plant(); }
  if (ev.kind === 'water') { const r = plotRect(ev.row, ev.col); renderer.spawnWater(r.x + r.w / 2, r.y + 20); audio.water(); }
  if (ev.kind === 'harvest') { const r = plotRect(ev.row, ev.col); renderer.spawnCoins(r.x + r.w / 2, r.y + 20, '+' + world.priceOf(ev.crop) + 'c soon'); audio.harvest(); }
  if (ev.kind === 'sell') { audio.coin(); }
  if (ev.kind === 'buy') { audio.click(); }
  if (ev.kind === 'day') { audio.day(); }
  announce(state.message);
}

function handleClick(p) {
  audio.unlock();
  // Tool buttons
  for (let i = 0; i < 4; i += 1) {
    if (inRect(p.x, p.y, toolButtonRect(i))) {
      state.tool = [TOOL_SEED, TOOL_WATER, TOOL_HAND, TOOL_SHOVEL][i];
      audio.click(); announce('Tool: ' + state.tool);
      return;
    }
  }
  // End Day button
  if (inRect(p.x, p.y, LAYOUT.endDayBtn)) { react(world.endDay()); return; }
  // Seed slots: select crop + seed tool
  const si = seedSlotAt(p.x, p.y);
  if (si >= 0) { state.selectedCrop = CROPS[si].id; state.tool = TOOL_SEED; audio.click(); return; }
  // Harvest slots: sell one of that crop
  const hi = harvestSlotAt(p.x, p.y);
  if (hi >= 0) { react(world.sellCrop(CROPS[hi].id, 1)); return; }
  // Market rows: left half sells one, right half buys one seed
  for (let i = 0; i < CROPS.length; i += 1) {
    const row = marketRowRect(i);
    if (inRect(p.x, p.y, row)) {
      if (p.x < row.x + 230) react(world.sellCrop(CROPS[i].id, 1));
      else react(world.buySeed(CROPS[i].id, 1));
      return;
    }
  }
  // Garden plots
  const plot = plotAtPoint(p.x, p.y);
  if (plot) { react(world.useTool(plot.row, plot.col)); }
}

function handleKeys() {
  // Drain the queued presses (FIFO); each keydown is one action, even if
  // the key was already released before this frame ran.
  for (const k of input.pressed.splice(0)) {
    const crop = cropForKey(k);
    if (crop) { state.selectedCrop = crop; state.tool = TOOL_SEED; continue; }
    const tool = toolForKey(k);
    if (tool) { state.tool = tool; continue; }
    if (k === ' ') { react(world.endDay()); continue; }
    if (k === 'm') { state.muted = !state.muted; audio.setMuted(state.muted); world.say(state.muted ? 'Sound off.' : 'Sound on.'); continue; }
    if (k === 'r') { world.reset(); audio.click(); continue; }
  }
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  handleKeys();
  const click = consumeClick(input);
  if (click) handleClick(click);
  world.tick(dt);
  renderer.update(dt);
  renderer.draw(state, world, input, {});
  requestAnimationFrame(frame);
}

if (shot) {
  const staged = stageShot(world, shot);
  if (staged.mouse) { input.mouse.x = staged.mouse.x; input.mouse.y = staged.mouse.y; input.mouse.inside = true; }
  if (staged.waterDrops) renderer.spawnWater(staged.waterDrops.x, staged.waterDrops.y + 10);
  // Paint twice so particles / cursor settle, then signal the screenshot driver.
  renderer.draw(state, world, input, { forceMessage: !!staged.forceMessage });
  renderer.update(0.1);
  renderer.draw(state, world, input, { forceMessage: !!staged.forceMessage });
  window.__shotReady = true;
} else {
  announce('Sunpatch Hollow: plant seeds, water them, harvest and sell.');
  requestAnimationFrame(frame);
}
