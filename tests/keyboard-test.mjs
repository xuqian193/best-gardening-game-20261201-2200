// Keyboard regression test for B1: quick taps (keyboard.press = down+up with
// no hold) must never be dropped. Before the fix, keydown added the key to a
// Set and keyup removed it, so a tap landing between two frames was invisible
// to main.js (~40% dropped). Now keydown queues the press and the frame loop
// drains the queue, so every tap counts.
// Run: node tests/keyboard-test.mjs
// Exit 0 only when every key hits 5/5, the full keyboard flow passes and the
// console stayed clean. Modelled on tests/playtest.mjs (same CDP harness).
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire('/home/hatch/workspace/makefun/tools/pwtest/');
const { chromium } = require('playwright-core');

const root = fileURLToPath(new URL('..', import.meta.url));
const gameDir = join(root, 'game');
const CDP_PORT = 9344;
const CHROME = '/opt/meta-chromium/chrome';
const DOMAINS_FILE = '/var/lib/hatch-browser/rootfs-base/usr/share/hatch/chromium/webgl-allowed-domains.txt';

let pass = 0, fail = 0;
function check(name, cond, extra = '') {
  if (cond) { pass += 1; console.log('PASS  ' + name); }
  else { fail += 1; console.log('FAIL  ' + name + (extra ? ' — ' + extra : '')); }
}
async function waitForJson(url, tries = 40) {
  for (let i = 0; i < tries; i += 1) {
    try { const res = await fetch(url, { signal: AbortSignal.timeout(2000) }); if (res.ok) return true; } catch { /* not up yet */ }
    await new Promise((r) => setTimeout(r, 250));
  }
  return false;
}

