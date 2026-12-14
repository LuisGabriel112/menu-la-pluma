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

// Every price is also an "add to my order" button.
function addAttrs(item, option, section) {
  const what = option.label ? `${item.name} ${option.label}` : item.name;
  return `data-add data-section="${escapeHTML(section)}" data-name="${escapeHTML(item.name)}"`
    + ` data-label="${escapeHTML(option.label)}" data-amount="${option.amount}"`
    + ` aria-label="Agregar ${escapeHTML(what)}, ${formatMXN(option.amount)}, a mi pedido"`;
}

const PLUS = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';

function priceMarkup(item, section) {
  const options = priceOptions(item);
  if (options.length === 1 && !options[0].label) {
    return `<span class="amount">${formatMXN(options[0].amount)}</span><button class="add" ${addAttrs(item, options[0], section)}>${PLUS}</button>`;
  }
  return options.map(o => `<button class="chip" ${addAttrs(item, o, section)}><small>${escapeHTML(o.label)}</small><span>${formatMXN(o.amount)} ${PLUS}</span></button>`).join('');
}

export function itemMarkup(item, { section = '', query = '' } = {}) {
  const size = item.size ? ` <small class="size">${escapeHTML(item.size)}</small>` : '';
  const desc = item.desc ? `<p class="item-desc">${highlight(item.desc, query)}</p>` : '';
  return `<li class="item"><div class="item-head"><h4>${highlight(item.name, query)}${size}</h4>
    <div class="prices">${priceMarkup(item, section)}</div></div>${desc}</li>`;
}
