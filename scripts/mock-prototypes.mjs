// TEMPORARY: until a game is rebuilt (games/<slug>/index.html exists), serve its original
// prototype at /play/<slug>/ so the Play button works. Runs after the Vite game build.
import { cp, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('..', import.meta.url));
const map = {
  'bubble-pop': 'Bubble Pop/1-bubble-pop.html',
  'animal-wake-up': 'Animal Wakeup/2-animal-wake-up.html',
  'fruit-basket': 'Fruit Basket/fruit-basket-movebody.html',
  'airplane-ride': 'Airplane-Ride/airplane-ride.html',
  'apple-picking': 'Apple-Picking/Apple-picking.html',
  'puddle-jumping': 'Puddle Jumping/puddle-jumping.html',
};
const copied = [];
for (const [slug, file] of Object.entries(map)) {
  if (existsSync(`${root}games/${slug}/index.html`)) continue; // rebuilt
  copied.push(slug);
  await mkdir(`${root}public/play/${slug}`, { recursive: true });
  await cp(`${root}source-games/${file}`, `${root}public/play/${slug}/index.html`);
}
console.log(copied.length ? `prototypes still in use: ${copied.join(', ')}` : 'all games rebuilt; no prototypes copied');
