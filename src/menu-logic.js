// Pure menu logic: no DOM, no I/O. Everything here is unit-tested.

const pesos = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
const FULL_SIZE_LETTERS = 6;

export function formatMXN(amount) {
  return '$' + pesos.format(amount);
}

export function priceOptions(item) {
  if (Array.isArray(item.prices)) return item.prices.map(([label, amount]) => ({ label, amount }));
  if (typeof item.price === 'number') return [{ label: '', amount: item.price }];
  return [];
}

export function normalizeText(text) {
  return text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
}

function itemMatches(item, query) {
  return normalizeText(`${item.name} ${item.desc ?? ''}`).includes(query);
}

export function filterSections(sections, rawQuery) {
  const query = normalizeText(rawQuery);
  if (!query) return sections;
  return sections
    .map(section => normalizeText(section.title).includes(query)
      ? section
      : { ...section, items: section.items.filter(item => itemMatches(item, query)) })
    .filter(section => section.items.length > 0);
}

export function splitWord(word) {
  const upper = word.toUpperCase();
  const middle = Math.ceil(upper.length / 2);
  return [upper.slice(0, middle), upper.slice(middle)];
}

export function wrapIndex(index, length) {
  return ((index % length) + length) % length;
}

// Long words (CARAJILLO) must fit the same width as MATCHA, so shrink proportionally.
export function wordFontScale(word) {
  return Math.min(1, FULL_SIZE_LETTERS / word.length);
}

export function sectionSummary(section) {
  const amounts = section.items.flatMap(item => priceOptions(item).map(o => o.amount));
  return { count: section.items.length, minPrice: amounts.length ? Math.min(...amounts) : null };
}

const STAGGER_STEP = 0.04;
const STAGGER_MAX = 0.4;

// Long lists (20 paletas) must not take seconds to appear, so the delay is capped.
export function staggerDelay(index) {
  return Math.min(STAGGER_MAX, Math.round(index * STAGGER_STEP * 100) / 100);
}

// Big decorative word behind a card's photo: the short "word" if the section has one, else its title.
// The longest word sets the font size, so every card fills its width the same way.
export function ghostWords(section) {
  const words = (section.word ?? section.title).toUpperCase().split(/[\s|&/]+/).filter(Boolean);
  return { words, longest: Math.max(...words.map(w => [...w].length)) };
}

// Where the (accent-insensitive) query appears in the original text, as [start, end) index pairs.
// Each original character is normalized on its own, so indices map back to the text as written.
export function matchRanges(text, rawQuery) {
  const query = normalizeText(rawQuery);
  if (!query) return [];
  const chars = [...text];
  const folded = chars.map(c => normalizeText(c) || c);
  const ranges = [];
  for (let start = 0; start < chars.length; start++) {
    let joined = '';
    for (let end = start; end < chars.length && joined.length < query.length; end++) {
      joined += folded[end];
      if (joined === query) { ranges.push([start, end + 1]); start = end; break; }
    }
  }
  return ranges;
}

// "Mi pedido": a list of lines { key, name, label, amount, qty }. Pure, so every change returns a new list.
export function orderKey(section, name, label) {
  return [section, name, label].join('|');
}

export function addToOrder(order, line) {
  const found = order.find(l => l.key === line.key);
  if (found) return order.map(l => l.key === line.key ? { ...l, qty: l.qty + 1 } : l);
  return [...order, { ...line, qty: 1 }];
}

export function changeQty(order, key, delta) {
  return order.map(l => l.key === key ? { ...l, qty: l.qty + delta } : l).filter(l => l.qty > 0);
}

export function orderTotals(order) {
  return order.reduce((t, l) => ({ count: t.count + l.qty, total: t.total + l.qty * l.amount }), { count: 0, total: 0 });
}

// Tour: returns the next step index, or -1 once the user moves past the last step.
export function stepAfter(index, direction, total) {
  const next = Math.max(0, index + direction);
  return next >= total ? -1 : next;
}

export function shouldAutoTour(storedFlag) {
  return storedFlag === null;
}

export function tooltipSide(rect, viewportHeight) {
  return viewportHeight - rect.bottom >= rect.top ? 'below' : 'above';
}

// Carousel rows: an arrow press moves about 80% of the visible rail, at least one card's width.
const MIN_RAIL_STEP = 160;
export function railStep(visibleWidth) {
  return Math.max(MIN_RAIL_STEP, Math.round(visibleWidth * 0.8));
}
