// Landmark models. Each builder returns an Object3D whose front faces +z.
import * as THREE from 'three';
import { Kit, glow, paint, paintTwoSided, stone } from './kit.js';

const S = '#f4d9a0', S2 = '#e6bd7c', S3 = '#c98f52', DARK = '#4a3226', BLUE = '#3b8fb0', RED = '#c9573a', GOLD = '#f7c63f', GREEN = '#4f9c7c';

const pyramidGeo = (r, h, rTop = 0) => new THREE.CylinderGeometry(rTop * Math.SQRT2, r * Math.SQRT2, h, 4, 1).rotateY(Math.PI / 4);

function pyramid({ size, height, cap = 0, color = '#f7dca2' }) {
  const k = new Kit();
  k.add(pyramidGeo(size, height), color, { p: [0, height / 2 - 1, 0], low: '#efc684', flat: true });
  k.box(size * 2.12, 5, size * 2.12, S2, { p: [0, -4, 0] });
  const g = new THREE.Group();
  g.add(k.mesh(stone(size / 22, 0.13, cap), false));
  const d = new Kit();
  // Entrance and tumbled blocks along the base.
  d.box(size * 0.13, size * 0.12, 5, S2, { p: [0, 0, size * 0.97] }).box(size * 0.06, size * 0.08, 5.4, DARK, { p: [0, 0, size * 0.97] });
  for (let i = 0; i < 14; i++) {
    const a = i * 2.4, e = size * (1.08 + (i % 4) * 0.03), side = i % 4, u = Math.sin(a) * size * 0.9, b = 2 + (i % 3);
    d.box(b, b * 0.8, b, i % 2 ? S : S2, { p: side % 2 ? [side > 1 ? e : -e, -0.5, u] : [u, -0.5, side ? e : -e], r: [0, a, 0] });
  }
  g.add(d.mesh(paint, false));
  return g;
}

function stepPyramid({ size = 42 }) {
  const k = new Kit(), h = 9;
  for (let i = 0; i < 6; i++) k.box(size * 2 * (1 - i * 0.15), h, size * 2 * (1 - i * 0.15), i % 2 ? '#f0cb8d' : '#f5d59b', { p: [0, i * h - 1, 0], taper: 0.93, low: '#d9a764' });
  k.box(size * 2.2, 4, size * 2.2, S2, { p: [0, -4, 0] });
  const g = new THREE.Group();
  g.add(k.mesh(stone(1.8, 0.16), false));
  const d = new Kit();
  // Enclosure wall with its niches, and a gateway.
  for (let i = -5; i <= 5; i++) if (i) d.box(9, 9, 3, S, { p: [i * 9.4, -1, size * 1.42] }).box(2, 6, 3.4, S3, { p: [i * 9.4, 0, size * 1.42] });
  d.box(5, 12, 5, S, { p: [-4.6, -1, size * 1.42] }).box(5, 12, 5, S, { p: [4.6, -1, size * 1.42] }).box(15, 2, 5.4, S2, { p: [0, 10, size * 1.42] });
  g.add(d.mesh(paint, false));
  return g;
}

function bentPyramid({ size = 46 }) {
  const k = new Kit(), a = size * 0.72, top = size * 0.52;
  k.add(pyramidGeo(size, a, top), '#f2cf92', { p: [0, a / 2 - 1, 0], low: '#e2b06c', flat: true });
  k.add(pyramidGeo(top, size * 0.5), '#f9e0ab', { p: [0, a - 1 + size * 0.25, 0], low: '#f2cf92', flat: true });
  k.box(size * 2.08, 4, size * 2.08, S2, { p: [0, -3.6, 0] });
  const g = new THREE.Group();
  g.add(k.mesh(stone(2, 0.12), false));
  return g;
}

