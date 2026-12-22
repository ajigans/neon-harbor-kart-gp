// main.js — race director for Neon Harbor Kart GP: title screen, grid and
// countdown, three laps against seven AI rivals, item play, lap/position
// tracking, finish and results, restart — plus deterministic ?shot=
// presets so screenshots show the grid, items, mid-race and the finish.
import { LAP_POINTS, START_INDEX, TOTAL_LAPS, offsetPoint } from './track.js';
import { makeKart, stepKart, collideKarts, rankKarts, positionOf } from './kart.js';
import { makeItemBoxes, stepItemBoxes, collectBox, useItem, stepHazards } from './items.js';
import { aiControl, aiWantsItem } from './ai.js';
import { makeInput, playerControl, takePresses } from './input.js';
import { makeAudio } from './audio.js';
import { drawWorld } from './render.js';
import { drawHud, drawCountdown, drawTitle, drawResults } from './hud.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const W = canvas.width, H = canvas.height;
const input = makeInput(canvas);
const audio = makeAudio();
const shot = new URLSearchParams(location.search).get('shot');

// Eight karts on a staggered grid behind the finish line, player in P4
// with rivals to chase and rivals behind — a race from the first corner.
function gridKarts() {
  const slots = [3, 1, 5, 0, 2, 6, 4, 7]; // kart id per grid slot
  return slots.map((id, slot) => {
    const row = Math.floor(slot / 2), side = slot % 2 === 0 ? -52 : 52;
    const index = START_INDEX - 14 - row * 11;
    const p = offsetPoint(index, side);
    const k = makeKart(id, p.x, p.y, p.angle, index);
    k.progress = index - START_INDEX;
    k.baseSkill = k.skill;
    return k;
  }).sort((a, b) => a.id - b.id);
}

function newRace() {
  return {
    phase: 'title', time: 0, raceTime: 0, countdown: 3.4, lastBeep: 4,
    karts: gridKarts(), boxes: makeItemBoxes(), hazards: [], particles: [],
    camera: { x: 0, y: 900, zoom: 0.92 }, banner: '', bannerT: 0, paused: false,
  };
}
let state = newRace();

function banner(text, seconds = 2.2) { state.banner = text; state.bannerT = seconds; }

function burst(x, y, colors, n = 26) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, v = 60 + Math.random() * 220;
    state.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60,
      life: 0.7 + Math.random() * 0.7, size: 3 + Math.random() * 5, color: colors[i % colors.length] });
  }
}

function fireItem(kart) {
  const made = useItem(kart, state.karts);
  if (!made) return;
  if (made.kind === 'slick' || made.kind === 'shell') state.hazards.push(made);
  if (kart.isPlayer) {
    if (made.kind === 'boost') audio.boost();
    else if (made.kind === 'shield') audio.shield();
    else audio.pickup();
  }
}

