import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  formatMXN, priceOptions, normalizeText, filterSections, splitWord, wrapIndex, wordFontScale,
  sectionSummary, staggerDelay, ghostWords, matchRanges, orderKey, addToOrder, changeQty, orderTotals,
  stepAfter, shouldAutoTour, tooltipSide, railStep,
} from '../src/menu-logic.js';

test('formatMXN formats whole pesos with thousands separator', () => {
  assert.equal(formatMXN(87), '$87');
  assert.equal(formatMXN(1420), '$1,420');
});

test('priceOptions returns a single unlabeled price', () => {
  assert.deepEqual(priceOptions({ price: 65 }), [{ label: '', amount: 65 }]);
});

test('priceOptions returns labeled variants in order', () => {
  const item = { prices: [['Caliente 10oz', 80], ['Fría 16oz', 86]] };
  assert.deepEqual(priceOptions(item), [
    { label: 'Caliente 10oz', amount: 80 }, { label: 'Fría 16oz', amount: 86 },
  ]);
});

test('priceOptions returns empty list for items without price', () => {
  assert.deepEqual(priceOptions({ name: 'Rosca de Reyes' }), []);
});

test('normalizeText removes accents and case', () => {
  assert.equal(normalizeText('Frappé ÁRANDANOS'), 'frappe arandanos');
});

const sections = [
  { id: 'taro', title: 'Taro', items: [{ name: 'Frappé Taro' }, { name: 'Iced Taro' }] },
  { id: 'matcha', title: 'Matcha', items: [{ name: 'Frappe Matcha', desc: 'Con hielo' }] },
  { id: 'huevos', title: 'Huevos', items: [{ name: 'Naturales', desc: 'Tres huevos' }] },
];

test('filterSections keeps everything for an empty query', () => {
  assert.equal(filterSections(sections, '  ').length, 3);
});

test('filterSections matches names ignoring accents and drops empty sections', () => {
  const result = filterSections(sections, 'frappe');
  assert.deepEqual(result.map(s => s.id), ['taro', 'matcha']);
  assert.deepEqual(result[0].items.map(i => i.name), ['Frappé Taro']);
});

test('filterSections matches descriptions and section titles', () => {
  assert.deepEqual(filterSections(sections, 'tres huevos').map(s => s.id), ['huevos']);
  assert.equal(filterSections(sections, 'taro')[0].items.length, 2);
});

test('filterSections returns empty list when nothing matches', () => {
  assert.deepEqual(filterSections(sections, 'sushi'), []);
});

test('splitWord splits uppercase word with the longer half first', () => {
  assert.deepEqual(splitWord('Matcha'), ['MAT', 'CHA']);
  assert.deepEqual(splitWord('Carajillo'), ['CARAJ', 'ILLO']);
});

test('wrapIndex wraps both directions', () => {
  assert.equal(wrapIndex(5, 5), 0);
  assert.equal(wrapIndex(-1, 5), 4);
  assert.equal(wrapIndex(2, 5), 2);
});

test('wordFontScale keeps short words full size and shrinks long ones', () => {
  assert.equal(wordFontScale('Chai'), 1);
  assert.equal(wordFontScale('Matcha'), 1);
  assert.ok(wordFontScale('Carajillo') < 1);
  assert.ok(wordFontScale('Carajillo') > 0.5);
});

test('sectionSummary counts items and finds the lowest price across variants', () => {
  const section = { items: [{ price: 65 }, { prices: [['Caliente', 56], ['Fría', 68]] }, { name: 'Enero' }] };
  assert.deepEqual(sectionSummary(section), { count: 3, minPrice: 56 });
});

test('sectionSummary returns null minPrice when nothing has a price', () => {
  assert.deepEqual(sectionSummary({ items: [{ name: 'Enero' }] }), { count: 1, minPrice: null });
});

test('staggerDelay grows per index and caps long lists', () => {
  assert.equal(staggerDelay(0), 0);
  assert.equal(staggerDelay(2), 0.08);
  assert.equal(staggerDelay(50), 0.4);
});

test('ghostWords prefers the short word and measures the longest one', () => {
  assert.deepEqual(ghostWords({ title: 'Paletas de Agua', word: 'Agua' }), { words: ['AGUA'], longest: 4 });
  assert.deepEqual(ghostWords({ title: 'Hot Cakes' }), { words: ['HOT', 'CAKES'], longest: 5 });
});

test('ghostWords drops separators and counts accented letters once', () => {
  assert.deepEqual(ghostWords({ title: 'Chips | Papas' }), { words: ['CHIPS', 'PAPAS'], longest: 5 });
  assert.equal(ghostWords({ title: 'Té' }).longest, 2);
});

test('matchRanges finds the query ignoring accents and case', () => {
  assert.deepEqual(matchRanges('Frappé Taro', 'frappe'), [[0, 6]]);
  assert.deepEqual(matchRanges('Matcha con matcha', 'MATCHA'), [[0, 6], [11, 17]]);
});

test('matchRanges returns nothing for an empty or missing query', () => {
  assert.deepEqual(matchRanges('Chai', '  '), []);
  assert.deepEqual(matchRanges('Chai', 'taro'), []);
});

test('addToOrder starts a line at one and counts repeats', () => {
  const line = { key: orderKey('chai', 'Chai', 'Fría 16oz'), name: 'Chai', label: 'Fría 16oz', amount: 86 };
  const once = addToOrder([], line);
  assert.equal(once[0].qty, 1);
  assert.equal(addToOrder(once, line)[0].qty, 2);
  assert.equal(once[0].qty, 1, 'the original order is not changed');
});

test('changeQty removes a line that reaches zero', () => {
  const order = [{ key: 'a', amount: 10, qty: 1 }, { key: 'b', amount: 5, qty: 2 }];
  assert.deepEqual(changeQty(order, 'a', -1).map(l => l.key), ['b']);
  assert.equal(changeQty(order, 'b', 1)[1].qty, 3);
});

test('orderTotals adds quantities and money', () => {
  assert.deepEqual(orderTotals([{ amount: 86, qty: 2 }, { amount: 39, qty: 1 }]), { count: 3, total: 211 });
  assert.deepEqual(orderTotals([]), { count: 0, total: 0 });
});

test('stepAfter avanza, retrocede sin bajar de 0 y marca fin', () => {
  assert.equal(stepAfter(0, 1, 5), 1);
  assert.equal(stepAfter(0, -1, 5), 0);
  assert.equal(stepAfter(3, -1, 5), 2);
  assert.equal(stepAfter(4, 1, 5), -1);
});

test('shouldAutoTour solo en la primera visita', () => {
  assert.equal(shouldAutoTour(null), true);
  assert.equal(shouldAutoTour('1'), false);
});

test('tooltipSide pone la tarjeta donde hay más espacio', () => {
  assert.equal(tooltipSide({ top: 100, bottom: 200 }, 800), 'below');
  assert.equal(tooltipSide({ top: 600, bottom: 700 }, 800), 'above');
});

test('railStep avanza casi una pantalla de fila, nunca menos de una tarjeta', () => {
  assert.equal(railStep(1000), 800);
  assert.equal(railStep(100), 160);
});
