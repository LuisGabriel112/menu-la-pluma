import { formatMXN, filterSections, sectionSummary, ghostWords, railStep } from './menu-logic.js';
import { itemMarkup, escapeHTML, highlight } from './item-markup.js';
import { revealList, moveIndicator } from './motion.js';
import { ghostMarkup } from './text-roll.js';
import { activateOnView } from './in-view.js';
import { bindTilt } from './tilt.js';

// The card shows only the big word behind the photo; the full name, count and price stay for screen readers.
function cardMarkup(section, tone) {
  const { count, minPrice } = sectionSummary(section);
  const from = minPrice === null ? '' : ` · desde ${formatMXN(minPrice)}`;
  const photo = section.img
    ? `<span class="photo" style="--img:url('${section.img}')"><span class="knock"></span><img src="${section.img}" alt="" loading="lazy"></span>`
    : '';
  return `<button class="card" data-id="${section.id}" style="--tone:${tone}">
    <span class="art"><i class="fan"></i>${ghostMarkup(ghostWords(section))}${photo}</span>
    <span class="sr">${escapeHTML(section.title)} · ${count} productos${from}</span></button>`;
}

function resultsMarkup(groups, query) {
  const sections = groups.flatMap(g => filterSections(g.sections, query));
  if (!sections.length) return `<p class="empty">No encontramos “${escapeHTML(query)}”. Prueba con otra palabra.</p>`;
  return sections.map(s => `<section class="result"><h3>${highlight(s.title, query)}</h3>
    <ul>${s.items.map(item => itemMarkup(item, { section: s.id, query })).join('')}</ul></section>`).join('');
}

function renderGroupTabs(ui, groups) {
  ui.groupTabs.innerHTML = groups.map((g, k) =>
    `<button role="tab" data-k="${k}" aria-selected="${k === 0}">${g.title}</button>`).join('')
    + '<i class="indicator" aria-hidden="true"></i>';
}

function findSection(groups, id) {
  for (const group of groups) {
    const section = group.sections.find(s => s.id === id);
    if (section) return { section, tone: group.tone };
  }
  return null;
}

const ARROW = d => `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="${d}"/></svg>`;

// One Netflix-style row per group: a title, desktop arrows and a rail that scrolls sideways.
function rowMarkup(group, k) {
  return `<section class="row" data-k="${k}" aria-labelledby="row-${k}">
    <header class="row-head"><h3 id="row-${k}">${escapeHTML(group.title)}</h3>
      <span class="row-count">${group.sections.length} categorías</span>
      <button class="rail-arrow" data-dir="-1" aria-label="Anteriores">${ARROW('M15 6l-6 6 6 6')}</button>
      <button class="rail-arrow" data-dir="1" aria-label="Siguientes">${ARROW('M9 6l6 6-6 6')}</button></header>
    <div class="rail">${group.sections.map(s => cardMarkup(s, group.tone)).join('')}</div></section>`;
}

function setActiveTab(ui, k) {
  ui.groupTabs.querySelectorAll('[role=tab]').forEach((t, i) => t.setAttribute('aria-selected', i === k));
  moveIndicator(ui.groupTabs.querySelector('.indicator'), ui.groupTabs.querySelector(`[data-k="${k}"]`));
}

// The tab follows whichever row crosses the upper third of the screen.
function followRows(ui, onRow) {
  const observer = new IntersectionObserver(entries => entries.filter(e => e.isIntersecting)
    .forEach(e => onRow(+e.target.dataset.k)), { rootMargin: '-30% 0px -60% 0px' });
  ui.grid.querySelectorAll('.row').forEach(row => observer.observe(row));
}

function bindArrows(grid) {
  grid.addEventListener('click', e => {
    const arrow = e.target.closest('.rail-arrow');
    if (!arrow) return;
    const rail = arrow.closest('.row').querySelector('.rail');
    rail.scrollBy({ left: +arrow.dataset.dir * railStep(rail.clientWidth), behavior: 'smooth' });
  });
}

function bindSearch(ui, groups) {
  ui.search.addEventListener('input', () => {
    const query = ui.search.value.trim();
    ui.grid.hidden = Boolean(query);
    ui.results.hidden = !query;
    if (!query) return;
    ui.results.innerHTML = resultsMarkup(groups, query);
    revealList(ui.results.querySelectorAll('.item'));
  });
}

function bindTabs(ui, show) {
  ui.groupTabs.addEventListener('click', e => {
    const tab = e.target.closest('[role=tab]');
    if (!tab) return;
    show(+tab.dataset.k);
    ui.grid.querySelector(`.row[data-k="${tab.dataset.k}"]`).scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
}

function bindCards(ui, groups, sheet) {
  const openSection = (id, fromImg) => {
    const found = findSection(groups, id);
    if (found) sheet.open(found.section, found.tone, fromImg);
  };
  ui.grid.addEventListener('click', e => { const c = e.target.closest('.card'); if (c) openSection(c.dataset.id, c.querySelector('.photo img')); });
  return openSection;
}

export function mountCatalog(ui, groups, sheet) {
  let active = 0;
  const show = k => { active = k; setActiveTab(ui, k); };
  renderGroupTabs(ui, groups);
  ui.grid.innerHTML = groups.map(rowMarkup).join('');
  bindTabs(ui, show);
  bindSearch(ui, groups);
  bindArrows(ui.grid);
  bindTilt(ui.grid);
  followRows(ui, k => { if (k !== active) show(k); });
  addEventListener('resize', () => setActiveTab(ui, active));
  setActiveTab(ui, 0);
  ui.grid.querySelectorAll('.rail').forEach(rail => revealList(rail.children));
  activateOnView(ui.grid.querySelectorAll('.card'));
  return { openSection: bindCards(ui, groups, sheet) };
}
