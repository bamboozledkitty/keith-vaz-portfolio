# keithvaz.xyz

Keith's portfolio. Plain static site built with Astro from the "D" design on the canvas.

- Words and links: `src/data/site.js`. Case studies: `src/content/work/<slug>.html`.
- Pictures: put originals in `src-assets/pictures/`, then `npm run images` makes the sizes in `public/img/` (committed, so builds are quick).
- Link preview images: `node scripts/og.mjs` and screenshots `node scripts/dev-screenshots.mjs` need `npm i --no-save puppeteer-core @sparticuz/chromium` first.
- Build: `npm run build` → `dist/`. Preview build: `PREVIEW=1 PREVIEW_URL=https://… npm run build` (hidden from search engines).
