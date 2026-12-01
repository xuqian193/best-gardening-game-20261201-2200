// Sunpatch Hollow — all canvas drawing: garden beds, plants at every stage,
// HUD, season calendar, seed & harvest bars, market stall, particles, cursor.
import { W, H, CROPS, CROP_BY_ID, STAGE_NAMES, SEASONS, DAYS_PER_SEASON, LAYOUT, plotRect, ROWS, COLS, effectiveDays } from './config.js';
import { TOOL_SEED, TOOL_WATER, TOOL_HAND, TOOL_SHOVEL } from './world.js';

export const SCREEN_PLAY = 'play';
const SEED_SLOT = { x: 40, y: 548, w: 150, h: 56, gap: 8 };
const HARVEST_SLOT = { x: 40, y: 640, w: 150, h: 48, gap: 8 };
export function seedSlotRect(i) { return { x: SEED_SLOT.x + i * (SEED_SLOT.w + SEED_SLOT.gap), y: SEED_SLOT.y, w: SEED_SLOT.w, h: SEED_SLOT.h }; }
export function harvestSlotRect(i) { return { x: HARVEST_SLOT.x + i * (HARVEST_SLOT.w + HARVEST_SLOT.gap), y: HARVEST_SLOT.y, w: HARVEST_SLOT.w, h: HARVEST_SLOT.h }; }
export function toolButtonRect(i) { return { x: 808 + i * 104, y: 134, w: 96, h: 46 }; }
export function marketRowRect(i) { return { x: 808, y: 224 + i * 30, w: 400, h: 28 }; }

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function circle(ctx, x, y, r, color) { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); }
function leaf(ctx, x, y, len, ang, color) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.fillStyle = color;
  ctx.beginPath(); ctx.ellipse(0, -len / 2, len * 0.32, len / 2, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const particles = [];
  let time = 0;
  function spawnWater(x, y) {
    for (let i = 0; i < 10; i += 1) particles.push({ x: x + (Math.random() - 0.5) * 26, y, vx: (Math.random() - 0.5) * 20, vy: 60 + Math.random() * 60, life: 0.55, max: 0.55, kind: 'drop', color: '#5db8e8', text: '' });
  }
  function spawnSoil(x, y) {
    for (let i = 0; i < 8; i += 1) particles.push({ x, y, vx: (Math.random() - 0.5) * 70, vy: -30 - Math.random() * 50, life: 0.5, max: 0.5, kind: 'dot', color: '#7a5230', text: '' });
  }
  function spawnCoins(x, y, text) {
    particles.push({ x, y, vx: 0, vy: -34, life: 1.1, max: 1.1, kind: 'text', color: '#f7c948', text });
  }
  function drawPlant(p, cx, baseY, cellW) {
    const crop = CROP_BY_ID[p.crop];
    const stage = p.stage;
    const s = cellW / 108;
    if (stage === 0) {
      circle(ctx, cx - 12 * s, baseY - 4, 3.5 * s, '#d9c08a'); circle(ctx, cx + 8 * s, baseY - 6, 3.5 * s, '#d9c08a'); circle(ctx, cx + 2 * s, baseY - 2, 3 * s, '#c9a86a');
      return;
    }
    if (stage === 1) {
      ctx.strokeStyle = crop.leaf; ctx.lineWidth = 3 * s;
      for (const dx of [-10, 8]) { ctx.beginPath(); ctx.moveTo(cx + dx * s, baseY); ctx.quadraticCurveTo(cx + dx * s, baseY - 14 * s, cx + (dx + 4) * s, baseY - 18 * s); ctx.stroke(); }
      leaf(ctx, cx - 8 * s, baseY - 16 * s, 12 * s, -0.7, crop.leaf); leaf(ctx, cx + 8 * s, baseY - 16 * s, 12 * s, 0.7, crop.leaf);
      return;
    }
    const hgt = stage === 2 ? 30 : 44;
    ctx.strokeStyle = '#2f7a33'; ctx.lineWidth = 4 * s;
    ctx.beginPath(); ctx.moveTo(cx, baseY); ctx.lineTo(cx, baseY - hgt * s); ctx.stroke();
    leaf(ctx, cx - 6 * s, baseY - hgt * 0.55 * s, 18 * s, -0.9, crop.leaf);
    leaf(ctx, cx + 6 * s, baseY - hgt * 0.7 * s, 18 * s, 0.9, crop.leaf);
    leaf(ctx, cx, baseY - hgt * 0.4 * s, 16 * s, 0.2, crop.leaf);
    if (crop.id === 'sunflower') {
      const fy = baseY - hgt * s - 6 * s;
      for (let i = 0; i < 8; i += 1) { const a = (i / 8) * Math.PI * 2; leaf(ctx, cx + Math.cos(a) * 12 * s, fy + Math.sin(a) * 12 * s, 12 * s, a, '#f7c948'); }
      circle(ctx, cx, fy, 10 * s, '#8a5a1e'); circle(ctx, cx, fy, 5 * s, '#5c3a12');
    } else if (crop.id === 'pumpkin') {
      circle(ctx, cx - 14 * s, baseY - 8 * s, stage === 3 ? 13 * s : 7 * s, crop.fruit);
      circle(ctx, cx + 14 * s, baseY - 8 * s, stage === 3 ? 12 * s : 6 * s, crop.fruit);
      if (stage === 3) { ctx.strokeStyle = '#c25e10'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx - 14 * s, baseY - 8 * s, 7 * s, 0.3, 2.4); ctx.stroke(); }
    } else if (crop.id === 'lettuce') {
      circle(ctx, cx, baseY - 14 * s, stage === 3 ? 16 * s : 10 * s, crop.leaf);
      circle(ctx, cx - 8 * s, baseY - 10 * s, 8 * s, '#a8d94e'); circle(ctx, cx + 8 * s, baseY - 10 * s, 8 * s, '#8fbf3a');
    } else if (crop.id === 'carrot') {
      ctx.fillStyle = crop.fruit;
      ctx.beginPath(); ctx.moveTo(cx - 6 * s, baseY - 12 * s); ctx.lineTo(cx + 6 * s, baseY - 12 * s); ctx.lineTo(cx, baseY - 2); ctx.closePath(); ctx.fill();
    } else if (crop.id === 'radish') {
      circle(ctx, cx, baseY - 8 * s, stage === 3 ? 10 * s : 6 * s, crop.fruit);
    } else if (crop.id === 'tomato') {
      const n = stage === 3 ? 3 : 1;
      for (let i = 0; i < n; i += 1) circle(ctx, cx + [-14, 10, 0][i] * s, baseY - (16 + (i % 2) * 10) * s, 7 * s, crop.fruit);
    }
    if (stage === 3) {
      ctx.strokeStyle = 'rgba(247,201,72,0.9)'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(cx, baseY - 18 * s, 30 * s, 0, Math.PI * 2); ctx.stroke();
    }
  }
  function drawCropIcon(crop, x, y, r) {
    if (crop.id === 'sunflower') { for (let i = 0; i < 8; i += 1) { const a = (i / 8) * Math.PI * 2; leaf(ctx, x + Math.cos(a) * r * 0.7, y + Math.sin(a) * r * 0.7, r * 0.7, a, '#f7c948'); } circle(ctx, x, y, r * 0.55, '#8a5a1e'); }
    else if (crop.id === 'pumpkin') circle(ctx, x, y, r, crop.fruit);
    else if (crop.id === 'lettuce') { circle(ctx, x, y, r, crop.leaf); circle(ctx, x - r * 0.4, y - r * 0.2, r * 0.5, '#a8d94e'); }
    else if (crop.id === 'carrot') { ctx.fillStyle = crop.fruit; ctx.beginPath(); ctx.moveTo(x - r * 0.6, y - r * 0.4); ctx.lineTo(x + r * 0.6, y - r * 0.4); ctx.lineTo(x, y + r * 0.9); ctx.closePath(); ctx.fill(); leaf(ctx, x, y - r * 0.5, r * 0.8, 0, crop.leaf); }
    else if (crop.id === 'radish') { circle(ctx, x, y + r * 0.2, r * 0.8, crop.fruit); leaf(ctx, x, y - r * 0.6, r * 0.9, 0, crop.leaf); }
    else if (crop.id === 'tomato') { circle(ctx, x - r * 0.3, y, r * 0.6, crop.fruit); circle(ctx, x + r * 0.4, y + r * 0.2, r * 0.55, crop.fruit); }
  }

  function draw(state, world, input, opts = {}) {
    time += 0.016;
    ctx.clearRect(0, 0, W, H);
    const season = world.season();
    const autumn = season.id === 'autumn';
    const winter = season.id === 'winter';
    // Grass background
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, autumn ? '#c98a3a' : winter ? '#b9d3c0' : '#8fc25e');
    bg.addColorStop(1, autumn ? '#a86f2c' : winter ? '#9dbfa8' : '#6da844');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    // Decorative sunflowers along the left edge + fence posts
    for (let i = 0; i < 4; i += 1) { const y = 140 + i * 110; ctx.strokeStyle = '#2f7a33'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(18, y + 22); ctx.lineTo(18, y - 8); ctx.stroke(); for (let k = 0; k < 8; k += 1) { const a = (k / 8) * Math.PI * 2; leaf(ctx, 18 + Math.cos(a) * 9, y - 12 + Math.sin(a) * 9, 9, a, '#f7c948'); } circle(ctx, 18, y - 12, 7, '#8a5a1e'); }
    // Pond (top-right of the garden backdrop, inside right panel header)
    // NOTE: the pond itself is drawn in the bottom bar (see below); this spot
    // is covered by the right panel, so nothing is drawn here.
    // --- Top bar ---
    ctx.fillStyle = 'rgba(46,74,38,0.92)'; ctx.fillRect(0, 0, W, 72);
    ctx.fillStyle = '#ffe9a8'; ctx.font = 'bold 26px sans-serif'; ctx.fillText('☀ Sunpatch Hollow', 20, 44);
    // Season calendar: four season boxes with 7 day dots
    SEASONS.forEach((s, si) => {
      const x = 330 + si * 128; const cur = s.id === season.id;
      ctx.fillStyle = cur ? '#fff3c4' : 'rgba(255,255,255,0.14)';
      rr(ctx, x, 10, 120, 52, 8); ctx.fill();
      if (cur) { ctx.strokeStyle = '#f7c948'; ctx.lineWidth = 3; rr(ctx, x, 10, 120, 52, 8); ctx.stroke(); }
      ctx.fillStyle = cur ? '#3a2a10' : '#e8f2d8'; ctx.font = 'bold 17px sans-serif';
      ctx.fillText(`${s.icon} ${s.name}`, x + 10, 31);
      for (let d = 0; d < DAYS_PER_SEASON; d += 1) {
        const done = cur && d < world.dayInSeason() - 1;
        const today = cur && d === world.dayInSeason() - 1;
        ctx.fillStyle = today ? '#e07b2e' : done ? s.color : 'rgba(0,0,0,0.25)';
        ctx.beginPath(); ctx.arc(x + 14 + d * 15, 48, today ? 6 : 4.5, 0, Math.PI * 2); ctx.fill();
      }
    });
    // Weather + day + coins
    ctx.fillStyle = '#e8f2d8'; ctx.font = 'bold 19px sans-serif';
    ctx.fillText(`${state.weather.icon} ${state.weather.label}`, 856, 30);
    ctx.fillText(`Day ${state.day} / 28`, 856, 56);
    ctx.fillStyle = '#f7c948'; ctx.font = 'bold 24px sans-serif';
    ctx.fillText(`🪙 ${state.coins}`, 1050, 45);
    ctx.fillStyle = '#e8f2d8'; ctx.font = '17px sans-serif'; ctx.fillText('coins', 1050, 64);
    // --- Garden beds ---
    const g = LAYOUT.garden;
    ctx.fillStyle = '#8a5a2e'; rr(ctx, g.x - 14, g.y - 14, COLS * (g.cellW + g.gapX) - g.gapX + 28, ROWS * (g.cellH + g.gapY) - g.gapY + 28, 14); ctx.fill();
    ctx.fillStyle = '#a06a35'; rr(ctx, g.x - 8, g.y - 8, COLS * (g.cellW + g.gapX) - g.gapX + 16, ROWS * (g.cellH + g.gapY) - g.gapY + 16, 10); ctx.fill();
    for (let r = 0; r < ROWS; r += 1) for (let c = 0; c < COLS; c += 1) {
      const rect = plotRect(r, c);
      const p = world.plotAt(r, c);
      const wet = p.moisture > 60;
      ctx.fillStyle = p.withered ? '#6b4a26' : wet ? '#5d3d1e' : '#7a5230';
      rr(ctx, rect.x, rect.y, rect.w, rect.h, 8); ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 2; rr(ctx, rect.x, rect.y, rect.w, rect.h, 8); ctx.stroke();
      // soil furrows
      ctx.strokeStyle = 'rgba(0,0,0,0.18)';
      for (let f = 1; f <= 2; f += 1) { ctx.beginPath(); ctx.moveTo(rect.x + 8, rect.y + f * 30); ctx.lineTo(rect.x + rect.w - 8, rect.y + f * 30); ctx.stroke(); }
      if (p.crop) drawPlant({ ...p, stage: world.stageOf(p) }, rect.x + rect.w / 2, rect.y + rect.h - 16, rect.w);
      if (p.weed) {
        ctx.strokeStyle = '#2e7d32'; ctx.lineWidth = 3;
        for (const dx of [-24, -6, 14, 28]) { ctx.beginPath(); ctx.moveTo(rect.x + rect.w / 2 + dx, rect.y + rect.h - 10); ctx.quadraticCurveTo(rect.x + rect.w / 2 + dx + 4, rect.y + rect.h - 34, rect.x + rect.w / 2 + dx + 10, rect.y + rect.h - 40); ctx.stroke(); }
        ctx.fillStyle = '#fff'; ctx.font = 'bold 15px sans-serif'; ctx.fillText('🌿 weed!', rect.x + 8, rect.y + 18);
      }
      if (p.withered) { ctx.fillStyle = '#ffd9a0'; ctx.font = 'bold 15px sans-serif'; ctx.fillText('🥀 withered', rect.x + 8, rect.y + 18); }
      // moisture bar
      ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(rect.x + 8, rect.y + rect.h - 8, rect.w - 16, 5);
      ctx.fillStyle = p.moisture > 60 ? '#4aa3df' : p.moisture > 25 ? '#7fb8d8' : '#d88a4a';
      ctx.fillRect(rect.x + 8, rect.y + rect.h - 8, (rect.w - 16) * (p.moisture / 100), 5);
      // hover highlight
      if (input.mouse.inside && input.mouse.x >= rect.x && input.mouse.x < rect.x + rect.w && input.mouse.y >= rect.y && input.mouse.y < rect.y + rect.h) {
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; rr(ctx, rect.x, rect.y, rect.w, rect.h, 8); ctx.stroke();
      }
    }
    // Butterflies
    for (let i = 0; i < 3; i += 1) {
      const bx = 200 + ((time * 22 + i * 260) % 480); const by = 120 + Math.sin(time * 2 + i * 2) * 14 + i * 40;
      const flap = Math.sin(time * 10 + i) * 0.5;
      ctx.fillStyle = ['#ff9ecf', '#b78cff', '#ffd23f'][i];
      ctx.beginPath(); ctx.ellipse(bx - 6, by, 7, 5 - flap * 3, -0.5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(bx + 6, by, 7, 5 - flap * 3, 0.5, 0, Math.PI * 2); ctx.fill();
    }
    // Autumn leaves drifting
    if (autumn) for (let i = 0; i < 12; i += 1) { const lx = (i * 97 + time * 14) % W; const ly = 90 + ((i * 53 + time * 30) % 560); circle(ctx, lx, ly, 4, i % 2 ? '#e07b2e' : '#f7c948'); }
    // --- Right panel: tools + market ---
    const rp = LAYOUT.rightPanel;
    ctx.fillStyle = 'rgba(255,248,225,0.96)'; rr(ctx, rp.x, rp.y, rp.w, 312, 12); ctx.fill();
    ctx.fillStyle = '#3a2a10'; ctx.font = 'bold 19px sans-serif'; ctx.fillText('Tools — Q water · H hand · X shovel', rp.x + 16, rp.y + 22);
    const tools = [
      { id: TOOL_SEED, label: '🌱 Seeds', key: 'B' },
      { id: TOOL_WATER, label: '💧 Water', key: 'Q' },
      { id: TOOL_HAND, label: '✋ Hand', key: 'H' },
      { id: TOOL_SHOVEL, label: '⛏ Shovel', key: 'X' },
    ];
    tools.forEach((t, i) => {
      const b = toolButtonRect(i);
      const active = state.tool === t.id;
      ctx.fillStyle = active ? '#f7c948' : '#e8ddc0'; rr(ctx, b.x, b.y, b.w, b.h, 8); ctx.fill();
      if (active) { ctx.strokeStyle = '#8a5a1e'; ctx.lineWidth = 3; rr(ctx, b.x, b.y, b.w, b.h, 8); ctx.stroke(); }
      ctx.fillStyle = '#3a2a10'; ctx.font = 'bold 16px sans-serif'; ctx.fillText(t.label, b.x + 8, b.y + 20); ctx.font = '14px sans-serif'; ctx.fillText(`[${t.key}]`, b.x + 8, b.y + 38);
    });
    ctx.fillStyle = '#3a2a10'; ctx.font = 'bold 19px sans-serif'; ctx.fillText('🛒 Market stall — left sells, right buys', rp.x + 16, 202);
    ctx.font = '15px sans-serif'; ctx.fillText('★ in season: +50% price, grows 1 day faster.', rp.x + 16, 220);
    CROPS.forEach((crop, i) => {
      const row = marketRowRect(i);
      const price = world.priceOf(crop.id);
      const inSeason = season.inSeason.includes(crop.id);
      ctx.fillStyle = i % 2 ? '#f3e9c8' : '#fff8e1'; ctx.fillRect(row.x, row.y, row.w, row.h);
      drawCropIcon(crop, row.x + 16, row.y + 15, 9);
      ctx.fillStyle = '#3a2a10'; ctx.font = '17px sans-serif';
      ctx.fillText(`${crop.name}${inSeason ? ' ★' : ''}`, row.x + 32, row.y + 19);
      ctx.fillText(`sell ${price}c`, row.x + 150, row.y + 19);
      ctx.fillText(`seed ${crop.seedPrice}c`, row.x + 240, row.y + 19);
      ctx.fillStyle = '#3a2a10'; ctx.font = 'bold 15px sans-serif';
      ctx.fillText(`have ${state.harvest[crop.id]}`, row.x + 330, row.y + 19);
    });
    // End Day button
    const eb = LAYOUT.endDayBtn;
    ctx.fillStyle = '#2e7d32'; rr(ctx, eb.x, eb.y, eb.w, eb.h, 12); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 26px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(`🌙 End Day  ${state.day}  [Space]`, eb.x + eb.w / 2, eb.y + 40); ctx.textAlign = 'left';
    ctx.fillStyle = '#fff'; ctx.font = '16px sans-serif';
    ctx.fillText('M mute · R restart · 1–6 pick a seed', rp.x + 16, eb.y + 76);
    // --- Bottom bar: seeds + harvest ---
    const bb = LAYOUT.bottomBar;
    ctx.fillStyle = 'rgba(46,74,38,0.92)'; rr(ctx, bb.x, bb.y, bb.w, bb.h, 12); ctx.fill();
    ctx.fillStyle = '#ffe9a8'; ctx.font = 'bold 19px sans-serif'; ctx.fillText('🌱 Seed pouch — click a seed, then click an empty bed  (keys 1–6)', 40, 534);
    CROPS.forEach((crop, i) => {
      const s = seedSlotRect(i);
      const selected = state.selectedCrop === crop.id;
      const seedTool = selected && state.tool === TOOL_SEED;
      ctx.fillStyle = seedTool ? '#f7c948' : selected ? '#f3e9c8' : '#fff8e1'; rr(ctx, s.x, s.y, s.w, s.h, 8); ctx.fill();
      if (selected) { ctx.strokeStyle = seedTool ? '#fff' : '#f7c948'; ctx.lineWidth = 3; rr(ctx, s.x, s.y, s.w, s.h, 8); ctx.stroke(); }
      drawCropIcon(crop, s.x + 22, s.y + 28, 13);
      ctx.fillStyle = '#3a2a10'; ctx.font = 'bold 17px sans-serif'; ctx.fillText(crop.name, s.x + 42, s.y + 22);
      ctx.font = '16px sans-serif'; ctx.fillText(`×${state.seeds[crop.id]}  ·  ${crop.seedPrice}c`, s.x + 42, s.y + 44);
    });
    ctx.fillStyle = '#ffe9a8'; ctx.font = 'bold 19px sans-serif'; ctx.fillText('🧺 Harvest basket — sell at the market stall', 40, 628);
    CROPS.forEach((crop, i) => {
      const s = harvestSlotRect(i);
      ctx.fillStyle = '#fff8e1'; rr(ctx, s.x, s.y, s.w, s.h, 8); ctx.fill();
      drawCropIcon(crop, s.x + 22, s.y + 24, 12);
      ctx.fillStyle = '#3a2a10'; ctx.font = 'bold 17px sans-serif'; ctx.fillText(crop.name, s.x + 42, s.y + 21);
      ctx.font = '16px sans-serif'; ctx.fillText(`×${state.harvest[crop.id]}  ·  sells ${world.priceOf(crop.id)}c`, s.x + 42, s.y + 41);
    });
    // Scarecrow + pond in the empty right end of the bottom bar (drawn after it).
    const sx = 1180, sy = 672;
    ctx.strokeStyle = '#8a6a3a'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(sx, sy - 44); ctx.lineTo(sx, sy); ctx.moveTo(sx - 16, sy - 28); ctx.lineTo(sx + 16, sy - 28); ctx.stroke();
    circle(ctx, sx, sy - 52, 10, '#f2c98a');
    ctx.fillStyle = '#c25e10'; ctx.beginPath(); ctx.moveTo(sx - 13, sy - 60); ctx.lineTo(sx + 13, sy - 60); ctx.lineTo(sx, sy - 72); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#3f7a3a'; ctx.fillRect(sx - 16, sy - 32, 32, 24);
    ctx.fillStyle = '#6fc3e8'; ctx.beginPath(); ctx.ellipse(1060, 668, 44, 15, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#3f8fb5'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#dff3ff'; ctx.font = '15px sans-serif'; ctx.fillText('pond', 1044, 640);
    // Message line
    if (state.messageT > 0 || opts.forceMessage) {
      ctx.fillStyle = 'rgba(0,0,0,0.55)'; rr(ctx, 330, 74, 620, 22, 8); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.font = '16px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(state.message, 640, 90); ctx.textAlign = 'left';
    }
    // Season banner — thin strip in the gap between the top bar (ends y=72)
    // and the garden beds (start y=96), exactly over the message line, so it
    // never covers a plot. Same rect as the message pill it replaces here.
    if (state.seasonBannerT > 0) {
      ctx.fillStyle = 'rgba(255,243,196,0.97)'; rr(ctx, 330, 74, 620, 22, 8); ctx.fill();
      ctx.strokeStyle = '#e07b2e'; ctx.lineWidth = 2; rr(ctx, 330, 74, 620, 22, 8); ctx.stroke();
      ctx.fillStyle = '#3a2a10'; ctx.font = 'bold 16px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(state.seasonBanner, 640, 90); ctx.textAlign = 'left';
    }
    // Tooltip on hovered plot
    if (input.mouse.inside && !opts.hideTooltip) {
      const hp = hoverPlot(input);
      if (hp) {
        const p = world.plotAt(hp.row, hp.col);
        const lines = p.crop
          ? [`${CROP_BY_ID[p.crop].name} — ${STAGE_NAMES[world.stageOf(p)]}${world.isMature(p) ? ' (ripe!)' : ''}`, `Moisture ${Math.round(p.moisture)}%${p.weed ? ' · weedy' : ''}${p.withered ? ' · withered' : ''}`, `Grows in ${effectiveDays(CROP_BY_ID[p.crop], world.season())} days here · sells ${world.priceOf(p.crop)}c`]
          : ['Empty bed', 'Click to plant a seed', 'Moisture ' + Math.round(p.moisture) + '%'];
        const tw = 300, th = 26 + lines.length * 22;
        let tx = Math.min(input.mouse.x + 18, W - tw - 8), ty = Math.min(input.mouse.y + 14, H - th - 8);
        ctx.fillStyle = 'rgba(20,30,16,0.92)'; rr(ctx, tx, ty, tw, th, 8); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.font = 'bold 16px sans-serif'; ctx.fillText(lines[0], tx + 12, ty + 24);
        ctx.font = '15px sans-serif'; ctx.fillStyle = '#d8e8c8';
        lines.slice(1).forEach((l, i) => ctx.fillText(l, tx + 12, ty + 48 + i * 22));
      }
    }
    // Watering-can cursor + droplets
    if (state.tool === TOOL_WATER && input.mouse.inside) {
      const mx = input.mouse.x, my = input.mouse.y;
      ctx.fillStyle = '#5b8fd6'; rr(ctx, mx - 26, my - 26, 40, 24, 6); ctx.fill();
      ctx.fillStyle = '#3a6db0'; ctx.beginPath(); ctx.moveTo(mx + 14, my - 20); ctx.lineTo(mx + 30, my - 6); ctx.lineTo(mx + 26, my - 2); ctx.lineTo(mx + 10, my - 10); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#7fc4f0';
      for (let i = 0; i < 4; i += 1) circle(ctx, mx + 22 + i * 7, my + 8 + ((time * 60 + i * 9) % 26), 3, '#7fc4f0');
    }
    // Particles
    for (const pt of particles) {
      const a = Math.max(0, pt.life / pt.max);
      if (pt.kind === 'text') { ctx.globalAlpha = a; ctx.fillStyle = pt.color; ctx.font = 'bold 22px sans-serif'; ctx.fillText(pt.text, pt.x, pt.y); ctx.globalAlpha = 1; }
      else { ctx.globalAlpha = a; circle(ctx, pt.x, pt.y, pt.kind === 'drop' ? 3.5 : 3, pt.color); ctx.globalAlpha = 1; }
    }
    // Night transition
    if (state.nightT > 0) {
      const a = state.nightT > 0.5 ? (state.nightT - 0.5) * 2 : state.nightT * 2;
      ctx.fillStyle = `rgba(10,16,48,${0.55 * a})`; ctx.fillRect(0, 0, W, H);
      if (state.nightT > 0.35 && state.nightT < 0.65) { ctx.fillStyle = '#fff'; ctx.font = 'bold 34px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(`Night falls… Day ${state.day} dawns`, 640, 360); ctx.textAlign = 'left'; }
    }
  }
  function hoverPlot(input) {
    for (let r = 0; r < ROWS; r += 1) for (let c = 0; c < COLS; c += 1) {
      const rect = plotRect(r, c);
      if (input.mouse.x >= rect.x && input.mouse.x < rect.x + rect.w && input.mouse.y >= rect.y && input.mouse.y < rect.y + rect.h) return { row: r, col: c };
    }
    return null;
  }
  function update(dt) {
    for (let i = particles.length - 1; i >= 0; i -= 1) {
      const pt = particles[i];
      pt.life -= dt; pt.x += pt.vx * dt; pt.y += pt.vy * dt;
      if (pt.life <= 0) particles.splice(i, 1);
    }
  }
  return { draw, update, spawnWater, spawnSoil, spawnCoins };
}
