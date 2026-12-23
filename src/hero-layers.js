// The flat layers of the feather stage: backdrop, the two halves of the word and the glass photo.
import * as THREE from 'three';
import { layerMesh } from './plumage.js';
import { splitWord } from './menu-logic.js';

const FONT_PX = 420, PAD = 36;
const plane = () => new THREE.PlaneGeometry(1, 1);

const BACKDROP = /* glsl */`
varying vec2 vUv; uniform vec3 uDeep, uGlow; uniform vec2 uLight; uniform float uAspect, uTime;
float grain(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main() {
  vec2 p = (vUv - .5) * vec2(uAspect, 1.) - uLight;
  float d = length(p * vec2(.85, 1.)), rays = .5 + .5 * sin(atan(p.x, p.y) * 14. + sin(uTime * .2) * 2.);
  vec3 col = mix(uGlow, uDeep, smoothstep(.05, .85, d)) * (1. + rays * .05 * smoothstep(.1, .5, d));
  gl_FragColor = vec4(col + (grain(gl_FragCoord.xy) - .5) * .018, 1.);
}`;

export function createBackdrop(shared, colours) {
  const uniforms = { ...shared, ...colours, uLight: { value: new THREE.Vector2() } };
  return { mesh: layerMesh(new THREE.PlaneGeometry(2, 2), uniforms, 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }', BACKDROP, 0), uniforms };
}

const PLACED = /* glsl */`
uniform vec4 uBox; uniform float uAspect, uLean; varying vec2 vUv;
void main() {
  vUv = uv;
  vec2 p = position.xy * uBox.zw;
  p = vec2(p.x * cos(uLean) + p.y * sin(uLean), p.y * cos(uLean) - p.x * sin(uLean)) + uBox.xy;
  gl_Position = vec4(p * vec2(2. / uAspect, 2.), 0., 1.);
}`;

function placedLayer(shared, extra, fragment, order) {
  const uniforms = { ...shared, uBox: { value: new THREE.Vector4() }, uLean: { value: 0 }, uMap: { value: null }, uShow: { value: 0 }, ...extra };
  return { mesh: layerMesh(plane(), uniforms, PLACED, fragment, order), uniforms };
}

// The capitals fill the canvas except for a margin that holds their soft shadow.
function drawHalf(text, scale) {
  const canvas = document.createElement('canvas'), ctx = canvas.getContext('2d'), font = `${FONT_PX * scale}px "League Gothic"`, pad = PAD * scale;
  ctx.font = font;
  const box = ctx.measureText(text), rise = ctx.measureText('H').actualBoundingBoxAscent;
  canvas.width = Math.ceil(box.width + pad * 2);
  canvas.height = Math.ceil(rise + pad * 2);
  Object.assign(ctx, { font, fillStyle: '#fff', shadowColor: 'rgba(0,0,0,.55)', shadowBlur: pad * 0.8 }); // resizing reset the font
  ctx.fillText(text, pad, pad + rise);
  return { texture: new THREE.CanvasTexture(canvas), ratio: box.width / rise, grow: { x: canvas.width / box.width, y: canvas.height / rise } };
}

export const drawWord = (word, lite) => splitWord(word).map(half => drawHalf(half, lite ? 0.6 : 1));

const WORD = /* glsl */`
uniform sampler2D uMap; uniform vec3 uWord; uniform float uShow; varying vec2 vUv;
void main() { vec4 t = texture2D(uMap, vUv); gl_FragColor = vec4(uWord * t.r, t.a * smoothstep(0., .6, uShow)); }`;

export const createWordHalf = (shared, colours) => placedLayer(shared, colours, WORD, 2);

const GLASS = /* glsl */`
uniform sampler2D uMap; uniform float uShow, uTime; varying vec2 vUv;
void main() {
  vec4 t = texture2D(uMap, vUv);
  float glint = pow(max(0., 1. - abs(vUv.x + vUv.y * .35 - fract(uTime * .11) * 5. + 1.) * 7.), 2.); // light sliding over the glass
  gl_FragColor = vec4(t.rgb + glint * .28, t.a * smoothstep(0., .25, uShow));
}`;

export const createGlass = shared => placedLayer(shared, {}, GLASS, 3);

const PHOTO_H = { full: 1280, lite: 896 };

export async function loadPhoto(src, lite) {
  const image = new Image();
  image.src = src;
  await image.decode();
  const canvas = document.createElement('canvas');
  canvas.height = lite ? PHOTO_H.lite : PHOTO_H.full;
  canvas.width = Math.round(canvas.height * image.naturalWidth / image.naturalHeight);
  canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
  return { texture: Object.assign(new THREE.CanvasTexture(canvas), { anisotropy: 4 }), ratio: canvas.width / canvas.height };
}
