// render.js — draws the harbor at night: water, docks, container yard,
// the asphalt ribbon with neon edges and chequered finish, item boxes,
// hazards, and eight colour-coded karts with name plates.
import { CENTERLINE, LAP_POINTS, TRACK_WIDTH, START_INDEX, shortcutSegment, SHORTCUT } from './track.js';

const CONTAINER_COLORS = ['#b91c1c', '#1d4ed8', '#047857', '#b45309', '#6d28d9', '#0f766e'];
// Deterministic scenery so every frame (and screenshot) matches.
function seeded(n) { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); }
const CONTAINERS = Array.from({ length: 90 }, (_, i) => ({
  x: -1150 + seeded(i) * 3000, y: -820 + seeded(i + 200) * 2150,
  a: (Math.floor(seeded(i + 400) * 4) * Math.PI) / 2, c: CONTAINER_COLORS[i % 6], stack: 1 + (i % 3),
}));
const LAMPS = Array.from({ length: 44 }, (_, i) => i * 10 + 4);

function ribbon(ctx, width, style) {
  ctx.beginPath();
  for (let i = 0; i <= LAP_POINTS; i++) {
    const p = CENTERLINE[i % LAP_POINTS];
    const x = p.x - p.ty * width / 2, y = p.y + p.tx * width / 2;
    i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
  }
  for (let i = LAP_POINTS; i >= 0; i--) {
    const p = CENTERLINE[i % LAP_POINTS];
    ctx.lineTo(p.x + p.ty * width / 2, p.y - p.tx * width / 2);
  }
  ctx.closePath(); ctx.fillStyle = style; ctx.fill();
}

function edgeLine(ctx, side, style, width, dash) {
  ctx.beginPath();
  for (let i = 0; i <= LAP_POINTS; i++) {
    const p = CENTERLINE[i % LAP_POINTS];
    const x = p.x - p.ty * side, y = p.y + p.tx * side;
    i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
  }
  ctx.closePath(); ctx.strokeStyle = style; ctx.lineWidth = width;
  ctx.setLineDash(dash || []); ctx.stroke(); ctx.setLineDash([]);
}

