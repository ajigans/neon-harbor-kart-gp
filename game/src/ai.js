// ai.js — rival drivers: follow a racing line offset from the centerline,
// brake for curvature, dodge slicks, use items, and rubber-band gently so
// the pack stays a race instead of a parade.
import { CENTERLINE, LAP_POINTS, offsetPoint } from './track.js';
import { wrapAngle } from './kart.js';

export function aiControl(kart, karts, hazards, raceTime) {
  // Aim at a point ahead on the kart's personal racing line; the lane drifts
  // slowly so rivals do not stack into a single file.
  const lookAhead = 26 + Math.abs(kart.speed) * 0.045;
  const lane = kart.lane + Math.sin(raceTime * 0.35 + kart.wobble) * 26;
  const target = offsetPoint(kart.index + Math.round(lookAhead), lane);

  // Swerve away from a slick or shell dead ahead.
  let dodge = 0;
  for (const h of hazards) {
    const dx = h.x - kart.x, dy = h.y - kart.y;
    const ahead = dx * Math.cos(kart.angle) + dy * Math.sin(kart.angle);
    const side = -dx * Math.sin(kart.angle) + dy * Math.cos(kart.angle);
    if (ahead > 0 && ahead < 130 && Math.abs(side) < 46) dodge = side > 0 ? -0.8 : 0.8;
  }

  const want = Math.atan2(target.y - kart.y, target.x - kart.x);
  const diff = wrapAngle(want - kart.angle);
  const steer = Math.max(-1, Math.min(1, diff * 2.1 + dodge));

  // Brake when the road bends hard ahead; drift the hairpin sometimes.
  const here = CENTERLINE[kart.index];
  const aheadPt = CENTERLINE[(kart.index + 30) % LAP_POINTS];
  const bend = Math.abs(wrapAngle(aheadPt.angle - here.angle));
  const cornerSpeed = 405 - Math.min(210, bend * 260);
  const brake = kart.speed > cornerSpeed + 26;
  const drift = bend > 0.85 && kart.speed > 250 && Math.abs(diff) > 0.25;

  // Gentle rubber-banding around the player's progress.
  const player = karts[0];
  const gap = kart.progress - player.progress;
  const pace = gap > 160 ? 0.94 : gap < -160 ? 1.045 : 1;

  return { throttle: !brake, brake, steer, drift, pace };
}

// Decide whether an AI kart fires its item this frame.
export function aiWantsItem(kart, karts, dt) {
  if (!kart.item || kart.spinT > 0) return false;
  if (kart.item === 'shield') return kart.shieldT <= 0;
  if (kart.item === 'boost') return Math.abs(wrapAngle(CENTERLINE[(kart.index + 24) % LAP_POINTS].angle - kart.angle)) < 0.3;
  if (kart.item === 'shell') return karts.some(o => o !== kart && o.progress > kart.progress && o.progress - kart.progress < 90);
  if (kart.item === 'slick') return karts.some(o => o !== kart && kart.progress - o.progress > 0 && kart.progress - o.progress < 55);
  return Math.random() < dt * 0.2;
}