/** Pharaoh head with the striped nemes cloth; about 4 units tall. */
function pharaohHead(k, { stripes = BLUE, crown = false, beard = true, skin = S, small = false } = {}) {
  k.ball(1.25, skin, { p: [0, 1.7, 0.25], s: [0.95, 1.2, 0.95], seg: small ? 9 : 16, rows: small ? 6 : 12 });
  for (const x of [-1, 1]) {
    k.box(1, 3.4, 1.5, skin, { p: [x * 1.35, -0.6, -0.15], r: [0, 0, x * 0.2], taper: 0.8, low: S2 });
    for (let i = 0; i < 4; i++) k.box(1.08, 0.26, 1.56, stripes, { p: [x * (1.55 - i * 0.12), -0.35 + i * 0.75, -0.15], r: [0, 0, x * 0.2] });
    k.ball(0.2, '#fdf6e3', { seg: 6, rows: 4, p: [x * 0.45, 1.95, 1.32], s: [1.25, 0.72, 0.5] });
    k.ball(0.11, DARK, { seg: 6, rows: 4, p: [x * 0.45, 1.95, 1.41] });
    k.box(0.62, 0.1, 0.12, DARK, { p: [x * 0.47, 2.2, 1.34], r: [0, 0, x * -0.04] });
    k.box(0.32, 0.13, 0.2, '#b5714a', { p: [x * 0.42, 1.06, 1.25], r: [0, 0, x * 0.6] });
  }
  k.ball(1.42, skin, { p: [0, 2.35, -0.3], s: [1.06, 0.95, 1], seg: small ? 9 : 16, rows: small ? 6 : 12 });
  k.cyl(1.36, 1.42, 0.4, stripes, { p: [0, 2.55, -0.08], seg: 18 });
  k.box(0.26, 0.6, 0.4, skin, { p: [0, 1.35, 1.35], taper: 0.7 });
  k.box(0.7, 0.13, 0.2, '#b5714a', { p: [0, 1, 1.3] });
  k.box(0.24, 0.75, 0.3, GOLD, { p: [0, 2.6, 1.2] });
  if (beard) k.box(0.42, 1.2, 0.42, stripes, { p: [0, -0.75, 1.05], taper: 1.2 });
  if (crown) k.cyl(0.75, 1.15, 1.9, skin, { p: [0, 3.2, -0.2] }).ball(0.62, skin, { p: [0, 5.2, -0.2], s: [1, 1.3, 1] });
}

function sphinxInto(k, opts = {}) {
  const c = S, low = S3, d = opts.small ? { seg: 8, rows: 5 } : {};
  const limb = (w, h, l, r, o) => (opts.small ? k.box(w, h, l, c, { ...o, centered: true, taper: 0.8, taperZ: 0.96 }) : k.round(w, h, l, r, c, o));
  limb(4.6, 4, 13, 1.7, { p: [0, 2.6, -2.5], low });
  k.box(4.7, 5.6, 4.6, c, { p: [0, 0.4, 2.3], taper: 0.72, low });
  k.box(2.5, 1.6, 2.4, c, { p: [0, 5.6, 2.5], low: S2 });
  for (const x of [-1, 1]) {
    limb(1.5, 1.3, 8, 0.55, { p: [x * 1.7, 0.75, 6], low });
    k.ball(2.1, c, { ...d, p: [x * 1.75, 2.1, -6.6], s: [0.7, 1, 1.25], low });
    limb(1.2, 1, 4, 0.45, { p: [x * 2.75, 0.55, -5], low });
  }
  k.box(7, 0.8, 21, S2, { p: [0, -0.6, 0] });
  k.group({ p: [0, 6.2, 3], s: opts.head ?? 1.25 }, () => pharaohHead(k, { beard: false, small: opts.small }));
}
function sphinx({ scale = 2.5 }) {
  const k = new Kit();
  k.group({ s: scale }, () => sphinxInto(k));
  const g = new THREE.Group();
  g.add(k.mesh(stone(1.5, 0.09)));
  return g;
}

