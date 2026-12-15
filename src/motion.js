// Thin wrapper over Motion (motion.dev) so the rest of the app never imports the CDN directly.
// Under prefers-reduced-motion every helper resolves instantly with the end state.
import { animate } from 'https://cdn.jsdelivr.net/npm/motion@15.0.2/+esm';
import { staggerDelay } from './menu-logic.js';

const EASE_OUT = [0.22, 1, 0.36, 1];
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

function run(element, keyframes, options) {
  if (reduced()) {
    Object.entries(keyframes).forEach(([prop, frames]) => { element.style[prop] = [].concat(frames).at(-1); });
    return Promise.resolve();
  }
  return animate(element, keyframes, { ease: EASE_OUT, ...options }).finished;
}

export function revealList(elements) {
  return Promise.all([...elements].map((el, index) =>
    run(el, { opacity: [0, 1], transform: ['translateY(18px)', 'translateY(0px)'] },
      { duration: 0.5, delay: staggerDelay(index) })));
}

export function sheetIn(panel, backdrop) {
  run(backdrop, { opacity: [0, 1] }, { duration: 0.3 });
  return run(panel, { transform: ['translateY(100%)', 'translateY(0%)'] }, { duration: 0.55 });
}

export function sheetOut(panel, backdrop) {
  run(backdrop, { opacity: [1, 0] }, { duration: 0.25 });
  return run(panel, { transform: ['translateY(0%)', 'translateY(100%)'] }, { duration: 0.35, ease: [0.4, 0, 1, 1] });
}

export function moveIndicator(indicator, target) {
  return run(indicator, { left: target.offsetLeft + 'px', width: target.offsetWidth + 'px' }, { duration: 0.4 });
}

// Intro: each letter rises out of a blur while the word's tracking tightens.
export function lettersIn(letters, word) {
  run(word, { letterSpacing: ['0.6em', '0.08em'] }, { duration: 1.6 });
  return Promise.all([...letters].map((el, index) =>
    run(el, { opacity: [0, 1], filter: ['blur(14px)', 'blur(0px)'], transform: ['translateY(45%)', 'translateY(0%)'] },
      { duration: 0.9, delay: 0.35 + index * 0.05 })));
}

export function drawLine(path, duration = 1.2) {
  const length = path.getTotalLength();
  path.style.strokeDasharray = length;
  return run(path, { strokeDashoffset: [length, 0] }, { duration, ease: [0.65, 0, 0.35, 1] });
}

export function riseIn(element, delay = 0) {
  return run(element, { opacity: [0, 1], transform: ['translateY(10px)', 'translateY(0px)'] }, { duration: 0.6, delay });
}

export function flash(element) {
  return run(element, { opacity: [0, 1], transform: ['scale(.8) rotate(-6deg)', 'scale(1) rotate(0deg)'] }, { duration: 0.28 });
}

export function irisOpen(element, origin) {
  return run(element, { clipPath: [`circle(64px at ${origin})`, `circle(150% at ${origin})`] },
    { duration: 0.9, ease: [0.76, 0, 0.24, 1] });
}

export function fadeOut(element, duration = 0.4) {
  return run(element, { opacity: [1, 0] }, { duration });
}

export function popIn(element, delay = 0) {
  return run(element, { opacity: [0, 1], transform: ['scale(.85) translateY(30px)', 'scale(1) translateY(0px)'] },
    { duration: 0.9, delay });
}

export function moveSpot(spot, box) {
  return run(spot, { top: box.top + 'px', left: box.left + 'px', width: box.width + 'px', height: box.height + 'px' },
    { duration: 0.45 });
}

export function fadeIn(element) {
  return run(element, { opacity: [0, 1], transform: ['translateY(8px)', 'translateY(0px)'] }, { duration: 0.35 });
}
