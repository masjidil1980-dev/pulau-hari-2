import * as THREE from 'three';
import {rng, toon, toonGradient} from './kit.js';

export const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
export function vnoise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

// ---------- the river (plain math, no THREE) ----------
function catmull(pts, n) {
  const out = []; const P = [pts[0], ...pts, pts[pts.length - 1]];
  for (let s = 0; s < pts.length - 1; s++) for (let i = 0; i < n; i++) {
    const u = i / n, [p0, p1, p2, p3] = [P[s], P[s + 1], P[s + 2], P[s + 3]];
    const f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (-a + 3 * b - 3 * c + d) * u * u * u);
    out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
  }
  out.push(pts[pts.length - 1]); return out;
}
export const smoothLine = catmull;
// river flows north (-z) to south (+z), into the sea
export const RIVER = catmull([[6, -125], [-4, -95], [8, -70], [-2, -45], [10, -22], [0, 0], [-8, 22], [2, 46], [12, 70], [2, 100], [0, 138]], 36);

export function riverX(z) {
  const n = RIVER.length; if (z <= RIVER[0][1]) return RIVER[0][0]; if (z >= RIVER[n - 1][1]) return RIVER[n - 1][0];
  let lo = 0, hi = n - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (RIVER[m][1] <= z) lo = m; else hi = m; }
  const a = RIVER[lo], b = RIVER[hi]; return a[0] + (b[0] - a[0]) * (z - a[1]) / ((b[1] - a[1]) || 1);
}
export function riverDist(x, z) {
  let m = 1e12, bi = 0;
  for (let i = 0; i < RIVER.length; i++) { const dx = x - RIVER[i][0], dz = z - RIVER[i][1], d = dx * dx + dz * dz; if (d < m) { m = d; bi = i; } }
  let best = Math.sqrt(m);
  for (const j of [bi - 1, bi]) {
    if (j < 0 || j + 1 >= RIVER.length) continue;
    const ax = RIVER[j][0], az = RIVER[j][1], bx = RIVER[j + 1][0], bz = RIVER[j + 1][1];
    const vx = bx - ax, vz = bz - az, L = vx * vx + vz * vz || 1;
    const u = Math.max(0, Math.min(1, ((x - ax) * vx + (z - az) * vz) / L));
    best = Math.min(best, Math.hypot(x - (ax + vx * u), z - (az + vz * u)));
  }
  return best;
}

// ---------- height field ----------
export function getH(x, z) {
  const r = Math.hypot(x * 0.8, z * 0.62), a = Math.atan2(z * 0.62, x * 0.8);
  const edge = 112 + 7 * Math.sin(a * 3 + 1) + 5 * Math.sin(a * 5 + 2);
  const dr = riverDist(x, z);
  const flat = Math.exp(-(dr / 30) * (dr / 30));
  let h = 2.0;
  h += (1.5 * Math.sin(x * 0.05 + 1.3) * Math.cos(z * 0.04) + 0.9 * Math.sin(x * 0.13 + z * 0.09 + 0.5) + 0.5 * Math.sin(z * 0.21 + x * 0.07)) * (1 - 0.72 * flat);
  h += 26 * Math.exp(-((x - 12) * (x - 12) + (z + 118) * (z + 118)) / 1500);
  h += 11 * Math.exp(-((x - 85) * (x - 85) / 700 + (z + 15) * (z + 15) / 1500));
  h += 8 * Math.exp(-((x + 80) * (x + 80) / 600 + (z - 30) * (z - 30) / 1200));
  h += 5 * Math.exp(-((x - 40) * (x - 40) / 500 + (z - 90) * (z - 90) / 600));
  h -= 1.5 * Math.exp(-(dr / 4.2) * (dr / 4.2));            // river bed
  const t = sm(0, 16, edge - r);                              // coast slope
  return -3 + (h + 3) * t;
}
export const placeOn = (o, x, z, dy = 0) => { o.position.set(x, getH(x, z) + dy, z); return o; };

