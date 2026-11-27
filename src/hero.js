import * as THREE from 'three';
import {INK} from './kit.js';
import {flat, circlePts, stick} from './char.js';
import {T} from './times.js';

const limb = (x0, y0, x1, y1, w0, w1) => {
  const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy), nx = -dy / L, ny = dx / L;
  return [[x0 + nx * w0, y0 + ny * w0], [x1 + nx * w1, y1 + ny * w1], [x1 - nx * w1, y1 - ny * w1], [x0 - nx * w0, y0 - ny * w0]];
};
const lerp = (a, b, t) => a + (b - a) * t;
const sstep = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
const C = {skin: '#f6c493', blush: '#f08f86', hair: '#241329', hair2: '#6b4691', vest: '#7a4a2d', vest2: '#5d3620', shirt: '#d3b07a', sleeve: '#cda566',
  scarf: '#d3322d', jeans: '#2f5b99', boot: '#4a2b1e', belt: '#1e1a1a', gold: '#e8b93a', white: '#ffffff'};

// brow tilt (+ = inner ends down / angry-serious), brow lift, smile 0..1, eye size, base open mouth
const MOODS = {
  happy: {brow: -0.1, lift: 0.01, smile: 1, eye: 1.0, open: 0}, determined: {brow: 0.35, lift: -0.01, smile: 0.4, eye: 0.95, open: 0},
  serious: {brow: 0.3, lift: -0.01, smile: 0, eye: 0.92, open: 0}, worried: {brow: -0.32, lift: 0.025, smile: 0, eye: 1.05, open: 0.1},
  focused: {brow: 0.15, lift: 0, smile: 0.3, eye: 0.95, open: 0}, hopeful: {brow: -0.15, lift: 0.02, smile: 0.8, eye: 1.05, open: 0},
  amazed: {brow: -0.1, lift: 0.05, smile: 0.6, eye: 1.18, open: 0.45},
};