function seated(k, o = {}) {
  k.box(4.6, 4.2, 4.4, S2, { p: [0, 0, -1.2], low: S3 }).box(4.6, 7, 1.1, S2, { p: [0, 0, -3] });
  for (const x of [-1, 1]) {
    k.round(1.5, 1.4, 4, 0.45, S, { p: [x * 1, 4.4, 0.6] });
    k.round(1.4, 4.6, 1.4, 0.45, S, { p: [x * 1, 2.1, 2.1], low: S3 });
    k.round(1.4, 0.6, 2.2, 0.25, S, { p: [x * 1, 0.3, 2.7] });
    k.round(1.1, 3.6, 1.2, 0.45, S, { p: [x * 2.1, 7, -0.9], r: [0, 0, x * 0.08] });
    k.round(0.95, 0.9, 3.4, 0.35, S, { p: [x * 1.75, 5.5, 0.8] });
  }
  k.box(3.2, 4.2, 2.1, S, { p: [0, 4.8, -1.1], taper: 1.22, taperZ: 1 });
  k.box(3.6, 0.5, 2.4, o.stripes ?? BLUE, { p: [0, 8.3, -1.1] });
  k.group({ p: [0, 9.6, -0.9], s: 1.08 }, () => pharaohHead(k, o));
}
function colossi() {
  const k = new Kit();
  for (const x of [-9, 9]) k.group({ p: [x, 1.6, 0], s: 1.75 }, () => { k.box(6, 1.2, 8.4, S2, { p: [0, -1.1, 0] }); seated(k, { crown: x < 0 }); });
  const g = new THREE.Group(); g.add(k.mesh(stone(1.3, 0.12))); return g;
}
function abuSimbel() {
  const k = new Kit(), g = new THREE.Group();
  k.box(74, 38, 22, '#e8b878', { p: [0, -2, -14], taper: 0.92, low: '#c98a4e' });
  k.box(70, 3, 23, S, { p: [0, 33, -13.5], low: S3 });
  for (let i = -12; i <= 12; i++) k.box(1.6, 2.4, 1.4, i % 2 ? BLUE : GOLD, { p: [i * 2.6, 29.5, -2.8] });
  k.box(8, 14, 2, S, { p: [0, 0, -3.2] }).box(5, 11, 2.6, DARK, { p: [0, 0, -3.2], low: '#23150f' });
  k.ball(1.9, GOLD, { p: [0, 17.5, -2.8], s: [1, 1, 0.4] });
  for (const x of [-1, 1]) k.box(6, 1.1, 0.8, BLUE, { p: [x * 4.4, 17, -2.8], r: [0, 0, x * 0.12], taper: 0.8 });
  for (const x of [-25, -13, 13, 25]) k.group({ p: [x, 0.5, 2], s: 1.75 }, () => seated(k, { crown: true, stripes: x < 0 ? BLUE : RED }));
  k.box(66, 1.6, 18, S2, { p: [0, -1, 4] });
  g.add(k.mesh(stone(2.2, 0.13)));
  const rock = new Kit();
  for (const [x, y, z, r] of [[0, 18, -40, 36], [-40, 10, -30, 27], [42, 12, -34, 29]]) rock.add(new THREE.IcosahedronGeometry(r, 1), '#dda463', { p: [x, y, z], s: [1.25, 0.95, 0.9], low: '#b06c3c', flat: true });
  g.add(rock.mesh(paint, false));
  return g;
}

