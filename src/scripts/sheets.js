// Sheets (write-ups, all projects, the picture viewer) open over the
// current page without loading a new one. Each still has its own address,
// so a shared link, a reload or a visit with JavaScript off shows the real page.
const SHEET = /^\/(work\/[^/]+|projects|visual\/\d+)\/$/;
const isSheet = (p) => SHEET.test(p);
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const cache = new Map();
const settled = new Set(); // sheets already fetched, so they can open at once
const pg = document.querySelector('.pg');
let note = null;          // screen reader note for links that open a new tab
const kept = new Set();   // neighbouring viewer pictures loaded early

function load(path) {
  if (!cache.has(path)) {
    cache.set(path, fetch(path, { credentials: 'same-origin' })
      .then((r) => { if (!r.ok) throw new Error(r.status); return r.text(); })
      .then((t) => { const d = new DOMParser().parseFromString(t, 'text/html'); settled.add(path); return d; })
      .catch((e) => { cache.delete(path); throw e; }));
  }
  return cache.get(path);
}

let layer = null;      // the open sheet with its backdrop, outside .pg
let panel = null;      // the dialog inside the layer
let current = null;    // address of the open sheet
let base = { path: location.pathname, title: document.title };
let opener = null;     // what had focus before the sheet opened
let savedY = 0;
let busy = null;
let pendingHash = null; // an in-page link to follow once the sheet has closed
let fromCard = null;    // the Work card a write-up was opened from, so its cover can fly back to it

// A page opened straight at a sheet's address: the page behind it is in .bgp.
const bgp = pg && pg.querySelector(':scope > .bgp');
const standalone = !bgp && pg && pg.querySelector(':scope > [data-close]'); // viewer page visited directly
if (bgp) {
  base = { path: pg.dataset.base || '/', title: pg.dataset.baseTitle || document.title };
  layer = document.createElement('div');
  layer.className = 'layer calm'; // already on screen: moving it must not slide it in again
  pg.querySelectorAll(':scope > .scrim, :scope > [data-close]').forEach((n) => layer.appendChild(n));
  document.body.appendChild(layer);
  panel = layer.querySelector('[data-close]');
  bgp.removeAttribute('inert'); bgp.removeAttribute('aria-hidden');
  const m = bgp.querySelector('main'); if (m && !m.id) m.id = 'main';
  hideBackground(true);
  current = location.pathname;
  fixClosers();
}

function hideBackground(on) {
  if (!pg) return;
  pg.toggleAttribute('inert', on);
  if (on) pg.setAttribute('aria-hidden', 'true'); else pg.removeAttribute('aria-hidden');
  document.body.classList.toggle('sheet-open', on);
}

// Outside links and the résumé open in a new tab, with a note for screen readers.
function markLinks(root) {
  if (!note) { note = document.createElement('span'); note.id = 'nt'; note.className = 'sr'; note.textContent = 'Opens in a new tab'; document.body.appendChild(note); }
  root.querySelectorAll('a[href]').forEach((a) => {
    const u = new URL(a.href, location.href);
    if (u.protocol === 'mailto:') return;
    if (u.origin !== location.origin || /\.pdf$/.test(u.pathname)) { a.target = '_blank'; a.rel = 'noopener'; a.setAttribute('aria-describedby', 'nt'); }
  });
}

// Fetch the viewer's next and previous pictures early, so they show at once.
function warmNeighbours(box) {
  ['data-next', 'data-prev'].forEach((k) => {
    const u = box.getAttribute(k);
    if (!u) return;
    load(new URL(u, location.href).pathname).then((doc) => {
      const pic = doc.querySelector('.pg > [data-close] picture');
      if (!pic || kept.has(u)) return;
      const copy = document.importNode(pic, true);
      copy.querySelectorAll('img').forEach((i) => { i.loading = 'eager'; });
      kept.add(u); kept.add(copy);
    }).catch(() => {});
  });
}

function fixClosers() {
  markLinks(layer);
  layer.querySelectorAll('a[data-closer]').forEach((a) => a.setAttribute('href', base.path));
}

// Copy a fresh panel over the one on screen, keeping the element so focus and scroll stay put.
function morph(el, fresh) {
  [...el.attributes].forEach((a) => { if (!fresh.hasAttribute(a.name)) el.removeAttribute(a.name); });
  [...fresh.attributes].forEach((a) => el.setAttribute(a.name, a.value));
  el.innerHTML = fresh.innerHTML;
}

