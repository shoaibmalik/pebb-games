// Standalone games: games/<slug>/game.html is one self-contained HTML file, kept as supplied, and is
// served at /play/<slug>/. Links to CDNs are pointed at this site's own copies (MediaPipe from
// public/mediapipe, three.js from node_modules), and the build fails if any other outside address is
// left, so no game talks to another server (the privacy page promises this). Runs after the Vite build.
import { readdir, readFile, writeFile, mkdir, cp, access } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const mp = JSON.parse(await readFile(`${root}node_modules/@mediapipe/tasks-vision/package.json`, 'utf8')).version;
const THREE = '/play/_vendor/three.module.js';
await mkdir(`${root}public/play/_vendor`, { recursive: true });
await cp(`${root}node_modules/three/build/three.module.js`, `${root}public${THREE}`);
await cp(`${root}node_modules/three/build/three.core.js`, `${root}public/play/_vendor/three.core.js`).catch(() => {});

const rewrites = [
  [/https:\/\/cdn\.jsdelivr\.net\/npm\/@mediapipe\/tasks-vision@[\d.]+/g, `/mediapipe/${mp}`],
  [/https:\/\/storage\.googleapis\.com\/mediapipe-models\/[a-z_]+\/[a-z_]+\/float16\/1\/([a-z_]+\.task)/g, `/mediapipe/${mp}/$1`],
  [/https:\/\/cdn\.jsdelivr\.net\/npm\/three@[\d.]+\/build\/three\.module(?:\.min)?\.js/g, THREE],
];
// never fetched: XML namespace names, and the help links inside three.js's console warnings
const allowed = new Set(['www.w3.org', 'discourse.threejs.org']);

const done = [], problems = [];
for (const slug of await readdir(`${root}games`)) {
  if (slug.startsWith('_')) continue;
  const src = `${root}games/${slug}/game.html`;
  try { await access(src); } catch { continue; }
  let html = await readFile(src, 'utf8');
  for (const [from, to] of rewrites) html = html.replace(from, to);
  for (const host of new Set([...html.matchAll(/https?:\/\/([a-z0-9.-]+\.[a-z]{2,})/gi)].map((m) => m[1].toLowerCase()))) {
    if (!allowed.has(host)) problems.push(`games/${slug}/game.html still loads from ${host}`);
  }
  for (const m of html.matchAll(/\/mediapipe\/[\d.]+\/([a-z_]+\.task)/g)) {
    try { await access(`${root}public/mediapipe/${mp}/${m[1]}`); } catch { problems.push(`games/${slug}/game.html needs public/mediapipe/${mp}/${m[1]} (add it to vendor/mediapipe and scripts/sync-mediapipe.mjs)`); }
  }
  await mkdir(`${root}public/play/${slug}`, { recursive: true });
  await writeFile(`${root}public/play/${slug}/index.html`, html);
  done.push(slug);
}
if (problems.length) { console.error('✗ standalone games:\n  ' + [...new Set(problems)].join('\n  ')); process.exit(1); }
console.log(`✓ ${done.length} standalone games copied to public/play/`);