function updateRace(dt) {
  state.raceTime += dt;
  const presses = takePresses(input);
  if (presses.mute) audio.toggleMute();
  if (presses.pause) state.paused = !state.paused;
  if (presses.restart) { state = newRace(); state.phase = 'countdown'; return; }
  if (state.paused) return;

  for (const k of state.karts) {
    if (k.finished) { // victory lap cruise
      const c = aiControl(k, state.karts, [], state.time);
      stepKart(k, { ...c, throttle: k.speed < 200 }, dt, state.raceTime);
      continue;
    }
    let ctrl;
    if (k.isPlayer) {
      ctrl = playerControl(input);
      if (presses.item) fireItem(k);
    } else {
      ctrl = aiControl(k, state.karts, state.hazards, state.time);
      k.skill = k.baseSkill * ctrl.pace;
      if (aiWantsItem(k, state.karts, dt)) fireItem(k);
    }
    const lapBefore = k.lap;
    stepKart(k, ctrl, dt, state.raceTime);
    k.lap = Math.max(1, Math.floor(k.progress / LAP_POINTS) + 1);
    if (k.lap > lapBefore && k.lap <= TOTAL_LAPS) {
      const lapTime = state.raceTime - k.lapStart;
      if (k.lapStart > 0 && (!k.bestLap || lapTime < k.bestLap)) k.bestLap = lapTime;
      k.lapStart = state.raceTime;
      if (k.isPlayer) { banner(k.lap === TOTAL_LAPS ? '🏁 FINAL LAP!' : `LAP ${k.lap}/${TOTAL_LAPS}`); audio.beep(true); }
    }
    if (!k.finished && k.progress >= TOTAL_LAPS * LAP_POINTS) {
      k.finished = true; k.finishTime = state.raceTime;
      burst(k.x, k.y, [k.color, '#facc15', '#ffffff', '#22d3ee'], 42);
      if (k.isPlayer) {
        state.phase = 'results';
        banner(positionOf(state.karts, k) === 1 ? '🏆 YOU WIN!' : '🏁 FINISH!', 4);
        audio.fanfare();
      }
    }
    const got = collectBox(state.boxes, k, positionOf(state.karts, k), state.karts.length);
    if (got && k.isPlayer) { audio.pickup(); burst(k.x, k.y - 20, ['#facc15', '#ffffff'], 14); }
  }
  collideKarts(state.karts);
  stepItemBoxes(state.boxes, dt);
  const stepped = stepHazards(state.hazards, state.karts, dt);
  state.hazards = stepped.hazards;
  for (const e of stepped.events) {
    burst(e.kart.x, e.kart.y, ['#f472b6', '#ffffff', '#facc15'], 20);
    if (e.kart.isPlayer) { audio.spin(); banner(e.type === 'spin' ? '💫 SPUN OUT!' : '🫧 SHIELD BLOCKED IT!'); }
  }
  audio.engine(state.karts[0].speed / 560, true);
}

function update(dt) {
  state.time += dt;
  if (state.bannerT > 0) state.bannerT -= dt;
  for (const p of state.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 260 * dt; p.life -= dt; }
  state.particles = state.particles.filter(p => p.life > 0);

  if (state.phase === 'title') {
    // Slow orbit of the start straight behind the title.
    const p = offsetPoint(START_INDEX + Math.floor(Math.sin(state.time * 0.14) * 26), 0);
    state.camera.x += (p.x - state.camera.x) * dt * 2;
    state.camera.y += (p.y - state.camera.y) * dt * 2;
    const presses = takePresses(input);
    if (presses.start) { audio.unlock(); state.phase = 'countdown'; }
  } else if (state.phase === 'countdown') {
    takePresses(input);
    state.countdown -= dt;
    const n = Math.ceil(state.countdown);
    if (n < state.lastBeep && n >= 0) { state.lastBeep = n; audio.beep(n === 0); }
    if (state.countdown <= 0) { state.phase = 'racing'; banner('GO! GO! GO!', 1.4); }
  } else if (state.phase === 'racing') {
    updateRace(dt);
  } else if (state.phase === 'results') {
    const presses = takePresses(input);
    if (presses.restart || presses.start) { state = newRace(); state.phase = 'countdown'; }
    // Rivals keep circulating behind the results panel.
    for (const k of state.karts) if (!k.isPlayer) {
      const c = aiControl(k, state.karts, [], state.time);
      stepKart(k, c, dt, state.raceTime);
    }
    audio.engine(0, false);
  }

  // Camera follows the player, looking a little up the road.
  const me = state.karts[0];
  if (state.phase !== 'title') {
    const lookX = me.x + Math.cos(me.angle) * Math.min(150, me.speed * 0.32);
    const lookY = me.y + Math.sin(me.angle) * Math.min(150, me.speed * 0.32);
    state.camera.x += (lookX - state.camera.x) * Math.min(1, dt * 5);
    state.camera.y += (lookY - state.camera.y) * Math.min(1, dt * 5);
  }
}

