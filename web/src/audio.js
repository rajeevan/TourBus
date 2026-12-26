// All sound is synthesised, so there are no audio files to ship or license.
const BEAT = 60 / 92 / 2;
/** Each location names one of these. Notes count steps of the scale; null is a rest. */
const THEMES = {
  egypt: {
    scale: [0, 1, 4, 5, 7, 8, 10], // Hijaz
    root: 146.83, drums: 'DT.TD.T.', bass: [0, 0, 3, 4],
    phrases: [
      [0, null, 2, 3, 4, null, 3, 2], [4, 5, 4, 3, 2, null, 1, 0], [0, 2, 3, null, 4, 5, 4, null],
      [7, null, 5, 4, 3, 4, 2, null], [2, 1, 0, null, 2, 3, 2, null], [4, null, 4, 5, 7, 5, 4, 3],
    ],
  },
  // European maps share a few moods.
  west: { scale: [0, 2, 4, 5, 7, 9, 11], root: 130.81, drums: 'D.T.D.TT', bass: [0, 3, 4, 0], phrases: [[4, null, 2, 4, 7, null, 5, 4], [0, 2, 4, null, 5, 4, 2, null], [4, 5, 7, 5, 4, null, 2, null], [2, null, 1, 0, 1, 2, 4, null], [7, null, 8, 7, 5, null, 4, 2]] },
  south: { scale: [0, 2, 4, 5, 7, 9, 10], root: 146.83, drums: 'D.TTD.T.', bass: [0, 6, 3, 4], phrases: [[0, 2, 4, 2, 5, 4, 2, null], [7, 6, 5, 4, 5, null, 4, null], [4, 4, 5, 4, 2, null, 0, null], [2, 4, 5, 7, 5, 4, 2, null]] },
  north: { scale: [0, 2, 3, 5, 7, 9, 10], root: 130.81, drums: 'D...T...', bass: [0, 0, 6, 3], phrases: [[0, null, 4, null, 3, 2, 0, null], [4, null, 5, 4, 2, null, 3, null], [7, null, 4, null, 5, null, 4, 2], [2, 3, 4, null, 0, null, 1, null]] },
  celtic: { scale: [0, 2, 4, 5, 7, 9, 10], root: 146.83, drums: 'D.TD.TDT', bass: [0, 0, 6, 0], phrases: [[0, 2, 4, 7, 5, 4, 2, 4], [7, 8, 7, 5, 4, 2, 4, 5], [4, 2, 0, 2, 4, 4, 5, null], [2, 1, 0, 1, 2, 4, 2, null]] },
  east: { scale: [0, 2, 3, 5, 7, 8, 11], root: 130.81, drums: 'D.TTD.TT', bass: [0, 3, 4, 0], phrases: [[0, 2, 4, null, 4, 5, 4, null], [7, 6, 4, 5, 4, null, 2, null], [4, 3, 2, 1, 2, null, 0, null], [2, 2, 3, 4, 3, 2, 1, null]] },
  balkan: { scale: [0, 2, 3, 6, 7, 9, 10], root: 138.59, drums: 'D.TD.TDT', bass: [0, 0, 4, 3], phrases: [[0, 2, 3, 2, 4, 3, 2, null], [4, 5, 4, 3, 2, 3, 2, null], [7, 6, 4, null, 5, 4, 3, null], [2, 3, 2, 1, 0, null, 1, null]] },
  // And the rest of the world.
  asia: { scale: [0, 2, 4, 7, 9], root: 146.83, drums: 'D...T.T.', bass: [0, 0, 3, 4], phrases: [[0, 1, 2, null, 3, null, 2, 1], [5, null, 4, 3, 2, null, 3, null], [2, 3, 4, null, 5, 4, 3, 2], [1, null, 2, 1, 0, null, null, null], [4, 5, 7, null, 5, 4, 3, null]] },
  africa: { scale: [0, 2, 4, 5, 7, 9, 11], root: 146.83, drums: 'D.TTDTT.', bass: [0, 3, 0, 4], phrases: [[0, 2, null, 4, null, 2, 4, null], [5, 4, null, 2, 4, null, 2, 0], [4, null, 4, 5, 7, null, 5, 4], [2, 2, null, 1, 0, null, 1, 2]] },
  latin: { scale: [0, 2, 4, 5, 7, 9, 11], root: 130.81, drums: 'D.TDT.TD', bass: [0, 3, 4, 3], phrases: [[4, null, 4, 5, null, 4, 2, null], [0, 2, 4, null, 7, null, 5, 4], [5, null, 5, 7, null, 5, 4, 2], [4, 2, 1, null, 2, 1, 0, null]] },
  andes: { scale: [0, 3, 5, 7, 10], root: 146.83, drums: 'D.TTD.TT', bass: [0, 2, 0, 3], phrases: [[0, 1, 2, null, 3, 2, 1, null], [3, 4, 5, null, 4, 3, 2, null], [5, 5, 4, 3, 2, 3, 4, null], [2, 1, 0, null, 1, null, 0, null]] },
  india: {
    scale: [0, 2, 4, 6, 7, 9, 11], // Yaman
    root: 138.59, drums: 'D.TTT.DT', bass: [0, 0, 0, 0], drone: true,
    phrases: [
      [0, 1, 2, null, 4, null, 3, 2], [2, 4, 5, null, 7, 6, 5, 4], [4, 3, 2, 1, 2, null, 0, null],
      [7, null, 6, 5, 4, null, 5, 4], [2, null, 2, 3, 4, 5, 4, null], [1, 2, 1, 0, 1, null, 0, null],
    ],
  },
};

