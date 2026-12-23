import { mountHero } from './hero.js';
import { mountCatalog } from './catalog.js';
import { createSheet } from './sheet.js';
import { rollText } from './text-roll.js';
import { playOnView } from './in-view.js';
import { playIntro } from './intro.js';
import { withPlace } from './menu-logic.js';
import { createTour } from './tour.js';
import { dressMenu } from './card-feathers.js';

const byId = id => document.getElementById(id);

function heroUI() {
  return {
    stage: byId('stage'), word: byId('word'), left: byId('h1'), right: byId('h2'), glass: byId('glass'),
    name: byId('name'), tag: byId('temp'), desc: byId('desc'), price: byId('price'), cta: byId('cta'),
    tabs: byId('tabs'), next: byId('next'), prev: byId('prev'),
  };
}

function catalogUI() {
  return { groupTabs: byId('groups'), grid: byId('grid'), results: byId('results'), search: byId('search') };
}

function sheetUI() {
  const dialog = byId('sheet');
  return { dialog, panel: dialog.querySelector('.panel'), backdrop: dialog.querySelector('.backdrop'),
    body: byId('sheet-body'), close: byId('sheet-close') };
}

function tourUI() {
  return { root: byId('tour'), spot: byId('tour-spot'), card: byId('tour-card'), count: byId('tour-count'),
    title: byId('tour-title'), text: byId('tour-text'), skip: byId('tour-skip'), back: byId('tour-back'), next: byId('tour-next') };
}

function introUI(glass) {
  return { overlay: byId('intro'), brand: byId('intro-brand'), quill: byId('intro-quill'), rule: byId('intro-rule'),
    sub: byId('intro-sub'), reel: byId('intro-reel'), reelImg: byId('intro-reel-img'), glass,
    content: byId('intro-content'), choice: byId('intro-choice'), toMenu: byId('intro-menu'), review: byId('intro-review') };
}

// The feather stage needs WebGL and a photo of every drink; anything else keeps the photo hero.
async function loadStage(ui, drinks) {
  if (!drinks.length || !drinks.every(d => d.img)) return null;
  const { startStage } = await import('./live-stage.js');
  return startStage({ hero: ui.stage.parentElement, info: document.querySelector('.info'), canvas: byId('feathers') }, drinks);
}

async function start() {
  document.querySelectorAll('.brand, .menu-title').forEach(el => rollText(el));
  const response = await fetch('menu.json');
  if (!response.ok) throw new Error('No se pudo cargar menu.json (' + response.status + ')');
  const menu = await response.json();
  const ui = heroUI();
  const hero = mountHero(ui, menu.featured);
  const live = loadStage(ui, menu.featured).catch(error => { console.warn('Hero sin plumas:', error); return null; });
  const catalog = mountCatalog(catalogUI(), menu.groups, createSheet(sheetUI()));
  ui.cta.addEventListener('click', () => catalog.openSection(ui.cta.dataset.section, ui.glass.querySelector('img')));
  dressMenu(document.querySelector('.catalog'), menu.groups);
  playOnView(document.querySelectorAll('.top .roll-host, .info .roll-host, .menu-title'));
  const tour = createTour(tourUI());
  byId('tour-open').addEventListener('click', tour.start);
  await playIntro(introUI(ui.glass), menu.featured, withPlace(menu.brand, location.search), { live, goLive: hero.goLive });
  tour.startIfFirstVisit();
}

start().catch(error => {
  byId('intro')?.remove();
  byId('grid').innerHTML = '<p class="empty">No pudimos cargar el menú. Recarga la página.</p>';
  console.error(error);
});