async function main() {
  const sha = createHash('sha256').update(await readFile(DOMAINS_FILE)).digest('hex');
  const chrome = spawn(CHROME, [
    '--headless=new', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage',
    '--no-first-run', '--disable-extensions', '--allow-file-access-from-files',
    '--user-data-dir=/home/hatch/workspace/makefun/tools/chrome-profiles/sunpatch-kbtest',
    '--hatch-webgl-allowed-domains-file=' + DOMAINS_FILE,
    '--hatch-webgl-allowed-domains-sha256=' + sha,
    '--remote-debugging-port=' + CDP_PORT,
    '--remote-debugging-address=127.0.0.1', 'about:blank',
  ], { stdio: 'ignore' });
  try {
    if (!(await waitForJson('http://127.0.0.1:' + CDP_PORT + '/json/version'))) throw new Error('Chrome did not come up');
    const browser = await chromium.connectOverCDP('http://127.0.0.1:' + CDP_PORT);
    const ctx = browser.contexts()[0] || (await browser.newContext());
    const page = await ctx.newPage();
    const errors = [];
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto('file://' + gameDir + '/index.html?seed=42', { waitUntil: 'load' });
    await page.waitForTimeout(600);
    const st = () => page.evaluate(() => {
      const w = window.__world;
      return { day: w.state.day, coins: w.state.coins, seeds: { ...w.state.seeds }, harvest: { ...w.state.harvest }, plot00: { ...w.state.plots[0] }, mature: w.isMature(w.state.plots[0]), tool: w.state.tool, selectedCrop: w.state.selectedCrop, muted: w.state.muted };
    });
    const click = (x, y) => page.mouse.click(x, y).then(() => page.waitForTimeout(250));
    // Quick tap: down+up with no hold, then let frames run.
    const tap = (key) => page.keyboard.press(key).then(() => page.waitForTimeout(120));

    let s = await st();
    check('game boots on day 1 with 60 coins', s.day === 1 && s.coins === 60, JSON.stringify(s));

    // '3' (carrot) x5: alternate back to '1' (radish) before each tap so every
    // trial is independently observable.
    let hits3 = 0;
    for (let i = 0; i < 5; i += 1) {
      await tap('1');
      s = await st();
      if (s.selectedCrop !== 'radish') { console.log(`  trial ${i + 1}: setup tap '1' missed, selectedCrop=${s.selectedCrop}`); }
      await tap('3');
      s = await st();
      if (s.selectedCrop === 'carrot' && s.tool === 'seed') hits3 += 1;
      else console.log(`  trial ${i + 1}: tap '3' missed, selectedCrop=${s.selectedCrop} tool=${s.tool}`);
    }
    check(`quick tap '3' selects carrot 5/5 (got ${hits3}/5)`, hits3 === 5);

    // 'Q' (water tool) x5: alternate back to 'H' (hand) before each tap.
    let hitsQ = 0;
    for (let i = 0; i < 5; i += 1) {
      await tap('h');
      s = await st();
      if (s.tool !== 'hand') { console.log(`  trial ${i + 1}: setup tap 'h' missed, tool=${s.tool}`); }
      await tap('q');
      s = await st();
      if (s.tool === 'water') hitsQ += 1;
      else console.log(`  trial ${i + 1}: tap 'q' missed, tool=${s.tool}`);
    }
    check(`quick tap 'Q' selects water tool 5/5 (got ${hitsQ}/5)`, hitsQ === 5);

    // Space (End Day) x5, rapid-fire with no wait between taps: each tap is
    // one day, so the day must advance by exactly 5 — no drops, no doubles.
    s = await st();
    const dayBeforeSpace = s.day;
    for (let i = 0; i < 5; i += 1) await page.keyboard.press('Space');
    await page.waitForTimeout(500);
    s = await st();
    check(`quick tap Space x5 advances exactly 5 days (day ${dayBeforeSpace} -> ${s.day})`, s.day === dayBeforeSpace + 5, 'day=' + s.day);

    // 'M' (mute) x5, rapid-fire: odd number of toggles from unmuted -> muted.
    s = await st();
    const mutedBefore = s.muted;
    for (let i = 0; i < 5; i += 1) await page.keyboard.press('m');
    await page.waitForTimeout(400);
    s = await st();
    check(`quick tap 'M' x5 toggles mute 5 times (muted ${mutedBefore} -> ${s.muted})`, s.muted === !mutedBefore, 'muted=' + s.muted);

    // 'R' (restart) x5: set a non-default state, tap R, expect a fresh game.
    let hitsR = 0;
    for (let i = 0; i < 5; i += 1) {
      await tap('3');
      s = await st();
      if (s.selectedCrop !== 'carrot') { console.log(`  trial ${i + 1}: setup tap '3' missed, selectedCrop=${s.selectedCrop}`); }
      await tap('r');
      s = await st();
      if (s.selectedCrop === 'radish' && s.day === 1 && s.coins === 60 && s.plot00.crop === null) hitsR += 1;
      else console.log(`  trial ${i + 1}: tap 'r' missed, day=${s.day} coins=${s.coins} selectedCrop=${s.selectedCrop}`);
    }
    check(`quick tap 'R' restarts the game 5/5 (got ${hitsR}/5)`, hitsR === 5);

    // Full keyboard flow: select -> plant -> water -> end day -> harvest -> sell.
    // Radish in spring is in-season (1 effective day), so one watered day
    // matures it; a second watered day mirrors tests/playtest.mjs.
    await tap('1');
    s = await st();
    check('flow: tap 1 selects radish + seed tool', s.selectedCrop === 'radish' && s.tool === 'seed', JSON.stringify(s));
    await click(110, 142); // plant in plot (0,0)
    s = await st();
    check('flow: click plants a radish and spends one seed', s.plot00.crop === 'radish' && s.seeds.radish === 3, JSON.stringify(s.plot00) + ' seeds=' + s.seeds.radish);
    await tap('q');
    await click(110, 142); // water
    s = await st();
    check('flow: watering sets moisture to 100', s.plot00.moisture === 100, 'moisture=' + s.plot00.moisture);
    await tap('Space');
    s = await st();
    check('flow: Space ends the day', s.day === 2, 'day=' + s.day);
    check('flow: watered radish grew after one day', s.plot00.growth >= 1, 'growth=' + s.plot00.growth);
    await click(110, 142); // water again (tool is still water)
    await tap('Space');
    s = await st();
    check('flow: radish is mature after 2 watered days', s.day === 3 && s.mature, 'day=' + s.day + ' mature=' + s.mature + ' growth=' + s.plot00.growth);
    await tap('h');
    s = await st();
    check('flow: tap H selects hand tool', s.tool === 'hand', 'tool=' + s.tool);
    await click(110, 142); // harvest
    s = await st();
    check('flow: harvesting clears the plot and adds to the basket', s.plot00.crop === null && s.harvest.radish === 1, JSON.stringify(s.plot00) + ' harvest=' + s.harvest.radish);
    const coinsBefore = s.coins;
    await click(850, 239); // sell one radish (market row, left half)
    s = await st();
    check('flow: selling a radish raises coins and empties the basket', s.coins > coinsBefore && s.harvest.radish === 0, 'coins ' + coinsBefore + ' -> ' + s.coins);

    check('console stayed clean (0 errors)', errors.length === 0, errors.join(' | '));
    await browser.close();
  } finally {
    chrome.kill();
  }
  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail === 0 ? 0 : 1);
}
main().catch((e) => { console.error(e); process.exit(1); });
