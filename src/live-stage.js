// The living hero: a fan of feathers behind the glass and wings that cover every change of drink.
// Loaded on its own; without WebGL the hero keeps its photos and CSS animations.
import * as THREE from 'three';
import { plumagePalette, stepSwap, stageLayout, wordBoxes, nextResolution, smooth01, clamp01 } from './feather-logic.js';
import { featherPixels } from './feather-texture.js';
import { createFan, createWings } from './plumage.js';
import { createLoose } from './loose-feathers.js';
import { createBackdrop, createWordHalf, createGlass, drawWord, loadPhoto } from './hero-layers.js';

const LITE = matchMedia('(max-width: 760px)').matches;
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const LANDING = { deep: '#100f0c', glow: '#2e2a22', base: '#6f6246', tip: '#cdbb8f', edge: '#fbf3df', word: '#fbf8f2' };
const COLOURS = { deep: 'uDeep', glow: 'uGlow', base: 'uBase', tip: 'uTip', edge: 'uEdge', word: 'uWord' };

const raw = hex => new THREE.Color().setStyle(hex, THREE.LinearSRGBColorSpace); // the shaders write display colours directly
const readPalette = hexes => Object.fromEntries(Object.entries(hexes).map(([key, hex]) => [COLOURS[key], raw(hex)]));
const colourUniforms = () => Object.fromEntries(Object.values(COLOURS).map(name => [name, { value: new THREE.Color() }]));
const paintWith = (uniforms, palette) => Object.entries(palette).forEach(([name, colour]) => uniforms[name].value.copy(colour));

function featherTexture() {
  const { data, width, height } = featherPixels(), texture = new THREE.DataTexture(data, width, height);
  return Object.assign(texture, { minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, anisotropy: 4, needsUpdate: true });
}

function createLayers() {
  const shared = { uTime: { value: 0 }, uAspect: { value: 1 }, uFeather: { value: featherTexture() } };
  const stage = colourUniforms(), next = colourUniforms(), loose = { count: LITE ? 9 : 16, burst: LITE ? 16 : 30 };
  const layers = { back: createBackdrop(shared, stage), fan: createFan(shared, stage), left: createWordHalf(shared, stage), right: createWordHalf(shared, stage),
    glass: createGlass(shared), loose: createLoose(shared, stage, loose, 6), wings: createWings(shared, next, LITE ? 15 : 17) };
  return { shared, stage, next, layers };
}

function createWorld(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, LITE ? 1.5 : 1.75));
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  return { renderer, scene: new THREE.Scene(), camera: new THREE.Camera() };
}

const nextFrame = () => new Promise(resolve => requestAnimationFrame(resolve));

// Photos and words reach the graphics card one per frame behind the landing, never in the middle of a swap.
async function loadDrinks(renderer, drinks) {
  await document.fonts.load('40px "League Gothic"');
  const photos = await Promise.all(drinks.map(d => loadPhoto(d.img, LITE)));
  const list = drinks.map((drink, k) => ({ photo: photos[k], word: drawWord(drink.word, LITE), palette: readPalette(plumagePalette(drink)) }));
  for (const { photo, word } of list) {
    for (const { texture } of [photo, ...word]) { renderer.initTexture(texture); await nextFrame(); }
  }
  return list;
}

// Free band between the header and the info block, in the units of the scene.
const HEADER_PX = { phone: 98, desktop: 78 }; // on phones it includes the line under the header

function measureBand(hero, info, mobile) {
  const box = hero.getBoundingClientRect(), height = box.height;
  return { top: 0.5 - (mobile ? HEADER_PX.phone : HEADER_PX.desktop) / height, bottom: 0.5 - (info.getBoundingClientRect().top - box.top - 10) / height };
}

function resize(s) {
  const { clientWidth: w, clientHeight: h } = s.hero;
  s.renderer.setSize(w, h, false);
  s.shared.uAspect.value = w / h;
  s.layout = stageLayout(w / h, w <= 760, measureBand(s.hero, s.info, w <= 760));
}

function dress(s, index) {
  const drink = s.drinks[index];
  paintWith(s.stage, drink ? drink.palette : readPalette(LANDING));
  if (!drink) return;
  s.layers.glass.uniforms.uMap.value = drink.photo.texture;
  [s.layers.left, s.layers.right].forEach((half, k) => { half.uniforms.uMap.value = drink.word[k].texture; });
}

function advance(s, dt) {
  const before = s.swap.shown;
  s.swap = still ? { shown: s.target, close: 0, bloom: 1 } : stepSwap(s.swap, s.target, dt);
  if (s.swap.shown === before) return;
  dress(s, s.swap.shown);
  s.burstAt = s.time;
}

const back = t => 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2; // arrives with a small overshoot

function placeWord(s, bloom) {
  const halves = s.drinks[s.swap.shown].word, boxes = wordBoxes(halves.map(h => h.ratio), s.layout.word);
  const show = clamp01(bloom * 1.9 - 0.35), slide = 1 - (1 - show) ** 3;
  [s.layers.left, s.layers.right].forEach(({ uniforms }, k) => {
    const { x, y, w, h } = boxes[k], { grow } = halves[k];
    uniforms.uShow.value = show;
    uniforms.uBox.value.set(x * (0.35 + 0.65 * slide) - s.look.x * 0.012 + s.drag * 0.18, y - s.look.y * 0.008, w * grow.x, h * grow.y);
  });
}

