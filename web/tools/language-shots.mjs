// Photographs the screens in one language and lists texts that do not fit: node tools/language-shots.mjs out-dir de [width height]
import puppeteer from 'puppeteer-core';
const [out, lang, width = 412, height = 892] = process.argv.slice(2);
const b = await puppeteer.launch({ protocolTimeout: 240000, executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage(); p.on('pageerror', (e) => console.log('ERROR', e.message));
await p.setViewport({ width: +width, height: +height, hasTouch: true, isMobile: true });
await p.evaluateOnNewDocument((l) => localStorage.setItem('heart-bus', JSON.stringify({ lang: l, stamps: ['pyramids', 'fr-eiffel'], place: 'uae' })), lang);
await p.goto(`file://${new URL('../dist/index.html', import.meta.url).pathname}#manual`); await p.waitForSelector('body.ready');
const wait = (ms) => new Promise((q) => setTimeout(q, ms)), shot = async (name) => { await p.evaluate(() => game.render()); await wait(700); await p.screenshot({ path: `${out}/${lang}-${width}-${name}.jpg`, type: 'jpeg', quality: 80 }); };
const step = (n) => p.evaluate((k) => { for (let i = 0; i < k; i++) game.step(1 / 30); }, n);
await step(30); await shot('1title');
await p.evaluate(() => game.start()); await step(45); await shot('2start');
await p.evaluate(() => { for (let i = 0; i < 3000 && !game.forkAhead(); i++) game.step(1 / 30); for (let i = 0; i < 60; i++) game.step(1 / 30); }); await shot('3fork');
await p.evaluate(() => { for (let i = 0; i < 6000 && !(game.sight && !game.forkAhead()); i++) game.step(1 / 30); for (let i = 0; i < 60; i++) game.step(1 / 30); game.visit(); for (let i = 0; i < 90; i++) game.step(1 / 30); }); await shot('4info');
await p.evaluate(() => game.hud.closeCard()); await shot('5looking');
await p.evaluate(() => { game.toggleStop(); game.pause(); }); await shot('6pause');
await p.evaluate(() => { game.resume(); for (let i = 0; i < 9000 && game.state === 'ride'; i++) game.step(1 / 30); }); await shot('7finish');
await p.evaluate(() => game.hud.openPassport()); await shot('8passport');
await p.evaluate(() => { game.hud.closePassport(); game.title(); game.hud.openForks(); }); await shot('10forks');
await p.evaluate(() => { game.hud.closeForks(); game.hud.openAtlas(); for (let i = 0; i < 60; i++) game.hud.atlas.frame(1 / 30); }); await shot('9map');
await p.evaluate(() => game.hud.closeAtlas());
// Measure every name and fact in its own box.
console.log(JSON.stringify(await p.evaluate(() => {
  const h = game.hud, $ = (q) => document.querySelector(q), bad = [], keep = game.location; let card = 0, title = 1e9;
  const spill = (e) => e.scrollWidth > e.clientWidth + 1;
  h.show('ride');
  for (const l of h.locations) {
    game.location = l; h.show('title');
    const gap = $('.depart').getBoundingClientRect().top - $('.title header').getBoundingClientRect().bottom; title = Math.min(title, gap);
    if (gap < 8 || spill($('.place')) || spill($('.go'))) bad.push(`start screen ${l.id} ${gap | 0}`);
    h.show('ride');
    for (const s of l.sights) { h.postcard(s, true); const r = $('.postcard').getBoundingClientRect(); card = Math.max(card, r.bottom); if (spill($('.postcard')) || spill($('.postcard h2')) || r.bottom > innerHeight * 0.56) bad.push(`information ${s.id} ${r.bottom | 0}`); }
    for (const s of l.segments.filter((q) => q.next.length > 1)) { h.fork(s.next.map((id) => l.segments.find((q) => q.id === id)), 0); for (const f of document.querySelectorAll('.fork button')) if (spill(f) || f.clientHeight > 130) bad.push(`fork ${l.id} ${f.textContent}`); h.fork(null); }
    h.openForks(); for (const f of document.querySelectorAll('.roads button')) if (spill(f)) bad.push(`road ${l.id} ${f.textContent}`); h.closeForks();
  }
  for (const q of ['.stop', '.info', '.hint.tap']) { const r = $(q).getBoundingClientRect(); if (r.left < 0 || r.right > innerWidth) bad.push(`${q} is too wide`); }
  if ($('.info').getBoundingClientRect().right > $('.stop').getBoundingClientRect().left) bad.push('the two bottom buttons touch');
  game.location = keep; return { lowestCard: card, leastTitleGap: title, bad };
})));
await b.close();
