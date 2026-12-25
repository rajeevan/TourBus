// Contact sheets for checking maps: node tools/tour.mjs out-dir id [id...]
// One row per map: start screen, five sights as seen while driving past.
import puppeteer from 'puppeteer-core';
const [out, ...ids] = process.argv.slice(2);
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'], protocolTimeout: 180000 });
const p = await b.newPage();
p.on('console', (m) => ['error', 'warn'].includes(m.type()) && !m.text().includes('GPU') && console.log(m.text().slice(0, 400)));
p.on('pageerror', (e) => console.log('PAGEERROR', e.message, e.stack?.slice(0, 400)));
await p.setViewport({ width: 330, height: 560 });
await p.goto(`file://${new URL('../dist/index.html', import.meta.url).pathname}#manual`); await p.waitForSelector('body.ready');
await p.evaluate(() => { document.getElementById('ui').style.display = 'none'; });
for (const id of ids) {
  const r = await p.evaluate((l) => {
    const g = game; g.title(); if (g.location.id !== l) g.travel(l);
    const sheet = document.createElement('canvas'); sheet.width = 330 * 6; sheet.height = 560; const x = sheet.getContext('2d'); let top = 0;
    const snap = (i) => { g.glow.level = 0; g.render(); top = Math.max(top, g.renderer.info.render.triangles); x.drawImage(g.renderer.domElement, i * 330, 0, 330, 560); };
    for (let i = 0; i < 20; i++) g.step(0.05); snap(0);
    g.start();
    g.location.sights.forEach((q, i) => {
      g.seg = g.world.network.byId.get(q.on);
      const y = q.span[0] + (q.span[1] - q.span[0]) * 0.55;
      g.s = g.seg.samples.reduce((a, w, j) => (Math.abs(w.z + y) < a[0] ? [Math.abs(w.z + y), j] : a), [1e9, 0])[1] / (g.seg.samples.length - 1) * g.seg.length - 22;
      g.lat = g.target = 0; g.camHeading = null; g.speed = 15; for (let k = 0; k < 30; k++) g.step(0.05); snap(i + 1);
    });
    return [sheet.toDataURL('image/jpeg', 0.8), top];
  }, id);
  (await import('node:fs')).writeFileSync(`${out}/${id}.jpg`, Buffer.from(r[0].split(',')[1], 'base64'));
  console.log(id, r[1], 'triangles');
}
await b.close();
