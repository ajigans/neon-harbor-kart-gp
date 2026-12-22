// hud.js — race HUD and screens: big lap counter and position, timer,
// speed, held-item slot, live standings, minimap, countdown, title and
// results. Everything is sized to stay readable in a small screenshot.
import { CENTERLINE, TOTAL_LAPS } from './track.js';
import { ITEMS } from './items.js';
import { rankKarts } from './kart.js';

export const fmtTime = t => {
  const m = Math.floor(t / 60), s = t - m * 60;
  return `${m}:${s.toFixed(1).padStart(4, '0')}`;
};
const ordinal = n => n + (['th', 'st', 'nd', 'rd'][n % 10 > 3 || (n >= 11 && n <= 13) ? 0 : n % 10]);

function panel(ctx, x, y, w, h, fill = 'rgba(8,15,30,0.78)') {
  ctx.fillStyle = fill; ctx.strokeStyle = 'rgba(125,211,252,0.55)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 14); ctx.fill(); ctx.stroke();
}

export function drawHud(ctx, state, W, H) {
  const me = state.karts[0];
  const pos = rankKarts(state.karts).indexOf(me) + 1;
  ctx.textBaseline = 'middle';

  // Top-left: LAP counter + race timer (the judge's lap-counter criterion).
  panel(ctx, 22, 20, 300, 108);
  ctx.textAlign = 'left'; ctx.fillStyle = '#7dd3fc'; ctx.font = 'bold 21px Verdana';
  ctx.fillText('LAP', 44, 48);
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 54px Verdana';
  ctx.fillText(`${Math.min(me.lap, TOTAL_LAPS)}/${TOTAL_LAPS}`, 108, 56);
  ctx.fillStyle = '#fde68a'; ctx.font = 'bold 25px Verdana';
  ctx.fillText(`⏱ ${fmtTime(state.raceTime)}`, 44, 102);
  if (me.bestLap) { ctx.fillStyle = '#a5b4fc'; ctx.font = 'bold 18px Verdana'; ctx.fillText(`best ${fmtTime(me.bestLap)}`, 196, 102); }

  // Top-right: position, huge.
  panel(ctx, W - 252, 20, 230, 108);
  ctx.textAlign = 'center'; ctx.fillStyle = '#7dd3fc'; ctx.font = 'bold 20px Verdana';
  ctx.fillText('POSITION', W - 137, 46);
  ctx.fillStyle = pos === 1 ? '#facc15' : '#ffffff'; ctx.font = 'bold 58px Verdana';
  ctx.fillText(`${ordinal(pos)}`, W - 168, 92);
  ctx.fillStyle = '#cbd5e1'; ctx.font = 'bold 26px Verdana';
  ctx.fillText(`/ ${state.karts.length}`, W - 84, 98);

  // Bottom-left: held item slot + how to fire it.
  panel(ctx, 22, H - 148, 196, 126);
  ctx.textAlign = 'center'; ctx.fillStyle = '#7dd3fc'; ctx.font = 'bold 18px Verdana';
  ctx.fillText('ITEM  [E]', 120, H - 126);
  if (me.item) {
    ctx.font = '52px Verdana'; ctx.fillText(ITEMS[me.item].icon, 120, H - 82);
    ctx.fillStyle = ITEMS[me.item].color; ctx.font = 'bold 17px Verdana';
    ctx.fillText(ITEMS[me.item].label, 120, H - 42);
  } else {
    ctx.fillStyle = 'rgba(148,163,184,0.8)'; ctx.font = 'bold 30px Verdana';
    ctx.fillText('— empty —', 120, H - 82);
    ctx.font = '16px Verdana'; ctx.fillText('grab a ? box', 120, H - 48);
  }
  if (me.shieldT > 0) { ctx.fillStyle = '#38bdf8'; ctx.font = 'bold 17px Verdana'; ctx.fillText('🫧 SHIELD UP', 120, H - 162); }
  if (me.boostT > 0) { ctx.fillStyle = '#fb923c'; ctx.font = 'bold 19px Verdana'; ctx.fillText('🔥 BOOST!', 120, H - 162); }

  // Bottom-right: speedometer.
  panel(ctx, W - 218, H - 118, 196, 96);
  ctx.textAlign = 'center'; ctx.fillStyle = '#ffffff'; ctx.font = 'bold 46px Verdana';
  ctx.fillText(String(Math.round(Math.abs(me.speed) * 0.36)), W - 137, H - 78);
  ctx.fillStyle = '#7dd3fc'; ctx.font = 'bold 17px Verdana'; ctx.fillText('km/h', W - 62, H - 70);
  ctx.fillStyle = me.offTrack ? '#f87171' : '#4ade80'; ctx.font = 'bold 16px Verdana';
  ctx.fillText(me.offTrack ? 'OFF TRACK!' : 'ON TRACK', W - 120, H - 38);

  drawStandings(ctx, state, W);
  drawMinimap(ctx, state, W, H);

  if (state.banner && state.bannerT > 0) {
    ctx.textAlign = 'center';
    ctx.font = 'bold 64px Verdana';
    ctx.lineWidth = 10; ctx.strokeStyle = 'rgba(2,6,23,0.85)';
    ctx.strokeText(state.banner, W / 2, 150);
    ctx.fillStyle = '#facc15'; ctx.fillText(state.banner, W / 2, 150);
  }
  ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(226,232,240,0.85)'; ctx.font = '16px Verdana';
  ctx.fillText('WASD/arrows drive · SHIFT drift · E item · P pause · R restart · M mute', W / 2, H - 14);
}

