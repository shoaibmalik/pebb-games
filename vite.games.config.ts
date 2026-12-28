// Builds every game in games/<slug>/index.html into public/play/<slug>/ for the portal.
import { defineConfig } from 'vite';
import { readdirSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

const gamesDir = resolve(import.meta.dirname, 'games');
const input = Object.fromEntries(
  readdirSync(gamesDir)
    .filter((d) => !d.startsWith('_') && existsSync(resolve(gamesDir, d, 'index.html')))
    .map((d) => [d, resolve(gamesDir, d, 'index.html')]),
);

export default defineConfig({
  root: gamesDir,
  base: '/play/',
  publicDir: false,
  build: {
    outDir: resolve(import.meta.dirname, 'public/play'),
    emptyOutDir: true,
    target: 'es2022',
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 1600,
    rollupOptions: { input },
  },
});
