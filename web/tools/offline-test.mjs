// Checks the installable side: node tools/offline-test.mjs [screenshot.png]. Icons and manifest, playing without internet, updates and the back button.
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import puppeteer from 'puppeteer-core';
const dist = new URL('../dist/', import.meta.url), types = { html: 'text/html', js: 'text/javascript', png: 'image/png', webmanifest: 'application/manifest+json' };
let extra = '';
const server = createServer(async (q, r) => {
  const name = new URL(q.url, 'http://x').pathname.replace(/^\/TourBus\//, '') || 'index.html';
  try { let d = await readFile(new URL(name, dist)); if (name === 'sw.js' && extra) d = d.toString().replace('`${PREFIX}', (m) => m + extra); r.setHeader('content-type', types[name.split('.').pop()]); r.end(d); } catch { r.statusCode = 404; r.end(); }
}).listen(0);
await new Promise((q) => server.once('listening', q));
const url = `http://localhost:${server.address().port}/TourBus/`;
const b = await puppeteer.launch({ protocolTimeout: 240000, executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage(), errors = []; p.on('pageerror', (e) => errors.push(e.message));
await p.setViewport({ width: 412, height: 892, hasTouch: true, isMobile: true });
const ready = () => p.waitForSelector('body.ready', { timeout: 120000 }), wait = (ms) => new Promise((q) => setTimeout(q, ms));
await p.goto(`${url}#manual`); await ready();
const cdp = await p.createCDPSession();
const app = await cdp.send('Page.getAppManifest'); assert.deepEqual(app.errors, []); assert.equal(JSON.parse(app.data).name, 'Tour Bus');
await p.evaluate(() => navigator.serviceWorker.ready); await p.waitForFunction(() => !!navigator.serviceWorker.controller);
assert.deepEqual((await cdp.send('Page.getInstallabilityErrors')).installabilityErrors.map((e) => e.errorId).filter((e) => e !== 'in-incognito'), [], 'the browser accepts it as an app');
// The install button appears when the browser offers it.
assert.equal(await p.evaluate(() => { const e = new Event('beforeinstallprompt', { cancelable: true }); e.prompt = () => { window.asked = true; }; dispatchEvent(e); return document.querySelector('.install').hidden; }), false);
await wait(500); if (process.argv[2]) await p.screenshot({ path: process.argv[2] }); await p.tap('.install'); assert.deepEqual(await p.evaluate(() => [window.asked, document.querySelector('.install').hidden]), [true, true]);
// Without internet: the server is gone, and the game still opens.
const old = await p.evaluate(() => caches.keys()); assert.equal(old.length, 1);
server.closeAllConnections(); await new Promise((q) => server.close(q));
await p.reload(); await ready(); assert.equal(await p.evaluate(() => game.state), 'title', 'opens without internet');
// The back button closes things first, and pauses a ride instead of leaving it.
await p.tap('[data-do=start]'); await wait(200); await p.evaluate(() => history.back()); await wait(400);
assert.equal(await p.evaluate(() => game.state), 'paused'); await p.evaluate(() => history.back()); await wait(400); assert.equal(await p.evaluate(() => game.state), 'title');
// A new version replaces the stored one.
await new Promise((q) => server.listen(new URL(url).port, q)); extra = 'new-';
await p.evaluate(() => navigator.serviceWorker.getRegistration().then((r) => r.update()));
await p.waitForFunction((o) => caches.keys().then((k) => k.length === 1 && k[0] !== o), { timeout: 60000 }, old[0]);
await ready(); assert.deepEqual(errors, []);
console.log('all install and offline checks passed');
await b.close(); server.closeAllConnections(); server.close();