export function lotusColumn(k, h, r, c1 = BLUE, c2 = RED) {
  k.cyl(r * 1.35, r * 1.45, h * 0.05, S2, { seg: 10 });
  k.cyl(r * 0.88, r, h * 0.78, S, { p: [0, h * 0.05, 0], seg: 12, low: S3 });
  k.cyl(r * 0.96, r * 0.98, h * 0.035, c1, { p: [0, h * 0.3, 0] }).cyl(r * 0.95, r * 0.96, h * 0.035, c2, { p: [0, h * 0.36, 0] });
  k.cyl(r * 0.97, r * 0.97, h * 0.03, GOLD, { p: [0, h * 0.8, 0] });
  k.cyl(r * 1.6, r * 0.86, h * 0.13, c1, { p: [0, h * 0.83, 0], seg: 12, low: S });
  k.box(r * 2.1, h * 0.04, r * 2.1, S, { p: [0, h * 0.96, 0] });
}
function pylonTower(k, w, h, d, x) {
  k.group({ p: [x, 0, 0] }, () => {
    k.box(w, h, d, S, { taper: 0.88, taperZ: 0.7, low: S2, p: [0, -1, 0] });
    k.box(w * 0.95, h * 0.05, d * 0.85, S2, { p: [0, h - 1, 0], taper: 1.06 });
    k.box(w * 0.9, h * 0.025, d * 0.8, BLUE, { p: [0, h * 0.94, 0] });
  });
}
function relief(k, x, y, z, s, color) { // A striding figure carved on a wall
  k.group({ p: [x, y, z], s }, () => {
    k.ball(0.4, color, { p: [0, 4, 0], s: [1, 1, 0.3] }).box(1.1, 1.5, 0.2, color, { p: [0, 2, 0], taper: 1.25 });
    k.box(0.9, 0.7, 0.24, GOLD, { p: [0, 1.4, 0] }).box(0.32, 1.6, 0.2, color, { p: [-0.35, 0, 0], r: [0, 0, 0.16] }).box(0.32, 1.6, 0.2, color, { p: [0.4, 0, 0], r: [0, 0, -0.2] });
    k.box(0.22, 1.5, 0.2, color, { p: [0.9, 2.6, 0], r: [0, 0, -0.7] }).box(0.1, 4.6, 0.2, GOLD, { p: [1.6, 0, 0] });
  });
}
function karnak() {
  const k = new Kit(), g = new THREE.Group();
  for (const x of [-1, 1]) {
    pylonTower(k, 30, 31, 10, x * 27);
    relief(k, x * 22, 5, 4.6, 2.5, x < 0 ? RED : BLUE); relief(k, x * 32, 5, 4.6, 2.5, x < 0 ? BLUE : RED);
    k.box(5, 19, 8, S, { p: [x * 14.2, -1, 0], low: S2 });
    for (const px of [18, 36]) {
      k.cyl(0.28, 0.4, 38, '#a8643b', { p: [x * px, -1, 6.4], seg: 6 });
      k.box(5, 1.8, 0.12, px === 18 ? RED : GOLD, { p: [x * px + 2.5, 34.5, 6.4] });
    }
  }
  k.box(33, 4, 8.4, S, { p: [0, 17, 0] }).box(35, 1.2, 9.4, S2, { p: [0, 21, 0], taper: 1.02 });
  k.ball(1.6, GOLD, { p: [0, 19, 4.3], s: [1, 1, 0.35] });
  for (const x of [-1, 1]) k.box(7, 1.2, 0.7, x < 0 ? BLUE : BLUE, { p: [x * 4.9, 18.6, 4.2], r: [0, 0, x * 0.08], taper: 0.85 });
  for (const x of [-1, 1]) for (let i = 0; i < 6; i++) k.group({ p: [x * 17, 0, -16 - i * 12] }, () => lotusColumn(k, 19, 2, i % 2 ? BLUE : GREEN, RED));
  for (const x of [-1, 1]) k.box(4, 2.6, 66, S, { p: [x * 17, 19, -46] });
  g.add(k.mesh(stone(1.9, 0.1)));
  return g;
}
function obelisk({ height = 27 }) {
  const k = new Kit(), g = new THREE.Group();
  k.box(5, 2, 5, S2).box(3, height, 3, '#eeb98a', { p: [0, 2, 0], taper: 0.68, low: '#cf8759' });
  k.add(pyramidGeo(1.03, 2.6), GOLD, { p: [0, height + 3.3, 0], flat: true, low: GOLD });
  for (let i = 0; i < 9; i++) for (const s of [0, 1, 2, 3]) k.group({ r: [0, (s * Math.PI) / 2, 0] }, () => k.box(i % 2 ? 0.7 : 1.1, i % 3 ? 0.9 : 0.4, 0.1, '#9c5a3c', { p: [0, 5 + i * 2.1, 1.44 - i * 0.045] }));
  g.add(k.mesh(paint)); return g;
}
function sphinxAvenue({ rows = 6, gap = 17, offset = 14.5 }) {
  const k = new Kit(), g = new THREE.Group();
  for (let i = 0; i < rows; i++) for (const x of [-1, 1]) k.group({ p: [x * offset, 1.4, (i - rows / 2) * gap], r: [0, -x * 1.25, 0], s: 0.42 }, () => {
    k.box(7.5, 4, 17, S2, { p: [0, -4, 0], low: S3 }); sphinxInto(k, { head: 1.35, small: true });
  });
  g.add(k.mesh(paint)); return g;
}
function tomb() {
  const k = new Kit(), g = new THREE.Group();
  k.box(26, 17, 18, '#e2a768', { p: [0, -1, -9], taper: 0.9, low: '#c07d48' });
  k.box(16, 13, 3, S, { p: [0, -1, 0.5] }).box(17.5, 1.8, 4, S2, { p: [0, 12, 0.5], taper: 1.05 });
  k.box(7, 9, 3.6, DARK, { p: [0, -0.4, 0.5], low: '#1e120d' });
  k.box(1.1, 10, 4, GOLD, { p: [-4.1, -0.5, 0.5] }).box(1.1, 10, 4, GOLD, { p: [4.1, -0.5, 0.5] }).box(9.3, 1.1, 4, GOLD, { p: [0, 9.2, 0.5] });
  relief(k, -6.4, 1.5, 2.1, 1.5, BLUE); relief(k, 6.2, 1.5, 2.1, 1.5, RED);
  g.add(k.mesh(paint));
  const mask = new Kit();
  // Golden king watching over the doorway.
  mask.group({ p: [0, 16, 1], s: 2 }, () => pharaohHead(mask, { skin: '#f9c93d' }));
  g.add(mask.mesh(paint));
  const steps = new Kit();
  for (let i = 0; i < 4; i++) steps.box(9 + i * 1.5, 0.5, 2, S, { p: [0, 0.9 - i * 0.5, 3.2 + i * 1.6] });
  g.add(steps.mesh(paint));
  return g;
}

