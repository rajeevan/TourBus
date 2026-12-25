// Small scenery: palms, torches, rocks, fences and animals, drawn as instances.
import * as THREE from 'three';
import { Kit, glow, paint, paintTwoSided } from './kit.js';
import { textPlane } from './landmarks.js';
import { elephantInto } from './landmarks-india.js';
import { makeRng, noise } from './util.js';

const BAND = 220; // instances are grouped in strips so off-screen strips are skipped

function palm(bend) {
  const k = new Kit(), rows = 4, H = 9;
  const at = (t) => [bend * t * t * 2.2, t * H, bend * t * 0.4];
  for (let i = 0; i < rows; i++) {
    const [x, y, z] = at(i / rows), [x2] = at((i + 1) / rows);
    k.cyl(0.52 - i * 0.045, 0.36 - i * 0.03, H / rows + 0.1, i % 2 ? '#b98655' : '#a87445', { p: [x, y - 0.4, z], r: [0, 0, -Math.atan((x2 - x) / (H / rows))], seg: 5, low: '#7d5230' });
  }
  const [cx, cy, cz] = at(1);
  for (let ring = 0; ring < 2; ring++) for (let i = 0; i < 8 - ring * 2; i++) {
    const a = (i + ring * 0.5) * (Math.PI * 2 / (8 - ring * 2)), len = ring ? 4 : 5.2, up = ring ? 0.75 : 0.25;
    k.group({ p: [cx, cy - 0.5, cz], r: [0, a, 0] }, () => {
      const p = [];
      const n = 3, spine = (t) => [0, Math.sin(t * 2.5) * 1.5 * (up + 0.5) - t * t * (ring ? 1.8 : 3.4), t * len];
      for (let s = 0; s < n; s++) for (const side of [-1, 1]) {
        const t0 = s / n, t1 = (s + 1) / n, w0 = Math.sin(Math.min(1, t0 * 1.15 + 0.12) * Math.PI) * 0.85, w1 = s === n - 1 ? 0 : Math.sin(Math.min(1, t1 * 1.15 + 0.12) * Math.PI) * 0.85;
        const A = spine(t0), B = spine(t1), C = [side * w0, A[1] - w0 * 0.5, A[2] - 0.15], D = [side * w1, B[1] - w1 * 0.5, B[2] - 0.15];
        side > 0 ? p.push(A, B, C, C, B, D) : p.push(A, C, B, C, D, B);
      }
      k.tris(p, ring ? '#a4d245' : '#74b53a', { low: ring ? '#6faf35' : '#33752f' });
    });
  }
  for (let i = 0; i < 3; i++) k.ball(0.36, '#d98a2b', { p: [cx + Math.cos(i * 1.6) * 0.5, cy - 0.7, cz + Math.sin(i * 1.6) * 0.5], seg: 5, rows: 3 });
  return k.geometry();
}
function rock(seed, color, low) {
  const g = new THREE.IcosahedronGeometry(1, 1), P = g.attributes.position;
  for (let i = 0; i < P.count; i++) {
    const s = 0.78 + noise(P.getX(i) * 1.6 + seed, P.getY(i) * 1.6 + P.getZ(i) * 2.3 + seed) * 0.5;
    P.setXYZ(i, P.getX(i) * s, P.getY(i) * s * 0.85, P.getZ(i) * s);
  }
  return new Kit().add(g, color, { low, flat: true, p: [0, 0.35, 0] }).geometry();
}
const kinds = {
  palmA: { geo: () => palm(1), mat: paintTwoSided },
  palmB: { geo: () => palm(-0.6), mat: paintTwoSided },
  rockA: { geo: () => rock(1, '#d9a560', '#9a6236'), mat: paint },
  rockB: { geo: () => rock(9, '#c98f52', '#87502d'), mat: paint },
  torch: { mat: paint, geo: () => {
    const k = new Kit();
    k.cyl(1.25, 1.4, 0.7, '#e6bd7c', { p: [0, -0.3, 0], seg: 10 }).cyl(0.9, 1.05, 2.9, '#f6d78e', { p: [0, 0.3, 0], seg: 12, low: '#d3a055' });
    k.cyl(1.08, 1.08, 0.4, '#49b7cf', { p: [0, 2.2, 0], seg: 12 }).cyl(1.2, 1, 0.5, '#f6d78e', { p: [0, 3, 0], seg: 12 });
    k.cyl(1, 0.5, 0.8, '#5b6f80', { p: [0, 3.5, 0], seg: 10 }).ball(0.3, '#4a6d88', { p: [0, 1.5, 1], s: [1, 1, 0.5] });
    return k.geometry();
  } },
  flame: { mat: glow, sway: true, geo: () => new Kit().add(new THREE.LatheGeometry([[0, 0], [0.55, 0.35], [0.7, 0.85], [0.42, 1.5], [0, 2.5]].map((p) => new THREE.Vector2(...p)), 8), '#ffd84a', { p: [0, 4.1, 0], low: '#ff6a2b' }).geometry() },
  fence: { mat: paint, geo: () => {
    const k = new Kit();
    for (const x of [-2.4, 0, 2.4]) k.box(0.42, 1.9, 0.42, '#ffffff', { p: [x, 0.75, 0], centered: true, taper: 0.8, low: '#c8ccd8' });
    for (const y of [0.7, 1.3]) k.box(5, 0.26, 0.2, '#ffffff', { p: [0, y, 0], centered: true, low: '#d5d8e2' });
    return k.geometry();
  } },
  shrub: { mat: paint, geo: () => new Kit().ball(1, '#8cc665', { p: [0, 0.6, 0], seg: 8, rows: 6, low: '#4c9160' }).ball(0.65, '#9fd670', { p: [0.95, 0.4, 0.3], seg: 8, rows: 6, low: '#4c9160' }).ball(0.5, '#7fbf6a', { p: [-0.8, 0.35, 0.4], seg: 8, rows: 6, low: '#4c9160' }).ball(0.16, '#ff7fa5', { p: [0.2, 1.55, 0.2], seg: 6, rows: 4 }).geometry() },
  pot: { mat: paint, geo: () => new Kit().add(new THREE.LatheGeometry([[0.35, 0], [0.8, 0.6], [0.85, 1.1], [0.42, 1.7], [0.42, 1.9], [0.6, 2.1]].map((p) => new THREE.Vector2(...p)), 12), '#d9703f', { low: '#9c4325' }).cyl(0.84, 0.86, 0.2, '#fdf0d2', { p: [0, 0.95, 0] }).geometry() },
  reed: { mat: paintTwoSided, geo: () => {
    const k = new Kit();
    for (let i = 0; i < 7; i++) { const a = i * 2.4, r = 0.3 + i * 0.13, h = 3 + (i % 3) * 0.8; k.cyl(0.05, 0.09, h, '#6fae45', { p: [Math.cos(a) * r, -0.3, Math.sin(a) * r], r: [Math.sin(a) * 0.12, 0, -Math.cos(a) * 0.12], seg: 4 }).ball(0.6, '#a9cf56', { p: [Math.cos(a) * (r + h * 0.12), h, Math.sin(a) * (r + h * 0.12)], s: [1, 0.65, 1], seg: 6, rows: 4, low: '#7aa93f' }); }
    return k.geometry();
  } },
};

