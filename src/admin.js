// Admin page: create, edit, delete and reorder products. Every change is saved to menu.json
// through serve.mjs (PUT /api/menu), so it only works while running `npm run dev` on this computer.
import { allSections, addItem, updateItem, deleteItem, moveItem, itemFromForm, formFromItem } from './menu-admin.js';
import { priceOptions, formatMXN, filterSections } from './menu-logic.js';
import { escapeHTML } from './item-markup.js';

const byId = id => document.getElementById(id);
const ui = {
  groups: byId('groups'), search: byId('search'), list: byId('list'), add: byId('new'), status: byId('status'),
  editor: byId('editor'), form: byId('form'), title: byId('editor-title'), prices: byId('prices'),
  addPrice: byId('add-price'), errors: byId('errors'), cancel: byId('cancel'),
};

let menu = null;
let activeGroup = 0;
let editing = null; // { sectionId, index } while editing; null when creating
let statusTimer = 0;

function showStatus(text, isError = false) {
  clearTimeout(statusTimer);
  ui.status.textContent = text;
  ui.status.classList.toggle('error', isError);
  ui.status.hidden = false;
  statusTimer = setTimeout(() => { ui.status.hidden = true; }, isError ? 6000 : 2200);
}

async function loadMenu() {
  const response = await fetch('menu.json', { cache: 'no-store' });
  if (!response.ok) throw new Error('No se pudo cargar menu.json (' + response.status + ')');
  return response.json();
}

// Saves the whole menu; on failure reloads what is on disk so the page never shows unsaved data as saved.
async function commit(next, message) {
  try {
    const response = await fetch('api/menu', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(next) });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error((result.errors ?? ['Error ' + response.status]).join(' '));
    menu = next;
    showStatus(message);
  } catch (error) {
    showStatus('No se guardó: ' + (error.message.includes('fetch') ? 'abre esta página con "npm run dev".' : error.message), true);
    menu = await loadMenu().catch(() => menu);
  }
  render();
}

function priceText(item) {
  const options = priceOptions(item);
  if (!options.length) return 'Sin precio';
  return options.map(o => (o.label ? o.label + ' ' : '') + formatMXN(o.amount)).join(' · ');
}

function itemRow(item, sectionId, index, count) {
  const size = item.size ? `<span class="size">${escapeHTML(item.size)}</span>` : '';
  const desc = item.desc ? `<p>${escapeHTML(item.desc)}</p>` : '';
  const data = `data-section="${escapeHTML(sectionId)}" data-index="${index}"`;
  return `<li class="a-item"><div><b>${escapeHTML(item.name)}</b>${size}${desc}<div class="price">${escapeHTML(priceText(item))}</div></div>
    <div class="a-tools">
      <button data-act="up" ${data} aria-label="Subir ${escapeHTML(item.name)}" ${index === 0 ? 'disabled' : ''}>↑</button>
      <button data-act="down" ${data} aria-label="Bajar ${escapeHTML(item.name)}" ${index === count - 1 ? 'disabled' : ''}>↓</button>
      <button data-act="edit" ${data}>Editar</button>
      <button data-act="delete" ${data}>Eliminar</button>
    </div></li>`;
}

// While searching, indexes must still point at the real position in the section, not the filtered one.
function sectionBlock(section, query) {
  const shown = filterSections([section], query)[0];
  if (!shown) return '';
  const rows = section.items
    .map((item, index) => shown.items.includes(item) ? itemRow(item, section.id, index, section.items.length) : '')
    .join('');
  return `<section class="a-section"><header><h2>${escapeHTML(section.title)}<small>${section.items.length} productos</small></h2>
    <button class="a-ghost" data-act="new" data-section="${escapeHTML(section.id)}">+ Agregar</button></header>
    <ul>${rows || '<li class="a-empty">Sin productos</li>'}</ul></section>`;
}

function render() {
  ui.groups.innerHTML = menu.groups.map((g, k) =>
    `<button role="tab" data-k="${k}" aria-selected="${k === activeGroup}">${escapeHTML(g.title)}</button>`).join('');
  const query = ui.search.value.trim();
  const sections = query ? allSections(menu).map(s => s.section) : menu.groups[activeGroup].sections;
  ui.list.innerHTML = sections.map(s => sectionBlock(s, query)).join('')
    || `<p class="a-empty">No hay productos que coincidan con “${escapeHTML(query)}”.</p>`;
}

