// Renders the game at chosen points: node tools/shoot.mjs out-dir [+india] name=seg:y[:lat] ...
import puppeteer from 'puppeteer-core';
const [out, ...shots] = process.argv.slice(2);
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'], protocolTimeout: 180000 });
const p = await b.newPage();
p.on('console', (m) => ['error', 'warn'].includes(m.type()) && console.log(m.type(), m.text().slice(0, 600)));
p.on('pageerror', (e) => console.log('PAGEERROR', e.message, e.stack?.slice(0, 500)));
await p.setViewport({ width: 412, height: 892, deviceScaleFactor: 1 });
let t0 = Date.now();
await p.goto(`file://${new URL('../dist/index.html', import.meta.url).pathname}#manual`);
await p.waitForSelector('body.ready', { timeout: 60000 }).catch(async () => console.log(await p.evaluate(() => document.getElementById('loading').textContent)));
console.log('load ms', Date.now() - t0);
for (const s of shots) {
  if (s[0] === '+') { await p.evaluate((id) => { game.title(); game.travel(id); }, s.slice(1)); continue; }
  const [name, where] = s.split('=');
  t0 = Date.now();
  const info = await p.evaluate((w) => {
    const g = window.game;
    if (w === 'title') { for (let i = 0; i < 40; i++) g.step(0.05); }
    else {
      const [id, y, lat, tap] = w.split(':');
      if (g.state !== 'ride') g.start();
      g.seg = g.world.network.byId.get(id);
      g.s = g.seg.project(g.seg.at(0).x, -y, 0, 9999).s;
      g.s = g.seg.samples.reduce((a, q, i) => Math.abs(q.z + +y) < a[0] ? [Math.abs(q.z + +y), i] : a, [1e9, 0])[1] / (g.seg.samples.length - 1) * g.seg.length - 30;
      g.lat = g.target = +(lat || 0); g.camHeading = null; g.speed = 15;
      for (let i = 0; i < 40; i++) g.step(0.05);
      if (tap) { g.visit(); for (let i = 0; i < 80; i++) g.step(0.05); }
    }
    g.render();
    return [g.renderer.info.render.triangles, g.renderer.info.render.calls];
  }, where);
  await new Promise((r) => setTimeout(r, 600));
  await p.screenshot({ path: `${out}/${name}.jpg`, type: 'jpeg', quality: 82 });
  console.log(name, info.join(' tris, '), 'calls', Date.now() - t0, 'ms');
}
await b.close();
