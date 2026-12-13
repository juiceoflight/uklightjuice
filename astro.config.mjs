// @ts-check
import { defineConfig } from 'astro/config';
import cloudflare from '@astrojs/cloudflare';

// Pages prerender to static files; /api/enquiry is server-rendered on the
// Cloudflare Worker that @astrojs/cloudflare produces.
export default defineConfig({
  // Production origin. Used for canonical/OG URLs, so it must match the domain
  // the Worker is served on (see `domains` in cloudflare.config.ts).
  site: 'https://lightjuice.uk',
  output: 'static',
  adapter: cloudflare(),
  build: {
    format: 'directory',
  },
  // The imported WordPress stylesheets are already minified upstream and contain
  // a few legacy constructs (empty declaration blocks) that lightningcss rejects.
  vite: {
    build: {
      cssMinify: false,
    },
  },
});