function build(doc) {
  const fresh = doc.querySelector('.rs, .bsh') || doc.querySelector('.pg > [data-close]');
  if (!fresh) throw new Error('no sheet');
  const l = document.createElement('div');
  if (fresh.matches('.rs, .bsh')) {
    l.className = 'layer';
    const scrim = doc.querySelector('.scrim');
    if (scrim) l.appendChild(document.importNode(scrim, true));
  } else {
    l.className = 'layer vov pg';
  }
  l.appendChild(document.importNode(fresh, true));
  return l;
}

const sameKind = (a, b) => a.className.split(' ')[0] === b.className.split(' ')[0];

const ready = (fresh) => document.dispatchEvent(new CustomEvent('sheet:ready', { detail: { panel, fresh } }));
const X_ICON = '<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M5 5l10 10M15 5L5 15"></path></svg>';

// A write-up opened from its card before it has arrived: show it at once with the card's title and cover,
// and fade the rest in when it lands
function skeleton(card) {
  const l = document.createElement('div');
  l.className = 'layer';
  l.innerHTML = `<a class="scrim" data-closer aria-label="Close write-up" tabindex="-1"></a><aside class="rs" role="dialog" aria-modal="true" aria-labelledby="cs-title" aria-busy="true" tabindex="-1" data-close="${base.path}"><div class="rsh"><span>Work</span><a class="x" data-closer aria-label="Close">${X_ICON}</a></div><div class="rsb"><h1 class="st" id="cs-title"></h1><div class="skl" aria-hidden="true"><i></i><i></i><i></i></div></div></aside>`;
  l.querySelector('.st').textContent = (card.querySelector('.t') || card).textContent;
  const pic = card.querySelector('picture');
  if (pic) { const c = document.importNode(pic, true); c.querySelectorAll('canvas').forEach((n) => n.remove()); const i = c.querySelector('img'); if (i) { i.className = 'scov'; i.removeAttribute('loading'); } l.querySelector('.rsb').appendChild(c); }
  return l;
}

// The card's cover flies to its place at the top of the write-up as the sheet slides in
function flyIn(card, sheet) {
  if (reduce.matches || !card) return;
  const src = card.querySelector('img'), dst = sheet.querySelector('img.scov');
  if (!src || !dst) return;
  const a = src.getBoundingClientRect(); if (!a.width || a.bottom < 0 || a.top > innerHeight) return;
  const pr = sheet.getBoundingClientRect(), dr = dst.getBoundingClientRect();
  // where the cover ends up once the sheet is in: offsets leave out the slide's own movement
  const left = sheet.offsetLeft + (dr.left - pr.left), top = sheet.offsetTop + (dr.top - pr.top);
  if (!dr.width || top > innerHeight - 60 || top + dr.height < 0) return;
  fly(src, a, { left, top, width: dr.width }, 300, 'cubic-bezier(.2,.8,.2,1)', [dst]);
}
// ...and flies home to its card as the sheet closes
function flyHome(card, sheet) {
  if (reduce.matches || !card || !sheet) return;
  const src = sheet.querySelector('img.scov'), dst = card.querySelector('img');
  if (!src || !dst) return;
  const a = src.getBoundingClientRect(), b = dst.getBoundingClientRect();
  if (!a.width || a.bottom < 0 || a.top > innerHeight || !b.width || b.bottom < 0 || b.top > innerHeight) return;
  src.style.visibility = 'hidden';
  fly(src, a, b, 220, 'cubic-bezier(.4,0,.2,1)', [dst]);
}
function fly(img, a, b, ms, easing, hide) {
  const g = document.createElement('img');
  g.src = img.currentSrc || img.src; g.alt = ''; g.className = 'ghost'; g.setAttribute('aria-hidden', 'true');
  Object.assign(g.style, { left: `${a.left}px`, top: `${a.top}px`, width: `${a.width}px`, height: `${a.height}px` });
  document.body.appendChild(g);
  hide.forEach((n) => { n.style.visibility = 'hidden'; });
  const done = () => { hide.forEach((n) => { n.style.visibility = ''; }); g.remove(); };
  g.animate([{ transform: 'none' }, { transform: `translate(${b.left - a.left}px,${b.top - a.top}px) scale(${b.width / a.width})` }], { duration: ms, easing, fill: 'forwards' }).finished.then(done, done);
}

