import { mountHero } from './hero.js';
import { mountCatalog } from './catalog.js';
import { createSheet } from './sheet.js';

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

async function start() {
  const response = await fetch('menu.json');
  if (!response.ok) throw new Error('No se pudo cargar menu.json (' + response.status + ')');
  const menu = await response.json();
  const ui = heroUI();
  mountHero(ui, menu.featured);
  const catalog = mountCatalog(catalogUI(), menu.groups, createSheet(sheetUI()));
  ui.cta.addEventListener('click', () => catalog.openSection(ui.cta.dataset.section));
}

start().catch(error => {
  byId('grid').innerHTML = '<p class="empty">No pudimos cargar el menú. Recarga la página.</p>';
  console.error(error);
});
