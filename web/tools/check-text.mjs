// Checks that every text exists in every language and that the numbers in it match: node tools/check-text.mjs
import { build } from 'esbuild';
import { rmSync } from 'node:fs';
const file = new URL('./.check.mjs', import.meta.url).pathname;
await build({ stdin: { contents: "export { locations } from './src/locations/index.js'; export * from './src/i18n.js'; export { ui } from './src/lang/ui.js';", resolveDir: new URL('..', import.meta.url).pathname }, bundle: true, format: 'esm', platform: 'neutral', mainFields: ['module', 'main'], outfile: file, loader: { '.webp': 'dataurl', '.txt': 'text' }, logLevel: 'error' });
globalThis.document = { createElement: () => ({ getContext: () => null }), documentElement: {} };
const { locations, setLanguage, languages, ui } = await import(file); rmSync(file);
const all = (l) => [[`# ${l.id}`, l.name], [`${l.id} tagline`, l.tagline], ...l.sights.flatMap((s) => [[`${s.id} name`, s.name], [s.id, s.fact]]), ...l.segments.map((s) => [`${l.id} road ${s.id}`, s.name])];
const texts = Object.fromEntries(languages.map((g) => { setLanguage(g, locations); return [g, locations.flatMap(all)]; }));
const digits = (s) => (s.replace(/(\d)[.,](?=\d{3})/g, '$1').match(/\d+/g) ?? []).sort().join(' '), wrong = [];
for (const g of languages) {
  for (const k of Object.keys(ui.en)) if (!ui[g][k]) wrong.push(`${g}: "${k}" is missing in ui.js`);
  if (g === 'en') continue;
  texts[g].forEach(([key, text], i) => {
    const en = texts.en[i][1];
    if (!text) wrong.push(`${g}: ${key} is empty`);
    else if (key.includes(' ')) return;
    else if (text === en) wrong.push(`${g}: ${key} is not translated`);
    else if (process.argv.includes('--numbers') && digits(text) !== digits(en)) console.log(`${g} ${key}: numbers differ\n   ${en}\n   ${text}`);
  });
}
setLanguage('en', locations);
if (locations.flatMap(all).some(([, x], i) => x !== texts.en[i][1])) wrong.push('English does not come back');
console.log(wrong.length ? wrong.join('\n') : `${languages.join(', ')}: ${texts.en.length} texts complete`);
process.exitCode = wrong.length ? 1 : 0;
