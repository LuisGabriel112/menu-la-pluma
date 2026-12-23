// Big feathers: the fan that opens behind the glass and the wings that cover the screen on a swap.
// Placement and wind live in the vertex shader; the CPU only sends a few numbers per frame.
import * as THREE from 'three';
import { fanFeathers, wingFeathers } from './feather-logic.js';

const TURN = /* glsl */`
vec2 turn(vec2 p, float a) { return vec2(p.x * cos(a) + p.y * sin(a), p.y * cos(a) - p.x * sin(a)); }
float late(float t, float order) { return clamp(t * 1.55 - order * .55, 0., 1.); }
`;

const FAN = /* glsl */`
attribute vec4 aPlace; attribute vec2 aKind; // angle, length, width, order; ring, seed
uniform float uTime, uOpen, uGust, uAspect; uniform vec3 uFan;
varying vec2 vUv; varying float vTone, vSeed, vRatio;
${TURN}
float spring(float t) { return 1. - exp(-6. * t) * cos(8. * t) * (1. - t); }
void main() {
  float t = late(uOpen, aPlace.w), open = t <= 0. ? 0. : spring(t);
  float wind = sin(uTime * 1.3 + aKind.y * 6.28 + aPlace.x * 2.) * .022 + sin(uTime * .7 - aPlace.x * 3.) * .02;
  float len = aPlace.y * uFan.z * (.25 + .75 * open) * step(.001, t);
  vec2 p = vec2(position.x * aPlace.z * uFan.z * (.5 + .5 * open) * step(.001, t), position.y * len);
  float curl = (aPlace.x * .22 + wind * 3. + uGust) * position.y * position.y;
  p = turn(turn(p, curl), aPlace.x * open + wind) + uFan.xy;
  vUv = uv; vTone = aKind.x * .5; vSeed = aKind.y; vRatio = aPlace.y / aPlace.z;
  gl_Position = vec4(p * vec2(2. / uAspect, 2.), 0., 1.);
}`;

const WINGS = /* glsl */`
attribute vec3 aHold; attribute float aSeed; // side, y, order
uniform float uTime, uClose, uAspect;
varying vec2 vUv; varying float vTone, vSeed, vRatio;
${TURN}
void main() {
  float t = late(uClose, aHold.z), shut = t * t * (3. - 2. * t), len = uAspect * .82 + .42;
  vec2 p = vec2(position.x * (len * .2 + .09), position.y * len);
  p = turn(p, mix(-.5, 1.12, shut) + (1. - shut) * .5 * position.y + sin(uTime * 3. + aSeed * 6.28) * .012);
  p += vec2(-uAspect * .5 - .16 - (1. - shut) * (len * .55 + .1), aHold.y - (1. - shut) * .25);
  p.x *= -aHold.x;
  vUv = uv; vTone = fract(aSeed * 7.) * .6; vSeed = aSeed; vRatio = 4.;
  gl_Position = vec4(p * vec2(2. / uAspect, 2.), 0., 1.);
}`;

const FRAGMENT = /* glsl */`
uniform sampler2D uFeather; uniform vec3 uBase, uTip, uEdge, uDeep; uniform float uTime;
varying vec2 vUv; varying float vTone, vSeed, vRatio;
void main() {
  vec4 f = texture2D(uFeather, vUv);
  float across = vUv.x - .5;
  vec3 col = mix(uBase, uTip, smoothstep(.15, 1.05, vUv.y + vTone * .3));
  // the eye of the feather: a drop of the drink's darkest tone inside a pale ring
  float eye = length(vec2(across * 1.25, (vUv.y - .8) * min(vRatio, 4.) * .62));
  col = mix(col, uEdge, (1. - smoothstep(.2, .23, eye)) * .5);
  col = mix(col, uDeep, 1. - smoothstep(.125, .15, eye));
  col = mix(col, uTip * 1.15, (1. - smoothstep(.045, .06, eye)) * .8);
  float sheen = pow(max(0., 1. - abs(across - .16 * sin(uTime * .8 + vSeed * 6.28)) * 3.2), 3.);
  col *= (.42 + .72 * f.r) * (.45 + .55 * smoothstep(0., .55, vUv.y));
  col += uEdge * sheen * .16 * f.r;
  float alpha = max(f.a, f.g * .5);
  gl_FragColor = vec4(mix(uDeep * .22, col, f.a / max(alpha, .001)), alpha);
}`;

function featherGeometry(count, attributes) {
  const geo = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(1, 1, 2, 12).translate(0, 0.5, 0));
  geo.instanceCount = count;
  Object.entries(attributes).forEach(([name, rows]) => {
    geo.setAttribute(name, new THREE.InstancedBufferAttribute(new Float32Array(rows.flat()), [rows[0]].flat().length));
  });
  return geo;
}

export function layerMesh(geometry, uniforms, vertexShader, fragmentShader, renderOrder) {
  const mesh = new THREE.Mesh(geometry, new THREE.ShaderMaterial({ uniforms, vertexShader, fragmentShader, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide }));
  mesh.frustumCulled = false; // the shaders place everything on screen themselves
  mesh.renderOrder = renderOrder;
  return mesh;
}

// shared: uniforms every layer reads; colours: the palette uniforms of this layer
export function createFan(shared, colours) {
  const feathers = fanFeathers(), uniforms = { ...shared, ...colours, uOpen: { value: 0 }, uGust: { value: 0 }, uFan: { value: new THREE.Vector3() } };
  const geo = featherGeometry(feathers.length, {
    aPlace: feathers.map(f => [f.angle, f.length, f.width, f.order]), aKind: feathers.map(f => [f.ring, Math.random()]),
  });
  return { mesh: layerMesh(geo, uniforms, FAN, FRAGMENT, 1), uniforms };
}

export function createWings(shared, colours, perSide) {
  const feathers = wingFeathers(perSide), uniforms = { ...shared, ...colours, uClose: { value: 0 } };
  const geo = featherGeometry(feathers.length, { aHold: feathers.map(f => [f.side, f.y, f.order]), aSeed: feathers.map(() => Math.random()) });
  return { mesh: layerMesh(geo, uniforms, WINGS, FRAGMENT, 5), uniforms };
}
