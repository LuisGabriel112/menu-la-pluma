// One feather painted barb by barb on a canvas; every feather of the site is a tinted copy of it.
const W = 256, H = 1024, BARBS = 520, QUILL = 0.1;

// Half width of the vane along the feather: narrow at the quill, full in the middle, round at the tip.
const vane = t => Math.pow(Math.sin(Math.PI * Math.pow(t, 0.72)), 0.62) * (0.8 + 0.2 * t);

function paintBarb(ctx, side, t, notch) {
  const y = H * (1 - QUILL - t * (0.985 - QUILL)), reach = W * 0.45 * vane(t) * notch;
  const rise = reach * (0.75 + t * 0.7), light = Math.round(150 + Math.random() * 90 - (side < 0 ? 26 : 0));
  ctx.strokeStyle = `rgba(${light},${light},${light},${0.55 + Math.random() * 0.45})`;
  ctx.lineWidth = 1.2 + Math.random() * 1.8;
  ctx.beginPath();
  ctx.moveTo(W / 2, y);
  ctx.quadraticCurveTo(W / 2 + side * reach * 0.6, y - rise * 0.22, W / 2 + side * reach, Math.max(3, y - rise));
  ctx.stroke();
}

// Barbs stick together in tufts, so a few splits open along the edge.
function paintSide(ctx, side) {
  const splits = Array.from({ length: 5 }, () => 0.12 + Math.random() * 0.75);
  for (let k = 0; k < BARBS; k++) {
    const t = k / BARBS, split = Math.min(...splits.map(s => Math.abs(t - s)));
    paintBarb(ctx, side, t, 0.72 + 0.28 * Math.min(1, split / 0.012) + (Math.random() - 0.5) * 0.05);
  }
}

function paintShaft(ctx) {
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.moveTo(W / 2 - 4, H);
  ctx.lineTo(W / 2 - 0.6, H * 0.03);
  ctx.lineTo(W / 2 + 0.6, H * 0.03);
  ctx.lineTo(W / 2 + 4, H);
  ctx.fill();
}

export function paintFeather() {
  const canvas = Object.assign(document.createElement('canvas'), { width: W, height: H }), ctx = canvas.getContext('2d');
  ctx.lineCap = 'round';
  paintSide(ctx, -1);
  paintSide(ctx, 1);
  paintShaft(ctx);
  return canvas;
}

// The same silhouette, blurred and black: the shade a feather drops on the one below.
function paintShade(feather) {
  const canvas = Object.assign(document.createElement('canvas'), { width: W, height: H }), ctx = canvas.getContext('2d');
  Object.assign(ctx, { shadowColor: '#000', shadowBlur: 34, shadowOffsetX: W * 2 });
  ctx.drawImage(feather, -W * 2 + W * 0.08, H * 0.02, W * 0.84, H * 0.96);
  return canvas;
}

const pixels = canvas => canvas.getContext('2d').getImageData(0, 0, W, H).data;

// red: light on the barbs, green: shade, alpha: silhouette
export function featherPixels() {
  const feather = paintFeather(), light = pixels(feather), shade = pixels(paintShade(feather)), data = new Uint8Array(W * H * 4);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const from = (y * W + x) * 4, to = ((H - 1 - y) * W + x) * 4, alpha = light[from + 3];
      data[to] = alpha > 40 ? light[from] : 190; // no dark fringe when the texture shrinks
      data[to + 1] = shade[from + 3];
      data[to + 3] = alpha;
    }
  }
  return { data, width: W, height: H };
}
