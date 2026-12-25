// Landmark models for the India map. Fronts face +z, like those in landmarks.js.
import * as THREE from 'three';
import { Kit, bright, glow, paint, paintTwoSided, stone } from './kit.js';
import { banner } from './landmarks.js';

const MARBLE = '#fffaf0', SHADE = '#dccfbd', RED = '#d9694a', RED2 = '#a8432f', PINK = '#f08c78', PINK2 = '#e0705f', CREAM = '#fff0d2';
const SAND = '#f0c987', SAND2 = '#c08a4d', DARK = '#4a2f2a', GOLD = '#f7c12f', TEAL = '#1f9aa0', MARIGOLD = '#ff9a1f', GREY = '#c9b9a2';

const lathe = (points, seg = 20) => new THREE.LatheGeometry(new THREE.SplineCurve(points.map((p) => new THREE.Vector2(...p))).getPoints(14), seg);
/** Onion dome with a gold finial, sitting on its base. */
export function onion(k, r, color, p, { low = SHADE, seg = 20 } = {}) {
  k.group({ p }, () => {
    k.add(lathe([[r * 0.86, 0], [r * 1.05, r * 0.42], [r * 0.98, r * 0.95], [r * 0.55, r * 1.5], [r * 0.12, r * 1.86], [0, r * 2]], seg), color, { low });
    k.cyl(r * 0.03, r * 0.07, r * 0.55, GOLD, { p: [0, r * 1.92, 0], seg: 6 }).ball(r * 0.1, GOLD, { p: [0, r * 2.12, 0], seg: 6, rows: 5 });
  });
}
/** Small domed pavilion on four posts. */
function chhatri(k, s, color, p, dome = color, low = SHADE) {
  k.group({ p, s }, () => {
    k.box(2.6, 0.3, 2.6, color, { low });
    for (const x of [-1, 1]) for (const z of [-1, 1]) k.box(0.3, 1.8, 0.3, color, { p: [x, 0.3, z], low });
    k.box(3.2, 0.3, 3.2, color, { p: [0, 2.1, 0], low });
    onion(k, 1.15, dome, [0, 2.4, 0], { low, seg: 10 });
  });
}
/** A pointed arch, flat, for doors and windows. */
export function arch(k, w, h, color, p, r = [0, 0, 0], depth = 0.25) {
  const s = new THREE.Shape(), a = w / 2;
  s.moveTo(-a, 0); s.lineTo(-a, h * 0.58); s.quadraticCurveTo(-a, h * 0.84, 0, h); s.quadraticCurveTo(a, h * 0.84, a, h * 0.58); s.lineTo(a, 0);
  k.add(new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 5 }), color, { p, r, low: color });
}
const faces = (k, n, fn) => { for (let i = 0; i < n; i++) k.group({ r: [0, (i * Math.PI * 2) / n, 0] }, () => fn(i)); };
const done = (k, material = paint, shadow = true) => { const g = new THREE.Group(); g.add(k.mesh(material, shadow)); return g; };

