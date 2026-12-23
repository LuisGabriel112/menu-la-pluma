// Pure logic of the feather stage: colours, where feathers sit, layout and the timing of a swap.
// Lengths are in screen heights; x and y start at the centre of the screen, y up. No DOM, no WebGL.

const channels = hex => [1, 3, 5].map(at => parseInt(hex.slice(at, at + 2), 16));

export function mixHex(from, to, share) {
  const b = channels(to);
  return '#' + channels(from).map((v, k) => Math.round(v + (b[k] - v) * share).toString(16).padStart(2, '0')).join('');
}

// Every colour comes from the drink's own accent and background, so a new drink needs no extra data.
export function plumagePalette({ accent, bg, on }) {
  return {
    deep: mixHex(accent, '#000000', 0.5), glow: mixHex(accent, bg, 0.16),
    base: mixHex(accent, '#000000', 0.38), tip: mixHex(accent, bg, 0.42), edge: bg, word: on,
  };
}

export const clamp01 = v => Math.min(1, Math.max(0, v));
export const smooth01 = v => { const t = clamp01(v); return t * t * (3 - 2 * t); };

// Rings from the back (long, many) to the front (short, few).
const RINGS = [
  { count: 19, spread: 1.78, length: 1, width: 0.27 },
  { count: 16, spread: 1.66, length: 0.8, width: 0.25 },
  { count: 13, spread: 1.5, length: 0.6, width: 0.23 },
];

// The fan behind the glass, in painting order. Each ring goes from the outside in, so the middle
// feather lies on top. `order` 0..1 is when a feather opens: the middle first.
export function fanFeathers(rings = RINGS) {
  return rings.flatMap(({ count, spread, length, width }, ring) =>
    Array.from({ length: count }, (_, k) => {
      const turn = 1 - Math.floor(k / 2) * 2 / (count - 1), side = k % 2 ? 1 : -1;
      return { ring, angle: side * turn * spread + 0, length, width: width * length, order: turn };
    }));
}

const WING_SPAN = { top: 0.55, bottom: -1.15 };

// The two wings that cover the screen: `side` -1 left, 1 right; `y` is where the feather is held.
export function wingFeathers(perSide) {
  return Array.from({ length: perSide * 2 }, (_, k) => {
    const share = Math.floor(k / 2) / (perSide - 1);
    return { side: k % 2 ? 1 : -1, y: WING_SPAN.bottom + (WING_SPAN.top - WING_SPAN.bottom) * share, order: share };
  });
}

const CLOSE_S = 0.55, OPEN_S = 0.8, BLOOM_S = 1.5, BLOOM_FROM = 0.8;
export const COVER_MS = CLOSE_S * 1000;

// shown: drink on stage (-1 on the landing); close: 1 when the wings cover the screen;
// bloom: how far the shown drink has made its entrance.
export function stepSwap({ shown, close, bloom }, target, dt) {
  if (shown !== target) {
    const next = Math.min(1, close + dt / CLOSE_S);
    return next === 1 ? { shown: target, close: 1, bloom: 0 } : { shown, close: next, bloom };
  }
  const next = Math.max(0, close - dt / OPEN_S);
  return { shown, close: next, bloom: next < BLOOM_FROM ? Math.min(1, bloom + dt / BLOOM_S) : bloom };
}

const GLASS_HALF = 0.19; // half the visible width of a glass, in photo heights

// band: free space between the header and the info block, { top, bottom } in y.
export function stageLayout(aspect, mobile, { top, bottom }) {
  const free = top - bottom;
  const glass = mobile ? Math.min(free * 0.8, aspect * 1.25) : free * 1.04;
  const y = mobile ? bottom + glass * 0.5 : (top + bottom) / 2;
  return {
    glass: { y, h: glass },
    fan: { y: y - glass * 0.2, length: mobile ? Math.min(aspect * 1.02, free * 0.82) : free * 0.86 },
    word: mobile
      ? { y: top - free * 0.14, h: free * 0.24, gap: 0, half: aspect * 0.46 }
      : { y, h: free * 0.66, gap: glass * GLASS_HALF + 0.03, half: aspect / 2 - 0.13 },
  };
}

// Boxes for the two halves of the word given their width/height ratios. Without a gap they read as one centred word.
export function wordBoxes([left, right], { y, h, gap, half }) {
  const room = half - gap, height = gap ? Math.min(h, room / Math.max(left, right)) : Math.min(h, room * 2 / (left + right));
  const shift = gap ? 0 : (left - right) * height / 2;
  return [
    { x: shift - gap - left * height / 2, y, w: left * height, h: height },
    { x: shift + gap + right * height / 2, y, w: right * height, h: height },
  ];
}

const SLOW_MS = 38, MIN_RATIO = 0.75;

// Lower the drawing resolution one step when the average frame is slower than 26 per second.
export function nextResolution(ratio, averageMs) {
  return averageMs > SLOW_MS ? Math.max(MIN_RATIO, ratio - 0.25) : ratio;
}

// Card backgrounds are pale; their feathers need the same colour with more body.
export function deepenTone(hex, amount = 1.5) {
  return '#' + channels(hex).map(v => Math.max(0, Math.round(v - (255 - v) * amount)).toString(16).padStart(2, '0')).join('');
}
