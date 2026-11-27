// Where the hero is, what he does, and how he feels at every second (pure functions of time).
import {S, T, END, timing, keys, ease} from './times.js';
import {riverX, getH} from './terrain.js';

export const slotZ = (k) => 16 - 3.4 * k;
export const slotL = (k) => [riverX(slotZ(k)) - 6.2, slotZ(k)];       // west bank planting row
export const slotR = (j) => [riverX(slotZ(j) + 1.1) + 6.4, slotZ(j) + 1.1]; // east bank row
export const NL = 16, NR = 12;
const bank = (z, off) => [riverX(z) - off, z];
export const STAGE = [riverX(-2) - 10.5, -2];

const K = []; const add = (t, p) => K.push([t, p]);
const A = [slotL(0)[0] - 0.5, 21.5];
export const DIG = [];   // [t0,t1,slot]
export const PLANT = []; // [t0,t1,slot]
add(0, A); add(T('terima', 0.5), A); add(T('terima', 0.78), slotL(0));
add(T('cangkul', 0.02), slotL(0));
for (let k = 0; k < 4; k++) {
  const a = T('cangkul', 0.05 + 0.235 * k);
  add(a, slotL(k)); add(a + 1.8, slotL(k)); DIG.push([a + 0.3, a + 1.7, k]);
}
for (let j = 0; j < 6; j++) {
  const a = T('tanam', 0.06 + 0.165 * j);
  add(a, slotL(4 + j)); add(a + 0.4, slotL(4 + j)); PLANT.push([a + 0.05, a + 0.4, 4 + j]);
}
add(T('parit', 0.22), bank(-9, 3.2)); add(T('parit', 0.32), bank(-9, 3.2));
add(T('parit', 0.6), bank(-3, 3.2)); add(T('parit', 0.7), bank(-3, 3.2));
add(T('parit', 0.95), bank(3, 3.2));
add(T('senja', 0.05), bank(3, 4.5)); add(T('senja', 0.5), bank(-3, 4.5)); add(T('senja', 1.0), bank(-9, 4.5));
add(T('warna', 0.5), bank(-9, 4.5));
add(T('selesai', 0.75), STAGE); add(END, STAGE);
// make sure times strictly increase
for (let i = 1; i < K.length; i++) if (K[i][0] <= K[i - 1][0]) K[i][0] = K[i - 1][0] + 0.01;

export function heroPos(t) {
  if (t <= K[0][0]) return K[0][1];
  for (let i = 0; i < K.length - 1; i++) {
    if (t < K[i + 1][0]) {
      const u = ease(t, K[i][0], K[i + 1][0]); const a = K[i][1], b = K[i + 1][1];
      return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
    }
  }
  return K[K.length - 1][1];
}
const spd = (t) => { const a = heroPos(t - 0.05), b = heroPos(t + 0.05); return Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.1; };
// cumulative walked distance (for the hop phase), sampled every 1/30 s
const DT = 1 / 30, CUM = [0];
for (let i = 1; i <= Math.ceil(END / DT) + 2; i++) CUM.push(CUM[i - 1] + spd(i * DT) * DT);
export function heroDist(t) { const f = Math.max(0, t) / DT, i = Math.min(CUM.length - 2, Math.floor(f)); return CUM[i] + (CUM[i + 1] - CUM[i]) * (f - i); }

const ACT = [
  [0.1, 2.6, 'wave'],
  [T('terima', 0.0), T('terima', 0.45), 'present'],
  ...DIG.map(([a, b]) => [a, b, 'dig']),
  ...PLANT.map(([a, b]) => [a, b, 'plant']),
  [T('parit', 0.24), T('parit', 0.92), 'dig'],
  [T('senja', 0.0), T('senja', 1.0), 'present'],
  [T('warna', 0.0), T('selesai', 1.0), 'cheer'],
  [T('kendali', 0.0), T('respawn', 1.0), 'present'],
  [T('tulis', 0.0), T('tulis', 0.6), 'cheer'],
  [T('sampai', 0.0), END, 'wave'],
];
export const actionAt = (t) => { for (const [a, b, n] of ACT) if (t >= a && t < b) return n; return 'idle'; };
export const MOOD = {hari2: 'happy', misi: 'determined', terima: 'happy', tepat: 'serious', masalah: 'worried', fajar: 'determined', cangkul: 'focused',
  tanam: 'focused', parit: 'hopeful', senja: 'amazed', warna: 'happy', selesai: 'happy', aturan: 'serious', kendali: 'determined', komentar: 'happy',
  respawn: 'happy', ide: 'amazed', tulis: 'happy', sampai: 'happy'};
export function shotAtTime(t) { let k = keys[0]; for (const s of timing.shots) if (t >= s.start - 0.3) k = s.key; return k; }
export const talking = (t) => timing.shots.some((s) => t >= s.start && t <= s.end);

export function heroState(t) {
  const p = heroPos(t), s = spd(t);
  const q = heroPos(t + 0.05), o = heroPos(t - 0.05);
  return {x: p[0], z: p[1], y: getH(p[0], p[1]), vx: (q[0] - o[0]) / 0.1, vz: (q[1] - o[1]) / 0.1, speed: s, dist: heroDist(t), action: actionAt(t), mood: MOOD[shotAtTime(t)], talk: talking(t)};
}
