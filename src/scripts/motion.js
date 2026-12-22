// Motion that sits on top of the pages and sheets: covers that act out their idea,
// figures that open larger, and pictures that fade in as they arrive.
// sheets.js tells us when a sheet opens or swaps its content ("sheet:ready").
import { C, COV } from './covers-draw.js';

const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const touchOnly = matchMedia('(hover: none)');

// ---------- pictures fade in as each one is ready
export function fadeIn(root = document) {
  root.querySelectorAll('img[loading="lazy"]:not(.fi)').forEach((img) => {
    if (img.complete && img.naturalWidth) return;
    img.classList.add('fi');
    const ok = () => img.classList.add('ok');
    img.addEventListener('load', ok, { once: true });
    img.addEventListener('error', ok, { once: true });
  });
}

// ---------- covers
const fonts = document.fonts ? document.fonts.load('400 26px "Instrument Sans"').catch(() => {}) : Promise.resolve();
const coverName = (img) => { const m = (img.currentSrc || img.src || '').match(/\/cover-(impact|tokens|permissions|accounts|a11y|patterns|plugin)-\d+\./); return m && m[1]; };

function coverCanvas(img) {
  if (img._cover) return img._cover;
  const name = coverName(img); if (!name || !COV[name]) return null;
  const host = img.parentElement; // the <picture>
  host.classList.add('cvh');
  const c = document.createElement('canvas');
  c.className = 'cvx'; c.setAttribute('aria-hidden', 'true');
  host.appendChild(c);
  const x = c.getContext('2d'), [ms, fn] = COV[name];
  let raf = 0, t0 = 0, busy = false;
  const paint = (t) => {
    const w = c.clientWidth || img.clientWidth || 600, d = Math.min(2, devicePixelRatio || 1), W = Math.round(w * d);
    if (c.width !== W) { c.width = W; c.height = Math.round(W * 630 / 1200); }
    const s = c.width / 1200; x.setTransform(s, 0, 0, s, 0, 0);
    x.fillStyle = C.bg; x.fillRect(0, 0, 1200, 630); x.lineWidth = 3; x.lineCap = x.lineJoin = 'round'; fn(x, t);
  };
  const tick = (n) => { t0 = t0 || n; const t = (n - t0) / ms; if (t >= 1) { busy = false; paint(1); return; } paint(t); raf = requestAnimationFrame(tick); };
  const o = {
    play() {
      if (busy || reduce.matches) return;
      fonts.then(() => { if (busy) return; busy = true; t0 = 0; paint(0); c.classList.add('on'); raf = requestAnimationFrame(tick); });
    },
  };
  new ResizeObserver(() => { if (!busy && c.classList.contains('on')) paint(1); }).observe(c);
  img._cover = o;
  return o;
}

// touch screens: each cover plays once as it comes into view
const seen = 'IntersectionObserver' in window ? new IntersectionObserver((es) => {
  es.forEach((e) => { if (e.isIntersecting && e.intersectionRatio >= .6) { seen.unobserve(e.target); const o = coverCanvas(e.target); o && o.play(); } });
}, { threshold: [.6] }) : null;

export function covers(root = document) {
  root.querySelectorAll('.cs img, img.scov').forEach((img) => {
    if (img._wired) return; img._wired = true;
    if (!coverName(img)) { img.addEventListener('load', () => { img._wired = false; covers(img.parentElement); }, { once: true }); return; }
    const host = img.closest('.cs') || img;
    host.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { const o = coverCanvas(img); o && o.play(); } });
    if (touchOnly.matches && seen && img.matches('.cs img')) seen.observe(img);
  });
}
// the cover at the top of a write-up plays once as the write-up opens
export function playTopCover(panel) {
  const img = panel && panel.querySelector('img.scov'); if (!img || reduce.matches) return;
  setTimeout(() => { const r = img.getBoundingClientRect(); if (r.bottom > 0 && r.top < innerHeight) { const o = coverCanvas(img); o && o.play(); } }, 450);
}

