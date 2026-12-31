import { test, expect } from '@playwright/test';

test('home: every game is on a shelf, and search, My pocket and Works on phone filter them', async ({ page }) => {
  await page.goto('/');
  const cards = page.locator('#shelves .card');
  const total = await cards.count();
  expect(total).toBeGreaterThanOrEqual(47);
  await expect(page.locator('#shelves .shelf')).toHaveCount(7);
  await expect(page.locator('.side nav .item').first()).toContainText(String(total));

  await page.locator('#q').fill('kite');
  await expect(page.locator('#shelves .card:visible')).toHaveCount(2); // Kite Fight, Rooftop Runner
  await expect(page.locator('#hero')).toBeHidden();
  await page.locator('#q').press('Escape');
  await expect(page.locator('#hero')).toBeVisible();

  // My pocket: a star keeps a game on this device
  await page.locator('#shelves .card[data-slug="merge-tiles"] .star').click();
  await expect(page.locator('#pocketCount')).toHaveText('1');
  await page.reload();
  await expect(page.locator('#shelves .card[data-slug="merge-tiles"] .star')).toHaveAttribute('aria-pressed', 'true');
  await page.locator('#pocketBtn').click();
  await expect(page.locator('#shelves .card:visible')).toHaveCount(1);
  await page.locator('#pocketBtn').click();

  // Works on phone hides the desktop-only games
  await page.locator('#phoneOnly').check();
  await expect(page.locator('#shelves .card[data-phone="0"]:visible')).toHaveCount(0);
  expect(await page.locator('#shelves .card:visible').count()).toBeLessThan(total);

  // other pages search through the home page
  await page.goto('/about/');
  await page.locator('#q').fill('merge');
  await page.locator('#q').press('Enter');
  await expect(page).toHaveURL(/\/\?q=merge$/);
  await expect(page.locator('#shelves .card:visible')).toHaveCount(1);
});

test('a shelf page lists its games and marks its link in the sidebar', async ({ page }) => {
  await page.goto('/category/camera/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Play with your hands');
  await expect(page.locator('.card')).toHaveCount(8);
  await expect(page.locator('.side .item[aria-current="page"]')).toContainText('Camera');
});

for (const [label, mode] of [['mouse or touch', 'pointer'], ['camera', 'camera']] as const) {
  test(`little-ones game: Play, then ${label}, loads it in the player; Esc closes it`, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto('/games/bubble-pop/');
    await page.getByRole('button', { name: 'Play ▸' }).click();
    await expect(page.getByRole('heading', { name: 'This game uses your camera' })).toBeVisible();
    await page.getByRole('button', { name: mode === 'camera' ? '◉ Turn on camera and play' : 'Play with mouse or touch' }).click();
    const frame = page.frameLocator('iframe[title="Bubble Pop game"]');
    await expect(frame.locator('canvas')).toBeVisible({ timeout: 60_000 });
    const iframe = page.frames().find((f) => f.url().includes('/play/bubble-pop/'))!;
    await iframe.waitForFunction(() => (window as any).__pebblish?.state === 'play', null, { timeout: 60_000 });
    expect(iframe.url()).toContain(`mode=${mode}`);
    expect(await page.evaluate(() => localStorage.getItem('pebblish:recent'))).toContain('bubble-pop');
    await page.frameLocator('iframe').locator('body').press('Escape');
    await expect(page.locator('iframe')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Play ▸' })).toBeVisible();
    expect(errors).toEqual([]);
  });
}

test('12+ game: Play opens it straight away, and Esc on its menu closes it', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/games/kite-fight/');
  await expect(page.getByRole('heading', { name: 'Back of the box' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'This game uses your camera' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Play ▸' }).click();
  const frame = page.frameLocator('iframe[title="Kite Fight game"]');
  await expect(frame.getByRole('button', { name: 'Fly your kite' })).toBeVisible();
  await frame.locator('body').press('Escape');
  await expect(page.locator('iframe')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('12+ game with its own menu: first Esc goes back to that menu, second Esc closes the game', async ({ page }) => {
  await page.goto('/games/sky-lanes/');
  await page.getByRole('button', { name: 'Play ▸' }).click();
  const frame = page.frameLocator('iframe[title="Sky Lanes game"]');
  await frame.getByRole('button', { name: 'Open the tower' }).click();
  await frame.locator('body').press('Escape');
  await expect(frame.getByRole('button', { name: 'Open the tower' })).toBeVisible();
  await expect(page.locator('iframe')).toHaveCount(1);
  await frame.locator('body').press('Escape');
  await expect(page.locator('iframe')).toHaveCount(0);
});

test('standalone game: Play loads it from this site; the page has its controls and credits', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/games/merge-tiles/');
  await expect(page.locator('dl dt').first()).toBeVisible();
  await expect(page.getByRole('button', { name: /Sound/ })).toHaveCount(0); // standalone games have their own sound
  await page.getByRole('button', { name: 'Play ▸' }).click();
  await expect(page.locator('iframe[title="Merge Tiles game"]')).toHaveAttribute('src', '/play/merge-tiles/');
  await expect(page.frameLocator('iframe').locator('body')).not.toBeEmpty();
  expect(errors).toEqual([]);
});

test('footer pages exist (About, Privacy, Credits), and an unknown address shows the 404 page', async ({ page }) => {
  for (const [path, h1] of [['/about/', 'About Teeli Games'], ['/privacy/', 'Privacy policy'], ['/credits/', 'Credits']]) {
    const res = await page.goto(path);
    expect(res?.status()).toBe(200);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(h1);
    if (path === '/about/') await expect(page.locator('#grown-ups')).toHaveText('For grown-ups');
  }
  await expect(page.getByRole('heading', { name: 'Iron Valley' })).toBeVisible(); // credits list every game
  await page.goto('/no-such-page/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('This box is empty');
});

test('sidebar: every label fits on one line, at desktop and phone widths', async ({ browser }) => {
  for (const [w, h] of [[1024, 640], [1280, 800], [1920, 1080], [390, 844]] as const) {
    const page = await browser.newPage({ viewport: { width: w, height: h } });
    await page.goto('/');
    if (w < 820) await page.locator('#menuBtn').click();
    const bad = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('.side .item span')].filter((s) =>
      s.getClientRects().length > 1 || s.offsetHeight > parseFloat(getComputedStyle(s).lineHeight) * 1.5 || s.scrollWidth > s.clientWidth + 1).map((s) => s.textContent));
    expect(bad, `${w}x${h}`).toEqual([]);
    await page.close();
  }
});
