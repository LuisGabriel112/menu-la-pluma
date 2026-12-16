import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import {
  allSections, addItem, updateItem, deleteItem, moveItem, itemFromForm, formFromItem, validateMenu,
} from '../src/menu-admin.js';

const menu = () => ({
  featured: [],
  groups: [
    { title: 'Bebidas', sections: [{ id: 'taro', title: 'Taro', items: [{ name: 'Iced Taro', price: 75 }, { name: 'Frappé Taro', price: 80 }] }] },
    { title: 'Cocina', sections: [{ id: 'huevos', title: 'Huevos', items: [{ name: 'Naturales', price: 90 }] }] },
  ],
});
const names = (m, id) => allSections(m).find(s => s.section.id === id).section.items.map(i => i.name);

test('allSections lists every section with its group', () => {
  assert.deepEqual(allSections(menu()).map(s => [s.group, s.section.id]), [['Bebidas', 'taro'], ['Cocina', 'huevos']]);
});

test('addItem appends to the section without touching the original', () => {
  const before = menu();
  const after = addItem(before, 'taro', { name: 'Coconut Taro', price: 85 });
  assert.deepEqual(names(after, 'taro'), ['Iced Taro', 'Frappé Taro', 'Coconut Taro']);
  assert.equal(names(before, 'taro').length, 2);
});

test('addItem rejects an unknown section', () => {
  assert.throws(() => addItem(menu(), 'sushi', { name: 'X' }), /sushi/);
});

test('updateItem replaces in place', () => {
  const after = updateItem(menu(), 'taro', 1, { name: 'Frappé Taro', price: 82 });
  assert.equal(allSections(after)[0].section.items[1].price, 82);
});

test('updateItem to another section moves the item to its end', () => {
  const after = updateItem(menu(), 'taro', 0, { name: 'Iced Taro', price: 75 }, 'huevos');
  assert.deepEqual(names(after, 'taro'), ['Frappé Taro']);
  assert.deepEqual(names(after, 'huevos'), ['Naturales', 'Iced Taro']);
});

test('updateItem and deleteItem reject a bad index', () => {
  assert.throws(() => updateItem(menu(), 'taro', 5, { name: 'X' }));
  assert.throws(() => deleteItem(menu(), 'taro', -1));
});

test('deleteItem removes only that item', () => {
  assert.deepEqual(names(deleteItem(menu(), 'taro', 0), 'taro'), ['Frappé Taro']);
});

test('moveItem swaps neighbours and stays put at the ends', () => {
  assert.deepEqual(names(moveItem(menu(), 'taro', 1, -1), 'taro'), ['Frappé Taro', 'Iced Taro']);
  assert.deepEqual(names(moveItem(menu(), 'taro', 0, -1), 'taro'), ['Iced Taro', 'Frappé Taro']);
});

test('itemFromForm stores one unlabeled price as price', () => {
  assert.deepEqual(itemFromForm({ name: ' Espresso ', size: '2 oz', prices: [{ label: '', amount: '39' }] }).item,
    { name: 'Espresso', size: '2 oz', price: 39 });
});

test('itemFromForm stores labeled variants as prices and drops blank rows', () => {
  const { item } = itemFromForm({ name: 'Chai', desc: 'Especias', prices: [
    { label: 'Caliente 10oz', amount: '80' }, { label: '', amount: '' }, { label: 'Fría 16oz', amount: '86' }] });
  assert.deepEqual(item, { name: 'Chai', prices: [['Caliente 10oz', 80], ['Fría 16oz', 86]], desc: 'Especias' });
});

test('itemFromForm allows an item without price', () => {
  assert.deepEqual(itemFromForm({ name: 'Rosca de Reyes' }).item, { name: 'Rosca de Reyes' });
});

test('itemFromForm reports missing name, bad amounts and unlabeled variants', () => {
  assert.equal(itemFromForm({ name: ' ' }).errors.length, 1);
  assert.equal(itemFromForm({ name: 'X', prices: [{ label: '', amount: 'abc' }] }).errors.length, 1);
  assert.equal(itemFromForm({ name: 'X', prices: [{ label: '', amount: '-3' }] }).errors.length, 1);
  assert.equal(itemFromForm({ name: 'X', prices: [{ label: 'Chica', amount: '10' }, { label: '', amount: '12' }] }).errors.length, 1);
});

test('formFromItem round-trips through itemFromForm', () => {
  for (const item of [{ name: 'Espresso', size: '2 oz', price: 39 }, { name: 'Chai', prices: [['Caliente', 80]], desc: 'x' }, { name: 'Rosca' }]) {
    assert.deepEqual(itemFromForm(formFromItem(item)).item, item);
  }
});

test('validateMenu accepts the real menu.json', async () => {
  const real = JSON.parse(await readFile(new URL('../menu.json', import.meta.url), 'utf8'));
  assert.deepEqual(validateMenu(real), []);
});

test('validateMenu rejects broken shapes', () => {
  assert.equal(validateMenu(null).length, 1);
  const bad = menu();
  bad.groups[0].sections[0].items.push({ name: '', price: -1 }, { name: 'Y', prices: [['a', '5']] });
  bad.groups[1].sections.push({ id: 'taro', items: [] });
  assert.equal(validateMenu(bad).length, 4);
});