// ---------- figures in a write-up open larger
const FIG = '.rs .fig img, .rs .pair img, .rsb .dsc img';
let fx = null; // the open figure
function biggest(img) {
  const set = (img.closest('picture') && img.closest('picture').querySelector('source[type="image/webp"]')) || img;
  const list = (set.getAttribute('srcset') || '').split(',').map((s) => s.trim().split(/\s+/)).filter((p) => p[0]);
  list.sort((a, b) => parseInt(b[1]) - parseInt(a[1]));
  return list.length ? list[0][0] : img.currentSrc || img.src;
}
export function figures(root = document) {
  root.querySelectorAll(FIG).forEach((img) => {
    if (img._fig || img.classList.contains('scov')) return; img._fig = true;
    img.tabIndex = 0; img.setAttribute('role', 'button');
    img.setAttribute('aria-label', `${img.alt || 'Figure'}. Open larger`);
  });
}
function openFigure(img) {
  if (fx) return;
  const from = img.getBoundingClientRect();
  const box = document.createElement('div');
  box.className = 'fx'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', img.alt || 'Figure');
  box.innerHTML = '<div class="fxb"><span>Figure</span><button class="btn fxx" type="button">Close</button></div><div class="fxs"></div>';
  const big = new Image(); big.alt = img.alt || ''; big.decoding = 'async'; big.src = img.currentSrc || img.src;
  const hi = biggest(img); if (hi && hi !== big.src) { const pre = new Image(); pre.onload = () => { big.src = hi; }; pre.src = hi; }
  const w = img.naturalWidth || 1600, h = img.naturalHeight || 1000;
  big.style.aspectRatio = `${w} / ${h}`;
  big.className = img.className.split(' ').filter((c) => /^rr\d+$/.test(c)).join(' ');
  box.querySelector('.fxs').appendChild(big);
  document.body.appendChild(box);
  fx = { box, img, big, back: document.activeElement };
  box.querySelector('.fxx').focus({ preventScroll: true });
  const pan = box.querySelector('.fxs'); pan.scrollLeft = (pan.scrollWidth - pan.clientWidth) / 2; // on a phone, start in the middle of the picture
  if (!reduce.matches) {
    const to = big.getBoundingClientRect(), s = from.width / to.width;
    big.animate([{ transform: `translate(${from.left - to.left}px,${from.top - to.top}px) scale(${s})`, transformOrigin: '0 0' }, { transform: 'none', transformOrigin: '0 0' }], { duration: 280, easing: 'cubic-bezier(.2,.8,.2,1)' });
    box.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: 'ease-out', pseudoElement: '::before' });
    box.querySelector('.fxb').animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, delay: 80, fill: 'backwards' });
  }
}
function closeFigure() {
  if (!fx) return;
  const { box, img, big, back } = fx; fx = null;
  const done = () => box.remove();
  const from = img.getBoundingClientRect(), to = big.getBoundingClientRect();
  if (reduce.matches || !to.width) done();
  else {
    box.classList.add('out');
    const inView = from.bottom > 0 && from.top < innerHeight;
    const a = inView
      ? big.animate([{ transform: 'none', transformOrigin: '0 0' }, { transform: `translate(${from.left - to.left}px,${from.top - to.top}px) scale(${from.width / to.width})`, transformOrigin: '0 0' }], { duration: 220, easing: 'cubic-bezier(.4,0,1,1)', fill: 'forwards' })
      : big.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, fill: 'forwards' });
    box.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, fill: 'forwards', pseudoElement: '::before' });
    box.querySelector('.fxb').animate([{ opacity: 1 }, { opacity: 0 }], { duration: 120, fill: 'forwards' });
    a.finished.then(done, done);
  }
  if (back && document.contains(back)) back.focus({ preventScroll: true });
}
document.addEventListener('click', (e) => {
  if (fx) { if (e.target.closest('.fxx') || !e.target.closest('.fxs img')) { e.preventDefault(); closeFigure(); } return; }
  const img = e.target.closest && e.target.closest(FIG);
  if (img && !img.classList.contains('scov')) { e.preventDefault(); openFigure(img); }
});
document.addEventListener('keydown', (e) => {
  if (fx) {
    if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); closeFigure(); }
    else if (e.key === 'Tab') { e.preventDefault(); e.stopImmediatePropagation(); fx.box.querySelector('.fxx').focus(); }
    return;
  }
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches(FIG)) { e.preventDefault(); openFigure(e.target); }
}, true);

// ---------- the email address can be copied, for laptops with no mail app set up
let said = null;
document.addEventListener('click', async (e) => {
  const b = e.target.closest && e.target.closest('button.cp[data-copy]');
  if (!b) return;
  try { await navigator.clipboard.writeText(b.dataset.copy); } catch (err) {
    const t = document.createElement('textarea'); t.value = b.dataset.copy; t.setAttribute('readonly', ''); t.style.position = 'fixed'; t.style.opacity = '0'; document.body.appendChild(t); t.select(); try { document.execCommand('copy'); } catch (x) {} t.remove(); b.focus();
  }
  if (!said) { said = document.createElement('span'); said.className = 'sr'; said.setAttribute('role', 'status'); document.body.appendChild(said); }
  said.textContent = ''; requestAnimationFrame(() => { said.textContent = 'Email address copied'; });
  b.textContent = 'Copied'; b.classList.add('ok');
  clearTimeout(b._t); b._t = setTimeout(() => { b.textContent = 'Copy'; b.classList.remove('ok'); }, 1600);
});

// ---------- wire up the page, and each sheet as it arrives
function ready(root) { fadeIn(root); covers(root); figures(root); }
ready(document);
document.addEventListener('sheet:ready', (e) => { ready(e.detail.panel); if (e.detail.fresh) playTopCover(e.detail.panel); });
if (document.querySelector('.pg > .rs, .layer .rs')) playTopCover(document.querySelector('.layer .rs, .pg > .rs'));
