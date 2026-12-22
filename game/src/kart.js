// kart.js — one kart's state and arcade physics: acceleration, steering,
// drift with mini-turbo release, off-track slowdown, boost and spin states.
import { CENTERLINE, LAP_POINTS, TRACK_WIDTH, nearestIndex, distToShortcut, SHORTCUT } from './track.js';

export const RACERS = [
  { name: 'YOU',   color: '#ffd23f', suit: '#1d4ed8' },
  { name: 'MIRA',  color: '#ff4d6d', suit: '#7c2d12' },
  { name: 'OTTO',  color: '#38bdf8', suit: '#164e63' },
  { name: 'PIP',   color: '#4ade80', suit: '#14532d' },
  { name: 'ZARA',  color: '#c084fc', suit: '#581c87' },
  { name: 'BRUNO', color: '#fb923c', suit: '#7c2d12' },
  { name: 'NIX',   color: '#f8fafc', suit: '#334155' },
  { name: 'COCO',  color: '#f472b6', suit: '#831843' },
];

export function makeKart(id, x, y, angle, gridIndex) {
  return {
    id, name: RACERS[id].name, color: RACERS[id].color, suit: RACERS[id].suit,
    isPlayer: id === 0,
    x, y, angle, speed: 0, steerVis: 0,
    index: ((gridIndex % LAP_POINTS) + LAP_POINTS) % LAP_POINTS,
    progress: 0, lap: 1, finished: false, finishTime: 0,
    item: null, shieldT: 0, boostT: 0, spinT: 0, driftT: 0, drifting: false,
    offTrack: false, lapStart: 0, bestLap: 0, skill: 0.9 + id * 0.012,
    lane: (id % 3 - 1) * 42, wobble: id * 1.7,
  };
}

const wrapAngle = a => Math.atan2(Math.sin(a), Math.cos(a));

// Advance one kart by dt seconds. ctrl = {throttle, brake, steer, drift}.
export function stepKart(k, ctrl, dt, raceTime) {
  const near = nearestIndex(k.x, k.y, k.index);
  // Unwrapped progress: signed step along the centerline since last frame.
  let delta = near.index - k.index;
  if (delta > LAP_POINTS / 2) delta -= LAP_POINTS;
  if (delta < -LAP_POINTS / 2) delta += LAP_POINTS;
  k.progress += delta;
  k.index = near.index;
  k.offTrack = near.dist > TRACK_WIDTH / 2 && distToShortcut(k.x, k.y) > SHORTCUT.width / 2;

  if (k.spinT > 0) {                       // hit: spin once, lose speed
    k.spinT -= dt;
    k.angle += 11 * dt;
    k.speed = Math.max(0, k.speed - 340 * dt);
    move(k, dt);
    return;
  }

  const topSpeed = (k.boostT > 0 ? 560 : 405) * (k.offTrack ? 0.42 : 1) * (k.isPlayer ? 1 : k.skill);
  if (ctrl.throttle) k.speed += (k.boostT > 0 ? 330 : 245) * dt;
  if (ctrl.brake) k.speed -= (k.speed > 8 ? 380 : 130) * dt;   // brake, then reverse
  k.speed -= k.speed * (k.offTrack ? 1.5 : 0.32) * dt;          // drag / gravel
  k.speed = Math.max(-95, Math.min(topSpeed, k.speed));
  if (k.boostT > 0) k.boostT -= dt;
  if (k.shieldT > 0) k.shieldT -= dt;

  // Steering bites harder at speed; drifting turns sharper and charges turbo.
  const grip = Math.min(1, Math.abs(k.speed) / 150);
  const wantDrift = ctrl.drift && Math.abs(ctrl.steer) > 0.1 && k.speed > 190;
  if (wantDrift) { k.drifting = true; k.driftT += dt; }
  else if (k.drifting) {
    k.drifting = false;
    if (k.driftT > 0.55) k.boostT = Math.max(k.boostT, 0.55 + Math.min(0.7, k.driftT * 0.35)); // mini-turbo
    k.driftT = 0;
  }
  const turnRate = (k.drifting ? 3.15 : 2.25) * grip * Math.sign(k.speed || 1);
  k.angle += ctrl.steer * turnRate * dt;
  k.steerVis += (ctrl.steer - k.steerVis) * Math.min(1, dt * 10);
  move(k, dt);
}

function move(k, dt) {
  k.x += Math.cos(k.angle) * k.speed * dt;
  k.y += Math.sin(k.angle) * k.speed * dt;
}

// Soft kart-to-kart bumps: push apart, scrub a little speed, never tunnel.
export function collideKarts(karts) {
  for (let i = 0; i < karts.length; i++) for (let j = i + 1; j < karts.length; j++) {
    const a = karts[i], b = karts[j];
    const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
    if (d > 0.01 && d < 34) {
      const push = (34 - d) / 2, ux = dx / d, uy = dy / d;
      a.x -= ux * push; a.y -= uy * push; b.x += ux * push; b.y += uy * push;
      const scrub = Math.min(Math.abs(a.speed), Math.abs(b.speed)) * 0.06;
      a.speed -= Math.sign(a.speed) * scrub; b.speed -= Math.sign(b.speed) * scrub;
    }
  }
}

// Race order: finished karts by time, then by unwrapped progress.
export function rankKarts(karts) {
  return [...karts].sort((a, b) =>
    (b.finished - a.finished) ||
    (a.finished ? a.finishTime - b.finishTime : b.progress - a.progress));
}
export function positionOf(karts, kart) { return rankKarts(karts).indexOf(kart) + 1; }
export { wrapAngle };
export const centerlinePoint = i => CENTERLINE[((i % LAP_POINTS) + LAP_POINTS) % LAP_POINTS];
