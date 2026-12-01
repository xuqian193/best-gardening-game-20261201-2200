// Real playtest: headless Chrome + playwright-core, drives the actual game
// with mouse clicks and reads back window.__world state. Run: node tests/playtest.mjs
// Exit 0 only when every assertion passes and the console stayed clean.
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
const CDP_PORT = 9343;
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
    '--user-data-dir=/home/hatch/workspace/makefun/tools/chrome-profiles/sunpatch-test',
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
      return { day: w.state.day, coins: w.state.coins, seeds: { ...w.state.seeds }, harvest: { ...w.state.harvest }, plot00: { ...w.state.plots[0] }, mature: w.isMature(w.state.plots[0]), tool: w.state.tool };
    });
    const click = (x, y) => page.mouse.click(x, y).then(() => page.waitForTimeout(250));

    let s = await st();
    check('game boots on day 1 with 60 coins', s.day === 1 && s.coins === 60, JSON.stringify(s));
    check('plot (0,0) starts empty', s.plot00.crop === null);

    // Plant a radish: click the radish seed slot, then plot (0,0).
    await click(115, 576); // radish seed slot
    await click(110, 142); // plot (0,0)
    s = await st();
    check('clicking plants a radish and spends one seed', s.plot00.crop === 'radish' && s.seeds.radish === 3, JSON.stringify(s.plot00) + ' seeds=' + s.seeds.radish);

    // Water it: water tool button, then the plot.
    await click(960, 157); // water tool
    await click(110, 142);
    s = await st();
    check('watering sets moisture to 100', s.plot00.moisture === 100, 'moisture=' + s.plot00.moisture);

    // End day twice (water again before the second night so it keeps growing).
    await click(1008, 456); // End Day
    s = await st();
    check('End Day advances the day', s.day === 2, 'day=' + s.day);
    check('watered radish grew after one day', s.plot00.growth >= 1, 'growth=' + s.plot00.growth);
    await click(110, 142); // hand/water: plot has crop, hand tool waters it (tool is still water)
    await click(1008, 456);
    s = await st();
    check('radish is mature after 2 watered days', s.day === 3 && s.mature, 'day=' + s.day + ' mature=' + s.mature + ' growth=' + s.plot00.growth);

    // Harvest with the hand tool (buttons at x=808+i*104, w=96: hand is index 2, centre 1064).
    await click(1064, 157); // hand tool centre
    s = await st();
    check('hand tool selected', s.tool === 'hand', 'tool=' + s.tool);
    await click(110, 142); // harvest the ripe radish
    s = await st();
    check('harvesting clears the plot and adds to the basket', s.plot00.crop === null && s.harvest.radish === 1, JSON.stringify(s.plot00) + ' harvest=' + s.harvest.radish);

    // Sell the radish via its market row (left half = sell; radish row y 196..226).
    const coinsBefore = s.coins;
    await click(850, 239);
    s = await st();
    check('selling a radish raises coins and empties the basket', s.coins > coinsBefore && s.harvest.radish === 0, 'coins ' + coinsBefore + ' -> ' + s.coins);

    // Buy a seed via the market row right half (pumpkin row y 196+5*34=366..396).
    const coinsBeforeBuy = s.coins;
    const seedsBefore = s.seeds.pumpkin;
    await click(1100, 389);
    s = await st();
    check('buying a pumpkin seed spends coins and adds a seed', s.coins === coinsBeforeBuy - 18 && s.seeds.pumpkin === seedsBefore + 1, 'coins=' + s.coins + ' seeds=' + s.seeds.pumpkin);

    check('console stayed clean (0 errors)', errors.length === 0, errors.join(' | '));
    await browser.close();
  } finally {
    chrome.kill();
  }
  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail === 0 ? 0 : 1);
}
main().catch((e) => { console.error(e); process.exit(1); });