function drawScenery(ctx, time) {
  // Water with moving glints around the dock island.
  ctx.fillStyle = '#0a2e4f'; ctx.fillRect(-2600, -1900, 5600, 4200);
  ctx.strokeStyle = 'rgba(125,211,252,0.25)'; ctx.lineWidth = 3;
  for (let i = 0; i < 70; i++) {
    const x = -2400 + seeded(i + 900) * 5200, y = -1700 + seeded(i + 1100) * 3800;
    const w = 40 + seeded(i + 1300) * 90;
    ctx.beginPath(); ctx.moveTo(x + Math.sin(time + i) * 8, y); ctx.lineTo(x + w, y); ctx.stroke();
  }
  // Dock island the circuit sits on.
  ctx.fillStyle = '#243447';
  ctx.beginPath(); ctx.ellipse(250, 180, 1750, 1250, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2c405a';
  ctx.beginPath(); ctx.ellipse(250, 180, 1660, 1170, 0, 0, Math.PI * 2); ctx.fill();
  // Container stacks (drawn under the track; the ribbon covers overlaps).
  for (const c of CONTAINERS) {
    ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(c.a);
    for (let s = 0; s < c.stack; s++) {
      ctx.fillStyle = c.c; ctx.fillRect(-52 + s * 7, -22 - s * 7, 104, 44);
      ctx.strokeStyle = 'rgba(0,0,0,0.45)'; ctx.lineWidth = 3; ctx.strokeRect(-52 + s * 7, -22 - s * 7, 104, 44);
      ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = 2;
      for (let r = -36; r <= 36; r += 18) { ctx.beginPath(); ctx.moveTo(r + s * 7, -22 - s * 7); ctx.lineTo(r + s * 7, 22 - s * 7); ctx.stroke(); }
    }
    ctx.restore();
  }
  // Lighthouse on the hairpin point, sweeping beam.
  ctx.save(); ctx.translate(1780, -120);
  ctx.fillStyle = 'rgba(254,240,138,0.13)';
  ctx.beginPath(); ctx.moveTo(0, -60);
  ctx.arc(0, -60, 620, time * 0.5, time * 0.5 + 0.32); ctx.closePath(); ctx.fill();
  for (let i = 0; i < 5; i++) { ctx.fillStyle = i % 2 ? '#dc2626' : '#f8fafc'; ctx.fillRect(-26 + i * 2, -i * 34, 52 - i * 4, 34); }
  ctx.fillStyle = '#fde68a'; ctx.beginPath(); ctx.arc(0, -178, 17, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // Moored boats in the marina basin.
  for (let i = 0; i < 7; i++) {
    const x = -1500 + i * 130, y = 1250 + (i % 2) * 90;
    ctx.save(); ctx.translate(x, y + Math.sin(time * 1.4 + i) * 4); ctx.rotate(0.4);
    ctx.fillStyle = ['#e2e8f0', '#fda4af', '#93c5fd'][i % 3];
    ctx.beginPath(); ctx.moveTo(-46, 0); ctx.lineTo(30, -15); ctx.lineTo(52, 0); ctx.lineTo(30, 15); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -52); ctx.lineTo(26, 0); ctx.stroke();
    ctx.restore();
  }
}

function drawTrack(ctx, time) {
  // Shortcut cut across the container-yard S (narrow legal asphalt).
  const s = shortcutSegment();
  ctx.strokeStyle = '#39424f'; ctx.lineWidth = SHORTCUT.width; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(s.ax, s.ay); ctx.lineTo(s.bx, s.by); ctx.stroke();
  ctx.strokeStyle = '#facc15'; ctx.lineWidth = 4; ctx.setLineDash([18, 16]);
  ctx.beginPath(); ctx.moveTo(s.ax, s.ay); ctx.lineTo(s.bx, s.by); ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle = '#facc15'; ctx.font = 'bold 30px Verdana'; ctx.textAlign = 'center';
  ctx.fillText('SHORTCUT →', (s.ax + s.bx) / 2, (s.ay + s.by) / 2 - SHORTCUT.width / 2 - 14);

  ribbon(ctx, TRACK_WIDTH + 34, '#7f1d1d');            // red runoff apron
  ribbon(ctx, TRACK_WIDTH + 16, '#e5e7eb');            // white edge band
  ribbon(ctx, TRACK_WIDTH, '#333c48');                 // asphalt
  edgeLine(ctx, TRACK_WIDTH / 2 - 7, '#22d3ee', 6);    // neon edges, readable small
  edgeLine(ctx, -TRACK_WIDTH / 2 + 7, '#f472b6', 6);
  edgeLine(ctx, 0, 'rgba(248,250,252,0.75)', 5, [34, 30]); // centre dashes

  // Chequered finish line across the main straight.
  const p = CENTERLINE[START_INDEX];
  ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.angle);
  const cell = TRACK_WIDTH / 8;
  for (let r = 0; r < 2; r++) for (let c = 0; c < 8; c++) {
    ctx.fillStyle = (r + c) % 2 ? '#0f172a' : '#f8fafc';
    ctx.fillRect(-cell / 2 + r * cell, -TRACK_WIDTH / 2 + c * cell, cell, cell);
  }
  ctx.restore();
  // Gantry over the finish with the race name.
  ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.angle);
  ctx.fillStyle = '#111827';
  ctx.fillRect(-14, -TRACK_WIDTH / 2 - 66, 28, 66); ctx.fillRect(-14, TRACK_WIDTH / 2, 28, 66);
  ctx.fillStyle = '#0ea5e9'; ctx.fillRect(-20, -TRACK_WIDTH / 2 - 66, 40, TRACK_WIDTH + 132);
  ctx.rotate(Math.PI / 2); ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 34px Verdana'; ctx.textAlign = 'center';
  ctx.fillText('🏁 NEON HARBOR GP 🏁', 0, 12);
  ctx.restore();

  // Trackside lamps.
  for (const i of LAMPS) {
    const q = CENTERLINE[i % LAP_POINTS], side = (i % 20 === 4 ? 1 : -1) * (TRACK_WIDTH / 2 + 34);
    const x = q.x - q.ty * side, y = q.y + q.tx * side;
    const glow = ctx.createRadialGradient(x, y, 2, x, y, 66);
    glow.addColorStop(0, 'rgba(253,224,71,0.5)'); glow.addColorStop(1, 'rgba(253,224,71,0)');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(x, y, 66, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fef08a'; ctx.beginPath(); ctx.arc(x, y, 6, 0, Math.PI * 2); ctx.fill();
  }
}

export function drawItemBox(ctx, b, time) {
  if (!b.active) return;
  const bob = Math.sin(time * 3 + b.spin) * 5;
  ctx.save(); ctx.translate(b.x, b.y + bob); ctx.rotate(Math.sin(b.spin) * 0.35);
  const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 52);
  glow.addColorStop(0, 'rgba(250,204,21,0.55)'); glow.addColorStop(1, 'rgba(250,204,21,0)');
  ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(0, 0, 52, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f59e0b'; ctx.strokeStyle = '#fff7ed'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.roundRect(-24, -24, 48, 48, 10); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#7c2d12'; ctx.font = 'bold 34px Verdana'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('?', 0, 2);
  ctx.restore();
}

