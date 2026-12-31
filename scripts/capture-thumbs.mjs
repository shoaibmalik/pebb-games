// Screenshots standalone games into games/<slug>/thumb.webp (960x720, 4:3), for the boxes on the site.
// Run after `npm run build`:  npm run capture-thumbs [slug ...]
// With no slugs it does every standalone game that has no thumb.webp yet. Look at the result, and if a
// game shows a menu or an empty screen, add steps for it to `plan` below (clicks, keys, a drag) and run
// it again for that slug. Tall phone-shaped games: give `clip: 'canvas'` and the whole game is shown
// centred over a blurred copy of itself.
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { readdirSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import sharp from 'sharp';
const repo = fileURLToPath(new URL('..', import.meta.url)).replace(/[\/]$/, '');
const dist = join(repo, 'dist');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.wasm': 'application/wasm', '.json': 'application/json', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.webp': 'image/webp', '.png': 'image/png' };
const PORT = 4466;
const server = createServer(async (q, r) => {
  let f = join(dist, normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname)));
  try { if ((await stat(f)).isDirectory()) f = join(f, 'index.html'); r.writeHead(200, { 'content-type': types[extname(f)] ?? 'application/octet-stream' }); r.end(await readFile(f)); }
  catch { r.writeHead(404); r.end(); }
}).listen(PORT);
const only = process.argv.slice(2);
const slugs = only.length ? only : readdirSync(`${repo}/games`).filter((s) => !s.startsWith('_') && existsSync(`${repo}/games/${s}/game.html`) && !existsSync(`${repo}/games/${s}/thumb.webp`));
// per-game steps after load: clicks (text regex or CSS), keys to hold, how long to play
const sleep = (page, ms) => page.waitForTimeout(ms);
const drag = async (page, pts, steps = 12) => { await page.mouse.move(...pts[0]); await page.mouse.down(); for (const pt of pts.slice(1)) await page.mouse.move(...pt, { steps }); await page.mouse.up(); };
const taps = async (page, key, n, gap) => { for (let i = 0; i < n; i++) { await page.keyboard.press(key); await sleep(page, gap); } };
const go = (sel = '#go') => async (page) => { await page.click(sel, { timeout: 3000 }).catch(() => {}); await sleep(page, 600); };
const plan = {
  'sky-hunt': { clicks: [], act: async (pg) => { await pg.mouse.click(480, 467); await sleep(pg, 4000); for (let i = 0; i < 6; i++) { await pg.mouse.move(300 + i * 70, 260 + (i % 2) * 60, { steps: 8 }); await sleep(pg, 300); } }, wait: 800 },
  'storm-rescue': { clicks: [/^1\. First flight/], act: async (pg) => { await sleep(pg, 2500); await pg.keyboard.down('Space'); await sleep(pg, 1800); await pg.keyboard.up('Space'); await pg.keyboard.down('w'); await sleep(pg, 1500); await pg.keyboard.up('w'); }, wait: 600 },
  'wrecking-crew': { clicks: [/^No\. 1/], act: async (pg) => { await sleep(pg, 2500); for (let i = 0; i < 3; i++) { await pg.keyboard.down('d'); await sleep(pg, 600); await pg.keyboard.up('d'); await pg.keyboard.down('a'); await sleep(pg, 600); await pg.keyboard.up('a'); } }, wait: 400 },
  'merge-tiles': { clicks: [], clip: '#c', act: async (pg) => { await go()(pg); for (let i = 0; i < 60; i++) { await pg.keyboard.press(['ArrowLeft', 'ArrowDown', 'ArrowRight', 'ArrowDown'][i % 4]); await sleep(pg, 90); } }, wait: 800 },
  'brick-breaker': { clicks: [], clip: '#c', act: async (pg) => { await go()(pg); const c = await pg.locator('#c').boundingBox(); await pg.mouse.click(c.x + c.width / 2, c.y + c.height * .85); await pg.keyboard.press('Space'); for (let i = 0; i < 30; i++) { await pg.keyboard.down(i % 10 < 5 ? 'ArrowLeft' : 'ArrowRight'); await sleep(pg, 200); await pg.keyboard.up(i % 10 < 5 ? 'ArrowLeft' : 'ArrowRight'); } }, wait: 200 },
  'snake-twist': { clicks: [/^(play|start)/i], clip: 'canvas', act: async (pg) => { await sleep(pg, 1500); await pg.keyboard.press('ArrowUp'); await sleep(pg, 700); await pg.keyboard.press('ArrowLeft'); }, wait: 600 },
  'tower-stacker': { clicks: [/^(play|start)/i], clip: 'canvas', act: async (pg) => taps(pg, 'Space', 9, 750), wait: 600 },
  'sky-stack-3d': { wait: 1500 },
  'road-hopper': { clip: 'canvas', wait: 1500 },
  'arena-survival': { act: async (pg) => { await pg.mouse.move(600, 300); await pg.mouse.down(); for (const k of ['w', 'd', 's', 'a', 'w', 'd']) { await pg.keyboard.down(k); await sleep(pg, 1200); await pg.keyboard.up(k); } await pg.mouse.up(); }, wait: 200 },
  'air-drawing': { act: async (pg) => { await drag(pg, [[480, 128], [680, 475], [280, 475], [480, 128]], 20); await sleep(pg, 600); }, wait: 300 },
  'rock-paper-scissors': { act: async (pg) => { await pg.keyboard.press('r'); await sleep(pg, 3500); await pg.keyboard.press('p'); await sleep(pg, 2600); }, wait: 200 },
  'dodgem-riot': { clicks: [/^Play$/, /^1\s*First Bump/, /^Got it$/], act: async (pg) => { await sleep(pg, 1200); await pg.keyboard.down('ArrowUp'); await pg.keyboard.down('ArrowLeft'); await sleep(pg, 1500); await pg.keyboard.up('ArrowLeft'); await pg.keyboard.press('Space'); await sleep(pg, 1500); await pg.keyboard.up('ArrowUp'); }, wait: 300 },
  'mind-the-floor': { clicks: [/^Start shift$/, /^1\s*open/, /^Got it$/], act: async (pg) => { await sleep(pg, 800); await pg.keyboard.down('ArrowRight'); await sleep(pg, 900); await pg.keyboard.press('Space'); await sleep(pg, 500); await pg.keyboard.up('ArrowRight'); }, wait: 300 },
  'wobble-haul': { clicks: [/^Hit the road$/, /^1\s*Orchard Lane/, /^Got it$/], act: async (pg) => { await sleep(pg, 800); await pg.keyboard.down('ArrowRight'); await sleep(pg, 2600); await pg.keyboard.up('ArrowRight'); }, wait: 200 },
  'glaze-and-grid': { clicks: [/^Order book$/, /^Order 1/, /^Start order$/, /^Got it$/], act: async (pg) => { await sleep(pg, 600); for (const k of ['1', '2', '3']) { await pg.keyboard.press(k); await sleep(pg, 250); await pg.keyboard.press('Enter'); await sleep(pg, 500); } }, wait: 600 },
  default: { clicks: [/mouse|without camera|keys or mouse|no camera/i, /^(▶\s*)?(play|start|begin|go|let'?s go|start game|play now|new game|tap to start|next|continue|ok|got it)\b/i], wait: 3500 },
};
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required'] });
for (const slug of slugs) {
  const p = { ...plan.default, ...(plan[slug] ?? {}) };
  const page = await browser.newPage({ viewport: { width: 960, height: 720 } });
  const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`http://localhost:${PORT}/play/${slug}/`, { waitUntil: 'domcontentloaded', timeout: 90000 }).catch((e) => errors.push('goto: ' + e.message.slice(0, 80)));
  await page.waitForTimeout(p.load ?? 2500);
  for (const step of p.clicks ?? []) {
    for (let round = 0; round < 3; round++) {
      const loc = typeof step === 'string' ? page.locator(step) : page.locator('button:visible, [role=button]:visible, a.btn:visible').filter({ hasText: step });
      if (!(await loc.count())) break;
      await loc.first().click({ timeout: 2000 }).catch(() => {});
      await page.waitForTimeout(700);
    }
  }
  if (p.run) await page.evaluate(p.run).catch((e) => errors.push('run: ' + e.message));
  if (p.act) await p.act(page).catch((e) => errors.push('act: ' + e.message.slice(0, 80)));
  for (const k of p.hold ?? []) await page.keyboard.down(k);
  await page.waitForTimeout(p.wait ?? 3500);
  for (const k of p.hold ?? []) await page.keyboard.up(k);
  if (p.after) await page.evaluate(p.after).catch(() => {});
  // phone-shaped games draw in a narrow canvas: shoot just the game and fill the 4:3 frame
  const box = p.clip ? await page.locator(p.clip).first().boundingBox().catch(() => null) : null;
  try {
    const png = await page.screenshot({ ...(box ? { clip: box } : {}), timeout: 60000, animations: 'allow' });
    const out = `${repo}/games/${slug}/thumb.webp`;
    if (box) { // the whole tall game, centred over a blurred, darkened copy of itself
      const bg = await sharp(png).resize(960, 720, { fit: 'cover' }).blur(28).modulate({ brightness: 0.55 }).toBuffer();
      const fg = await sharp(png).resize({ height: 720 }).toBuffer();
      const w = (await sharp(fg).metadata()).width;
      await sharp(bg).composite([{ input: fg, left: Math.round((960 - w) / 2), top: 0 }]).webp({ quality: 82 }).toFile(out);
    } else await sharp(png).resize(960, 720, { fit: 'cover' }).webp({ quality: 82 }).toFile(out);
    console.log(slug, errors.length ? errors.slice(0, 2) : 'ok');
  } catch (e) { console.log(slug, 'SKIPPED:', e.message.slice(0, 100)); }
  await page.close();
}
await browser.close();
server.close();
if (!slugs.length) console.log('every standalone game already has a thumb.webp (pass slugs to redo some)');
