// Cards lean toward the pointer, with the photo and the word moving apart like layers.
// Android phones lean them with the phone's tilt instead (iPhone would need a permission prompt, so it is skipped).
const MAX_X_DEG = 8;
const MAX_Y_DEG = 6;
const clamp = v => Math.max(-1, Math.min(1, v));

function setTilt(el, x, y) {
  el.style.setProperty('--ry', (x * MAX_X_DEG).toFixed(2) + 'deg');
  el.style.setProperty('--rx', (-y * MAX_Y_DEG).toFixed(2) + 'deg');
  el.style.setProperty('--tx', x.toFixed(3));
  el.style.setProperty('--ty', y.toFixed(3));
}

function bindPointer(grid) {
  let current = null;
  const reset = () => { if (current) setTilt(current, 0, 0); current = null; };
  grid.addEventListener('pointermove', e => {
    const card = e.target.closest('.card');
    if (card !== current) reset();
    if (!card) return;
    current = card;
    const box = card.getBoundingClientRect();
    setTilt(card, (e.clientX - box.left) / box.width * 2 - 1, (e.clientY - box.top) / box.height * 2 - 1);
  });
  grid.addEventListener('pointerleave', reset);
}

function bindOrientation(grid) {
  const needsPermission = typeof DeviceOrientationEvent?.requestPermission === 'function';
  if (!('DeviceOrientationEvent' in window) || needsPermission) return;
  let frame = 0;
  addEventListener('deviceorientation', e => {
    if (e.gamma === null) return;
    cancelAnimationFrame(frame);
    // gamma: left/right lean; beta: front/back, ~45° when a phone is held to read.
    frame = requestAnimationFrame(() => setTilt(grid, clamp(e.gamma / 25), clamp((e.beta - 45) / 25)));
  });
}

export function bindTilt(grid) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (matchMedia('(hover: hover) and (pointer: fine)').matches) bindPointer(grid);
  else bindOrientation(grid);
}
