// Prepares the world map and the flags: node tools/worldmap.mjs
// Map shapes: Natural Earth (public domain) through world-atlas. Flags: flag-icons (MIT).
import { readFileSync, writeFileSync } from 'node:fs';
import { feature, quantize } from 'topojson-client';
import { presimplify, simplify } from 'topojson-simplify';
import puppeteer from 'puppeteer-core';
import { places } from '../src/places.js';

const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');
let topo = JSON.parse(read('../node_modules/world-atlas/countries-50m.json'));
topo = simplify(presimplify(topo), 0.012);
const { transform, arcs } = quantize(topo, 9000), geo = topo.objects.countries.geometries;
const rings = (g) => (g.type === 'Polygon' ? [g.arcs] : g.type === 'MultiPolygon' ? g.arcs : []);
const box = (poly) => { const c = feature(topo, { type: 'Polygon', arcs: poly }).geometry.coordinates[0], X = c.map((p) => p[0]), Y = c.map((p) => p[1]); return [Math.min(...X), Math.min(...Y), Math.max(...X), Math.max(...Y)]; };
const by = new Map();
for (const g of geo) by.set(g.properties.name, rings(g).map((arcs) => ({ arcs, box: box(arcs) })));
by.delete('Antarctica');
// The United Nations map counts Crimea with Ukraine and all of the island with Cyprus.
const move = (from, to, test) => { const a = by.get(from) ?? []; by.get(to).push(...a.filter((p) => test(p.box))); by.set(from, a.filter((p) => !test(p.box))); };
move('Russia', 'Ukraine', (b) => b[0] > 32 && b[2] < 37 && b[1] > 44 && b[3] < 46.6);
for (const n of ['N. Cyprus', 'Cyprus U.N. Buffer Zone']) move(n, 'Cyprus', () => true);
move('Somaliland', 'Somalia', () => true);
const area = (b) => (b[2] - b[0]) * (b[3] - b[1]);
const names = {}, countries = [];
for (const [id, [, , , name]] of Object.entries(places)) names[name ?? id.split('-').map((w) => w[0].toUpperCase() + w.slice(1)).join(' ')] = id;
for (const [name, polys] of by) {
  const best = Math.max(...polys.map((p) => area(p.box)));
  const keep = polys.filter((p) => area(p.box) > 0.35 || area(p.box) === best);
  if (keep.length) { const id = names[name]; delete names[name]; countries.push([id ?? '', keep.map((p) => p.arcs), [0, 1, 2, 3].map((i) => +(i < 2 ? Math.min : Math.max)(...keep.map((p) => p.box[i])).toFixed(1))]); }
}
console.log('countries', countries.length, 'not on the map:', names);
// Only keep the arcs that are still used.
const ids = new Map(), out = [], use = (i) => { const k = i < 0 ? ~i : i; if (!ids.has(k)) { ids.set(k, out.length); out.push(arcs[k].flat()); } return i < 0 ? ~ids.get(k) : ids.get(k); };
for (const c of countries) c[1] = c[1].map((poly) => poly.map((ring) => ring.map(use)));
const json = JSON.stringify({ t: [...transform.scale, ...transform.translate], arcs: out, countries });
writeFileSync(new URL('../src/worldmap.json', import.meta.url), json);
console.log('map', (json.length / 1024).toFixed(0), 'KB', out.reduce((a, x) => a + x.length / 2, 0), 'points');

const codes = Object.values(places).map((p) => p[0]), W = 96, H = 72, COLS = 10;
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] }), p = await b.newPage();
const svgs = codes.map((c) => `data:image/svg+xml;base64,${Buffer.from(read(`../node_modules/flag-icons/flags/4x3/${c}.svg`)).toString('base64')}`);
const url = await p.evaluate(async (list, W, H, COLS) => {
  const c = document.createElement('canvas'); c.width = W * COLS; c.height = H * Math.ceil(list.length / COLS); const x = c.getContext('2d');
  await Promise.all(list.map(async (src, i) => { const m = new Image(); m.src = src; await m.decode(); x.drawImage(m, (i % COLS) * W, Math.floor(i / COLS) * H, W, H); }));
  return c.toDataURL('image/webp', 0.9);
}, svgs, W, H, COLS);
writeFileSync(new URL('../src/flags.webp', import.meta.url), Buffer.from(url.split(',')[1], 'base64'));
console.log('flags', (url.length * 0.75 / 1024).toFixed(0), 'KB');
await b.close();
