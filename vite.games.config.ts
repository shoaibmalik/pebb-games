// Builds every game in games/<slug>/index.html into public/play/<slug>/ for the portal.
import { defineConfig, type Plugin } from 'vite';
import { readdirSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

const gamesDir = resolve(import.meta.dirname, 'games');
const input = Object.fromEntries(
  readdirSync(gamesDir)
    .filter((d) => !d.startsWith('_') && existsSync(resolve(gamesDir, d, 'index.html')))
    .map((d) => [d, resolve(gamesDir, d, 'index.html')]),
);

// The kit's loading screen (games/_shared/kit.ts): a game page with <!--kit:loader--> gets it inline,
// so it shows before any script downloads; the game removes it with kit.ready().
const kitLoader: Plugin = {
  name: 'pebblish-kit-loader',
  transformIndexHtml(html) {
    if (!html.includes('<!--kit:loader-->')) return html;
    const title = html.match(/<title>([^<]*)<\/title>/)?.[1] ?? 'the game';
    const css = '#kit-load{position:fixed;inset:0;z-index:100;display:grid;place-content:center;justify-items:center;gap:16px;background:#15101f;color:#fff8ec;font:800 clamp(16px,3vmin,22px) ui-rounded,system-ui,sans-serif;transition:opacity .3s}'
      + '#kit-load i{inline-size:min(50vw,220px);block-size:6px;border-radius:3px;background:#ffffff26;overflow:hidden}'
      + '#kit-load i::after{content:"";display:block;inline-size:40%;block-size:100%;border-radius:3px;background:#ffc53d;animation:kit-l .9s ease-in-out infinite alternate}'
      + '@keyframes kit-l{to{translate:150% 0}}@media (prefers-reduced-motion:reduce){#kit-load i::after{animation:none;inline-size:100%}}#kit-load.out{opacity:0;pointer-events:none}';
    return html.replace('<!--kit:loader-->', `<div id="kit-load" role="status"><style>${css}</style><span>Loading ${title}</span><i></i></div>`);
  },
};

export default defineConfig({
  plugins: [kitLoader],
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
