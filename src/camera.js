import * as THREE from 'three';
import {S, keys, CUTS, END, wordT} from './times.js';
import {heroPos} from './track.js';
import {getH, riverX} from './terrain.js';
export {wordT};

// monotone cubic time warp (ease in/out between camera keys)
export function warpU(T, t) {
  const n = T.length; if (t <= T[0]) return 0; if (t >= T[n - 1]) return 1;
  const sec = []; for (let i = 0; i < n - 1; i++) sec.push((1 / (n - 1)) / (T[i + 1] - T[i]));
  const m = [0]; for (let i = 1; i < n - 1; i++) m.push(2 * sec[i - 1] * sec[i] / (sec[i - 1] + sec[i])); m.push(0);
  let i = 0; while (t > T[i + 1]) i++;
  const h = T[i + 1] - T[i], x = (t - T[i]) / h, x2 = x * x, x3 = x2 * x;
  return (2 * x3 - 3 * x2 + 1) * (i / (n - 1)) + (x3 - 2 * x2 + x) * h * m[i] + (-2 * x3 + 3 * x2) * ((i + 1) / (n - 1)) + (x3 - x2) * h * m[i + 1];
}

// ---- light presets (time of day) ----
export const LIGHTS = {
  day: {sun: '#fff0cf', si: 2.6, sky: '#a9d8ff', gnd: '#d9a878', hi: 1.15, fog: '#d3e9f5', near: 220, far: 950, sunOff: [-50, 90, 60], shadow: 60, top: '#3d8fe0', hor: '#cde9f8', sunOn: 1, stars: 0},
  dawn: {sun: '#ffb36b', si: 2.3, sky: '#ffd9b0', gnd: '#b9783f', hi: 1.0, fog: '#f8c9a0', near: 120, far: 800, sunOff: [80, 14, 10], shadow: 60, top: '#5d86c8', hor: '#ffc58f', sunOn: 1, stars: 0},
  golden: {sun: '#ffb25e', si: 2.7, sky: '#ffe0b8', gnd: '#c47a3a', hi: 1.05, fog: '#f6c89c', near: 160, far: 850, sunOff: [-80, 24, 25], shadow: 60, top: '#4d87d2', hor: '#ffc78a', sunOn: 1, stars: 0},
  sunset: {sun: '#ff8f4d', si: 2.1, sky: '#ffc2a0', gnd: '#a8603a', hi: 1.0, fog: '#f0a37c', near: 140, far: 800, sunOff: [-80, 9, 20], shadow: 60, top: '#6a62b8', hor: '#ffa56b', sunOn: 1, stars: 0.15},
  dusk: {sun: '#ff9a6a', si: 1.2, sky: '#b79ae6', gnd: '#7a4a50', hi: 1.0, fog: '#a874a8', near: 120, far: 800, sunOff: [-80, 4, 20], shadow: 60, top: '#3d2a78', hor: '#ff9a73', sunOn: 0, stars: 0.9},
};
export const LIGHT_OF = {hari2: 'day', misi: 'day', terima: 'day', tepat: 'day', masalah: 'day', fajar: 'dawn', cangkul: 'day', tanam: 'day', parit: 'day', senja: 'golden',
  warna: 'sunset', selesai: 'sunset', aturan: 'dusk', kendali: 'dusk', komentar: 'dusk', respawn: 'dusk', ide: 'dusk', tulis: 'dusk', sampai: 'dusk'};

