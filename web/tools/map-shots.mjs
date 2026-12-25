// Screenshots of the world map and one trip: node tools/map-shots.mjs out-dir from to
import puppeteer from 'puppeteer-core';
const [out, from = 'egypt', to = 'france'] = process.argv.slice(2);
const b = await puppeteer.launch({ protocolTimeout: 240000, executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage(); p.on('pageerror', (e) => console.log('ERR', e.message));
await p.setViewport({ width: 412, height: 892, hasTouch: true, isMobile: true, deviceScaleFactor: 1.5 });
await p.goto(`file://${new URL('../dist/index.html', import.meta.url).pathname}#manual`); await p.waitForSelector('body.ready');
const shot = (n) => p.screenshot({ path: `${out}/${n}.jpg`, type: 'jpeg', quality: 80 });
const run = (s) => p.evaluate((k) => { const t = performance.now(); for (let i = 0; i < k * 30 && game.hud.atlas.open; i++) game.hud.atlas.frame(1 / 30); return Math.round((performance.now() - t) / k / 30); }, s);
await p.evaluate((f) => game.travel(f), from); await p.tap('[data-do=atlas]'); console.log('ms a frame', await run(2)); await shot('0-open');
for (const i of [0, 1, 2, 3, 4, 5]) { await p.evaluate((q) => game.hud.atlas.region(q), i); await run(2); await shot(`r${i}`); }
await p.evaluate(() => game.hud.atlas.zoom(5, undefined, undefined, true)); await p.evaluate((f) => game.hud.atlas.show(f), from); await run(1.5);
await p.evaluate((t) => game.hud.atlas.go(t), to);
for (const k of [1, 2, 3, 4]) { await run(await p.evaluate(() => game.hud.atlas.trip.time / 4.2)); await shot(`t${k}`); }
await run(2); await new Promise((r) => setTimeout(r, 2500)); console.log(await p.evaluate(() => [game.location.id, game.state, game.hud.atlas.open]));
await p.evaluate(() => game.render()); await shot('z-after');
await b.close();
