// Building blocks for European landmarks. `parts(kit)` returns helpers that all add to that kit.
// Units are metres on a toy scale; fronts face +z and everything stands on y = 0.
import * as THREE from 'three';
import { arch, onion } from '../landmarks-india.js';

export const C = {
  stone: '#e8d9b8', stoneLow: '#b49a72', grey: '#c3c1bd', greyLow: '#8b8884', dark: '#4a3a34', white: '#fff8ea', whiteLow: '#d8cdbb',
  brick: '#c8664a', brickLow: '#8e3f2e', slate: '#5a6b7e', tile: '#d9683f', tileLow: '#a3452a', copper: '#6fb8a0', copperLow: '#46897a',
  gold: '#f7c63f', glass: '#8fd0e6', wood: '#9a6440', woodLow: '#653c25', red: '#d6413c', blue: '#3f7fc4', green: '#5fae48', water: '#49b4d2', skin: '#f1c39a',
};
const shade = (c, f = 0.74) => `#${new THREE.Color(c).multiplyScalar(f).getHexString()}`;

export function parts(k) {
  const u = {
    k, C,
    at(p, fn, r = 0, s = 1) { k.group({ p, r: Array.isArray(r) ? r : [0, r, 0], s }, () => fn(u)); return u; },
    around(n, radius, fn, start = 0) { for (let i = 0; i < n; i++) { const a = start + (i / n) * Math.PI * 2; k.group({ p: [Math.sin(a) * radius, 0, Math.cos(a) * radius], r: [0, a, 0] }, () => fn(i, u)); } return u; },
    row(n, gap, fn) { for (let i = 0; i < n; i++) k.group({ p: [(i - (n - 1) / 2) * gap, 0, 0] }, () => fn(i, u)); return u; },
    box(w, h, d, c = C.stone, p = [0, 0, 0], o = {}) { k.box(w, h, d, c, { p, ...o }); return u; },
    cyl(t, b, h, c = C.stone, p = [0, 0, 0], o = {}) { k.cyl(t, b, h, c, { p, ...o }); return u; },
    ball(r, c, p, s = [1, 1, 1], o = {}) { k.ball(r, c, { p, s, ...o }); return u; },
    cone(r, h, c, p = [0, 0, 0], seg = 12) { k.add(new THREE.ConeGeometry(r, h, seg).translate(0, h / 2, 0), c, { p, flat: seg < 7 }); return u; },
    /** Four-sided pointed roof. */
    pyr(w, d, h, c, p = [0, 0, 0]) { k.add(new THREE.ConeGeometry(Math.SQRT1_2, 1, 4).rotateY(Math.PI / 4).translate(0, 0.5, 0).scale(w, h, d), c, { p, flat: true }); return u; },
    onion(r, c, p, o = {}) { onion(k, r, c, p, { low: shade(c), seg: 14, ...o }); return u; },
    arch(w, h, c = C.dark, p = [0, 0, 0], r = 0, depth = 0.25) { arch(k, w, h, c, p, [0, r, 0], depth); return u; },
    dome(r, c, p, o = {}) {
      k.add(new THREE.SphereGeometry(r, o.seg ?? 20, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, o.tall ?? 1, 1), c, { p, low: o.low ?? shade(c) });
      if (o.lantern !== false) { const y = p[1] + r * (o.tall ?? 1); u.cyl(r * 0.13, r * 0.17, r * 0.32, o.lc ?? C.white, [p[0], y - r * 0.03, p[2]], { seg: 8 }).cone(r * 0.19, r * 0.34, o.tip ?? c, [p[0], y + r * 0.29, p[2]], 8); }
      return u;
    },
    /** Roof with a ridge from front to back, so the gable faces +z. Turn it with `r`. */
    gable(w, h, d, c, p = [0, 0, 0], r = 0) {
      const a = w / 2, z = d / 2, A = [-a, 0, z], B = [a, 0, z], T = [0, h, z], D = [-a, 0, -z], E = [a, 0, -z], F = [0, h, -z];
      k.tris([A, B, T, E, D, F, B, E, F, B, F, T, D, A, T, D, T, F], c, { p, r: [0, r, 0], low: shade(c) }); return u;
    },
    /** Rows of windows on the front, or on all four sides when `d` is given. */
    win(cols, rows, w, h, o = {}) {
      const { y = 1.5, z = 0, c = '#5d7f96', d, ww = Math.min(1.5, (w / cols) * 0.5), wh = (h / rows) * 0.55 } = o;
      const side = (n, width, zz) => { for (let i = 0; i < n; i++) for (let j = 0; j < rows; j++) { const q = [((i + 0.5) / n - 0.5) * width, y + (j * h) / rows, zz - 0.08]; o.arched ? arch(k, ww, wh * 1.15, c, q) : k.box(ww, wh, 0.22, c, { p: q, low: shade(c) }); } };
      side(cols, w, z);
      if (d) { const m = Math.max(1, Math.round((cols * d) / w)); for (const s of [-1, 1]) k.group({ r: [0, (s * Math.PI) / 2, 0] }, () => side(m, d, w / 2)); }
      return u;
    },
    /** A building. roof: flat, gable, side (ridge across), hip, mansard. */
    house(w, h, d, c, o = {}) {
      const { p = [0, 0, 0], r = 0, roof = 'side', rc = C.tile, rh = h * 0.5, cols = Math.max(1, Math.round(w / 3)), rows = Math.max(1, Math.round(h / 4)), door = true, wc = '#5d7f96' } = o;
      k.group({ p, r: [0, r, 0] }, () => {
        k.box(w, h + 1, d, c, { p: [0, -1, 0], low: o.low ?? shade(c, 0.82) });
        u.win(cols, rows, w * 0.94, h - 1.2, { y: 1.5, z: d / 2, c: wc, d, arched: o.arched });
        if (door) u.arch(Math.min(2, w * 0.24), Math.min(3.2, h * 0.5), o.dc ?? C.wood, [0, 0, d / 2 + 0.02]);
        if (roof === 'gable') u.gable(w + 0.8, rh, d + 0.6, rc, [0, h, 0]);
        else if (roof === 'side') u.gable(d + 0.9, rh, w + 0.6, rc, [0, h, 0], Math.PI / 2);
        else if (roof === 'hip') k.box(w + 1, rh, d + 1, rc, { p: [0, h, 0], taper: Math.max(0.05, 1 - d / w), taperZ: 0.05, low: shade(rc) });
        else if (roof === 'mansard') k.box(w + 0.6, rh, d + 0.6, rc, { p: [0, h, 0], taper: 0.86, taperZ: 0.7, low: shade(rc) });
        else k.box(w + 0.7, 0.7, d + 0.7, o.trim ?? C.white, { p: [0, h, 0] });
        if (o.trim && roof !== 'flat') k.box(w + 0.6, 0.45, d + 0.6, o.trim, { p: [0, h - 0.4, 0] });
      });
      return u;
    },
    /** Crenellations around a square or round top. */
    teeth(w, d, y, c, round = false) {
      if (round) return u.around(10, w, () => k.box(w * 0.3, w * 0.28, w * 0.16, c, { p: [0, y, -w * 0.08] }));
      const n = Math.max(2, Math.round(w / 2.4)), m = Math.max(2, Math.round(d / 2.4));
      for (const s of [-1, 1]) { for (let i = 0; i < n; i++) k.box(w / n * 0.55, 1.2, 0.8, c, { p: [((i + 0.5) / n - 0.5) * w, y, s * (d / 2 - 0.4)] }); for (let i = 0; i < m; i++) k.box(0.8, 1.2, d / m * 0.55, c, { p: [s * (w / 2 - 0.4), y, ((i + 0.5) / m - 0.5) * d] }); }
      return u;
    },
    /** A tower. shape: sq, round, oct. top: cone, pyr, onion, dome, teeth, flat, spire. */
    tower(w, h, c, o = {}) {
      const { p = [0, 0, 0], shape = 'sq', top = 'pyr', tc = C.slate, th = w * 1.3, taper = 0.95, rows = Math.max(1, Math.round(h / 7)), wc = C.dark } = o, seg = shape === 'oct' ? 8 : 14, r = w / 2;
      k.group({ p, r: [0, o.r ?? 0, 0] }, () => {
        if (shape === 'sq') k.box(w, h + 1, w, c, { p: [0, -1, 0], taper, low: o.low ?? shade(c) }); else k.add(new THREE.CylinderGeometry(r * taper, r, h + 1, seg).translate(0, (h - 1) / 2, 0), c, { flat: seg === 8, low: o.low ?? shade(c) });
        for (let i = 0; i < rows; i++) for (let a = 0; a < 4; a++) k.group({ r: [0, (a * Math.PI) / 2, 0] }, () => arch(k, w * 0.2, Math.min(3, h / rows * 0.42), wc, [0, h * ((i + 0.45) / rows), r * (shape === 'oct' ? 0.93 : 1) * (1 - (1 - taper) * ((i + 0.45) / rows)) - 0.08]));
        const e = w * taper;
        if (o.band !== false) shape === 'sq' ? k.box(e * 1.12, w * 0.08, e * 1.12, o.bc ?? c, { p: [0, h - w * 0.08, 0] }) : k.cyl(e * 0.56, e * 0.56, w * 0.08, o.bc ?? c, { p: [0, h - w * 0.08, 0], seg });
        if (top === 'pyr' || top === 'spire') u.pyr(e * 1.14, e * 1.14, top === 'spire' ? w * 3 : th, tc, [0, h, 0]);
        else if (top === 'cone') u.cone(e * 0.62, th, tc, [0, h, 0], seg);
        else if (top === 'onion') { k.cyl(e * 0.3, e * 0.4, w * 0.24, c, { p: [0, h, 0], seg: 10 }); u.onion(e * 0.44, tc, [0, h + w * 0.22, 0]); }
        else if (top === 'dome') u.dome(e * 0.52, tc, [0, h, 0], { lantern: o.lantern });
        else if (top === 'teeth') shape === 'sq' ? u.teeth(e * 1.12, e * 1.12, h, c) : u.teeth(e * 0.54, 0, h, c, true);
        if (o.flag) { const y = h + (top === 'teeth' || top === 'flat' ? 0 : th); k.cyl(0.1, 0.1, w * 0.7 + 1, '#eee', { p: [0, y, 0], seg: 5 }); k.box(w * 0.4 + 0.6, w * 0.22 + 0.4, 0.1, o.flag, { p: [w * 0.2 + 0.4, y + w * 0.4 + 0.4, 0] }); }
        if (o.clock) for (let a = 0; a < 4; a++) k.group({ r: [0, (a * Math.PI) / 2, 0] }, () => u.clock(w * 0.3, [0, h - w * 0.62, r * taper + 0.05]));
      });
      return u;
    },
    clock(r, p) { k.add(new THREE.CylinderGeometry(r, r, 0.3, 18).rotateX(Math.PI / 2), C.gold, { p }).add(new THREE.CylinderGeometry(r * 0.84, r * 0.84, 0.34, 18).rotateX(Math.PI / 2), '#fffdf4', { p, low: '#fffdf4' }).box(r * 0.1, r * 0.7, 0.4, C.dark, { p }).box(r * 0.5, r * 0.1, 0.4, C.dark, { p: [p[0] + r * 0.25, p[1], p[2]] }); return u; },
    cross(h, c, p) { k.box(h * 0.12, h, h * 0.12, c, { p }).box(h * 0.6, h * 0.12, h * 0.12, c, { p: [p[0], p[1] + h * 0.6, p[2]] }); return u; },
    /** Church with the nave running back from a front that can carry one, two or no towers. */
    church(o = {}) {
      const { w = 14, l = 34, h = 15, c = C.stone, rc = C.slate, rh = 8, towers = 2, tw = 6, th = 28, top = 'spire', tc = rc, toph = 9 } = o;
      k.box(w, h + 1, l, c, { p: [0, -1, -l / 2], low: shade(c) }); u.gable(w + 0.8, rh, l + 0.4, rc, [0, h, -l / 2]);
      k.tris([[-w / 2, h, 0.25], [w / 2, h, 0.25], [0, h + rh, 0.25]], c, { low: c });
      if (o.aisles !== false) k.box(w * 1.6, h * 0.5 + 1, l * 0.86, c, { p: [0, -1, -l * 0.52], low: shade(c) }).box(w * 1.64, 1, l * 0.88, rc, { p: [0, h * 0.5, -l * 0.52], taper: 0.9 });
      for (const s of [-1, 1]) for (let i = 0; i < 5; i++) k.group({ p: [s * w * 0.5, h * 0.58, -l * (0.16 + i * 0.17)], r: [0, (s * Math.PI) / 2, 0] }, () => arch(k, w * 0.15, h * 0.34, '#5d7f96', [0, 0, 0]));
      if (towers === 1) u.tower(tw, th, c, { p: [0, 0, o.tz ?? 0], top, tc, th: toph, clock: o.clock });
      if (towers === 2) for (const s of [-1, 1]) u.tower(tw, th, c, { p: [s * (w / 2 + tw * (o.spread ?? 0.2)), 0, -tw * 0.3], top, tc, th: toph, clock: o.clock });
      const z = towers === 1 ? (o.tz ?? 0) + tw / 2 : tw * 0.2 + 0.1;
      if (towers !== 1) { k.box(w * 0.9, h, 1, c, { p: [0, 0, z - 0.6], low: shade(c) }); if (o.rose !== false) k.add(new THREE.CylinderGeometry(w * 0.17, w * 0.17, 0.4, 16).rotateX(Math.PI / 2), '#4f77a8', { p: [0, h * 0.74, z] }).add(new THREE.TorusGeometry(w * 0.17, 0.3, 5, 16), C.white, { p: [0, h * 0.74, z + 0.15] }); }
      u.arch(w * 0.32, h * 0.42, C.white, [0, 0, z]).arch(w * 0.22, h * 0.34, C.wood, [0, 0, z + 0.2]);
      return u;
    },
    /** A wall of arches: bridges, aqueducts and arcades. */
    arches(n, span, h, depth, c, o = {}) {
      const { p = [0, 0, 0], pier = span * 0.22, rise = 1, top = span * 0.2 } = o, W = n * span + pier, s = new THREE.Shape();
      s.moveTo(-W / 2, 0); s.lineTo(W / 2, 0); s.lineTo(W / 2, h); s.lineTo(-W / 2, h); s.lineTo(-W / 2, 0);
      const a = (span - pier) / 2, spring = Math.max(0.05, h - top - a * rise);
      for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * span, q = new THREE.Path(); q.moveTo(x - a, 0.02); q.lineTo(x - a, spring); q.absellipse(x, spring, a, a * rise, Math.PI, 0, true); q.lineTo(x + a, 0.02); q.lineTo(x - a, 0.02); s.holes.push(q); }
      k.add(new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 7 }).translate(0, 0, -depth / 2), c, { p, low: o.low ?? shade(c) });
      return u;
    },
    columns(n, w, h, r, c = C.white, p = [0, 0, 0]) { for (let i = 0; i < n; i++) k.cyl(r * 0.84, r, h, c, { p: [p[0] + (n > 1 ? i / (n - 1) - 0.5 : 0) * w, p[1], p[2]], seg: 9, low: shade(c, 0.85) }).box(r * 2.5, r * 0.6, r * 2.5, c, { p: [p[0] + (n > 1 ? i / (n - 1) - 0.5 : 0) * w, p[1] + h - r * 0.3, p[2]] }); return u; },
    /** Greek or Roman temple. */
    temple(w, d, h, o = {}) {
      const { nx = 6, nz = 10, c = '#f3e2bd', roof = true, p = [0, 0, 0] } = o, r = (w / nx) * 0.27, low = shade(c, 0.78);
      k.group({ p }, () => {
        for (let i = 0; i < 3; i++) k.box(w + 5 - i * 1.4, 0.9, d + 5 - i * 1.4, c, { p: [0, i * 0.8 - 0.3, 0], low });
        for (const s of [-1, 1]) { u.columns(nx, w - r * 2, h, r, c, [0, 2, s * (d / 2 - r)]); for (let i = 1; i < nz - 1; i++) if (!o.ruin || (i * 7 + (s > 0 ? 3 : 0)) % 5) u.columns(1, 0, h, r, c, [s * (w / 2 - r), 2, (i / (nz - 1) - 0.5) * (d - r * 2)]); }
        if (o.cella !== false) k.box(w * 0.6, h, d * 0.7, c, { p: [0, 2, 0], low });
        k.box(w + 1, h * 0.2, d + 1, c, { p: [0, h + 2, 0], low });
        if (roof) { u.gable(w + 2, h * 0.36, d + 2, o.rc ?? c, [0, h * 1.2 + 2, 0]); k.tris([[-w * 0.4, h * 1.24 + 2, d / 2 + 1.1], [w * 0.4, h * 1.24 + 2, d / 2 + 1.1], [0, h * 1.5 + 2, d / 2 + 1.1]], shade(c, 0.86), { low: shade(c, 0.8) }); }
      });
      return u;
    },
    /** Walls with corner towers and a gatehouse. */
    fort(w, d, h, c, o = {}) {
      const { tw = 7, th = h * 1.6, shape = 'round', top = 'teeth', tc = C.tile, toph } = o;
      for (const s of [-1, 1]) { k.box(w, h + 2, 2.4, c, { p: [0, -2, (s * d) / 2], low: shade(c) }).box(2.4, h + 2, d, c, { p: [(s * w) / 2, -2, 0], low: shade(c) }); for (const q of [-1, 1]) u.tower(tw, th, c, { p: [(s * w) / 2, 0, (q * d) / 2], shape, top, tc, th: toph ?? tw * 1.1, flag: o.flag && s === q ? o.flag : undefined }); }
      const n = Math.round(w / 2.6); for (let i = 0; i < n; i++) k.box(1.4, 1.2, 1, c, { p: [((i + 0.5) / n - 0.5) * w, h, d / 2 + 0.7] });
      if (o.gate !== false) { k.box(8, h * 1.25, 5, c, { p: [0, -1, d / 2 + 1], low: shade(c) }); u.teeth(8.4, 5.4, h * 1.25 - 1, c); u.arch(4, h * 0.7, C.dark, [0, 0, d / 2 + 3.5]); }
      return u;
    },
    /** A rugged hill or cliff to stand things on; its flat top is at height h. */
    rock(r, h, c = '#a99a84', o = {}) {
      const g = new THREE.CylinderGeometry(r * (o.top ?? 0.72), r, h + 5, 14, 4), P = g.attributes.position;
      for (let i = 0; i < P.count; i++) { const y = P.getY(i) / (h + 5); if (y < 0.49) { const a = (i % 15) % 14, f = 1 + Math.sin(a * 12.9 + Math.round(y * 4) * 2.3) * 0.09; P.setX(i, P.getX(i) * f); P.setZ(i, P.getZ(i) * f); } }
      k.add(g.translate(0, (h - 5) / 2, 0), c, { p: o.p ?? [0, 0, 0], s: o.s ?? [1, 1, 1], flat: true, low: o.low ?? shade(c, 0.7) });
      if (o.grass !== false) k.cyl(r * (o.top ?? 0.72) * 1.01, r * (o.top ?? 0.72) * 1.05, 0.8, o.grass ?? '#86b452', { p: [(o.p ?? [0])[0], h - 0.5, (o.p ?? [0, 0, 0])[2]], s: o.s ?? [1, 1, 1], seg: 14 });
      return u;
    },
    boulder(r, c, p, s = [1, 0.8, 1]) { k.add(new THREE.IcosahedronGeometry(r, 1), c, { p, s, r: [r, r * 2, 0], flat: true, low: shade(c, 0.68) }); return u; },
    /** A mountain with a snowy top. */
    peak(r, h, c = '#8f94a3', p = [0, 0, 0], snow = 0.55, seg = 7) {
      const g = (rr, hh, y, f) => { const q = new THREE.ConeGeometry(rr, hh, seg, 4), P = q.attributes.position; for (let i = 0; i < P.count; i++) { const t = 0.5 - P.getY(i) / hh; const a = Math.atan2(P.getX(i), P.getZ(i)); const j = 1 + f * Math.sin(a * 3 + t * 5 + r) * t; P.setX(i, P.getX(i) * j); P.setZ(i, P.getZ(i) * j); } return q.translate(0, y + hh / 2, 0); };
      k.add(g(r, h, -3, 0.22), c, { p, flat: true, low: shade(c, 0.72) });
      if (snow) { const f = snow; k.add(g(r * f * 1.05, h * f * 1.02, h * (1 - f) - 3 + 0.6, 0.24), '#ffffff', { p, flat: true, low: '#d5e2f2' }); }
      return u;
    },
    water(w, d, p = [0, 0, 0], c = C.water) { k.box(w, 0.6, d, c, { p: [p[0], p[1] - 0.2, p[2]], low: c }); return u; },
    pool(r, p = [0, 0, 0], rim = C.stone) { k.cyl(r, r, 1.2, rim, { p: [p[0], p[1] - 0.3, p[2]], seg: 24 }).cyl(r * 0.92, r * 0.92, 1.3, C.water, { p: [p[0], p[1] - 0.25, p[2]], seg: 24, low: C.water }); return u; },
    /** Simple rounded person, for statues and passers-by. */
    figure(h, c, p = [0, 0, 0], o = {}) {
      k.group({ p, s: h / 4, r: [0, o.r ?? 0, 0] }, () => {
        k.cyl(0.42, 0.95, 2.6, c, { seg: 10, low: shade(c) }).ball(0.72, c, { p: [0, 2.5, 0], s: [1, 0.8, 0.8] }).ball(0.5, o.skin ?? c, { p: [0, 3.5, 0], seg: 10 });
        for (const s of [-1, 1]) { const up = o.arms === 'up' || (o.arms === 'one' && s > 0); k.add(new THREE.CapsuleGeometry(0.19, 1.3, 3, 7), c, { p: [s * (up ? 0.95 : 0.78), up ? 3.4 : 1.95, 0.1], r: [0, 0, s * (up ? -0.45 : 0.18)] }); }
      });
      return u;
    },
    horse(s, c, p = [0, 0, 0], r = 0) {
      k.group({ p, s, r: [0, r, 0] }, () => { k.ball(1.1, c, { p: [0, 3.4, 0], s: [0.8, 0.85, 1.6] }).add(new THREE.CapsuleGeometry(0.42, 1.5, 3, 8), c, { p: [0, 4.6, 1.7], r: [0.55, 0, 0] }).ball(0.5, c, { p: [0, 5.6, 2.45], s: [0.75, 0.8, 1.5] }); for (const x of [-0.5, 0.5]) for (const z of [-1.1, 1.1]) k.cyl(0.24, 0.17, 2.9, c, { p: [x, 0, z], seg: 6 }); k.cyl(0.1, 0.3, 1.8, c, { p: [0, 2.4, -1.8], r: [-0.35, 0, 0], seg: 6 }); });
      return u;
    },
    pedestal(w, h, c = C.grey) { k.box(w * 1.3, 0.8, w * 1.3, c, { low: shade(c) }).box(w, h, w, c, { p: [0, 0.8, 0], taper: 0.92, low: shade(c) }).box(w * 1.12, 0.5, w * 1.12, c, { p: [0, h + 0.8, 0] }); return u; },
    /** Boat hull, bow towards -z. */
    hull(l, w, c, p = [0, 0, 0], r = 0) { k.group({ p, r: [0, r, 0] }, () => k.add(new THREE.SphereGeometry(1, 14, 7, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), c, { s: [w / 2, w * 0.45, l / 2], p: [0, w * 0.4, 0], low: shade(c, 0.6) }).add(new THREE.CylinderGeometry(1, 1, 0.12, 14), '#e2b67c', { s: [w * 0.48, 1, l * 0.49], p: [0, w * 0.38, 0] })); return u; },
    tris(points, c) { k.tris(points, c, { low: c }); return u; },
    tube(points, r, c, seg = 24) { const q = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))); k.add(new THREE.TubeGeometry(q, seg, r, 6), c, { low: shade(c, 0.85) }); return u; },
    ring(r, t, c, p = [0, 0, 0], rot = [0, 0, 0], arc = Math.PI * 2) { k.add(new THREE.TorusGeometry(r, t, 6, 32, arc), c, { p, r: rot }); return u; },
    tree(kind, s = 1, p = [0, 0, 0]) { k.group({ p, s }, () => (kind === 'fir' ? (k.cyl(0.3, 0.4, 2, C.wood, { seg: 5 }), u.cone(2.4, 4.5, '#3f8a4c', [0, 1.4, 0], 8).cone(1.8, 4, '#4a9a55', [0, 3.8, 0], 8)) : kind === 'cypress' ? k.add(new THREE.SphereGeometry(1, 8, 7).scale(1.2, 5, 1.2).translate(0, 5, 0), '#3f7f47', { low: '#235533' }) : k.cyl(0.4, 0.55, 3, C.wood, { seg: 6 }).ball(2.4, '#7cba48', { p: [0, 4.6, 0], seg: 8, rows: 6, low: '#3c7f38' }))); return u; },
    town(n, gap, colors, o = {}) { return u.row(n, gap, (i) => u.house(gap * 0.98, (o.h ?? 8) + ((i * 5) % 4) * (o.vary ?? 1.2), o.d ?? 9, colors[i % colors.length], { rc: C.tile, wc: '#5d7f96', ...o, dc: [C.wood, C.blue, C.green, C.red][i % 4] })); },
  };
  return u;
}
