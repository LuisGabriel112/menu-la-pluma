// Entrance after the NFC tap: a quill draws itself and the brand rises out of a blur, then the
// guest chooses. "Déjanos tu reseña" opens Google's review form and keeps the choice on screen;
// "Ver el menú" flashes the featured drinks through a small window that opens like an iris.
// A tap during the opening jumps straight to the choice; reduced motion skips the animation.
import { lettersIn, drawLine, riseIn, flash, irisOpen, fadeOut, popIn } from './motion.js';
import { reviewLink } from './menu-logic.js';

const IRIS_ORIGIN = '50% 76%';
const FLASH_MS = 200;
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

function splitLetters(brand) {
  brand.innerHTML = [...brand.textContent].map(ch => `<span class="ch">${ch === ' ' ? '&nbsp;' : ch}</span>`).join('');
  return brand.querySelectorAll('.ch');
}

function skipSignal(overlay) {
  return new Promise(resolve => overlay.addEventListener('pointerdown', resolve, { once: true }));
}

async function opening(ui) {
  drawLine(ui.quill, 1.4);
  await lettersIn(splitLetters(ui.brand), ui.brand);
  riseIn(ui.rule);
  await riseIn(ui.sub, 0.1);
}

function showChoice(ui) {
  ui.overlay.classList.add('settled');
  ui.choice.hidden = false;
  if (reducedMotion()) return;
  [...ui.choice.children].forEach((el, k) => riseIn(el, k * 0.09));
}

function waitForMenu(ui) {
  return new Promise(resolve => ui.toMenu.addEventListener('click', resolve, { once: true }));
}

function showDrink(ui, drink) {
  ui.reel.style.background = drink.bg;
  ui.reelImg.src = drink.img;
  return flash(ui.reelImg);
}

async function montage(ui, drinks) {
  fadeOut(ui.content, 0.3);
  await riseIn(ui.reel);
  for (const drink of [...drinks.slice(1), drinks[0]]) {
    showDrink(ui, drink);
    await wait(FLASH_MS);
  }
}

async function openToMenu(ui, drinks) {
  if (!reducedMotion()) await montage(ui, drinks);
  showDrink(ui, drinks[0]);
  ui.reel.style.opacity = 1;
  await irisOpen(ui.reel, IRIS_ORIGIN);
  popIn(ui.glass);
  await fadeOut(ui.overlay, 0.35);
}

export async function playIntro(ui, drinks, brand) {
  ui.review.href = reviewLink(brand);
  if (!reducedMotion()) await Promise.race([opening(ui), skipSignal(ui.overlay)]);
  showChoice(ui);
  await waitForMenu(ui);
  if (drinks.length) await openToMenu(ui, drinks);
  ui.overlay.remove();
}