async function open(path, { push = true, card = null, dir = 0 } = {}) {
  const ticket = (busy = {});
  const swapping = layer && !layer.classList.contains('out');
  let early = null;
  if (!swapping && card && card.matches('.cs') && !settled.has(path)) {
    // not here yet: open at once with what the card already shows
    early = skeleton(card);
    opener = document.activeElement; savedY = scrollY; fromCard = card;
    layer = early; panel = early.querySelector('[data-close]');
    document.body.appendChild(layer);
    hideBackground(true);
    if (push) { history.pushState({ sheet: true }, '', path); push = false; }
    current = path; fixClosers();
    panel.focus({ preventScroll: true });
  }
  let doc;
  try { doc = await load(path); } catch (e) { location.href = path; return; }
  if (busy !== ticket) return;
  const fresh = build(doc);
  const freshPanel = fresh.querySelector('[data-close]');
  if (early) {
    if (layer !== early) return; // closed while it was on its way
    morph(panel, freshPanel);
    if (!reduce.matches) [...panel.querySelectorAll('.rsb > *:not(.st)')].forEach((n) => n.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: 'ease-out' }));
  } else if (swapping && sameKind(panel, freshPanel) && layer.className.replace(' calm', '') === fresh.className) {
    // Previous / Next: the old one moves out the way you're reading, the new one comes in after it
    const go = dir && !reduce.matches;
    const old = go && panel.querySelector('.rsb');
    if (old) await old.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: `translateX(${-24 * dir}px)` }], { duration: 130, easing: 'cubic-bezier(.4,0,1,1)', fill: 'forwards' }).finished.catch(() => {});
    if (busy !== ticket) return;
    morph(panel, freshPanel);
    panel.scrollTop = 0;
    const neu = go && panel.querySelector('.rsb');
    if (neu) neu.animate([{ opacity: 0, transform: `translateX(${24 * dir}px)` }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.2,.8,.2,1)' });
    if (push) history.replaceState({ sheet: true }, '', path);
  } else {
    if (layer) { layer.remove(); } else { opener = document.activeElement; savedY = scrollY; fromCard = card && card.matches('.cs') ? card : null; }
    layer = fresh; panel = freshPanel;
    document.body.appendChild(layer);
    hideBackground(true);
    if (push) history.pushState({ sheet: true }, '', path);
    if (fromCard && fromCard === card) flyIn(card, panel);
  }
  fixClosers();
  current = path;
  document.title = doc.title;
  panel.focus({ preventScroll: true });
  warmNeighbours(panel);
  barState(panel);
  ready(!swapping);
}

function finishClose() {
  if (!layer) return;
  const l = layer;
  layer = null; panel = null; current = null; busy = null;
  hideBackground(false);
  if (scrollY !== savedY) scrollTo({ top: savedY, behavior: 'instant' });
  if (!l.classList.contains('swiped')) flyHome(fromCard, l.querySelector('.rs'));
  fromCard = null;
  document.title = base.title;
  const done = () => l.remove();
  if (reduce.matches) done();
  else { l.classList.add('out'); setTimeout(done, 240); }
  if (opener && document.contains(opener)) opener.focus({ preventScroll: true });
  opener = null;
  // after the browser has put the page back where it was, go on to the link's place
  if (pendingHash) { const h = pendingHash; pendingHash = null; setTimeout(() => requestAnimationFrame(() => goToHash(h)), 60); }
}

function requestClose() {
  if (!layer || layer.classList.contains('out')) return;
  if (history.state && history.state.sheet) history.back();
  else { history.replaceState(null, '', base.path); finishClose(); }
}

addEventListener('popstate', () => {
  const p = location.pathname;
  if (isSheet(p)) { if (p !== current) open(p, { push: false }); }
  else if (p === base.path) finishClose();
  else location.reload();
});