export function drawHazard(ctx, h, time) {
  ctx.save(); ctx.translate(h.x, h.y);
  if (h.kind === 'slick') {
    ctx.fillStyle = 'rgba(76,29,149,0.9)';
    ctx.beginPath(); ctx.ellipse(0, 0, 30, 20, 0.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(196,181,253,0.8)';
    ctx.beginPath(); ctx.ellipse(-8, -5, 12, 6, 0.5, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.rotate(h.angle);
    ctx.fillStyle = '#dc2626'; ctx.beginPath(); ctx.arc(0, 0, 17, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f8fafc'; ctx.fillRect(-17, -6, 34, 12);
    ctx.fillStyle = '#facc15'; ctx.beginPath();
    ctx.moveTo(-20, 0); ctx.lineTo(-38 - Math.sin(time * 30) * 6, -8); ctx.lineTo(-38, 8); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

export function drawKart(ctx, k, time) {
  ctx.save(); ctx.translate(k.x, k.y);
  // Shadow + shield bubble under/over the body.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.ellipse(4, 7, 30, 19, k.angle, 0, Math.PI * 2); ctx.fill();
  ctx.rotate(k.angle);
  if (k.boostT > 0) { // readable boost flame
    const flick = 26 + Math.sin(time * 42 + k.id) * 10;
    const grad = ctx.createLinearGradient(-24, 0, -24 - flick - 34, 0);
    grad.addColorStop(0, '#fef08a'); grad.addColorStop(0.5, '#fb923c'); grad.addColorStop(1, 'rgba(239,68,68,0)');
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.moveTo(-24, -11); ctx.lineTo(-24 - flick - 36, 0); ctx.lineTo(-24, 11); ctx.closePath(); ctx.fill();
  }
  // Wheels (front pair steers).
  ctx.fillStyle = '#111827';
  for (const [wx, wy, front] of [[17, -19, 1], [17, 19, 1], [-17, -20, 0], [-17, 20, 0]]) {
    ctx.save(); ctx.translate(wx, wy); if (front) ctx.rotate(k.steerVis * 0.45);
    ctx.beginPath(); ctx.roundRect(-10, -6, 20, 12, 4); ctx.fill(); ctx.restore();
  }
  // Body, nose, seat, driver with helmet in team colours.
  ctx.fillStyle = k.color; ctx.strokeStyle = 'rgba(0,0,0,0.55)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect(-26, -17, 52, 34, 12); ctx.fill(); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath(); ctx.moveTo(26, -10); ctx.lineTo(38, 0); ctx.lineTo(26, 10); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#1f2937'; ctx.beginPath(); ctx.roundRect(-16, -12, 20, 24, 6); ctx.fill();
  ctx.fillStyle = k.suit; ctx.beginPath(); ctx.arc(-4, 0, 11, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = k.color; ctx.beginPath(); ctx.arc(-2, 0, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.roundRect(2, -7, 7, 14, 3); ctx.fill(); // visor
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 15px Verdana'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(String(k.id + 1), -19, 0);
  ctx.restore();
  if (k.shieldT > 0) {
    ctx.strokeStyle = 'rgba(56,189,248,0.9)'; ctx.lineWidth = 4;
    ctx.fillStyle = 'rgba(56,189,248,0.16)';
    ctx.beginPath(); ctx.arc(k.x, k.y, 42 + Math.sin(time * 6) * 3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
  if (k.drifting) { // drift smoke + charge sparks
    ctx.fillStyle = k.driftT > 0.55 ? 'rgba(250,204,21,0.85)' : 'rgba(226,232,240,0.55)';
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(k.x - Math.cos(k.angle) * 26 + (seeded(time * 60 + i + k.id * 9) - 0.5) * 22,
              k.y - Math.sin(k.angle) * 26 + (seeded(time * 60 + i + 40) - 0.5) * 22, 6 + i * 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Name plate, always upright and readable when shrunk.
  ctx.font = 'bold 17px Verdana'; ctx.textAlign = 'center';
  const w = ctx.measureText(k.name).width + 16;
  ctx.fillStyle = k.isPlayer ? 'rgba(202,138,4,0.92)' : 'rgba(15,23,42,0.78)';
  ctx.beginPath(); ctx.roundRect(k.x - w / 2, k.y - 58, w, 24, 7); ctx.fill();
  ctx.fillStyle = '#ffffff'; ctx.textBaseline = 'middle';
  ctx.fillText(k.name, k.x, k.y - 45);
}

// Full world frame with a camera that follows the player kart.
export function drawWorld(ctx, state, W, H) {
  const cam = state.camera;
  ctx.fillStyle = '#0a2e4f'; ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.translate(W / 2, H / 2); ctx.scale(cam.zoom, cam.zoom); ctx.translate(-cam.x, -cam.y);
  drawScenery(ctx, state.time);
  drawTrack(ctx, state.time);
  for (const b of state.boxes) drawItemBox(ctx, b, state.time);
  for (const h of state.hazards) drawHazard(ctx, h, state.time);
  for (const p of state.particles) {
    ctx.fillStyle = p.color; ctx.globalAlpha = Math.max(0, p.life);
    ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
  }
  const order = [...state.karts].sort((a, b) => a.y - b.y);
  for (const k of order) drawKart(ctx, k, state.time);
  ctx.restore();
  // Night vignette.
  const v = ctx.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, H * 0.95);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(2,6,23,0.42)');
  ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
}
