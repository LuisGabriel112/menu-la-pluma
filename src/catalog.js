import { formatMXN, filterSections, sectionSummary, ghostWords } from './menu-logic.js';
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
    <span class="art">${ghostMarkup(ghostWords(section))}${photo}</span>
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

export function mountCatalog(ui, groups, sheet) {
  let active = 0;
  const showGroup = k => {
    active = k;
    const group = groups[k];
    ui.grid.innerHTML = group.sections.map(s => cardMarkup(s, group.tone)).join('');
    ui.groupTabs.querySelectorAll('[role=tab]').forEach((t, i) => t.setAttribute('aria-selected', i === k));
    moveIndicator(ui.groupTabs.querySelector('.indicator'), ui.groupTabs.querySelector(`[data-k="${k}"]`));
    revealList(ui.grid.children);
    activateOnView(ui.grid.children);
  };
  const search = () => {
    const query = ui.search.value.trim();
    ui.grid.hidden = Boolean(query);
    ui.results.hidden = !query;
    if (!query) return showGroup(active);
    ui.results.innerHTML = resultsMarkup(groups, query);
    revealList(ui.results.querySelectorAll('.item'));
  };
  const openSection = (id, fromImg) => {
    const found = findSection(groups, id);
    if (found) sheet.open(found.section, found.tone, fromImg);
  };
  renderGroupTabs(ui, groups);
  ui.groupTabs.addEventListener('click', e => { const t = e.target.closest('[role=tab]'); if (t) showGroup(+t.dataset.k); });
  ui.grid.addEventListener('click', e => { const c = e.target.closest('.card'); if (c) openSection(c.dataset.id, c.querySelector('.photo img')); });
  bindTilt(ui.grid);
  ui.search.addEventListener('input', search);
  addEventListener('resize', () =>
    moveIndicator(ui.groupTabs.querySelector('.indicator'), ui.groupTabs.querySelector(`[data-k="${active}"]`)));
  showGroup(0);
  return { openSection };
}
