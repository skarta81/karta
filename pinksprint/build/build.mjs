// Single-file build for "Pink Sprint": bundles game-source (React + vendor three.js)
// into one offline index.html, then re-applies the site patches:
//   - meta robots noindex
//   - the password gate is NOT part of this public repo (removed on purpose)
//   - audio script (chained music1.mp3/music2.mp3 + sfx)
//   - ps-crop CSS
import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync, copyFileSync, existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '..');                 // .../pinksprint
const src = join(root, 'game-source');
const dist = join(here, 'dist');
const patches = join(here, 'patches');
mkdirSync(dist, { recursive: true });

await build({
  entryPoints: [join(src, 'main.tsx')],
  bundle: true,
  format: 'iife',
  minify: true,
  outfile: join(dist, 'app.js'),
  platform: 'browser',
  target: 'es2020',
  jsx: 'transform',
  alias: { '@instinct/files': join(here, 'offline-files.tsx') },
  nodePaths: [join(here, 'node_modules')],
  absWorkingDir: here,
  define: { 'process.env.NODE_ENV': '"production"' },
  logLevel: 'warning',
});

const js = readFileSync(join(dist, 'app.js'), 'utf8').replace(/\n+$/, '');
const css = readFileSync(join(dist, 'app.css'), 'utf8').replace(/\n+$/, '');
const OFFLINE_BASE = 'html{background:#f8f4ef}body{margin:0;font-family:Arial,sans-serif}.offline-game{margin:0 auto;padding:12px;box-sizing:border-box;max-width:700px;background:#fff;min-height:100dvh}';

const read = (p) => readFileSync(p, 'utf8');
const gate = ''; // password gate intentionally omitted from the public repo
const crop = read(join(patches, 'crop.html'));
const audio = read(join(root, 'audio_snippet.html'));
const NOINDEX = '<meta name="robots" content="noindex,nofollow,noarchive">';
// While the gate is up the game must not open its modal intro dialog (a top-layer dialog
// would sit above the gate and make the whole page inert).

const html =
  `<!doctype html><html lang="he" dir="rtl"><head>\n` +
  `${NOINDEX}<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><title>ספרינט ורוד</title>` +
  `<style>${OFFLINE_BASE}${css}\n</style>${crop}\n</head><body>\n` +
  `<div id="root"></div><script>${js}\n</script>${audio}\n</body></html>`;

const out = join(dist, 'index.html');
writeFileSync(out, html);
// The owner's portrait is deliberately NOT inlined: it ships as a sibling file that only the hidden
// admin panel fetches, so the normal page path never loads it.
const ref = join(root, 'game-source', 'photos', 'policewoman.jpg');
if (existsSync(ref)) copyFileSync(ref, join(dist, 'policewoman.jpg'));
console.log(`wrote ${out} (${(html.length / 1024).toFixed(0)} KB)`);
