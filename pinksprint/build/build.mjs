// Single-file build for "Pink Sprint": bundles game-source (React + vendor three.js)
// into one offline index.html, then re-applies the site patches:
//   - meta robots noindex
//   - the password gate is NOT part of this public repo (removed on purpose)
//   - audio script (chained music1.mp3/music2.mp3 + sfx)
//   - ps-crop CSS
import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync, copyFileSync, existsSync, rmSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '..');                 // .../pinksprint
const src = join(root, 'game-source');
const dist = join(here, 'dist');
const patches = join(here, 'patches');
mkdirSync(dist, { recursive: true });

// ---- admin panel code ----
// The admin code is not in the repo and not in the sources. A build that should ship a working panel
// passes it in PS_ADMIN_CODE, or drops it into game-source/adminCode.local (gitignored); only a
// salted, stretched digest of it is inlined. With no code the digest is '0', which no input matches,
// so the panel is unreachable.
const ADMIN_ROUNDS = 48000;
function adminDigest(code) {
  let h = 0x811c9dc5 >>> 0; const s = 'ps-admin::' + code;
  for (let r = 0; r < ADMIN_ROUNDS; r++) for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; h = ((h << 7) | (h >>> 25)) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
}
const codePath = join(src, 'adminCode.local');
const adminCode = (process.env.PS_ADMIN_CODE || (existsSync(codePath) ? readFileSync(codePath, 'utf8') : '')).trim();
const ADMIN_DIGEST = adminCode ? adminDigest(adminCode) : '0';
// The owner's portrait is never inlined in the page: when game-source/photos/policewoman.jpg exists the
// build copies it next to index.html and the admin panel fetches it on open; otherwise the panel says
// the portrait is not in this build. (The public repo ships no photos, so it gets ''.)
const photoSrc = join(src, 'photos', 'policewoman.jpg');
const PHOTO_URL = existsSync(photoSrc) ? 'policewoman.jpg' : '';

// ---- shared leaderboard (GitHub-hosted scores.json) ----
// The shared board lives in its own repo (default skarta81/pinksprint-scores). The page reads
// scores.json through raw.githubusercontent.com and appends through the Contents API (PUT with sha).
// The write token is never committed: PS_SCORES_TOKEN, or the gitignored game-source/scoresToken.local.
// Without a token the shared board is read-only and saves stay in localStorage.
const SCORES_REPO = (process.env.PS_SCORES_REPO || 'skarta81/pinksprint-scores').trim();
const SCORES_BRANCH = (process.env.PS_SCORES_BRANCH || 'main').trim();
const SCORES_PATH = (process.env.PS_SCORES_PATH || 'scores.json').trim();
const scoresTokenPath = join(src, 'scoresToken.local');
const SCORES_TOKEN = (process.env.PS_SCORES_TOKEN || (existsSync(scoresTokenPath) ? readFileSync(scoresTokenPath, 'utf8') : '')).trim();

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
  define: { 'process.env.NODE_ENV': '"production"', __PS_ADMIN_DIGEST__: JSON.stringify(ADMIN_DIGEST), __PS_ADMIN_PHOTO_URL__: JSON.stringify(PHOTO_URL),
    __PS_SCORES_REPO__: JSON.stringify(SCORES_REPO), __PS_SCORES_BRANCH__: JSON.stringify(SCORES_BRANCH), __PS_SCORES_PATH__: JSON.stringify(SCORES_PATH), __PS_SCORES_TOKEN__: JSON.stringify(SCORES_TOKEN) },
  logLevel: 'warning',
});

// The bundle is inlined in a <script> element, so a literal </script> inside a string (a regex, a
// template, a comment) must not close the element early: escape the slash. 
const js = readFileSync(join(dist, 'app.js'), 'utf8').replace(/\n+$/, '').replace(/<\/script/gi, '<\\/script');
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
// The owner's portrait ships as a sibling file that only the hidden admin panel fetches, never inside
// the page. A build with no photos (like the public one) removes any stale copy.
const photoOut = join(dist, 'policewoman.jpg');
if (PHOTO_URL) copyFileSync(photoSrc, photoOut);
else if (existsSync(photoOut)) rmSync(photoOut);
console.log(`wrote ${out} (${(html.length / 1024).toFixed(0)} KB)`);
console.log(adminCode ? `admin panel: enabled (digest ${ADMIN_DIGEST})` : 'admin panel: disabled (no PS_ADMIN_CODE / adminCode.local)');
console.log(SCORES_REPO ? `leaderboard: ${SCORES_REPO}/${SCORES_PATH} (${SCORES_TOKEN ? 'write enabled' : 'read-only, no token'})` : 'leaderboard: local only');