document.addEventListener('click', (e) => {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const a = e.target.closest && e.target.closest('a[href]');
  if (!a || a.target || a.hasAttribute('download')) return;
  const url = new URL(a.href, location.href);
  if (url.origin !== location.origin) return;
  if (standalone) {
    if (isSheet(url.pathname) && a.closest('[data-close]')) { e.preventDefault(); swapStandalone(url.pathname); }
    return;
  }
  if (layer && a.hasAttribute('data-closer')) {
    e.preventDefault();
    // a tap on the dimmed page over one of its own in-page links (Contact): close the sheet, then go there
    if (a.classList.contains('scrim') && pg) {
      const hit = [...pg.querySelectorAll('a[href^="#"]')].find((l) => { const r = l.getBoundingClientRect(); return r.width && e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom; });
      if (hit) pendingHash = hit.getAttribute('href');
    }
    requestClose(); return;
  }
  if (isSheet(url.pathname)) { e.preventDefault(); open(url.pathname, { card: a.closest('.cs'), dir: a.closest('.snx') ? (a.classList.contains('r') ? 1 : -1) : 0 }); return; }
  if (layer && url.pathname === base.path && !url.hash) { e.preventDefault(); requestClose(); }
});

// Load a sheet as soon as someone points at its link, so it opens at once.
const warm = (e) => {
  const a = e.target.closest && e.target.closest('a[href]');
  if (!a) return;
  const url = new URL(a.href, location.href);
  if (url.origin === location.origin && isSheet(url.pathname)) load(url.pathname).catch(() => {});
};
['pointerover', 'focusin', 'touchstart'].forEach((t) => document.addEventListener(t, warm, { passive: true }));

const focusable = 'a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])';
document.addEventListener('keydown', (e) => {
  const box = panel || standalone;
  if (!box) return;
  if (e.key === 'Escape') {
    if (standalone) location.href = standalone.getAttribute('data-close');
    else requestClose();
    return;
  }
  if (box.hasAttribute('data-arrows') && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
    const u = box.getAttribute(e.key === 'ArrowRight' ? 'data-next' : 'data-prev');
    if (u) { e.preventDefault(); standalone ? swapStandalone(u) : open(u); }
    return;
  }
  if (e.key === 'Tab' && panel) {
    // Keep focus inside the sheet while it is open
    const items = [...panel.querySelectorAll(focusable)].filter((n) => n.offsetParent !== null || n === document.activeElement);
    if (!items.length) { e.preventDefault(); panel.focus(); return; }
    const first = items[0], last = items[items.length - 1];
    const inside = panel.contains(document.activeElement);
    if (e.shiftKey && (document.activeElement === first || !inside || document.activeElement === panel)) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && (document.activeElement === last || !inside)) { e.preventDefault(); first.focus(); }
  }
});

async function swapStandalone(path) {
  let doc;
  try { doc = await load(path); } catch (e) { location.href = path; return; }
  const fresh = doc.querySelector('.pg > [data-close]');
  if (!fresh) { location.href = path; return; }
  morph(standalone, fresh);
  markLinks(standalone);
  warmNeighbours(standalone);
  history.replaceState(null, '', path);
  document.title = doc.title;
  standalone.focus({ preventScroll: true });
}

// Links within the page (Contact) glide to their place and take focus with them.
document.addEventListener('click', (e) => {
  const a = !e.defaultPrevented && e.target.closest && e.target.closest('a[href^="#"]');
  if (!a || a.getAttribute('href').length < 2) return;
  if (!document.getElementById(a.getAttribute('href').slice(1))) return;
  e.preventDefault();
  goToHash(a.getAttribute('href'));
});
function goToHash(h) {
  const t = document.getElementById(h.slice(1));
  if (!t) return;
  t.scrollIntoView({ behavior: reduce.matches ? 'auto' : 'smooth', block: 'start' });
  if (!t.hasAttribute('tabindex')) t.setAttribute('tabindex', '-1');
  t.focus({ preventScroll: true });
  history.replaceState(history.state, '', location.pathname + h);
}

const phone = matchMedia('(max-width: 700px)');
// Phone: once the write-up is scrolled, the sheet docks to the top of the screen.
// In the bar: the write-up's title once you've scrolled past it, and a thin line for how far you've read
function barState(el) {
  if (!el || !el.classList.contains('rs')) return;
  const bar = el.querySelector('.rsh'), st = el.querySelector('.st');
  if (!bar) return;
  if (st && !bar.querySelector('.rt')) { const t = document.createElement('span'); t.className = 'rt'; t.setAttribute('aria-hidden', 'true'); t.textContent = st.textContent; bar.firstElementChild.after(t); }
  const max = el.scrollHeight - el.clientHeight;
  bar.style.setProperty('--p', max > 0 ? (el.scrollTop / max).toFixed(4) : 0);
  bar.classList.toggle('tt', !!st && st.getBoundingClientRect().bottom < bar.getBoundingClientRect().bottom);
}
document.addEventListener('scroll', (e) => {
  const el = e.target;
  if (!el.classList || !el.classList.contains('rs')) return;
  barState(el);
  if (!phone.matches) { el.classList.remove('dock'); return; }
  if (el.scrollTop > 24) el.classList.add('dock');
  else if (el.scrollTop <= 0) el.classList.remove('dock');
}, { capture: true, passive: true });

