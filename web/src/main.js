import * as THREE from 'three';
import './styles.css';
import { locations } from './locations/index.js';
import { World } from './world.js';
import { makeBus } from './bus.js';
import { Hearts } from './hearts.js';
import { Highlight } from './highlight.js';
import { Sound } from './audio.js';
import { Hud } from './hud.js';
import { Voice } from './voice.js';
import { catchBack, keepOffline } from './install.js';
import { language, phoneLanguage, setLanguage, t } from './i18n.js';
import { clamp, damp, lerp, smooth } from './util.js';

const CRUISE = 15;     // metres per second: a relaxed sightseeing pace
const SIDE_SPEED = 11; // how fast the bus can move across the road
const GOLD_WORTH = 5;
const BEFORE_FORK = 120; // where a ride from a fork begins, in metres before it

const store = {
  // The key keeps the game's first name, so stamps survive the rename.
  read() { try { return JSON.parse(localStorage.getItem('heart-bus')) || {}; } catch { return {}; } },
  write(v) { try { localStorage.setItem('heart-bus', JSON.stringify(v)); } catch { /* storage is off: play on */ } },
};
const save = { muted: false, stamps: [], best: {}, routes: [], ...store.read() };

class Game {
  constructor() {
    this.renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('view'), antialias: true, powerPreference: 'high-performance' });
    this.renderer.shadowMap.enabled = true;
    this.maxRatio = Math.min(window.devicePixelRatio || 1, 2);
    this.ratio = this.maxRatio;
    this.camera = new THREE.PerspectiveCamera(60, 1, 0.5, 1900);
    this.glow = new Highlight(this.renderer);
    this.sound = new Sound(save.muted);
    this.bus = makeBus();
    this.bus.group.scale.setScalar(0.9);
    this.location = locations.find((l) => l.id === save.place) ?? locations[0];
    this.voice = new Voice((talking, ok) => { this.sound.hush(talking); this.hud.setTalking(talking, ok); });
    this.hud = new Hud(this, locations, save);
    this.#load();
    this.time = 0; this.keys = new Set(); this.look = { yaw: 0, pitch: 0 };
    this.reset();
    this.state = 'title';
    this.hud.show('title');
    this.#input();
    addEventListener('resize', () => this.resize());
    this.resize();
  }
  #load() {
    this.world = new World(this.location);
    this.hearts = new Hearts(this.world);
    this.world.scene.add(this.bus.group, this.hearts.group);
    this.world.sun.castShadow = this.shadows ?? true;
    this.sound.setTheme(this.location.music);
  }
  /** Swaps the map on the start screen. */
  travel(id) {
    if (id === this.location.id || this.state !== 'title') return;
    const next = locations.find((l) => l.id === id);
    this.world.scene.remove(this.bus.group);
    this.world.dispose(); this.hearts.dispose();
    this.location = next; save.place = id; store.write(save);
    this.#load(); this.resize(); this.title();
  }
  /** Changes the language on the start screen. The map is built again, because its signs and gates carry names. */
  speak(code) {
    if (code === language() || this.state !== 'title') return;
    save.lang = code; store.write(save);
    setLanguage(code, locations);
    this.world.scene.remove(this.bus.group);
    this.world.dispose(); this.hearts.dispose();
    this.#load(); this.resize(); this.hud.relabel(); this.title();
  }
  resize() {
    const w = innerWidth, h = innerHeight;
    this.renderer.setPixelRatio(this.ratio);
    this.renderer.setSize(w, h, false);
    this.glow.resize(w, h);
    this.camera.aspect = w / h;
    this.camera.fov = w > h ? 48 : 60;
    this.camera.updateProjectionMatrix();
    this.hearts.points.material.uniforms.px.value = (h * this.ratio) / (2 * Math.tan((this.camera.fov * Math.PI) / 360));
  }
  reset() {
    Object.assign(this, { seg: this.world.network.start, s: 12, lat: 0, target: 0, speed: 0, side: 0, count: 0, streak: 0, lastHeart: 0, stopped: false, sight: null, visiting: null, yaw: 0, finishTime: 0, rest: 0, slope: 0 });
    this.driven = [this.seg.id]; this.travelled = 0; this.seen = [];
    this.look.yaw = this.look.pitch = 0; this.camHeading = null;
    this.hearts.reset(); this.glow.clear();
    this.hud.closeCard(); this.hud.setHearts(0); this.hud.setStopped(false); this.hud.fork(null);
  }
  /** Starts a ride at the beginning, or just before the fork that leads to the road `to`. */
  start(to) {
    this.sound.start(); this.reset();
    const net = this.world.network, seg = net.segments.find((q) => q.next.some((n) => n.id === to));
    if (seg) {
      this.seg = seg; this.s = seg.length - BEFORE_FORK; this.driven = [seg.id];
      this.travelled = net.start.length + net.start.remaining - BEFORE_FORK - seg.remaining;
    }
    this.state = 'ride'; this.hud.show('ride');
    if (seg) this.steerTo(seg.next[0].id === to ? -1 : 1);
  }
  title() { this.reset(); this.state = 'title'; this.hud.show('title'); }
  pause() { if (this.state === 'ride') { this.state = 'paused'; this.voice.stop(); this.hud.show('paused'); } }
  resume() { if (this.state === 'paused') { this.state = 'ride'; this.hud.show('ride'); } }
  toggleStop() {
    this.stopped = !this.stopped;
    this.hud.setStopped(this.stopped);
    if (!this.stopped && this.finishTime) this.rest = 2;
    if (!this.stopped && this.visiting) {
      // Hand the view over smoothly from the sight back to the road.
      this.visiting = null; this.hud.closeCard();
    }
  }
  toggleMute() { save.muted = !save.muted; store.write(save); this.sound.start(); this.sound.setMuted(save.muted); this.hud.setMuted(save.muted); }
  /** The back button of the phone. Returns false when the app may close. */
  back() {
    if (this.hud.closeHowTo() || this.hud.closePassport() || this.hud.closeForks() || this.hud.closeAtlas()) return true;
    if (this.visiting) { if (!this.hud.closeCard()) this.toggleStop(); return true; }
    if (this.state === 'ride') { this.pause(); return true; }
    if (this.state === 'paused' || this.state === 'finish') { this.title(); return true; }
    return false;
  }
  /** Tapping the glowing sight parks the bus, turns to look and tells you about it. */
  visit() {
    const sight = this.sight;
    if (this.state !== 'ride' || !sight || this.visiting) return;
    this.visiting = sight;
    if (!this.stopped) this.toggleStop();
    if (!this.seen.includes(sight.id)) this.seen.push(sight.id);
    const isNew = !save.stamps.includes(sight.id);
    if (isNew) { save.stamps.push(sight.id); store.write(save); }
    this.sound.chime();
    this.hud.postcard(sight, isNew);
  }
  /** Brings the information back after it was closed to look around. */
  showInfo() { if (this.visiting) this.hud.postcard(this.visiting, false); }
  /** Reads the information aloud. A second tap ends it. */
  listen() {
    const s = this.visiting;
    if (this.voice.talking) this.voice.stop(); else if (s) this.voice.say(`${s.name}. ${s.fact}`);
  }
  steerTo(side) { if (this.forkAhead()) this.target = side * 5; }
  forkAhead() { return this.state === 'ride' && this.seg.next.length > 1 && this.seg.length - this.s < 130; }

  #input() {
    const el = this.renderer.domElement;
    let id = null, x = 0, y = 0, moved = 0, since = 0;
    el.addEventListener('pointerdown', (e) => { if (id !== null) return; id = e.pointerId; x = e.clientX; y = e.clientY; moved = 0; since = e.timeStamp; el.setPointerCapture(id); this.sound.start(); });
    el.addEventListener('pointermove', (e) => {
      if (e.pointerId !== id || this.state !== 'ride') return;
      const dx = e.clientX - x, dy = e.clientY - y, w = Math.min(innerWidth, 560);
      x = e.clientX; y = e.clientY; moved += Math.hypot(dx, dy);
      if (this.stopped) {
        this.look.yaw -= (dx / w) * 2.4;
        this.look.pitch = clamp(this.look.pitch + (dy / w) * 0.9, -0.25, 0.5);
      } else { this.target += (dx / w) * 24; this.hud.steered(); }
    });
    const end = (e) => { if (e.pointerId === id) id = null; };
    el.addEventListener('pointerup', (e) => {
      if (e.pointerId === id && moved < 14 && e.timeStamp - since < 500 && this.glow.hit(e.clientX, e.clientY, this.camera, innerWidth, innerHeight)) this.visit();
      end(e);
    });
    el.addEventListener('pointercancel', end);
    addEventListener('keydown', (e) => {
      if (e.target.closest?.('button') && (e.key === 'Enter' || e.key === ' ')) return;
      if (e.key === 'Escape' && this.visiting && this.hud.closeCard()) return;
      if (e.key === 'Escape') this.state === 'paused' ? this.resume() : this.pause();
      else if (e.key === ' ' && this.state === 'ride') { this.toggleStop(); e.preventDefault(); }
      else if (e.key === 'Enter') this.visiting ? this.showInfo() : this.visit();
      else this.keys.add(e.key);
    });
    addEventListener('keyup', (e) => this.keys.delete(e.key));
    document.addEventListener('visibilitychange', () => { this.sound.setHidden(document.hidden); if (document.hidden) this.pause(); });
    // Keep the screen on during a ride. The browser lets go of it whenever the page is hidden.
    setInterval(() => { if (this.state === 'ride' && !document.hidden && (!this.awake || this.awake.released)) navigator.wakeLock?.request('screen').then((w) => { this.awake = w; }, () => {}); else if (this.state !== 'ride' && this.awake && !this.awake.released) this.awake.release(); }, 2000);
  }

  #drive(dt) {
    const k = this.keys, dir = (k.has('ArrowRight') || k.has('d') ? 1 : 0) - (k.has('ArrowLeft') || k.has('a') ? 1 : 0);
    const last = this.seg.next.length === 0, finish = this.location.finishAt;
    const ending = last && this.s > finish;
    if (dir) {
      this.hud.steered();
      if (this.stopped) this.look.yaw -= dir * dt * 0.9; else this.target += dir * 14 * dt;
    }
    if (ending) this.target = damp(this.target, 0, 2, dt);
    const limit = this.seg.halfWidth(this.s) - 1.9;
    this.target = clamp(this.target, -limit, limit);
    const wish = this.state !== 'ride' ? 0 : this.stopped ? 0 : ending ? Math.max(0, (this.seg.length - 6 - this.s) * 0.7) : CRUISE * (1 - clamp(this.slope, -0.25, 0.25) * 0.9);
    this.speed = damp(this.speed, wish, wish > this.speed ? 1.1 : 2.6, dt);
    const roll = clamp(this.speed / 7, 0, 1);
    const want = clamp((this.target - this.lat) * 4.5, -SIDE_SPEED, SIDE_SPEED) * roll;
    this.side = damp(this.side, want, 9, dt);
    this.lat = clamp(this.lat + this.side * dt, -limit, limit);
    const ds = this.speed * dt;
    this.s += ds; this.travelled += ds;

    if (this.s >= this.seg.length && this.seg.next.length) {
      const next = this.seg.next.length > 1 ? this.seg.next[this.lat < 0 ? 0 : 1] : this.seg.next[0];
      this.s -= this.seg.length;
      this.seg = next;
      this.driven.push(next.id);
      this.hud.road(next.name);
    }
    // Just after a fork both roads overlap, so you can still change your mind.
    if (this.s < 130) for (const sib of this.seg.siblings) {
      const p = this.seg.offset(this.s, this.lat), q = sib.project(p.x, p.z, this.s);
      if (Math.abs(q.lat) < Math.abs(this.lat) - 2.5 && Math.abs(q.lat) < sib.halfWidth(q.s) - 1) {
        this.target += q.lat - this.lat; this.lat = q.lat; this.s = q.s; this.seg = sib;
        this.driven[this.driven.length - 1] = sib.id; this.hud.road(sib.name);
        break;
      }
    }
    if (ending && this.state === 'ride' && !this.finishTime) {
      this.finishTime = this.time; this.sound.fanfare(); this.hud.confetti();
      this.rest = this.seen.includes(this.lastSight?.id) ? 4.6 : 9; // time to tap the last sight
    }
    // The result waits while somebody is reading or looking around.
    if (this.finishTime && this.state === 'ride' && !this.stopped && (this.rest -= dt) < 0) this.#finish();
  }
  /** The sight beyond the finish line. It can be visited for as long as the bus stands there. */
  get lastSight() {
    const end = this.location.segments.find((q) => !q.next.length).id;
    return this.location.sights.filter((q) => q.on === end).sort((a, b) => b.span[1] - a.span[1])[0];
  }
  /** From the result back to the parked bus, to tap the last sight after all. */
  lookBack() { if (this.state === 'finish') { this.state = 'ride'; this.hud.show('ride'); if (!this.stopped) this.toggleStop(); } }
  #finish() {
    this.state = 'finish';
    const id = this.location.id, before = save.best[id] || 0;
    save.best[id] = Math.max(before, this.count);
    const key = `${id}:${this.driven.join('>')}`;
    if (!save.routes.includes(key)) save.routes.push(key);
    store.write(save);
    this.hud.finish({ hearts: this.count, record: this.count > before && before > 0, seen: this.seen, driven: this.driven, left: this.lastSight && !this.seen.includes(this.lastSight.id) ? this.lastSight : null });
  }
  #sights(p) {
    const y = -p.z, now = this.location.sights.find((q) => q.on === this.seg.id && y > q.span[0] && (y < q.span[1] || q === this.lastSight));
    const next = this.visiting ?? (this.state === 'ride' && now ? now : null);
    if (next !== this.sight) {
      this.sight = next;
      if (next) { this.sound.shimmer(); this.hud.sightNear(!save.stamps.length || next === this.lastSight && !this.seen.includes(next.id)); } else this.hud.sightNear(false);
    }
    // Light it up until it has been visited on this ride.
    this.glow.set(next && !this.visiting && !this.seen.includes(next.id) ? this.world.landmarkFor(next) : null);
  }
  activeSegments() { return [this.seg, ...this.seg.siblings.filter(() => this.s < 130), ...this.seg.next, ...(this.seg.length - this.s < 90 ? this.seg.next.flatMap((n) => n.next) : [])].filter((v, i, a) => a.indexOf(v) === i); }

  step(dt) {
    this.time += dt;
    const t = this.time;
    if (this.state !== 'paused') this.#drive(dt);
    const p = this.seg.offset(this.s, this.lat), T = this.world.terrain;
    const turn = Math.atan2(this.side, Math.max(this.speed, 5)) * 0.85;
    const heading = Math.atan2(-p.dx, -p.dz) - turn;
    const fx = -Math.sin(heading), fz = -Math.cos(heading), g = this.bus.group;
    const y = T.base(p.x, p.z) + 0.16, far = this.seg.at(this.s + 24);
    this.slope = damp(this.slope, (T.base(far.x, far.z) + 0.16 - y) / 24, 2.5, dt); // what the road ahead does
    const pitch = Math.atan((T.base(p.x + fx * 2.4, p.z + fz * 2.4) - T.base(p.x - fx * 2.4, p.z - fz * 2.4)) / 4.8);
    const roll = Math.atan((T.base(p.x - fz * 1.4, p.z + fx * 1.4) - T.base(p.x + fz * 1.4, p.z - fx * 1.4)) / 2.8);
    g.rotation.order = 'YXZ'; g.position.set(p.x, y, p.z); g.rotation.y = heading;
    this.bus.update(this.state === 'paused' ? 0 : dt, t, { speed: this.speed, steer: clamp(this.side / SIDE_SPEED, -1, 1), pitch, roll });
    if (this.state === 'ride') {
      this.hearts.collect(this.activeSegments(), { x: p.x, z: p.z, dx: fx, dz: fz }, (h) => {
        this.streak = t - this.lastHeart < 1.3 ? this.streak + 1 : 0; this.lastHeart = t;
        this.count += h.gold ? GOLD_WORTH : 1;
        this.hud.setHearts(this.count, h.gold); this.bus.hop(); this.sound.heart(this.streak, h.gold);
      });
      if (this.speed > 6 && Math.random() < dt * 22) { const o = Math.random() < 0.5 ? -1.35 : 1.35; this.hearts.dust(p.x - fx * 3.2 - fz * o, y, p.z - fz * 3.2 + fx * o); }
    }
    this.#sights(p);
    this.glow.update(dt);
    this.#cameraMove(dt, p, y);
    this.world.update(t, g.position, this.camera);
    this.hearts.update(dt, t, this.activeSegments(), g.position, { x: p.dx, z: p.dz });
    this.hud.fork(this.forkAhead() && !this.visiting ? this.seg.next : null, this.target < 0 ? 0 : 1);
    const left = this.seg.length - this.s + this.seg.remaining;
    this.hud.progress(clamp(this.travelled / (this.travelled + left - (this.seg.length ? 30 : 0)), 0, 1));
  }
  #cameraMove(dt, p, y) {
    const ahead = this.seg.at(this.s + 16);
    const road = Math.atan2(-(p.dx + ahead.dx), -(p.dz + ahead.dz));
    const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
    if (this.camHeading === null) { this.camHeading = road; this.camY = y; this.camLat = this.lat; this.zoom = 0; }
    this.camHeading += wrap(road - this.camHeading) * (1 - Math.exp(-3.2 * dt));
    this.camY = damp(this.camY, y, 5, dt);
    // Turn the view gently towards the sight, never so far that the road is lost.
    let bias = 0;
    if (this.sight) {
      const turn = this.visiting ? 2.4 : this.sight.turn ?? 0.62, [lx, ly] = this.sight.look, d = Math.hypot(lx - p.x, -ly - p.z);
      bias = clamp(wrap(Math.atan2(-(lx - p.x), -(-ly - p.z)) - this.camHeading), -turn, turn) * (this.visiting ? 1 : smooth(14, 45, d));
    }
    if (this.state === 'title') bias = -0.2 + Math.sin(this.time * 0.18) * 0.13;
    this.yaw = damp(this.yaw, bias, 1.1, dt);
    const free = this.stopped ? 1 : 0;
    this.zoom = damp(this.zoom, free, 2, dt);
    if (!this.stopped) { this.look.yaw = damp(wrap(this.look.yaw), 0, 2.5, dt); this.look.pitch = damp(this.look.pitch, 0, 2.5, dt); }
    const h = this.camHeading + this.yaw + this.look.yaw, wide = this.camera.aspect > 1;
    const dist = lerp(wide ? 16 : 22, 17, this.zoom), high = lerp(wide ? 6.8 : 9.6, 7, this.zoom) + this.look.pitch * 14;
    const dx = -Math.sin(h), dz = -Math.cos(h), c = this.camera.position;
    c.set(p.x - dx * dist, this.camY + high, p.z - dz * dist);
    // Look up a climb and down from a hilltop, but not while looking around.
    const lean = this.slope * (1 - this.zoom);
    c.y -= lean * 12;
    c.y = Math.max(c.y, this.world.terrain.at(c.x, c.z) + 2.5);
    this.camera.lookAt(p.x + dx * 26, this.camY + (this.state === 'title' ? 1.5 : 5.2) - this.look.pitch * 10 + lean * 17, p.z + dz * 26);
  }
  render() { this.renderer.render(this.world.scene, this.camera); this.glow.render(this.camera, this.time); }

  run() {
    let last = performance.now(), slow = 0, frames = 0, acc = 0;
    const loop = (now) => {
      requestAnimationFrame(loop);
      const raw = (now - last) / 1000; last = now;
      // The world map covers the whole screen, so the 3D view can rest.
      if (this.hud.atlas.open) { this.hud.atlas.frame(Math.min(raw, 0.05)); acc = frames = 0; return; }
      this.step(Math.min(raw, 0.05));
      this.render();
      // On slower phones, trade a little sharpness for smooth motion.
      if (raw < 0.2) { acc += raw; frames++; }
      if (acc > 2) {
        slow = acc / frames > 1 / 45 ? slow + 1 : 0;
        if (slow >= 2) {
          if (this.ratio > 1) { this.ratio = Math.max(1, this.ratio - 0.25); this.resize(); }
          else if (this.world.sun.castShadow) this.world.sun.castShadow = this.shadows = false;
          slow = 0;
        }
        acc = frames = 0;
      }
    };
    requestAnimationFrame(loop);
  }
}

setLanguage(save.lang ?? phoneLanguage(), locations);
document.getElementById('loading').textContent = t('packing');
document.getElementById('view').setAttribute('aria-label', t('view'));

document.fonts.load('40px "Lilita One"').catch(() => {}).then(() => {
  // Let the loading screen paint before the heavy work starts.
  requestAnimationFrame(() => setTimeout(() => {
    try {
      const game = (window.game = new Game());
      catchBack(() => game.back()); keepOffline();
      if (!location.hash.includes('manual')) game.run();
      document.body.classList.add('ready');
    } catch (e) {
      console.error(e);
      document.getElementById('loading').textContent = t('no3d');
    }
  }, 30));
});
