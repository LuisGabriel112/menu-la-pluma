import { formatMXN, splitWord, wrapIndex, wordFontScale } from './menu-logic.js';
import { drinkSVG } from './drink-art.js';
import { rollText } from './text-roll.js';
import { playOnce } from './in-view.js';
import { buzz } from './haptics.js';
import { COVER_MS } from './feather-logic.js';

const SWAP_MS = 300;        // the old glass is mostly faded by now (ease-out), so the new one overlaps it
const THROWN_SWAP_MS = 120; // a thrown glass is already off screen: bring the next one in almost at once
const LIVE_BUSY_MS = COVER_MS + 250; // the wings are open enough to take the next swipe
const DRAG_START_PX = 6;      // movement before a press becomes a drag
const THROW_SHARE = 0.22;     // drag past this share of the stage width to change drink
const THROW_SPEED = 0.4;      // px/ms: a quick flick changes drink even if short
const MAX_TILT_DEG = 14;

function letters(text) {
  return [...text].map(c => `<span>${c}</span>`).join('');
}

// Decoded photos, reused on every swap: a fresh <img> would make the phone decode it again mid-animation.
const decodedPhotos = new Map();

function showGlass(glass, drink) {
  const photo = drink.img && decodedPhotos.get(drink.img);
  if (photo) glass.replaceChildren(photo);
  else glass.innerHTML = drink.img ? `<img src="${drink.img}" alt="${drink.name}">` : drinkSVG(drink.layers, drink.name);
}

function staggerLetters(root, dir) {
  root.querySelectorAll('.half span').forEach((span, k, all) => {
    span.style.transitionDelay = (dir === 'next' ? k : all.length - k) * 35 + 'ms';
  });
}

// Scoped to the hero: setting these on the root restyled the whole menu in one frame and froze the swap on phones.
function setTheme(hero, drink) {
  const style = hero.style;
  style.setProperty('--bg', drink.bg);
  style.setProperty('--accent', drink.accent);
  style.setProperty('--on-accent', drink.on);
}

function renderTabs(ui, drinks, go) {
  ui.tabs.innerHTML = '';
  drinks.forEach((drink, k) => {
    const tab = document.createElement('button');
    tab.className = 'tab';
    tab.innerHTML = '<i></i>' + drink.word + '<span class="tab-progress" aria-hidden="true"></span>';
    tab.onclick = () => go(k);
    ui.tabs.append(tab);
  });
}

function paint(ui, drink, index) {
  const [left, right] = splitWord(drink.word);
  ui.left.innerHTML = letters(left);
  ui.right.innerHTML = letters(right);
  ui.word.style.setProperty('--scale', wordFontScale(drink.word));
  ui.word.style.setProperty('--half', left.length);
  ui.word.setAttribute('aria-label', drink.word);
  showGlass(ui.glass, drink);
  rollText(ui.name, drink.name);
  playOnce(ui.name.parentElement);
  ui.tag.textContent = drink.tag;
  ui.desc.textContent = drink.desc;
  ui.price.textContent = formatMXN(drink.price);
  ui.cta.dataset.section = drink.section;
  setTheme(ui.stage.parentElement, drink);
  ui.tabs.querySelectorAll('.tab').forEach((t, k) => t.setAttribute('aria-current', k === index));
}

function animateSwap(ui, dir, swap) {
  const thrown = (parseFloat(ui.stage.parentElement.style.getPropertyValue('--dx')) || 0) !== 0;
  staggerLetters(ui.word, dir);
  ui.word.className = 'word out ' + dir;
  ui.glass.className = 'glass out ' + dir;
  setTimeout(() => {
    swap();
    ui.glass.className = 'glass in ' + dir;
    setDrag(ui.stage.parentElement, 0); // a thrown glass is gone: the new one starts centered
    ui.word.className = 'word out ' + (dir === 'next' ? 'prev' : 'next');
    void ui.glass.offsetWidth; // force reflow so the "in" position applies before animating back
    staggerLetters(ui.word, dir);
    ui.glass.className = 'glass';
    ui.word.className = 'word';
  }, thrown ? THROWN_SWAP_MS : SWAP_MS);
}

// With the feather stage the text changes while the wings cover the screen.
function coverSwap(ui, stage, target, swap) {
  stage.show(target);
  setTimeout(() => { setDrag(ui.stage.parentElement, 0); swap(); }, COVER_MS);
}

function bindInput(ui, step) {
  ui.next.onclick = () => step(1);
  ui.prev.onclick = () => step(-1);
  document.addEventListener('keydown', e => {
    if (e.target.matches('input, textarea')) return;
    if (e.key === 'ArrowRight') step(1);
    if (e.key === 'ArrowLeft') step(-1);
  });
}

function setDrag(hero, dx) {
  hero.style.setProperty('--dx', dx + 'px');
  hero.style.setProperty('--drot', Math.max(-MAX_TILT_DEG, Math.min(MAX_TILT_DEG, dx * 0.05)) + 'deg');
}