// Touch: swipe the viewer's picture sideways for the next one,
// and pull the write-up sheet down to close it on a phone: by its top bar, or anywhere once it's scrolled to the top.
// The sheet follows your finger, the dimming fades with it, a quick flick closes it, and pulling up meets resistance.
let touch = null;
document.addEventListener('touchstart', (e) => {
  const box = panel || standalone;
  if (!box || e.touches.length !== 1) { touch = null; return; }
  const t = e.touches[0];
  const sheet = phone.matches && box.matches('.rs') && !e.target.closest('.dsc') && (!!e.target.closest('.rsh') || box.scrollTop <= 0);
  touch = { x: t.clientX, y: t.clientY, t: Date.now(), dy: 0, pull: false, lastY: t.clientY, lastT: Date.now(), v: 0,
    view: box.hasAttribute('data-arrows') && !!e.target.closest('.vimg, picture'), sheet };
}, { passive: true });
document.addEventListener('touchmove', (e) => {
  if (!touch || !touch.sheet || !panel) return;
  const t = e.touches[0], dy = t.clientY - touch.y, dx = t.clientX - touch.x, now = Date.now();
  if (!touch.pull) {
    if (Math.abs(dx) > Math.abs(dy) || (dy < 6 && !e.target.closest('.rsh'))) { if (Math.abs(dy) > 6 || Math.abs(dx) > 6) touch.sheet = false; return; }
    if (Math.abs(dy) < 6) return;
    if (dy < 0 && !e.target.closest('.rsh')) { touch.sheet = false; return; }
    touch.pull = true;
  }
  e.preventDefault();
  touch.v = (t.clientY - touch.lastY) / Math.max(1, now - touch.lastT); touch.lastY = t.clientY; touch.lastT = now;
  touch.dy = dy > 0 ? dy : -Math.min(24, Math.sqrt(-dy) * 2.5); // resistance when pulled up
  panel.style.transition = 'none';
  panel.style.transform = `translateY(${touch.dy}px)`;
  const scrim = layer && layer.querySelector('.scrim');
  if (scrim) { scrim.style.transition = 'none'; scrim.style.opacity = String(1 - Math.max(0, touch.dy) / (panel.offsetHeight || 1)); }
}, { passive: false });
document.addEventListener('touchend', (e) => {
  if (!touch) return;
  const t = e.changedTouches[0], dx = t.clientX - touch.x, dy = t.clientY - touch.y;
  if (touch.view && Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.5) {
    const box = panel || standalone;
    const u = box.getAttribute(dx < 0 ? 'data-next' : 'data-prev');
    if (u) standalone ? swapStandalone(u) : open(u);
  } else if (touch.sheet && touch.pull && panel) {
    const scrim = layer && layer.querySelector('.scrim');
    const h = panel.offsetHeight || 1;
    const flick = (touch.v > .5 && touch.dy > 24) || (Date.now() - touch.t < 300 && touch.dy > 48);
    if (touch.dy > h * .25 || flick) {
      // carry on at the flick's own speed, never slower than a normal close
      const left = h - touch.dy, ms = Math.round(Math.max(140, Math.min(280, left / Math.max(touch.v, h / 260))));
      panel.style.transition = `transform ${ms}ms cubic-bezier(.2,.6,.4,1)`;
      panel.style.transform = 'translateY(100%)';
      if (scrim) { scrim.style.transition = `opacity ${ms}ms linear`; scrim.style.opacity = '0'; }
      layer.classList.add('swiped');
      requestClose();
    } else {
      panel.style.transition = 'transform 240ms cubic-bezier(.2,.8,.2,1)';
      panel.style.transform = '';
      if (scrim) { scrim.style.transition = 'opacity 240ms ease'; scrim.style.opacity = ''; }
    }
  }
  touch = null;
}, { passive: true });

markLinks(document);
if (panel) barState(panel);
if (standalone) warmNeighbours(standalone);
if (panel || standalone) (panel || standalone).focus({ preventScroll: true });
