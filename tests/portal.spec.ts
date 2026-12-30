import { test, expect } from '@playwright/test';

test('home lists the six games and links to a game page', async ({ page }) => {
  await page.goto('/');
  for (const t of ['Bubble Pop', 'Animal Wake-Up', 'Fruit Basket', 'Airplane Ride', 'Apple Picking', 'Puddle Jumping']) {
    await expect(page.locator('#new').getByRole('heading', { name: t })).toHaveCount(1);
  }
  await page.locator('#new').getByRole('link', { name: /Bubble Pop/ }).click();
  await expect(page).toHaveURL(/\/games\/bubble-pop\/$/);
});

for (const [label, mode] of [['mouse or touch', 'pointer'], ['camera', 'camera']] as const) {
  test(`game page: Play → ${label} loads the game in the player; Stop removes it`, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto('/games/bubble-pop/');
    await page.getByRole('button', { name: 'Play', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'This game uses your camera' })).toBeVisible();
    await page.getByRole('button', { name: mode === 'camera' ? 'Turn on camera and play' : 'Play with mouse or touch' }).click();
    const frame = page.frameLocator('iframe[title="Bubble Pop game"]');
    await expect(frame.locator('canvas')).toBeVisible({ timeout: 60_000 });
    const iframe = page.frames().find((f) => f.url().includes('/play/bubble-pop/'))!;
    await iframe.waitForFunction(() => (window as any).__pebblish?.state === 'play', null, { timeout: 60_000 });
    expect(iframe.url()).toContain(`mode=${mode}`);
    // Recently played is remembered on this device
    expect(await page.evaluate(() => localStorage.getItem('pebblish:recent'))).toContain('bubble-pop');
    // Esc inside the game asks the portal to stop it
    await page.frameLocator('iframe').locator('body').press('Escape');
    await expect(page.locator('iframe')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Play', exact: true })).toBeVisible();
    expect(errors).toEqual([]);
  });
}

test('12+ game: Play opens it straight away (no camera step), its page has no camera tips, Esc stops it', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/games/kite-fight/');
  await expect(page.getByText('Action and Skill').first()).toBeVisible();
  await expect(page.getByText('Ages 12+').first()).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Camera tips for grown-ups' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  const frame = page.frameLocator('iframe[title="Kite Fight game"]');
  await expect(frame.getByRole('button', { name: 'Fly your kite' })).toBeVisible();
  await frame.locator('body').press('Escape');
  await expect(page.locator('iframe')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('12+ game with its own menu: first Esc goes back to that menu, second Esc closes the game', async ({ page }) => {
  await page.goto('/games/sky-lanes/');
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  const frame = page.frameLocator('iframe[title="Sky Lanes game"]');
  await frame.getByRole('button', { name: 'Open the tower' }).click();
  await frame.locator('body').press('Escape');
  await expect(frame.getByRole('button', { name: 'Open the tower' })).toBeVisible();
  await expect(page.locator('iframe')).toHaveCount(1);
  await frame.locator('body').press('Escape');
  await expect(page.locator('iframe')).toHaveCount(0);
});

test('footer pages exist (About, Privacy, Credits), and an unknown address shows the 404 page', async ({ page }) => {
  for (const [path, h1] of [['/about/', 'About Pebblish Games'], ['/privacy/', 'Privacy policy'], ['/credits/', 'Credits']]) {
    const res = await page.goto(path);
    expect(res?.status()).toBe(200);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(h1);
    if (path === '/about/') await expect(page.locator('#grown-ups')).toHaveText('For grown-ups'); // the "For grown-ups" links
  }
  await expect(page.getByRole('heading', { name: 'Rooftop Runner' })).toBeVisible(); // credits list every game
  await page.goto('/no-such-page/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Page not found');
});
