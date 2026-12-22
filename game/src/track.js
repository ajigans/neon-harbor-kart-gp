// track.js — the Neon Harbor circuit: a closed spline through the docks,
// sampled once into a centerline every other system (physics, AI, minimap,
// lap timing, rendering) measures against.
export const TRACK_WIDTH = 210;          // full asphalt width in world units
export const TOTAL_LAPS = 3;

// Control points of the harbor loop (world units). The shape gives a long
// start straight, a hairpin by the lighthouse, an S through the container
// yard and a fast sweeper past the marina.
const CONTROL = [
  [0, 900], [700, 900], [1250, 820], [1600, 520], [1620, 60],
  [1350, -320], [900, -430], [620, -180], [300, -430], [-120, -560],
  [-560, -430], [-820, -80], [-700, 330], [-980, 700], [-620, 960],
  [-280, 880],
];

function catmullRom(p0, p1, p2, p3, t) {
  const t2 = t * t, t3 = t2 * t;
  return [
    0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
    0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
  ];
}

// Sample the spline into evenly indexed centerline points with tangents.
export function buildCenterline(samplesPerSpan = 28) {
  const pts = [];
  const n = CONTROL.length;
  for (let i = 0; i < n; i++) {
    const p0 = CONTROL[(i - 1 + n) % n], p1 = CONTROL[i];
    const p2 = CONTROL[(i + 1) % n], p3 = CONTROL[(i + 2) % n];
    for (let s = 0; s < samplesPerSpan; s++) pts.push(catmullRom(p0, p1, p2, p3, s / samplesPerSpan));
  }
  return pts.map(([x, y], i) => {
    const [nx, ny] = pts[(i + 1) % pts.length];
    const [px, py] = pts[(i - 1 + pts.length) % pts.length];
    const dx = nx - px, dy = ny - py, len = Math.hypot(dx, dy) || 1;
    return { x, y, tx: dx / len, ty: dy / len, angle: Math.atan2(dy, dx) };
  });
}

export const CENTERLINE = buildCenterline();
export const LAP_POINTS = CENTERLINE.length;

// Nearest centerline index to a world point, searching near a hint index so
// progress never jumps across the infield to a parallel straight.
export function nearestIndex(x, y, hint) {
  let best = hint, bestD = Infinity;
  for (let k = -40; k <= 40; k++) {
    const i = ((hint + k) % LAP_POINTS + LAP_POINTS) % LAP_POINTS;
    const p = CENTERLINE[i];
    const d = (p.x - x) ** 2 + (p.y - y) ** 2;
    if (d < bestD) { bestD = d; best = i; }
  }
  return { index: best, dist: Math.sqrt(bestD) };
}

// A point offset sideways from the centerline (grid slots, item rows, AI lines).
export function offsetPoint(index, side) {
  const p = CENTERLINE[((index % LAP_POINTS) + LAP_POINTS) % LAP_POINTS];
  return { x: p.x - p.ty * side, y: p.y + p.tx * side, angle: p.angle };
}

// The dock shortcut: a paved cut across the container-yard S. Driving it is
// legal asphalt (no slowdown) but narrow, with crates on the racing line.
export const SHORTCUT = { fromIndex: 196, toIndex: 238, width: 92 };
export function shortcutSegment() {
  const a = CENTERLINE[SHORTCUT.fromIndex], b = CENTERLINE[SHORTCUT.toIndex];
  return { ax: a.x, ay: a.y, bx: b.x, by: b.y };
}
export function distToShortcut(x, y) {
  const { ax, ay, bx, by } = shortcutSegment();
  const dx = bx - ax, dy = by - ay;
  const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(x - (ax + dx * t), y - (ay + dy * t));
}

// Item box rows sit across the track at these centerline indices.
export const ITEM_ROWS = [60, 150, 255, 345];
export const START_INDEX = 8; // just past the finish line on the main straight
