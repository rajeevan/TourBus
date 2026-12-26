import map from './worldmap.json';
import flags from './flags.webp';
import { places } from './places.js';
import { t } from './i18n.js';
import { clamp, damp, lerp, smooth } from './util.js';

// The flat world map. Drag and pinch to look around; tap a flag and the bus drives there.
// Everything is drawn in "map units": longitude across, and latitude stretched a little towards the poles.
const RAD = Math.PI / 180;
const up = (lat) => (-1.25 / RAD) * Math.log(Math.tan(Math.PI / 4 + 0.4 * lat * RAD));
const WEST = -172, EAST = 190, NORTH = up(80), SOUTH = up(-57);
const MOST = 46; // closest zoom, in pixels per degree
const REGIONS = [['world', WEST, 78, EAST, -56], ['europe', -11, 62, 42, 36], ['asia', 34, 52, 146, -8], ['africa', -16, 36, 52, -34], ['americas', -126, 56, -36, -46], ['oceania', 110, -4, 180, -47]];
const LAND = ['#8fd07a', '#ffd97f', '#f9b98a', '#a7dba0', '#f7a9a0', '#c9b6ee', '#ffe79c', '#9fd8c8'];
const FW = 46, FH = 34.5, COLS = 10;
const LENS = 23; // size of a magnifying glass

const decode = () => {
  const [sx, sy, tx, ty] = map.t;
  const lines = map.arcs.map((a) => { const out = []; for (let i = 0, x = 0, y = 0; i < a.length; i += 2) { x += a[i]; y += a[i + 1]; out.push([x * sx + tx, up(y * sy + ty)]); } return out; });
  return map.countries.map(([id, polys, [x0, y0, x1, y1]], n) => {
    const path = new Path2D(); let wide = false;
    for (const ring of polys.flat()) {
      const pts = ring.flatMap((i, k) => { const l = i < 0 ? [...lines[~i]].reverse() : lines[i]; return k ? l.slice(1) : l; });
      // Far east Russia and Fiji cross the edge of the map, so let them run on past it.
      const shift = []; let turn = 0;
      pts.forEach(([x], k) => { if (k) { const d = x - pts[k - 1][0]; if (d > 180) turn -= 360; else if (d < -180) turn += 360; } shift.push(turn); });
      const back = Math.min(...shift); if (shift.some(Boolean)) { wide = true; pts.forEach((q, k) => { pts[k] = [q[0] + shift[k] - back, q[1]]; }); }
      pts.forEach(([x, y], k) => (k ? path.lineTo(x, y) : path.moveTo(x, y)));
      path.closePath();
    }
    return { id, path, box: [x0, up(y1), wide ? 200 : x1, up(y0)], color: LAND[(n * 5 + (n >> 3)) % LAND.length], size: (x1 - x0) * (y1 - y0) };
  });
};

const N = 160;
/** The parts of a trip that go over water, as [start, end] from 0 to 1. Takes a list of wet or dry points along the way. */
const crossings = (wet, far) => {
  const runs = [];
  wet.forEach((w, i) => { if (!w) return; const r = runs.at(-1); if (r && (i - r[1]) * far < 1.6 * N) r[1] = i; else runs.push([i, i]); });
  // The bus stays aboard past a small island, and drives over a strait that is too narrow to see.
  return runs.filter(([a, b]) => (b - a) * far > 0.5 * N).map(([a, b]) => [a / N, b / N]);
};

