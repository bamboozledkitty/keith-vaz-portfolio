// Makes every picture in src-assets/pictures in a few widths (AVIF + WebP)
// into public/img/, and writes src/data/pics.json for the pages to use.
import sharp from 'sharp';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const SRC = 'src-assets/pictures';
const OUT = 'public/img';
const MAN = 'src/data/pics.json';
const WIDTHS = [480, 960, 1600];
fs.mkdirSync(OUT, { recursive: true });
const old = fs.existsSync(MAN) ? JSON.parse(fs.readFileSync(MAN, 'utf8')) : {};
const man = {};
for (const file of fs.readdirSync(SRC).sort()) {
  const name = file.replace(/\.[^.]+$/, '');
  const src = path.join(SRC, file);
  const stat = fs.statSync(src);
  const meta = await sharp(src, { animated: true, limitInputPixels: false }).metadata();
  const animated = (meta.pages || 1) > 1;
  const w = meta.width, h = meta.pageHeight || meta.height;
  const key = crypto.createHash('sha1').update(fs.readFileSync(src)).digest('hex').slice(0, 16);
  if (old[name] && old[name].hash === key && old[name].files.every(f => fs.existsSync(path.join(OUT, f.file)))) { man[name] = old[name]; continue; }
  const files = [];
  if (animated) {
    // Animated pictures are prepared by hand (ffmpeg) and copied as they are.
    const file = `${name}-${w}.webp`;
    fs.copyFileSync(src, path.join(OUT, file));
    files.push({ file, w, fmt: 'webp' });
  } else {
    const widths = [...new Set(WIDTHS.filter(x => x < w).concat([Math.min(w, 1600)]))].sort((a, b) => a - b);
    for (const ww of widths) {
      for (const fmt of ['avif', 'webp']) {
        const file = `${name}-${ww}.${fmt}`;
        let p = sharp(src).resize({ width: ww });
        p = fmt === 'avif' ? p.avif({ quality: 55, effort: 5 }) : p.webp({ quality: 78, effort: 5 });
        await p.toFile(path.join(OUT, file));
        files.push({ file, w: ww, fmt });
      }
    }
  }
  man[name] = { w, h, animated, hash: key, files };
  fs.writeFileSync(MAN, JSON.stringify({ ...old, ...man }, null, 1));
  console.log('made', name);
}
fs.writeFileSync(MAN, JSON.stringify(man, null, 1));
