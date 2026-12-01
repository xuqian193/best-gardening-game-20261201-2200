// Sunpatch Hollow — garden model: plots, growth, weather, economy, seasons.
// Pure state + rules; no drawing, no browser. Every action returns a small
// event object so the caller can play sounds / spawn particles.
import {
  CROPS, CROP_BY_ID, ROWS, COLS, SEASONS, DAYS_PER_SEASON, DAYS_PER_YEAR,
  START_COINS, START_SEEDS, WEED_CHANCE, WILT_CHANCE, WEATHERS,
  seasonOf, dayInSeason, effectiveDays, sellPrice,
} from './config.js';
import { pick } from './random.js';

export const TOOL_SEED = 'seed';
export const TOOL_WATER = 'water';
export const TOOL_HAND = 'hand';
export const TOOL_SHOVEL = 'shovel';

export function emptyPlot() {
  return { crop: null, growth: 0, moisture: 55, weed: false, withered: false, justPlanted: 0 };
}

export function createWorld(random) {
  const plots = [];
  for (let i = 0; i < ROWS * COLS; i += 1) plots.push(emptyPlot());
  const state = {
    plots, day: 1, coins: START_COINS,
    seeds: { ...START_SEEDS }, harvest: {},
    weather: WEATHERS[0], tool: TOOL_SEED, selectedCrop: 'radish',
    showMarket: false, muted: false, message: 'Welcome to Sunpatch Hollow! Plant a seed to begin.',
    messageT: 0, nightT: 0, seasonBanner: '', seasonBannerT: 0,
    totalHarvested: 0, totalEarned: 0, daysPlayed: 0,
  };
  for (const c of CROPS) state.harvest[c.id] = 0;

  function season() { return seasonOf(state.day); }
  function plotAt(row, col) { return plots[row * COLS + col]; }
  function isMature(p) {
    if (!p.crop) return false;
    return p.growth >= effectiveDays(CROP_BY_ID[p.crop], season());
  }
  function stageOf(p) {
    if (!p.crop) return -1;
    if (isMature(p)) return 3;
    const need = effectiveDays(CROP_BY_ID[p.crop], season());
    return Math.min(2, Math.floor((p.growth / need) * 3));
  }
  function say(text) { state.message = text; state.messageT = 6; }

  function plant(row, col) {
    const p = plotAt(row, col);
    if (p.crop) return { ok: false, why: 'already planted' };
    if (p.weed) return { ok: false, why: 'clear the weeds first' };
    if (state.seeds[state.selectedCrop] <= 0) return { ok: false, why: 'no seeds — buy more at the market' };
    p.crop = state.selectedCrop; p.growth = 0; p.moisture = Math.max(p.moisture, 45);
    p.withered = false; p.justPlanted = 1;
    state.seeds[state.selectedCrop] -= 1;
    say(`Planted ${CROP_BY_ID[p.crop].name}. Water it!`);
    return { ok: true, kind: 'plant', crop: p.crop, row, col };
  }
  function water(row, col) {
    const p = plotAt(row, col);
    if (!p.crop) return { ok: false, why: 'nothing planted here' };
    if (p.moisture >= 95) return { ok: false, why: 'already soaked' };
    p.moisture = 100;
    say(`${CROP_BY_ID[p.crop].name} watered.`);
    return { ok: true, kind: 'water', row, col };
  }
  function harvest(row, col) {
    const p = plotAt(row, col);
    if (!p.crop) return { ok: false, why: 'nothing to harvest' };
    if (!isMature(p)) return { ok: false, why: `${CROP_BY_ID[p.crop].name} is not ripe yet` };
    const crop = CROP_BY_ID[p.crop];
    state.harvest[p.crop] += 1; state.totalHarvested += 1;
    const was = p.crop;
    p.crop = null; p.growth = 0; p.moisture = 50; p.weed = false; p.withered = false;
    say(`Harvested a ${crop.name}! Sell it at the market stall.`);
    return { ok: true, kind: 'harvest', crop: was, row, col };
  }
  function clearPlot(row, col) {
    const p = plotAt(row, col);
    if (p.weed) { p.weed = false; say('Weeds pulled.'); return { ok: true, kind: 'weed', row, col }; }
    if (p.withered) { p.crop = null; p.growth = 0; p.withered = false; say('Cleared the withered plant.'); return { ok: true, kind: 'clear', row, col }; }
    if (p.crop) { p.crop = null; p.growth = 0; say('Dug up the plant.'); return { ok: true, kind: 'clear', row, col }; }
    return { ok: false, why: 'nothing to dig' };
  }
  // Click a plot with the current tool; hand auto-harvests ripe crops and
  // auto-clears weeds, so the game is playable with one tool.
  function useTool(row, col) {
    const p = plotAt(row, col);
    if (state.tool === TOOL_SEED) return plant(row, col);
    if (state.tool === TOOL_WATER) return water(row, col);
    if (state.tool === TOOL_SHOVEL) return clearPlot(row, col);
    if (p.weed || p.withered) return clearPlot(row, col);
    if (p.crop && isMature(p)) return harvest(row, col);
    if (p.crop) return water(row, col);
    return plant(row, col);
  }
  function buySeed(cropId, n = 1) {
    const crop = CROP_BY_ID[cropId];
    const cost = crop.seedPrice * n;
    if (state.coins < cost) return { ok: false, why: 'not enough coins' };
    state.coins -= cost; state.seeds[cropId] += n;
    say(`Bought ${n}× ${crop.name} seed${n > 1 ? 's' : ''} for ${cost} coins.`);
    return { ok: true, kind: 'buy', crop: cropId, n };
  }
  function sellCrop(cropId, n = 1) {
    const crop = CROP_BY_ID[cropId];
    if (state.harvest[cropId] < n) return { ok: false, why: 'nothing to sell' };
    const price = sellPrice(crop, season()) * n;
    state.harvest[cropId] -= n; state.coins += price; state.totalEarned += price;
    say(`Sold ${n}× ${crop.name} for ${price} coins${season().inSeason.includes(cropId) ? ' (in-season bonus!)' : ''}.`);
    return { ok: true, kind: 'sell', crop: cropId, n, price };
  }
  function rollWeather() {
    const r = random();
    state.weather = r < 0.45 ? WEATHERS[0] : r < 0.75 ? WEATHERS[1] : WEATHERS[2];
  }
  // End the day: night falls, crops grow (or wilt), weeds sprout, season may turn.
  function endDay() {
    const events = [];
    const oldSeason = season();
    for (const p of plots) {
      if (!p.crop) { p.moisture = Math.max(0, p.moisture - 10); continue; }
      if (state.weather.id === 'rainy') p.moisture = 100;
      else p.moisture = Math.max(0, p.moisture - state.weather.dry);
      if (p.withered) continue;
      if (p.weed) { events.push('weed'); continue; } // weeds choke growth
      if (p.moisture <= 0) {
        if (random() < WILT_CHANCE) { p.withered = true; events.push('wilt'); }
        continue;
      }
      if (p.moisture >= 30) { p.growth += 1; events.push('grow'); }
      if (random() < WEED_CHANCE) { p.weed = true; events.push('weed'); }
    }
    state.day += 1; state.daysPlayed += 1; state.nightT = 1;
    rollWeather();
    const ns = season();
    if (ns.id !== oldSeason.id) {
      state.seasonBanner = `${ns.icon} ${ns.name} has arrived! ${ns.inSeason.map((id) => CROP_BY_ID[id].name).join(' & ')} grow fast now.`;
      state.seasonBannerT = 5;
      say(state.seasonBanner);
    } else {
      say(`Day ${state.day} — ${ns.name} ${dayInSeason(state.day)}. ${state.weather.label} today.`);
    }
    return { ok: true, kind: 'day', events, day: state.day, season: ns.id, weather: state.weather.id };
  }
  function reset() {
    for (let i = 0; i < plots.length; i += 1) plots[i] = emptyPlot();
    state.plots = plots;
    state.day = 1; state.coins = START_COINS; state.seeds = { ...START_SEEDS };
    for (const c of CROPS) state.harvest[c.id] = 0;
    state.weather = WEATHERS[0]; state.tool = TOOL_SEED; state.selectedCrop = 'radish';
    state.showMarket = false; state.totalHarvested = 0; state.totalEarned = 0; state.daysPlayed = 0;
    state.nightT = 0; state.seasonBanner = ''; state.seasonBannerT = 0;
    say('A fresh spring morning. Plant a seed to begin.');
  }
  function tick(dt) {
    if (state.messageT > 0) state.messageT -= dt;
    if (state.seasonBannerT > 0) state.seasonBannerT -= dt;
    if (state.nightT > 0) state.nightT = Math.max(0, state.nightT - dt * 1.4);
    for (const p of plots) if (p.justPlanted > 0) p.justPlanted = Math.max(0, p.justPlanted - dt * 2);
  }
  return {
    state, season, plotAt, isMature, stageOf, plant, water, harvest, clearPlot,
    useTool, buySeed, sellCrop, endDay, reset, tick, say,
    dayInSeason: () => dayInSeason(state.day),
    priceOf: (cropId) => sellPrice(CROP_BY_ID[cropId], season()),
  };
}
export { SEASONS };
