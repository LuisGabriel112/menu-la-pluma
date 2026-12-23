// Feathers for the menu below the hero: a fan behind each card photo and a fringe where the menu
// starts. Drawn once from the same painted feather and shared as CSS images.
import { paintFeather } from './feather-texture.js';
import { fanFeathers, deepenTone, mixHex } from './feather-logic.js';

const FAN = 560, FRINGE = { width: 720, height: 150, count: 18 };
const RINGS = [{ count: 13, spread: 1.75, length: 1, width: 0.3 }, { count: 11, spread: 1.55, length: 0.74, width: 0.3 }];

const sheet = (width, height) => Object.assign(document.createElement('canvas'), { width, height });
const cssImage = canvas => `url(${canvas.toDataURL('image/webp', 0.86)})`;

// The painted feather is grey: multiplying keeps its barbs and gives it the colour.
function tint(feather, colour) {
  const canvas = sheet(feather.width / 2, feather.height / 2), ctx = canvas.getContext('2d');
  ctx.drawImage(feather, 0, 0, canvas.width, canvas.height);
  ctx.globalCompositeOperation = 'source-atop';
  ctx.globalAlpha = 0.78;
  ctx.fillStyle = colour;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  return canvas;
}

function drawFan(feather, tone) {
  const canvas = sheet(FAN, FAN), ctx = canvas.getContext('2d'), deep = deepenTone(tone);
  const inks = [tint(feather, deep), tint(feather, mixHex(deep, tone, 0.5))];
  Object.assign(ctx, { shadowColor: 'rgba(60,45,25,.3)', shadowBlur: 7 });
  for (const { ring, angle, length, width } of fanFeathers(RINGS)) {
    ctx.setTransform(1, 0, 0, 1, FAN / 2, FAN * 0.62);
    ctx.rotate(angle);
    ctx.drawImage(inks[ring], -width * FAN * 0.29, -length * FAN * 0.6, width * FAN * 0.58, length * FAN * 0.58);
  }
  return cssImage(canvas);
}

// Hanging feathers in two rows; the first and last are repeated so the strip tiles.
function drawFringe(feather, colours) {
  const { width, height, count } = FRINGE, canvas = sheet(width, height), ctx = canvas.getContext('2d'), step = width / count;
  Object.assign(ctx, { shadowColor: 'rgba(20,15,8,.45)', shadowBlur: 6 });
  colours.forEach((colour, row) => {
    const ink = tint(feather, colour);
    for (let k = -1; k <= count + 1; k++) {
      ctx.setTransform(1, 0, 0, -1, (k + row / 2) * step, height * (0.98 - row * 0.24));
      ctx.drawImage(ink, -step * 0.8, 0, step * 1.6, height * 1.15);
    }
  });
  return cssImage(canvas);
}

export function dressMenu(catalog, groups) {
  const feather = paintFeather();
  catalog.style.setProperty('--fringe', drawFringe(feather, ['#8a7446', '#2a251d']));
  catalog.querySelectorAll('.row').forEach((row, k) => row.style.setProperty('--fan', drawFan(feather, groups[k].tone)));
}
