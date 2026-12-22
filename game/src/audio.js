// audio.js — tiny WebAudio synth: engine hum tied to speed, pickup chime,
// boost whoosh, spin thud, countdown beeps and a finish fanfare. No files.
export function makeAudio() {
  let ctx = null, engine = null, engineGain = null, muted = false;
  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      engine = ctx.createOscillator(); engine.type = 'sawtooth'; engine.frequency.value = 60;
      const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 520;
      engineGain = ctx.createGain(); engineGain.gain.value = 0;
      engine.connect(filter).connect(engineGain).connect(ctx.destination);
      engine.start();
      return true;
    } catch { return false; }
  }
  function tone(freq, dur, type = 'square', vol = 0.12, slideTo = 0) {
    if (muted || !ensure()) return;
    const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime;
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + dur);
  }
  return {
    unlock: ensure,
    toggleMute() { muted = !muted; if (engineGain) engineGain.gain.value = 0; return muted; },
    get muted() { return muted; },
    engine(speedRatio, racing) {
      if (!ctx || muted) return;
      engine.frequency.value = 55 + Math.abs(speedRatio) * 165;
      engineGain.gain.value = racing ? 0.028 + Math.abs(speedRatio) * 0.03 : 0;
    },
    pickup() { tone(880, 0.12); setTimeout(() => tone(1318, 0.16), 70); },
    boost() { tone(220, 0.45, 'sawtooth', 0.1, 880); },
    spin() { tone(300, 0.4, 'triangle', 0.16, 70); },
    shield() { tone(660, 0.25, 'sine', 0.14, 990); },
    beep(final) { tone(final ? 1046 : 523, final ? 0.5 : 0.18, 'square', 0.14); },
    fanfare() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.32, 'square', 0.13), i * 140)); },
  };
}
