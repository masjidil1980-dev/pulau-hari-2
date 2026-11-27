import * as THREE from 'three';
import {INK, rng, toon, box, cyl, sign, cloud, ink} from './kit.js';
import {buildTerrain, buildSea, buildRiver, band, setProgress, getH, placeOn, riverX, RIVER, smoothLine} from './terrain.js';
import {buildNature, deadTree, saplingObj} from './nature.js';
import {hero} from './hero.js';
import {heroState, STAGE, slotL, slotR} from './track.js';
import {T, wordT, ease, backOut, clamp01, END} from './times.js';
import {LIGHTS, LIGHT_OF} from './camera.js';

const V = (x, z, dy = 0) => [x, getH(x, z) + dy, z];
const facing = (o, cam) => { o.rotation.y = Math.atan2(cam.position.x - o.position.x, cam.position.z - o.position.z); };

// board with its own texture on the front face
function texBoard(tex, w, h, bg = '#f2e6cc') {
  const b = box(w, h, 0.08, '#ffffff', {map: tex, thick: 0.02}); const plain = toon(bg);
  b.material = [plain, plain, plain, plain, toon('#ffffff', tex), plain]; return b;
}
function calendarTex(done) {
  const W = 512, H = 600, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  g.fillStyle = '#f2e6cc'; g.fillRect(0, 0, W, H); g.strokeStyle = INK; g.lineWidth = 10; g.strokeRect(8, 8, W - 16, H - 16);
  g.fillStyle = INK; g.font = 'bold 84px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('100 HARI', W / 2, 62);
  const cs = 44, x0 = (W - cs * 10) / 2, y0 = 118;
  for (let i = 0; i < 100; i++) {
    const x = x0 + (i % 10) * cs, y = y0 + Math.floor(i / 10) * cs;
    g.fillStyle = i < done ? '#5fae3a' : '#ffffff'; g.fillRect(x + 3, y + 3, cs - 6, cs - 6); g.strokeStyle = INK; g.lineWidth = 2; g.strokeRect(x + 3, y + 3, cs - 6, cs - 6);
    if (i < done) { g.strokeStyle = '#ffffff'; g.lineWidth = 6; g.beginPath(); g.moveTo(x + 11, y + 22); g.lineTo(x + 19, y + 31); g.lineTo(x + 34, y + 12); g.stroke(); }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function signPost(text, w, h, opts = {}) {
  const g = new THREE.Group(), ph = h + 1.1;
  const s = sign(text, w, h, {w: 640, h: Math.round(640 * h / w), font: 'bold 96px Arial, sans-serif', ...opts}); s.position.y = ph - h / 2 + 0.05; g.add(s);
  for (const sx of [-1, 1]) g.add(cyl(0.06, 0.07, ph, '#6b4430', {x: sx * w * 0.38, y: ph / 2 - 0.05, z: -0.06, seg: 7}));
  return g;
}
function heartMesh(color = '#ff2d55') {
  const s = new THREE.Shape(); s.moveTo(0, -0.5); s.bezierCurveTo(-0.95, 0.1, -0.5, 0.85, 0, 0.35); s.bezierCurveTo(0.5, 0.85, 0.95, 0.1, 0, -0.5);
  const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, {depth: 0.18, bevelEnabled: false}), toon(color)); m.position.z = -0.09; ink(m, 0.03, false);
  const g = new THREE.Group(); g.add(m); return g;
}
function crossX() {
  const g = new THREE.Group(); for (const a of [0.7, -0.7]) { const b = box(2.6, 0.28, 0.1, '#d62828', {thick: 0.02}); b.rotation.z = a; g.add(b); } return g;
}
function questionBox(size = 0.9) {
  const g = new THREE.Group(); const s = sign('?', size, size, {bg: '#ffd23f', w: 256, h: 256, font: 'bold 190px Arial'});
  g.add(s); return g;
}
function sheep() {
  const g = new THREE.Group(), wool = '#f6f2ea';
  const body = new THREE.Mesh(new THREE.IcosahedronGeometry(0.6, 1), toon(wool)); body.scale.set(1.25, 0.95, 0.95); body.position.y = 0.95; g.add(ink(body, 0.03, false));
  for (let i = 0; i < 6; i++) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.28, 1), toon(wool)); b.position.set(Math.cos(i * 1.05) * 0.55, 1.15 + (i % 2) * 0.1, Math.sin(i * 1.05) * 0.4); g.add(ink(b, 0.02, false)); }
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.26, 10, 8), toon('#3a2c2c')); head.position.set(0.85, 1.05, 0); head.scale.set(1.1, 1, 0.9); g.add(ink(head, 0.02, false));
  for (const sz of [-1, 1]) { const e = cyl(0.04, 0.07, 0.22, '#3a2c2c', {x: 0.8, y: 1.3, z: sz * 0.26, seg: 5}); e.rotation.x = sz * 1.1; g.add(e); }
  for (const [x, z] of [[0.4, 0.25], [0.4, -0.25], [-0.45, 0.25], [-0.45, -0.25]]) g.add(cyl(0.06, 0.05, 0.55, '#3a2c2c', {x, y: 0.28, z, seg: 6}));
  return g;
}
function hut() {
  const g = new THREE.Group();
  g.add(box(2.6, 1.7, 2.3, '#a8744a', {y: 0.85}));
  const roof = new THREE.Mesh(new THREE.ConeGeometry(2.2, 1.3, 4), toon('#7a3f2a')); roof.position.y = 2.3; roof.rotation.y = Math.PI / 4; g.add(ink(roof, 0.04, true, 30));
  g.add(box(0.7, 1.2, 0.08, '#4a2c1c', {y: 0.6, z: 1.16, thick: 0.01}), box(0.5, 0.5, 0.08, '#9fd0e6', {x: 0.8, y: 1.1, z: 1.16, thick: 0.01}));
  return g;
}

