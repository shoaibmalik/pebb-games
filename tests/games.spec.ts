import { test, expect, type Page } from '@playwright/test';
import { handAt, wingsAt, standAt, VIEW } from './poses';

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

const state = (page: Page) => page.evaluate(() => window.__pebblish.state);

test('Animal Wake-Up: waving wakes 8 animals over 4 pages, no errors', async ({ page }) => {
  const errors = watchErrors(page);
  await startGame(page, 'animal-wake-up', 'camera');
  const deadline = Date.now() + 100_000;
  let side = 1;
  while (Date.now() < deadline && (await state(page)) !== 'done') {
    const a = (await page.evaluate(() => window.__game.animals())).find((o: any) => !o.awake);
    // wave side to side over the first sleeping animal
    if (a) { side = -side; await setPose(page, handAt(a.x + side * 50, a.y)); }
    await page.waitForTimeout(60);
  }
  expect(await state(page)).toBe('done');
  expect(await page.evaluate(() => window.__game.woke())).toBe(8);
  expect(await page.evaluate(() => window.__game.page())).toBe(3);
  expect(errors).toEqual([]);
});

test('Animal Wake-Up: tapping wakes an animal (no camera)', async ({ page }) => {
  const errors = watchErrors(page);
  await startGame(page, 'animal-wake-up', 'pointer');
  await page.waitForTimeout(1500); // intro line
  const [a] = await page.evaluate(() => window.__game.animals());
  await page.mouse.click(a.x, a.y);
  await page.waitForFunction(() => window.__game.woke() === 1, null, { timeout: 5000 });
  expect(errors).toEqual([]);
});

test('Apple Picking: picks 5 apples with a scripted hand, no errors', async ({ page }) => {
  const errors = watchErrors(page);
  await startGame(page, 'apple-picking', 'camera');
  const deadline = Date.now() + 100_000;
  while (Date.now() < deadline && (await state(page)) !== 'done') {
    const t = await page.evaluate(() => window.__game.target());
    if (t && !t.fall) await setPose(page, t.held ? handAt(VIEW.W / 2, VIEW.H * 0.85) : handAt(t.x, t.y));
    await page.waitForTimeout(80);
  }
  expect(await state(page)).toBe('done');
  expect(await page.evaluate(() => window.__game.got())).toBe(5);
  expect(errors).toEqual([]);
});

test('Apple Picking: the held apple stays with its hand when the other hand goes higher', async ({ page }) => {
  await startGame(page, 'apple-picking', 'camera');
  await page.waitForFunction(() => !!window.__game.target());
  const t = await page.evaluate(() => window.__game.target());
  await setPose(page, handAt(t.x, t.y));
  await page.waitForFunction(() => window.__game.target()?.held, null, { timeout: 5000 });
  // left wrist (holding) at mid height; right wrist raised high on the other side
  const lm = handAt(VIEW.W * 0.3, VIEW.H * 0.5);
  lm[16] = lm[20] = { x: 0.3, y: 0.05, visibility: 0.99 };
  for (let i = 0; i < 15; i++) { await setPose(page, lm); await page.waitForTimeout(60); }
  const now = await page.evaluate(() => window.__game.target());
  expect(Math.abs(now.x - VIEW.W * 0.3)).toBeLessThan(120);
  expect(Math.abs(now.y - VIEW.H * 0.5)).toBeLessThan(120);
});

test('Fruit Basket: catches 4 rounds of 5 by stepping, no errors', async ({ page }) => {
  test.setTimeout(240_000); // real-time game: 20 catches at one wanted fruit every 4.8 s
  const errors = watchErrors(page);
  await startGame(page, 'fruit-basket', 'camera');
  const deadline = Date.now() + 220_000;
  while (Date.now() < deadline && (await state(page)) !== 'done') {
    const fs = await page.evaluate(() => window.__game.fruits());
    const f = fs.filter((o: any) => o.want).sort((a: any, b: any) => b.y - a.y)[0];
    // goal = W/2 + (bodyX - W/2) * 1.5; stand where the basket should go (centre if nothing to catch)
    const x = f ? f.x : VIEW.W / 2;
    await setPose(page, standAt(VIEW.W / 2 + (x - VIEW.W / 2) / 1.5));
    await page.waitForTimeout(80);
  }
  expect(await state(page)).toBe('done');
  expect(await page.evaluate(() => window.__game.caught())).toBe(20);
  expect(errors).toEqual([]);
});

test('Puddle Jumping: 8 jumps make 8 splashes, no errors', async ({ page }) => {
  const errors = watchErrors(page);
  await startGame(page, 'puddle-jumping', 'camera');
  for (let i = 0; i < 30; i++) { await setPose(page, standAt(VIEW.W / 2)); await page.waitForTimeout(80); } // settle
  const deadline = Date.now() + 90_000;
  while (Date.now() < deadline && (await state(page)) !== 'done') {
    for (let i = 0; i < 5; i++) { await setPose(page, standAt(VIEW.W / 2, 0.1)); await page.waitForTimeout(50); }
    for (let i = 0; i < 12; i++) { await setPose(page, standAt(VIEW.W / 2)); await page.waitForTimeout(50); }
  }
  expect(await state(page)).toBe('done');
  expect(await page.evaluate(() => window.__game.splashes())).toBe(8);
  expect(errors).toEqual([]);
});

