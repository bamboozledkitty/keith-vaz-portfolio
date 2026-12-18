// Makes the link-preview images in public/og (run by hand when they change).
// site.png follows canvas board D13; case studies use their cover diagram.
import sharp from 'sharp';
import fs from 'node:fs';
import { cases, SITE } from '../src/data/site.js';

for (const c of cases) {
  await sharp(`src-assets/pictures/${c.cover}.webp`).resize(1200, 630, { fit: 'cover' }).jpeg({ quality: 84, mozjpeg: true }).toFile(`public/og/${c.slug}.jpg`);
}
const font = (f) => 'data:font/woff2;base64,' + fs.readFileSync(`public/fonts/${f}.woff2`).toString('base64');
const html = `<!doctype html><html><head><style>
@font-face{font-family:'Instrument Sans';font-weight:400;src:url(${font('instrument-sans-latin-400-normal')})}
@font-face{font-family:'Instrument Sans';font-weight:500;src:url(${font('instrument-sans-latin-500-normal')})}
@font-face{font-family:'Instrument Serif';font-weight:400;src:url(${font('instrument-serif-latin-400-normal')})}
html,body{margin:0}
.sh{position:relative;width:1200px;height:630px;box-sizing:border-box;padding:84px 88px;background:#F2EFEA;font-family:'Instrument Sans',system-ui,sans-serif;color:#1B1F1D}
.sh p{margin:0}
.shn{font-family:'Instrument Serif',Georgia,serif;font-size:132px;line-height:132px;letter-spacing:-0.02em}
.shl{margin-top:40px !important;max-width:880px;font-size:38px;line-height:52px;color:#3A413D}
.shu{position:absolute;left:88px;bottom:76px;display:flex;align-items:center;gap:20px;font-size:30px;line-height:36px;font-weight:500}
.shu i{display:block;width:56px;height:4px;background:#8C4A26}
</style></head><body><div class="sh"><p class="shn">${SITE.name}</p><p class="shl">${SITE.description}</p><p class="shu"><i></i>keithvaz.xyz</p></div></body></html>`;
const chromium = (await import('@sparticuz/chromium')).default;
const puppeteer = (await import('puppeteer-core')).default;
const b = await puppeteer.launch({ args: chromium.args, executablePath: await chromium.executablePath(), headless: true });
const p = await b.newPage();
await p.setViewport({ width: 1200, height: 630 });
await p.setContent(html, { waitUntil: 'load' });
await p.evaluate(() => document.fonts.ready);
const png = await p.screenshot({ type: 'png' });
await b.close();
await sharp(png).png({ compressionLevel: 9 }).toFile('public/og/site.png');
console.log('og images made');
