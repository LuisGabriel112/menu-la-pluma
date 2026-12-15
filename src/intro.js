// Entrance: brand letters rise, a curtain lifts, then the featured drink pops in.
// Tapping or pressing a key skips it; reduced-motion users never see it.
import { lettersIn, curtainUp, popIn } from './motion.js';

const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

function splitLetters(brand) {
  brand.innerHTML = [...brand.textContent].map(ch => `<span class="ch">${ch === ' ' ? '&nbsp;' : ch}</span>`).join('');
  return brand.querySelectorAll('.ch');
}

function skipSignal(overlay) {
  return new Promise(resolve => {
    overlay.addEventListener('pointerdown', resolve, { once: true });
    addEventListener('keydown', resolve, { once: true });
  });
}

export async function playIntro(overlay, brand, glass) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { overlay.remove(); return; }
  const letters = splitLetters(brand);
  await Promise.race([lettersIn(letters).then(() => wait(450)), skipSignal(overlay)]);
  popIn(glass, 0.25);
  await curtainUp(overlay);
  overlay.remove();
}