function hull(k, s, color = '#a9613a') {
  const g = new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2);
  k.add(g, color, { s: [2.1 * s, 1.5 * s, 7 * s], p: [0, 1.6 * s, 0], low: '#6f3a24' });
  k.add(new THREE.CylinderGeometry(1, 1, 0.12, 16), '#d9a066', { s: [2.05 * s, 1, 6.9 * s], p: [0, 1.5 * s, 0] });
  k.add(new THREE.TorusGeometry(1, 0.045, 5, 24).rotateX(Math.PI / 2), '#fdf3dc', { s: [2.1 * s, 3, 7 * s], p: [0, 1.62 * s, 0] });
}
export function felucca(color = '#fff8e8', trim = RED) {
  const k = new Kit(), g = new THREE.Group();
  hull(k, 1);
  k.cyl(0.14, 0.2, 12, '#8a5233', { p: [0, 1.4, -1.5], seg: 6 });
  k.add(new THREE.CylinderGeometry(0.1, 0.12, 17, 6).rotateX(0.62), '#8a5233', { p: [0, 11.6, 0.4] });
  const sail = (a, b, c, col) => k.tris([a, b, c], col, { low: col });
  sail([0.1, 18.2, 5.1], [0.1, 4.6, -4.4], [0.1, 3.6, 5.8], color);
  sail([0.16, 7, -2.7], [0.16, 4.6, -4.4], [0.16, 4.2, 1.8], trim);
  k.ball(0.5, '#7a4a32', { p: [0, 3.2, 4] }).round(0.9, 1.5, 0.7, 0.3, '#4aa3c4', { p: [0, 2.2, 4] });
  g.add(k.mesh(paintTwoSided)); return g;
}
function harbour() {
  const g = new THREE.Group(), k = new Kit(), colors = [['#fff8e8', RED], ['#fdf1cf', BLUE], ['#ffffff', GOLD], ['#fff3e0', GREEN]];
  // Local +z faces the road; boats float out behind, towards -z.
  k.box(4, 0.5, 34, '#b57a4a', { p: [0, 0.6, -12] });
  for (let i = 0; i < 5; i++) for (const x of [-2, 2]) k.cyl(0.25, 0.25, 6, '#8a5233', { p: [x, -4, 2 - i * 7], seg: 6 });
  g.add(k.mesh(paint));
  g.userData.boats = [];
  colors.forEach(([a, b], i) => {
    const f = felucca(a, b);
    f.position.set([-34, 15, 42, -70][i], -1.9, [-30, -20, -46, -58][i]);
    f.rotation.y = [1.2, 0.3, 1.9, 1.5][i]; f.scale.setScalar(1.15);
    g.add(f); g.userData.boats.push(f);
  });
  g.userData.update = (t) => g.userData.boats.forEach((f, i) => {
    f.position.y = -1.9 + Math.sin(t * 0.9 + i) * 0.2; f.rotation.z = Math.sin(t * 0.7 + i * 2) * 0.05;
    f.position.x += Math.sin(t * 0.08 + i) * 0.012;
  });
  return g;
}
function philae() {
  const k = new Kit(), g = new THREE.Group();
  k.box(44, 2, 34, S2, { p: [0, -0.8, 0], low: S3 });
  k.group({ p: [0, 1.5, 0], s: 0.62 }, () => { pylonTower(k, 26, 27, 9, -20); pylonTower(k, 26, 27, 9, 20); k.box(16, 16, 7, S).box(7, 11, 7.6, DARK); for (const x of [-26, -14, 14, 26]) relief(k, x, 4, 4.3, 2.4, x % 4 ? BLUE : RED); });
  for (let i = 0; i < 5; i++) for (const x of [-1, 1]) k.group({ p: [x * 17, 1, 13 - i * 5] }, () => lotusColumn(k, 9, 0.8));
  k.box(3, 1.2, 24, S, { p: [-17, 10, 3] }).box(3, 1.2, 24, S, { p: [17, 10, 3] });
  g.add(k.mesh(stone(1.3, 0.12))); return g;
}
function siwa() {
  const g = new THREE.Group(), k = new Kit(), M = '#e0a868', L = '#b9753f';
  // The old mud-brick fortress on its hill; front faces the road.
  const towers = [[0, 0, 13, 15], [-9, 3, 10, 11], [9, 2, 11, 12], [-3, 9, 9, 8], [6, 10, 8, 7], [-13, 11, 7, 6], [14, 9, 7, 7], [0, -9, 12, 19], [-10, -8, 9, 13], [9, -9, 9, 16]];
  towers.forEach(([x, z, w, h], i) => {
    k.box(w, h, w * 0.9, M, { p: [x, -1, z], taper: 0.86, low: L, r: [0, i * 0.35, 0] });
    for (const s of [-1, 1]) k.group({ p: [x, 0, z], r: [0, i * 0.35, 0] }, () => k.box(1, 1.5, w * 0.92, DARK, { p: [s * w * 0.18, h * 0.55, 0] }));
    if (i % 3 === 0) k.cyl(0.9, 1.4, 3.4, M, { p: [x, h - 1.4, z], seg: 6 });
  });
  g.add(k.mesh(paint)); return g;
}
function lighthouse() {
  const k = new Kit(), g = new THREE.Group(), W = '#fdf0d2';
  k.box(40, 5, 40, S, { p: [0, -3.4, 0], taper: 0.94, low: S3 });
  k.box(17, 34, 17, W, { p: [0, 1.5, 0], taper: 0.78, low: S });
  k.box(15.4, 1.8, 15.4, S2, { p: [0, 35, 0], taper: 1.05 });
  k.add(new THREE.CylinderGeometry(4.2, 5.4, 18, 8), W, { p: [0, 45.5, 0], flat: true, low: S });
  k.cyl(5.2, 4.6, 1.4, S2, { p: [0, 54, 0], seg: 8 });
  k.cyl(2.4, 2.8, 8, W, { p: [0, 55, 0], low: S });
  for (let i = 0; i < 6; i++) k.cyl(0.32, 0.32, 5, S, { p: [Math.cos(i * 1.047) * 2.6, 62.5, Math.sin(i * 1.047) * 2.6], seg: 6 });
  k.add(new THREE.ConeGeometry(3.8, 3.4, 12), RED, { p: [0, 69, 0] });
  k.box(4, 7, 1, DARK, { p: [0, 1.5, 8.2] });
  for (let i = 0; i < 4; i++) for (const s of [0, 1, 2, 3]) k.group({ r: [0, (s * Math.PI) / 2, 0] }, () => k.box(1.4, 2.4, 0.5, DARK, { p: [0, 11 + i * 6, 7.55 - i * 0.33] }));
  g.add(k.mesh(stone(1.6, 0.1)));
  const f = new Kit(); f.ball(1.9, '#ffb52e', { low: '#ff7a2e' });
  const flame = f.mesh(glow, false); flame.position.y = 65; g.add(flame);
  g.userData.update = (t) => flame.scale.setScalar(1 + Math.sin(t * 9) * 0.12);
  return g;
}