// ---------- textures ----------
function groundTex() {
  const S = 1024, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'); const r = rng(11);
  g.fillStyle = '#fff3e0'; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 90; i++) { g.globalAlpha = 0.05 + r() * 0.07; g.fillStyle = r() > 0.5 ? '#c9a77a' : '#ffffff'; g.beginPath(); g.ellipse(r() * S, r() * S, 20 + r() * 90, 10 + r() * 50, r() * 3, 0, 7); g.fill(); }
  for (let i = 0; i < 9000; i++) { g.globalAlpha = 0.06 + r() * 0.12; g.fillStyle = r() > 0.55 ? '#7a5a3a' : '#fff8ea'; const s = 1 + r() * 3; g.fillRect(r() * S, r() * S, s, s); }
  g.globalAlpha = 1; g.lineCap = 'round'; g.lineJoin = 'round';
  const crack = (q, x, y, ang, len, w, depth) => {
    g.lineWidth = w; g.strokeStyle = '#2b1a16'; g.beginPath(); g.moveTo(x, y);
    let px = x, py = y; const branches = [];
    for (let k = 0; k < len; k++) {
      ang += (q() - 0.5) * 0.9; px += Math.cos(ang) * (14 + q() * 18); py += Math.sin(ang) * (14 + q() * 18); g.lineTo(px, py);
      if (depth > 0 && q() < 0.18) branches.push([px, py, ang + (q() > 0.5 ? 1 : -1) * (0.6 + q() * 0.7), 3 + Math.floor(q() * 4)]);
    }
    g.stroke();
    for (const b of branches) crack(q, b[0], b[1], b[2], b[3], Math.max(2, w - 2), depth - 1);
  };
  // each crack is drawn 9 times (wrapped) with the same random stream so the tile repeats seamlessly
  for (let i = 0; i < 16; i++) {
    const x = r() * S, y = r() * S, a0 = r() * 6.28;
    for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) { g.save(); g.translate(dx, dy); crack(rng(i * 77 + 5), x, y, a0, 7 + (i % 5), 6, 2); g.restore(); }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}
function waveTex() {
  const S = 256, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'); const r = rng(5);
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, S, S); g.strokeStyle = '#bfe6f5'; g.lineWidth = 3; g.lineCap = 'round';
  for (let i = 0; i < 34; i++) { const x = r() * S, y = r() * S, w = 14 + r() * 26; for (const dx of [-S, 0, S]) { g.beginPath(); g.moveTo(x + dx, y); g.quadraticCurveTo(x + dx + w / 2, y - 5, x + dx + w, y); g.stroke(); } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}
function flowTex() {
  const S = 256, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'); const r = rng(8);
  const gr = g.createLinearGradient(0, 0, S, 0); gr.addColorStop(0, '#1fa8e0'); gr.addColorStop(0.5, '#34cdf5'); gr.addColorStop(1, '#1fa8e0');
  g.fillStyle = gr; g.fillRect(0, 0, S, S); g.strokeStyle = '#b8f1ff'; g.lineWidth = 4; g.lineCap = 'round';
  for (let i = 0; i < 22; i++) { const x = 30 + r() * (S - 60), y = r() * S, l = 20 + r() * 40; for (const dy of [-S, 0, S]) { g.globalAlpha = 0.55; g.beginPath(); g.moveTo(x, y + dy); g.quadraticCurveTo(x + (r() - 0.5) * 18, y + dy + l / 2, x, y + dy + l); g.stroke(); } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}

// ---------- terrain mesh ----------
export function buildTerrain() {
  const W = 460, D = 500, nx = 230, nz = 250;
  const geo = new THREE.PlaneGeometry(W, D, nx, nz); geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position, col = new Float32Array(pos.count * 3);
  const C = (h) => new THREE.Color(h);
  const sandA = C('#eaa63c'), sandB = C('#d98b2a'), valley = C('#c4691f'), rock = C('#a8957c'), wet = C('#f3dc9c'), foam = C('#ffffff'), deep = C('#2aa9c9');
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i), h = getH(x, z); pos.setY(i, h);
    const n = vnoise(x * 0.18, z * 0.18), n2 = vnoise(x * 0.9, z * 0.9);
    const c = sandA.clone().lerp(sandB, Math.min(1, Math.max(0, 0.5 + 0.5 * Math.sin(x * 0.07 + z * 0.05) + (n - 0.5) * 0.7)));
    c.lerp(valley, 0.55 * (1 - sm(2, 18, riverDist(x, z))));
    c.lerp(rock, sm(6, 13, h) * 0.85);
    c.multiplyScalar(0.94 + n2 * 0.1);
    if (h < 0.7) c.lerp(wet, sm(0.7, -0.2, h));
    if (h < -0.5) c.lerp(foam, sm(-0.5, -0.8, h));
    if (h < -1.1) c.lerp(deep, sm(-1.1, -2.0, h));
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.computeVertexNormals();
  const tex = groundTex(); tex.repeat.set(W / 15, D / 15);
  const m = new THREE.Mesh(geo, toon('#ffffff', tex, {vertexColors: true}));
  m.receiveShadow = true; return m;
}

