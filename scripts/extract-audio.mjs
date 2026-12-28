// Extracts the base64 narrator clips embedded in each prototype (source-games/) into
// games/<slug>/audio/<clip>.mp3 plus a clips.json list. Safe to re-run.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { join } from 'node:path';

const ROOT = new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const SOURCES = {
  'bubble-pop': 'Bubble Pop/1-bubble-pop.html',
  'animal-wake-up': 'Animal Wakeup/2-animal-wake-up.html',
  'fruit-basket': 'Fruit Basket/fruit-basket-movebody.html',
  'airplane-ride': 'Airplane-Ride/airplane-ride.html',
  'apple-picking': 'Apple-Picking/Apple-picking.html',
  'puddle-jumping': 'Puddle Jumping/puddle-jumping.html',
};

let failed = false;
for (const [slug, file] of Object.entries(SOURCES)) {
  const html = await readFile(join(ROOT, 'source-games', file), 'utf8');
  const m = html.match(/const CLIPS = (\{.*?\});/s);
  if (!m) { console.error(`✗ ${slug}: no CLIPS object found in ${file}`); failed = true; continue; }
  const clips = JSON.parse(m[1]);
  const dir = join(ROOT, 'games', slug, 'audio');
  await mkdir(dir, { recursive: true });
  let bytes = 0;
  for (const [key, b64] of Object.entries(clips)) {
    const buf = Buffer.from(b64, 'base64');
    // MP3 with an ID3 tag, or a bare MPEG frame sync
    if (!(buf.subarray(0, 3).toString() === 'ID3' || (buf[0] === 0xff && (buf[1] & 0xe0) === 0xe0))) {
      console.error(`✗ ${slug}/${key}: not an MP3`); failed = true; continue;
    }
    await writeFile(join(dir, `${key}.mp3`), buf);
    bytes += buf.length;
  }
  await writeFile(join(dir, 'clips.json'), JSON.stringify(Object.keys(clips).sort(), null, 2) + '\n');
  console.log(`✓ ${slug}: ${Object.keys(clips).length} clips, ${(bytes / 1024).toFixed(0)} KB`);
}
process.exit(failed ? 1 : 0);
