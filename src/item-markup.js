import { formatMXN, priceOptions, matchRanges } from './menu-logic.js';

export const escapeHTML = text =>
  String(text).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// Escapes the text and wraps every match of the search query in <mark>.
export function highlight(text, query = '') {
  const chars = [...String(text)];
  let html = '';
  let at = 0;
  for (const [start, end] of matchRanges(chars.join(''), query)) {
    html += escapeHTML(chars.slice(at, start).join('')) + '<mark>' + escapeHTML(chars.slice(start, end).join('')) + '</mark>';
    at = end;
  }
  return html + escapeHTML(chars.slice(at).join(''));
}

function priceMarkup(item) {
  const options = priceOptions(item);
  if (options.length === 1 && !options[0].label) return `<span class="amount">${formatMXN(options[0].amount)}</span>`;
  return options.map(o => `<span class="chip"><small>${escapeHTML(o.label)}</small><span>${formatMXN(o.amount)}</span></span>`).join('');
}

export function itemMarkup(item, { section = '', query = '' } = {}) {
  const size = item.size ? ` <small class="size">${escapeHTML(item.size)}</small>` : '';
  const desc = item.desc ? `<p class="item-desc">${highlight(item.desc, query)}</p>` : '';
  return `<li class="item"><div class="item-head"><h4>${highlight(item.name, query)}${size}</h4>
    <div class="prices">${priceMarkup(item)}</div></div>${desc}</li>`;
}
