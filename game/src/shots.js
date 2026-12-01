// Screenshot scenes (?shot=spring|planting|harvest|autumn): stage a real world
// state with the game's own rules, then let the normal renderer paint it.
// Deterministic: same seed, same frame. No shot-only art is drawn here.
import { CROPS, SEASONS, WEATHERS, effectiveDays } from './config.js';
import { TOOL_SEED, TOOL_WATER, TOOL_HAND } from './world.js';

// Put a crop in a plot at a chosen growth stage (0 seed .. 3 mature).
function stagePlot(world, row, col, cropId, stage) {
  const p = world.plotAt(row, col);
  p.crop = cropId; p.weed = false; p.withered = false;
  const need = effectiveDays({ id: cropId, days: CROPS.find((c) => c.id === cropId).days }, world.season());
  p.growth = stage === 0 ? 0 : stage === 1 ? Math.ceil(need / 3) : stage === 2 ? Math.ceil((need * 2) / 3) : need;
  p.moisture = 55 + ((row * 7 + col * 13) % 40);
}
function scatterStages(world, plan) {
  // plan: rows of [cropId, stage] per column
  plan.forEach((rowPlan, r) => rowPlan.forEach(([cropId, stage], c) => stagePlot(world, r, c, cropId, stage)));
}

export function stageShot(world, name) {
  const s = world.state;
  if (name === 'spring') {
    s.day = 4; s.weather = WEATHERS[0]; s.coins = 128;
    s.seeds = { radish: 5, lettuce: 4, carrot: 3, tomato: 3, sunflower: 2, pumpkin: 2 };
    s.harvest = { radish: 3, lettuce: 2, carrot: 1, tomato: 0, sunflower: 0, pumpkin: 0 };
    s.tool = TOOL_WATER; s.selectedCrop = 'lettuce';
    scatterStages(world, [
      [['radish', 0], ['lettuce', 1], ['carrot', 2], ['tomato', 3], ['radish', 1], ['sunflower', 2]],
      [['lettuce', 2], ['radish', 3], ['carrot', 1], ['pumpkin', 2], ['tomato', 1], ['lettuce', 0]],
      [['carrot', 3], ['tomato', 2], ['lettuce', 3], ['radish', 2], ['sunflower', 3], ['carrot', 0]],
      [['pumpkin', 1], ['sunflower', 1], ['radish', 0], ['lettuce', 2], ['carrot', 2], ['tomato', 0]],
    ]);
    world.plotAt(1, 2).weed = true;
    world.say('Spring Day 4 — the beds are coming alive. Water the thirsty ones!');
    return { mouse: { x: 320, y: 210, inside: true }, forceMessage: true, waterDrops: { x: 320, y: 210 } };
  }
  if (name === 'planting') {
    s.day = 2; s.weather = WEATHERS[1]; s.coins = 74;
    s.seeds = { radish: 6, lettuce: 5, carrot: 4, tomato: 4, sunflower: 2, pumpkin: 1 };
    s.harvest = { radish: 0, lettuce: 0, carrot: 0, tomato: 0, sunflower: 0, pumpkin: 0 };
    s.tool = TOOL_WATER; s.selectedCrop = 'tomato';
    scatterStages(world, [
      [['radish', 1], ['lettuce', 0], ['carrot', 0], ['tomato', 0], ['radish', 0], ['lettuce', 1]],
      [['lettuce', 1], ['radish', 0], ['carrot', 1], ['tomato', 0], ['lettuce', 0], ['radish', 1]],
      [['carrot', 0], ['tomato', 0], ['lettuce', 0], ['radish', 0], ['carrot', 0], ['tomato', 1]],
      [['radish', 0], ['lettuce', 0], ['carrot', 0], ['tomato', 0], ['radish', 0], ['lettuce', 0]],
    ]);
    world.say('Fresh seeds in the soil — water them and watch them sprout!');
    return { mouse: { x: 400, y: 300, inside: true }, forceMessage: true, waterDrops: { x: 400, y: 300 } };
  }
  if (name === 'harvest') {
    s.day = 20; s.weather = WEATHERS[0]; s.coins = 486; // day 20 = Autumn day 6
    s.seeds = { radish: 2, lettuce: 2, carrot: 3, tomato: 4, sunflower: 3, pumpkin: 2 };
    s.harvest = { radish: 6, lettuce: 4, carrot: 5, tomato: 8, sunflower: 3, pumpkin: 5 };
    s.tool = TOOL_HAND; s.selectedCrop = 'pumpkin'; s.showMarket = true;
    scatterStages(world, [
      [['tomato', 3], ['pumpkin', 3], ['sunflower', 3], ['tomato', 3], ['pumpkin', 3], ['carrot', 3]],
      [['pumpkin', 3], ['tomato', 3], ['carrot', 2], ['sunflower', 3], ['tomato', 3], ['pumpkin', 2]],
      [['sunflower', 3], ['pumpkin', 3], ['tomato', 3], ['carrot', 3], ['sunflower', 2], ['tomato', 3]],
      [['tomato', 2], ['carrot', 3], ['pumpkin', 3], ['tomato', 3], ['pumpkin', 3], ['sunflower', 3]],
    ]);
    world.say('Harvest day! Ripe crops glow gold — pick them and sell at the stall.');
    return { mouse: { x: 110, y: 142, inside: true }, forceMessage: true, waterDrops: null }; // hover the ripe tomato (0,0)
  }
  // autumn (default)
  s.day = 17; s.weather = WEATHERS[1]; s.coins = 352; // day 17 = Autumn day 3
  s.seeds = { radish: 3, lettuce: 3, carrot: 5, tomato: 2, sunflower: 2, pumpkin: 4 };
  s.harvest = { radish: 4, lettuce: 3, carrot: 7, tomato: 5, sunflower: 2, pumpkin: 6 };
  s.tool = TOOL_HAND; s.selectedCrop = 'pumpkin';
  s.seasonBanner = '🍂 Autumn has arrived! Pumpkin & Carrot grow fast now.';
  s.seasonBannerT = 99;
  scatterStages(world, [
    [['pumpkin', 3], ['carrot', 3], ['pumpkin', 2], ['carrot', 2], ['pumpkin', 3], ['lettuce', 2]],
    [['carrot', 3], ['pumpkin', 3], ['lettuce', 3], ['carrot', 3], ['pumpkin', 1], ['carrot', 2]],
    [['pumpkin', 2], ['carrot', 3], ['pumpkin', 3], ['lettuce', 2], ['carrot', 3], ['pumpkin', 3]],
    [['lettuce', 3], ['pumpkin', 3], ['carrot', 2], ['pumpkin', 3], ['carrot', 3], ['lettuce', 1]],
  ]);
  world.say('Autumn Day 3 — pumpkins are fat and the market pays well.');
  return { mouse: { x: 110, y: 142, inside: true }, forceMessage: true, waterDrops: null }; // hover the ripe pumpkin (0,0), clear of the banner
}
export { SEASONS };