export class Sound {
  constructor(muted) { this.muted = muted; this.theme = THEMES.egypt; }
  setTheme(name) { this.theme = THEMES[name] ?? THEMES.egypt; this.phrase = null; this.step = 0; }
  /** Browsers only allow audio after a touch, so this runs on the first tap. */
  start() {
    if (this.ctx) { if (this.ctx.state === 'suspended' && !this.hidden) this.ctx.resume(); return; }
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return;
    const c = (this.ctx = new C());
    this.master = c.createGain();
    this.master.gain.value = this.muted ? 0 : 0.8;
    this.master.connect(c.destination);
    this.music = c.createGain(); this.music.gain.value = 0.5; this.music.connect(this.master);
    const echo = c.createDelay(1), fb = c.createGain(), wet = c.createGain();
    echo.delayTime.value = BEAT * 1.5; fb.gain.value = 0.32; wet.gain.value = 0.3;
    this.music.connect(echo); echo.connect(fb); fb.connect(echo); echo.connect(wet); wet.connect(this.master);
    const buf = c.createBuffer(1, c.sampleRate * 0.2, c.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.noise = buf;
    this.step = 0; this.next = c.currentTime + 0.1;
    this.timer = setInterval(() => this.#schedule(), 60);
  }
  setMuted(m) {
    this.muted = m;
    if (this.master) this.master.gain.setTargetAtTime(m ? 0 : 0.8, this.ctx.currentTime, 0.05);
  }
  /** Softer music while somebody is talking. */
  hush(on) { if (this.music) this.music.gain.setTargetAtTime(on ? 0.1 : 0.5, this.ctx.currentTime, 0.15); }
  setHidden(h) {
    this.hidden = h;
    if (this.ctx) h ? this.ctx.suspend() : this.ctx.resume();
  }
  #freq(degree, octave = 0) {
    const o = Math.floor(degree / this.theme.scale.length), n = ((degree % this.theme.scale.length) + this.theme.scale.length) % this.theme.scale.length;
    return this.theme.root * 2 ** ((this.theme.scale[n] + 12 * (o + octave)) / 12);
  }
  #pluck(f, t, vol, dur, to, type = 'triangle') {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain(), l = c.createBiquadFilter();
    o.type = type; o.frequency.setValueAtTime(f * 1.012, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.04);
    l.type = 'lowpass'; l.frequency.setValueAtTime(f * 7, t); l.frequency.exponentialRampToValueAtTime(f * 1.6, t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(l); l.connect(g); g.connect(to); o.start(t); o.stop(t + dur + 0.02);
  }
  #drum(kind, t) {
    const c = this.ctx, g = c.createGain();
    g.connect(this.music);
    if (kind === 'D') {
      const o = c.createOscillator();
      o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(62, t + 0.12);
      g.gain.setValueAtTime(0.42, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
      o.connect(g); o.start(t); o.stop(t + 0.26);
    } else {
      const n = c.createBufferSource(), f = c.createBiquadFilter();
      n.buffer = this.noise; f.type = 'bandpass'; f.frequency.value = 2600; f.Q.value = 1.4;
      g.gain.setValueAtTime(0.13, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
      n.connect(f); f.connect(g); n.start(t); n.stop(t + 0.1);
    }
  }
  #schedule() {
    if (this.ctx.state !== 'running') return;
    if (this.next < this.ctx.currentTime) this.next = this.ctx.currentTime + 0.05;
    while (this.next < this.ctx.currentTime + 0.25) {
      const i = this.step % 8, bar = Math.floor(this.step / 8);
      if (i === 0 && (bar % 2 === 0 || !this.phrase)) this.phrase = this.theme.phrases[Math.floor(Math.random() * this.theme.phrases.length)];
      const n = this.phrase[i];
      if (n !== null && bar % 8 !== 7) this.#pluck(this.#freq(n, 1), this.next, 0.26, 0.7, this.music);
      if (i === 0) this.#pluck(this.#freq(this.theme.bass[bar % 4], -1), this.next, 0.34, 1.6, this.music);
      if (bar > 1 && this.theme.drums[i] !== '.') this.#drum(this.theme.drums[i], this.next);
      // Tanpura-like drone: fifth, octave, octave, root.
      if (this.theme.drone && i % 2 === 1) this.#pluck(this.#freq([4, 7, 7, 0][(i - 1) / 2], -1), this.next, 0.13, 2.4, this.music, 'sawtooth');
      this.next += BEAT; this.step++;
    }
  }
  heart(streak, gold) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime, d = 7 + (streak % 8);
    this.#pluck(this.#freq(d, 1), t, 0.22, 0.3, this.master, 'sine');
    if (gold) [2, 4, 7].forEach((k, i) => this.#pluck(this.#freq(7 + k, 1), t + 0.07 * (i + 1), 0.2, 0.4, this.master, 'sine'));
  }
  shimmer() {
    if (!this.ctx) return;
    [4, 7].forEach((d, i) => this.#pluck(this.#freq(d, 2), this.ctx.currentTime + i * 0.11, 0.09, 0.7, this.master, 'sine'));
  }
  /** The ferry says hello. */
  horn() {
    if (!this.ctx) return;
    for (const [f, at] of [[147, 0], [185, 0], [147, 0.34], [185, 0.34]]) this.#pluck(f, this.ctx.currentTime + at, 0.13, 1.1, this.master, 'triangle');
  }
  chime() {
    if (!this.ctx) return;
    [0, 2, 4, 7].forEach((d, i) => this.#pluck(this.#freq(d, 1), this.ctx.currentTime + i * 0.09, 0.2, 0.9, this.master));
  }
  fanfare() {
    if (!this.ctx) return;
    [0, 2, 4, 7, 4, 7, 9, 11, 14].forEach((d, i) => this.#pluck(this.#freq(d, 1), this.ctx.currentTime + i * 0.12, 0.24, 0.9, this.master));
  }
  tap() { if (this.ctx) this.#pluck(520, this.ctx.currentTime, 0.12, 0.12, this.master, 'sine'); }
}
