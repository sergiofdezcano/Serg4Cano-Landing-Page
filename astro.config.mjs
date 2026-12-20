// @ts-check
import { defineConfig } from 'astro/config';

// Served from the custom domain serg4cano.com (GitHub Pages + Cloudflare).
// Override SITE/BASE to build for another host.
export default defineConfig({
  site: process.env.SITE ?? 'https://serg4cano.com',
  base: process.env.BASE ?? '/',
  trailingSlash: 'ignore',
});
