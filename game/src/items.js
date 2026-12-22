// items.js — item boxes on the track and the four pickups they hand out:
// rocket boost, harbor slick (spin), bubble shield and a homing buoy shell.
// Comeback weighting: karts further back draw stronger items.
import { ITEM_ROWS, offsetPoint } from './track.js';

export const ITEMS = {
  boost:  { label: 'ROCKET BOOST', icon: '🚀', color: '#ff7847' },
  slick:  { label: 'HARBOR SLICK', icon: '🛢️', color: '#a78bfa' },
  shield: { label: 'BUBBLE SHIELD', icon: '🫧', color: '#38bdf8' },
  shell:  { label: 'HOMING BUOY', icon: '🎯', color: '#4ade80' },
};

export function makeItemBoxes() {
  const boxes = [];
  for (const row of ITEM_ROWS)
    for (const side of [-62, 0, 62]) {
      const p = offsetPoint(row, side);
      boxes.push({ x: p.x, y: p.y, active: true, respawnT: 0, spin: Math.random() * 6 });
    }
  return boxes;
}

// Weighted draw: leaders mostly get slicks/shields, the back of the pack
// gets boosts and homing buoys so races stay close to the finish.
export function drawItem(position, fieldSize, rng = Math.random) {
  const back = (position - 1) / Math.max(1, fieldSize - 1); // 0 leader … 1 last
  const table = [
    ['slick', 0.34 - back * 0.16], ['shield', 0.30 - back * 0.08],
    ['boost', 0.18 + back * 0.30], ['shell', 0.18 + back * 0.10],
  ];
  let r = rng();
  for (const [name, w] of table) { if ((r -= w) <= 0) return name; }
  return 'boost';
}

export function stepItemBoxes(boxes, dt) {
  for (const b of boxes) {
    b.spin += dt * 2.4;
    if (!b.active && (b.respawnT -= dt) <= 0) b.active = true;
  }
}

// Try to collect a box for a kart that is not already holding an item.
export function collectBox(boxes, kart, position, fieldSize) {
  if (kart.item) return null;
  for (const b of boxes) {
    if (b.active && Math.hypot(b.x - kart.x, b.y - kart.y) < 40) {
      b.active = false; b.respawnT = 6;
      kart.item = drawItem(position, fieldSize);
      return kart.item;
    }
  }
  return null;
}

// Use the held item. World effects (slicks, shells) are returned for the
// race to own; instant effects (boost, shield) apply to the kart directly.
export function useItem(kart, karts) {
  const item = kart.item;
  if (!item) return null;
  kart.item = null;
  if (item === 'boost') kart.boostT = Math.max(kart.boostT, 1.5);
  if (item === 'shield') kart.shieldT = 7;
  if (item === 'slick') return { kind: 'slick', x: kart.x - Math.cos(kart.angle) * 44, y: kart.y - Math.sin(kart.angle) * 44, owner: kart.id, age: 0 };
  if (item === 'shell') {
    const ahead = karts.filter(o => o !== kart && o.progress > kart.progress)
      .sort((a, b) => a.progress - b.progress)[0];
    return { kind: 'shell', x: kart.x + Math.cos(kart.angle) * 40, y: kart.y + Math.sin(kart.angle) * 40,
             angle: kart.angle, owner: kart.id, target: ahead ? ahead.id : -1, age: 0 };
  }
  return { kind: item };
}

// Advance dropped slicks and homing shells; returns hit events for audio/HUD.
export function stepHazards(hazards, karts, dt) {
  const events = [];
  for (const h of hazards) {
    h.age += dt;
    if (h.kind === 'shell') {
      const t = karts[h.target];
      if (t && !t.finished) {
        const want = Math.atan2(t.y - h.y, t.x - h.x);
        let d = Math.atan2(Math.sin(want - h.angle), Math.cos(want - h.angle));
        h.angle += Math.max(-2.6 * dt, Math.min(2.6 * dt, d));
      }
      h.x += Math.cos(h.angle) * 470 * dt;
      h.y += Math.sin(h.angle) * 470 * dt;
    }
    for (const k of karts) {
      if (k.id === h.owner && h.age < 0.8) continue;
      if (Math.hypot(k.x - h.x, k.y - h.y) < 30) {
        if (k.shieldT > 0) { k.shieldT = 0; events.push({ type: 'shield-block', kart: k }); }
        else if (k.spinT <= 0) { k.spinT = 1.15; k.item = null; events.push({ type: 'spin', kart: k, by: h.kind }); }
        h.age = 999; // consumed
        break;
      }
    }
  }
  return { hazards: hazards.filter(h => h.age < (h.kind === 'slick' ? 22 : 9)), events };
}
