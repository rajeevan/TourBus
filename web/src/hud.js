import { postcards } from 'virtual:postcards';
import { Atlas } from './atlas.js';
import { language, languages, t } from './i18n.js';
import { ui } from './lang/ui.js';
import { Install } from './install.js';

// Each map has one strip of photos, in the order of its sights.
const photos = document.createElement('style');
photos.textContent = Object.entries(postcards).map(([id, url]) => `.photo-${id}{background-image:url(${url})}`).join('');
document.head.append(photos);
const photo = (place, sightId) => {
  const n = place.sights.length, i = place.sights.findIndex((s) => s.id === sightId);
  return `<i class="photo photo-${place.id}" style="background-size:${n * 100}% 100%;background-position:${n > 1 ? (i / (n - 1)) * 100 : 0}% 0"></i>`;
};

const HEART = '<svg viewBox="0 0 40 38" aria-hidden="true"><path d="M20 35C8 26 3 20 3 12.500 3 6.500 7.500 3 12 3c3.500 0 6.500 2 8 5 1.500-3 4.500-5 8-5 4.500 0 9 3.500 9 9.500C37 20 32 26 20 35Z" fill="#f2385a" stroke="#8c1230" stroke-width="3" stroke-linejoin="round"/><path d="M9 12.500c0-2.500 1.500-4 3.500-4.300" stroke="#fff" stroke-width="3" stroke-linecap="round" fill="none"/></svg>';
const icon = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const ICONS = {
  pause: icon('<path d="M8 5v14M16 5v14"/>'),
  sound: icon('<path d="M4 9.500v5h3.500L12 19V5L7.500 9.500zM16 9a4.500 4.500 0 0 1 0 6M18.500 6a8.500 8.500 0 0 1 0 12"/>'),
  fork: icon('<path d="M12 21v-7M12 14C12 9 6 10 5 4M12 14c0-5 6-4 7-10M2.500 6.500L5 3.500l3 2.500M16 6l3-2.500 2.500 3"/>'),
  install: icon('<path d="M12 4v11M7 10.500l5 5 5-5M5 20h14"/>'),
  still: icon('<path d="M7 7h10v10H7z"/>'),
  close: icon('<path d="M6 6l12 12M18 6L6 18"/>'),
  info: icon('<path d="M12 11v7M12 6v.01"/>'),
  muted: icon('<path d="M4 9.500v5h3.500L12 19V5L7.500 9.500zM16.500 9.500l5 5M21.500 9.500l-5 5"/>'),
};
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const bigText = (text, id, w, h, size, extra = '') => `<svg class="big" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(text)}"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset=".25" stop-color="#fff"/><stop offset=".9" stop-color="${extra || '#8fe04a'}"/></linearGradient></defs><text x="50%" y="${h * 0.8}" text-anchor="middle" font-size="${size}" fill="url(#${id})">${esc(text)}</text></svg>`;

