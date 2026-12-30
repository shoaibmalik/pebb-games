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

const SITE = 'https://games.pebblish.me';

/**
 * Writes /sitemap.xml on every build from the pages Astro actually built, so a new game, category or
 * page is listed with no manual edits. (The official @astrojs/sitemap writes sitemap-index.xml and
 * sitemap-0.xml instead.) Leaves out search, 404 and error pages, URLs with ? or #, and any page that
 * redirects or asks not to be indexed. Drafts are never built: only "live" games get pages.
 */
const sitemap = {
  name: 'pebblish-sitemap',
  hooks: {
    /** @param {{ pages: { pathname: string }[], dir: URL, logger: import('astro').AstroIntegrationLogger }} o */
    'astro:build:done': async ({ pages, dir, logger }) => {
      const { readFile, writeFile } = await import('node:fs/promises');
      const skip = /^\/(search|404|500)\//;
      const paths = [...new Set(pages.map((p) => `/${p.pathname}`.replace(/\/+$/, '') + '/'))]
        .filter((p) => !skip.test(p) && !/[?#]/.test(p));
      const keep = [];
      for (const p of paths) {
        const html = await readFile(new URL(`.${p}index.html`, dir), 'utf8').catch(() => '');
        if (!html || /http-equiv=["']?refresh|name=["']?robots["']?[^>]*noindex/i.test(html)) continue;
        keep.push(p);
      }
      keep.sort((a, b) => a.split('/').length - b.split('/').length || a.localeCompare(b));
      const xml = [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
        ...keep.map((p) => `  <url><loc>${SITE}${p}</loc></url>`),
        '</urlset>', '',
      ].join(String.fromCharCode(10));
      await writeFile(new URL('sitemap.xml', dir), xml);
      logger.info(`sitemap.xml: ${keep.length} URLs`);
    },
  },
};

export default defineConfig({
  site: SITE,
  integrations: [sitemap],
  output: 'static',
  trailingSlash: 'ignore',
  build: { format: 'directory' },
  devToolbar: { enabled: false },
  vite: { plugins: [playIndex] },
});
