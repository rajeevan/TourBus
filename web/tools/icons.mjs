// Draws the app icons from src/app/icon.svg: node tools/icons.mjs
import { readFileSync } from 'node:fs';
import puppeteer from 'puppeteer-core';
const dir = new URL('../src/app/', import.meta.url), svg = readFileSync(new URL('icon.svg', dir), 'utf8');
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] }), p = await b.newPage();
// Phones cut a maskable icon into their own shape, so it keeps a wide border. The others are cropped, and Apple rounds its own corners.
for (const [name, size, box, round] of [['icon-192', 192, '18 18 72 72', 20], ['icon-512', 512, '18 18 72 72', 20], ['icon-maskable-512', 512, '0 0 108 108', 0], ['apple-touch-icon', 180, '18 18 72 72', 0]]) {
  await p.setViewport({ width: size, height: size });
  await p.setContent(`<style>*{margin:0}svg{display:block;width:100vw;height:100vh;border-radius:${round}%}</style>${svg.replace('0 0 108 108', box)}`);
  await p.screenshot({ path: new URL(`${name}.png`, dir).pathname, omitBackground: true });
}
await b.close();
