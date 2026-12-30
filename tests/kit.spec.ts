// The Pebblish kit (games/_shared/kit.ts) behaves the same in every 12+ game that uses it:
// loading screen, how to play before the first mission, Esc pause with restart, music and sound
// switches that are saved, and one results panel with score, rank and completion.
import { test, expect, type Page } from '@playwright/test';

declare global { interface Window { __kit: any; [k: string]: any } }

interface KitGame {
  slug: string;
  /** opens the first mission from the game's own menu */
  start: string;
  /** true once the mission is running */
  running: string;
  /** a number that grows while the mission runs, to check that pause stops the game */
  clock: string;
  /** ends the current mission, as a loss, from the page */
  lose: string;
}
const games: KitGame[] = [
  { slug: 'rooftop-runner', start: '#go', running: 'window.__rr.s.state==="run"', clock: 'window.__rr.s.dist', lose: 'window.__rr.s.P.dead=true' },
];

const errorsOf = (page: Page) => { const e: string[] = []; page.on('pageerror', (x) => e.push(x.message)); return e; };
const value = (page: Page, js: string) => page.evaluate((j) => (0, eval)(j), js);

for (const g of games) {
  test.describe(`kit: ${g.slug}`, () => {
    test('loading screen goes, and how to play shows before the first mission only', async ({ page }) => {
      const errors = errorsOf(page);
      await page.goto(`/play/${g.slug}/?howto`);
      await expect(page.locator('#kit-load')).toHaveCount(0);
      await page.locator(g.start).first().click();
      const dlg = page.locator('.kit-dlg[open]');
      await expect(dlg).toHaveAttribute('data-mode', 'howto');
      await expect(dlg.locator('.kit-steps li').first()).toBeVisible();
      await dlg.getByRole('button', { name: "Let's go" }).click();
      await page.waitForFunction(g.running);
      await page.reload();
      await page.locator(g.start).first().click();
      await page.waitForFunction(g.running);
      await expect(page.locator('.kit-dlg[open]')).toHaveCount(0);
      expect(errors).toEqual([]);
    });

    test('Esc pauses and resumes, restart works, and the switches are saved', async ({ page }) => {
      const errors = errorsOf(page);
      await page.goto(`/play/${g.slug}/`);
      await page.locator(g.start).first().click();
      await page.waitForFunction(g.running);
      await page.waitForTimeout(400);
      await page.keyboard.press('Escape');
      const dlg = page.locator('.kit-dlg[open]');
      await expect(dlg).toHaveAttribute('data-mode', 'pause');
      const a = await value(page, g.clock);
      await page.waitForTimeout(500);
      expect(await value(page, g.clock)).toBe(a);

      await dlg.getByRole('button', { name: /^Music/ }).click();
      await dlg.getByRole('button', { name: /^Sound effects/ }).click();
      await expect(dlg.getByRole('button', { name: 'Music: Off' })).toHaveAttribute('aria-pressed', 'false');
      expect(await page.evaluate(() => window.__kit.audio)).toEqual({ music: false, sfx: false });

      await page.keyboard.press('Escape');
      await expect(page.locator('.kit-dlg[open]')).toHaveCount(0);
      await page.waitForFunction(`${g.clock}>${a}`);

      await page.keyboard.press('p');
      await page.locator('.kit-dlg[open]').getByRole('button', { name: 'Restart' }).click();
      await page.waitForFunction(g.running);
      expect(await value(page, g.clock)).toBeLessThan(a + 1);

      await page.reload();
      expect(await page.evaluate(() => window.__kit.audio)).toEqual({ music: false, sfx: false });
      expect(errors).toEqual([]);
    });

    test('results show score, rank and completion, and progress is saved', async ({ page }) => {
      const errors = errorsOf(page);
      await page.goto(`/play/${g.slug}/`);
      await page.locator(g.start).first().click();
      await page.waitForFunction(g.running);
      await page.waitForTimeout(600);
      await value(page, g.lose);
      const dlg = page.locator('.kit-dlg[open][data-mode="results"]');
      await expect(dlg).toBeVisible({ timeout: 10_000 });
      for (const t of ['Score', 'Rank', 'Completion']) await expect(dlg.locator('dt', { hasText: t })).toBeVisible();
      await expect(dlg.locator('dd').last()).toHaveText(/^0 of \d+ missions$/);
      const saved = await page.evaluate((s) => JSON.parse(localStorage.getItem(`pebblish:save:${s}`)!), g.slug);
      expect(Object.keys(saved.missions).length).toBe(1);
      await page.keyboard.press('Escape'); // Esc on the results goes to the game's menu
      await expect(page.locator('.kit-dlg[open]')).toHaveCount(0);
      await expect(page.locator(g.start).first()).toBeVisible();
      expect(errors).toEqual([]);
    });
  });
}
