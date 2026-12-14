import { formatMXN, splitWord, wrapIndex, wordFontScale } from './menu-logic.js';
import { drinkSVG } from './drink-art.js';

const SWAP_MS = 520;
const SWIPE_PX = 50;

function letters(text) {
  return [...text].map(c => `<span>${c}</span>`).join('');
}

function glassMarkup(drink) {
  return drink.img ? `<img src="${drink.img}" alt="${drink.name}">` : drinkSVG(drink.layers, drink.name);
}

function staggerLetters(root, dir) {
  root.querySelectorAll('.half span').forEach((span, k, all) => {
    span.style.transitionDelay = (dir === 'next' ? k : all.length - k) * 35 + 'ms';
  });
}

function setTheme(drink) {
  const style = document.documentElement.style;
  style.setProperty('--bg', drink.bg);
  style.setProperty('--accent', drink.accent);
  style.setProperty('--on-accent', drink.on);
}

function renderTabs(ui, drinks, go) {
  ui.tabs.innerHTML = '';
  drinks.forEach((drink, k) => {
    const tab = document.createElement('button');
    tab.className = 'tab';
    tab.innerHTML = '<i></i>' + drink.word;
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
  ui.glass.innerHTML = glassMarkup(drink);
  ui.name.textContent = drink.name;
  ui.tag.textContent = drink.tag;
  ui.desc.textContent = drink.desc;
  ui.price.textContent = formatMXN(drink.price);
  ui.cta.dataset.section = drink.section;
  setTheme(drink);
  ui.tabs.querySelectorAll('.tab').forEach((t, k) => t.setAttribute('aria-current', k === index));
}

function animateSwap(ui, dir, swap) {
  staggerLetters(ui.word, dir);
  ui.word.className = 'word out ' + dir;
  ui.glass.className = 'glass out ' + dir;
  setTimeout(() => {
    swap();
    ui.glass.className = 'glass in ' + dir;
    ui.word.className = 'word out ' + (dir === 'next' ? 'prev' : 'next');
    void ui.glass.offsetWidth; // force reflow so the "in" position applies before animating back
    staggerLetters(ui.word, dir);
    ui.glass.className = 'glass';
    ui.word.className = 'word';
  }, SWAP_MS);
}

function bindInput(ui, step) {
  ui.next.onclick = () => step(1);
  ui.prev.onclick = () => step(-1);
  document.addEventListener('keydown', e => {
    if (e.target.matches('input, textarea')) return;
    if (e.key === 'ArrowRight') step(1);
    if (e.key === 'ArrowLeft') step(-1);
  });
  let startX = null;
  ui.stage.addEventListener('pointerdown', e => { startX = e.clientX; });
  ui.stage.addEventListener('pointerup', e => {
    const dx = startX === null ? 0 : e.clientX - startX;
    startX = null;
    if (Math.abs(dx) > SWIPE_PX) step(dx < 0 ? 1 : -1);
  });
}

export function mountHero(ui, drinks) {
  let index = 0;
  let busy = false;
  const go = (target, dir) => {
    const next = wrapIndex(target, drinks.length);
    if (next === index || busy) return;
    busy = true;
    animateSwap(ui, dir || (next > index ? 'next' : 'prev'), () => { index = next; paint(ui, drinks[index], index); });
    setTimeout(() => { busy = false; }, SWAP_MS * 2);
  };
  renderTabs(ui, drinks, go);
  bindInput(ui, delta => go(index + delta, delta > 0 ? 'next' : 'prev'));
  paint(ui, drinks[0], 0);
}