// camera keys are relative to the hero (dx,dy(above ground),dz); a:true = absolute world coordinates
const K = (f, p, l, a = false) => ({f, p, l, a});
const rx = (z) => riverX(z);
export const PLAN = {
  hari2: [K(0, [-9, 3.2, 4], [0, 1.1, 0]), K(0.5, [-5, 2.2, 2.2], [0, 1.2, 0]), K(1, [-3.3, 1.6, 1.3], [0, 1.2, 0])],
  misi: [K(0, [-3.3, 1.6, 1.3], [0, 1.2, 0]), K(0.45, [-4, 1.4, -0.8], [0.3, 1.3, 0]), K(1, [-7.5, 4.8, -3.5], [3, 1.5, 3])],
  terima: [K(0, [-3.4, 1.4, 2.2], [0, 1.25, 0]), K(0.35, [-3, 1.3, 1], [0, 1.25, 0]), K(0.7, [-3.4, 1.5, 0.6], [0, 1.3, 0]), K(1, [-3, 1.6, 0.9], [0.3, 1.3, 0])],
  tepat: [K(0, [-3.4, 1.6, 1.6], [0, 1.3, 0]), K(0.3, [rx(30) - 9, 4, 30], [rx(46), 0, 50], true), K(0.65, [rx(80) - 8, 4.5, 78], [rx(105), -0.5, 108], true), K(1, [rx(112) - 16, 6, 100], [rx(128), -1, 128], true)],
  masalah: [K(0, [-2.6, 0.7, 1.8], [0, 0.6, 0]), K(0.5, [-2.3, 0.5, 0.7], [0.2, 0.4, 0.5]), K(1, [-3, 1.5, -0.7], [0, 1.2, 0])],
  fajar: [K(0, [-3.6, 0.8, 1], [1.5, 1.4, 0]), K(0.5, [-3.3, 1.1, 0.7], [1.2, 1.5, 0]), K(1, [-3, 1.5, 0.4], [0.6, 1.5, 0])],
  cangkul: [K(0, [-3, 1.2, 2.2], [0, 0.9, 0]), K(0.25, [-3.4, 1, 1], [0, 0.9, 0]), K(0.5, [-2.8, 1.3, 0], [0, 0.9, 0]), K(0.75, [-3.3, 1.1, -1.1], [0, 0.9, 0]), K(1, [-3, 1.3, -1.5], [0, 0.9, 0])],
  tanam: [K(0, [-3.2, 1.3, 1.8], [0.3, 0.6, -0.5]), K(0.35, [-2.6, 0.9, 0.4], [0.4, 0.4, -0.8]), K(0.7, [-3.5, 1.2, -0.8], [0.3, 0.6, -0.5]), K(1, [-2.8, 0.8, -1.5], [0.3, 0.5, -0.8])],
  parit: [K(0, [-3.4, 1.8, 1.5], [0, 1, -1]), K(0.5, [-5, 5, 2.2], [4, 0, -3]), K(1, [-8, 13, 5], [5, 0, -5])],
  senja: [K(0, [-3.6, 1.3, -1.5], [0, 1.1, 0]), K(0.5, [-4.8, 1, 0.5], [3, 1, -2]), K(1, [-6.5, 3, 2.5], [3, 1, -3])],
  warna: [K(0, [-3.6, 1.4, 0.8], [0, 1.2, 0]), K(0.5, [-0.6, 1.6, 3.4], [0, 1.2, 0]), K(1, [3.4, 1.5, 1.8], [0, 1.2, 0])],
  selesai: [K(0, [-3, 1.5, 1.8], [0, 1.4, 0]), K(1, [-2.6, 1.6, 1.2], [0, 1.4, 0])],
  aturan: [K(0, [-2.8, 0.7, 1.6], [0, 1.5, 0]), K(1, [-2.2, 0.6, 0.9], [0, 1.6, 0])],
  kendali: [K(0, [-3.4, 1.5, 0.8], [0, 1.3, 0]), K(0.5, [-4.5, 1.8, -2], [2, 1.5, 1.2]), K(1, [-4.2, 2, -0.5], [1.5, 1.5, 0.8])],
  komentar: [K(0, [-3.6, 1.6, 0.5], [0, 1.5, 0]), K(0.5, [-4.6, 2, -1.4], [2.5, 1.8, 0.8]), K(1, [-4, 1.8, 0], [1.5, 1.6, 0.3])],
  respawn: [K(0, [-4.2, 1.7, 1], [2, 1.4, 0]), K(0.5, [-5.2, 2.2, -0.5], [3, 1.8, 0.5]), K(1, [-4.6, 2, 0.2], [2.5, 2, 0])],
  ide: [K(0, [-5, 2, 0], [1.5, 1.2, 0]), K(0.5, [-5.8, 2.4, -1.5], [2.5, 1.2, 0.5]), K(1, [-5.6, 2.2, 0.8], [2.5, 1.3, -0.5])],
  tulis: [K(0, [-3.8, 1.6, 0.8], [0, 1.4, 0]), K(0.6, [-3, 1.5, 0.4], [0, 1.4, 0]), K(1, [-2.5, 1.5, 0.3], [0, 1.4, 0])],
  sampai: [K(0, [-2.8, 1.5, 0.6], [0, 1.4, 0]), K(1, [-3.4, 1.7, 0.2], [0, 1.4, 0])],
};