export function textPlane(w, h, draw, px = 32) {
  const c = document.createElement('canvas');
  c.width = w * px; c.height = h * px;
  draw(c.getContext('2d'), c.width, c.height);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({ map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: 0.25 }));
}
/** Hangs a two-sided cloth banner over the road. */
export function banner(g, text, checkered, color = '#f2385a') {
  const b = textPlane(25, 5, (x, w, h) => {
    x.fillStyle = checkered ? '#fff' : color; x.fillRect(0, 0, w, h);
    if (checkered) { const q = h / 6; x.fillStyle = '#2d2a32'; for (let i = 0; i < w / q; i++) for (const r of [0, 1, 4, 5]) if ((i + r) % 2) x.fillRect(i * q, r * q, q, q); x.fillStyle = color; x.fillRect(w * 0.2, 0, w * 0.6, h); }
    x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle';
    let size = h * 0.72; do x.font = `${size}px "Lilita One"`; while (x.measureText(text).width > w * 0.92 && (size *= 0.94));
    x.fillText(text, w / 2, h * 0.54);
  });
  b.position.set(0, 14, 1.2); g.add(b);
  const back = b.clone(); back.rotation.y = Math.PI; back.position.z = -1.2; g.add(back);
}
/** Arch over the road, as in the first valley. With `text` it carries a banner. */
function gate({ text, checkered }) {
  const k = new Kit(), g = new THREE.Group();
  for (const x of [-13.5, 13.5]) {
    k.group({ p: [x, -1, 0] }, () => { k.box(5, 2.4, 5, S2, { low: S3 }); lotusColumn(k, 16, 1.4, BLUE, GOLD); });
    k.group({ p: [x * 1.28, -1, 0] }, () => lotusColumn(k, 11, 1, GREEN, GOLD));
  }
  if (!text) k.add(new THREE.TorusGeometry(13.5, 0.9, 8, 28, Math.PI), S, { p: [0, 15, 0], s: [1, 0.42, 1.3] }).add(new THREE.TorusGeometry(13.5, 0.4, 6, 28, Math.PI), GOLD, { p: [0, 14.6, 0.9], s: [0.95, 0.4, 1] });
  g.add(k.mesh(paint));
  if (text) banner(g, text, checkered);
  return g;
}
function village({ count = 7 }) {
  const k = new Kit(), g = new THREE.Group(), walls = ['#f3cf98', '#fbe6bd', '#e9b67c', '#f6dcae'], doors = [BLUE, GREEN, RED, '#3a78a8'];
  for (let i = 0; i < count; i++) k.group({ p: [(i - (count - 1) / 2) * 11, -1, (i % 2) * -7], r: [0, Math.sin(i * 7) * 0.2, 0] }, () => {
    const w = 8 + (i % 3), h = 6 + ((i * 5) % 4);
    k.box(w, h, 8, walls[i % 4], { taper: 0.95, low: S3 }).box(w * 0.98, 0.7, 7.9, walls[(i + 1) % 4], { p: [0, h, 0] });
    k.box(1.9, 3.6, 0.3, doors[i % 4], { p: [-1.6, 0.8, 4] }).box(1.4, 1.4, 0.3, DARK, { p: [2, 3.2, 3.95] });
    if (i % 3 === 1) k.ball(3, '#fff5df', { p: [0, h + 0.5, 0], low: S }).ball(0.4, GOLD, { p: [0, h + 3.8, 0] });
    if (i % 2 === 0) { // Market awning
      for (let s = 0; s < 6; s++) k.box(1.05, 0.15, 3.6, s % 2 ? '#fff6e2' : doors[(i / 2) % 4], { p: [-2.6 + s * 1.05, 4.6, 5.8], r: [0.28, 0, 0] });
      for (const x of [-2.9, 2.9]) k.cyl(0.12, 0.12, 4.4, '#8a5233', { p: [x, 0, 7.4], seg: 5 });
      k.box(5, 1.6, 1.8, '#b57a4a', { p: [0, 0.6, 6.4] });
      for (let f = 0; f < 6; f++) k.ball(0.45, ['#f39b2f', '#e5483a', '#8bbf3d'][f % 3], { p: [-2 + f * 0.8, 2.5, 6.4], seg: 7, rows: 5 });
    }
  });
  g.add(k.mesh(paint)); return g;
}

export const builders = {
  pyramid, stepPyramid, bentPyramid, sphinx, colossi, abuSimbel, karnak, obelisk, sphinxAvenue,
  tomb, harbour, philae, siwa, lighthouse, gate, village,
};