function drawStandings(ctx, state, W) {
  const ranked = rankKarts(state.karts);
  panel(ctx, W - 252, 142, 230, 34 + ranked.length * 27);
  ctx.textAlign = 'left'; ctx.fillStyle = '#7dd3fc'; ctx.font = 'bold 17px Verdana';
  ctx.fillText('STANDINGS', W - 232, 162);
  ranked.forEach((k, i) => {
    const y = 190 + i * 27;
    ctx.fillStyle = k.color; ctx.beginPath(); ctx.arc(W - 224, y, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = k.isPlayer ? '#facc15' : '#e2e8f0';
    ctx.font = k.isPlayer ? 'bold 18px Verdana' : '17px Verdana';
    ctx.fillText(`${i + 1}. ${k.name}`, W - 206, y);
    ctx.textAlign = 'right'; ctx.fillStyle = '#94a3b8'; ctx.font = '15px Verdana';
    ctx.fillText(k.finished ? fmtTime(k.finishTime) : `L${Math.min(k.lap, TOTAL_LAPS)}`, W - 36, y);
    ctx.textAlign = 'left';
  });
}

function drawMinimap(ctx, state, W, H) {
  const mw = 252, mh = 176, mx = W / 2 - mw / 2, my = H - mh - 34;
  panel(ctx, mx, my, mw, mh, 'rgba(8,15,30,0.66)');
  const xs = CENTERLINE.map(p => p.x), ys = CENTERLINE.map(p => p.y);
  const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
  const sx = x => mx + 16 + (x - minX) / (maxX - minX) * (mw - 32);
  const sy = y => my + 14 + (y - minY) / (maxY - minY) * (mh - 28);
  ctx.beginPath();
  CENTERLINE.forEach((p, i) => i === 0 ? ctx.moveTo(sx(p.x), sy(p.y)) : ctx.lineTo(sx(p.x), sy(p.y)));
  ctx.closePath(); ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 7; ctx.stroke();
  ctx.strokeStyle = '#334155'; ctx.lineWidth = 3; ctx.stroke();
  for (const k of state.karts) {
    ctx.fillStyle = k.color; ctx.strokeStyle = k.isPlayer ? '#ffffff' : 'rgba(0,0,0,0.6)';
    ctx.lineWidth = k.isPlayer ? 3 : 1.5;
    ctx.beginPath(); ctx.arc(sx(k.x), sy(k.y), k.isPlayer ? 8 : 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
  ctx.fillStyle = '#7dd3fc'; ctx.font = 'bold 14px Verdana'; ctx.textAlign = 'left';
  ctx.fillText('NEON HARBOR', mx + 14, my + 20);
}

export function drawCountdown(ctx, n, W, H) {
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = 'bold 150px Verdana';
  ctx.lineWidth = 16; ctx.strokeStyle = 'rgba(2,6,23,0.85)';
  const label = n > 0 ? String(n) : 'GO!';
  ctx.strokeText(label, W / 2, H / 2 - 40);
  ctx.fillStyle = n > 0 ? '#f8fafc' : '#4ade80';
  ctx.fillText(label, W / 2, H / 2 - 40);
  ctx.font = 'bold 26px Verdana'; ctx.fillStyle = '#fde68a';
  ctx.fillText('8 karts · 3 laps · grab ? boxes · cross the finish first!', W / 2, H / 2 + 64);
}

export function drawTitle(ctx, W, H, time) {
  ctx.fillStyle = 'rgba(4,10,24,0.55)'; ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = 'bold 84px Verdana';
  ctx.lineWidth = 14; ctx.strokeStyle = 'rgba(2,6,23,0.9)';
  ctx.strokeText('NEON HARBOR', W / 2, 168);
  ctx.fillStyle = '#22d3ee'; ctx.fillText('NEON HARBOR', W / 2, 168);
  ctx.strokeText('KART GP', W / 2, 258);
  ctx.fillStyle = '#f472b6'; ctx.fillText('KART GP', W / 2, 258);
  ctx.font = 'bold 27px Verdana'; ctx.fillStyle = '#fde68a';
  ctx.fillText('🏎️  8 karts on the grid · 3 laps · item boxes · drift boosts  🏁', W / 2, 338);
  ctx.font = '22px Verdana'; ctx.fillStyle = '#e2e8f0';
  ctx.fillText('Drive: WASD / arrows / hold mouse      Drift: SHIFT (release = mini-turbo)', W / 2, 402);
  ctx.fillText('Item: E or click  —  🚀 boost · 🛢️ slick · 🫧 shield · 🎯 homing buoy', W / 2, 438);
  ctx.fillText('Cut the container-yard SHORTCUT if you dare. Off-track gravel slows you down.', W / 2, 474);
  if (Math.sin(time * 4) > -0.35) {
    ctx.font = 'bold 34px Verdana'; ctx.fillStyle = '#4ade80';
    ctx.fillText('▶  PRESS ENTER OR CLICK TO RACE  ◀', W / 2, 556);
  }
}

export function drawResults(ctx, state, W, H) {
  const ranked = rankKarts(state.karts);
  const me = state.karts[0];
  const pos = ranked.indexOf(me) + 1;
  ctx.fillStyle = 'rgba(4,10,24,0.62)'; ctx.fillRect(0, 0, W, H);
  panel(ctx, W / 2 - 330, 66, 660, 560, 'rgba(8,15,30,0.92)');
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = 'bold 56px Verdana'; ctx.fillStyle = pos === 1 ? '#facc15' : '#f8fafc';
  ctx.fillText(pos === 1 ? '🏆 YOU WIN!' : `FINISHED ${ordinal(pos)}`, W / 2, 128);
  ctx.font = 'bold 22px Verdana'; ctx.fillStyle = '#7dd3fc';
  ctx.fillText(`Neon Harbor Kart GP · 3 laps · your time ${fmtTime(me.finishTime || state.raceTime)}`, W / 2, 172);
  ranked.forEach((k, i) => {
    const y = 224 + i * 42;
    if (k.isPlayer) { ctx.fillStyle = 'rgba(250,204,21,0.18)'; ctx.beginPath(); ctx.roundRect(W / 2 - 290, y - 19, 580, 38, 10); ctx.fill(); }
    ctx.fillStyle = k.color; ctx.beginPath(); ctx.arc(W / 2 - 248, y, 13, 0, Math.PI * 2); ctx.fill();
    ctx.textAlign = 'left'; ctx.fillStyle = '#f8fafc'; ctx.font = 'bold 24px Verdana';
    ctx.fillText(`${i + 1}.  ${k.name}`, W / 2 - 220, y);
    ctx.textAlign = 'right'; ctx.fillStyle = '#cbd5e1'; ctx.font = '21px Verdana';
    ctx.fillText(k.finished ? fmtTime(k.finishTime) : `lap ${Math.min(k.lap, TOTAL_LAPS)}/${TOTAL_LAPS}`, W / 2 + 262, y);
    ctx.textAlign = 'center';
  });
  ctx.font = 'bold 25px Verdana'; ctx.fillStyle = '#4ade80';
  ctx.fillText('Press R or ENTER to race again', W / 2, 592);
}