export function hero({scale = 1} = {}) {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  // ---- legs: jeans + boots, pivot at the hip
  const legs = [];
  for (const sx of [-1, 1]) {
    const leg = new THREE.Group(); leg.position.set(sx * 0.1, 0.76, 0);
    leg.add(flat(limb(0, 0, 0.012 * sx, -0.62, 0.052, 0.042), C.jeans, 0.0, 0.016, 3 + sx));
    leg.add(flat(circlePts(0.035 * sx, -0.7, 0.105, 0.058, 18), C.boot, 0.006, 0.016, 5 + sx));
    leg.add(flat(limb(0.012 * sx, -0.58, 0.012 * sx, -0.68, 0.058, 0.058), C.boot, 0.008, 0.0, 7 + sx));
    body.add(leg); legs.push(leg);
  }
  // ---- torso: shirt, jeans top, belt, vest, pockets, scarf
  const torso = [];
  for (let i = 0; i <= 20; i++) { const a = Math.PI * 2 * i / 20; const y = 0.98 + Math.sin(a) * 0.29; torso.push([Math.cos(a) * (0.2 + 0.07 * (1 - (y - 0.69) / 0.58)), y]); }
  body.add(flat(torso, C.shirt, 0.01, 0.022, 11));
  body.add(flat([[-0.262, 0.7], [0.262, 0.7], [0.25, 0.84], [-0.25, 0.84]], C.jeans, 0.014, 0.0, 12));
  body.add(flat([[-0.255, 0.82], [0.255, 0.82], [0.25, 0.88], [-0.25, 0.88]], C.belt, 0.02, 0.006, 13));
  body.add(flat([[-0.04, 0.815], [0.04, 0.815], [0.04, 0.89], [-0.04, 0.89]], C.gold, 0.024, 0.008, 14));
  for (const sx of [-1, 1]) {
    const p = [[0.03, 0.88], [0.27, 0.88], [0.255, 1.13], [0.21, 1.25], [0.1, 1.27], [0.04, 1.2]].map(([x, y]) => [x * sx, y]);
    body.add(flat(p, C.vest, 0.022, 0.014, 15 + sx));
    body.add(flat([[0.1, 0.94], [0.2, 0.94], [0.2, 1.03], [0.1, 1.03]].map(([x, y]) => [x * sx, y]), C.vest2, 0.026, 0.006, 17 + sx));
  }
  body.add(flat([[-0.14, 1.27], [0.14, 1.27], [0.05, 1.12], [0, 1.06], [-0.05, 1.12]], C.scarf, 0.034, 0.012, 19));
  body.add(flat(circlePts(0, 1.12, 0.05, 0.045, 12), C.scarf, 0.038, 0.01, 20));
  // ---- arms (+ hand tool)
  const arms = [];
  for (const sx of [-1, 1]) {
    const arm = new THREE.Group(); arm.position.set(sx * 0.23, 1.2, 0.045);
    arm.add(flat(limb(0, 0, sx * 0.075, -0.38, 0.052, 0.042), C.sleeve, 0, 0.014, 21 + sx));
    arm.add(flat(circlePts(sx * 0.085, -0.44, 0.055, 0.055, 14), C.skin, 0.004, 0.012, 23 + sx));
    arm.add(flat(circlePts(0, 0.02, 0.075, 0.075, 12), C.vest, 0.006, 0.012, 25 + sx));
    body.add(arm); arms.push(arm);
  }
  const [armL, armR] = arms;
  const tool = new THREE.Group(); tool.position.set(0.085, -0.44, 0.03); armR.add(tool);
  const hoe = new THREE.Group();
  hoe.add(flat(limb(0, 0.38, 0, -0.78, 0.022, 0.022), '#8a5a33', 0.0, 0.01, 31));
  hoe.add(flat([[-0.03, -0.72], [0.24, -0.66], [0.26, -0.86], [-0.03, -0.84]], '#8d949b', 0.004, 0.012, 32));
  const sprout = new THREE.Group();
  sprout.add(flat(limb(0, 0.0, 0, 0.16, 0.012, 0.012), '#4c8a2e', 0, 0.006, 33));
  sprout.add(flat(circlePts(-0.07, 0.2, 0.08, 0.04, 10), '#6dbb3c', 0.004, 0.008, 34), flat(circlePts(0.07, 0.22, 0.08, 0.04, 10), '#7fd04a', 0.004, 0.008, 35));
  sprout.add(flat(circlePts(0, 0.0, 0.07, 0.05, 10), '#6a4428', 0.002, 0.006, 36));
  tool.add(hoe, sprout);
  // ---- head
  const head = new THREE.Group(); head.position.set(0, 1.58, 0.05); body.add(head);
  head.add(flat(circlePts(0, 0.03, 0.385, 0.37, 30), C.hair, -0.03, 0.02, 40));                 // hair behind
  for (const sx of [-1, 1]) head.add(flat(circlePts(sx * 0.335, -0.03, 0.05, 0.065, 10), C.skin, -0.01, 0.012, 41 + sx));
  head.add(flat(circlePts(0, 0, 0.34, 0.32, 36), C.skin, 0, 0.024, 43));
  for (const sx of [-1, 1]) head.add(flat(circlePts(sx * 0.2, -0.1, 0.062, 0.04, 12), C.blush, 0.012, 0.0, 44 + sx));
  const fringe = [[-0.345, 0.02], [-0.37, 0.2], [-0.27, 0.34], [-0.08, 0.41], [0.14, 0.41], [0.3, 0.32], [0.375, 0.14], [0.35, -0.04], [0.3, 0.1], [0.22, 0.17], [0.16, 0.07], [0.08, 0.2], [-0.02, 0.1], [-0.1, 0.21], [-0.18, 0.1], [-0.25, 0.17], [-0.3, 0.07]];
  head.add(flat(fringe, C.hair, 0.06, 0.014, 46));
  head.add(flat([[-0.06, 0.38], [0.1, 0.55], [0.22, 0.37]], C.hair, 0.058, 0.012, 47));
  head.add(flat([[-0.12, 0.34], [0.12, 0.38], [0.2, 0.3], [0.0, 0.27]], C.hair2, 0.066, 0.0, 48));
  const eyes = [], pupils = [], brows = [];
  for (const sx of [-1, 1]) {
    const e = new THREE.Group(); e.position.set(sx * 0.115, -0.02, 0.03);
    e.add(flat(circlePts(0, 0, 0.078, 0.088, 18), C.white, 0, 0.012, 50 + sx));
    const pu = new THREE.Group(); pu.position.z = 0.008;
    pu.add(flat(circlePts(0, -0.004, 0.047, 0.062, 16), INK, 0, 0.0, 52 + sx));
    pu.add(flat(circlePts(0.016, 0.026, 0.015, 0.015, 8), C.white, 0.006, 0.0, 54 + sx));
    e.add(pu); head.add(e); eyes.push(e); pupils.push(pu);
    const b = new THREE.Group(); b.position.set(sx * 0.115, 0.115, 0.07);
    const bm = stick(-0.075, 0, 0.075, 0, 0.014, 0.014); b.add(bm); head.add(b); brows.push(b);
  }
  const smile = new THREE.Group(); smile.position.z = 0.04;
  { const sp = circlePts(0, -0.1, 0.075, 0.05, 12, Math.PI * 1.12, Math.PI * 1.88); for (let i = 0; i < sp.length - 1; i++) smile.add(stick(sp[i][0], sp[i][1], sp[i + 1][0], sp[i + 1][1], 0.011, 0.011)); }
  const mouth = new THREE.Group(); mouth.position.set(0, -0.15, 0.045);
  mouth.add(flat(circlePts(0, 0, 0.06, 0.055, 16), '#561c1f', 0, 0.01, 60));
  mouth.add(flat(circlePts(0, -0.03, 0.035, 0.022, 10), '#e66f70', 0.004, 0.0, 61));
  head.add(smile, mouth);
  // ---- soft shadow
  const blob = new THREE.Mesh(new THREE.CircleGeometry(0.42, 24), new THREE.MeshBasicMaterial({color: '#000', transparent: true, opacity: 0.26, depthWrite: false}));
  blob.rotation.x = -Math.PI / 2; blob.position.y = 0.03; blob.scale.y = 0.55; root.add(blob);
  root.scale.setScalar(scale);

  const hoeA = [T('cangkul', 0), T('cangkul', 1)], hoeB = [T('parit', 0), T('parit', 1)], spr = [T('tanam', 0), T('tanam', 1)];
  root.userData.update = (t, camPos, st) => {
    root.position.set(st.x, st.y, st.z);
    const walking = st.speed > 0.25, ph = st.dist / 1.1 * Math.PI;
    const hop = walking ? Math.abs(Math.sin(ph)) : 0, sg = Math.sin(ph);
    let by = hop * 0.17 + (walking ? 0 : Math.abs(Math.sin(t * 2.3)) * 0.012);
    let spread = walking ? 0.1 + 0.2 * hop : 0.05, liftL = 0, liftR = 0, crouch = 0;
    if (walking) { liftL = Math.max(0, sg) * 0.3; liftR = Math.max(0, -sg) * 0.3; }
    let aL = -0.12 + Math.sin(t * 1.7) * 0.05, aR = 0.12 - Math.sin(t * 1.5 + 1) * 0.05;
    if (walking) { aL = -(0.2 + 0.4 * hop); aR = 0.2 + 0.4 * hop; }
    const act = st.action;
    if (act === 'present') { aL = -1.3 + Math.sin(t * 1.9) * 0.06; aR = 1.3 - Math.sin(t * 1.7) * 0.06; }
    else if (act === 'cheer') { aL = -2.55 + Math.sin(t * 8) * 0.22; aR = 2.55 - Math.sin(t * 8 + 1) * 0.22; by += 0.03 + Math.abs(Math.sin(t * 5)) * 0.05; }
    else if (act === 'wave') { aR = 2.5 + Math.sin(t * 10) * 0.38; aL = -0.15; }
    else if (act === 'dig') {
      const d = (t * 0.95) % 1, up = d < 0.7 ? sstep(d / 0.7) : 1 - sstep((d - 0.7) / 0.1);
      aR = 0.35 + 1.95 * up; aL = -0.2 - 0.5 * up; by -= (1 - up) * 0.04; crouch = 0.1 * (1 - up);
    } else if (act === 'plant') {
      crouch = 0.28; aR = 0.75 + Math.sin(t * 6) * 0.2; aL = -0.45; spread = 0.42;
    }
    body.position.y = by - crouch * 0.6;
    body.scale.y = 1 + (walking ? 0.05 * (hop - 0.5) : 0) - crouch * 0.1;
    legs[0].rotation.z = -(spread + liftL * 0.6); legs[1].rotation.z = spread + liftR * 0.6;
    legs[0].scale.y = (1 - liftL * 0.35) * (1 - crouch * 0.7); legs[1].scale.y = (1 - liftR * 0.35) * (1 - crouch * 0.7);
    armL.rotation.z = aL; armR.rotation.z = aR;
    head.rotation.z = Math.sin(t * 1.3) * 0.05 + (walking ? Math.sin(ph) * 0.05 : 0);
    // tool
    const useHoe = (t >= hoeA[0] && t <= hoeA[1]) || (t >= hoeB[0] && t <= hoeB[1]), useSpr = t >= spr[0] && t <= spr[1] && act === 'plant';
    hoe.visible = useHoe; sprout.visible = useSpr;
    // face
    const M = MOODS[st.mood] || MOODS.happy;
    const blink = (t % 3.4) > 3.28 ? 0.12 : 1;
    for (let i = 0; i < 2; i++) {
      eyes[i].scale.set(M.eye, M.eye * blink, 1); pupils[i].position.x = Math.sin(t * 0.7) * 0.012;
      brows[i].rotation.z = (i === 0 ? -1 : 1) * M.brow; brows[i].position.y = 0.115 + M.lift;
    }
    const amp = st.talk ? (0.35 + 0.65 * Math.abs(Math.sin(t * 14))) * (0.55 + 0.45 * Math.abs(Math.sin(t * 5.1))) : 0;
    const open = Math.max(amp * 0.9, M.open * (st.talk ? 0.6 : 1));
    mouth.visible = open > 0.1; mouth.scale.set(0.8 + 0.3 * open, Math.max(0.05, open), 1);
    smile.visible = !mouth.visible && M.smile > 0.1; smile.scale.set(0.7 + 0.5 * M.smile, 0.5 + M.smile, 1);
    // turn toward the camera
    let yaw = Math.atan2(camPos.x - st.x, camPos.z - st.z);
    body.rotation.y = Math.max(-1.4, Math.min(1.4, yaw));
    blob.scale.set(1 - hop * 0.25, 0.55 * (1 - hop * 0.25), 1);
  };
  return root;
}