// India
Object.assign(kinds, {
  banyan: { mat: paint, geo: () => {
    const k = new Kit();
    k.cyl(0.7, 1.3, 6, '#9a6a44', { p: [0, -0.5, 0], seg: 7, low: '#6b452c' });
    for (const [x, z] of [[1.9, 0.6], [-1.7, 1], [0.3, -2]]) k.cyl(0.13, 0.2, 5.4, '#9a6a44', { p: [x, -0.4, z], seg: 4, low: '#6b452c' });
    for (const [x, y, z, r] of [[0, 8.2, 0, 3.6], [2.9, 7, 0.8, 2.5], [-2.8, 7, 0.9, 2.6], [0.4, 6.9, -2.9, 2.4], [0.2, 6.8, 2.7, 2.2]]) k.ball(r, '#7cbf45', { p: [x, y, z], s: [1, 0.8, 1], seg: 8, rows: 6, low: '#3a8038' });
    return k.geometry();
  } },
  ashoka: { mat: paint, geo: () => new Kit().cyl(0.25, 0.4, 2.4, '#8f6140', { p: [0, -0.4, 0], seg: 5 }).add(new THREE.LatheGeometry([[0, 0], [1.5, 0.8], [1.6, 3], [1, 8], [0, 12]].map((p) => new THREE.Vector2(...p)), 8), '#5da843', { p: [0, 1.2, 0], low: '#2d6d38' }).geometry() },
  lamp: { mat: paint, geo: () => {
    const k = new Kit();
    k.box(2.7, 0.8, 2.7, '#fff0d2', { p: [0, -0.3, 0], low: '#c79b66' }).box(1.7, 2.9, 1.7, '#ee7f63', { p: [0, 0.4, 0], low: '#b84a3a' }).box(2.2, 0.4, 2.2, '#fff0d2', { p: [0, 3.2, 0] });
    k.cyl(1, 0.4, 0.7, '#c9803a', { p: [0, 3.6, 0], seg: 10 });
    for (let i = 0; i < 12; i++) { const a = i * 0.524; k.ball(0.3, i % 2 ? '#ff9a1f' : '#ffd02e', { p: [Math.max(-0.98, Math.min(0.98, Math.sin(a) * 1.35)), 2.75 - (i % 3) * 0.16, Math.max(-0.98, Math.min(0.98, Math.cos(a) * 1.35))], seg: 5, rows: 3 }); }
    return k.geometry();
  } },
  rail: { mat: paint, geo: () => {
    const k = new Kit();
    for (const x of [-2.4, 0, 2.4]) k.box(0.5, 1.7, 0.5, '#fff6e4', { p: [x, -0.2, 0], low: '#d9b892' }).ball(0.36, '#ff9a1f', { p: [x, 1.7, 0], seg: 6, rows: 4 });
    for (const y of [0.4, 1]) k.box(5, 0.26, 0.22, y > 0.5 ? '#ee7f63' : '#fff6e4', { p: [0, y, 0] });
    return k.geometry();
  } },
  marigold: { mat: paint, geo: () => {
    const k = new Kit().ball(1, '#5fa840', { p: [0, 0.4, 0], s: [1.25, 0.7, 1.25], seg: 8, rows: 5, low: '#2f7034' });
    for (let i = 0; i < 9; i++) k.ball(0.27, ['#ff9a1f', '#ffd02e', '#ff6a3d'][i % 3], { p: [Math.cos(i * 2.4) * (0.2 + i * 0.1), 1.12 - i * 0.055, Math.sin(i * 2.4) * (0.2 + i * 0.1)], seg: 5, rows: 3 });
    return k.geometry();
  } },
  tea: { mat: paint, geo: () => new Kit().ball(1.5, '#6fc046', { p: [0, 0.2, 0], s: [1.75, 0.75, 0.9], seg: 7, rows: 4, low: '#2f7a36' }).geometry() },
  rickshaw: { mat: paint, geo: () => {
    const k = new Kit(), G = '#3fa653', Y = '#ffd02e';
    k.round(2.5, 1.3, 3.6, 0.3, G, { p: [0, 1.2, 0.3], low: '#23703a' }).round(1.7, 1.2, 1.4, 0.35, G, { p: [0, 1.2, -1.9], low: '#23703a' });
    k.round(2.6, 0.5, 3.6, 0.22, Y, { p: [0, 3.7, 0.4], low: '#e0a30f' }).round(2.55, 1.9, 0.3, 0.12, Y, { p: [0, 2.7, 2], low: '#e0a30f' }).round(1.9, 1.3, 0.12, 0.05, '#a8e4f5', { p: [0, 2.7, -1.5], r: [0.12, 0, 0] });
    for (const x of [-1.15, 1.15]) k.box(0.14, 2, 0.14, '#333', { p: [x, 1.7, -1.35] });
    k.ball(0.24, '#fff6c9', { p: [0, 1.5, -2.6], seg: 8, rows: 6 }).round(1.9, 0.6, 0.8, 0.15, '#8a3b2f', { p: [0, 1.9, 1.2] });
    for (const [x, z] of [[0, -2.1], [-1.15, 1.3], [1.15, 1.3]]) k.add(new THREE.CylinderGeometry(0.52, 0.52, 0.32, 10).rotateZ(Math.PI / 2), '#33302f', { p: [x, 0.5, z] });
    return k.geometry();
  } },
  cow: { mat: paint, geo: () => { // Resting by the roadside
    const k = new Kit(), W = '#fff7ea', L = '#d8c4aa';
    k.ball(1.25, W, { p: [0, 1.1, 0.3], s: [0.85, 0.8, 1.5], seg: 10, low: L }).ball(0.6, W, { p: [0, 2, -0.9], seg: 8, rows: 6, low: L }).ball(0.62, W, { p: [0, 2.3, -2.2], s: [0.75, 0.85, 1.15], seg: 8, rows: 6, low: L }).ball(0.34, '#e6a99c', { p: [0, 2.1, -2.85], seg: 7, rows: 5 });
    k.cyl(0.5, 0.65, 1.5, W, { p: [0, 1.2, -1.2], r: [-0.7, 0, 0], seg: 8, low: L });
    for (const x of [-1, 1]) { k.add(new THREE.ConeGeometry(0.13, 0.8, 6), '#e8472f', { p: [x * 0.35, 3, -2], r: [0, 0, -x * 0.3] }).ball(0.3, W, { p: [x * 0.68, 2.45, -1.9], s: [1.2, 0.5, 0.6], seg: 6, rows: 4 }).ball(0.08, '#221b1f', { p: [x * 0.42, 2.45, -2.6], seg: 5, rows: 3 }).round(0.5, 0.4, 1.6, 0.15, W, { p: [x * 0.7, 0.3, -1], low: L }); }
    for (let i = 0; i < 8; i++) k.ball(0.2, i % 2 ? '#ff9a1f' : '#ffd02e', { p: [Math.sin(i * 0.785) * 0.72, 1.75 - Math.cos(i * 0.785) * 0.1, -1.5 - Math.cos(i * 0.785) * 0.55], seg: 5, rows: 3 });
    return k.geometry();
  } },
});

