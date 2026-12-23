import test from 'node:test';
import assert from 'node:assert/strict';
import { mixHex, plumagePalette, clamp01, smooth01, fanFeathers, wingFeathers, stepSwap, stageLayout, wordBoxes, nextResolution, deepenTone, COVER_MS } from '../src/feather-logic.js';

const near = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) < eps, `${a} vs ${b}`);

test('mixHex goes from one colour to the other', () => {
  assert.equal(mixHex('#000000', '#ffffff', 0), '#000000');
  assert.equal(mixHex('#000000', '#ffffff', 1), '#ffffff');
  assert.equal(mixHex('#102030', '#304050', 0.5), '#203040');
});

test('plumagePalette derives every colour from the drink', () => {
  const p = plumagePalette({ accent: '#808080', bg: '#ffffff', on: '#fafafa' });
  assert.deepEqual(p, { deep: '#404040', glow: '#949494', base: '#4f4f4f', tip: '#b5b5b5', edge: '#ffffff', word: '#fafafa' });
});

test('clamp01 and smooth01 stay within 0 and 1', () => {
  assert.deepEqual([clamp01(-1), clamp01(0.4), clamp01(2)], [0, 0.4, 1]);
  assert.deepEqual([smooth01(-1), smooth01(0.5), smooth01(2)], [0, 0.5, 1]);
  assert.ok(smooth01(0.25) < 0.25);
});

test('fanFeathers is symmetric and paints the middle feather of each ring last', () => {
  const fan = fanFeathers([{ count: 5, spread: 2, length: 1, width: 0.2 }, { count: 3, spread: 1, length: 0.5, width: 0.2 }]);
  assert.deepEqual(fan.map(f => f.angle), [-2, 2, -1, 1, 0, -1, 1, 0]);
  assert.deepEqual(fan.map(f => f.ring), [0, 0, 0, 0, 0, 1, 1, 1]);
  assert.deepEqual(fan.slice(0, 5).map(f => f.order), [1, 1, 0.5, 0.5, 0]);
  near(fan[7].width, 0.1);
  assert.equal(fanFeathers().length, 48);
});

test('wingFeathers holds both sides from bottom to top', () => {
  const wings = wingFeathers(3);
  assert.deepEqual(wings.map(w => w.side), [-1, 1, -1, 1, -1, 1]);
  assert.deepEqual([wings[0].order, wings[2].order, wings[5].order], [0, 0.5, 1]);
  near(wings[0].y, -1.15);
  near(wings[5].y, 0.55);
});

test('stepSwap covers the screen before changing the drink', () => {
  let s = stepSwap({ shown: 0, close: 0, bloom: 1 }, 2, 0.275);
  assert.equal(s.shown, 0);
  near(s.close, 0.5);
  assert.equal(s.bloom, 1);
  s = stepSwap(s, 2, 0.3);
  assert.deepEqual(s, { shown: 2, close: 1, bloom: 0 });
  assert.equal(COVER_MS, 550);
});

test('stepSwap opens the wings, then the new drink makes its entrance', () => {
  let s = stepSwap({ shown: 2, close: 1, bloom: 0 }, 2, 0.08);
  near(s.close, 0.9);
  assert.equal(s.bloom, 0);
  s = stepSwap(s, 2, 0.4);
  near(s.close, 0.4);
  near(s.bloom, 0.4 / 1.5);
  for (let k = 0; k < 30; k++) s = stepSwap(s, 2, 0.1);
  assert.deepEqual(s, { shown: 2, close: 0, bloom: 1 });
});

test('stepSwap closes again from where it is when the guest changes his mind', () => {
  const s = stepSwap({ shown: 2, close: 0.5, bloom: 0.3 }, 1, 0.055);
  near(s.close, 0.6);
  assert.equal(s.shown, 2);
});

test('stageLayout keeps the glass inside the free band on phones and centred on desktop', () => {
  const band = { top: 0.4, bottom: -0.2 }, phone = stageLayout(0.46, true, band), desk = stageLayout(1.78, false, band);
  near(phone.glass.h, 0.48);
  near(phone.glass.y - phone.glass.h / 2, band.bottom);
  assert.ok(phone.word.y > phone.glass.y && phone.word.gap === 0);
  near(desk.glass.y, 0.1);
  assert.ok(desk.word.gap > 0.1);
  near(stageLayout(0.2, true, band).glass.h, 0.25); // narrow screens limit by width
});

test('wordBoxes puts the halves at both sides of the glass at the same height', () => {
  const [l, r] = wordBoxes([1, 2], { y: 0.1, h: 0.5, gap: 0.2, half: 0.8 });
  near(l.h, 0.3);
  near(l.x + l.w / 2, -0.2);
  near(r.x - r.w / 2, 0.2);
  near(r.x + r.w / 2, 0.8);
});

test('wordBoxes joins the halves into one centred word without a gap', () => {
  const [l, r] = wordBoxes([1, 2], { y: 0, h: 0.5, gap: 0, half: 0.3 });
  near(l.x + l.w / 2, r.x - r.w / 2);
  near(l.x - l.w / 2, -0.3);
  near(r.x + r.w / 2, 0.3);
  near(wordBoxes([1, 1], { y: 0, h: 0.1, gap: 0, half: 0.3 })[0].h, 0.1);
});

test('nextResolution steps down only when slow, never below the minimum', () => {
  assert.equal(nextResolution(1.5, 20), 1.5);
  assert.equal(nextResolution(1.5, 50), 1.25);
  assert.equal(nextResolution(0.75, 50), 0.75);
});

test('deepenTone keeps the hue and never goes below black', () => {
  assert.equal(deepenTone('#f0ffe1', 1), '#e1ffc3');
  assert.equal(deepenTone('#000000'), '#000000');
});