const CURVES = {};
const smooth = (x) => x * x * (3 - 2 * x);
// offset (p and l) between the user's keys at fraction f
function offsetAt(ks, f) {
  let j = 0; while (j < ks.length - 2 && f > ks[j + 1].f) j++;
  const A = ks[j], B = ks[j + 1], u = smooth(Math.min(1, Math.max(0, (f - A.f) / ((B.f - A.f) || 1))));
  const mix = (x, y) => x.map((v, i) => v + (y[i] - v) * u); return {p: mix(A.p, B.p), l: mix(A.l, B.l)};
}
keys.forEach((k, i) => {
  const a = CUTS[i], b = i + 1 < keys.length ? CUTS[i + 1] : END, ks = PLAN[k];
  const P = [], L = []; let Ts;
  if (ks.some((q) => q.a)) {            // mixed / absolute keys (river fly-over)
    Ts = ks.map((q) => a + (b - a) * q.f);
    ks.forEach((q, j) => {
      if (q.a) { P.push(new THREE.Vector3(...q.p)); L.push(new THREE.Vector3(...q.l)); return; }
      const h = heroPos(Ts[j]), gy = getH(h[0], h[1]);
      P.push(new THREE.Vector3(h[0] + q.p[0], gy + q.p[1], h[1] + q.p[2])); L.push(new THREE.Vector3(h[0] + q.l[0], gy + q.l[1], h[1] + q.l[2]));
    });
  } else {                              // hero-relative: sample densely so the camera always follows the walking hero
    const N = Math.max(6, Math.round((b - a) * 2.5)); Ts = [];
    for (let n = 0; n <= N; n++) {
      const f = n / N, t = a + (b - a) * f, o = offsetAt(ks, f), h = heroPos(t), gy = getH(h[0], h[1]); Ts.push(t);
      P.push(new THREE.Vector3(h[0] + o.p[0], gy + o.p[1], h[1] + o.p[2])); L.push(new THREE.Vector3(h[0] + o.l[0], gy + o.l[1], h[1] + o.l[2]));
    }
  }
  CURVES[k] = {p: new THREE.CatmullRomCurve3(P, false, 'centripetal'), l: new THREE.CatmullRomCurve3(L, false, 'centripetal'), T: Ts, a, b};
});

export function shotAt(t) { let i = 0; while (i + 1 < CUTS.length && t >= CUTS[i + 1]) i++; return keys[i]; }
export function cameraAt(t) {
  const k = shotAt(t), C = CURVES[k], u = warpU(C.T, t);
  const pos = C.p.getPoint(u), look = C.l.getPoint(u);
  pos.y = Math.max(pos.y, getH(pos.x, pos.z) + 0.55);
  const h = heroPos(t);
  return {key: k, pos, look, plan: {light: LIGHT_OF[k], anchor: [h[0], getH(h[0], h[1]), h[1]]}, a: C.a, b: C.b};
}
// dip-to-cream only when the time of day jumps
const DIP = new Set(['fajar', 'senja', 'warna', 'aturan']);
export function dipAt(t) {
  let o = 0;
  keys.forEach((k, i) => { if (!DIP.has(k)) return; const d = Math.abs(t - CUTS[i]); if (d < 0.2) o = Math.max(o, 1 - d / 0.2); });
  return o;
}
