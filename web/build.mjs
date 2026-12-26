// Bundles the game into one self-contained page, and adds what a browser needs to install it.
import { build } from 'esbuild';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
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
const files = { 'index.html': Buffer.from(html) };
for (const f of ['manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'apple-touch-icon.png']) files[f] = readFileSync(at(`src/app/${f}`));
// The version is made from the contents, so installed games notice every change and nothing else.
const worker = readFileSync(at('src/app/sw.js'), 'utf8'), version = createHash('sha256').update(worker);
for (const data of Object.values(files)) version.update(data);
files['sw.js'] = worker.replace('__VERSION__', version.digest('hex').slice(0, 12)).replace('__FILES__', JSON.stringify(Object.keys(files).map((f) => (f === 'index.html' ? './' : f))));
rmSync(at('dist'), { recursive: true, force: true }); mkdirSync(at('dist'));
for (const [name, data] of Object.entries(files)) writeFileSync(at(`dist/${name}`), data);
console.log(`index.html ${(html.length / 1024).toFixed(0)} KB`);
