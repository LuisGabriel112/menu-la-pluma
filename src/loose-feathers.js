// Single feathers in the air: a few drifting down, a burst when the wings open, and the one that
// floats over the brand on the landing. Each is a small sheet tumbling in 3D.
import * as THREE from 'three';
import { layerMesh } from './plumage.js';

const DRIFT = 0, BURST = 1, LANDING = 2;

const VERTEX = /* glsl */`
attribute vec4 aSeed; attribute float aKind;
uniform float uTime, uBurst, uAspect, uLand, uFall;
varying vec2 vUv; varying float vLight, vAlpha;
mat3 spin(vec3 a) {
  vec3 c = cos(a), s = sin(a);
  return mat3(c.z, s.z, 0., -s.z, c.z, 0., 0., 0., 1.) * mat3(1., 0., 0., 0., c.x, s.x, 0., -s.x, c.x) * mat3(c.y, 0., -s.y, 0., 1., 0., s.y, 0., c.y);
}
void main() {
  float near = aSeed.z, size, swing;
  vec2 at; vec3 roll;
  if (aKind < .5) {                                    // drifting
    float t = uTime * (.035 + near * .03) + aSeed.x;
    swing = sin(uTime * (.7 + aSeed.w * .5) + aSeed.y * 9.);
    at = vec2((aSeed.y - .5) * uAspect * 1.15 + swing * .06, .62 - fract(t) * 1.25);
    size = mix(.035, .1, near * near); roll = vec3(.5 + swing * .5, uTime * .5 + aSeed.x * 20., 1.4 + swing * .7);
    vAlpha = 1. - uLand;
  } else if (aKind < 1.5) {                            // burst: thrown out, slowed by the air, then falling
    float t = uBurst, a = aSeed.x * 6.283, out_ = (.35 + aSeed.y * .75) * (1. - exp(-2.6 * t));
    at = vec2(cos(a) * out_ * max(uAspect, .6), sin(a) * out_ * .8 - t * t * .06 + .02);
    size = mix(.05, .15, near) * smoothstep(0., .12, t); roll = vec3(t * (1. + aSeed.w * 2.), t * 2. + aSeed.z * 9., -a + 1.57 + t * (aSeed.w - .5) * 3.);
    vAlpha = 1. - smoothstep(1.7, 2.8, t);
  } else {                                             // the feather of the landing
    swing = sin(uTime * .9);
    at = vec2(swing * .035, .245 + cos(uTime * 1.8) * .012 - uFall * uFall * 1.4);
    size = .3; roll = vec3(.25 + swing * .25, sin(uTime * .55) * .7, .55 + swing * .22 + uFall * 1.5);
    vAlpha = uLand;
  }
  vec3 p = vec3(position.x * .27, position.y - .5, 0.);
  p.z = p.y * p.y * .35 - abs(position.x) * .12;       // the sheet is curved, so light moves over it
  p = spin(roll) * p * size;
  vec3 normal = spin(roll) * normalize(vec3(sign(position.x) * .25, -p.y, 1.));
  vLight = .62 + .42 * abs(dot(normal, normalize(vec3(.35, .55, .8))));
  vUv = uv;
  gl_Position = vec4((at + p.xy * (1. + p.z)) * vec2(2. / uAspect, 2.), 0., 1.);
}`;

const FRAGMENT = /* glsl */`
uniform sampler2D uFeather; uniform vec3 uEdge, uTip;
varying vec2 vUv; varying float vLight, vAlpha;
void main() {
  vec4 f = texture2D(uFeather, vUv);
  gl_FragColor = vec4(mix(uTip, uEdge, smoothstep(.0, .5, vUv.y)) * (.5 + .55 * f.r) * vLight, f.a * vAlpha);
}`;

// behind: some of the drifting feathers pass behind the glass, the rest fly in front
export function createLoose(shared, colours, { count, burst }, renderOrder) {
  const kinds = [...Array(count).fill(DRIFT), ...Array(burst).fill(BURST), LANDING];
  const geo = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(1, 1, 2, 8).translate(0, 0.5, 0));
  geo.instanceCount = kinds.length;
  geo.setAttribute('aSeed', new THREE.InstancedBufferAttribute(Float32Array.from({ length: kinds.length * 4 }, Math.random), 4));
  geo.setAttribute('aKind', new THREE.InstancedBufferAttribute(new Float32Array(kinds), 1));
  const uniforms = { ...shared, ...colours, uBurst: { value: 9 }, uLand: { value: 1 }, uFall: { value: 0 } };
  return { mesh: layerMesh(geo, uniforms, VERTEX, FRAGMENT, renderOrder), uniforms };
}