// Europe
const leafy = (color, low, trunk = '#9a6a44') => () => {
  const k = new Kit().cyl(0.45, 0.75, 5, trunk, { p: [0, -0.5, 0], seg: 6 });
  for (const [x, y, z, r] of [[0, 7.4, 0, 3], [1.9, 6.2, 0.5, 2.1], [-1.8, 6.1, 0.7, 2.2], [0.2, 6, -1.8, 2]]) k.ball(r, color, { p: [x, y, z], s: [1, 0.9, 1], seg: 8, rows: 6, low });
  return k.geometry();
};
const fir = (top, low, light) => () => {
  const k = new Kit().cyl(0.35, 0.5, 2.4, '#7d5236', { p: [0, -0.5, 0], seg: 6 });
  [[3, 4.4, 1.4], [2.4, 4, 3.9], [1.7, 3.6, 6.3]].forEach(([r, h, y], i) => k.add(new THREE.ConeGeometry(r, h, 8).translate(0, h / 2, 0), i % 2 ? light : top, { p: [0, y, 0], low }));
  return k.geometry();
};
Object.assign(kinds, {
  oak: { mat: paint, geo: leafy('#86c04a', '#3f8238') }, poplar: { mat: paint, geo: () => new Kit().cyl(0.25, 0.4, 2.4, '#8f6140', { p: [0, -0.4, 0], seg: 5 }).add(new THREE.SphereGeometry(1, 8, 7).scale(1.7, 5, 1.7), '#79b648', { p: [0, 6.6, 0], low: '#3a7a38' }).geometry() },
  olive: { mat: paint, geo: leafy('#a9b873', '#6b7d4c', '#8c7358') },
  cypress: { mat: paint, geo: () => new Kit().cyl(0.25, 0.35, 1.6, '#7d5236', { p: [0, -0.4, 0], seg: 5 }).add(new THREE.LatheGeometry([[0, 0], [1.1, 0.8], [1.25, 3], [0.8, 8], [0, 12]].map((p) => new THREE.Vector2(...p)), 8), '#4f8f4a', { p: [0, 0.8, 0], low: '#275a35' }).geometry() },
  fir: { mat: paint, geo: fir('#4a9650', '#276340', '#5aa858') }, snowfir: { mat: paint, geo: fir('#ffffff', '#4b8a68', '#f4fbff') },
  birch: { mat: paint, geo: () => {
    const k = new Kit().cyl(0.22, 0.36, 7, '#f7f3ea', { p: [0, -0.4, 0], seg: 6, low: '#cfc9bd' });
    for (let i = 0; i < 4; i++) k.box(0.5, 0.16, 0.74, '#4a443f', { p: [0, 1 + i * 1.3, 0] });
    for (const [x, y, z, r] of [[0, 8, 0, 2], [1.1, 6.7, 0.4, 1.5], [-1.1, 6.6, -0.2, 1.5]]) k.ball(r, '#b4cf56', { p: [x, y, z], s: [1, 1.2, 1], seg: 7, rows: 5, low: '#6d9a3e' });
    return k.geometry();
  } },
  // Farther away
  acacia: { mat: paint, geo: () => {
    const k = new Kit().cyl(0.3, 0.6, 4.6, '#8a6242', { p: [0, -0.4, 0], seg: 6, low: '#5f412b' });
    for (const [x, z, r] of [[1.3, 0.3, -0.5], [-1.2, -0.4, 0.5]]) k.cyl(0.16, 0.26, 3.2, '#8a6242', { p: [x * 0.2, 3.4, z], r: [0, 0, r], seg: 5 });
    for (const [x, y, z, r] of [[0, 7.2, 0, 3.6], [2.6, 6.5, 0.6, 2.5], [-2.6, 6.4, -0.5, 2.6]]) k.ball(r, '#9dbb48', { p: [x, y, z], s: [1.15, 0.36, 1.1], seg: 9, rows: 6, low: '#587a34' });
    return k.geometry();
  } },
  baobab: { mat: paint, geo: () => {
    const k = new Kit().add(new THREE.LatheGeometry([[2, -0.5], [2.1, 2], [1.8, 6], [1.3, 9], [0.4, 10]].map((p) => new THREE.Vector2(...p)), 10), '#c79a76', { low: '#8f6549' });
    for (let i = 0; i < 6; i++) { const a = i * 1.05; k.cyl(0.18, 0.5, 3, '#c79a76', { p: [Math.cos(a) * 0.7, 8.6, Math.sin(a) * 0.7], r: [Math.sin(a) * 0.9, 0, -Math.cos(a) * 0.9], seg: 5 }).ball(1.2, '#86b84a', { p: [Math.cos(a) * 3.1, 10.8, Math.sin(a) * 3.1], s: [1.1, 0.55, 1.1], seg: 7, rows: 5, low: '#4c7f35' }); }
    return k.geometry();
  } },
  jungle: { mat: paint, geo: leafy('#5fb544', '#246b34', '#8a6242') }, blossom: { mat: paint, geo: leafy('#ffc0d6', '#e07fa8', '#7d5240') }, gum: { mat: paint, geo: leafy('#9db56a', '#5c7848', '#efe4d0') }, maple: { mat: paint, geo: leafy('#f07a3c', '#b63d2a', '#7d5240') },
  pine: { mat: paint, geo: () => {
    const k = new Kit().cyl(0.3, 0.55, 5.4, '#8a5a40', { p: [0, -0.4, 0], r: [0, 0, -0.12], seg: 6, low: '#5f3b28' });
    for (const [x, y, z, r] of [[0.7, 6.6, 0, 2.6], [-1.6, 5, 0.5, 1.9], [2.6, 4.6, -0.3, 1.8]]) k.ball(r, '#5c9c4c', { p: [x, y, z], s: [1.2, 0.5, 1.1], seg: 8, rows: 6, low: '#295c3a' });
    return k.geometry();
  } },
  bamboo: { mat: paint, geo: () => {
    const k = new Kit();
    for (let i = 0; i < 6; i++) { const a = i * 2.4, r = 0.3 + i * 0.22, x = Math.cos(a) * r, z = Math.sin(a) * r, h = 8 + (i % 3) * 1.6; k.cyl(0.13, 0.18, h, '#a9c84e', { p: [x, -0.3, z], seg: 5, low: '#6d9a3a' }).ball(1.1, '#8ac64a', { p: [x * 1.3, h - 0.6, z * 1.3], s: [0.8, 1.7, 0.8], seg: 6, rows: 5, low: '#4a8f38' }); }
    return k.geometry();
  } },
  cactus: { mat: paint, geo: () => {
    const k = new Kit(), G = '#5fa650', L = '#2f7040', pill = (r, h, p) => k.add(new THREE.CapsuleGeometry(r, h, 4, 8), G, { p, low: L });
    pill(0.75, 5.6, [0, 3.2, 0]); for (const [s, y, h] of [[1, 2.6, 2], [-1, 3.4, 1.6]]) { k.add(new THREE.CapsuleGeometry(0.42, 1.2, 4, 8).rotateZ(Math.PI / 2), G, { p: [s * 1.1, y, 0], low: L }); pill(0.45, h, [s * 1.9, y + h / 2 + 0.1, 0]); }
    k.ball(0.32, '#ff6f91', { p: [0, 6.9, 0], seg: 6, rows: 4 }); return k.geometry();
  } },
  bush: { mat: paint, geo: () => new Kit().ball(1.3, '#a7b862', { p: [0, 0.8, 0], seg: 8, rows: 5, low: '#66803f' }).ball(0.9, '#b8c670', { p: [1.2, 0.5, 0.3], seg: 7, rows: 5, low: '#66803f' }).ball(0.8, '#99ad58', { p: [-1, 0.5, -0.3], seg: 7, rows: 5, low: '#66803f' }).geometry() },
  llama: { mat: paint, geo: () => {
    const k = new Kit(), W = '#fff3de', L = '#cfae84';
    k.ball(1, W, { p: [0, 2, 0], s: [0.75, 0.75, 1.3], seg: 9, low: L }).cyl(0.3, 0.42, 2.2, W, { p: [0, 2.2, -1], r: [-0.12, 0, 0], seg: 7, low: L }).ball(0.42, W, { p: [0, 4.4, -1.5], s: [0.8, 0.8, 1.3], seg: 7, rows: 5 }).box(1.7, 0.2, 1.1, '#e8472f', { p: [0, 2.7, 0.1] });
    for (const x of [-1, 1]) { k.box(0.14, 0.5, 0.14, W, { p: [x * 0.2, 4.7, -1.2] }); for (const z of [-0.8, 0.8]) k.cyl(0.16, 0.2, 1.6, W, { p: [x * 0.4, 0, z], seg: 5, low: L }); }
    return k.geometry();
  } },
  zebra: { mat: paint, geo: () => {
    const k = new Kit(), W = '#fffaf0', B = '#3a3536';
    k.ball(1, W, { p: [0, 2.2, 0], s: [0.75, 0.8, 1.4], seg: 9, low: '#d6ccc0' }).cyl(0.32, 0.5, 1.7, W, { p: [0, 2.5, -1.1], r: [-0.6, 0, 0], seg: 7 }).ball(0.42, W, { p: [0, 4, -2.2], s: [0.8, 0.85, 1.5], seg: 7, rows: 5 }).ball(0.25, B, { p: [0, 3.9, -2.75], seg: 6, rows: 4 });
    for (let i = 0; i < 5; i++) k.add(new THREE.TorusGeometry(0.79 - Math.abs(i - 2) * 0.09, 0.1, 4, 12).scale(0.95, 1, 1), B, { p: [0, 2.2, -0.9 + i * 0.45] });
    for (const x of [-0.42, 0.42]) for (const z of [-0.85, 0.85]) k.cyl(0.16, 0.18, 1.8, W, { p: [x, 0, z], seg: 5 }).cyl(0.18, 0.2, 0.4, B, { p: [x, 0, z], seg: 5 });
    return k.geometry();
  } },
  kangaroo: { mat: paint, geo: () => {
    const k = new Kit(), W = '#c98a56', L = '#8a5632';
    k.ball(0.95, W, { p: [0, 1.6, 0.2], s: [0.75, 1.15, 0.9], seg: 9, low: L }).ball(0.55, W, { p: [0, 2.9, -0.3], s: [0.8, 1.2, 0.8], seg: 8 }).ball(0.42, W, { p: [0, 3.9, -0.6], s: [0.8, 0.85, 1.3], seg: 7, rows: 5 }).cyl(0.12, 0.35, 2.6, W, { p: [0, 0.9, 0.7], r: [1.25, 0, 0], seg: 6, low: L });
    for (const x of [-1, 1]) k.box(0.34, 0.25, 1.5, W, { p: [x * 0.45, 0, -0.2], low: L }).ball(0.4, W, { p: [x * 0.45, 0.9, 0.2], s: [0.7, 1.2, 1], seg: 6, rows: 4 }).ball(0.16, W, { p: [x * 0.22, 4.5, -0.5], s: [0.7, 2, 0.6], seg: 5, rows: 4 }).cyl(0.1, 0.13, 0.9, W, { p: [x * 0.4, 2, -0.7], r: [-0.7, 0, 0], seg: 5 });
    return k.geometry();
  } },
  greyrock: { mat: paint, geo: () => rock(4, '#b7b1a4', '#7b756d') },
  lantern: { mat: paint, geo: () => {
    const k = new Kit().box(1.2, 0.7, 1.2, '#6a7480', { p: [0, -0.2, 0] }).cyl(0.13, 0.22, 4.6, '#3f4a57', { p: [0, 0.4, 0], seg: 7 }).box(0.9, 1.1, 0.9, '#ffe9a0', { p: [0, 4.9, 0], taper: 1.35, low: '#ffc94a' });
    k.add(new THREE.ConeGeometry(1, 0.7, 4).rotateY(Math.PI / 4), '#3f4a57', { p: [0, 6.35, 0], flat: true }).ball(0.55, '#ff6f91', { p: [0.75, 3.3, 0], seg: 6, rows: 4 }).ball(0.55, '#ffd84a', { p: [-0.75, 3.3, 0], seg: 6, rows: 4 });
    return k.geometry();
  } },
  hedge: { mat: paint, geo: () => new Kit().round(5, 1.3, 1.1, 0.4, '#6fb04a', { p: [0, 0.6, 0], low: '#35702f' }).geometry() },
  barrel: { mat: paint, geo: () => new Kit().cyl(0.7, 0.7, 1.7, '#b57b48', { seg: 10, low: '#744826' }).cyl(0.77, 0.77, 0.2, '#5c5550', { p: [0, 0.3, 0], seg: 10 }).cyl(0.77, 0.77, 0.2, '#5c5550', { p: [0, 1.2, 0], seg: 10 }).geometry() },
  sheep: { mat: paint, geo: () => {
    const k = new Kit().ball(1, '#fffaf0', { p: [0, 1.5, 0], s: [0.9, 0.85, 1.3], seg: 8, rows: 6, low: '#d6cdbf' }).ball(0.45, '#4a4240', { p: [0, 1.9, -1.4], s: [0.8, 1, 1.1], seg: 7, rows: 5 }).ball(0.5, '#fffaf0', { p: [0, 2.2, -1.15], seg: 7, rows: 5 });
    for (const x of [-0.45, 0.45]) for (const z of [-0.7, 0.7]) k.cyl(0.12, 0.12, 1.1, '#4a4240', { p: [x, -0.1, z], seg: 5 });
    return k.geometry();
  } },
  hay: { mat: paint, geo: () => new Kit().add(new THREE.CylinderGeometry(1.4, 1.4, 1.9, 14).rotateZ(Math.PI / 2), '#eec65a', { p: [0, 1.3, 0], low: '#b98a34' }).geometry() },
  reindeer: { mat: paint, geo: () => {
    const k = new Kit().ball(1, '#a5795a', { p: [0, 2.3, 0], s: [0.75, 0.8, 1.45], seg: 8, rows: 6, low: '#7a5540' }).cyl(0.3, 0.45, 1.5, '#d8c3a8', { p: [0, 2.6, -1.2], r: [-0.6, 0, 0], seg: 7 }).ball(0.45, '#a5795a', { p: [0, 4, -2.1], s: [0.75, 0.8, 1.4], seg: 7, rows: 5 });
    for (const x of [-1, 1]) { for (const z of [-0.8, 0.8]) k.cyl(0.13, 0.1, 2, '#7a5540', { p: [x * 0.45, -0.1, z], seg: 5 }); k.cyl(0.05, 0.08, 1.6, '#efe0c4', { p: [x * 0.25, 4.2, -1.9], r: [0.3, 0, -x * 0.5], seg: 4 }).cyl(0.04, 0.06, 0.8, '#efe0c4', { p: [x * 0.6, 5, -1.7], r: [-0.8, 0, -x * 0.3], seg: 4 }); }
    return k.geometry();
  } },
});
const flowerPatch = (colors) => {
  const k = new Kit().ball(1, '#69ad46', { p: [0, 0.2, 0], s: [1.3, 0.6, 1.3], seg: 8, rows: 5, low: '#35702f' });
  for (let i = 0; i < 10; i++) k.ball(0.26, colors[i % colors.length], { p: [Math.cos(i * 2.4) * (0.2 + i * 0.1), 0.85 - i * 0.045, Math.sin(i * 2.4) * (0.2 + i * 0.1)], seg: 5, rows: 3, low: colors[i % colors.length] });
  return k.geometry();
};
/** One stretch of a flower field: straight rows that line up with the next stretch. */
const fieldRow = (color) => { const k = new Kit(); for (let i = 0; i < 4; i++) k.ball(0.85, color, { p: [(i - 1.5) * 1.35, 0.35, 0], s: [1, 0.9, 0.8], seg: 5, rows: 3, low: '#4d8a3c' }); return k.geometry(); };

