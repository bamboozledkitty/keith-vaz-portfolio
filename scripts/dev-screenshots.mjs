import chromium from '@sparticuz/chromium';
import puppeteer from 'puppeteer-core';
const [, , out, ...specs] = process.argv; // spec: path|w|h|full|scrollSel:px
const b = await puppeteer.launch({ args: chromium.args, executablePath: await chromium.executablePath(), headless: true });
for (const spec of specs) {
  const [path, w, h, full, scroll] = spec.split('|');
  const p = await b.newPage();
  await p.setViewport({ width: +w, height: +h, deviceScaleFactor: 1, isMobile: +w < 600, hasTouch: +w < 600 });
  await p.goto('http://localhost:4321' + path, { waitUntil: 'networkidle0' });
  await p.evaluate(() => document.fonts.ready);
  if (scroll) { const [sel, px] = scroll.split(':'); await p.evaluate((s, y) => { const e = document.querySelector(s); (e || window).scrollTo(0, +y); }, sel, px); await new Promise(r => setTimeout(r, 400)); }
  await new Promise(r => setTimeout(r, 500));
  const name = `${out}/${path.replace(/\W+/g, '_')}_${w}${scroll ? '_' + scroll.split(':')[1] : ''}.png`;
  await p.screenshot({ path: name, fullPage: full === '1' });
  console.log(name);
  await p.close();
}
await b.close();
