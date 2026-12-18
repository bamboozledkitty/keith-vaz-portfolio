import chromium from '@sparticuz/chromium';
import puppeteer from 'puppeteer-core';
import lighthouse from 'lighthouse';
const b = await puppeteer.launch({ args: [...chromium.args, '--remote-debugging-port=9222'], executablePath: await chromium.executablePath(), headless: true });
for (const u of process.argv.slice(2)) {
  const r = await lighthouse('http://localhost:4321' + u, { port: 9222, output: 'json', logLevel: 'error', onlyCategories: ['performance', 'accessibility', 'best-practices', 'seo'] });
  const c = r.lhr.categories, a = r.lhr.audits;
  console.log(u, Object.fromEntries(Object.entries(c).map(([k, v]) => [k, Math.round(v.score * 100)])), 'LCP', a['largest-contentful-paint'].displayValue, 'FCP', a['first-contentful-paint'].displayValue, 'weight', a['total-byte-weight'].displayValue);
  for (const [k, v] of Object.entries(a)) if (v.score !== null && v.score < 0.9 && v.scoreDisplayMode !== 'informative' && v.scoreDisplayMode !== 'notApplicable' && v.scoreDisplayMode !== 'manual') console.log('   -', k, v.displayValue || '');
}
await b.close();
