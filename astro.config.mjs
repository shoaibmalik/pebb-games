// @ts-check
import { defineConfig } from 'astro/config';

/** Dev only: serve public/play/<slug>/index.html for /play/<slug>/ (production hosts already do this). */
const playIndex = {
  name: 'pebblish-play-index',
  /** @param {import('vite').ViteDevServer} server */
  configureServer(server) {
    server.middlewares.use((req, _res, next) => {
      const m = req.url?.match(/^\/play\/([\w-]+)\/?(\?.*)?$/);
      if (m) req.url = `/play/${m[1]}/index.html${m[2] ?? ''}`;
      next();
    });
  },
};

export default defineConfig({
  site: 'https://games.pebblish.me',
  output: 'static',
  trailingSlash: 'ignore',
  build: { format: 'directory' },
  devToolbar: { enabled: false },
  vite: { plugins: [playIndex] },
});
