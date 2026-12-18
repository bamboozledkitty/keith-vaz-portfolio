import { defineConfig } from 'astro/config';

// PREVIEW=1 builds the unlisted preview: hidden from search engines,
// link previews point at the preview address (PREVIEW_URL).
const preview = process.env.PREVIEW === '1';
export default defineConfig({
  site: preview ? process.env.PREVIEW_URL : 'https://keithvaz.xyz',
  trailingSlash: 'always',
  build: { format: 'directory', inlineStylesheets: 'always' },
  compressHTML: true,
  devToolbar: { enabled: false },
});
