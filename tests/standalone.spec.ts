// Every standalone game (games/<slug>/game.html) loads at /play/<slug>/, throws no errors, and never
// asks another server for anything (the privacy page promises this).
import { test, expect } from '@playwright/test';
import { readdirSync, existsSync } from 'node:fs';

const slugs = readdirSync('games').filter((s) => !s.startsWith('_') && existsSync(`games/${s}/game.html`));

test('there are standalone games to check', () => { expect(slugs.length).toBeGreaterThan(0); });

for (const slug of slugs) {
  test(`${slug}: loads, no errors, nothing from other servers`, async ({ page }) => {
    const errors: string[] = [], outside: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('request', (r) => { const u = new URL(r.url()); if (!['localhost', '127.0.0.1'].includes(u.hostname) && u.protocol.startsWith('http')) outside.push(r.url()); });
    await page.goto(`/play/${slug}/`);
    await page.waitForTimeout(2500);
    // press the first visible start-type button, if any, and let it run a moment
    const start = page.getByRole('button', { name: /^(play|start|begin|go|let'?s go|tap to start|start game|new game|play now)/i }).first();
    if (await start.isVisible().catch(() => false)) { await start.click({ timeout: 3000 }).catch(() => {}); await page.waitForTimeout(2500); }
    expect(errors, 'page errors').toEqual([]);
    expect(outside, 'requests to other servers').toEqual([]);
  });
}