function elephant() {
  const g = new THREE.Group(), k = new Kit(); elephantInto(k); g.add(k.mesh(paint));
  const leg = new Kit().cyl(0.6, 0.68, 3.4, '#a3a1ad', { p: [0, -3.2, 0], seg: 8, low: '#74717f' }).cyl(0.7, 0.7, 0.3, '#ffd02e', { p: [0, -2.6, 0], seg: 8 }).mesh(paint), legs = [];
  for (const [x, z] of [[-1.1, -1.5], [1.1, -1.5], [-1.1, 2], [1.1, 2]]) { const m = leg.clone(); m.position.set(x, 3.2, z); g.add(m); legs.push(m); }
  g.userData.update = (t) => { legs.forEach((l, i) => { l.rotation.x = Math.sin(t * 2.1 + (i % 3 ? Math.PI : 0)) * 0.24; }); g.children[0].position.y = Math.sin(t * 4.2) * 0.06; };
  return g;
}
function kite(color, trim) {
  const k = new Kit();
  k.tris([[0, 2.2, 0], [-1.7, 0, 0], [0, 0, 0.1]], color, { low: color }).tris([[0, 2.2, 0], [0, 0, 0.1], [1.7, 0, 0]], trim, { low: trim }).tris([[-1.7, 0, 0], [0, -2.2, 0], [0, 0, 0.1]], trim, { low: trim }).tris([[0, 0, 0.1], [0, -2.2, 0], [1.7, 0, 0]], color, { low: color });
  for (let i = 0; i < 5; i++) k.tris([[Math.sin(i) * 0.3, -2.4 - i * 0.9, 0], [Math.sin(i) * 0.3 - 0.4, -3 - i * 0.9, 0], [Math.sin(i) * 0.3 + 0.4, -3 - i * 0.9, 0]], i % 2 ? color : trim, { low: trim });
  return k.mesh(paintTwoSided, false);
}

