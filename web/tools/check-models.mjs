// Builds every landmark and reports broken shapes: node tools/check-models.mjs [ids]
import puppeteer from 'puppeteer-core';
const only = process.argv.slice(2);
const b = await puppeteer.launch({ protocolTimeout: 240000, executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage(); p.on('pageerror', (e) => console.log('ERR', e.message));
await p.goto(`file://${new URL('../dist/index.html', import.meta.url).pathname}#manual`); await p.waitForSelector('body.ready');
const r = await p.evaluate((ids) => {
  const out = [], all = new Set(); let n = 0;
  for (const l of game.hud.locations) {
    for (const q of l.sights) { if (all.has(q.id)) out.push(`double id ${q.id}`); all.add(q.id); if (q.fact.length > 175) out.push(`long fact ${q.id} ${q.fact.length}`); }
    if (l.id === 'egypt' || l.id === 'india' || (ids.length && !ids.includes(l.id))) continue;
    l.landmarks.forEach((m, i) => { if (!m.build || m.type === 'gate') return; const name = l.sights[i]?.id ?? `${l.id} decor`; let g; try { g = m.build(); } catch (e) { out.push(`${name}: ${e.message}`); return; } n++; let reach = 0;
      g.traverse((o) => { const P = o.geometry?.attributes.position; if (!P) return; if (P.array.some((v) => Number.isNaN(v))) out.push(`NaN in ${name}`); if (i < 5 && o.parent === g && o.position.lengthSq() === 0) for (let k = 0; k < P.count; k++) reach = Math.max(reach, Math.hypot(P.getX(k), Math.max(0, P.getZ(k)))); o.geometry.dispose(); });
      if (i < 5 && m.pad && reach > m.clear + 14) out.push(`${name} reaches ${reach.toFixed(0)}, clear ${m.clear}`); });
  }
  return [n, all.size, out];
}, only);
console.log(r[0], 'models,', r[1], 'sights'); console.log(r[2].join('\n'));
await b.close();
