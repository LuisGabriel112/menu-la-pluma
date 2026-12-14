// "Mi pedido": the guest taps prices to build a list to show the waiter. Kept in localStorage,
// so it survives a reload at the table. Nothing is sent anywhere.
import { formatMXN, orderKey, addToOrder, changeQty, orderTotals } from './menu-logic.js';
import { escapeHTML } from './item-markup.js';
import { sheetIn, sheetOut, revealList } from './motion.js';
import { buzz } from './haptics.js';

const STORAGE_KEY = 'lapluma-order';

function load() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) ?? []; } catch { return []; }
}

function save(order) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(order)); } catch { /* private mode: keep in memory only */ }
}

function lineMarkup(line) {
  const label = line.label ? ` <small class="size">${escapeHTML(line.label)}</small>` : '';
  return `<li class="item order-line"><div class="item-head"><h4>${escapeHTML(line.name)}${label}</h4>
    <div class="qty"><button data-qty="-1" data-key="${escapeHTML(line.key)}" aria-label="Quitar uno">−</button>
    <b>${line.qty}</b><button data-qty="1" data-key="${escapeHTML(line.key)}" aria-label="Agregar uno">+</button>
    <span class="amount">${formatMXN(line.qty * line.amount)}</span></div></div></li>`;
}

function bodyMarkup(order) {
  if (!order.length) return '<h3 class="order-title">Mi pedido</h3><p class="empty">Toca un precio en el menú para agregarlo aquí.</p>';
  const { total } = orderTotals(order);
  return `<h3 class="order-title">Mi pedido</h3><ul>${order.map(lineMarkup).join('')}</ul>
    <div class="order-total"><span>Total</span><b>${formatMXN(total)}</b></div>
    <p class="note">Enséñale esta lista a tu mesero para ordenar.</p>
    <button class="order-clear" data-clear>Vaciar pedido</button>`;
}

export function mountOrder(ui) {
  let order = load();
  let closing = false;

  const renderPill = bump => {
    const { count, total } = orderTotals(order);
    ui.pill.hidden = count === 0;
    ui.pillCount.textContent = count;
    ui.pillTotal.textContent = formatMXN(total);
    if (bump) {
      ui.pill.classList.remove('bump');
      void ui.pill.offsetWidth; // restart the bump animation
      ui.pill.classList.add('bump');
    }
  };
  const update = (next, bump) => {
    order = next;
    save(order);
    renderPill(bump);
    if (ui.dialog.open) ui.body.innerHTML = bodyMarkup(order);
  };

  document.addEventListener('click', e => {
    const button = e.target.closest('[data-add]');
    if (!button) return;
    const { section, name, label, amount } = button.dataset;
    update(addToOrder(order, { key: orderKey(section, name, label), name, label, amount: Number(amount) }), true);
    buzz(12);
    button.classList.remove('added');
    void button.offsetWidth;
    button.classList.add('added');
  });

  ui.body.addEventListener('click', e => {
    const qty = e.target.closest('[data-qty]');
    if (qty) update(changeQty(order, qty.dataset.key, Number(qty.dataset.qty)));
    if (e.target.closest('[data-clear]')) update([]);
  });

  const close = async () => {
    if (!ui.dialog.open || closing) return;
    closing = true;
    await sheetOut(ui.panel, ui.backdrop);
    ui.dialog.close();
    closing = false;
  };
  ui.pill.addEventListener('click', () => {
    ui.body.innerHTML = bodyMarkup(order);
    ui.dialog.showModal();
    sheetIn(ui.panel, ui.backdrop);
    revealList(ui.body.querySelectorAll('.item'));
  });
  ui.close.addEventListener('click', close);
  ui.backdrop.addEventListener('click', close);
  ui.dialog.addEventListener('cancel', e => { e.preventDefault(); close(); });

  renderPill(false);
}