export function buildSea() {
  const tex = waveTex(); tex.repeat.set(110, 110);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2800, 2800), new THREE.MeshToonMaterial({color: '#2aa9d4', map: tex, gradientMap: toonGradient()}));
  m.rotation.x = -Math.PI / 2; m.position.y = -0.8; m.receiveShadow = true;
  m.userData.update = (t) => { tex.offset.set(t * 0.012, t * 0.007); };
  return m;
}

// ---------- ribbons that follow the ground (river, channels, wet banks) ----------
// pts: [[x,z],...]; o1..o2: lateral offsets from the line; yOf(x,z,cx,cz) -> y
export function band(pts, o1, o2, yOf, vscale = 1 / 6) {
  const n = pts.length, pos = new Float32Array(n * 6), uv = new Float32Array(n * 4), idx = [];
  let v = 0;
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
    let tx = b[0] - a[0], tz = b[1] - a[1]; const L = Math.hypot(tx, tz) || 1; tx /= L; tz /= L;
    const nx = -tz, nz = tx, cx = pts[i][0], cz = pts[i][1];
    if (i > 0) v += Math.hypot(cx - pts[i - 1][0], cz - pts[i - 1][1]) * vscale;
    const x1 = cx + nx * o1, z1 = cz + nz * o1, x2 = cx + nx * o2, z2 = cz + nz * o2;
    pos.set([x1, yOf(x1, z1, cx, cz), z1, x2, yOf(x2, z2, cx, cz), z2], i * 6);
    uv.set([0, v, 1, v], i * 4);
    if (i < n - 1) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setIndex(idx); geo.computeVertexNormals();
  return geo;
}
export const setProgress = (mesh, f) => { const n = mesh.userData.segs; mesh.geometry.setDrawRange(0, Math.max(0, Math.min(n, Math.floor(f * n))) * 6); mesh.visible = f > 0.001; };

export function buildRiver() {
  const g = new THREE.Group();
  const pts = []; for (const p of RIVER) { if (getH(p[0], p[1]) > -0.62) pts.push(p); }
  const foamM = new THREE.Mesh(band(pts, -2.0, 2.0, (x, z, cx, cz) => getH(cx, cz) + 0.19), new THREE.MeshBasicMaterial({color: '#d9fbff'}));
  const tex = flowTex();
  const water = new THREE.Mesh(band(pts, -1.62, 1.62, (x, z, cx, cz) => getH(cx, cz) + 0.23), new THREE.MeshBasicMaterial({map: tex}));
  g.add(foamM, water);
  g.userData.update = (t) => { tex.offset.y = -t * 0.55; };
  g.userData.pts = pts;
  return g;
}
