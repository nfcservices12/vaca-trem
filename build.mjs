// Build: TypeScript/React com esbuild + Tailwind CSS v4 → pasta docs/ (publicada pelo GitHub Pages).
// Uso: node build.mjs        (NODE_PATH precisa apontar para os node_modules com react, react-dom, react-icons, tailwindcss)
import { build } from 'esbuild';
import { compile } from 'tailwindcss';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const root = path.dirname(new URL(import.meta.url).pathname);
const out = path.join(root, 'docs');
const require = createRequire(import.meta.url);
const nodePaths = (process.env.NODE_PATH || '').split(path.delimiter).filter(Boolean);

fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(path.join(out, 'assets'), { recursive: true });

// 1) JavaScript (o painel /admin vira um arquivo separado, baixado só quando abrem o painel)
await build({
  entryPoints: [path.join(root, 'src/main.tsx')],
  outdir: path.join(out, 'assets'),
  bundle: true,
  splitting: true,
  format: 'esm',
  minify: true,
  target: ['es2020', 'safari15'],
  jsx: 'automatic',
  nodePaths,
  define: { 'process.env.NODE_ENV': '"production"' },
  chunkNames: 'chunk-[hash]',
  legalComments: 'none',
  logLevel: 'warning',
});

// 2) CSS: Tailwind v4 compilado só com as classes usadas no código
const twBase = path.join(path.dirname(require.resolve('tailwindcss', { paths: [root, ...nodePaths] })), '..');
const files = [];
(function walk(d) {
  for (const f of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, f.name);
    if (f.isDirectory()) walk(p);
    else if (/\.(tsx?|html)$/.test(f.name)) files.push(p);
  }
})(path.join(root, 'src'));
files.push(path.join(root, 'index.html'));
const candidates = new Set();
for (const f of files) {
  for (const tok of fs.readFileSync(f, 'utf8').split(/[\s"'`{}<>]+/)) {
    if (tok && tok.length < 120) candidates.add(tok.replace(/[,;]$/, ''));
  }
}
const css = fs.readFileSync(path.join(root, 'src/styles.css'), 'utf8');
const compiler = await compile(css, {
  base: root,
  loadStylesheet: async (id, base) => {
    const file = id === 'tailwindcss' ? path.join(twBase, 'index.css') : path.resolve(base, id);
    return { path: file, base: path.dirname(file), content: fs.readFileSync(file, 'utf8') };
  },
});
let outCss = compiler.build([...candidates]);
// minificação simples (o CSS do Tailwind já sai organizado)
const { transform } = await import('esbuild');
outCss = (await transform(outCss, { loader: 'css', minify: true, target: ['safari15'] })).code;
fs.writeFileSync(path.join(out, 'assets/app.css'), outCss);

// 3) HTML e arquivos estáticos
const stamp = Date.now().toString(36);
fs.writeFileSync(path.join(out, 'index.html'), fs.readFileSync(path.join(root, 'index.html'), 'utf8').replaceAll('__BUILD__', stamp));
fs.cpSync(path.join(root, 'public'), out, { recursive: true });
fs.writeFileSync(path.join(out, '.nojekyll'), '');

const size = (f) => (fs.statSync(path.join(out, 'assets', f)).size / 1024).toFixed(0) + ' KB';
console.log('build ok:', fs.readdirSync(path.join(out, 'assets')).map((f) => `${f} ${size(f)}`).join(' · '));
