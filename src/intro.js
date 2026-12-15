// Entrance, about 3 s: a quill draws itself, the brand rises out of a blur, the featured drinks
// flash through a small round window, then that window opens like an iris into the hero.
// Tapping or pressing a key jumps to the iris; reduced-motion users never see the intro.
import { lettersIn, drawLine, riseIn, flash, irisOpen, fadeOut, popIn } from './motion.js';

const IRIS_ORIGIN = '50% 76%';
const FLASH_MS = 230;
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

function showDrink(ui, drink) {
  ui.reel.style.background = drink.bg;
  ui.reelImg.src = drink.img;
  return flash(ui.reelImg);
}

async function montage(ui, drinks) {
  await riseIn(ui.reel);
  for (const drink of [...drinks.slice(1), drinks[0]]) {
    showDrink(ui, drink);
    await wait(FLASH_MS);
  }
}

async function sequence(ui, drinks) {
  drawLine(ui.quill, 1.4);
  await lettersIn(splitLetters(ui.brand), ui.brand);
  riseIn(ui.rule);
  await riseIn(ui.sub, 0.1);
  await montage(ui, drinks);
}

export async function playIntro(ui, drinks) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !drinks.length) { ui.overlay.remove(); return; }
  await Promise.race([sequence(ui, drinks), skipSignal(ui.overlay)]);
  showDrink(ui, drinks[0]);
  ui.reel.style.opacity = 1;
  await irisOpen(ui.reel, IRIS_ORIGIN);
  popIn(ui.glass);
  await fadeOut(ui.overlay, 0.35);
  ui.overlay.remove();
}
