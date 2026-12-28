import { test, expect, type Page } from '@playwright/test';
import { handAt, wingsAt, VIEW } from './poses';

declare global { interface Window { __pebblish: any; __game: any } }

function watchErrors(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  return errors;
}
async function startGame(page: Page, slug: string, mode: 'camera' | 'pointer') {
  await page.goto(`/play/${slug}/?mode=${mode}&test=1&rate=8`);
  await page.waitForFunction(() => window.__pebblish?.state === 'play', null, { timeout: 30_000 });
}
const setPose = (page: Page, lm: unknown) => page.evaluate((l) => window.__pebblish.setLandmarks(l), lm);

test('Bubble Pop: loads, plays with scripted hand poses, stops at 10, no errors', async ({ page }) => {
  const errors = watchErrors(page);
  await startGame(page, 'bubble-pop', 'camera');
  const deadline = Date.now() + 90_000;
  while (Date.now() < deadline && (await page.evaluate(() => window.__pebblish.state)) !== 'done') {
    const t = (await page.evaluate(() => window.__game.targets())).find((b: any) => b.y > 20 && b.y < VIEW.H - 20);
    if (t) await setPose(page, handAt(t.x, t.y));
    await page.waitForTimeout(100);
  }
  expect(await page.evaluate(() => window.__pebblish.state)).toBe('done');
  // Ends at exactly 10 pops; "rest your eyes" shows and no bubbles come back until Play again
  expect(await page.evaluate(() => window.__game.popped())).toBe(10);
  await expect(page.locator('.pg-card').getByText('Time to rest your eyes')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'All done!' })).toBeVisible();
  await page.waitForTimeout(3000);
  expect(await page.evaluate(() => window.__game.targets().length)).toBe(0);
  expect(await page.evaluate(() => window.__game.popped())).toBe(10);
  await expect(page.getByRole('button', { name: 'Play again' })).toBeVisible();
  expect(errors).toEqual([]);
});

test('Bubble Pop: plays with the mouse (no camera)', async ({ page }) => {
  const errors = watchErrors(page);
  await startGame(page, 'bubble-pop', 'pointer');
  let pops = 0;
  const deadline = Date.now() + 30_000;
  while (Date.now() < deadline && pops < 3) {
    const t = (await page.evaluate(() => window.__game.targets())).find((b: any) => b.y > 40 && b.y < VIEW.H - 40);
    if (t) { await page.mouse.move(t.x, t.y); await page.mouse.down(); await page.mouse.up(); pops++; }
    await page.waitForTimeout(250);
  }
  expect(pops).toBe(3);
  expect(errors).toEqual([]);
});

test('Airplane Ride: loads, steers with scripted body poses, finishes, no errors', async ({ page }) => {
  const errors = watchErrors(page);
  await startGame(page, 'airplane-ride', 'camera');
  const deadline = Date.now() + 100_000;
  while (Date.now() < deadline && (await page.evaluate(() => window.__pebblish.state)) !== 'done') {
    const t = await page.evaluate(() => window.__game.target());
    // goal = W/2 + (bodyX - W/2) * 2.2, so stand where the plane should go
    if (t) await setPose(page, wingsAt(VIEW.W / 2 + (t.x - VIEW.W / 2) / 2.2));
    await page.waitForTimeout(100);
  }
  expect(await page.evaluate(() => window.__game.got())).toBe(10);
  expect(await page.evaluate(() => window.__pebblish.state)).toBe('done');
  expect(errors).toEqual([]);
});

test('Camera denied shows a clear message and a mouse/touch fallback', async ({ browser }) => {
  const ctx = await browser.newContext({ permissions: [] });
  const page = await ctx.newPage();
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException('denied', 'NotAllowedError'));
  });
  await page.goto('/play/bubble-pop/?mode=camera');
  await expect(page.getByRole('heading', { name: 'The camera wasn’t allowed' })).toBeVisible();
  await page.getByRole('button', { name: 'Play with mouse or touch' }).click();
  await page.waitForFunction(() => ['play', 'tap'].includes(window.__pebblish.state));
  await ctx.close();
});

test('Bubble Pop: only one bubble pops while the narrator is talking', async ({ page }) => {
  // normal narrator speed, so speech is long enough to test
  await page.goto('/play/bubble-pop/?mode=pointer&test=1&rate=1');
  await page.waitForFunction(() => window.__pebblish?.state === 'play');
  await page.waitForTimeout(3500); // let the intro line finish
  const onScreen = async () => (await page.evaluate(() => window.__game.targets())).filter((t: any) => t.y > 40 && t.y < 680);
  // pop one bubble (retry: bubbles move)
  const deadline = Date.now() + 20_000;
  while (Date.now() < deadline && (await page.evaluate(() => window.__game.popped())) === 0) {
    const [t] = await onScreen();
    if (t) await page.mouse.click(t.x, t.y);
    await page.waitForTimeout(50);
  }
  expect(await page.evaluate(() => window.__game.popped())).toBe(1);
  // keep tapping other bubbles while the narrator says "one, <colour>"
  const until = Date.now() + 1000;
  while (Date.now() < until) {
    for (const t of await onScreen()) await page.mouse.click(t.x, t.y);
    await page.waitForTimeout(40);
  }
  expect(await page.evaluate(() => window.__game.popped())).toBe(1);
});