function draw() {
  drawWorld(ctx, state, W, H);
  if (state.phase === 'title') drawTitle(ctx, W, H, state.time);
  else {
    drawHud(ctx, state, W, H);
    if (state.phase === 'countdown') drawCountdown(ctx, Math.max(0, Math.ceil(state.countdown)), W, H);
    if (state.phase === 'results') drawResults(ctx, state, W, H);
    if (state.paused) {
      ctx.fillStyle = 'rgba(4,10,24,0.55)'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#ffffff'; ctx.font = 'bold 64px Verdana'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('⏸ PAUSED', W / 2, H / 2);
    }
  }
}

// ---- deterministic screenshot presets (?shot=cover|grid|items|finish) ----
// Each preset stages a real race state with the game's own systems, so a
// screenshot shows exactly what playing looks like at that moment.
function place(kart, index, side, lap, speed) {
  const p = offsetPoint(index, side);
  kart.x = p.x; kart.y = p.y; kart.angle = p.angle; kart.index = index;
  kart.progress = (lap - 1) * LAP_POINTS + (index - START_INDEX);
  kart.lap = lap; kart.speed = speed; kart.steerVis = 0.25;
}
function stageShot(name) {
  state = newRace();
  const [me, mira, otto, pip, zara, bruno, nix, coco] = state.karts;
  if (name === 'grid') {
    state.phase = 'countdown'; state.countdown = 2.4;
    state.camera.x = me.x + 130; state.camera.y = me.y;
  } else if (name === 'items') {
    state.phase = 'racing'; state.raceTime = 47.3;
    place(me, 150, 0, 2, 430); me.item = 'shell'; me.boostT = 1.2; // just grabbed a box, boost lit
    place(mira, 162, -48, 2, 380); place(otto, 140, 55, 2, 360);
    place(pip, 132, -40, 2, 350); place(zara, 122, 45, 2, 340);
    place(bruno, 112, -55, 2, 330); place(nix, 104, 30, 2, 320); place(coco, 96, -25, 2, 310);
    banner('🎯 HOMING BUOY READY — press E!', 9);
    state.camera.x = me.x; state.camera.y = me.y;
  } else if (name === 'finish') {
    state.phase = 'racing'; state.raceTime = 132.6;
    place(me, START_INDEX + 6, -20, 3, 445); me.bestLap = 41.2;
    me.progress = TOTAL_LAPS * LAP_POINTS - 4; // crossing the chequered line first
    place(mira, START_INDEX - 16, 45, 3, 390); mira.progress = me.progress - 22;
    place(otto, START_INDEX - 30, -50, 3, 375); otto.progress = me.progress - 36;
    place(pip, 420, 40, 3, 360); place(zara, 408, -45, 3, 350);
    place(bruno, 396, 30, 3, 340); place(nix, 384, -35, 3, 330); place(coco, 372, 50, 3, 320);
    banner('🏁 FINISH — 1st PLACE!', 9);
    burst(me.x, me.y - 30, ['#facc15', '#22d3ee', '#f472b6', '#ffffff'], 60);
    state.camera.x = me.x; state.camera.y = me.y;
  } else { // cover: mid-race, lap 2, P2, item in hand, pack around
    state.phase = 'racing'; state.raceTime = 68.4;
    place(me, 243, -18, 2, 425); me.item = 'boost'; me.bestLap = 43.8;
    place(mira, 258, 42, 2, 400); place(otto, 231, 52, 2, 385);
    place(pip, 222, -55, 2, 370); place(zara, 212, 35, 2, 360);
    place(bruno, 202, -30, 2, 350); place(nix, 192, 55, 2, 340); place(coco, 184, -48, 2, 330);
    state.hazards.push({ kind: 'slick', x: offsetPoint(272, -30).x, y: offsetPoint(272, -30).y, owner: 1, age: 2 });
    state.camera.x = me.x + 60; state.camera.y = me.y;
  }
  // Settle particles/camera for a stable first frame.
  for (let i = 0; i < 8; i++) { state.time += 1 / 30; }
  draw();
}
if (shot) stageShot(shot);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shot) update(dt);
  else { state.time += dt; if (state.bannerT > 0) state.bannerT -= dt; }
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