export function camel() {
  const k = new Kit(), C = '#dba566', L = '#a8713e';
  k.ball(1.5, C, { p: [0, 3.5, 0], s: [0.8, 0.85, 1.45], low: L }).ball(0.95, C, { p: [0, 4.6, 0.1], s: [0.75, 1, 1], low: C });
  k.add(new THREE.CapsuleGeometry(0.38, 1.9, 4, 8), C, { p: [0, 4.5, -2.5], r: [-0.55, 0, 0], low: L });
  k.ball(0.55, C, { p: [0, 5.7, -3.3], s: [0.8, 0.8, 1.45], low: L }).ball(0.12, '#2e1d14', { p: [0.36, 5.9, -3.4] }).ball(0.12, '#2e1d14', { p: [-0.36, 5.9, -3.4] });
  k.round(1.9, 0.5, 1.7, 0.2, '#d8415a', { p: [0, 4.5, 0.1] }).round(2.3, 1.2, 1.1, 0.2, '#3f9fb5', { p: [0, 3.9, 0.1] }).ball(0.3, '#f7c63f', { p: [0, 5.5, 0.1] });
  const g = new THREE.Group(); g.add(k.mesh(paint));
  const leg = new Kit().cyl(0.26, 0.16, 2.8, C, { p: [0, -2.8, 0], seg: 6, low: L }).ball(0.26, L, { p: [0, -2.7, -0.1] });
  const mesh = leg.mesh(paint), legs = [];
  for (const [x, z] of [[-0.6, -1.3], [0.6, -1.3], [-0.6, 1.4], [0.6, 1.4]]) { const m = mesh.clone(); m.position.set(x, 2.9, z); g.add(m); legs.push(m); }
  g.userData.update = (t) => { legs.forEach((l, i) => { l.rotation.x = Math.sin(t * 2.6 + (i % 3 ? Math.PI : 0)) * 0.32; }); g.children[0].position.y = Math.sin(t * 5.2) * 0.06; };
  return g;
}
export function balloon(a, b) {
  const g = new THREE.Group(), k = new Kit();
  const prof = [[0.9, -7], [2.6, -5], [5.4, -1], [6.3, 2.5], [5.4, 5.8], [3, 7.8], [0, 8.6]].map((p) => new THREE.Vector2(...p));
  for (let i = 0; i < 12; i++) k.add(new THREE.LatheGeometry(new THREE.SplineCurve(prof).getPoints(12), 2, (i * Math.PI) / 6, Math.PI / 6), i % 2 ? a : b);
  k.round(2, 1.6, 2, 0.3, '#a8683c', { p: [0, -10.5, 0] });
  for (const x of [-0.8, 0.8]) for (const z of [-0.8, 0.8]) k.cyl(0.05, 0.05, 3.4, '#6d4427', { p: [x, -10, z], seg: 4 });
  g.add(k.mesh(paintTwoSided, false)); return g;
}

