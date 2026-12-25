// Larger building blocks shared by the maps outside Europe. Each takes `u`, the helpers from parts.js.
import * as THREE from 'three';
import { C } from './parts.js';
export { lathe, strata } from './two.js';
export { minaret, mosque, domed } from './three.js';
import { lathe } from './two.js';

export const shade = (c, f = 0.74) => `#${new THREE.Color(c).multiplyScalar(f).getHexString()}`;

/** Terraces that get smaller, with a stairway up the front. Returns the height of the top. */
export const terraces = (u, n, w, d, h, c, o = {}) => {
  const { shrink = 0.62, stairs = true, sc = shade(c, 1.12), sides = 1, sw = w * 0.2, trim } = o, s = h / n, at = (i) => 1 - (i / n) * shrink;
  for (let i = 0; i < n; i++) { const k = at(i); u.box(w * k, s + (i ? 0.2 : 2), d * k, c, [0, i * s - (i ? 0.2 : 2), 0], { taper: 1 - (o.lean ?? 0.05), low: shade(c, 0.8) }); if (trim) u.box(w * k * 0.985, s * 0.16, d * k * 0.985, trim, [0, (i + 1) * s - s * 0.12, 0]); }
  if (stairs) for (let q = 0; q < sides; q++) u.at([0, 0, 0], () => {
    const D = q % 2 ? w : d, z0 = D / 2 + h * 0.18, z1 = (D / 2) * at(n - 1) - 1, m = Math.round(h / 1.6);
    for (let i = 0; i < m; i++) u.box(sw, h / m + 0.15, 1 + (z0 - z1) / m, sc, [0, (i * h) / m, z0 + ((z1 - z0) * i) / m], { low: shade(c, 0.86) });
    for (const e of [-1, 1]) for (let i = 0; i < m; i += 2) u.box(sw * 0.13, (h / m) * 2 + 0.5, 1 + ((z0 - z1) / m) * 2, c, [e * sw * 0.56, (i * h) / m, z0 + ((z1 - z0) * (i + 0.5)) / m]);
  }, (q * Math.PI) / 2);
  return h;
};
/** A curved Asian roof with lifted corners. */
export const curved = (u, w, d, h, c, p = [0, 0, 0], ridge = Math.max(0.6, w - d) + w * 0.1) => {
  const g = new THREE.LatheGeometry([[1.12, 0.16], [1.0, 0.03], [0.74, 0.26], [0.5, 0.56], [0.34, 1]].map((q) => new THREE.Vector2(...q)), 4).rotateY(Math.PI / 4).toNonIndexed();
  g.scale(w * Math.SQRT1_2, h, d * Math.SQRT1_2); g.computeVertexNormals();
  u.k.add(g, c, { p, low: shade(c, 0.7) }); u.box(ridge * 0.92, h * 0.16, d * 0.12 + 0.3, shade(c, 0.85), [p[0], p[1] + h * 0.97, p[2]]).box(w * 0.98, 0.5, d * 0.98, '#e8b04a', [p[0], p[1] - 0.25, p[2]]);
  for (const s of [-1, 1]) u.ball(h * 0.1, C.gold, [p[0] + s * ridge * 0.46, p[1] + h * 1.14, p[2]], [1, 1.6, 1], { seg: 6, rows: 4 });
  return u;
};
/** Asian hall with columns and one or more roofs. */
export const hall = (u, w, h, d, o = {}) => {
  const { c = '#c8463c', wall = '#8f3a2c', rc = '#e8a83a', base = '#f3ead6', roofs = 1, p = [0, 0, 0], bh = 2, n = Math.max(4, Math.round(w / 5)) } = o;
  u.at(p, () => {
    u.box(w + 5, bh + 1, d + 6, base, [0, -1, 0], { low: shade(base) }).box(w * 0.32, bh * 0.6, 3, base, [0, 0, d / 2 + 4]);
    u.box(w * 0.9, h, d * 0.8, wall, [0, bh, 0]).columns(n, w * 0.96, h, 0.55, c, [0, bh, d / 2 - 0.4]);
    for (let i = 0; i < n - 1; i++) u.box((w / n) * 0.5, h * 0.62, 0.3, i % 2 ? '#e8c07a' : '#6a3a2a', [((i + 0.5) / (n - 1) - 0.5) * w * 0.94, bh, d * 0.4 + 0.1]);
    let y = bh + h;
    for (let i = 0; i < roofs; i++) { const k = 1 - i * 0.18; curved(u, (w + 5) * k, (d + 5) * k, d * 0.42 * (i === roofs - 1 ? 1.15 : 0.62), rc, [0, y, 0]); if (i < roofs - 1) { y += d * 0.3; u.box(w * k * 0.72, d * 0.28, d * k * 0.68, c, [0, y - d * 0.06, 0]); y += d * 0.2; } }
  });
  return u;
};
/** Pagoda of n floors. seg 4 is square, 8 is octagonal. */
export const pagoda = (u, n, w, h, o = {}) => {
  const { c = '#f1e2c8', rc = '#5a6b7e', post = '#b8443a', p = [0, 0, 0], shrink = 0.45, seg = 4, spire = h * 0.18, out = 1.45 } = o, s = h / n;
  u.at(p, () => {
    u.box(w * 1.5, 2.6, w * 1.5, '#d8cdb8', [0, -1.4, 0]);
    for (let i = 0; i < n; i++) {
      const k = 1 - (i / n) * shrink, W = w * k, y = 1 + i * s;
      if (seg === 4) { u.box(W, s, W, c, [0, y, 0]).win(3, 1, W * 0.9, s * 0.8, { y: y + s * 0.16, z: W / 2, d: W, c: post }); for (const x of [-1, 1]) for (const z of [-1, 1]) u.box(W * 0.08, s, W * 0.08, post, [x * W * 0.49, y, z * W * 0.49]); curved(u, W * out, W * out, s * 0.42, rc, [0, y + s * 0.72, 0], W * 0.2); } else {
        u.cyl(W * 0.52, W * 0.54, s, c, [0, y, 0], { seg }).around(seg, W * 0.5, () => u.arch(W * 0.14, s * 0.46, post, [0, y + s * 0.14, 0]), Math.PI / seg); lathe(u, [[W * 0.5 * out, s * 0.1], [W * 0.46 * out, 0], [W * 0.5, s * 0.34]], rc, [0, y + s * 0.72, 0], shade(rc), seg); }
    }
    const y = 1 + h; u.cone(w * (1 - shrink) * 0.55, s * 0.5, rc, [0, y, 0], seg === 4 ? 4 : seg).cyl(0.18, 0.3, spire, C.gold, [0, y + s * 0.3, 0]); for (let i = 0; i < 4; i++) u.cyl(0.7 - i * 0.12, 0.7 - i * 0.12, 0.3, C.gold, [0, y + s * 0.4 + spire * (0.25 + i * 0.16), 0]);
  });
  return u;
};
/** Bell-shaped Buddhist stupa. */
export const stupa = (u, r, c = '#fffaf0', p = [0, 0, 0], tip = c, tall = 1) => {
  u.at(p, () => { u.cyl(r * 1.25, r * 1.32, r * 0.16, c, [0, -0.2, 0], { seg: 24 }).cyl(r * 1.1, r * 1.16, r * 0.14, c, [0, r * 0.12, 0], { seg: 24 }); lathe(u, [[r, 0], [r * 1.02, r * 0.25], [r * 0.93, r * 0.7], [r * 0.66, r * 1.08], [r * 0.3, r * 1.26], [0, r * 1.3]], c, [0, r * 0.26, 0], shade(c, 0.84), 24); u.box(r * 0.5, r * 0.26, r * 0.5, c, [0, r * 1.5, 0]).cone(r * 0.24, r * 1.1 * tall, tip, [0, r * 1.76, 0], 12); for (let i = 0; i < 5; i++) u.cyl(r * (0.23 - i * 0.034), r * (0.24 - i * 0.034), r * 0.06, tip, [0, r * (1.8 + i * 0.16 * tall), 0]); u.ball(r * 0.06, C.gold, [0, r * (1.78 + 1.12 * tall), 0]); });
  return u;
};
/** Glass or concrete tower with window bands. */
export const skyscraper = (u, w, h, c, o = {}) => {
  const { d = w, p = [0, 0, 0], glass = '#86b8d6', taper = 1, r = 0 } = o, n = Math.round(h / 3.4);
  u.at(p, () => { u.box(w, h + 1, d, glass, [0, -1, 0], { taper, low: shade(glass, 0.8) }); for (let i = 0; i < n; i++) { const k = 1 - (1 - taper) * (i / n); u.box(w * k * 1.02, 0.9, d * k * 1.02, c, [0, (i * h) / n, 0]); } for (let i = 0; i <= 4; i++) for (const s of [-1, 1]) if (taper === 1) u.box(0.5, h, 0.4, c, [(i / 4 - 0.5) * w, 0, (s * d) / 2]); u.box(w * taper * 1.04, 1.2, d * taper * 1.04, c, [0, h, 0]); }, r);
  return u;
};
/** Volcano with a crater, on request with snow or smoke. */
export const volcano = (u, r, h, c, o = {}) => {
  const { p = [0, 0, 0], top = 0.13, snow = 0, snowc = '#ffffff', seg = 20, glow } = o, R = (t) => r * (top + (1 - top) * Math.max(0, 1 - t) ** 1.7), rough = (g, f = 0.05) => { const P = g.attributes.position; for (let i = 0; i < P.count; i++) { const a = Math.atan2(P.getX(i), P.getZ(i)), k = 1 + f * Math.sin(a * 9) + f * 0.8 * Math.sin(a * 5 + P.getY(i) * 0.1); P.setX(i, P.getX(i) * k); P.setZ(i, P.getZ(i) * k); } return g; };
  const prof = (a, b, n, e = 0) => Array.from({ length: n + 1 }, (_, i) => { const t = a + ((b - a) * i) / n; return new THREE.Vector2(R(t) + e, t * h); });
  u.k.add(rough(new THREE.LatheGeometry([...prof(-0.03, 1, 9), new THREE.Vector2(r * top * 0.6, h * 0.94), new THREE.Vector2(0, h * 0.93)], seg * 2)), c, { p, low: o.low ?? shade(c, 0.8) });
  if (snow) u.k.add(rough(new THREE.LatheGeometry([...prof(1 - snow, 1.002, 5, 0.7), new THREE.Vector2(r * top * 0.7, h * 0.96)], seg * 2), 0.07), snowc, { p, low: '#d9e6f4' });
  if (glow) u.cyl(r * top * 0.7, r * top * 0.7, 0.6, glow, [p[0], p[1] + h * 0.94, p[2]]);
  return u;
};
/** Puffs of smoke or steam that rise and fade. Return its result from `build`. */
export const smoke = (g, x, y, z, s = 3, color = '#ffffff', rise = 26, n = 7) => {
  const geo = new THREE.SphereGeometry(1, 10, 8), puffs = Array.from({ length: n }, () => { const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color, transparent: true, depthWrite: false })); g.add(m); return m; });
  return (t) => puffs.forEach((m, i) => { const f = (t * 0.12 + i / n) % 1; m.position.set(x + Math.sin(i * 2 + f * 3) * s * 0.7 + f * s * 1.6, y + f * rise, z); m.scale.setScalar(s * (0.5 + f * 1.4)); m.material.opacity = 0.85 * (1 - f) * Math.min(1, f * 6); });
};
/** A cliff with water falling over it into a pool, wide or narrow. */
export const falls = (u, g, w, h, o = {}) => {
  const { fall = 16, rock = '#8a7f6c', grass = '#78b04a', drops = [0], pool = 0.42 } = o, n = Math.ceil(w / 13), gap = (x) => drops.some((q) => Math.abs(x - q) < fall / 2 + 5);
  for (let i = 0; i < n; i++) { const x = ((i + 0.5) / n - 0.5) * w; u.at([x, 0, gap(x) ? -20 : -9 + Math.abs(x / w) * 9], () => u.rock(11.5, h * (gap(x) ? 0.94 : 1.02 + (i % 3) * 0.04), rock, { top: 0.86, grass })); }
  const moving = [];
  for (const q of drops) {
    u.box(fall + 4, h * 0.94, 8, rock, [q, -2, -10], { low: shade(rock) }).water(fall * 0.96, 20, [q, h * 0.94, -13]);
    const m = Math.max(3, Math.round(fall / 2)); for (let i = 0; i < m; i++) u.box(fall / m + 0.2, h * 0.95, 1.6, i % 2 ? '#ffffff' : '#dff3fb', [q + ((i + 0.5) / m - 0.5) * fall, 0, -5.2 + (i % 2) * 0.5], { low: '#cfeaf5' });
    for (let i = 0; i < m; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(fall * 0.13 + 0.8, 9, 7), new THREE.MeshLambertMaterial({ color: '#ffffff', transparent: true, opacity: 0.8 })); b.position.set(q + ((i + 0.5) / m - 0.5) * fall * 1.1, 0.8, -3 + (i % 2) * 2); g.add(b); moving.push([b, i]); }
  }
  u.water(w * 0.8, w * pool, [0, -0.5, w * pool * 0.5 - 4]);
  return (t) => moving.forEach(([b, i]) => { b.scale.setScalar(1 + Math.sin(t * 5 + i * 2) * 0.16); b.position.y = 0.9 + Math.sin(t * 4 + i) * 0.4; });
};
/** Palm for use inside a landmark. */
export const palm = (u, p, s = 1) => u.at(p, () => { u.cyl(0.28, 0.45, 7, '#a87445', [0, -0.3, 0], { seg: 6 }); u.around(7, 0, () => u.at([0, 6.6, 0], () => u.ball(1, '#74b53a', [0, 0.1, 1.9], [0.5, 0.16, 2], { seg: 6, rows: 4, low: '#33752f' }), [0.35, 0, 0])); }, 0, s);
/** Four-legged animal: elephant, giraffe, lion, bison, llama, ox, tiger, bear, zebu. */
export const animal = (u, kind, s = 1, p = [0, 0, 0], r = 0) => {
  const K = { elephant: ['#a9adb4', 2.2, 2.6, 1.4], giraffe: ['#f0b85a', 1.15, 4, 1.1], lion: ['#e2ad5a', 1.05, 1.6, 1.5], ox: ['#7a5a44', 1.35, 1.7, 1.5], llama: ['#fff3de', 0.9, 1.8, 1.4], jaguar: ['#e8a83a', 0.95, 1.4, 1.7], bear: ['#8a5a3c', 1.5, 1.4, 1.4], camel: ['#d9a566', 1.2, 2.8, 1.4] }[kind], [c, w, leg, len] = K, low = shade(c, 0.7);
  u.at(p, () => {
    u.ball(w, c, [0, leg + w * 0.7, 0], [0.85, 0.85, len], { low }); for (const x of [-1, 1]) for (const z of [-1, 1]) u.cyl(w * 0.24, w * 0.22, leg + w * 0.4, c, [x * w * 0.46, 0, z * w * len * 0.62], { seg: 7, low });
    const y = leg + w, z = w * len;
    if (kind === 'giraffe') { u.at([0, y + 0.2, z * 0.8], () => u.cyl(0.3, 0.5, 4.6, c, [0, 0, 0], { seg: 8 }).ball(0.5, c, [0, 4.8, 0.4], [0.8, 0.8, 1.5]).cyl(0.07, 0.07, 0.7, c, [0.2, 5, 0]).cyl(0.07, 0.07, 0.7, c, [-0.2, 5, 0]), [0.22, 0, 0]); for (let i = 0; i < 14; i++) u.ball(0.28, '#a8622e', [Math.cos(i * 2.4) * w * 0.8, leg + w * 0.7 + Math.sin(i * 2.4) * 0.55, (i / 13 - 0.5) * z * 1.6], [0.5, 1, 1], { seg: 6, rows: 4 }); } else if (kind === 'elephant') {
      u.ball(w * 0.62, c, [0, y + w * 0.35, z * 1.02], [1, 1, 0.95], { low }); for (const x of [-1, 1]) { u.ball(w * 0.55, c, [x * w * 0.72, y + w * 0.4, z * 0.86], [0.7, 1, 0.22], { low }); u.tube([[x * 0.55, y, z * 1.25], [x * 0.7, y - 0.6, z * 1.5], [x * 0.6, y - 0.4, z * 1.75]], 0.14, '#fffaf0', 6); } u.tube([[0, y + 0.3, z * 1.35], [0, y - 0.9, z * 1.55], [0, y - 2.4, z * 1.5], [0, y - 3, z * 1.68]], 0.34, c, 12);
    } else {
      const neck = kind === 'llama' ? 1.9 : kind === 'camel' ? 1.8 : 0.4; u.cyl(w * 0.3, w * 0.42, neck + 0.6, c, [0, y, z * 0.75], { seg: 8 }).ball(w * 0.46, kind === 'lion' ? c : c, [0, y + neck + 0.7, z * 0.98], [0.8, 0.85, 1.25], { low });
      if (kind === 'lion') u.ball(w * 0.72, '#a8622e', [0, y + neck + 0.6, z * 0.82], [1, 1, 0.6]); if (kind === 'camel') u.ball(w * 0.5, c, [0, y + w * 0.8, 0], [0.8, 1.2, 0.9]); if (kind === 'ox') { u.ball(w * 0.7, shade(c, 0.8), [0, y + w * 0.3, z * 0.5], [0.9, 1, 0.9]); for (const x of [-1, 1]) u.cone(0.16, 0.9, '#fffaf0', [x * w * 0.4, y + 1.3, z], 6); }
      for (const x of [-1, 1]) u.ball(w * 0.13, shade(c, 0.8), [x * w * 0.28, y + neck + 1.05, z * 0.86], [1, 1.5, 0.7], { seg: 6, rows: 4 }); if (kind === 'jaguar') for (let i = 0; i < 16; i++) u.ball(0.16, '#4a3a34', [Math.cos(i * 2.4) * w * 0.8, leg + w * 0.7 + Math.sin(i * 2.4) * 0.6, (i / 15 - 0.5) * z * 1.6], [0.6, 1, 1], { seg: 5, rows: 3 });
    }
    u.tube([[0, y, -z * 0.9], [0, y - 0.4, -z * 1.15], [0, y - 1.3, -z * 1.2]], 0.1, low, 6);
  }, r, s);
  return u;
};
/** Little sailing boat; its waterline is y = 0. */
export const sail = (u, p, s = 1, c = '#c8463c', cloth = '#fffaf0', r = 0) => u.at(p, () => { u.hull(11, 4.2, c, [0, -0.6, 0]).cyl(0.15, 0.2, 12, C.wood, [0, 1, 0], { seg: 5 }); for (const [z, h] of [[5, 12], [-4.4, 10]]) u.k.tris([[0.1, 2.4, 0], [0.1, h, 0], [0.1, 2.4, z], [0.1, h, 0], [0.1, 2.4, 0], [0.1, 2.4, z]], cloth, { low: shade(cloth, 0.9) }); }, r, s);
/** Round hut with a thatched roof. */
export const hut = (u, p, s = 1, c = '#d8a670', rc = '#d9b35e') => u.at(p, () => u.cyl(3, 3.1, 4, c, [0, -0.4, 0], { seg: 14 }).cone(4.4, 4.4, rc, [0, 3.2, 0], 14).arch(1.7, 2.8, C.dark, [0, 0, 3]), 0, s);
/** Fort with pointed bastions, as built by Spain in the Americas. */
export const bastion = (u, w, h, c, o = {}) => { u.box(w, h + 2, w, c, [0, -2, 0], { taper: 0.96, low: shade(c, 0.8) }); for (const x of [-1, 1]) for (const z of [-1, 1]) u.at([x * w * 0.5, 0, z * w * 0.5], () => u.box(w * 0.3, h + 2.4, w * 0.3, c, [0, -2, 0], { taper: 0.93, low: shade(c, 0.8) }).at([w * 0.1, h, w * 0.1], () => u.cyl(1.3, 1.3, 3, c, [0, 0, 0], { seg: 8 }).dome(1.5, o.tc ?? c, [0, 3, 0], { lantern: false })), Math.atan2(x, z)); u.at([0, 0, 0], () => u.teeth(w * 0.94, w * 0.94, h, c)); u.arch(w * 0.13, h * 0.6, C.dark, [0, 0, w / 2 + 0.1]).box(w * 0.5, h * 0.6, w * 0.4, o.inner ?? C.white, [0, h, -w * 0.12]); return u; };
/** Colourful colonial church with two bell towers. */
export const mission = (u, w, h, c, o = {}) => { const { trim = '#fffaf0', tc = c, th = h * 1.55, top = 'dome', dome = true, dc = tc, l = w * 1.9 } = o; u.church({ w, l, h, rh: h * 0.22, towers: 2, tw: w * 0.36, th, top, tc, c, rc: '#c8664a', spread: 0.42, rose: true, aisles: false }); for (const s of [-1, 1]) { const x = s * (w / 2 + w * 0.36 * 0.42); for (const y of [0.34, 0.66, 0.97]) u.box(w * 0.4, 0.6, w * 0.4, trim, [x, th * y, -w * 0.11]); } for (const y of [0.45, 0.92]) u.box(w * 0.94, 0.7, 1.2, trim, [0, h * y, 0.4]); if (dome) u.cyl(w * 0.34, w * 0.34, h * 0.3, trim, [0, h, -l * 0.72], { seg: 12 }).dome(w * 0.37, dc, [0, h * 1.3, -l * 0.72]); return u; };
/** Long palace front with a middle part and two wings. */
export const palace = (u, w, h, d, c, o = {}) => { const { roof = 'flat', rc = C.slate, mid = 0.24, cols = Math.round(w / 4), rows = 2, trim = C.white } = o; u.house(w, h, d, c, { roof, rc, rh: h * 0.36, cols, rows, trim, arched: o.arched, wc: o.wc }).box(w * 1.01, 0.5, d + 0.8, trim, [0, h * 0.5, 0]); u.house(w * mid, h * 1.22, d + 3, c, { roof: o.midRoof ?? roof, rc, rh: h * 0.4, cols: 3, rows, trim, arched: o.arched, wc: o.wc }); if (o.portico) { u.columns(6, w * mid, h * 0.95, 0.7, trim, [0, 0, d / 2 + 5]).box(w * mid + 3, 1.4, 5, trim, [0, h * 0.95, d / 2 + 3.6]).gable(w * mid + 3, h * 0.28, 5, trim, [0, h * 1.04, d / 2 + 3.6]); } return u; };
