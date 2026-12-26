// Turns a short description of a country into a full map: one fork, five sights, about two minutes.
import * as THREE from 'three';
import { t } from '../i18n.js';
import { Kit, bright, paint, stone } from '../kit.js';
import { banner } from '../landmarks.js';
import { makeRng, smooth } from '../util.js';
import { C, parts } from './parts.js';
import { settings } from './settings.js';

const LANDS = {
  mild: { low: '#93bb4f', high: '#bccb62', steep: '#a99868', green: '#6db244', verge: '#cfa873', road: '#ecd6ae', trees: ['oak', 'poplar'] },
  south: { low: '#c2b65a', high: '#ddca78', steep: '#c99a62', green: '#8cb54a', verge: '#d9a066', road: '#f7dfb0', trees: ['cypress', 'olive'] },
  alpine: { low: '#7fbb4c', high: '#a3cb5c', steep: '#9aa08a', green: '#69b145', verge: '#c7a87c', road: '#ead9b8', trees: ['fir', 'oak'] },
  north: { low: '#86b257', high: '#afc072', steep: '#9c9c88', green: '#6aa94a', verge: '#bfa27c', road: '#e5d6b8', trees: ['fir', 'birch'] },
  snow: { low: '#f3f7fc', high: '#ffffff', steep: '#b9c6d6', green: '#dfeadf', verge: '#cfdbe8', road: '#e6d9c2', trees: ['snowfir', 'snowfir'] },
  bare: { low: '#7f9c55', high: '#9aa66a', steep: '#6f6a66', green: '#74a94f', verge: '#8d857a', road: '#cfc6b6', trees: ['birch', 'birch'] },
  desert: { low: '#dfa964', high: '#f0c987', steep: '#d4925a', green: '#98b54c', verge: '#e3b36a', road: '#fae5ac', trees: ['palmA', 'palmB'] },
  red: { low: '#d98a52', high: '#e8a866', steep: '#b9633c', green: '#9fb14e', verge: '#cf8a58', road: '#f6d9a4', trees: ['gum', 'bush'] },
  savanna: { low: '#d3b458', high: '#e4cb7a', steep: '#bd8f58', green: '#93b548', verge: '#d9a066', road: '#f3d9a2', trees: ['acacia', 'acacia'] },
  steppe: { low: '#c3bf66', high: '#dcd488', steep: '#b39a6c', green: '#90b850', verge: '#cfae78', road: '#efdcb2', trees: ['poplar', 'birch'] },
  tropic: { low: '#6fbf4a', high: '#9bd05a', steep: '#b08a5c', green: '#4fae44', verge: '#dcae78', road: '#f6e0b0', trees: ['palmA', 'jungle'] },
  jungle: { low: '#5cae46', high: '#86c452', steep: '#94805a', green: '#46a03e', verge: '#cc9a68', road: '#efd5a4', trees: ['jungle', 'palmB'] },
  andes: { low: '#b3b45c', high: '#cfc878', steep: '#a08a6a', green: '#7fb24a', verge: '#cda06c', road: '#efdab0', trees: ['poplar', 'bush'] },
  cactus: { low: '#cfae62', high: '#e4c983', steep: '#c1814f', green: '#8fb04c', verge: '#dba468', road: '#f8dfa8', trees: ['cactus', 'bush'] },
  asia: { low: '#8cbf52', high: '#b6cf66', steep: '#a39a78', green: '#6cb248', verge: '#d0a878', road: '#efdab2', trees: ['pine', 'oak'] },
};
const SKIES = {
  day: { top: '#2a86de', mid: '#79c6f3', horizon: '#eef6ee', fog: '#e6efe2' },
  warm: { top: '#2588e2', mid: '#74c8f6', horizon: '#fff0d4', fog: '#f7e6c6' },
  cool: { top: '#3b7fc9', mid: '#8cc3e8', horizon: '#eef3f5', fog: '#dfeaf0' },
};
const HOUSES = {
  south: { colors: ['#f6d9a4', '#f0b987', '#fbe9c8', '#e9a578'], rc: C.tile, roof: 'hip', rh: 2.6 },
  gable: { colors: ['#d8745a', '#f2c879', '#8fb6c9', '#f3e6cc', '#b8604c', '#9fbf8d'], rc: '#8e4a3c', roof: 'gable', rh: 5 },
  nordic: { colors: ['#c8463c', '#f0b84a', '#f7efe0', '#4f86b0', '#c8463c'], rc: '#57606e', roof: 'gable', rh: 5.4 },
  chalet: { colors: ['#b9804f', '#fbf1de', '#a06a42', '#f6e3c4'], rc: '#8a4b34', roof: 'gable', rh: 4.4 },
  white: { colors: ['#fffaf0', '#fff6e2', '#fffdf6'], rc: '#e07a4c', roof: 'hip', rh: 2.2 },
  east: { colors: ['#f7e3b8', '#b9d3c0', '#f3c9b0', '#d8d0ea', '#fbefd6'], rc: '#b5563c', roof: 'side', rh: 4.4 },
  stone: { colors: ['#d9cbb2', '#cbbca4', '#e4d8c2'], rc: '#6b7280', roof: 'side', rh: 4 },
  adobe: { colors: ['#eec48a', '#e2b074', '#f5d6a4', '#d99f68'], roof: 'flat', trim: '#fbe6bd', wc: '#4f7f93', h: 7, vary: 1.6 },
  whitecube: { colors: ['#fffaf0', '#fdf0dc', '#f8e6cc'], roof: 'flat', trim: '#f0d9b0', wc: '#3f7fc4', h: 7, vary: 1.6 },
  asian: { colors: ['#f7ecd8', '#e8d2b0', '#f3e3c6'], rc: '#5f6b78', roof: 'side', rh: 4.6, wc: '#a34a35', h: 6.5, vary: 0.9 },
  thatch: { colors: ['#c98f5c', '#d8a670', '#b97f50'], rc: '#d9b35e', roof: 'side', rh: 6, wc: '#5a3a28', h: 5, vary: 0.4 },
  wood: { colors: ['#b27a4c', '#8fb6a8', '#d9a566', '#c98a6a'], rc: '#a8553a', roof: 'gable', rh: 4.6, h: 6.5, vary: 0.8 },
  colonial: { colors: ['#f7b84e', '#ef7f6a', '#6fc3c4', '#fbe3a4', '#8fcf8a', '#e79ac0'], rc: C.tile, roof: 'side', rh: 3, trim: '#fff8ea', wc: '#fff8ea', h: 7.5, vary: 1 },
  board: { colors: ['#ffffff', '#c8463c', '#8fb6c9', '#f3e0ae'], rc: '#5a6472', roof: 'gable', rh: 4.6, h: 6.5, vary: 1 },
};