function garland(k, x0, x1, y, drop, z, colors = [MARIGOLD, '#ffd02e']) {
  const n = Math.round(Math.abs(x1 - x0) / 0.95);
  for (let i = 0; i <= n; i++) { const u = i / n; k.ball(0.5, colors[i % colors.length], { p: [x0 + (x1 - x0) * u, y - Math.sin(u * Math.PI) * drop, z], seg: 6, rows: 4 }); }
}
function toran({ text, checkered }) {
  const k = new Kit();
  for (const x of [-14, 14]) {
    k.box(5.4, 2.2, 5.4, CREAM, { p: [x, -1, 0], low: SAND2 }).box(3.8, 15, 3.8, PINK, { p: [x, 1, 0], low: PINK2 });
    for (const y of [3, 8.4]) arch(k, 2.2, 4.2, CREAM, [x, y, 1.75]);
    for (const y of [2.4, 7.6, 13]) k.box(4.2, 0.5, 4.2, CREAM, { p: [x, y, 0] });
    k.box(5.2, 0.7, 5.2, CREAM, { p: [x, 16, 0] });
    chhatri(k, 1.6, CREAM, [x, 16.7, 0], MARIGOLD, '#e0791c');
  }
  garland(k, -11.6, 0, 11.8, 1.6, 1.9); garland(k, 0, 11.6, 11.8, 1.6, 1.9);
  const g = done(k);
  banner(g, text, checkered, '#e8472f');
  return g;
}
function indiaGate() {
  const k = new Kit(), g = new THREE.Group(), C = '#f2d3a0', L = '#c99a63';
  for (const x of [-1, 1]) {
    k.box(12, 33, 15, C, { p: [x * 19, -1, 0], low: L }).box(13, 3, 16, C, { p: [x * 19, -1, 0], low: L });
    arch(k, 6, 13, '#a9794c', [x * 19, 2, 7.45]); arch(k, 6, 13, '#a9794c', [x * 19, 2, -7.7]);
    k.box(12.8, 1.4, 15.8, C, { p: [x * 19, 20, 0] });
  }
  // The great arch over the road.
  const s = new THREE.Shape();
  s.moveTo(-13.2, 19); s.absarc(0, 19, 13, Math.PI, 0, true); s.lineTo(13.2, 19); s.lineTo(13.2, 34); s.lineTo(-13.2, 34); s.lineTo(-13.2, 19);
  k.add(new THREE.ExtrudeGeometry(s, { depth: 15, bevelEnabled: false, curveSegments: 16 }), C, { p: [0, -1, -7.5], low: L });
  k.box(53, 2, 18, C, { p: [0, 32, 0], low: L }).box(44, 5, 14, C, { p: [0, 34, 0], low: L }).box(34, 3, 11, C, { p: [0, 39, 0], low: L }).box(24, 2, 8, C, { p: [0, 42, 0], low: L });
  g.add(k.mesh(stone(1.7, 0.1)));
  const d = new Kit();
  d.add(new THREE.PlaneGeometry(14, 3.4), '#8d5d38', { p: [0, 36.6, 7.06], low: '#8d5d38' });
  d.group({ p: [0, 36.6, 7.2] }, () => { for (const x of [-1, 1]) d.ball(0.8, GOLD, { p: [x * 8.6, 0, 0], s: [1, 1, 0.3] }); });
  for (const x of [-1, 1]) for (let i = 0; i < 3; i++) d.box(5, 0.1, 2.1, ['#ff9b36', '#ffffff', '#2f9a4a'][i], { p: [x * 30, 24 - i * 1.4, 0], r: [Math.PI / 2, 0, 0] });
  for (const x of [-30, 30]) d.cyl(0.2, 0.3, 27, '#e9e2d5', { p: [x - 2.5, -1, 0], seg: 6 });
  g.add(d.mesh(paintTwoSided));
  return g;
}
function qutub() {
  const k = new Kit(), g = new THREE.Group();
  const tiers = [[7, 5.6, 22], [5.4, 4.5, 14], [4.3, 3.6, 11], [3.4, 2.9, 8], [2.7, 2, 8]];
  let y = -1;
  tiers.forEach(([a, b, h], t) => {
    const c = t < 3 ? RED : t === 3 ? '#f4e3cb' : '#e8a184', low = t < 3 ? RED2 : SAND2;
    k.cyl(b, a, h, c, { p: [0, y, 0], seg: 20, low });
    // Fluted ribs, as on the real tower.
    for (let i = 0; i < 16; i++) k.group({ r: [0, (i * Math.PI) / 8, 0] }, () => k.add(new THREE.CylinderGeometry(b * 0.16, a * 0.16, h, 5, 1), c, { p: [0, y + h / 2, (a + b) / 2], r: [-(a - b) / h, 0, 0], low }));
    y += h;
    k.cyl(b * 1.4, b * 1.05, 1, CREAM, { p: [0, y - 0.8, 0], seg: 20 }).cyl(b * 1.4, b * 1.4, 0.7, RED, { p: [0, y + 0.2, 0], seg: 20 });
  });
  k.cyl(1.2, 1.6, 1.6, CREAM, { p: [0, y, 0] });
  k.cyl(10, 11, 1.6, SAND, { p: [0, -1, 0], seg: 20, low: SAND2 });
  for (let i = 0; i < 4; i++) { // Ruined arcade beside it
    k.box(2.2, 10 - (i % 2) * 2, 2.6, RED, { p: [-14 - i * 6, -1, 4], low: RED2 });
    if (i < 3) k.box(6.4, 1.8, 2.8, RED, { p: [-17 - i * 6, 7, 4], low: RED2 });
  }
  g.add(k.mesh(stone(1.4, 0.12))); return g;
}
function hawaMahal() {
  const k = new Kit();
  const rows = [[60, 9], [60, 8], [50, 8], [34, 7.5], [20, 7]];
  let y = -1;
  rows.forEach(([w, h], r) => {
    k.box(w, h, 12 - r, PINK, { p: [0, y, -r * 0.6], low: PINK2 }).box(w + 1.2, 0.6, 13 - r, CREAM, { p: [0, y + h - 0.3, -r * 0.6] });
    const n = Math.round(w / 6.6);
    for (let i = 0; i < n; i++) {
      const x = (i - (n - 1) / 2) * 6.6;
      // Bay windows, each with little openings and a curved roof.
      k.cyl(2.5, 2.5, h - 2.6, '#f7a08b', { p: [x, y + 0.7, 5.6 - r * 1.1], seg: 8, low: PINK2 });
      for (const a of [-0.78, 0, 0.78]) arch(k, 1.05, h * 0.42, r % 2 ? '#8b3b3c' : DARK, [x + Math.sin(a) * 2.3, y + 1.8, 5.6 - r * 1.1 + Math.cos(a) * 2.3], [0, a, 0]);
      k.cyl(2.8, 2.8, 0.35, CREAM, { p: [x, y + 1.1, 5.6 - r * 1.1], seg: 8 });
      k.ball(2.75, '#f59a80', { p: [x, y + h - 2, 5.6 - r * 1.1], s: [1, 0.72, 1], seg: 10, rows: 6, low: PINK2 });
      k.cyl(0.05, 0.2, 1.2, GOLD, { p: [x, y + h - 0.2, 5.6 - r * 1.1], seg: 5 });
    }
    y += h;
  });
  for (const x of [-1, 0, 1]) chhatri(k, 1.3, CREAM, [x * 7, y, -2], PINK, PINK2);
  arch(k, 6, 8, CREAM, [0, 0, 8.4]); arch(k, 4.4, 6.6, DARK, [0, 0, 8.6]);
  return done(k, bright);
}
function amberFort() {
  const k = new Kit(), g = new THREE.Group(), C = '#f5cd84', L = '#c48b48';
  k.box(74, 16, 40, C, { p: [0, -9, -4], taper: 0.95, low: L }).box(64, 15, 26, C, { p: [0, 6, -8], low: L }).box(34, 11, 18, C, { p: [4, 20, -10], low: L });
  for (const [x, z, h, r] of [[-37, 14, 22, 5], [37, 14, 22, 5], [-14, 16, 17, 4], [16, 16, 17, 4], [-32, 4, 29, 4], [33, 4, 29, 4]]) {
    k.cyl(r, r * 1.15, h, C, { p: [x, -7, z], seg: 12, low: L }).cyl(r * 1.12, r * 1.02, 1.6, CREAM, { p: [x, h - 8, z], seg: 12 });
    chhatri(k, r * 0.55, CREAM, [x, h - 6.5, z], C, L);
  }
  for (let i = 0; i < 34; i++) k.box(1.2, 1.6, 1, C, { p: [-34 + i * 2.06, 7, 15], low: L });
  g.add(k.mesh(stone(1.8, 0.09)));
  const d = new Kit();
  for (let i = 0; i < 9; i++) if (i !== 4) arch(d, 3.6, 7, '#8a5630', [-26 + i * 6.5, 9, 5.05]);
  arch(d, 11, 14, CREAM, [0, 6, 5.1], [0, 0, 0], 1.2); arch(d, 7, 11, DARK, [0, 6, 6.4]);
  for (let i = 0; i < 5; i++) arch(d, 3.4, 6, i % 2 ? '#8a5630' : TEAL, [-8 + i * 6, 22, -0.9]);
  arch(d, 6, 9, DARK, [0, -6, 16.2]);
  for (const x of [-10, 4, 18]) chhatri(d, 1.8, CREAM, [x, 31, -6], C, L);
  for (const x of [-26, 26]) chhatri(d, 1.9, CREAM, [x, 21, -2], C, L);
  g.add(d.mesh(paint)); return g;
}
function ghats() {
  const k = new Kit(), g = new THREE.Group(), cols = ['#f4b25e', '#e98a6a', '#f7d9a0', '#d9715a', '#f2c46e', '#e8a0a0', '#fbe8c4'];
  for (let i = 0; i < 9; i++) k.box(118, 1.2, 3.2, i % 2 ? '#e9c48c' : '#d9ab6e', { p: [0, -3.4 + i * 1.2, 22 - i * 2.9], low: SAND2 });
  k.box(120, 12, 26, SAND, { p: [0, -4, -14], low: SAND2 });
  for (let i = 0; i < 11; i++) {
    const w = 9 + (i % 3) * 1.6, h = 13 + ((i * 7) % 5) * 2.6, x = -53 + i * 10.6;
    k.box(w, h, 12, cols[i % 7], { p: [x, 8, -13], low: SAND2 }).box(w + 0.6, 0.7, 12.6, CREAM, { p: [x, 8 + h, -13] });
    for (let r = 0; r < 3; r++) for (const o of [-1, 0, 1]) arch(k, 1.5, 2.6, r ? TEAL : DARK, [x + o * 2.8, 9.4 + r * 4, -7]);
    if (i % 3 === 1) k.group({ p: [x, 8 + h, -13] }, () => shikhara(k, 3.6, 13, i % 2 ? '#fff2da' : '#e8683f'));
  }
  // Leaf parasols and people-sized lamps on the steps.
  for (let i = 0; i < 9; i++) { const x = -48 + i * 12; k.cyl(0.12, 0.12, 4, '#8a5233', { p: [x, 1, 12 - (i % 3) * 3], seg: 5 }).add(new THREE.ConeGeometry(2.7, 1.1, 10), [MARIGOLD, '#e8472f', '#ffe08a'][i % 3], { p: [x, 5.2, 12 - (i % 3) * 3] }); }
  g.add(k.mesh(paint));
  const boats = [];
  for (let i = 0; i < 4; i++) {
    const b = new Kit();
    b.add(new THREE.SphereGeometry(1, 12, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), ['#3f8fc4', '#e8683f', '#4aa564', '#f2b32f'][i], { s: [1.5, 1.4, 5.2], p: [0, 1.3, 0], low: DARK });
    b.add(new THREE.CylinderGeometry(1, 1, 0.1, 12), '#e5bd84', { s: [1.45, 1, 5.1], p: [0, 1.15, 0] });
    b.round(0.8, 1.4, 0.6, 0.25, '#fff', { p: [0, 1.8, 3] }).ball(0.42, '#7a4a32', { p: [0, 2.8, 3], seg: 8, rows: 6 });
    const m = b.mesh(paint); m.scale.setScalar(1.4); m.rotation.y = 1.3 + i * 0.4; m.position.set(-42 + i * 27, -2.6, 38 + (i % 2) * 14); g.add(m); boats.push(m);
  }
  const lamps = new Kit();
  for (let i = 0; i < 26; i++) lamps.ball(0.42, '#ffd45a', { p: [-52 + i * 4.2, 0.2 + (i % 4) * 1.2, 21 - (i % 4) * 2.9], seg: 6, rows: 4, low: '#ff8a2b' });
  g.add(lamps.mesh(glow, false));
  g.userData.update = (t) => boats.forEach((b, i) => { b.position.y = -2.9 + Math.sin(t + i) * 0.15; b.rotation.z = Math.sin(t * 0.8 + i) * 0.05; });
  return g;
}
/** Curved temple spire. */
function shikhara(k, r, h, color) {
  k.add(lathe([[r, 0], [r * 0.96, h * 0.3], [r * 0.72, h * 0.65], [r * 0.32, h * 0.92], [r * 0.2, h]], 8), color, { low: SAND2 });
  k.cyl(r * 0.42, r * 0.42, h * 0.07, GOLD, { p: [0, h * 0.97, 0], seg: 10 }).cyl(0.05, 0.25, h * 0.16, GOLD, { p: [0, h * 1.03, 0], seg: 5 });
}
function goldenTemple() {
  const k = new Kit(), G1 = '#ffe15c', G2 = '#f3b52c';
  // Marble island and causeway in the middle of the pool.
  k.box(25, 3.2, 25, MARBLE, { p: [0, -2.4, 0], low: SHADE }).box(7, 2.6, 36, MARBLE, { p: [0, -2.2, 26], low: SHADE });
  for (let i = 0; i < 7; i++) for (const x of [-3, 3]) k.cyl(0.18, 0.22, 2.6, G1, { p: [x, 0.4, 14 + i * 4.8], seg: 6 }).ball(0.5, '#fff3c4', { p: [x, 3.2, 14 + i * 4.8], seg: 7, rows: 5 });
  k.box(17, 6, 17, MARBLE, { p: [0, 0.6, 0], low: SHADE }).box(17.6, 7, 17.6, G1, { p: [0, 6.4, 0], low: G2 }).box(18.6, 0.7, 18.6, '#ffe07a', { p: [0, 13.2, 0] });
  faces(k, 4, () => {
    arch(k, 4, 5.2, G1, [0, 0.8, 8.5]); arch(k, 2.8, 4.2, DARK, [0, 0.8, 8.7]);
    for (const x of [-6, 6]) arch(k, 2, 3.8, '#e6c98f', [x, 1.4, 8.5]);
    for (let i = -3; i <= 3; i++) arch(k, 1.5, 3.6, '#a8640c', [i * 2.3, 8, 8.75]);
    for (let i = -2; i <= 2; i++) onion(k, 0.7, G1, [i * 3, 13.9, 8.2], { low: G2, seg: 8 });
  });
  k.box(9, 4, 9, G1, { p: [0, 13.8, 0], low: G2 });
  onion(k, 4.4, G1, [0, 17.8, 0], { low: G2, seg: 22 });
  for (const x of [-7.6, 7.6]) for (const z of [-7.6, 7.6]) chhatri(k, 1.25, G1, [x, 13.9, z], G1, G2);
  return done(k, bright);
}
function tajMahal() {
  const k = new Kit(), g = new THREE.Group(), M = MARBLE, RECESS = '#c9bcae';
  k.box(112, 3, 80, '#dd8a68', { p: [0, -2, 0], low: RED2 }).box(88, 6, 72, M, { p: [0, 0, 0], low: SHADE });
  // Main building: an octagon with a great arch on each side.
  const oct = new THREE.CylinderGeometry(27.5, 27.5, 24, 8).rotateY(Math.PI / 8);
  k.add(oct, M, { p: [0, 18, 0], flat: true, low: SHADE });
  faces(k, 4, () => {
    k.box(21, 29, 4, M, { p: [0, 6, 24.4], low: SHADE });
    arch(k, 13.6, 23, '#e9dfd1', [0, 6, 26.3]); arch(k, 11.6, 21, RECESS, [0, 6, 26.6]); arch(k, 4.6, 9, '#6d5c58', [0, 6, 26.9]);
    k.box(21.6, 0.8, 4.4, GOLD, { p: [0, 34.6, 24.4], low: '#d9a63a' });
    for (const x of [-10, 10]) k.cyl(0.6, 0.6, 33, M, { p: [x, 6, 26.4], seg: 6 }).ball(0.9, GOLD, { p: [x, 39.4, 26.4], seg: 6, rows: 5 });
  });
  k.group({ r: [0, Math.PI / 4, 0] }, () => faces(k, 4, () => { for (const y of [7, 18.4]) { arch(k, 8, 9.6, '#e9dfd1', [0, y, 25.3]); arch(k, 6.4, 8.4, RECESS, [0, y, 25.6]); } }));
  k.cyl(11.5, 12, 8, M, { p: [0, 30, 0], seg: 24, low: SHADE }).cyl(11.9, 11.9, 0.9, '#e6c98f', { p: [0, 36.6, 0], seg: 24 });
  onion(k, 12.6, M, [0, 38, 0], { seg: 28 });
  for (const x of [-15.5, 15.5]) for (const z of [-15.5, 15.5]) chhatri(k, 3, M, [x, 30, z]);
  for (const x of [-41, 41]) for (const z of [-33, 33]) {
    k.cyl(1.9, 2.7, 40, M, { p: [x, 5, z], seg: 12, low: SHADE });
    for (const y of [17, 30, 43]) k.cyl(3, 2.2, 1, M, { p: [x, y, z], seg: 12 });
    chhatri(k, 1.35, M, [x, 44.6, z]);
  }
  for (let i = 0; i < 4; i++) k.box(14, 1.5, 2, M, { p: [0, 0, 37 + i * 1.6], s: [1, 1 - i * 0.22, 1], low: SHADE });
  g.add(k.mesh(bright));
  // Long pool and cypress garden leading up to it.
  const d = new Kit();
  d.box(13, 0.7, 84, M, { p: [0, -0.4, 90], low: SHADE }).box(10, 0.9, 81, '#48b5d6', { p: [0, -0.5, 90], low: '#48b5d6' });
  for (const x of [-1, 1]) {
    d.box(5, 0.5, 84, '#f0c9a4', { p: [x * 10, -0.4, 90] }).box(18, 0.4, 84, '#78bb45', { p: [x * 23, -0.4, 90], low: '#4f8f35' });
    for (let i = 0; i < 10; i++) d.add(new THREE.ConeGeometry(1.7, 9, 7), '#3f8f4a', { p: [x * 15, 4.4, 54 + i * 8.2], low: '#23603a' });
    for (let i = 0; i < 16; i++) d.ball(0.9, ['#ff5d7e', '#ffc93c', '#fff'][i % 3], { p: [x * 30.5, 0.5, 52 + i * 5], seg: 6, rows: 4 });
  }
  g.add(d.mesh(paint));
  return g;
}
function gatewayOfIndia() {
  const k = new Kit(), g = new THREE.Group(), C = '#ecc27f', L = '#b98246';
  k.box(56, 4, 32, GREY, { p: [0, -3.4, 0], low: '#94836c' });
  for (const x of [-1, 1]) {
    k.box(7, 25, 14, C, { p: [x * 9.8, 0.4, 0], low: L }).box(10, 18, 13, C, { p: [x * 18, 0.4, 0], low: L });
    k.box(11, 1.2, 14, CREAM, { p: [x * 18, 18, 0], low: L });
  }
  const s = new THREE.Shape();
  s.moveTo(-6.4, 13); s.quadraticCurveTo(-6, 18.6, 0, 21.4); s.quadraticCurveTo(6, 18.6, 6.4, 13); s.lineTo(6.4, 26); s.lineTo(-6.4, 26); s.lineTo(-6.4, 13);
  k.add(new THREE.ExtrudeGeometry(s, { depth: 14, bevelEnabled: false }), C, { p: [0, -0.4, -7], low: L });
  k.box(28, 1.4, 15.4, CREAM, { p: [0, 25.4, 0], low: L }).box(26, 3, 13, C, { p: [0, 26.8, 0], low: L });
  for (const x of [-13.2, 13.2]) for (const z of [-7, 7]) { k.cyl(1.7, 2, 29, C, { p: [x, 0.4, z], seg: 8, low: L }).cyl(2.1, 1.8, 1, CREAM, { p: [x, 29.4, z], seg: 8 }); onion(k, 1.7, C, [x, 30.4, z], { low: L, seg: 10 }); }
  k.cyl(7.5, 7.5, 2.4, C, { p: [0, 29.8, 0], seg: 20, low: L }); k.ball(7.2, C, { p: [0, 32, 0], s: [1, 0.55, 1], low: L });
  g.add(k.mesh(stone(1.5, 0.11)));
  const d = new Kit();
  for (const x of [-18, 18]) { arch(d, 6, 13, '#8f6236', [x, 1, 6.6]); arch(d, 4, 10, DARK, [x, 1, 6.8]); }
  for (let i = -3; i <= 3; i++) arch(d, 2, 2.4, '#8f6236', [i * 3, 27, 6.6]);
  for (let i = 0; i < 8; i++) d.ball(0.42, '#fff', { p: [-14 + i * 4, 1.2, 14.5], seg: 6, rows: 4 }); // pigeons
  g.add(d.mesh(paint));
  // Harbour ferries out on the sea behind.
  const boats = [[-34, -46, '#e8472f'], [32, -34, '#2f8fc4'], [66, -58, '#f2b32f']].map(([x, z, c], i) => {
    const b = new Kit();
    b.add(new THREE.SphereGeometry(1, 12, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), '#fff', { s: [2.6, 2.4, 7.5], p: [0, 2, 0], low: c });
    b.box(4, 2.6, 8, '#fdf3dc', { p: [0, 1.8, 0], low: c }).box(4.8, 0.5, 9.4, c, { p: [0, 4.6, 0] }).cyl(0.1, 0.1, 3, DARK, { p: [0, 5, -3], seg: 5 }).box(1.8, 1, 0.1, MARIGOLD, { p: [1, 7, -3] });
    const m = b.mesh(paint); m.position.set(x, -2.4, z); m.rotation.y = 1.2 + i; g.add(m); return m;
  });
  g.userData.update = (t) => boats.forEach((b, i) => { b.position.y = -3 + Math.sin(t * 0.9 + i) * 0.2; b.rotation.z = Math.sin(t * 0.7 + i) * 0.05; });
  return g;
}
export function elephantInto(k, { rider = true } = {}) {
  const C = '#a3a1ad', L = '#74717f';
  k.ball(2.2, C, { p: [0, 4.2, 0.3], s: [0.86, 0.95, 1.3], seg: 14, low: L });
  k.ball(1.45, C, { p: [0, 5.2, -3], s: [0.95, 1.05, 0.95], seg: 12, low: L });
  let p = [0, 4.8, -4.1];
  for (let i = 0; i < 6; i++) { const n = [0, p[1] - 0.68, p[2] - 0.16 + i * 0.07 - (i > 3 ? 0.45 : 0)]; k.ball(0.6 - i * 0.06, C, { p, s: [1, 1.15, 1], seg: 8, rows: 6, low: L }); p = n; }
  for (const x of [-1, 1]) {
    k.ball(1.35, C, { p: [x * 1.65, 5.2, -2.5], s: [0.75, 1.1, 0.24], seg: 10, r: [0, x * -0.5, 0], low: L }).ball(0.85, '#f0a7b0', { p: [x * 1.72, 5.1, -2.68], s: [0.72, 1.1, 0.2], seg: 8, r: [0, x * -0.5, 0] });
    k.ball(0.15, '#221b1f', { p: [x * 0.75, 5.7, -4.15], seg: 6, rows: 4 });
    k.add(new THREE.ConeGeometry(0.2, 1.7, 7), '#fffbe8', { p: [x * 0.7, 4.1, -4.6], r: [-2.3, 0, 0] });
  }
  k.ball(0.9, '#e8327a', { p: [0, 6.2, -3.35], s: [1, 0.6, 0.9], seg: 10 }).ball(0.35, GOLD, { p: [0, 6.2, -4.15], seg: 6, rows: 4 });
  k.round(3.95, 2.6, 2.9, 0.4, '#e8327a', { p: [0, 4.9, 0.3], low: '#7b2fa0' }).round(4.02, 0.4, 3, 0.12, GOLD, { p: [0, 3.9, 0.3] });
  if (rider) { for (const x of [-1, 1]) for (const z of [-0.8, 1.4]) k.cyl(0.09, 0.09, 2.4, GOLD, { p: [x, 6, z], seg: 5 }); k.round(2.5, 0.6, 2.8, 0.15, TEAL, { p: [0, 6.4, 0.3] }).add(new THREE.ConeGeometry(2.3, 1.4, 4).rotateY(Math.PI / 4), MARIGOLD, { p: [0, 9, 0.3], low: '#e8472f' }); }
}
function stoneChariot() {
  const k = new Kit(), g = new THREE.Group(), C = '#e2b57c', L = '#9c6a3d';
  k.box(20, 1.6, 26, C, { p: [0, -1, 0], low: L }).box(12, 2.6, 15, C, { p: [0, 3.2, -1], low: L }).box(13, 0.8, 16, C, { p: [0, 5.8, -1], low: L });
  for (const x of [-1, 1]) for (const z of [-5.4, 3.4]) k.group({ p: [x * 6.7, 3.6, z], r: [0, 0, Math.PI / 2] }, () => {
    k.cyl(3, 3, 1.3, C, { centered: true, seg: 20, low: L }).cyl(2.35, 2.35, 1.4, '#b9854e', { centered: true, seg: 20 });
    for (let i = 0; i < 4; i++) k.box(4.7, 1.55, 0.35, C, { centered: true, r: [0, (i * Math.PI) / 4, 0] });
    k.cyl(0.75, 0.75, 1.8, C, { centered: true, seg: 10 });
  });
  for (const x of [-4.6, 0, 4.6]) for (const z of [-6.6, -1, 4.6]) if (x || z !== -1) k.box(1.1, 6, 1.1, C, { p: [x, 6.6, z], low: L });
  k.box(6.6, 5.8, 8, '#b9854e', { p: [0, 6.6, -1], low: L }).box(3, 4.6, 8.4, DARK, { p: [0, 6.6, -1] });
  k.box(14.6, 1, 17.4, C, { p: [0, 12.6, -1], low: L }).box(11, 1.2, 13, C, { p: [0, 13.6, -1], low: L });
  for (let i = 0; i < 4; i++) k.box(8.6 - i * 1.7, 1.7, 8.6 - i * 1.7, i % 2 ? '#d49a60' : '#e8a878', { p: [0, 14.8 + i * 1.7, -1], taper: 0.92, low: L });
  k.ball(1.7, '#e8a878', { p: [0, 22.4, -1], low: L }).cyl(0.05, 0.35, 1.8, C, { p: [0, 23.8, -1], seg: 6 });
  for (const x of [-2.6, 2.6]) k.group({ p: [x, 0.4, 9], r: [0, Math.PI, 0], s: 0.58 }, () => { const e = new Kit(); elephantInto(e, { rider: false }); k.add(e.geometry(), C, { low: L }); for (const a of [-1.1, 1.1]) for (const b of [-1.3, 1.9]) k.cyl(0.55, 0.65, 3.2, C, { p: [a, 0, b], seg: 7, low: L }); });
  g.add(k.mesh(stone(1.1, 0.1)));
  // Hampi's famous piles of boulders.
  const r = new Kit();
  for (const [x, z, s, y] of [[-34, -24, 11, 4], [-22, -34, 9, 3], [-29, -27, 7, 14], [32, -30, 12, 4], [24, -36, 8, 3], [31, -31, 7, 15], [2, -40, 10, 3]]) r.add(new THREE.IcosahedronGeometry(s, 1), '#d9a468', { p: [x, y, z], s: [1.15, 0.85, 1], r: [s, s * 2, 0], low: '#9a6236', flat: true });
  g.add(r.mesh(paint)); return g;
}
function gopuram(k, w, h, hue) {
  const cols = [['#2fa9a4', '#ff7a4d', '#ffd23f', '#5a7fd6'], ['#ff8aa0', '#3fb27f', '#ffc23a', '#8a62c9']][hue], n = 8;
  k.box(w, h * 0.17, w * 0.62, '#eab676', { p: [0, -1, 0], low: '#a5713f' });
  arch(k, w * 0.26, h * 0.14, DARK, [0, 0, w * 0.31]);
  for (let i = 0; i < n; i++) {
    const s = 1 - i * 0.088, y = h * 0.16 + i * h * 0.088, d = w * 0.6 * s, ww = w * 0.94 * s;
    k.box(ww, h * 0.09, d, cols[i % 4], { p: [0, y, 0], taper: 0.95, low: cols[(i + 1) % 4] }).box(ww * 1.05, h * 0.013, d * 1.06, '#fff0c8', { p: [0, y + h * 0.077, 0] });
    const m = 9 - i;
    for (let j = 0; j < m; j++) { // Rows of painted figures
      const x = (j - (m - 1) / 2) * (ww / m), c = cols[(i + j + 2) % 4];
      for (const z of [-1, 1]) k.box(ww / m * 0.42, h * 0.052, 0.8, c, { p: [x, y + h * 0.01, z * d * 0.5], taper: 0.7 }).ball(h * 0.012, '#f3c79a', { p: [x, y + h * 0.068, z * d * 0.5], seg: 5, rows: 4 });
    }
    arch(k, w * 0.12 * s, h * 0.066, DARK, [0, y + h * 0.006, d * 0.5 + 0.35]);
  }
  const y = h * 0.865;
  k.add(new THREE.CylinderGeometry(w * 0.09, w * 0.09, w * 0.36, 12).rotateZ(Math.PI / 2), cols[1], { p: [0, y + w * 0.05, 0], low: cols[3] });
  for (let i = -3; i <= 3; i++) k.cyl(0.05, w * 0.016, h * 0.06, GOLD, { p: [i * w * 0.05, y + w * 0.13, 0], seg: 5 });
}
function meenakshi() {
  const k = new Kit();
  k.group({ p: [-5, 0, 4] }, () => gopuram(k, 27, 54, 0));
  k.group({ p: [25, 0, -26] }, () => gopuram(k, 20, 42, 1)); k.group({ p: [-34, 0, -24] }, () => gopuram(k, 19, 38, 1));
  for (const x of [-1, 1]) for (let i = 0; i < 9; i++) k.box(2.9, 9, 2, i % 2 ? '#fff0d8' : '#e2564a', { p: [-5 + x * (15 + i * 2.9), -1, 4] });
  return done(k);
}
function teaHouse() {
  const k = new Kit(), g = new THREE.Group();
  k.box(15, 6, 9, '#fff4de', { p: [0, -1, 0], low: SHADE }).box(20, 0.5, 13, '#a86a42', { p: [0, -0.6, 2] });
  for (const z of [-1, 1]) k.box(19, 0.5, 8.6, '#cf5a3e', { p: [0, 6.6, z * 3], r: [z * 0.62, 0, 0], low: '#9c3b28' });
  for (const x of [-8.6, -3, 3, 8.6]) k.cyl(0.2, 0.2, 5.4, '#fff', { p: [x, -0.4, 7.6], seg: 6 });
  k.box(2, 3.8, 0.3, TEAL, { p: [0, 0, 4.5] }); for (const x of [-4.4, 4.4]) k.box(2.2, 2, 0.3, TEAL, { p: [x, 1.4, 4.5] });
  // Tea pickers with their baskets, among the bushes.
  [['#e8327a', -17, 11], ['#ffb42e', -12, 15], ['#3b8fd0', 15, 13], ['#7b57c2', 20, 9], ['#e8472f', -22, 6]].forEach(([c, x, z], i) => k.group({ p: [x, -0.4, z], r: [0, i, 0], s: 1.25 }, () => {
    k.cyl(0.42, 0.95, 2.5, c, { seg: 9 }).ball(0.5, '#8a5638', { p: [0, 3, 0], seg: 8, rows: 6 }).ball(0.56, c, { p: [0, 3.15, -0.12], s: [1, 0.9, 1], seg: 8, rows: 6 });
    k.cyl(0.75, 0.5, 1.4, '#c98d4e', { p: [0, 1.4, -0.9], seg: 9 }).ball(0.68, '#7cc24a', { p: [0, 2.8, -0.9], s: [1, 0.5, 1], seg: 8, rows: 5 });
  }));
  g.add(k.mesh(paint)); return g;
}
function houseboats() {
  const g = new THREE.Group(), boats = [];
  [[4, -26, 1.45, 1.25], [-50, -46, 1.9, 1.1], [52, -58, 0.9, 1.1]].forEach(([x, z, r, s], i) => {
    const k = new Kit(), W = '#e2b26a', W2 = '#a8743a';
    k.add(new THREE.SphereGeometry(1, 18, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), '#8a5233', { s: [4.4, 3, 17], p: [0, 2.4, 0], low: '#4d2c1d' });
    for (const e of [-1, 1]) k.add(new THREE.ConeGeometry(0.9, 6, 7), '#8a5233', { p: [0, 4.4, e * 16.6], r: [e * 0.7, 0, 0], low: '#4d2c1d' });
    k.box(6.6, 0.5, 23, '#d9a066', { p: [0, 2.2, 0] }).box(6.4, 3, 17, '#f3dba6', { p: [0, 2.6, 1], low: W2 });
    // Woven palm-leaf roof with its rolled edge.
    k.add(new THREE.CylinderGeometry(3.8, 3.8, 19, 14, 1, false, Math.PI / 2, Math.PI).rotateX(Math.PI / 2), W, { p: [0, 5.4, 1], s: [1, 0.85, 1], low: W2 });
    for (let j = 0; j < 7; j++) k.add(new THREE.TorusGeometry(3.85, 0.17, 5, 14, Math.PI), W2, { p: [0, 5.4, -8 + j * 3], s: [1, 0.86, 1] });
    for (const x2 of [-1, 1]) for (let j = 0; j < 5; j++) k.box(0.2, 1.7, 1.8, '#7a4a2a', { p: [x2 * 3.25, 3.5, -5 + j * 3] });
    k.round(0.9, 1.7, 0.7, 0.3, '#fff', { p: [0, 3.6, -11.5] }).ball(0.5, '#7a4a32', { p: [0, 5, -11.5], seg: 8, rows: 6 });
    const m = k.mesh(paintTwoSided); m.position.set(x, -2, z); m.rotation.y = r; m.scale.setScalar(s); g.add(m); boats.push(m);
  });
  const nets = new Kit(); // Fishing nets on long poles, by the shore
  for (const x of [-30, 34]) nets.group({ p: [x, -1, 4] }, () => {
    for (const a of [-1, 1]) for (const b of [-1, 1]) nets.add(new THREE.CylinderGeometry(0.12, 0.16, 15, 5), '#7a4a2a', { p: [a * 3.6, 9, -9 + b * 3.6], r: [b * 0.5, 0, -a * 0.5] });
    nets.add(new THREE.CylinderGeometry(0.2, 0.3, 19, 6), '#7a4a2a', { p: [0, 7.6, -3], r: [-0.65, 0, 0] });
    nets.add(new THREE.ConeGeometry(7.6, 3, 4, 1, true).rotateX(Math.PI).rotateY(Math.PI / 4), '#fff6dc', { p: [0, 2.6, -9] });
  });
  g.add(nets.mesh(paintTwoSided));
  g.userData.update = (t) => boats.forEach((b, i) => { b.position.y = -2 + Math.sin(t * 0.7 + i * 2) * 0.18; b.rotation.z = Math.sin(t * 0.6 + i) * 0.025; });
  return g;
}
function bazaar({ count = 6, colors = ['#f7a65a', '#f08c9c', '#7ecbc0', '#ffd873', '#b79be0', '#f7f0de'] }) {
  const k = new Kit(), awnings = ['#e8472f', '#1f9aa0', MARIGOLD, '#c23a80'];
  for (let i = 0; i < count; i++) k.group({ p: [(i - (count - 1) / 2) * 10.4, -1, (i % 2) * -4], r: [0, Math.sin(i * 5) * 0.12, 0] }, () => {
    const h = 9 + ((i * 5) % 4) * 1.4, c = colors[i % colors.length], a = awnings[i % 4];
    k.box(9.2, h, 8, c, { low: SAND2 }).box(9.8, 0.7, 8.6, '#fff4dc', { p: [0, h, 0] });
    for (const x of [-2.7, 0, 2.7]) { arch(k, 1.7, 2.8, '#fff4dc', [x, 5.7, 3.95]); arch(k, 1.2, 2.3, TEAL, [x, 5.8, 4.1]); }
    k.box(6.8, 3.6, 0.3, DARK, { p: [0, 0.8, 3.95] });
    for (let s = 0; s < 6; s++) k.box(1.4, 0.15, 3.2, s % 2 ? '#fff6e2' : a, { p: [-3.5 + s * 1.4, 4.7, 5.4], r: [0.3, 0, 0] });
    k.box(7, 1.5, 1.7, '#a9643a', { p: [0, 0.6, 5.8] });
    for (let f = 0; f < 7; f++) k.add(new THREE.ConeGeometry(0.52, 0.9, 8), ['#e8472f', '#ffc02e', '#6abf4b', '#c23a80'][(f + i) % 4], { p: [-2.9 + f * 0.95, 2.5, 5.8] }); // heaps of spices
    if (i % 3 === 0) chhatri(k, 1.2, '#fff4dc', [2, h + 0.7, 0], a, SAND2);
  });
  return done(k);
}
export const indiaBuilders = { toran, indiaGate, qutub, hawaMahal, amberFort, ghats, goldenTemple, tajMahal, gatewayOfIndia, stoneChariot, meenakshi, teaHouse, houseboats, bazaar };
