import * as THREE from 'three';
import {rng, toon, ink, cyl} from './kit.js';
import {getH, placeOn, riverDist, riverX, sm} from './terrain.js';
import {slotL, slotR, NL, NR, DIG, PLANT} from './track.js';
import {T, ease, backOut, clamp01} from './times.js';

const GREEN_T = 72;            // the greening wave starts here (golden hour shot)
const GREENS = ['#79c23f', '#5fae3a', '#94cf4c', '#4e9f3a', '#a6d856'];
const ROCKC = ['#8d7b66', '#9a8873', '#7a6a58', '#a89882', '#6f6153', '#b3a28b'];
const mk = (geo, mat) => new THREE.Mesh(geo, mat);

// ---------- rocks (low-poly, flat faces, ink edges) ----------
function rockProto(seed, color) {
  const geo = new THREE.DodecahedronGeometry(1, 0), p = geo.attributes.position, r = rng(seed), mp = new Map();
  for (let i = 0; i < p.count; i++) {
    const k = `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`;
    let o = mp.get(k); if (!o) { o = [(r() - 0.5) * 0.35, (r() - 0.5) * 0.3, (r() - 0.5) * 0.35]; mp.set(k, o); }
    p.setXYZ(i, p.getX(i) + o[0], p.getY(i) * 0.75 + o[1], p.getZ(i) + o[2]);
  }
  geo.computeVertexNormals();
  return ink(mk(geo, toon(color)), 0.05, true, 20);
}
export function deadTree(seed, s = 1) {
  const r = rng(seed), g = new THREE.Group(), col = '#4b3427';
  const tr = cyl(0.1 * s, 0.2 * s, 2.6 * s, col, {y: 1.3 * s, seg: 7}); tr.rotation.z = (r() - 0.5) * 0.25; g.add(tr);
  for (let i = 0; i < 3; i++) {
    const b = cyl(0.03 * s, 0.08 * s, (0.9 + r() * 0.8) * s, col, {x: (i - 1) * 0.28 * s, y: (1.5 + r() * 0.9) * s, seg: 5});
    b.rotation.z = (i % 2 ? 1 : -1) * (0.7 + r() * 0.5); g.add(b);
  }
  return g;
}
export function cactus(seed, s = 1) {
  const g = new THREE.Group(), c = '#4f9a4a';
  g.add(cyl(0.2 * s, 0.22 * s, 1.5 * s, c, {y: 0.75 * s, seg: 10}));
  const top = mk(new THREE.SphereGeometry(0.2 * s, 10, 8), toon(c)); top.position.y = 1.5 * s; g.add(ink(top, 0.03, false));
  const arm = cyl(0.09 * s, 0.09 * s, 0.55 * s, c, {x: 0.3 * s, y: 0.85 * s, seg: 8}); arm.rotation.z = Math.PI / 2; g.add(arm);
  g.add(cyl(0.09 * s, 0.09 * s, 0.5 * s, c, {x: 0.55 * s, y: 1.1 * s, seg: 8}));
  return g;
}
export function skull(s = 1) {
  const g = new THREE.Group(), c = '#efe4c8';
  const h = mk(new THREE.SphereGeometry(0.28 * s, 10, 8), toon(c)); h.scale.set(1, 0.8, 1.2); h.position.y = 0.2 * s; g.add(ink(h, 0.025, false));
  for (const sx of [-1, 1]) { const hn = cyl(0.01, 0.06 * s, 0.5 * s, c, {x: sx * 0.34 * s, y: 0.35 * s, seg: 6}); hn.rotation.z = -sx * 0.9; g.add(hn); const e = mk(new THREE.SphereGeometry(0.06 * s, 6, 6), toon('#2b1a16')); e.position.set(sx * 0.1 * s, 0.25 * s, 0.22 * s); g.add(e); }
  return g;
}
// ---------- plants ----------
const leafy = (n, spread, size, seed, y0, cols = GREENS) => {
  const g = new THREE.Group(), r = rng(seed);
  for (let i = 0; i < n; i++) {
    const m = mk(new THREE.IcosahedronGeometry(size * (0.7 + r() * 0.5), 1), toon(cols[i % cols.length]));
    m.position.set((r() - 0.5) * spread, y0 + r() * size * 0.8, (r() - 0.5) * spread); g.add(ink(m, 0.03, false));
  }
  return g;
};
export const bushObj = (seed) => leafy(5, 0.9, 0.42, seed, 0.3);
export function saplingObj(seed, fruit = false) {
  const g = new THREE.Group();
  g.add(cyl(0.07, 0.11, 1.4, '#7a4a2a', {y: 0.7, seg: 7}));
  const crown = leafy(5, 0.9, 0.5, seed, 1.3); g.add(crown);
  if (fruit) for (let i = 0; i < 6; i++) { const f = mk(new THREE.SphereGeometry(0.1, 8, 6), toon('#e0392f')); f.position.set(Math.cos(i * 1.1) * 0.55, 1.4 + (i % 3) * 0.22, Math.sin(i * 1.1) * 0.55); g.add(ink(f, 0.015, false)); }
  return g;
}
export function sproutObj() {
  const g = new THREE.Group();
  g.add(cyl(0.015, 0.02, 0.28, '#4c8a2e', {y: 0.14, seg: 5, thick: 0.008}));
  for (const sx of [-1, 1]) { const l = mk(new THREE.SphereGeometry(0.11, 8, 6), toon(sx > 0 ? '#7fd04a' : '#6dbb3c')); l.scale.set(1, 0.35, 0.6); l.position.set(sx * 0.1, 0.3, 0); l.rotation.z = sx * 0.4; g.add(ink(l, 0.01, false)); }
  return g;
}
function tuftGeo() {
  const pos = [], r = rng(3);
  for (let i = 0; i < 7; i++) {
    const a = i / 7 * 6.283 + r() * 0.5, h = 0.45 + r() * 0.4, lean = 0.12 + r() * 0.12, w = 0.045, ox = Math.cos(a) * 0.05, oz = Math.sin(a) * 0.05;
    const dx = -Math.sin(a) * w, dz = Math.cos(a) * w;
    pos.push(ox - dx, 0, oz - dz, ox + dx, 0, oz + dz, ox + Math.cos(a) * lean, h, oz + Math.sin(a) * lean);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.computeVertexNormals(); return g;
}

// ---------- instanced "grow in / shrink away" sets ----------
function growSet(geo, mat, items) {
  const mesh = new THREE.InstancedMesh(geo, mat, items.length); mesh.frustumCulled = false; mesh.receiveShadow = true;
  const col = new THREE.Color(); items.forEach((it, i) => { if (it.color) { col.set(it.color); mesh.setColorAt(i, col); } });
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  const update = (t) => {
    for (let i = 0; i < items.length; i++) {
      const it = items[i], f = clamp01((t - it.t0) / (it.t1 - it.t0));
      let k = it.shrink ? 1 - f * f * (3 - 2 * f) : (it.back ? backOut(f) : f * f * (3 - 2 * f));
      if (k < 0.003) k = 0;
      p.set(it.p[0], it.p[1], it.p[2]); q.setFromAxisAngle(up, it.ry || 0); s.set(it.s[0] * k, it.s[1] * k, it.s[2] * k);
      m.compose(p, q, s); mesh.setMatrixAt(i, m);
    }
    mesh.instanceMatrix.needsUpdate = true;
  };
  update(0);
  return {mesh, update};
}
function scatter(n, seed, {x0 = -120, x1 = 120, z0 = -150, z1 = 150, minH = 0.9, maxH = 40, minD = 2.5, maxD = 999, keep = null} = {}) {
  const r = rng(seed), out = []; let guard = 0;
  while (out.length < n && guard++ < n * 40) {
    const x = x0 + r() * (x1 - x0), z = z0 + r() * (z1 - z0), h = getH(x, z), d = riverDist(x, z);
    if (h < minH || h > maxH || d < minD || d > maxD) continue; if (keep && !keep(x, z)) continue;
    out.push({x, z, y: h});
  }
  return out;
}

export function buildNature() {
  const group = new THREE.Group(), ups = [], r = rng(42);
  // rocks: scattered + big piles + hill boulders
  const protos = ROCKC.map((c, i) => rockProto(100 + i, c));
  const addRock = (x, z, s, i) => { const o = protos[i % protos.length].clone(); o.scale.set(s * (0.8 + r() * 0.5), s * (0.7 + r() * 0.6), s * (0.8 + r() * 0.5)); o.rotation.y = r() * 6; placeOn(o, x, z, -0.12 * s); group.add(o); };
  scatter(170, 7, {minD: 3}).forEach((p, i) => addRock(p.x, p.z, 0.35 + r() * r() * 2.4, i));
  for (const [cx, cz, n] of [[-34, -26, 16], [30, 40, 10], [-52, 62, 12], [60, -48, 14]]) for (let i = 0; i < n; i++) { const a = r() * 6.28, d = r() * 9; addRock(cx + Math.cos(a) * d, cz + Math.sin(a) * d, 1.2 + r() * 2.6, i); }
  scatter(46, 19, {minH: 7, maxH: 40, minD: 0}).forEach((p, i) => addRock(p.x, p.z, 2 + r() * 4, i));
  // dead trees, cacti, skulls, tools
  scatter(34, 23, {minD: 4}).forEach((p, i) => { const o = deadTree(i + 3, 0.9 + r() * 0.9); placeOn(o, p.x, p.z); o.rotation.y = r() * 6; group.add(o); });
  scatter(48, 29, {minD: 4}).forEach((p, i) => { const o = cactus(i, 0.8 + r() * 0.7); placeOn(o, p.x, p.z); o.rotation.y = r() * 6; group.add(o); });
  scatter(9, 31, {minD: 4, maxD: 40}).forEach((p, i) => { const o = skull(1.1); placeOn(o, p.x, p.z); o.rotation.y = r() * 6; group.add(o); });
  // ---- planting slots
  const slots = [];
  for (let k = 0; k < NL; k++) { const [x, z] = slotL(k); const hole = k < 4 ? DIG[k][1] - 0.2 : T('tanam', 0.03) + (k - 4) * 0.5; const pl = k >= 4 && k < 10 ? PLANT[k - 4][0] + 0.4 : hole + 1.0; slots.push({x: x + (r() - 0.5) * 0.4, z, hole, pl, k}); }
  for (let j = 0; j < NR; j++) { const [x, z] = slotR(j); const hole = T('tanam', 0.06) + j * 0.55 + 0.25; slots.push({x, z, hole, pl: hole + 1.0, k: NL + j}); }
  // mounds + holes
  const mound = growSet(new THREE.CylinderGeometry(0.62, 0.7, 0.07, 16), toon('#9a6a3a'), slots.map((s) => ({p: [s.x, getH(s.x, s.z) + 0.02, s.z], s: [1, 1, 1], t0: s.hole, t1: s.hole + 0.4, back: true})));
  const hole = growSet(new THREE.CylinderGeometry(0.34, 0.34, 0.09, 14), toon('#3b2414'), slots.map((s) => ({p: [s.x, getH(s.x, s.z) + 0.05, s.z], s: [1, 1, 1], t0: s.hole, t1: s.hole + 0.35, back: true})));
  group.add(mound.mesh, hole.mesh); ups.push(mound.update, hole.update);
  // sprout (planted) -> grown bush / sapling
  slots.forEach((s, i) => {
    const sp = sproutObj(); placeOn(sp, s.x, s.z, 0.04); group.add(sp);
    const g0 = GREEN_T + 0.2 + Math.abs(s.z) * 0.02 + (i % 5) * 0.25, g1 = g0 + 3.2;
    const big = i % 3 === 0 ? saplingObj(i, true) : bushObj(i); placeOn(big, s.x, s.z); group.add(big);
    const bs = i % 3 === 0 ? 1.15 : 1.25;
    ups.push((t) => {
      const a = clamp01((t - s.pl) / 0.5); sp.visible = t >= s.pl && t < g0 + 0.8; sp.scale.setScalar(Math.max(0.001, backOut(a)) * (1 + 0.5 * ease(t, s.pl, g0)));
      const f = ease(t, g0, g1); big.visible = f > 0.01; big.scale.setScalar(Math.max(0.001, backOut((t - g0) / 3.2) * bs));
    });
  });
  // extra shrubs + saplings along the banks (grow with the golden-hour wave)
  const bankKeep = (x, z) => z > -48 && z < 62;
  scatter(46, 51, {x0: -40, x1: 40, z0: -50, z1: 64, minD: 3.2, maxD: 15, keep: bankKeep}).forEach((p, i) => {
    const o = i % 3 === 0 ? saplingObj(i + 90, i % 2 === 0) : bushObj(i + 90); placeOn(o, p.x, p.z); group.add(o);
    const g0 = GREEN_T + 0.4 + riverDist(p.x, p.z) * 0.28 + (p.z + 50) * 0.012, sc = 0.8 + r() * 0.7;
    ups.push((t) => { const f = (t - g0) / 3; o.visible = f > 0; o.scale.setScalar(Math.max(0.001, backOut(f) * sc)); });
  });
  // pebbles that get cleared away while digging / planting
  const peb = scatter(520, 61, {x0: -30, x1: 30, z0: -45, z1: 24, minD: 2.2, maxD: 16}).map((p, i) => {
    let best = null, bd = 1e9; for (const s of slots) { const d = Math.hypot(s.x - p.x, s.z - p.z); if (d < bd) { bd = d; best = s; } }
    const sc = 0.1 + r() * 0.14, clear = bd < 3.4;
    return {p: [p.x, p.y + sc * 0.3, p.z], s: [sc * 1.3, sc, sc * 1.1], ry: r() * 6, color: ROCKC[i % 6], t0: clear ? best.hole - 0.7 + r() * 0.5 : 1e5, t1: clear ? best.hole - 0.1 + r() * 0.4 : 1e5 + 1, shrink: true};
  });
  const pebs = growSet(new THREE.IcosahedronGeometry(1, 0), toon('#ffffff'), peb); group.add(pebs.mesh); ups.push(pebs.update);
  // grass tufts + green ground patches + flowers (wave out from the river)
  const wave = (x, z, a = 0.3) => GREEN_T + riverDist(x, z) * a + (z + 50) * 0.012 + r() * 0.5;
  const tuftsPts = scatter(1300, 71, {x0: -45, x1: 45, z0: -52, z1: 68, minD: 2.4, maxD: 15, keep: bankKeep});
  const tufts = growSet(tuftGeo(), toon('#ffffff', null, {side: THREE.DoubleSide}), tuftsPts.map((p, i) => { const t0 = wave(p.x, p.z); return {p: [p.x, p.y, p.z], s: [1.4, 1.2 + r() * 0.8, 1.4], ry: r() * 6, color: GREENS[i % 5], t0, t1: t0 + 2.2}; }));
  const patchPts = scatter(300, 73, {x0: -45, x1: 45, z0: -52, z1: 68, minD: 2.2, maxD: 17, keep: bankKeep});
  const patches = growSet(new THREE.SphereGeometry(1, 12, 6), toon('#ffffff'), patchPts.map((p, i) => { const t0 = wave(p.x, p.z, 0.25), rr = 1.3 + r() * 2.2; return {p: [p.x, p.y - 0.06, p.z], s: [rr, 0.2 * rr, rr], ry: r() * 6, color: GREENS[(i + 2) % 5], t0, t1: t0 + 2.6}; }));
  const flPts = scatter(190, 79, {x0: -40, x1: 40, z0: -50, z1: 64, minD: 2.6, maxD: 14, keep: bankKeep});
  const fcol = ['#ffd84a', '#ff8fb8', '#ffffff', '#ff7a45', '#b48cff'];
  const flowers = growSet(new THREE.IcosahedronGeometry(1, 0), toon('#ffffff'), flPts.map((p, i) => { const t0 = T('senja', 0.78) + r() * 4, s = 0.11 + r() * 0.07; return {p: [p.x, p.y + 0.4, p.z], s: [s, s, s], color: fcol[i % 5], t0, t1: t0 + 1.2, back: true}; }));
  group.add(patches.mesh, tufts.mesh, flowers.mesh); ups.push(patches.update, tufts.update, flowers.update);
  return {group, update: (t) => ups.forEach((f) => f(t))};
}
