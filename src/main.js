import { mountHero } from './hero.js';
import { mountCatalog } from './catalog.js';
import { createSheet } from './sheet.js';
import { rollText } from './text-roll.js';
import { playOnView } from './in-view.js';
import { mountOrder } from './order.js';
import { playIntro } from './intro.js';
import { createTour } from './tour.js';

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

function orderUI() {
  const dialog = byId('order');
  return { dialog, panel: dialog.querySelector('.panel'), backdrop: dialog.querySelector('.backdrop'),
    body: byId('order-body'), close: byId('order-close'),
    pill: byId('order-pill'), pillCount: byId('order-count'), pillTotal: byId('order-total') };
}

function tourUI() {
  return { root: byId('tour'), spot: byId('tour-spot'), card: byId('tour-card'), count: byId('tour-count'),
    title: byId('tour-title'), text: byId('tour-text'), skip: byId('tour-skip'), back: byId('tour-back'), next: byId('tour-next') };
}

function introUI(glass) {
  return { overlay: byId('intro'), brand: byId('intro-brand'), quill: byId('intro-quill'), rule: byId('intro-rule'),
    sub: byId('intro-sub'), reel: byId('intro-reel'), reelImg: byId('intro-reel-img'), glass };
}

async function start() {
  document.querySelectorAll('.brand, .menu-title').forEach(el => rollText(el));
  const response = await fetch('menu.json');
  if (!response.ok) throw new Error('No se pudo cargar menu.json (' + response.status + ')');
  const menu = await response.json();
  const ui = heroUI();
  mountHero(ui, menu.featured);
  const catalog = mountCatalog(catalogUI(), menu.groups, createSheet(sheetUI()));
  ui.cta.addEventListener('click', () => catalog.openSection(ui.cta.dataset.section, ui.glass.querySelector('img')));
  mountOrder(orderUI());
  playOnView(document.querySelectorAll('.top .roll-host, .info .roll-host, .menu-title'));
  const tour = createTour(tourUI());
  byId('tour-open').addEventListener('click', tour.start);
  await playIntro(introUI(ui.glass), menu.featured);
  tour.startIfFirstVisit();
}

start().catch(error => {
  byId('intro')?.remove();
  byId('grid').innerHTML = '<p class="empty">No pudimos cargar el menú. Recarga la página.</p>';
  console.error(error);
});
