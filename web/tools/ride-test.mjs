// Drives every route of every map from start to finish and checks the rules of the ride.
import assert from 'node:assert/strict';
import puppeteer from 'puppeteer-core';
// Usage: node tools/ride-test.mjs [all|touch|map ids joined by commas] [screenshot folder]
// "touch" checks only the buttons and gestures. Several copies can run side by side with different maps.
const [only = 'all', shots] = process.argv.slice(2);
const b = await puppeteer.launch({ protocolTimeout: 240000, executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--allow-file-access-from-files', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage(), errors = [];
p.on('pageerror', (e) => errors.push(e.message)); p.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
await p.setViewport({ width: 412, height: 892, hasTouch: true, isMobile: true });
await p.goto(`file://${new URL('../dist/index.html', import.meta.url).pathname}#manual`); await p.waitForSelector('body.ready');
const places = only === 'all' ? await p.evaluate(() => game.hud.locations.map((l) => l.id)) : only === 'touch' ? [] : only.split(',');
const wide = [[-1, -1], [-1, 1, -1], [-1, 1, 1], [1, -1], [1, 1, -1], [1, 1, 1]], seen = new Set();
for (const place of places) {
await p.evaluate((l) => { game.title(); game.travel(l); }, place); seen.clear();
const routes = await p.evaluate(() => game.location.segments.filter((q) => q.next.length > 1).length) > 1 ? wide : [[-1], [1]];
for (const [n, picks] of routes.entries()) {
  const r = await p.evaluate((choice) => {
    const g = window.game; g.start();
    let forks = 0, was = false, jump = 0, off = -99, prev = null, blocked = 0, lit = 0, taps = 0; const wrong = [];
    const solid = g.world.location.landmarks.filter((l) => l.pad && !l.island && !['gate', 'village'].includes(l.type));
    for (let i = 0; i < 30 * 420 && g.state === 'ride'; i++) {
      const f = !!g.forkAhead();
      if (f && !was) g.steerTo(choice[forks++]);
      if (!f) { // Chase the nearest heart ahead
        const next = g.hearts.bySegment.get(g.seg).filter((h) => !h.taken && h.s > g.s + 4)[0];
        if (next) g.target = g.seg.project(next.x, next.z, next.s).lat;
      }
      was = f; g.step(1 / 30);
      if (document.querySelector('.num b:last-child').textContent !== String(g.count)) wrong.push(`the counter does not show ${g.count}`);
      // Driving past a sight must not stop the bus or show anything. Tapping it must do both.
      const card = () => !!document.querySelector('.postcard.on');
      if (g.sight && !g.seen.includes(g.sight.id)) {
        if (++lit === 45) {
          if (g.speed < 8 || card()) wrong.push(`${g.sight.id} interrupts the drive`);
          const { id } = g.sight, count = g.seen.length; g.visit(); for (let k = 0; k < 120; k++) g.step(1 / 30);
          if (g.speed > 0.1 || !card() || g.seen.length !== count + 1) wrong.push(`${id} does not open`);
          g.toggleStop(); for (let k = 0; k < 90; k++) g.step(1 / 30);
          if (g.speed < 8 || card()) wrong.push(`${id} does not let go`);
          taps++; prev = null; continue;
        }
      } else lit = 0;
      const q = g.bus.group.position;
      if (prev) jump = Math.max(jump, Math.hypot(q.x - prev.x, q.z - prev.z));
      prev = q.clone(); off = Math.max(off, g.world.terrain.roadEdge(q.x, q.z));
      for (const l of solid) if (Math.hypot(l.at[0] - q.x, -l.at[1] - q.z) < l.pad * 0.6) blocked++;
    }
    return { state: g.state, route: g.driven.join('>'), place: g.world.location.id, time: Math.round(g.finishTime ? g.travelled / 15 : 0), hearts: g.count, taps, wrong, jump: +jump.toFixed(2), off: +off.toFixed(1), blocked };
  }, picks);
  // The last sight answers taps after the finish line, and again from the result.
  const end = await p.evaluate(() => {
    const g = game, id = g.lastSight.id, run = (s) => { for (let i = 0; i < s * 30; i++) g.step(1 / 30); }, out = [];
    if (!document.querySelector('.end [data-do=lookBack]')) g.seen = g.seen.filter((q) => q !== id);
    g.lookBack(); run(1); g.render();
    let taps = 0; for (let y = 60; y < innerHeight - 100; y += 12) for (let x = 10; x < innerWidth; x += 12) if (g.glow.hit(x, y, g.camera, innerWidth, innerHeight)) taps++;
    out.push(g.state, g.sight?.id === id, taps > 60);
    g.visit(); run(20); out.push(g.state, g.visiting?.id === id && g.seen.includes(id), !!document.querySelector('.postcard.on'));
    g.toggleStop(); run(3); out.push(g.state, !document.querySelector('.end [data-do=lookBack]'));
    return out;
  });
  assert.deepEqual(end, ['ride', true, true, 'ride', true, true, 'finish', true], `the last sight of ${place} can be tapped at the finish`);
  console.log(JSON.stringify(r)); seen.add(r.route);
  assert.equal(r.state, 'finish'); assert.deepEqual(r.wrong, []); assert.ok(r.jump < 1.2, 'bus moves smoothly'); assert.ok(r.off < 0, 'bus stays on the road'); assert.equal(r.blocked, 0);
  if (shots && n === 0) { await p.evaluate(() => game.render()); await new Promise((q) => setTimeout(q, 900)); await p.screenshot({ path: `${shots}/finish-${place}.jpg`, type: 'jpeg' }); await p.tap('.end [data-do=passport]'); await new Promise((q) => setTimeout(q, 300)); await p.screenshot({ path: `${shots}/passport-${place}.jpg`, type: 'jpeg' }); assert.equal(await p.evaluate(() => game.back()), true); }
}
assert.equal(seen.size, routes.length, 'every route is different');
}
// Without a tap before the line, the bus waits a while after it. Opening the last sight there holds the result back.
assert.deepEqual(await p.evaluate(() => {
  const g = game; g.start(); const out = [], last = g.lastSight; g.seg = g.world.network.byId.get(last.on); g.s = g.location.finishAt - 5; g.speed = 15;
  while (!g.finishTime) g.step(1 / 30);
  for (let i = 0; i < 30 * 6; i++) g.step(1 / 30);
  out.push(g.state, g.sight === last); g.visit(); for (let i = 0; i < 30 * 30; i++) g.step(1 / 30);
  out.push(g.state, !!document.querySelector('.postcard.on')); g.toggleStop(); for (let i = 0; i < 90; i++) g.step(1 / 30);
  out.push(g.state); g.start(); g.seg = g.world.network.byId.get(last.on); g.s = g.location.finishAt - 1; g.speed = 15; g.step(1 / 30); g.visit(); for (let i = 0; i < 90; i++) g.step(1 / 30);
  out.push(g.finishTime > 0, !!document.querySelector('.postcard.on')); return out;
}), ['ride', true, 'ride', true, 'finish', true, true], 'the last sight stays open around the finish line');
// Real touches: start, steer, stop, pause, resume, back.
await p.evaluate(() => game.title()); await new Promise((q) => setTimeout(q, 500));
// The world map: every flag answers its own tap, and a tapped flag sends the bus there before the map opens.
const frames = (n) => p.evaluate((k) => { for (let i = 0; i < k; i++) game.hud.atlas.frame(1 / 30); return [game.hud.atlas.open, game.location.id]; }, n);
const pick = async (id) => {
  await p.tap('[data-do=atlas]'); await frames(60);
  const at = await p.evaluate((i) => { const a = game.hud.atlas, f = a.flags.find((q) => q.id === i); a.glide = null; Object.assign(a.view, { x: f.X, y: f.Y, z: 9 }); for (let k = 0; k < 40; k++) a.frame(1 / 30); return [a.toX(f.X), a.toY(f.Y) - 18]; }, id);
  await p.touchscreen.tap(...at);
  assert.ok(await p.evaluate(() => !!game.hud.atlas.trip), `tapping the flag of ${id} starts the bus`);
  await frames(8); if (shots) await p.screenshot({ path: `${shots}/trip-${id}.jpg`, type: 'jpeg' });
  for (let i = 0; i < 40 && (await frames(15))[0]; i++) await new Promise((q) => setTimeout(q, 150));
  await p.waitForSelector('body.ready:not(.mapping)', { timeout: 60000 }); await new Promise((q) => setTimeout(q, 600));
};
await p.tap('[data-do=atlas]'); await frames(60);
assert.deepEqual(await p.evaluate(() => { const a = game.hud.atlas; return a.flags.filter((f) => { a.glide = null; Object.assign(a.view, { x: f.X, y: f.Y, z: 46 }); for (let k = 0; k < 24; k++) a.frame(1 / 30); return a.pick(a.toX(f.X), a.toY(f.Y) - 18) !== f; }).map((f) => f.id); }), [], 'every flag can be tapped');
assert.equal(await p.evaluate(() => game.hud.atlas.flags.length), await p.evaluate(() => game.hud.locations.length), 'every map has a flag');
assert.deepEqual(await p.evaluate(() => { const a = game.hud.atlas, go = () => { Object.assign(a.view, a.glide); a.glide = null; a.frame(1); a.frame(1); }; return a.flags.filter((f) => { a.region(0); go(); for (let n = 0; f.under && n < 4; n++) { const l = a.lenses.find((q) => q.flags.includes(f)); a.tap(l.x, l.y); go(); } return f.under || a.trip; }).map((f) => f.id); }), [], 'magnifying glasses lead to every flag');
assert.deepEqual(await p.evaluate(() => [game.back(), game.hud.atlas.open]), [true, false], 'back closes the world map');
await p.tap('[data-do=atlas]'); await frames(60); await p.tap('[data-do=surprise]');
assert.ok(await p.evaluate(() => game.hud.atlas.trip && game.hud.atlas.trip.to.id !== game.location.id), 'the surprise button picks another country');
for (let i = 0; i < 40 && (await frames(15))[0]; i++) await new Promise((q) => setTimeout(q, 150));
await p.waitForSelector('body.ready:not(.mapping)', { timeout: 60000 }); await new Promise((q) => setTimeout(q, 600));
await pick('egypt');
assert.equal(await p.evaluate(() => game.location.id), 'egypt', 'picker changes the map');
await pick('india');
await p.tap('[data-do=start]');
const touch = async (from, to) => { await p.touchscreen.touchStart(from, 500); await p.touchscreen.touchMove(to, 500); await p.touchscreen.touchEnd(); };
const run = (s) => p.evaluate((k) => { for (let i = 0; i < k * 30; i++) game.step(1 / 30); return { state: game.state, lat: game.lat, speed: game.speed, yaw: game.look.yaw }; }, s);
await run(3); await touch(200, 260); let v = await run(2); assert.ok(v.lat > 2, `steers right ${v.lat}`);
await new Promise((q) => setTimeout(q, 400));
await p.tap('.stop'); v = await run(4); assert.ok(v.speed < 0.1, 'stops'); await touch(200, 300); v = await run(0.1); assert.ok(Math.abs(v.yaw) > 0.3, 'looks around');
await p.tap('.stop'); v = await run(4); assert.ok(v.speed > 13, 'drives on');
await p.tap('.pause'); v = await run(1); assert.equal(v.state, 'paused');
await new Promise((q) => setTimeout(q, 400)); if (shots) await p.screenshot({ path: `${shots}/paused.jpg`, type: 'jpeg' });
await p.tap('[data-do=resume]'); v = await run(1); assert.equal(v.state, 'ride');
assert.deepEqual(await p.evaluate(() => [game.back(), game.state, game.back(), game.state, game.back()]), [true, 'paused', true, 'title', false]);
await p.reload(); await p.waitForSelector('body.ready');
assert.deepEqual(await p.evaluate((ids) => {
  const { stamps } = JSON.parse(localStorage['heart-bus']);
  return game.hud.locations.filter((l) => ids.includes(l.id)).flatMap((l) => l.sights.map((q) => q.id)).filter((id) => !stamps.includes(id));
}, places), [], 'every stamp is found and kept');
assert.equal(await p.evaluate(() => game.location.id), 'india', 'last map is remembered');
assert.deepEqual(errors, []);
// A real tap on a glowing sight.
await p.tap('[data-do=start]'); await p.evaluate(() => { for (let i = 0; i < 4000 && !(game.glow.box && game.sight && i > 60 && game.sightTime !== 0); i++) game.step(1 / 30); for (let i = 0; i < 40; i++) game.step(1 / 30); game.render(); });
const spot = await p.evaluate(() => { for (let y = 60; y < innerHeight; y += 12) for (let x = 10; x < innerWidth; x += 12) if (game.glow.hit(x, y, game.camera, innerWidth, innerHeight) && document.elementFromPoint(x, y)?.tagName === 'CANVAS') return [x, y]; return null; });
assert.ok(spot, 'a sight glows'); await p.touchscreen.tap(...spot); v = await run(4); assert.ok(v.speed < 0.1, 'tapping a sight stops the bus');
assert.ok(await p.evaluate(() => !!game.visiting), 'and opens it');
// Closing the information keeps the bus parked at the sight, and the button brings it back.
const info = () => p.evaluate(() => [!!document.querySelector('.postcard.on'), !!document.querySelector('.info.on'), !!game.visiting, game.stopped]);
assert.deepEqual(await info(), [true, false, true, true]);
await new Promise((q) => setTimeout(q, 700)); await p.tap('.x'); assert.deepEqual(await info(), [false, true, true, true], 'the cross closes the information');
v = await run(1); const yaw = v.yaw; await touch(200, 300); v = await run(0.1); assert.ok(v.speed < 0.1 && Math.abs(v.yaw - yaw) > 0.3, 'and then you can look around');
await new Promise((q) => setTimeout(q, 500)); if (shots) { await p.evaluate(() => game.render()); await p.screenshot({ path: `${shots}/looking.jpg`, type: 'jpeg' }); }
await p.tap('.info'); assert.deepEqual(await info(), [true, false, true, true], 'the button shows it again');
assert.deepEqual([await p.evaluate(() => game.back()), ...await info()], [true, false, true, true, true], 'back closes the information first');
assert.deepEqual([await p.evaluate(() => game.back()), ...await info()], [true, false, false, false, false], 'and then drives on');
// Reading aloud: the card and its button both start it, a second tap ends it, and closing the card or driving on does too.
await p.evaluate(() => { window.said = []; Object.defineProperty(window, 'speechSynthesis', { value: { getVoices: () => [], speak: (u) => said.push(u), cancel: () => said.push('stop') } }); game.start(); for (let i = 0; i < 4000 && !game.sight; i++) game.step(1 / 30); game.visit(); });
await new Promise((q) => setTimeout(q, 700)); await p.tap('.listen');
assert.deepEqual(await p.evaluate(() => [said.length, said[0].text.startsWith(game.visiting.name), said[0].lang, game.voice.talking]), [1, true, 'en-GB', true], 'the button reads the information aloud');
await p.evaluate(() => said[0].onend()); assert.equal(await p.evaluate(() => game.voice.talking), false);
await p.tap('.postcard p'); assert.deepEqual(await p.evaluate(() => [said.length, game.voice.talking]), [2, true], 'so does tapping the card');
await p.tap('.listen'); assert.deepEqual(await p.evaluate(() => [said[2], game.voice.talking]), ['stop', false], 'a second tap ends it');
await p.tap('.listen'); await p.tap('.x'); assert.deepEqual(await p.evaluate(() => [said[4], game.voice.talking]), ['stop', false], 'closing the card ends it');
await p.tap('.info'); await p.tap('.listen'); await p.evaluate(() => said.at(-1).onerror({ error: 'language-unavailable' }));
assert.equal(await p.evaluate(() => document.querySelector('.listen').textContent), 'This phone has no English voice');
// Starting at a fork: every road that leaves one can be chosen, and the bus takes it.
await p.evaluate(() => game.title()); await new Promise((q) => setTimeout(q, 400));
const branches = await p.evaluate(() => game.location.segments.flatMap((q) => (q.next.length > 1 ? q.next : [])));
for (const road of branches) {
  await p.tap('[data-do=forks]'); await new Promise((q) => setTimeout(q, 300)); if (shots) await p.screenshot({ path: `${shots}/forks.jpg`, type: 'jpeg' });
  await p.evaluate((r) => document.querySelector(`[data-road=${r}]`).scrollIntoView(), road); await p.tap(`[data-road=${road}]`);
  const r = await p.evaluate(() => { const a = [game.state, !!game.forkAhead()], from = game.travelled; for (let i = 0; i < 30 * 12; i++) game.step(1 / 30); return [...a, game.seg.id, from > 200, game.seen.length]; });
  assert.deepEqual(r, ['ride', true, road, true, 0]);
  await p.evaluate(() => game.title()); await new Promise((q) => setTimeout(q, 400));
}
await p.tap('[data-do=forks]'); assert.deepEqual(await p.evaluate(() => [game.back(), document.querySelector('.forks').hidden, game.state]), [true, true, 'title'], 'back closes the choice of roads');
// The language buttons change every text, and the choice is kept.
const said = () => p.evaluate(() => [document.documentElement.lang, document.querySelector('[data-do=stop]').textContent, game.location.name, game.location.segments[0].name, game.location.sights.find((q) => q.id === 'gateway').name]);
await p.evaluate(() => game.title()); await new Promise((q) => setTimeout(q, 400));
for (const [code, ...texts] of [['de', 'Anhalten', 'Indien', 'Delhi', 'Gateway of India'], ['nl', 'Stop en kijk', 'India', 'Delhi', 'Gateway of India'], ['en', 'Stop and look', 'India', 'Delhi', 'Gateway of India'], ['de', 'Anhalten', 'Indien', 'Delhi', 'Gateway of India']]) {
  await p.tap(`[data-lang=${code}]`); await p.waitForFunction((c) => document.documentElement.lang === c && document.body.matches('.ready'), { timeout: 60000 }, code);
  assert.deepEqual(await said(), [code, ...texts]); await new Promise((q) => setTimeout(q, 700));
}
await p.reload(); await p.waitForSelector('body.ready'); assert.equal((await said())[0], 'de', 'the language is remembered');
assert.deepEqual(errors, []);
console.log('all ride checks passed');
await b.close();