export function buildWorld() {
  const group = new THREE.Group(), ups = [], pops = [];
  const popper = (o, t0, t1 = 1e9, {dur = 0.5, scale = 1} = {}) => {
    o.visible = false;
    pops.push((t) => { const k = Math.max(0, backOut((t - t0) / dur) * (1 - ease(t, t1, t1 + 0.35)) * scale); o.visible = k > 0.003; o.scale.setScalar(Math.max(k, 0.0001)); });
    group.add(o);
  };
  // ---- island
  const terrain = buildTerrain(), sea = buildSea(), river = buildRiver(), nature = buildNature();
  group.add(terrain, sea, river, nature.group);
  ups.push(sea.userData.update, river.userData.update, nature.update);
  // distant islets + clouds
  const r = rng(77);
  for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + 0.3, d = 330 + r() * 120, hh = 14 + r() * 30; const m = new THREE.Mesh(new THREE.ConeGeometry(30 + r() * 30, hh, 6), toon('#a88a6a')); m.position.set(Math.cos(a) * d, hh / 2 - 3, Math.sin(a) * d); group.add(ink(m, 0.3, false)); }
  const clouds = []; for (let i = 0; i < 16; i++) { const c = cloud(-300 + r() * 600, 70 + r() * 50, -300 + r() * 600, 5 + r() * 5, '#ffffff'); group.add(c); clouds.push([c, c.position.x]); }
  ups.push((t) => clouds.forEach(([c, x0]) => { c.position.x = ((x0 + t * 1.2 + 400) % 800) - 400; }));
  // stars (only visible at dusk)
  const sp = new Float32Array(500 * 3); for (let i = 0; i < 500; i++) { const a = r() * 6.283, e = 0.08 + r() * 1.3, d = 700; sp.set([Math.cos(a) * Math.cos(e) * d, Math.sin(e) * d, Math.sin(a) * Math.cos(e) * d], i * 3); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  const sm_ = new THREE.PointsMaterial({color: '#fff6d8', size: 2.4, sizeAttenuation: false, transparent: true, opacity: 0, depthWrite: false, fog: false});
  const stars = new THREE.Points(sg, sm_); stars.frustumCulled = false; group.add(stars);
  // ---- muddy water (erosion) on "mengikis ... terbuang ke laut"
  { const pts = river.userData.pts.filter((p) => p[1] > 30), mud = new THREE.Mesh(band(pts, -1.8, 1.8, (x, z, cx, cz) => getH(cx, cz) + 0.3), new THREE.MeshBasicMaterial({color: '#8a5a2a', transparent: true, opacity: 0.85}));
    mud.userData.segs = pts.length - 1; group.add(mud);
    ups.push((t) => { const f = ease(t, T('tepat', 0.4), T('tepat', 0.8)), o = 1 - ease(t, T('masalah', 0), T('masalah', 0.1)); setProgress(mud, f); mud.visible = f > 0.001 && o > 0.01; mud.material.opacity = 0.85 * o; }); }
  // ---- wet banks (lembap) + irrigation channels (parit)
  { const pts = RIVER.filter((p) => p[1] > -60 && p[1] < 75);
    for (const sd of [-1, 1]) { const m = new THREE.Mesh(band(pts, sd * 1.5, sd * 3.9, (x, z) => getH(x, z) + 0.045), new THREE.MeshBasicMaterial({color: '#8a4f22', transparent: true, opacity: 0, depthWrite: false})); group.add(m);
      ups.push((t) => { m.material.opacity = 0.8 * ease(t, T('fajar', 0.3), T('cangkul', 0.12)); m.visible = m.material.opacity > 0.01; }); } }
  const channel = (a, b, c, t0) => {
    const pts = smoothLine([a, b, c], 8), g = new THREE.Group();
    const wetM = new THREE.Mesh(band(pts, -1.0, 1.0, (x, z) => getH(x, z) + 0.05), new THREE.MeshBasicMaterial({color: '#7a4a25'}));
    const wM = new THREE.Mesh(band(pts, -0.55, 0.55, (x, z) => getH(x, z) + 0.09), new THREE.MeshBasicMaterial({color: '#31c9f4'}));
    wetM.userData.segs = wM.userData.segs = pts.length - 1; g.add(wetM, wM); group.add(g);
    ups.push((t) => { const f = ease(t, t0, t0 + 1.5); setProgress(wetM, f); setProgress(wM, Math.max(0, f - 0.08) / 0.92); });
  };
  for (let i = 0; i < 8; i++) { const k = i * 2, [sx, sz] = slotL(k), z = sz; channel([riverX(z) - 1.3, z], [riverX(z) - 3.4, z - 0.5], [sx + 0.3, sz - 0.3], T('parit', 0.12 + 0.085 * i)); }
  for (let j = 0; j < 6; j++) { const [sx, sz] = slotR(j * 2); channel([riverX(sz) + 1.3, sz], [riverX(sz) + 3.4, sz - 0.5], [sx - 0.3, sz - 0.3], T('parit', 0.2 + 0.09 * j)); }

  // ---- the hero + sparkle motes
  const h = hero(); group.add(h);
  const mp = new Float32Array(90 * 3), mseed = Array.from({length: 90}, () => [r() * 10 - 5, r() * 4, r() * 10 - 5, 0.15 + r() * 0.25]);
  const mg = new THREE.BufferGeometry(); mg.setAttribute('position', new THREE.BufferAttribute(mp, 3));
  const motes = new THREE.Points(mg, new THREE.PointsMaterial({color: '#fff3a0', size: 0.26, sizeAttenuation: true, transparent: true, opacity: 0.9, depthWrite: false})); motes.frustumCulled = false; group.add(motes);

  // ---- story signs & props
  const A = [slotL(0)[0] - 0.5, 21.5];
  const cal = texBoard(calendarTex(2), 2.4, 2.8); const calG = new THREE.Group(); cal.position.y = 2.4; calG.add(cal);
  for (const sx of [-1, 1]) calG.add(cyl(0.06, 0.07, 2.4, '#6b4430', {x: sx * 0.9, y: 1.2, z: -0.06, seg: 7}));
  calG.position.set(...V(A[0] + 3.2, A[1] - 1.6)); calG.rotation.y = -Math.PI / 2; group.add(calG);
  const h2 = signPost('HARI 2', 2.4, 1.0, {bg: '#ffd84a'}); h2.position.set(...V(A[0] + 2.2, A[1] + 2.4)); h2.rotation.y = -Math.PI / 2 - 0.25; popper(h2, 0.05);
  const [s0x, s0z] = slotL(0);
  const pil = signPost('PILIHAN 1', 2.7, 1.2, {bg: '#ffd84a', sub: 'TANAM POHON'}); pil.position.set(...V(s0x + 3.0, s0z + 2.0)); pil.rotation.y = -Math.PI / 2 - 0.2; popper(pil, wordT('terima', 22));
  for (let i = 0; i < 3; i++) { const t = saplingObj(i + 5); t.position.set(...V(s0x + 3.4 + i * 0.5, s0z + 3.6 - i * 0.9)); popper(t, wordT('terima', 27) + i * 0.25, 1e9, {scale: 0.55}); }
  // hearts for "terima kasih"
  const heartBurst = (name, tA, tB, base, n = 6, size = 0.5) => {
    const hs = []; for (let i = 0; i < n; i++) { const hm = heartMesh(i % 2 ? '#ff2d55' : '#ff6b8a'); hm.visible = false; group.add(hm); hs.push(hm); }
    ups.push((t, cam) => { hs.forEach((hm, i) => { const life = ((t - tA) * 0.45 + i / n) % 1, on = t >= tA && t <= tB; hm.visible = on; if (!on) return; const b = base(); hm.position.set(b[0] + Math.sin(i * 2.3) * 1.4, b[1] + life * 2.6, b[2] + Math.cos(i * 1.7) * 1.4); hm.scale.setScalar(size * Math.sin(Math.PI * life) + 0.001); facing(hm, cam); }); });
  };
  heartBurst('thanks', T('terima', 0.0), T('terima', 0.22), () => { const s = heroState(T('terima', 0.1)); return [s.x, s.y + 2.1, s.z]; }, 6, 0.55);
  // mission complete + new rules
  const done = signPost('MISI 2 SELESAI', 3.2, 1.3, {bg: '#7fd04a'}); done.position.set(...V(STAGE[0] + 3.2, STAGE[1] - 1.4)); done.rotation.y = -Math.PI / 2; popper(done, T('selesai', 0.0), T('aturan', 0.0) + 0.1);
  const rule = signPost('ATURAN BARU!', 3.2, 1.4, {bg: '#d9402f', fg: '#ffffff'}); rule.position.set(...V(STAGE[0] + 3.4, STAGE[1] - 1.4)); rule.rotation.y = -Math.PI / 2; popper(rule, wordT('aturan', 4), T('kendali', 0.0));
  const choice = signPost('PILIHAN 1 / 2', 3.0, 1.2, {bg: '#f2e6cc', sub: 'SATU ATAU DUA'}); choice.position.set(...V(STAGE[0] + 3.4, STAGE[1])); choice.rotation.y = -Math.PI / 2; popper(choice, T('kendali', 0.0) + 0.05, wordT('kendali', 7));
  const cx = crossX(); cx.position.set(...V(STAGE[0] + 3.2, STAGE[1], 2.3)); cx.rotation.y = -Math.PI / 2; popper(cx, wordT('kendali', 3), wordT('kendali', 7), {dur: 0.25});
  const ctl = signPost('KALIAN YANG ATUR', 3.6, 1.3, {bg: '#7fd04a'}); ctl.position.set(...V(STAGE[0] + 3.4, STAGE[1])); ctl.rotation.y = -Math.PI / 2; popper(ctl, wordT('kendali', 10), wordT('komentar', 3));
  const kom = signPost('KOMENTAR', 3.8, 1.4, {bg: '#ff8a1f', fg: '#ffffff', sub: 'TULIS IDEMU!'}); kom.position.set(...V(STAGE[0] + 3.6, STAGE[1] + 0.2)); kom.rotation.y = -Math.PI / 2; popper(kom, wordT('komentar', 4), T('ide', 0.0) - 0.2);
  // floating category bubbles
  [['BENDA', '#ffd84a', 6, [0.8, 2.9, -2.2]], ['TUMBUHAN', '#7fd04a', 7, [1.6, 3.4, -0.7]], ['HEWAN', '#ff9bc0', 8, [1.6, 3.0, 0.9]], ['BANGUNAN', '#7fc4ff', 10, [0.8, 2.7, 2.3]]].forEach(([txt, bg, wi, o], i) => {
    const b = sign(txt, 1.7, 0.7, {bg, w: 512, h: 210, font: 'bold 84px Arial'}); const g = new THREE.Group(); g.add(b);
    g.position.set(STAGE[0] + o[0], getH(STAGE[0], STAGE[1]) + o[1], STAGE[1] + o[2]); popper(g, wordT('komentar', wi), T('respawn', 0.0), {dur: 0.4});
    ups.push((t, cam) => { g.position.y = getH(STAGE[0], STAGE[1]) + o[1] + Math.sin(t * 1.8 + i) * 0.12; facing(g, cam); });
  });
  // top comment + hearts + portal
  const top = signPost('KOMENTAR TERATAS', 3.6, 1.3, {bg: '#ffffff', sub: 'SUKA TERBANYAK'}); top.position.set(...V(STAGE[0] + 3.6, STAGE[1] - 1.6)); top.rotation.y = -Math.PI / 2; popper(top, wordT('respawn', 1), T('ide', 0.0));
  heartBurst('top', wordT('respawn', 3), T('respawn', 0.72), () => [STAGE[0] + 3.4, getH(STAGE[0], STAGE[1]) + 1.4, STAGE[1] - 1.6], 8, 0.5);
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.95, 1.25, 48), new THREE.MeshBasicMaterial({color: '#ffe27a', side: THREE.DoubleSide, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false}));
  ring.position.set(...V(STAGE[0] + 3.8, STAGE[1] + 1.6, 1.3)); ring.rotation.y = -Math.PI / 2; group.add(ring);
  ups.push((t) => { const a = ease(t, wordT('respawn', 7), wordT('respawn', 7) + 0.7), b = 1 - ease(t, T('respawn', 0.85), T('respawn', 1)); ring.visible = a > 0.01 && b > 0.01; ring.scale.setScalar(Math.max(0.01, a * 1.3)); ring.material.opacity = 0.95 * b; ring.rotation.z = t * 2; });
  const qb = questionBox(1.0); qb.position.set(...V(STAGE[0] + 3.8, STAGE[1] + 1.6, 0.6)); qb.rotation.y = -Math.PI / 2; popper(qb, wordT('respawn', 9));
  ups.push((t) => { qb.position.y = getH(STAGE[0], STAGE[1]) + 0.6 + Math.sin(t * 2.2) * 0.1; });
  const h3 = signPost('HARI 3', 2.6, 1.2, {bg: '#ffd84a', sub: 'KOMENTARMU!'}); h3.position.set(...V(STAGE[0] + 2.4, STAGE[1] + 3.6)); h3.rotation.y = -Math.PI / 2 - 0.2; popper(h3, wordT('respawn', 15), 1e9, {dur: 0.8});
  // things that could respawn
  const dom = sheep(); dom.position.set(...V(STAGE[0] + 2.8, STAGE[1] - 2.8)); dom.rotation.y = -0.5; popper(dom, wordT('ide', 3), 1e9, {scale: 1.3});
  const gub = hut(); gub.position.set(...V(STAGE[0] + 5.0, STAGE[1] + 0.2)); gub.rotation.y = -Math.PI / 2; popper(gub, wordT('ide', 4), 1e9, {scale: 1.1});
  const frt = saplingObj(9, true); frt.position.set(...V(STAGE[0] + 2.8, STAGE[1] + 2.9)); popper(frt, wordT('ide', 6), 1e9, {scale: 1.6});
  const mys = questionBox(1.1); mys.position.set(...V(STAGE[0] + 2.0, STAGE[1] + 1.3, 1.0)); popper(mys, wordT('ide', 9), 1e9); ups.push((t, cam) => { mys.position.y = getH(STAGE[0], STAGE[1]) + 1.0 + Math.sin(t * 2.4) * 0.12; facing(mys, cam); });
  for (let i = 0; i < 3; i++) { const q = questionBox(0.8); q.position.set(STAGE[0] + 1.6 + i * 0.3, getH(STAGE[0], STAGE[1]) + 3.0 + (i % 2) * 0.5, STAGE[1] - 1.8 + i * 1.8); popper(q, wordT('tulis', 14) + i * 0.15); ups.push((t, cam) => { q.position.y += Math.sin(t * 2 + i) * 0.002; facing(q, cam); }); }
  heartBurst('support', wordT('tulis', 5), T('tulis', 0.62), () => { const s = heroState(T('tulis', 0.3)); return [s.x + 1.2, s.y + 1.6, s.z]; }, 6, 0.45);

  // ---- per-frame update
  return {
    group,
    update(t, camera, key) {
      ups.forEach((f) => f(t, camera)); pops.forEach((f) => f(t));
      const st = heroState(t); h.userData.update(t, camera.position, st);
      for (let i = 0; i < 90; i++) { const s = mseed[i]; mp[i * 3] = st.x + s[0]; mp[i * 3 + 1] = st.y + ((s[1] + t * s[3]) % 4); mp[i * 3 + 2] = st.z + s[2]; }
      mg.attributes.position.needsUpdate = true;
      const L = LIGHTS[LIGHT_OF[key]]; sm_.opacity = L ? L.stars : 0;
    },
  };
}