export class Hud {
  constructor(game, locations, save) {
    this.game = game; this.save = save; this.locations = locations;
    const root = (this.root = document.getElementById('ui'));
    root.innerHTML = `
      <section class="screen title" data-screen="title">
        <header><h1>${bigText('Tour Bus', 'gt', 330, 84, 70, '#ffc2cf')}</h1><p data-t="title"></p></header>
        <div class="depart">
          <div class="pills"><button class="passport-btn" data-do="passport"></button>
            <button class="passport-btn install" data-do="install" hidden>${ICONS.install}<span data-t="install"></span></button></div>
          <button class="place" data-do="atlas"></button>
          <button class="main go" data-do="start"></button>
          <button class="branch" data-do="forks">${ICONS.fork}<span data-t="fromFork"></span></button>
          <div class="languages" role="group" data-label="chooseLanguage">${languages.map((l) => `<button data-do="speak" data-lang="${l}" lang="${l}">${ui[l].language}</button>`).join('')}</div>
        </div>
      </section>
      <section class="screen ride" data-screen="ride">
        <div class="top"><div class="count">${HEART}<div class="num"><b aria-hidden="true"></b><b></b></div></div>
          <div class="track" aria-hidden="true"><i></i></div></div>
        <button class="round pause" data-do="pause" data-label="pause">${ICONS.pause}</button>
        <div class="fork"><button data-do="left"></button><button data-do="right"></button></div>
        <article class="postcard" data-do="listen"><span class="pic"></span><div><span class="tag"></span><h2></h2><p></p><button class="listen" data-do="listen"></button></div><button class="x" data-do="hide" data-label="closeInfo">${ICONS.close}</button></article>
        <div class="road"></div>
        <div class="hint"></div>
        <div class="hint tap" data-t="tap"></div>
        <button class="info" data-do="info">${ICONS.info}<span data-t="showInfo"></span></button>
        <button class="stop" data-do="stop"></button>
      </section>
      <section class="screen sheet" data-screen="paused">
        <div class="card"><h2 data-t="break"></h2>
          <button class="main" data-do="resume" data-t="keepDriving"></button>
          <button class="quiet" data-do="mute"></button>
          <button class="quiet" data-do="title" data-t="endRide"></button></div>
      </section>
      <section class="screen sheet" data-screen="finish"><div class="card end"></div></section>
      <section class="passport stamps" hidden><div class="card"><h2 data-t="travelPassport"></h2><p></p><ul></ul><button class="main" data-do="close" data-t="close"></button></div></section>
      <section class="passport forks" hidden><div class="card"><h2 data-t="whichRoad"></h2><p data-t="forkInfo"></p><div class="roads"></div><button class="quiet" data-do="unfork" data-t="close"></button></div></section>
      <section class="passport howto" hidden><div class="card"><h2 data-t="installTitle"></h2><p data-t="installHow"></p><button class="main" data-do="gotIt" data-t="close"></button></div></section>
      <section class="atlas" hidden></section>
      <div class="confetti" aria-hidden="true"></div>`;
    this.$ = (q) => root.querySelector(q);
    const acts = {
      start: () => game.start(), pause: () => game.pause(), resume: () => game.resume(), title: () => game.title(),
      stop: () => game.toggleStop(), mute: () => game.toggleMute(), left: () => game.steerTo(-1), right: () => game.steerTo(1),
      listen: () => game.listen(), forks: () => this.openForks(), unfork: () => this.closeForks(), from: (b) => { this.closeForks(); game.start(b.dataset.road); },
      install: () => { if (this.install.way === 'ask') { this.install.ask(); this.#offer(); } else this.$('.howto').hidden = false; }, gotIt: () => this.closeHowTo(),
      lookBack: () => game.lookBack(),
      hide: () => this.closeCard(), info: () => game.showInfo(), speak: (b) => this.#speak(b.dataset.lang),
      region: (b) => this.atlas.region(+b.dataset.region), nearer: () => this.atlas.zoom(1.8, undefined, undefined, true), wider: () => this.atlas.zoom(1 / 1.8, undefined, undefined, true), surprise: () => this.atlas.surprise(), atlas: () => this.openAtlas(), shut: () => this.closeAtlas(), passport: () => this.openPassport(), close: () => this.closePassport(),
    };
    const press = (e) => { const b = e.target.closest('[data-do]'); if (b) { game.sound.start(); game.sound.tap(); acts[b.dataset.do](b); b.blur(); } };
    // Chrome drops the click of a tap that quickly follows a steering swipe, so touches act on release.
    let touched = -1e9;
    root.addEventListener('pointerup', (e) => { if (e.pointerType === 'touch') { touched = e.timeStamp; press(e); } });
    root.addEventListener('click', (e) => { if (e.timeStamp - touched > 600) press(e); });
    const sights = new Map(locations.map((l) => [l.id, l.sights.map((q) => q.id)]));
    this.atlas = new Atlas(this.$('.atlas'), {
      locations, sound: game.sound, arrive: (id) => this.#travel(id),
      progress: (id) => { const all = sights.get(id), got = all.filter((q) => save.stamps.includes(q)).length; return { visited: got > 0 || id in save.best, full: got === all.length }; },
    });
    this.install = new Install(() => this.#offer());
    this.relabel(); this.#offer();
  }
  /** Shows the install button where installing is possible. */
  #offer() { this.$('.install').hidden = !this.install.way; }
  closeHowTo() { const p = this.$('.howto'); if (p.hidden) return false; p.hidden = true; return true; }
  /** Writes the texts that stay on screen in the chosen language. */
  relabel() {
    this.root.querySelectorAll('[data-t]').forEach((e) => { e.textContent = t(e.dataset.t); });
    this.root.querySelectorAll('[data-label]').forEach((e) => e.setAttribute('aria-label', t(e.dataset.label)));
    this.root.querySelectorAll('[data-lang]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.lang === language()));
    document.getElementById('view').setAttribute('aria-label', t('view'));
    this.setMuted(this.save.muted); this.atlas.relabel();
  }
  get loc() { return this.game.location; }
  show(name) {
    this.root.dataset.on = name;
    this.root.querySelectorAll('.screen').forEach((s) => s.classList.toggle('on', s.dataset.screen === name || (name === 'paused' && s.dataset.screen === 'ride')));
    const got = this.loc.sights.filter((s) => this.save.stamps.includes(s.id)).length;
    this.$('.passport-btn').innerHTML = `${t('passport')} <b>${got} / ${this.loc.sights.length}</b>`;
    this.$('.go').innerHTML = `${esc(t('drive', { place: this.loc.name }))}<small>${esc(this.loc.tagline)}</small>`;
    this.$('.place').innerHTML = `${photo(this.loc, this.loc.cover)}<span>${esc(this.loc.name)}<small>${t('elsewhere')}</small></span>`;
    if (name === 'title') { this.$('.confetti').innerHTML = ''; this.hintDone = false; }
    if (name === 'ride' && !this.hintDone) this.$('.hint').classList.add('on');
  }
  #travel(id) {
    if (this.moving) return;
    if (this.game.state !== 'title') this.game.title();
    if (id === this.loc.id) { this.closeAtlas(); return; }
    this.#behindCover(t('welcome', { place: this.locations.find((l) => l.id === id).name }), () => { this.closeAtlas(); this.game.travel(id); });
  }
  #speak(code) { if (!this.moving && code !== language()) this.#behindCover(ui[code].packing, () => this.game.speak(code)); }
  #behindCover(text, work) {
    this.moving = true;
    document.getElementById('loading').textContent = text;
    document.body.classList.remove('ready');
    // Give the cover time to fade in, because building a map holds up the page.
    setTimeout(() => { try { work(); } finally { this.moving = false; document.body.classList.add('ready'); } }, 320);
  }
  steered() { if (!this.hintDone) { this.hintDone = true; this.$('.hint').classList.remove('on'); } }
  setHearts(n, gold) {
    // Plain text in elements that stay: on some phones a drawing that is replaced and animated on every heart disappears.
    for (const e of this.$('.num').children) e.textContent = n;
    const c = this.$('.count > svg');
    if (n && c.animate) c.animate([{ transform: `scale(${gold ? 1.35 : 1.18})` }, { transform: 'scale(1)' }], { duration: 260, easing: 'ease-out' });
  }
  setStopped(on) { this.$('.stop').textContent = t(on ? 'go' : 'stop'); this.$('.stop').classList.toggle('go', on); this.root.classList.toggle('looking', on); this.$('.hint').textContent = t(on ? 'look' : 'steer'); }
  setMuted(m) { this.root.querySelector('[data-do=mute]').innerHTML = `${m ? ICONS.muted : ICONS.sound} ${t(m ? 'soundOff' : 'soundOn')}`; }
  progress(f) { const v = `${(f * 100).toFixed(1)}%`; if (v !== this.last) { this.last = v; this.$('.track').style.setProperty('--f', v); } }
  road(name) {
    const r = this.$('.road'); r.textContent = name; r.classList.remove('on'); void r.offsetWidth; r.classList.add('on');
  }
  fork(roads, pick) {
    const f = this.$('.fork');
    f.classList.toggle('on', !!roads);
    if (!roads) { this.forkKey = null; return; }
    const key = roads[0].id + pick + language();
    if (key === this.forkKey) return;
    this.forkKey = key;
    [...f.children].forEach((b, i) => { b.innerHTML = `<span>${t(i ? 'right' : 'left')}</span>${esc(roads[i].name)}`; b.classList.toggle('pick', i === pick); });
  }
  postcard(sight, isNew) {
    const c = this.$('.postcard');
    c.querySelector('.pic').innerHTML = photo(this.loc, sight.id);
    c.querySelector('.tag').textContent = isNew ? t('newStamp') : '';
    c.querySelector('h2').textContent = sight.name; c.querySelector('p').textContent = sight.fact;
    this.setTalking(false, true);
    c.classList.add('on'); this.$('.info').classList.remove('on');
    this.sightNear(false);
  }
  /** Takes the information away. While the bus is still parked at the sight, a button can bring it back. */
  closeCard() {
    this.game.voice.stop();
    const c = this.$('.postcard'), open = c.classList.contains('on');
    c.classList.remove('on'); this.$('.info').classList.toggle('on', !!this.game.visiting);
    return open;
  }
  /** The button that reads the information aloud. When the phone has no voice for this language, it says so. */
  setTalking(on, ok) {
    const b = this.$('.listen');
    b.innerHTML = `${on ? ICONS.still : ICONS.sound}<span>${t(!ok ? 'noVoice' : on ? 'quiet' : 'listen')}</span>`;
    b.classList.toggle('on', on); b.classList.toggle('mute', !ok);
  }
  /** The first few times, say what the glow is for. */
  sightNear(tell) {
    const h = this.$('.tap');
    h.classList.toggle('on', tell);
  }
  confetti() {
    const colors = ['#f2385a', '#ffd54a', '#2aa7c9', '#7ccf46', '#fff'];
    this.$('.confetti').innerHTML = Array.from({ length: 70 }, (_, i) => `<i style="left:${Math.random() * 100}%;background:${colors[i % 5]};animation-delay:${Math.random() * 1.8}s;animation-duration:${2.6 + Math.random() * 2}s"></i>`).join('');
  }
  finish({ hearts, record, seen, driven, left }) {
    const names = this.loc.segments.filter((s) => driven.includes(s.id) && s.next.length === 1 && this.loc.segments.some((o) => o.next.length > 1 && o.next.includes(s.id))).map((s) => s.name);
    const missed = this.loc.sights.length - this.loc.sights.filter((s) => this.save.stamps.includes(s.id)).length;
    this.$('.end').innerHTML = `
      <h2>${t('whatARide')}</h2>
      <div class="result">${this.map(driven)}<div><div class="hearts">${HEART}<b>${hearts}</b></div>${record ? `<p class="tag">${t('best')}</p>` : ''}<p>${t(seen.length === 1 ? 'visited1' : 'visited', { n: seen.length })}</p><p>${esc(t('byWay', { roads: names.join(` ${t('and')} `) }))}</p></div></div>
      <p class="next">${esc(missed ? t(missed === 1 ? 'waiting1' : 'waiting', { n: missed }) : t('full', { place: this.loc.name }))}</p>
      <button class="main" data-do="atlas">${t('whereNext')}</button>
      ${left ? `<button class="quiet" data-do="lookBack">${ICONS.info}<span>${esc(t('lookLast', { name: left.name }))}</span></button>` : ''}
      <button class="branch" data-do="forks">${ICONS.fork}<span>${t('otherRoad')}</span></button>
      <button class="quiet" data-do="start">${t('again')}</button>
      ${left ? '' : `<button class="quiet" data-do="passport">${t('seePassport')}</button>`}
      <button class="quiet" data-do="title">${t('toStart')}</button>`;
    this.show('finish');
  }
  map(driven) {
    const all = this.loc.segments, line = (s) => {
      const net = this.game.world.network.byId.get(s.id).samples.filter((_, i, a) => i % 12 === 0 || i === a.length - 1);
      return net.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(0)} ${p.z.toFixed(0)}`).join('');
    };
    const end = all[all.length - 1].points.at(-1);
    return `<svg class="map" viewBox="-350 ${-end[1] - 80} 700 ${end[1] + 140}" role="img" aria-label="${t('roadMap')}">${all.map((s) => `<path d="${line(s)}" class="all"/>`).join('')}${all.filter((s) => driven.includes(s.id)).map((s) => `<path d="${line(s)}" class="mine"/>`).join('')}${this.loc.sights.map((s) => `<circle cx="${s.look[0]}" cy="${-s.look[1]}" r="34" class="${this.save.stamps.includes(s.id) ? 'got' : ''}"/>`).join('')}<circle r="46" class="end" cx="${end[0]}" cy="${-end[1]}"/></svg>`;
  }
  openPassport() {
    const p = this.$('.stamps'), got = (s) => this.save.stamps.includes(s.id);
    p.querySelector('p').textContent = t('visitedIn', { n: this.loc.sights.filter(got).length, all: this.loc.sights.length, place: this.loc.name });
    p.querySelector('ul').innerHTML = this.loc.sights.map((s) => got(s)
      ? `<li>${photo(this.loc, s.id)}<span>${esc(s.name)}</span></li>`
      : `<li class="empty"><div>?</div><span>${t('notYet')}</span></li>`).join('');
    p.hidden = false;
  }
  /** Every road that leaves a fork, to start the ride there. */
  openForks() {
    const driven = new Set(this.save.routes.filter((r) => r.startsWith(`${this.loc.id}:`)).flatMap((r) => r.split(':')[1].split('>')));
    const forks = this.loc.segments.filter((s) => s.next.length > 1), byId = new Map(this.loc.segments.map((s) => [s.id, s]));
    this.$('.roads').innerHTML = forks.map((f, i) => `${forks.length > 1 ? `<h3>${esc(t('forkNumber', { n: i + 1 }))}</h3>` : ''}<div>${f.next.map((id) => {
      const sights = this.loc.sights.filter((s) => s.on === id), found = sights.length > 0 && sights.every((s) => this.save.stamps.includes(s.id));
      return `<button data-do="from" data-road="${id}">${sights.length ? photo(this.loc, sights[0].id) : ''}<span>${esc(byId.get(id).name)}</span><small class="${driven.has(id) ? '' : 'new'}">${t(!driven.has(id) ? 'newRoad' : found ? 'roadFull' : 'roadDriven')}</small></button>`;
    }).join('')}</div>`).join('');
    this.$('.forks').hidden = false;
  }
  closeForks() { const p = this.$('.forks'); if (p.hidden) return false; p.hidden = true; return true; }
  openAtlas() { document.body.classList.add('mapping'); this.atlas.show(this.loc.id); }
  closeAtlas() { if (!this.atlas.open) return false; document.body.classList.remove('mapping'); this.atlas.hide(); return true; }
  closePassport() { const p = this.$('.stamps'); if (p.hidden) return false; p.hidden = true; return true; }
}