function placeGlass(s, bloom) {
  const { uniforms } = s.layers.glass, { y, h } = s.layout.glass, t = clamp01(bloom * 1.7), size = h * (0.72 + 0.28 * back(t));
  uniforms.uShow.value = t;
  uniforms.uLean.value = s.look.x * 0.045 + s.drag * 0.5 + (1 - t) * 0.12;
  uniforms.uBox.value.set(s.look.x * 0.018 + s.drag, y + Math.sin(s.time * 1.05) * 0.006 + s.look.y * 0.008 - (1 - t) ** 2 * 0.1,
    size * s.drinks[s.swap.shown].photo.ratio, size);
}

function placeFeathers(s, bloom, dt) {
  const { fan, wings, loose, back: backdrop } = s.layers, { y, length } = s.layout.fan;
  fan.uniforms.uFan.value.set(s.look.x * 0.006 + s.drag * 0.35, y, length);
  fan.uniforms.uOpen.value = bloom;
  fan.uniforms.uGust.value = s.drag * -1.1;
  wings.uniforms.uClose.value = s.swap.close;
  backdrop.uniforms.uLight.value.set(0, s.swap.shown < 0 ? 0.2 : y + 0.1);
  loose.uniforms.uBurst.value = s.time - s.burstAt;
  loose.uniforms.uLand.value = +(s.swap.shown < 0);
  if (s.target >= 0) loose.uniforms.uFall.value += dt * 1.6;
  loose.mesh.visible = !still || s.swap.shown < 0;
}

// The finger moves the hero's --dx; the stage follows it with a little weight.
function readHands(s, dt) {
  const pull = (parseFloat(s.hero.style.getPropertyValue('--dx')) || 0) / s.hero.clientHeight, ease = still ? 1 : 1 - Math.exp(-dt * 14);
  s.drag += (pull - s.drag) * ease;
  s.look.x += (s.pointer.x - s.look.x) * ease * 0.3;
  s.look.y += (s.pointer.y - s.look.y) * ease * 0.3;
}

function drawFrame(s, dt) {
  if (!still) s.time += dt;
  s.shared.uTime.value = s.time;
  readHands(s, dt);
  advance(s, dt);
  const visible = s.swap.shown >= 0, bloom = visible ? smooth01(s.swap.bloom) * 0.35 + s.swap.bloom * 0.65 : 0;
  if (visible) { placeWord(s, bloom); placeGlass(s, bloom); }
  placeFeathers(s, bloom, dt);
  s.renderer.render(s.scene, s.camera);
}

const SAMPLE_FRAMES = 60, STALL_MS = 250; // longer gaps are tab switches, not slowness

function createPacer(s) {
  let total = 0, count = 0;
  return ms => {
    if (ms > STALL_MS) return;
    total += ms;
    if (++count < SAMPLE_FRAMES) return;
    const before = s.renderer.getPixelRatio(), ratio = nextResolution(before, total / count);
    total = count = 0;
    if (ratio === before) return;
    s.renderer.setPixelRatio(ratio);
    resize(s);
  };
}

function runLoop(s) {
  const clock = new THREE.Clock(), pace = createPacer(s);
  let onScreen = true;
  new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; }).observe(s.hero); // scrolling the menu frees the GPU
  const frame = () => {
    requestAnimationFrame(frame);
    const seconds = clock.getDelta();
    if (!onScreen) return;
    pace(seconds * 1000);
    drawFrame(s, Math.min(seconds, 0.05));
  };
  requestAnimationFrame(frame);
}

function watchPointer(s) {
  if (still || !matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  s.hero.addEventListener('pointermove', e => { s.pointer = { x: e.clientX / innerWidth * 2 - 1, y: 1 - e.clientY / innerHeight * 2 }; });
}

// Resolves with { show(index) } once everything is on the graphics card; the landing scene is already running.
export async function startStage({ hero, info, canvas }, drinks) {
  const s = { hero, info, ...createWorld(canvas), ...createLayers(), swap: { shown: -1, close: 0, bloom: 0 }, target: -1,
    time: 0, burstAt: -9, drag: 0, look: { x: 0, y: 0 }, pointer: { x: 0, y: 0 } };
  s.scene.add(...Object.values(s.layers).map(layer => layer.mesh));
  s.drinks = await loadDrinks(s.renderer, drinks);
  dress(s, 0); // gives every layer a texture before the first draw
  await s.renderer.compileAsync(s.scene, s.camera);
  dress(s, -1);
  new ResizeObserver(() => resize(s)).observe(info);
  addEventListener('resize', () => resize(s));
  resize(s);
  watchPointer(s);
  runLoop(s);
  return { show(index) { s.target = index; paintWith(s.next, s.drinks[index].palette); } };
}