function findItem(sectionId, index) {
  return allSections(menu).find(s => s.section.id === sectionId).section.items[index];
}

function priceRow({ label = '', amount = '' } = {}) {
  const row = document.createElement('div');
  row.className = 'a-price';
  row.innerHTML = `<input name="label" placeholder="Etiqueta (opcional)" value="${escapeHTML(label)}" aria-label="Etiqueta del precio">
    <input name="amount" inputmode="decimal" placeholder="$" value="${escapeHTML(amount)}" aria-label="Precio en pesos">
    <button type="button" aria-label="Quitar precio">×</button>`;
  row.querySelector('button').addEventListener('click', () => row.remove());
  ui.prices.append(row);
}

function openEditor(sectionId, index = null) {
  editing = index === null ? null : { sectionId, index };
  const fields = index === null ? { name: '', size: '', desc: '', prices: [{}] } : formFromItem(findItem(sectionId, index));
  ui.title.textContent = index === null ? 'Nuevo producto' : 'Editar producto';
  const select = ui.form.elements.section;
  select.innerHTML = menu.groups.map(g => `<optgroup label="${escapeHTML(g.title)}">${g.sections.map(s =>
    `<option value="${escapeHTML(s.id)}">${escapeHTML(s.title)}</option>`).join('')}</optgroup>`).join('');
  select.value = sectionId ?? menu.groups[activeGroup].sections[0].id;
  for (const key of ['name', 'size', 'desc']) ui.form.elements[key].value = fields[key];
  ui.prices.innerHTML = '';
  (fields.prices.length ? fields.prices : [{}]).forEach(priceRow);
  ui.errors.hidden = true;
  ui.editor.showModal();
  ui.form.elements.name.focus();
}

function submitEditor(event) {
  event.preventDefault();
  const f = ui.form.elements;
  const prices = [...ui.prices.querySelectorAll('.a-price')].map(row => ({
    label: row.querySelector('[name=label]').value, amount: row.querySelector('[name=amount]').value }));
  const { item, errors } = itemFromForm({ name: f.name.value, size: f.size.value, desc: f.desc.value, prices });
  if (errors) {
    ui.errors.innerHTML = errors.map(e => `<li>${escapeHTML(e)}</li>`).join('');
    ui.errors.hidden = false;
    return;
  }
  const next = editing
    ? updateItem(menu, editing.sectionId, editing.index, item, f.section.value)
    : addItem(menu, f.section.value, item);
  ui.editor.close();
  commit(next, editing ? `“${item.name}” actualizado` : `“${item.name}” agregado`);
}

function onListClick(event) {
  const button = event.target.closest('[data-act]');
  if (!button) return;
  const { act, section } = button.dataset;
  const index = Number(button.dataset.index);
  if (act === 'new') return openEditor(section);
  if (act === 'edit') return openEditor(section, index);
  if (act === 'up' || act === 'down') return commit(moveItem(menu, section, index, act === 'up' ? -1 : 1), 'Orden guardado');
  if (act === 'delete') {
    const { name } = findItem(section, index);
    if (confirm(`¿Eliminar “${name}” del menú? No se puede deshacer.`)) commit(deleteItem(menu, section, index), `“${name}” eliminado`);
  }
}

ui.groups.addEventListener('click', e => {
  const tab = e.target.closest('[role=tab]');
  if (!tab) return;
  activeGroup = Number(tab.dataset.k);
  ui.search.value = '';
  render();
});
ui.search.addEventListener('input', render);
ui.list.addEventListener('click', onListClick);
ui.add.addEventListener('click', () => openEditor(null));
ui.addPrice.addEventListener('click', () => priceRow());
ui.cancel.addEventListener('click', () => ui.editor.close());
ui.form.addEventListener('submit', submitEditor);

loadMenu()
  .then(data => { menu = data; render(); })
  .catch(error => { ui.list.innerHTML = '<p class="a-empty">No se pudo cargar el menú.</p>'; console.error(error); });