/** Scatters scenery over the map and returns the group plus an animate hook. */
export function dress(location, network, terrain) {
  const rng = makeRng(location.seed), group = new THREE.Group(), lists = {}, tick = [], bandsSeen = [];
  // Which props this location uses; see `scenery` in the location files.
  const use = { trees: () => ['palmA', 'palmB'], rocks: ['rockA', 'rockB'], post: 'torch', fence: 'fence', shrub: 'shrub', pot: 'pot', ...location.scenery };
  const fixed = location.landmarks.map((l) => ({ x: l.at[0], z: -l.at[1], r: l.clear ?? l.pad ?? 0 }));
  const blocks = fixed.concat((location.views ?? []).map(([x, y, r]) => ({ x, z: -y, r })));
  const free = (x, z, edge) => terrain.roadEdge(x, z) > edge && blocks.every((b) => Math.hypot(b.x - x, b.z - z) > b.r);
  const put = (kind, x, z, scale = 1, ry = rng() * 6.28, dy = 0) => {
    const band = Math.floor(-z / BAND);
    ((lists[kind] ??= {})[band] ??= []).push([x, terrain.at(x, z) + dy, z, scale, ry]);
  };
  const dry = (x, z) => location.shore(x, -z) > 9 && location.relief(x, -z) * (terrain.roadEdge(x, z) > 14 ? 1 : 0) < 8;
  const near = (a, b) => a + rng() * (b - a);

  for (const seg of network.segments) {
    // Torch pillars and fences set the rhythm along both sides.
    for (let s = 24; s < seg.length - 8; s += 34) for (const side of [-1, 1]) {
      const lat = side * (seg.halfWidth(s) + 5.2), p = seg.offset(s, lat);
      if (free(p.x, p.z, 3.4) && Math.round(s / 34) % 2 === (side > 0 ? 1 : 0)) {
        const r = Math.atan2(-p.dx, -p.dz);
        put(use.post, p.x, p.z, 1.15, r + Math.PI); if (use.post !== 'lantern') put('flame', p.x, p.z, 1.15, 0);
        for (let i = 1; i <= 3; i++) {
          const f = seg.offset(s + i * 5.6, side * (seg.halfWidth(s + i * 5.6) + 5.6));
          if (rng() < 0.75 && free(f.x, f.z, 3.6)) put(use.fence, f.x, f.z, 1.05, Math.atan2(f.dx, f.dz) + Math.PI / 2, -0.1);
        }
      }
    }
    for (let s = 10; s < seg.length; s += 9) for (const side of [-1, 1]) {
      const roll = rng(), c = seg.offset(s, 0), lush = location.green(c.x, -c.z);
      const place = (kind, a, b, scale, dy) => {
        const p = seg.offset(s + near(-4, 4), side * (seg.halfWidth(s) + near(a, b)));
        if (free(p.x, p.z, a - 1) && dry(p.x, p.z)) put(kind, p.x, p.z, scale, undefined, dy);
      };
      if (roll < 0.26 + lush * 0.4) { const n = 1 + Math.floor(rng() * 2.6); for (let i = 0; i < n; i++) place(use.trees(c.x, -c.z)[rng() < 0.5 ? 0 : 1], 8, 22, near(0.85, 1.5)); }
      else if (roll < 0.52) { place(use.rocks[rng() < 0.5 ? 0 : 1], 11, 34, near(2, 6.5), -0.6); place('rockB', 9, 26, near(1, 2.4), -0.3); }
      if (rng() < 0.3 + lush * 0.3) place(use.shrub, 5, 14, near(0.7, 1.5));
      if (rng() < 0.08) { place(use.pot, 4.6, 7, near(0.8, 1.2)); place(use.pot, 4.6, 7, near(0.7, 1)); }
      for (const [kind, chance, a, b, scale] of use.roadside ?? []) if (rng() < chance) place(kind, a, b, scale);
    }
  }
  // Greenery on the water's edge.
  const [x0, y0, x1, y1] = location.bounds;
  for (let i = 0; i < 9000; i++) {
    const x = near(x0, x1), y = near(y0, y1), d = location.shore(x, y);
    if (d > 3 && d < 9 && free(x, -y, 4)) put('reed', x, -y, near(0.8, 1.4));
    else if (d > 10 && d < 34 && rng() < 0.55 && free(x, -y, 7)) put(use.trees(x, y, true)[rng() < 0.5 ? 0 : 1], x, -y, near(0.9, 1.6));
  }

  // Woods and gardens planted around a landmark.
  for (const [x, y, kind, scale] of location.groves ?? []) if (free(x, -y, 9) && location.shore(x, y) > 5) put(kind, x, -y, scale);

  // Tea grows in neat rows that follow the slopes.
  for (const [cx, cy, r] of location.tea ?? []) for (let y = cy - r; y < cy + r; y += 4.8) for (let x = cx - r; x < cx + r; x += 4.9) {
    if (Math.hypot(x - cx, y - cy) < r && Math.floor(x / 4.9) % 8 && terrain.roadEdge(x, -y) > 7 && fixed.every((b) => Math.hypot(b.x - x, b.z + y) > b.r)) put('tea', x, -y, near(0.95, 1.1), 0, -0.45);
  }

  // Fields of flowers beside the road: [x, y, half width, half length, colours].
  for (const [cx, cy, w, l, colors] of use.fields ?? []) for (let y = cy - l, n = 0; y < cy + l; y += 3.4, n++) for (let x = cx - w; x < cx + w; x += 5.4) {
    if (terrain.roadEdge(x, -y) > 7 && location.shore(x, y) > 10 && fixed.every((b) => Math.hypot(b.x - x, b.z + y) > b.r)) put(`field${colors[Math.floor(n / 3) % colors.length]}`, x, -y, 1, 0, -0.1);
  }

  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), sc = new THREE.Vector3();
  const tint = new THREE.Color();
  for (const [kind, bands] of Object.entries(lists)) {
    const geo = kind === 'flowers' ? flowerPatch(use.flowers) : kind.startsWith('field') ? fieldRow(kind.slice(5)) : kinds[kind].geo();
    for (const items of Object.values(bands)) {
      const mesh = new THREE.InstancedMesh(geo, kinds[kind]?.mat ?? paint, items.length);
      items.forEach(([x, y, z, s, ry], i) => {
        mesh.setMatrixAt(i, m.compose(v.set(x, y, z), q.setFromAxisAngle(up, ry), sc.setScalar(s)));
        if (kind !== 'flame' && kind !== use.fence) mesh.setColorAt(i, tint.setScalar(0.9 + ((i * 37) % 20) / 100));
      });
      mesh.computeBoundingSphere();
      mesh.castShadow = kind !== 'flame'; mesh.receiveShadow = kind.startsWith('rock');
      group.add(mesh);
      bandsSeen.push(mesh);
    }
  }

  // Signpost where the road splits.
  for (const seg of network.segments) if (seg.next.length > 1) {
    const [l, r] = seg.next; // left and right roads
    let s = 30;
    const gap = (d) => { const a = l.at(d), b = r.at(d); return Math.hypot(a.x - b.x, a.z - b.z); };
    while (gap(s) < l.halfWidth(s) + r.halfWidth(s) + 13 && s < 150) s += 2;
    const a = l.at(s), b = r.at(s), x = (a.x + b.x) / 2, z = (a.z + b.z) / 2, y = terrain.at(x, z);
    const post = new THREE.Group(), k = new Kit();
    k.cyl(0.35, 0.45, 9, '#8f5a36', { seg: 8 }).ball(0.6, '#f7c63f', { p: [0, 9.2, 0] });
    post.add(k.mesh(paint));
    [[l, -1, 6.6], [r, 1, 3.9]].forEach(([road, dir, h]) => {
      const sign = textPlane(8.4, 2.2, (c, w, hh) => {
        c.fillStyle = dir < 0 ? '#1f9ab8' : '#e8632c'; c.fillRect(0, 0, w, hh);
        c.strokeStyle = '#fff3d6'; c.lineWidth = hh * 0.09; c.strokeRect(hh * 0.08, hh * 0.08, w - hh * 0.16, hh * 0.84);
        c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle';
        const label = dir < 0 ? `◀ ${road.name}` : `${road.name} ▶`;
        let f = hh * 0.52; c.font = `${f}px "Lilita One"`;
        while (c.measureText(label).width > w * 0.88) c.font = `${(f *= 0.94)}px "Lilita One"`;
        c.fillText(label, w / 2, hh * 0.54);
      }, 48);
      sign.position.set(dir * 1.2, h, 0.5); sign.rotation.z = -dir * 0.03; sign.castShadow = true;
      post.add(sign);
    });
    post.position.set(x, y, z); post.scale.setScalar(1.15);
    group.add(post);
    for (const o of [-6, 6]) { const p = new THREE.Vector3(x + o, y, z + 1); const g = new THREE.Mesh(kinds[use.post].geo(), paint); g.position.copy(p); g.castShadow = true; group.add(g); if (use.post === 'lantern') continue; const f = new THREE.Mesh(kinds.flame.geo(), glow); f.position.copy(p); group.add(f); }
  }

  for (const c of location.caravans ?? []) {
    const len = Math.hypot(c.to[0] - c.from[0], c.to[1] - c.from[1]), dx = (c.to[0] - c.from[0]) / len, dy = (c.to[1] - c.from[1]) / len;
    for (let i = 0; i < c.count; i++) {
      const g = c.animal === 'elephant' ? elephant() : camel(); g.scale.setScalar(c.scale ?? 1.25); group.add(g);
      tick.push((t) => {
        const s = (t * 1.6 + i * (c.gap ?? 10)) % len, x = c.from[0] + dx * s, z = -(c.from[1] + dy * s);
        g.position.set(x, terrain.at(x, z) - 0.1, z); g.rotation.y = Math.atan2(-dx, dy); g.userData.update(t + i);
      });
    }
  }
  (location.balloons ?? []).forEach(([x, y, h, a, b], i) => {
    const g = balloon(a, b); g.scale.setScalar(1.5); group.add(g);
    tick.push((t) => g.position.set(x + Math.sin(t * 0.06 + i) * 12, h + Math.sin(t * 0.3 + i * 2) * 2.5, -y));
  });
  (location.kites ?? []).forEach(([x, y, h, a, b], i) => {
    const g = kite(a, b); g.scale.setScalar(1.7); group.add(g);
    tick.push((t) => { g.position.set(x + Math.sin(t * 0.5 + i) * 7, h + Math.sin(t * 0.9 + i * 2) * 3, -y); g.rotation.z = Math.sin(t * 0.9 + i) * 0.4; });
  });
  return {
    group,
    update(t, focus) {
      tick.forEach((f) => f(t));
      // Strips lost in the haze are not worth drawing.
      for (const m of bandsSeen) m.visible = m.boundingSphere.center.distanceTo(focus) - m.boundingSphere.radius < 420;
    },
  };
}