const model = (fn, { mat = 'paint' } = {}) => {
  const k = new Kit(), g = new THREE.Group(), hook = fn(parts(k), g);
  g.add(k.mesh(mat === 'bright' ? bright : typeof mat === 'number' ? stone(mat, 0.1) : paint));
  if (typeof hook === 'function') g.userData.update = hook;
  return g;
};

/**
 * Sights come in the order: start, left road, right road, middle, finish.
 * Each is { id, name, fact, r: footprint radius, build(parts), at: 'water' | 'shore', y, s, angle, mat }.
 * `ground: true` with at: 'water' puts the sight on low land in the water, for towns on a canal, a lake or a coast.
 * `flip` mirrors the map, so neighbouring countries feel different.
 */
export function country(d) {
  const f = d.flip ? -1 : 1, rng = makeRng([...d.id].reduce((a, c) => a * 31 + c.charCodeAt(0), 7)), wob = (n) => (rng() - 0.5) * n;
  const [S, L, R, M, E] = d.sights, land = { ...LANDS[d.land ?? 'mild'], ...d.ground }, homes = HOUSES[d.homes ?? 'gable'];
  const X = (list) => list.map(([x, y]) => [x * f, y]);
  const bend = 205 + wob(16), rise = 700 + wob(30);
  const roads = (d.roads ?? [L.name, R.name]);
  const near = (r) => 6 + r;

  // Where each landmark belongs in real life: see settings.js. Water in front and height below push it away from the road.
  const place = (q, i) => {
    const has = new Set((q.by ?? settings[q.id] ?? '').split(' ').filter(Boolean)), front = has.has('river') ? 36 : has.has('lake') ? 48 : has.has('bay') ? 62 : 0;
    const up = has.has('crag') ? 24 : has.has('hill') ? 13 : 0;
    return { has, front, up: (q.y ?? 0) + up, ahead: i === 0 || i === 3, extra: (i === 0 || i === 3 ? 0 : front) + up * (has.has('crag') ? 0.7 : 1.1) };
  };
  const [ps, pl, pr, pm, pe] = d.sights.map(place);
  const slots = [
    { s: S, p: ps, out: [1, 0], hold: [58, 8], at: [22 + S.r + 8 + ps.extra, 268 + S.r * 0.5], face: [-4, 120], on: 'start', span: [82, 262] },
    { s: L, p: pl, out: [-1, 0], hold: [26, 26], at: [-(bend + 12 + near(L.r) + pl.extra), rise + 6 + L.r * 0.25], face: [-bend * 0.7, 560], on: 'left', span: [505, rise] },
    { s: R, p: pr, out: [1, 0], hold: [26, 26], at: [bend + 12 + near(R.r) + pr.extra, rise + 6 + R.r * 0.25], face: [bend * 0.7, 560], on: 'right', span: [505, rise] },
    { s: M, p: pm, out: [-1, 0], hold: [8, 30], at: [-(M.r + 10 + pm.extra), 1246 + M.r * 0.6], face: [0, 1090], on: 'middle', span: [1050, 1222] },
    { s: E, p: pe, out: [0, 1], hold: [70, 70], at: [E.r > 30 ? 0 : 12, 1680 + E.r + pe.extra], face: [0, 1470], on: 'end', span: [1446, 1572] },
  ].map((q) => ({ ...q, at: [q.at[0] * f, q.at[1]], out: [q.out[0] * f, q.out[1]], face: [q.face[0] * f, q.face[1]] }));
  // Local position beside a landmark: `t` along the road, `n` away from it.
  const local = (q, t, n) => (q.out[1] ? [q.at[0] + t, q.at[1] + n] : [q.at[0] + q.out[0] * n, q.at[1] + t]);
  const FAR = 190; // water further away than this no longer shapes the land
  const streams = [], lakes = [];
  for (const q of slots) {
    const { has } = q.p, r = q.s.r + (q.p.up ? q.p.up * 0.6 : 0);
    if (q.p.ahead && (has.has('river') || has.has('bay'))) {
      // Beside a straight road you see a landmark from the side you come from, so the water bends in there.
      const bay = has.has('bay'), w = bay ? 22 : 11.5, c = -(r + 6 + w), tip = w + 1 - q.s.r;
      const path = new THREE.CatmullRomCurve3((bay ? [[c - 14, 640], [c - 8, 160], [c, 40], [c, tip]] : [[c - 6, 640], [c - 4, 150], [c, 40], [c, tip + 16], [c - 19, tip], [c - 40, tip + 18], [c - 48, 70], [c - 66, 170], [c - 70, 640]]).map(([t, n]) => new THREE.Vector3(...local(q, t, n), 0)), false, 'centripetal');
      const pts = path.getSpacedPoints(120).map((v) => [v.x, v.y]);
      streams.push({ q, w, pts, c, box: [Math.min(...pts.map((v) => v[1])) - FAR, Math.max(...pts.map((v) => v[1])) + FAR] });
    } else if (has.has('river') || has.has('bay')) {
      const w = has.has('bay') ? 24 : 11.5, c = -(r + 6 + w), [lo, hi] = q.hold.map((h) => r + h), m = has.has('bay') ? 0 : 5;
      const path = new THREE.CatmullRomCurve3([[-lo - 110, 640], [-lo - 92, 160], [-lo - 26, c + 26], [-lo * 0.55, c - m * 0.3], [0, c + m * 0.4], [hi * 0.55, c - m * 0.3], [hi + 26, c + 26], [hi + 92, 160], [hi + 110, 640]].map(([t, n]) => new THREE.Vector3(...local(q, t, n), 0)), false, 'centripetal');
      const pts = path.getSpacedPoints(110).map((v) => [v.x, v.y]);
      streams.push({ q, w, pts, c, box: [Math.min(...pts.map((v) => v[1])) - FAR, Math.max(...pts.map((v) => v[1])) + FAR] });
    } else if (has.has('lake')) lakes.push(q.p.ahead ? { q, c: -(r + 25), a: r * 0.7 + 12, b: 18, n0: 6 } : { q, c: -(r + 27), a: r * 0.9 + 16, b: 20 });
  }


  // Water: a sea or lake wraps around every sight that asks for it.
  const wet = slots.filter((q) => q.s.at === 'water' || q.s.at === 'shore'), sea = d.sea ?? 'lake';
  const shore = (x, y) => {
    let v = 400;
    for (const q of wet) {
      const [cx, cy] = q.at, gap = q.s.at === 'water' ? -(q.s.r + 7) : q.s.r * 0.5;
      if (q.on === 'end') v = Math.min(v, sea === 'lake' ? Math.max(cy + gap - y, y - cy - q.s.r - 130, Math.abs(x) - 330) : cy + gap - y + 7 * Math.sin(x * 0.03));
      else if (q.on === 'left' || q.on === 'right') {
        const side = Math.sign(cx), edge = Math.abs(cx) + gap + 6 * Math.sin(y * 0.03);
        v = Math.min(v, sea === 'lake' ? Math.max(edge - side * x, side * x - edge - q.s.r * 2 - 120, Math.abs(y - cy) - 190) : edge + smooth(230, 420, Math.abs(y - cy)) * 500 - side * x);
      } else v = Math.min(v, Math.hypot(x - cx, y - cy) - (q.s.r + 16));
    }
    for (const s of streams) if (y > s.box[0] && y < s.box[1]) { let e = 1e9; for (const [px, py] of s.pts) { const g = (x - px) ** 2 + (y - py) ** 2; if (g < e) e = g; } v = Math.min(v, Math.sqrt(e) - s.w); }
    for (const s of lakes) { const [cx, cy] = s.q.p.ahead ? local(s.q, s.c, s.n0) : local(s.q, 0, s.c), [t, n] = s.q.out[1] || s.q.p.ahead ? [x - cx, y - cy] : [y - cy, x - cx]; v = Math.min(v, (Math.hypot(t / s.a, n / s.b) - 1) * s.b); }
    if (d.pond) v = Math.min(v, Math.hypot(x / 1.15, y - 735) - 46);
    return v;
  };
  const hills = d.hills ?? 0;
  const relief = (x, y) => {
    let v = smooth(330, 470, Math.abs(x)) + smooth(1830, 1960, y);
    for (const q of slots) v *= smooth(q.s.r * 1.2, q.s.r * 1.2 + 70, Math.hypot(x - q.at[0], y - q.at[1]));
    return hills * Math.min(1, v) * smooth(20, 90, shore(x, y));
  };

  // Ups and downs of the road. Each sight comes into view from a hilltop and the bus rolls down towards it. Forks lie low.
  const steep = d.peaks ? 1.15 : d.hills ? 1.05 : 0.92, top = (h) => (h + wob(4)) * steep;
  const climbs = [[70, 0], [165, top(11)], [262, 1], [374, 1], [476, top(15)], [600, 1], [700, 2], [805, top(16)], [915, 0], [1035, top(13)], [1150, 1], [1235, 2], [1335, top(16)], [1435, 1], [1495, top(9)], [1580, 1]];

  const landmarks = slots.map((q) => {
    const island = q.s.at === 'water';
    return {
      at: q.at, face: q.face, clear: q.s.r + 10, angle: q.s.angle, scale: q.s.s,
      ...(island && q.s.afloat !== false ? { afloat: true } : { pad: Math.max(14, q.s.r + 4), rise: q.p.up, slope: q.p.has.has('hill') ? q.p.up * 2.6 : q.p.has.has('crag') ? q.p.up * 1.1 : 0 }),
      build: () => model(q.s.ground ? (u, g) => { u.k.cyl(q.s.r + 3, q.s.r + 7, 4, land.high, { p: [0, -3.8, 0], seg: 36, low: land.steep }); return q.s.build(u, g); } : q.s.build, q.s),
    };
  });
  // Whatever else belongs around each landmark: old streets, woods, mountains, bridges and boats.
  const groves = [], woods = d.trees ?? land.trees, extra = (at, face, build, o = {}) => landmarks.push({ type: 'decor', at, face, build: () => model(build), ...o });
  slots.forEach((q, i) => {
    const { has, up } = q.p, r = q.s.r, wide = r + up * 1.2;
    const scatter = (count, from, to, spread, kinds, size) => { for (let j = 0; j < count; j++) { const a = q.out[1] ? (rng() - 0.5) * spread : (rng() - 0.5) * spread * 0.72 + 0.75, e = wide + from + rng() * (to - from), [x, y] = local(q, Math.sin(a) * e, Math.cos(a) * e); groves.push([x, y, kinds[Math.floor(rng() * kinds.length)], size * (0.8 + rng() * 0.6)]); } };
    if (has.has('town')) for (const side of [-1, 1]) {
      const n = 4, t = side * (wide + 28), at = local(q, t, r * 0.35), look = local(q, t * 0.8, -160);
      extra(at, look, (u) => { u.town(n, 10, homes.colors, homes); u.at([side * -4, 0, -15], () => u.town(n - 1, 10, [...homes.colors].reverse(), { ...homes, h: (homes.h ?? 8) + 3 })); }, { pad: n * 5 + 6, clear: n * 5 + 10 });
    }
    if (has.has('forest')) scatter(60, 12, 85, 4.4, woods, 1.35);
    if (has.has('park')) scatter(20, 12, 52, 4.2, woods, 1.15);
    if (has.has('jungle')) scatter(75, 10, 80, 4.6, ['jungle', 'jungle', 'palmA'], 1.45);
    if (has.has('palms')) scatter(26, 10, 55, 4.4, ['palmA', 'palmB'], 1.25);
    if (has.has('mountain')) extra(local(q, 0, wide + 118), local(q, 0, 0), (u) => { for (const [x, z, s] of [[-92, 0, 1], [12, -34, 1.25], [104, 6, 0.9]]) u.peak(78 * s, 96 * s, d.rock ?? '#8f94a3', [x, 0, z], d.snowline ?? (d.peaks ? 0.5 : 0.3)); }, { sink: true });
    if (has.has('hills')) extra(local(q, 0, wide + 88), local(q, 0, 0), (u) => { for (const [x, z, s] of [[-92, 6, 1], [2, -26, 1.25], [96, 0, 1.05]]) u.ball(62 * s, land.low, [x, -14, z], [1.25, 0.72, 0.9], { seg: 22, rows: 12, low: land.steep }); }, { sink: true });
    if (has.has('cliffs')) extra(local(q, 0, wide + 70), local(q, 0, 0), (u) => { for (const [x, z, w, h] of [[-96, 22, 44, 34], [-46, -4, 46, 48], [8, -12, 48, 56], [62, 0, 44, 44], [106, 26, 40, 30]]) u.rock(w, h, d.rock ?? land.steep, { p: [x, 0, z], top: 0.82, grass: land.high }); }, { sink: true });
    if (has.has('dunes')) extra(local(q, 0, wide + 80), local(q, 0, 0), (u) => { for (const [x, z, s] of [[-84, 0, 1], [6, -22, 1.3], [92, 4, 1.1]]) u.ball(64 * s, land.high, [x, -10, z], [1.5, 0.46, 0.8], { seg: 22, rows: 10, low: land.steep }); }, { sink: true });
    const water = streams.find((s) => s.q === q) ?? lakes.find((s) => s.q === q);
    if (has.has('river')) {
      const side = i === 0 || i === 3 ? -1 : i % 2 ? 1 : -1, t = q.p.ahead ? water.c : side * (r * 0.55 + 14), at = q.p.ahead ? local(q, water.c, r * 0.5 + 6) : local(q, t, water.c);
      extra(at, q.p.ahead ? [at[0] + 60, at[1]] : local(q, t + 60 * (q.out[1] ? 0 : 1), water.c + (q.out[1] ? 60 : 0)), (u) => u.at([0, 0, 0], () => {
        const c = d.bridge ?? '#dcc8a2'; u.arches(3, 10, 5.4, 6, c, { p: [0, -1.6, 0], top: 1.3 }).box(35, 1.1, 0.7, C.white, [0, 3.6, 3]).box(35, 1.1, 0.7, C.white, [0, 3.6, -3]);
        for (const s of [-1, 1]) u.at([s * 21, 1.6, 0], () => u.box(11, 1.4, 6, c, [0, 0, 0], { centered: true }), [0, 0, s * -0.36]);
      }, q.out[1] ? Math.PI / 2 : 0), { afloat: true, clear: 20 });
    }
    if (water && !has.has('wild')) for (const [t, n, k] of has.has('bay') ? [[-r * 0.7, -8, 1], [r * 0.15, 8, 1.3], [r * 0.9, -6, 0.9]] : [[(i % 2 ? -1 : 1) * r * 0.35, 0, 0.7]]) landmarks.push({ type: 'decor', at: q.p.ahead ? local(q, water.c + n, t * 0.7) : local(q, t, water.c + n), face: q.p.ahead ? local(q, water.c + n, t + 40) : local(q, t + 40, water.c + n), afloat: true, build: () => {
      const g = new THREE.Group(), b = model((u) => u.at([0, -1.4, 0], () => { u.hull(11, 4.4, ['#c8463c', '#3f7fc4', '#2f8f86'][i % 3]); if (has.has('bay')) u.cyl(0.16, 0.2, 13, C.wood, [0, 1, 0], { seg: 5 }).k.tris([[0.1, 3, 0.4], [0.1, 13, 0.2], [0.1, 3, 5.4], [0.1, 13, 0.2], [0.1, 3, 0.4], [0.1, 3, 5.4], [0.1, 3, -0.4], [0.1, 11, -0.2], [0.1, 3, -4.6], [0.1, 11, -0.2], [0.1, 3, -0.4], [0.1, 3, -4.6]], '#fffaf0', { low: '#e8dcc4' }); else u.figure(3.4, '#ffd23f', [0, 1.4, 0.6], { skin: C.skin }); }, 0, k));
      g.add(b); g.userData.update = (w) => { b.position.y = Math.sin(w * 1.3 + t) * 0.16; b.rotation.z = Math.sin(w * 0.9 + t) * 0.05; }; return g;
    } });
  });
  const homeRow = (x, y, fx, fy, n) => landmarks.push({ type: 'decor', at: [x * f, y], face: [fx * f, fy], pad: n * 5 + 6, clear: n * 5 + 12, build: () => model((u) => u.town(n, 10, homes.colors, homes)) });
  homeRow(-54, 330, -8, 300, 4);
  if (!d.pond) { homeRow(-(bend - 78), rise + 60, -bend, rise + 50, 4); homeRow(bend - 78, rise + 60, bend, rise + 50, 4); }
  homeRow(94, 1090, 16, 1080, 4);
  homeRow(-62, 1500, -8, 1480, 4);
  if (d.peaks) landmarks.push({ type: 'decor', at: [0, 0], face: [0, -100], build: () => model((u) => {
    const spots = [[-470, 420], [-510, 820], [-440, 1240], [470, 300], [500, 760], [455, 1180], [-300, 2010], [-110, 2080], [110, 2060], [310, 1990], [470, 1600], [-480, 1640]];
    spots.forEach(([x, y], i) => { const r = 95 + ((i * 37) % 50); if (shore(x, y) > 40) u.peak(r, r * (d.peaks + ((i * 13) % 5) * 0.07), d.rock ?? '#8f94a3', [x, 0, -y], d.snowline ?? 0.5); });
  }), });
  landmarks.push({ type: 'gate', onRoad: true, at: [0, 60], face: [0, 0], clear: 24, build: () => arch(map.name, false, d.flag) });
  landmarks.push({ type: 'gate', onRoad: true, at: [0, 1582], face: [0, 1400], clear: 24, build: () => arch(t('finishGate'), true, d.flag) });

  const order = f > 0 ? ['left', 'right'] : ['right', 'left'], flowers = d.flowers ?? ['#ff6f91', '#ffd84a', '#ffffff'];
  const map = {
    id: d.id, name: d.name, continent: d.continent ?? 'Europe', cover: (d.sights.find((q) => q.cover) ?? E).id, tagline: d.tagline, music: d.music ?? 'west',
    seed: Math.floor(rng() * 1e6), bounds: [-600, -330, 600, 2160],
    sky: SKIES[d.sky ?? 'day'], sun: { color: '#fff3da', from: [-0.62, 0.72, 0.5] },
    ground: { water: '#3aa3cc', ...land }, shore, relief, climbs, groves,
    green: (x, y) => smooth(60, 14, shore(x, y)) * 0.8,
    segments: [
      { id: 'start', name: d.name, points: X([[0, 0], [0, 120], [-18, 250], [0, 380]]), next: order },
      { id: 'left', name: roads[0], points: X([[0, 380], [-108, 510], [-bend + 6, 630], [-bend, 780], [-112, 925], [0, 1040]]), next: ['middle'] },
      { id: 'right', name: roads[1], points: X([[0, 380], [108, 510], [bend - 6, 630], [bend, 780], [112, 925], [0, 1040]]), next: ['middle'] },
      { id: 'middle', name: M.name, points: X([[0, 1040], [0, 1130], [36, 1235], [32, 1340], [0, 1440]]), next: ['end'] },
      { id: 'end', name: E.name, points: X([[0, 1440], [0, 1530], [0, 1640]]), next: [] },
    ],
    finishAt: 142, landmarks,
    // Keep the line of sight from the road to each landmark open.
    views: slots.flatMap((q) => (q.p.ahead ? [[-4, 0.3], [-4, 0.7], [70, 0.4], [70, 0.75]].map(([d1, k]) => { const x = q.face[0], y = q.face[1] + d1; return [x + (q.at[0] - x) * k, y + (q.at[1] - y) * k, 15 + q.s.r * 0.45]; }) : q.p.front ? [-1.1, -0.55, 0, 0.55, 1.1].map((t) => [...local(q, t * q.s.r, -(q.s.r + 6 + q.p.front)), 19]) : [])).concat(slots.flatMap((q) => [0.35, 0.62, 0.85].map((t) => [q.at[0] + (q.face[0] - q.at[0]) * t, q.at[1] + (q.face[1] - q.at[1]) * t, 12 + q.s.r * 0.55]))),
    scenery: {
      trees: () => d.trees ?? land.trees, rocks: ['greyrock', 'greyrock'], post: 'lantern', fence: 'hedge', pot: 'barrel', shrub: 'flowers', reeds: 'reed',
      roadside: d.roadside ?? [['sheep', 0.05, 7, 16, 1.1], ['hay', 0.03, 8, 16, 1.2]], flowers, fields: d.fields,
    },
    balloons: d.balloons ?? [[-150 * f, 600, 84, flowers[0], '#fff4dc'], [120 * f, 1330, 92, '#2aa7c9', '#ffd54a']],
    sights: slots.map((q) => ({ id: q.s.id, name: q.s.name, fact: q.s.fact, on: q.on, span: q.span, look: q.at, turn: 0.75 })),
  };
  return map;
}

function arch(text, checkered, flag = ['#3f7fc4', '#ffffff', '#d6413c']) {
  const g = model((u) => {
    for (const x of [-14, 14]) u.at([x, -1, 0], () => {
      u.box(4.6, 2, 4.6, C.stone).box(3.2, 15, 3.2, C.white, [0, 2, 0], { low: C.whiteLow }).box(4.4, 0.8, 4.4, C.stone, [0, 17, 0]).ball(1.5, C.gold, [0, 19.2, 0]);
      flag.forEach((c, i) => u.box(3.4, 3.2, 3.4, c, [0, 5 + (flag.length - 1 - i) * 3.2, 0], { low: c }));
    });
  });
  banner(g, text.toUpperCase(), checkered, checkered ? '#e8472f' : '#2f6fb8');
  return g;
}
