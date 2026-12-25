// Lists every text a translator needs, one line per text: node tools/dump-text.mjs > texts.txt
import { build } from 'esbuild';
import { rmSync } from 'node:fs';
const file = new URL('./.texts.mjs', import.meta.url).pathname;
await build({ stdin: { contents: "export { locations } from './src/locations/index.js';", resolveDir: new URL('..', import.meta.url).pathname }, bundle: true, format: 'esm', platform: 'neutral', mainFields: ['module', 'main'], outfile: file, loader: { '.webp': 'dataurl', '.txt': 'text' }, logLevel: 'error' });
globalThis.document = { createElement: () => ({ getContext: () => null }) };
const { locations } = await import(file); rmSync(file);
for (const l of locations) {
  console.log(`# ${l.id} | ${l.name} | ${l.tagline} | ${l.segments.filter((s) => s.name !== l.name && !l.sights.some((q) => q.name === s.name)).map((s) => `${s.id}=${s.name}`).join(' ; ')}`);
  for (const q of l.sights) console.log(`${q.id} | ${q.name} | ${q.fact}`);
}