test('Puddle Jumping: Space makes a splash (adult helper)', async ({ page }) => {
  await startGame(page, 'puddle-jumping', 'pointer');
  await page.waitForTimeout(1000);
  await page.keyboard.press('Space');
  await page.waitForFunction(() => window.__game.splashes() === 1, null, { timeout: 5000 });
});

// ---- 12+ games: they bring their own menus, so drive them through their own test hooks ----
test('Rickshaw Rush: drive, pick up a passenger, no errors', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/play/rickshaw-rush/');
  await page.getByRole('button', { name: 'Start driving' }).click();
  const s = await page.evaluate(() => {
    const g = (window as any).__game; (window as any).HOLD = true;
    g.keys.gas = true;
    // drive until a passenger is waiting, then stop in their ring
    for (let i = 0; i < 3000 && g.s.job?.phase !== 'wait'; i++) g.step(1);
    g.keys.gas = false;
    const ring = g.pickRing;
    for (let i = 0; i < 4000 && !g.s.busy && g.s.job?.phase !== 'ride'; i++) {
      const dz = -ring.position.z, dx = ring.position.x - g.s.x;
      // ease off in proportion to the distance left; back up (hold brake) if we overshoot
      const want = dz > 0 ? Math.min(17, dz * 0.8) : -2;
      g.keys.gas = g.s.speed < want - 1; g.keys.brake = g.s.speed > want + 1 || (dz < -1.5 && g.s.speed <= 0);
      g.keys.right = dx > 1.5; g.keys.left = dx < -1.5;
      g.step(1);
    }
    for (const k of ['gas', 'brake', 'left', 'right']) g.keys[k] = false;
    for (let i = 0; i < 120 && g.s.job?.phase !== 'ride'; i++) g.step(1);
    return { state: g.s.state, dist: g.s.dist, phase: g.s.job?.phase };
  });
  expect(s.state).toBe('play');
  expect(s.dist).toBeGreaterThan(50);
  expect(s.phase).toBe('ride');
  expect(errors).toEqual([]);
});

test('Kite Fight: flying into a rival cuts a kite, no errors', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/play/kite-fight/');
  await page.getByRole('button', { name: 'Fly your kite' }).click();
  const s = await page.evaluate(() => {
    const k = (window as any).__kf; (window as any).HOLD = true;
    // chase the first rival's string and hold PULL (they mostly fly STEADY)
    for (let i = 0; i < 60 * 90 && k.s.cuts === 0 && k.s.lives > 0; i++) {
      const r = k.s.rivals[0];
      if (r) { k.input.tx = (r.x + r.ax) / 2; k.input.ty = (r.y + r.ay) / 2 - 40; }
      k.input.mouseP = k.s.me && !k.s.me.tired;
      k.step(1);
    }
    return { cuts: k.s.cuts, state: k.s.state };
  });
  expect(s.cuts).toBeGreaterThan(0);
  expect(errors).toEqual([]);
});

// One smoke test per 12+ game: it loads, starts from its own menu, keeps running, and throws no errors.
const older: [slug: string, start: string, running: string][] = [
  ['truck-art-studio', '#bOrders', '(()=>{const t=window.__ta;return t&&t.s.D.paint.cargo})()'],
  ['sky-lanes', '#go', 'window.__sl.s.state==="run"'],
  ['water-works', '#daily', 'window.__ww.s.state==="play"'],
  ['rooftop-runner', '#go', 'window.__rr.s.state==="run"&&window.__rr.s.dist>5'],
  ['cannon-crew', '#go', 'window.__cc.s.crews.length===6'],
  ['river-dash', '#go', 'window.__rd.s.state==="race"'],
  ['farm-defender', '#maps button', 'window.__fd.s.state==="play"'],
  ['pocket-drift', '#race', 'window.__pd.s.state==="race"'],
];
for (const [slug, start, running] of older) {
  test(`${slug}: starts and runs with no errors`, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(`/play/${slug}/`);
    await page.locator(start).first().click();
    await page.waitForFunction(running, null, { timeout: 15_000 });
    await page.waitForTimeout(1500);
    expect(errors).toEqual([]);
  });
}

// The two simulators start from a menu, then a briefing screen
for (const [slug, pick, go, running] of [
  ['driving-test', '#list button', '[data-a="learn"]', 'window.__dt.state==="run"'],
  ['falcon-valley', '#list .m', '[data-a="go"]', 'window.__fv.state==="run"'],
] as const) {
  test(`${slug}: opens a course from its menu and runs with no errors`, async ({ page }) => {
    test.setTimeout(120_000);
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(`/play/${slug}/`);
    await page.locator(pick).first().click({ timeout: 60_000 });
    await page.locator(go).first().click();
    await page.waitForFunction(running, null, { timeout: 30_000 });
    await page.waitForTimeout(1500);
    expect(errors).toEqual([]);
  });
}
