// Bundles the game into one self-contained page and copies it into the Android app.
import { build } from 'esbuild';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const at = (p) => fileURLToPath(new URL(p, import.meta.url));
const cards = {
  name: 'postcards',
  setup(b) {
    b.onResolve({ filter: /^virtual:postcards$/ }, () => ({ path: 'postcards', namespace: 'cards' }));
    b.onLoad({ filter: /.*/, namespace: 'cards' }, () => {
      const dir = at('src/postcards'), out = {};
      if (existsSync(dir)) for (const f of readdirSync(dir)) if (f.endsWith('.jpg')) out[f.slice(0, -4)] = `data:image/jpeg;base64,${readFileSync(`${dir}/${f}`).toString('base64')}`;
      return { contents: `export const postcards = ${JSON.stringify(out)};` };
    });
  },
};
const r = await build({
  entryPoints: [at('src/main.js')], bundle: true, minify: true, write: false, outdir: 'out', format: 'iife',
  target: ['chrome90'], loader: { '.woff2': 'dataurl', '.webp': 'dataurl', '.txt': 'text' }, plugins: [cards],
});
const pick = (ext) => r.outputFiles.find((f) => f.path.endsWith(ext)).text;
const html = readFileSync(at('src/index.html'), 'utf8')
  .replace('/*CSS*/', () => pick('.css')).replace('/*JS*/', () => pick('.js').replaceAll('</script', '<\\/script'));
for (const dir of ['dist', '../android/app/src/main/assets']) { mkdirSync(at(dir), { recursive: true }); writeFileSync(at(`${dir}/index.html`), html); }
console.log(`index.html ${(html.length / 1024).toFixed(0)} KB`);
