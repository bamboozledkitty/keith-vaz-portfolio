// Turns a picture name into <picture> markup with sizes for every screen.
import pics from '../data/pics.json';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

export function picture(name, { alt = '', sizes = '100vw', eager = false, cls = '', style = '' } = {}) {
  const p = pics[name];
  if (!p) throw new Error(`Unknown picture: ${name}`);
  const set = (fmt) => p.files.filter((f) => f.fmt === fmt).map((f) => `/img/${f.file} ${f.w}w`).join(', ');
  const webp = p.files.filter((f) => f.fmt === 'webp');
  const fallback = webp[webp.length - 1] || p.files[p.files.length - 1];
  const img = `<img src="/img/${fallback.file}" srcset="${set('webp')}" sizes="${sizes}" width="${p.w}" height="${p.h}" alt="${esc(alt)}"${cls ? ` class="${cls}"` : ''}${style ? ` style="${style}"` : ''}${eager ? ' fetchpriority="high"' : ' loading="lazy"'} decoding="async">`;
  if (p.animated) return img;
  return `<picture><source type="image/avif" srcset="${set('avif')}" sizes="${sizes}">${img}</picture>`;
}

// Write-up text keeps pictures as <img data-pic="name" alt="..." ...>.
// Screenshots whose files carry their own rounded corners on black: the frame rounds a
// little more than the file, so no black shows at the corners. The pictures stay as they are.
const ROUNDER = { 'unified-accounts-3': 'rr16' };
for (const n of [3, 4, 5, 6, 7, 8, 9, 11, 12, 13, 14]) ROUNDER[`unified-accounts-${n}`] ||= 'rr8';
for (const n of ['accessibility-menu-2', 'accessibility-menu-3', 'accessibility-menu-4', 'design-patterns-3']) ROUNDER[n] = 'rr8';

export function expandPictures(html) {
  // Wide diagrams scroll sideways on phones: let a keyboard reach them too
  html = html.replace(/<div class="dsc">/g, '<div class="dsc" tabindex="0">');
  // Pictures side by side get a half-width size hint
  html = html.replace(/<div class="pair">[\s\S]*?<\/div>/g, (blk) => blk.replace(/data-pic=/g, 'data-half data-pic='));
  return html.replace(/<img ([^>]*?)data-pic="([^"]+)"([^>]*)>/g, (m, a, name, b) => {
    const attrs = a + b;
    const alt = (attrs.match(/alt="([^"]*)"/) || [])[1] || '';
    const cls = [(attrs.match(/class="([^"]*)"/) || [])[1] || '', ROUNDER[name] || ''].filter(Boolean).join(' ');
    const style = (attrs.match(/style="([^"]*)"/) || [])[1] || '';
    const isCover = cls.includes('scov');
    const half = attrs.includes('data-half');
    return picture(name, {
      alt: alt.replace(/&quot;/g, '"').replace(/&amp;/g, '&'),
      cls,
      style,
      eager: isCover,
      // Redrawn diagrams keep 640px on phones and scroll sideways there
      sizes: half ? '(max-width: 700px) calc(100vw - 40px), 340px' : name.startsWith('fig-') ? '(max-width: 700px) 640px, 696px' : '(max-width: 700px) calc(100vw - 40px), 696px',
    });
  });
}