export class Atlas {
  /** `arrive(id)` is called when the bus reaches a flag, `sound` plays the effects. */
  constructor(root, { locations, arrive, sound, progress }) {
    this.arrive = arrive; this.sound = sound; this.progress = progress;
    root.innerHTML = `<canvas></canvas><h2></h2><button class="round shut" data-do="shut"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
      <div class="zoom"><button class="round" data-do="nearer">+</button><button class="round" data-do="wider">−</button></div>
      <button class="surprise" data-do="surprise"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5" fill="#f2385a"/><g fill="#fff"><circle cx="8" cy="8" r="1.9"/><circle cx="16" cy="8" r="1.9"/><circle cx="12" cy="12" r="1.9"/><circle cx="8" cy="16" r="1.9"/><circle cx="16" cy="16" r="1.9"/></g></svg><span></span></button>
      <nav>${REGIONS.map((_, i) => `<button data-do="region" data-region="${i}"></button>`).join('')}</nav>`;
    this.root = root; this.canvas = root.querySelector('canvas'); this.x = this.canvas.getContext('2d');
    this.countries = decode();
    this.sheet = new Image(); this.sheet.src = flags;
    const order = Object.keys(places), sizes = new Map(this.countries.map((c) => [c.id, c.size]));
    this.flags = locations.filter((l) => places[l.id]).map((l) => {
      const [, lon, lat] = places[l.id], n = order.indexOf(l.id);
      return { id: l.id, place: l, X: lon, Y: up(lat), n, size: sizes.get(l.id) ?? 0, grow: 0, pop: 0 };
    }).sort((a, b) => b.size - a.size);
    this.lenses = []; this.view = { x: 10, y: up(40), z: 5 }; this.t = 0; this.open = false;
    this.#touch(); this.relabel();
  }
  relabel() {
    const $ = (q) => this.root.querySelector(q);
    $('h2').textContent = t('whereTo'); $('.surprise span').textContent = t('surprise');
    for (const [q, key] of [['canvas', 'worldMap'], ['.shut', 'closeMap'], ['[data-do=nearer]', 'zoomIn'], ['[data-do=wider]', 'zoomOut']]) $(q).setAttribute('aria-label', t(key));
    this.root.querySelectorAll('nav button').forEach((b, i) => { b.textContent = t(REGIONS[i][0]); });
  }
  show(id) {
    this.open = true; this.lenses = []; this.trip = null; this.goal = null; this.glide = null; this.home = this.flags.find((f) => f.id === id) ?? this.flags[0];
    this.root.hidden = false; this.root.classList.remove('driving'); this.resize();
    const z = clamp((this.h - 60) / (SOUTH - NORTH), this.least, 9);
    Object.assign(this.view, { x: this.home.X, y: this.home.Y, z: z * 0.8 });
    this.bus = { x: this.home.X, y: this.home.Y, dir: 1, tilt: 0, sea: 0, sail: null };
    this.glide = { x: this.home.X, y: this.home.Y, z };
    for (const f of this.flags) f.grow = 0;
    this.frame(0);
  }
  hide() { this.open = false; this.trip = null; this.root.hidden = true; }
  resize() {
    this.w = innerWidth; this.h = innerHeight; this.r = Math.min(devicePixelRatio || 1, 2);
    this.canvas.width = this.w * this.r; this.canvas.height = this.h * this.r;
    this.least = Math.min(this.w / (EAST - WEST), this.h / (SOUTH - NORTH));
  }
  region(i) {
    if (this.trip) return;
    const [, x0, n, x1, s] = REGIONS[i], a = up(n), b = up(s);
    this.glide = { x: (x0 + x1) / 2, y: (a + b) / 2, z: clamp(Math.min(this.w / (x1 - x0), (this.h - 210) / (b - a)), this.least, MOST) };
  }
  zoom(k, px = this.w / 2, py = this.h / 2, soft = false) {
    if (this.trip) return;
    const v = this.view, z = clamp(v.z * k, this.least, MOST), x = v.x + (px - this.w / 2) * (1 / v.z - 1 / z), y = v.y + (py - this.h / 2) * (1 / v.z - 1 / z);
    if (soft) this.glide = { x, y, z }; else { Object.assign(v, { x, y, z }); this.glide = null; }
  }
  toX(x) { return (x - this.view.x) * this.view.z + this.w / 2; }
  toY(y) { return (y - this.view.y) * this.view.z + this.h / 2; }
  #hold() {
    // Keep the map on the screen, and centred where it is smaller than the screen.
    const v = this.view, half = (s) => s / 2 / v.z, fit = (c, a, b, h) => (b - a < 2 * h ? (a + b) / 2 : clamp(c, a + h, b - h));
    v.x = fit(v.x, WEST - 8, EAST + 8, half(this.w)); v.y = fit(v.y, NORTH - 70 / v.z, SOUTH + 90 / v.z, half(this.h));
  }
  /** What is under a finger: a flag first, then the country itself. */
  pick(px, py) {
    let best = null, d = 1e9;
    for (const f of this.flags) {
      const x = this.toX(f.X), y = this.toY(f.Y), big = f.grow > 0.6;
      const dx = Math.max(0, Math.abs(px - x) - (big ? FW / 2 : 5)), dy = Math.max(0, Math.abs(py - (big ? y - 9 - FH / 2 : y)) - (big ? FH / 2 + 6 : 5)), q = Math.hypot(dx, dy) + (big ? 0 : 4);
      if (q < 15 && q < d) { d = q; best = f; }
    }
    if (best) return best;
    const X = this.view.x + (px - this.w / 2) / this.view.z, Y = this.view.y + (py - this.h / 2) / this.view.z;
    this.x.setTransform(1, 0, 0, 1, 0, 0);
    const c = this.countries.find((q) => q.id && X > q.box[0] && X < q.box[2] && Y > q.box[1] && Y < q.box[3] && this.x.isPointInPath(q.path, X, Y, 'evenodd'));
    return c ? this.flags.find((f) => f.id === c.id) ?? null : null;
  }
  tap(px, py) {
    if (this.trip) { this.trip.t = Math.max(this.trip.t, this.trip.time - 0.35); return; }
    const lens = this.lenses.find((q) => Math.hypot(px - q.x, py - q.y) < LENS + 6);
    if (lens) { this.sound.tap?.(); this.#closer(lens.flags); return; }
    const f = this.pick(px, py);
    if (f) this.go(f);
  }
  /** Zooms in until these flags have room. */
  #closer(list) {
    const X = list.map((f) => f.X), Y = list.map((f) => f.Y), x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Y), y1 = Math.max(...Y);
    const z = Math.min((this.w - 90) / Math.max(0.1, x1 - x0), (this.h - 330) / Math.max(0.1, y1 - y0));
    this.glide = { x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: clamp(Math.max(z, this.view.z * 1.8), this.least, MOST) }; this.fling = null;
  }
  /** Drives to a country picked by chance, first of all one that was not visited yet. */
  surprise() {
    if (this.trip) return;
    const others = this.flags.filter((f) => f !== this.home), fresh = others.filter((f) => !this.progress(f.id).visited), from = fresh.length ? fresh : others;
    this.go(from[Math.floor(Math.random() * from.length)]);
  }
  go(f) {
    if (typeof f === 'string') f = this.flags.find((q) => q.id === f);
    this.sound.start?.(); this.sound.tap?.();
    if (f === this.home) { f.pop = 1; this.trip = { to: f, t: 0, time: 0.45, still: true, z0: this.view.z, from: { ...this.view } }; this.root.classList.add('driving'); return; }
    const a = this.home, dx = f.X - a.X, dy = f.Y - a.Y, far = Math.hypot(dx, dy), bend = Math.min(12, far * 0.16) * (dx >= 0 ? -1 : 1) * (Math.abs(dy) > Math.abs(dx) * 1.6 ? 0.6 : 1);
    const mx = (a.X + f.X) / 2 - (dy / (far || 1)) * bend, my = (a.Y + f.Y) / 2 + (dx / (far || 1)) * bend;
    const at = (t) => [(1 - t) ** 2 * a.X + 2 * t * (1 - t) * mx + t * t * f.X, (1 - t) ** 2 * a.Y + 2 * t * (1 - t) * my + t * t * f.Y];
    this.x.setTransform(1, 0, 0, 1, 0, 0);
    const land = (X, Y) => this.countries.some((c) => X >= c.box[0] && X <= c.box[2] && Y >= c.box[1] && Y <= c.box[3] && this.x.isPointInPath(c.path, X, Y, 'evenodd'));
    const sails = crossings(Array.from({ length: N + 1 }, (_, i) => !land(...at(i / N))), far);
    const z1 = clamp(this.view.z, 9, 24), wide = clamp(Math.min((this.w * 0.62) / Math.max(4, Math.abs(dx)), (this.h * 0.42) / Math.max(4, Math.abs(dy))), this.least, 24);
    this.trip = { to: f, at, sails, t: 0, time: clamp(1.9 + far / 45, 2, 5), wide: Math.min(wide, 22), z1, from: { ...this.view }, mid: [(a.X + f.X) / 2, (a.Y + f.Y) / 2] };
    this.glide = null; this.root.classList.add('driving');
  }
  #touch() {
    const c = this.canvas, on = new Map(); let moved = 0, since = 0, gap = 0;
    c.addEventListener('pointerdown', (e) => { c.setPointerCapture(e.pointerId); on.set(e.pointerId, [e.clientX, e.clientY]); if (on.size === 1) { moved = 0; since = e.timeStamp; } else moved = 99; gap = 0; this.glide = null; this.fling = null; });
    c.addEventListener('pointermove', (e) => {
      const p = on.get(e.pointerId); if (!p) return;
      const dx = e.clientX - p[0], dy = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY; moved += Math.hypot(dx, dy);
      if (this.trip) return;
      const k = 1 / on.size; this.view.x -= (dx * k) / this.view.z; this.view.y -= (dy * k) / this.view.z;
      if (on.size === 2) { const [a, b] = [...on.values()], g = Math.hypot(a[0] - b[0], a[1] - b[1]); if (gap) this.zoom(g / gap, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); gap = g; }
      else this.speed = [dx, dy, e.timeStamp];
    });
    const end = (e, ok) => {
      if (!on.delete(e.pointerId)) return; gap = 0;
      if (on.size) return;
      if (ok && moved < 12 && e.timeStamp - since < 600) this.tap(e.clientX, e.clientY);
      else if (this.speed && e.timeStamp - this.speed[2] < 60) this.fling = [this.speed[0] * 40, this.speed[1] * 40];
    };
    c.addEventListener('pointerup', (e) => end(e, true)); c.addEventListener('pointercancel', (e) => end(e, false));
    c.addEventListener('wheel', (e) => { e.preventDefault(); this.zoom(Math.exp(-e.deltaY * 0.0015), e.clientX, e.clientY); }, { passive: false });
  }

  frame(dt) {
    this.t += dt;
    const v = this.view, T = this.trip;
    if (T) this.#ride(dt);
    else if (this.glide) {
      const g = this.glide; v.z = Math.exp(damp(Math.log(v.z), Math.log(g.z), 6, dt)); v.x = damp(v.x, g.x, 6, dt); v.y = damp(v.y, g.y, 6, dt);
      if (Math.abs(Math.log(v.z / g.z)) < 0.002 && Math.hypot(v.x - g.x, v.y - g.y) * v.z < 0.5) this.glide = null;
    } else if (this.fling) {
      v.x -= (this.fling[0] * dt) / v.z; v.y -= (this.fling[1] * dt) / v.z;
      this.fling = this.fling.map((q) => damp(q, 0, 4, dt)); if (Math.hypot(...this.fling) < 8) this.fling = null;
    }
    this.#hold(); this.#draw(dt);
    if (T && T.t >= T.time + 0.55 && !T.done) { T.done = true; this.arrive(T.to.id); }
  }
  #ride(dt) {
    const T = this.trip, v = this.view, b = this.bus; T.t += dt;
    if (T.still) { v.x = lerp(T.from.x, T.to.X, smooth(0, T.time, T.t)); v.y = lerp(T.from.y, T.to.Y, smooth(0, T.time, T.t)); return; }
    const k = smooth(0.25, T.time - 0.1, T.t), [x, y] = T.at(k), [x2, y2] = T.at(Math.min(1, k + 0.01)), [x1, y1] = T.at(Math.max(0, k - 0.01));
    T.k = k; b.x = x; b.y = y;
    const dx = x2 - x1, dy = y2 - y1;
    if (Math.abs(dx) > 1e-6) b.dir = dx > 0 ? 1 : -1;
    b.tilt = damp(b.tilt, clamp(Math.atan2(dy, Math.abs(dx) + 1e-6), -0.42, 0.42), 8, dt);
    const sail = T.sails.find(([s, e]) => k >= s && k <= e);
    if (sail && b.sail !== sail && k < 0.97) this.sound.horn?.();
    b.sail = sail; b.sea = damp(b.sea, sail ? 1 : 0, 12, dt);
    // Lean back to see the whole trip, follow the bus, then come closer on arrival.
    const out = smooth(0, 0.3, T.t / T.time), inn = smooth(0.62, 1, T.t / T.time);
    v.z = Math.exp(lerp(lerp(Math.log(T.from.z), Math.log(T.wide), out), Math.log(T.z1), inn));
    const cx = lerp(T.mid[0], x, 0.6), cy = lerp(T.mid[1], y, 0.6);
    v.x = lerp(lerp(T.from.x, cx, out), T.to.X, inn); v.y = lerp(lerp(T.from.y, cy, out), T.to.Y - 10 / v.z, inn);
    if (k > 0.985 && !T.there) { T.there = true; T.to.pop = 1; this.sound.chime?.(); }
  }

  #draw(dt) {
    const c = this.x, v = this.view, { w, h, r } = this, z = v.z;
    c.setTransform(r, 0, 0, r, 0, 0);
    const sea = c.createLinearGradient(0, 0, 0, h); sea.addColorStop(0, '#5cc3ee'); sea.addColorStop(1, '#3aa5dc');
    c.fillStyle = sea; c.fillRect(0, 0, w, h);
    this.#waves();
    this.#land();
    const T = this.trip;
    if (T && !T.still) {
      const line = (a, b, dash, color, wide) => { c.beginPath(); for (let i = 0; i <= 60; i++) { const [X, Y] = T.at(lerp(a, b, i / 60)); c.lineTo(this.toX(X), this.toY(Y)); } c.setLineDash(dash); c.lineCap = 'round'; c.lineWidth = wide; c.strokeStyle = color; c.stroke(); c.setLineDash([]); };
      line(0, 1, [], 'rgba(255,255,255,.4)', 9); line(0, T.k ?? 0, [], '#fff', 9); line(0, T.k ?? 0, [1, 11], '#f0602a', 5);
    }
    this.#flags(dt);
    this.#drawLenses();
    this.#docked();
    this.#bus();
  }
  /** The land is kept as a picture, and only painted again when the view has moved far enough. */
  #land() {
    const v = this.view, { w, h, r } = this, z = v.z, still = !this.trip && !this.glide && !this.fling;
    let L = this.land;
    const M = 0.25, fits = L && L.w === w && L.h === h && z / L.z < 1.25 && z / L.z > 0.8 && Math.abs(v.x - L.x) * L.z < (w * (1 + 2 * M) - (w * L.z) / z) / 2 && Math.abs(v.y - L.y) * L.z < (h * (1 + 2 * M) - (h * L.z) / z) / 2;
    if (!fits || (still && L.z !== z)) {
      const cv = L?.cv ?? document.createElement('canvas'), W = w * (1 + 2 * M), H = h * (1 + 2 * M);
      if (cv.width !== Math.ceil(W * r) || cv.height !== Math.ceil(H * r)) { cv.width = Math.ceil(W * r); cv.height = Math.ceil(H * r); }
      L = this.land = { cv, w, h, W, H, x: v.x, y: v.y, z };
      const c = cv.getContext('2d'), world = (dy = 0) => c.setTransform(z * r, 0, 0, z * r, (W / 2 - v.x * z) * r, (H / 2 - v.y * z + dy) * r);
      c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height);
      const x0 = v.x - W / 2 / z, x1 = v.x + W / 2 / z, y0 = v.y - H / 2 / z, y1 = v.y + H / 2 / z;
      const seen = this.countries.filter((q) => q.box[2] > x0 && q.box[0] < x1 && q.box[3] > y0 && q.box[1] < y1);
      c.lineJoin = 'round';
      // Shallow water, then the edge of the land, then the land.
      world(); c.strokeStyle = 'rgb(134,212,243)'; c.lineWidth = (6 + z * 0.35) / z; for (const q of seen) c.stroke(q.path);
      world(2 + Math.min(4, z * 0.3)); c.fillStyle = '#c0925a'; for (const q of seen) c.fill(q.path, 'evenodd');
      world(); c.lineWidth = Math.min(1.6, 0.5 + z * 0.08) / z; c.strokeStyle = 'rgba(255,255,255,.85)';
      const live = new Set(this.flags.map((f) => f.id));
      for (const q of seen) { c.fillStyle = live.has(q.id) ? q.color : '#efe2bd'; c.fill(q.path, 'evenodd'); c.stroke(q.path); }
    }
    const k = z / L.z;
    this.x.drawImage(L.cv, w / 2 + (L.x - v.x) * z - (L.W / 2) * k, h / 2 + (L.y - v.y) * z - (L.H / 2) * k, L.W * k, L.H * k);
  }
  #waves() {
    const c = this.x, v = this.view, step = Math.max(9, 100 / v.z);
    const s = 2 ** Math.round(Math.log2(step / 10)) * 10;
    c.strokeStyle = 'rgba(255,255,255,.34)'; c.lineWidth = 2; c.lineCap = 'round'; c.beginPath();
    for (let i = Math.floor((v.x - this.w / 2 / v.z) / s); i * s < v.x + this.w / 2 / v.z; i++) for (let j = Math.floor((v.y - this.h / 2 / v.z) / s); j * s < v.y + this.h / 2 / v.z; j++) {
      const x = this.toX((i + (j & 1) * 0.5) * s) + Math.sin(this.t * 0.7 + i + j) * 4, y = this.toY(j * s);
      c.moveTo(x - 9, y); c.quadraticCurveTo(x - 4.5, y - 5, x, y); c.quadraticCurveTo(x + 4.5, y - 5, x + 9, y);
    }
    c.stroke();
  }
  #flags(dt) {
    const c = this.x, z = this.view.z, taken = [], names = z > 6.5, target = this.trip?.to;
    const first = (f) => (f === target ? 2 : f === this.home ? 1 : 0), box = (q) => { const half = names ? Math.max(FW / 2, q.f.place.name.length * 3.2) + 1 : FW / 2 + 2; return [q.x - half, q.y - FH - 13, q.x + half, q.y + (names ? 13 : 0)]; };
    const cross = (a, b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];
    const all = this.flags.map((f) => ({ f, x: this.toX(f.X), y: this.toY(f.Y) })).sort((a, b) => first(b.f) - first(a.f));
    // A flag shows in full when there is room for it. Otherwise it is a dot until you come closer.
    for (const q of all) { const b = box(q); q.full = q.f === target || !taken.some((t) => cross(t, b)); if (q.full) taken.push(b); }
    this.#lenses(all, box, cross, dt);
    for (const q of all) { q.f.grow = damp(q.f.grow, q.full ? 1 : 0, 14, dt || 1); q.f.pop = damp(q.f.pop, 0, 3, dt); }
    const items = all.filter((q) => q.x > -60 && q.x < this.w + 60 && q.y > -30 && q.y < this.h + 80);
    items.sort((a, b) => a.y - b.y);
    for (const { f, x, y } of items) {
      if (f.grow < 0.5 && !f.under) { c.beginPath(); c.arc(x, y, 5.5, 0, 7); c.fillStyle = '#fff'; c.fill(); c.beginPath(); c.arc(x, y, 3.4, 0, 7); c.fillStyle = this.progress(f.id).visited ? '#3aa655' : '#f2385a'; c.fill(); }
    }
    for (const { f, x, y } of items) if (f.grow > 0.05) {
      const s = f.grow * (1 + f.pop * 0.5 * Math.abs(Math.sin(f.pop * 9)));
      c.save(); c.translate(x, y); c.scale(s, s);
      c.fillStyle = 'rgba(60,40,20,.25)'; c.beginPath(); c.ellipse(0, 0, 9, 3.6, 0, 0, 7); c.fill();
      const on = f === target || f === this.home, t = -9 - FH;
      c.fillStyle = on ? '#f0602a' : '#fff'; c.shadowColor = 'rgba(60,30,10,.35)'; c.shadowBlur = 5 * this.r; c.shadowOffsetY = 2 * this.r;
      c.beginPath(); c.roundRect(-FW / 2 - 3, t - 3, FW + 6, FH + 6, 8); c.moveTo(-6, t + FH + 2); c.lineTo(0, 0); c.lineTo(6, t + FH + 2); c.fill(); c.shadowColor = 'transparent';
      c.save(); c.beginPath(); c.roundRect(-FW / 2, t, FW, FH, 5); c.clip();
      if (this.sheet.complete) c.drawImage(this.sheet, (f.n % COLS) * 96, Math.floor(f.n / COLS) * 72, 96, 72, -FW / 2, t, FW, FH);
      c.restore();
      // A tick for a country you have been to, on gold once every sight there is found.
      const been = this.progress(f.id);
      if (been.visited) {
        c.beginPath(); c.arc(FW / 2, t, 9, 0, 7); c.fillStyle = been.full ? '#f5a800' : '#3aa655'; c.fill(); c.lineWidth = 2; c.strokeStyle = '#fff'; c.stroke();
        c.beginPath(); c.moveTo(FW / 2 - 4, t + 0.4); c.lineTo(FW / 2 - 1.1, t + 3.3); c.lineTo(FW / 2 + 4.2, t - 3); c.lineWidth = 2.6; c.lineCap = c.lineJoin = 'round'; c.stroke();
      }
      if (names && f.grow > 0.6) { c.font = '14px "Lilita One"'; c.textAlign = 'center'; c.textBaseline = 'top'; c.lineWidth = 4; c.strokeStyle = 'rgba(255,250,235,.95)'; c.strokeText(f.place.name, 0, 4); c.fillStyle = '#5a3418'; c.fillText(f.place.name, 0, 4); }
      c.restore();
    }
  }
  /** Where many flags have no room, one magnifying glass stands in for them. Tapping it zooms in. */
  #lenses(all, box, cross, dt) {
    for (const f of this.flags) f.under = false;
    const old = this.lenses; this.lenses = [];
    if (this.trip || this.view.z > MOST * 0.6) return;
    let rest = all.filter((q) => !q.full); const REACH = 46, near = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
    for (;;) {
      let group = []; for (const q of rest) { const g = rest.filter((o) => near(q, o) < REACH); if (g.length > group.length) group = g; }
      if (group.length < 3) break;
      rest = rest.filter((q) => !group.includes(q));
      const mid = { x: group.reduce((a, q) => a + q.x, 0) / group.length, y: group.reduce((a, q) => a + q.y, 0) / group.length }, twin = this.lenses.find((l) => near(l, mid) < LENS * 2 + 8);
      if (twin) twin.group.push(...group); else this.lenses.push({ ...mid, group });
    }
    const home = all.find((q) => q.f === this.home), b = home && box(home), keep = b && [Math.min(b[0], home.x - 32), b[1], Math.max(b[2], home.x + 32), home.y + 62];
    for (const l of this.lenses) {
      const around = (x, y) => [x - LENS - 2, y - LENS - 2, x + LENS + 2, y + LENS + 2];
      // Step aside for the bus and its flag. Other flags make room and go under the glass.
      if (keep && cross(keep, around(l.x, l.y))) {
        const spots = [[keep[0] - LENS - 4, l.y], [keep[2] + LENS + 4, l.y], [l.x, keep[1] - LENS - 4], [l.x, keep[3] + LENS + 4]].filter(([x, y]) => !this.lenses.some((o) => o !== l && near(o, { x, y }) < LENS * 2 + 4));
        [l.x, l.y] = spots.sort((p, q) => near(l, { x: p[0], y: p[1] }) - near(l, { x: q[0], y: q[1] }))[0] ?? [l.x, l.y];
      }
      for (const q of all) if (q.full && q.f !== this.home && cross(box(q), around(l.x, l.y))) { q.full = false; l.group.push(q); }
      l.flags = l.group.map((q) => q.f); for (const f of l.flags) f.under = true;
      const was = old.find((o) => o.flags?.some((f) => l.flags.includes(f))); l.grow = damp(was?.grow ?? 0, 1, 12, dt || 1);
    }
  }
  #drawLenses() {
    const c = this.x;
    for (const l of this.lenses) {
      if (l.x < -40 || l.x > this.w + 40 || l.y < -40 || l.y > this.h + 40) continue;
      c.save(); c.translate(l.x, l.y); c.scale(l.grow, l.grow); c.lineCap = 'round';
      c.shadowColor = 'rgba(60,30,10,.35)'; c.shadowBlur = 5 * this.r; c.shadowOffsetY = 2 * this.r;
      c.strokeStyle = '#8a4a22'; c.lineWidth = 8; c.beginPath(); c.moveTo(12, 12); c.lineTo(22, 22); c.stroke();
      c.fillStyle = '#fff'; c.beginPath(); c.arc(-2, -2, 19, 0, 7); c.fill(); c.shadowColor = 'transparent';
      c.fillStyle = '#d3f0fb'; c.beginPath(); c.arc(-2, -2, 16.5, 0, 7); c.fill(); c.strokeStyle = '#f0602a'; c.lineWidth = 4; c.beginPath(); c.arc(-2, -2, 18, 0, 7); c.stroke();
      c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = 2.6; c.beginPath(); c.arc(-2, -2, 12.6, 3.5, 4.5); c.stroke();
      c.fillStyle = '#5a3418'; c.font = '17px "Lilita One"'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(l.flags.length, -2, -1);
      c.restore();
    }
  }
  /** A ferry waits where the road meets the water, and stays behind on the other side. */
  #docked() {
    const T = this.trip; if (!T || T.still || this.bus.sail) return;
    const c = this.x, k = T.k ?? 0;
    const dock = (sail) => (k < sail[0] ? sail[0] : sail[1]), away = (sail) => { const [x, y] = T.at(dock(sail)); return Math.hypot(this.toX(x) - this.toX(this.bus.x), this.toY(y) - this.toY(this.bus.y)); };
    for (const sail of [...T.sails].sort((a, b) => away(a) - away(b)).slice(0, 1)) {
      const here = dock(sail), [x, y] = T.at(here), [x2] = T.at(Math.min(1, here + 0.01)), [x1] = T.at(Math.max(0, here - 0.01)), px = this.toX(x), py = this.toY(y);
      c.save(); c.globalAlpha = 1 - smooth(110, 190, away(sail));
      if (c.globalAlpha > 0.01) { c.translate(px, py); c.scale(x2 > x1 ? 0.8 : -0.8, 0.8); c.rotate(Math.sin(this.t * 2.2) * 0.03); this.#ferryBack(); this.#ferryFront(); }
      c.restore();
    }
  }
  // The ferry sails to the right. The bus stands on the deck, between the back and the front.
  #ferryBack() {
    const c = this.x, box = (x, y, w, h, r, col) => { c.fillStyle = col; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
    c.strokeStyle = '#8a9aa6'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(-31, -9); c.lineTo(44, -9); for (let x = -28; x < 46; x += 9) { c.moveTo(x, -9); c.lineTo(x, 4); } c.stroke();
    box(-56, -28, 21, 33, [5, 5, 0, 0], '#ffffff'); box(-58, -31, 25, 4, 2, '#1f93b2');
    for (let i = 0; i < 2; i++) box(-53 + i * 8.6, -24, 6.4, 7, 2, '#7cc7e2');
    for (let i = 0; i < 3; i++) { c.fillStyle = '#7cc7e2'; c.beginPath(); c.arc(-51 + i * 5.8, -9, 1.9, 0, 7); c.fill(); }
    box(-51, -44, 10, 14, [2, 2, 0, 0], '#e8433c'); box(-51, -40, 10, 3.6, 0, '#ffffff');
    for (let i = 0; i < 3; i++) { const f = (this.t * 0.7 + i / 3) % 1; c.fillStyle = `rgba(255,255,255,${0.75 * (1 - f)})`; c.beginPath(); c.arc(-46 - f * 15, -48 - f * 13, 2.4 + f * 4.6, 0, 7); c.fill(); }
  }
  #ferryFront() {
    const c = this.x, hull = (top, bottom, col) => { const at = (y) => (y - 1) / 17; c.fillStyle = col; c.beginPath(); c.moveTo(-60 + at(top) * 7, top); c.lineTo(58 - at(top) * 16, top); c.lineTo(58 - at(bottom) * 16, bottom); c.lineTo(-60 + at(bottom) * 7, bottom); c.closePath(); c.fill(); };
    hull(1, 18, '#fffaf0'); hull(8, 11, '#1f93b2'); hull(12, 18, '#e8433c');
    c.strokeStyle = '#6b7f8c'; c.lineWidth = 2.6; c.lineCap = 'round'; c.beginPath(); c.moveTo(-60, 1); c.lineTo(58, 1); c.stroke();
    c.beginPath(); c.moveTo(56, 1); c.lineTo(56, -15); c.lineWidth = 1.8; c.stroke();
    c.fillStyle = '#ffd23f'; c.beginPath(); c.moveTo(56, -15); c.lineTo(45, -11.5 + Math.sin(this.t * 6)); c.lineTo(56, -8); c.fill();
    c.strokeStyle = '#e8fbff'; c.lineWidth = 3.4; c.beginPath();
    for (let i = 0; i < 8; i++) { const x = -62 + i * 15; c.moveTo(x, 18); c.quadraticCurveTo(x + 7, 13 + Math.sin(this.t * 6 + i) * 2, x + 14, 18); } c.stroke();
  }
  #bus() {
    const c = this.x, b = this.bus, T = this.trip, going = T && !T.still && T.t < T.time;
    const x = this.toX(b.x), y = this.toY(b.y), hop = going ? Math.abs(Math.sin(this.t * 13)) * 2.2 * (1 - b.sea) + Math.sin(this.t * 4) * 2 * b.sea : 0;
    c.save(); 
    // The bus parks just below the flag, where it hides neither the flag nor the name.
    const parked = !T || T.still ? 1 : 1 - smooth(0, 0.35, T.t) + smooth(T.time - 0.3, T.time, T.t);
    c.translate(x, y + parked * (this.view.z > 6.5 ? 56 : 42));
    const size = 1.12 - 0.32 * b.sea; c.scale(b.dir * size, size); c.rotate(b.tilt * (1 - b.sea * 0.75) + (going ? Math.sin(this.t * 2.6) * 0.035 * b.sea : 0));
    const aboard = b.sail && going ? 1 - smooth(T.time - 0.25, T.time, T.t) : 0;
    if (aboard) { c.globalAlpha = aboard; this.#ferryBack(); c.globalAlpha = 1; }
    c.save();
    c.fillStyle = `rgba(50,30,15,${0.28 * (1 - b.sea)})`; c.beginPath(); c.ellipse(0, 1, 27, 5, 0, 0, 7); c.fill();
    c.translate(0, -hop);
    const box = (X, Y, W, H, R, col) => { c.fillStyle = col; c.beginPath(); c.roundRect(X, Y, W, H, R); c.fill(); };
    c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); c.roundRect(-26, -29, 52, 27, [8, 11, 5, 5]); c.stroke();
    box(-19, -35, 13, 6, 2, '#2f8f86'); box(-5, -34, 11, 5, 2, '#8a3a66'); box(7, -33, 8, 4, 2, '#e8a83a');
    box(-26, -29, 52, 27, [8, 11, 5, 5], '#f0602a'); box(-26, -13, 52, 2.6, 0, '#fff1d2'); box(-26, -7, 52, 5, [0, 0, 5, 5], '#c8431a');
    for (let i = 0; i < 4; i++) box(-22 + i * 9.6, -25, 7.6, 9, 2, '#a9e0f2'); box(17, -25, 7.4, 10, [2, 6, 2, 2], '#c9effa');
    c.fillStyle = '#f2385a'; c.beginPath(); c.moveTo(-1, -3.4); c.bezierCurveTo(-9, -9, -5, -13.5, -1, -10); c.bezierCurveTo(3, -13.5, 7, -9, -1, -3.4); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 1.2; c.stroke();
    for (const wx of [-15, 14]) { c.fillStyle = '#38302e'; c.beginPath(); c.arc(wx, -2, 6, 0, 7); c.fill(); c.fillStyle = '#fff1d2'; c.beginPath(); c.arc(wx, -2, 2.8, 0, 7); c.fill(); }
    c.restore();
    if (aboard) { c.globalAlpha = aboard; this.#ferryFront(); }
    c.restore();
  }
}