// The glass follows the finger (or mouse) and tilts; let go short and it springs back,
// drag far or flick and it is thrown out as the next drink comes in.
function bindDrag(ui, step) {
  const hero = ui.stage.parentElement;
  let start = null;
  let dragging = false;
  let last = { x: 0, t: 0 };
  let speed = 0;
  const end = e => {
    if (!start) return;
    const dx = e.clientX - start.x;
    const thrown = dragging && e.type === 'pointerup'
      && (Math.abs(dx) > ui.stage.clientWidth * THROW_SHARE || Math.abs(speed) > THROW_SPEED);
    hero.classList.remove('dragging');
    if (!thrown || !step(dx < 0 ? 1 : -1)) setDrag(hero, 0);
    start = null;
    dragging = false;
  };
  ui.stage.addEventListener('pointerdown', e => {
    if (e.button > 0) return;
    start = { x: e.clientX };
    last = { x: e.clientX, t: e.timeStamp };
    speed = 0;
  });
  ui.stage.addEventListener('pointermove', e => {
    if (!start) return;
    const dx = e.clientX - start.x;
    if (!dragging && Math.abs(dx) > DRAG_START_PX) {
      dragging = true;
      hero.classList.add('dragging');
      ui.stage.setPointerCapture(e.pointerId);
    }
    if (!dragging) return;
    speed = speed * 0.4 + (e.clientX - last.x) / Math.max(1, e.timeStamp - last.t) * 0.6; // smoothed
    last = { x: e.clientX, t: e.timeStamp };
    setDrag(hero, dx);
  });
  ui.stage.addEventListener('pointerup', end);
  ui.stage.addEventListener('pointercancel', end);
}

// Autoplay: the active tab's bar fills (CSS animation) and its end moves to the next drink.
// CSS pauses the bar on hover, press, drag, an open sheet, or when the hero is off screen.
function bindAutoplay(ui, step) {
  const hero = ui.stage.parentElement;
  ui.tabs.addEventListener('animationend', e => { if (e.animationName === 'fill') step(1); });
  new IntersectionObserver(([entry]) => hero.classList.toggle('paused', !entry.isIntersecting), { threshold: 0.4 })
    .observe(hero);
}

// Desktop depth: the word drifts against the cursor while the glass follows it, so the glass
// reads as the closer layer. CSS (.stage:hover) tucks the letters behind the glass.
function bindParallax(ui) {
  const canHover = matchMedia('(hover: hover) and (pointer: fine)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const hero = ui.stage.parentElement;
  let frame = 0;
  const set = (x, y) => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      hero.style.setProperty('--mx', x.toFixed(3));
      hero.style.setProperty('--my', y.toFixed(3));
    });
  };
  ui.stage.addEventListener('pointermove', e => {
    if (!canHover.matches || reduced.matches) return;
    const box = ui.stage.getBoundingClientRect();
    set((e.clientX - box.left) / box.width * 2 - 1, (e.clientY - box.top) / box.height * 2 - 1);
  });
  ui.stage.addEventListener('pointerleave', () => set(0, 0));
}

// Touch: holding the stage tucks the letters behind the glass, like hovering does on desktop.
function bindPress(ui) {
  const hero = ui.stage.parentElement;
  const release = () => hero.classList.remove('pressing');
  ui.stage.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') hero.classList.add('pressing'); });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(type => ui.stage.addEventListener(type, release));
}

// Intro: the word starts hidden behind the glass and slides out to both sides.
function playIntro(ui) {
  const hero = ui.stage.parentElement;
  requestAnimationFrame(() => setTimeout(() => hero.classList.remove('tucked'), 350));
}

// Decode every hero photo up front so a swap never shows an empty stage while one loads.
function preload(drinks) {
  drinks.filter(d => d.img).forEach(d => {
    const img = new Image();
    img.alt = d.name;
    img.src = d.img;
    img.decode().then(() => decodedPhotos.set(d.img, img), () => {});
  });
}

export function mountHero(ui, drinks) {
  let index = 0;
  let busy = false;
  let live = null; // the feather stage, once it takes over from the photos
  const go = (target, dir) => {
    const next = wrapIndex(target, drinks.length);
    if (next === index || busy) return false;
    busy = true;
    buzz(8);
    const swap = () => { index = next; paint(ui, drinks[index], index); };
    if (live) coverSwap(ui, live, next, swap);
    else animateSwap(ui, dir || (next > index ? 'next' : 'prev'), swap);
    setTimeout(() => { busy = false; }, live ? LIVE_BUSY_MS : SWAP_MS * 2);
    return true;
  };
  const step = delta => go(index + delta, delta > 0 ? 'next' : 'prev');
  renderTabs(ui, drinks, go);
  bindParallax(ui);
  bindPress(ui);
  bindInput(ui, step);
  bindDrag(ui, step);
  bindAutoplay(ui, step);
  preload(drinks);
  paint(ui, drinks[0], 0);
  playIntro(ui);
  return { goLive(stage) { live = stage; stage.show(index); } };
}
