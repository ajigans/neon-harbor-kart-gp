// input.js — keyboard and mouse controls. Arrows/WASD drive, Shift or
// Space drifts, E / Enter / mouse click fires the held item, P pauses,
// R restarts, M mutes. Holding the mouse steers toward the pointer.
export function makeInput(canvas) {
  const keys = new Set();
  const input = {
    keys, mouseX: 640, mouseY: 360, mouseDown: false,
    itemPressed: false, pausePressed: false, restartPressed: false, mutePressed: false, startPressed: false,
  };
  addEventListener('keydown', e => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    if (e.repeat) return;
    keys.add(e.code);
    if (['KeyE', 'Enter', 'KeyF'].includes(e.code)) input.itemPressed = true;
    if (e.code === 'KeyP' || e.code === 'Escape') input.pausePressed = true;
    if (e.code === 'KeyR') input.restartPressed = true;
    if (e.code === 'KeyM') input.mutePressed = true;
    if (['Enter', 'Space'].includes(e.code)) input.startPressed = true;
  });
  addEventListener('keyup', e => keys.delete(e.code));
  canvas.addEventListener('pointermove', e => {
    const r = canvas.getBoundingClientRect();
    input.mouseX = (e.clientX - r.left) * canvas.width / r.width;
    input.mouseY = (e.clientY - r.top) * canvas.height / r.height;
  });
  canvas.addEventListener('pointerdown', () => { input.mouseDown = true; input.itemPressed = true; input.startPressed = true; });
  addEventListener('pointerup', () => { input.mouseDown = false; });
  return input;
}

// Translate raw input into the control shape kart physics consumes.
export function playerControl(input) {
  const k = input.keys;
  let steer = 0;
  if (k.has('ArrowLeft') || k.has('KeyA')) steer -= 1;
  if (k.has('ArrowRight') || k.has('KeyD')) steer += 1;
  if (input.mouseDown && steer === 0) steer = Math.max(-1, Math.min(1, (input.mouseX - 640) / 260));
  return {
    throttle: k.has('ArrowUp') || k.has('KeyW') || input.mouseDown,
    brake: k.has('ArrowDown') || k.has('KeyS'),
    steer,
    drift: k.has('ShiftLeft') || k.has('ShiftRight') || k.has('Space'),
  };
}

// Consume one-shot presses so each fires exactly once.
export function takePresses(input) {
  const out = { item: input.itemPressed, pause: input.pausePressed, restart: input.restartPressed, mute: input.mutePressed, start: input.startPressed };
  input.itemPressed = input.pausePressed = input.restartPressed = input.mutePressed = input.startPressed = false;
  return out;
}
