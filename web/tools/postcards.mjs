// Photographs every sight, one strip per map. Run after changing a landmark, then build again.
// Usage: node tools/postcards.mjs [map ids...]
// Maps listed here have hand-picked camera spots. All others are framed automatically.
import { mkdirSync, writeFileSync } from 'node:fs';
import puppeteer from 'puppeteer-core';
// Where to stand and look: [camera x, y, height], [target x, y, height], field of view
const views = { egypt: {
  pyramid: [[8, 104, 14], [150, 400, 44], 38], sphinx: [[4, 158, 9], [46, 226, 14], 36],
  nile: [[-284, 812, 7], [-322, 842, 6], 52], philae: [[-286, 912, 14], [-350, 985, 8], 38],
  step: [[262, 744, 12], [350, 860, 24], 46], bent: [[176, 965, 14], [10, 1030, 26], 40],
  karnak: [[2, 1318, 13], [0, 1452, 15], 38], kings: [[-196, 1946, 12], [-235, 2028, 14], 34],
  colossi: [[150, 1794, 9], [198, 1868, 15], 34], siwa: [[82, 2042, 13], [121, 2146, 10], 40],
  abu: [[274, 2126, 13], [320, 2232, 18], 42], lighthouse: [[-14, 2606, 12], [42, 2712, 34], 44],
}, india: {
  indiagate: [[-6, 112, 10], [0, 205, 20], 44], qutub: [[14, 300, 10], [60, 392, 30], 44],
  hawa: [[-262, 752, 12], [-342, 842, 18], 42], amber: [[-196, 1000, 12], [-88, 1000, 26], 46],
  varanasi: [[292, 800, 12], [396, 838, 12], 48], golden: [[142, 1022, 10], [85, 1012, 9], 44],
  taj: [[-26, 1322, 16], [-92, 1545, 34], 34], gateway: [[-240, 1984, 10], [-302, 2092, 14], 40],
  chariot: [[156, 1880, 10], [203, 1934, 11], 42], meenakshi: [[64, 2100, 12], [120, 2205, 26], 46],
  tea: [[252, 2170, 14], [318, 2244, 14], 44], kerala: [[-4, 2716, 9], [14, 2790, 4], 46],
} };
const out = new URL('../src/postcards/', import.meta.url).pathname;
mkdirSync(out, { recursive: true });
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage();
await p.goto(`file://${new URL('../dist/index.html', import.meta.url).pathname}#manual`); await p.waitForSelector('body.ready');
const only = process.argv.slice(2), ids = await p.evaluate(() => game.hud.locations.map((l) => l.id));
for (const place of only.length ? only : ids) {
  const data = await p.evaluate((l, spots) => {
    const g = window.game, c = g.camera, S = 200;
    if (g.location.id !== l) { g.title(); g.travel(l); }
    const T = g.world.terrain, sights = g.location.sights, V = c.position.constructor;
    g.renderer.setPixelRatio(1); g.renderer.setSize(S * 2, S * 2, false);
    g.bus.group.visible = g.hearts.group.visible = false;
    c.aspect = 1;
    const strip = document.createElement('canvas'); strip.width = S * sights.length; strip.height = S;
    const x = strip.getContext('2d'); x.imageSmoothingQuality = 'high';
    sights.forEach((q, i) => {
      const focus = new V(); let bare = false;
      if (spots?.[q.id]) {
        const [from, to, fov] = spots[q.id];
        c.fov = fov;
        c.position.set(from[0], T.base(from[0], -from[1]) + from[2], -from[1]);
        c.up.set(0, 1, 0); c.lookAt(to[0], T.base(to[0], -to[1]) + to[2], -to[1]);
        focus.set(from[0] * 0.6 + to[0] * 0.4, 5, -(from[1] * 0.6 + to[1] * 0.4) + 30);
      } else {
        const o = g.world.landmarkFor(q), lm = g.location.landmarks[g.world.landmarks.indexOf(o)];
        g.glow.box.setFromObject(o);
        const box = g.glow.box, mid = box.getCenter(new V()), size = box.getSize(new V());
        const a = o.rotation.y + (lm.angle ?? 0.35), fov = (c.fov = 36);
        const need = Math.max(size.y * 1.12, Math.min(Math.hypot(size.x, size.z), size.y * 3.7) * 0.86);
        const d = need / 2 / Math.tan((fov * Math.PI) / 360) + Math.min(size.x, size.z) * 0.35;
        c.position.set(mid.x + Math.sin(a) * d, 0, mid.z + Math.cos(a) * d);
        c.position.y = Math.max(box.min.y + size.y * 0.42, T.at(c.position.x, c.position.z) + 3);
        // Rise until no hill hides the foot of the sight.
        const reach = 1 - Math.min(size.x, size.z) / 2 / d, foot = Math.max(box.min.y, T.at(mid.x, mid.z)) + size.y * 0.08;
        const hill = () => { for (let t = 0.1; t < reach; t += 0.04) if (T.at(c.position.x + (mid.x - c.position.x) * t, c.position.z + (mid.z - c.position.z) * t) > c.position.y + (foot - c.position.y) * t) return true; return false; };
        for (let k = 0; k < 40 && hill(); k++) c.position.y += 1.5;
        c.lookAt(mid.x, box.min.y + size.y * 0.5, mid.z);
        focus.copy(mid); focus.z += 30; bare = true;
      }
      c.updateProjectionMatrix();
      g.world.update(20, focus, c); c.updateMatrixWorld();
      // Trees, rocks and houses would only get in front of a sight that is framed automatically.
      const hidden = [];
      if (bare) { g.world.scene.traverse((o) => { if (o.isInstancedMesh && o.visible) hidden.push(o); }); g.world.landmarks.forEach((o, j) => { const l = g.location.landmarks[j]; if (l.type === 'decor' && l.pad && o.visible) hidden.push(o); }); }
      hidden.forEach((o) => { o.visible = false; });
      g.renderer.render(g.world.scene, c);
      hidden.forEach((o) => { o.visible = true; });
      x.drawImage(g.renderer.domElement, i * S, 0, S, S);
    });
    g.bus.group.visible = true;
    return strip.toDataURL('image/jpeg', 0.8);
  }, place, views[place]);
  writeFileSync(`${out}${place}.jpg`, Buffer.from(data.split(',')[1], 'base64'));
}
await b.close();
