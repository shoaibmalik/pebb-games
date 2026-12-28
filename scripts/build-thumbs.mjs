// Renders games/<slug>/art/thumb.svg to games/<slug>/thumb.webp (960x720, 4:3).
// If you drop in a final thumb.webp yourself, delete art/thumb.svg so it is not overwritten.
import sharp from 'sharp';
import { readdir, access } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const games = fileURLToPath(new URL('../games/', import.meta.url));
for (const slug of await readdir(games)) {
  if (slug.startsWith('_')) continue;
  const src = join(games, slug, 'art', 'thumb.svg');
  try { await access(src); } catch { continue; }
  await sharp(src, { density: 144 }).resize(960, 720).webp({ quality: 82 }).toFile(join(games, slug, 'thumb.webp'));
  console.log(`✓ ${slug}/thumb.webp`);
}
