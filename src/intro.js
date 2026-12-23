// Entrance after the NFC tap: a quill draws itself and the brand rises out of a blur, then the
// guest chooses. "Déjanos tu reseña" opens Google's review form and keeps the choice on screen;
// "Ver el menú" hands over to the feather stage: the floating feather falls and the wings open on
// the first drink. Without the stage, the drinks flash through a window that opens like an iris.
// A tap during the opening jumps straight to the choice; reduced motion skips the animation.
import { lettersIn, drawLine, riseIn, flash, irisOpen, fadeOut, popIn } from './motion.js';
import { reviewLink } from './menu-logic.js';

const IRIS_ORIGIN = '50% 76%';
const FLASH_MS = 200;
const STAGE_WAIT_MS = 4000; // past this, enter without the feathers instead of keeping the guest waiting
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

// The curtain turns see-through over the running stage as soon as it is ready.
function revealStage(ui, live) {
  live.then(stage => { if (stage && ui.overlay.isConnected) document.body.classList.add('live'); });
}

async function enterMenu(ui, drinks, live, goLive) {
  ui.toMenu.setAttribute('aria-busy', 'true');
  const stage = await Promise.race([live, wait(STAGE_WAIT_MS)]);
  document.body.classList.toggle('live', Boolean(stage));
  if (!stage) return drinks.length ? openToMenu(ui, drinks) : undefined;
  ui.overlay.classList.add('leaving');
  goLive(stage);
  return fadeOut(ui.overlay, 0.45);
}

export async function playIntro(ui, drinks, brand, { live, goLive }) {
  revealStage(ui, live);
  ui.review.href = reviewLink(brand);
  if (!reducedMotion()) await Promise.race([opening(ui), skipSignal(ui.overlay)]);
  showChoice(ui);
  await waitForMenu(ui);
  await enterMenu(ui, drinks, live, goLive);
  ui.overlay.remove();
}
