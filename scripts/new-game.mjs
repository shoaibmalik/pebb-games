// npm run new-game <slug> — scaffolds games/<slug>/ from games/_template/.
// The new game starts as "hidden"; set "status": "live" in game.json to show it.
import { cp, readFile, writeFile, access } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
const slug = process.argv[2];
if (!slug || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) {
  console.error('Usage: npm run new-game <slug>   (lowercase letters, numbers and dashes, e.g. magic-paint)');
  process.exit(1);
}
const root = fileURLToPath(new URL('..', import.meta.url));
const dir = `${root}games/${slug}`;
try { await access(dir); console.error(`✗ games/${slug} already exists`); process.exit(1); } catch {}
await cp(`${root}games/_template`, dir, { recursive: true });
const title = slug.split('-').map((w) => w[0].toUpperCase() + w.slice(1)).join(' ');
const date = new Date().toISOString().slice(0, 10);
for (const f of ['game.json', 'index.html', 'main.ts']) {
  const p = `${dir}/${f}`;
  await writeFile(p, (await readFile(p, 'utf8')).replaceAll('__SLUG__', slug).replaceAll('__TITLE__', title).replaceAll('__DATE__', date));
}
console.log(`✓ Created games/${slug}/
Next:
  1. Add narrator clips to games/${slug}/audio/ (including done.mp3)
  2. Add a 4:3 thumb.webp (or art/thumb.svg, then npm run thumbs)
  3. Edit game.json and main.ts, then set "status": "live"
  4. npm run dev`);
