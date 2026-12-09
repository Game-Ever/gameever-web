// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import adminPanel from './src/admin/integration.mjs';

// Production defaults to gameeverstudio.com at the root. Preview deployments (GitHub Pages)
// set SITE_URL and BASE_PATH, e.g. https://game-ever.github.io + /gameever-web.
export default defineConfig({
  site: process.env.SITE_URL || 'https://gameeverstudio.com',
  base: process.env.BASE_PATH || '/',
  trailingSlash: 'always',
  integrations: [
    // Local admin panel at /admin/ (only with `npm run dev`; see src/admin/).
    adminPanel(),
    sitemap({
      // Skip the root redirect page and the legal pages (outside /en/ and /es/).
      filter: (page) => /\/(en|es)\//.test(page),
      i18n: { defaultLocale: 'en', locales: { en: 'en', es: 'es' } },
    }),
  ],
});
