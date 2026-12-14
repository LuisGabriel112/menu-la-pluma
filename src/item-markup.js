import { formatMXN, priceOptions } from './menu-logic.js';

export const escapeHTML = text =>
  String(text).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function priceMarkup(item) {
  const options = priceOptions(item);
  if (options.length === 1 && !options[0].label) return `<span class="amount">${formatMXN(options[0].amount)}</span>`;
  return options.map(o => `<span class="chip"><small>${escapeHTML(o.label)}</small>${formatMXN(o.amount)}</span>`).join('');
}

export function itemMarkup(item) {
  const size = item.size ? ` <small class="size">${escapeHTML(item.size)}</small>` : '';
  const desc = item.desc ? `<p class="item-desc">${escapeHTML(item.desc)}</p>` : '';
  return `<li class="item"><div class="item-head"><h4>${escapeHTML(item.name)}${size}</h4>
    <div class="prices">${priceMarkup(item)}</div></div>${desc}</li>`;
}
