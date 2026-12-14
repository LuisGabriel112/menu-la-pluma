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
