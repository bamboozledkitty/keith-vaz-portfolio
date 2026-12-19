// The live line cat. It walks in the page's side margin as you scroll, and when you stop
// to read it settles nearby and does cat things. Decorative only: it never takes clicks or taps.
import { shape, toPath, basePose } from './kitty-shape.js';
import { BEHAVIOURS, IDLE, walk, blend } from './kitty-poses.js';

const KEY = 'kitty';
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const demo = /[?&]kittydemo\b/.test(location.search);
let off = false;
try { off = localStorage.getItem(KEY) === 'off'; } catch (e) {}

const NS = 'http://www.w3.org/2000/svg';
const svg = document.createElementNS(NS, 'svg');
svg.setAttribute('aria-hidden', 'true');
svg.setAttribute('focusable', 'false');
svg.classList.add('kitty');
const path = document.createElementNS(NS, 'path');
svg.appendChild(path);
const zs = [0, 1, 2].map(() => { const z = document.createElementNS(NS, 'path'); z.classList.add('kz'); svg.appendChild(z); return z; });

// ---- where it may walk: the right-hand margin outside the content column
let gut = { l: 0, r: 0, w: 0 }, scale = 1, narrow = false;
function measure() {
  const wrap = document.querySelector('.pg .wrap, .wrap');
  const vw = document.documentElement.clientWidth;
  let right = vw - 20;
  if (wrap) {
    const b = wrap.getBoundingClientRect(), cs = getComputedStyle(wrap);
    right = b.right - parseFloat(cs.paddingRight);
  }
  gut = { l: right, r: vw, w: vw - right };
  narrow = gut.w < 64;
  // the cat is about 15px wide walking; curled up it is about 30px across
  scale = narrow ? Math.max(0.42, Math.min(0.62, (gut.w - 4) / 30)) : 1;
}

// ---- state
const rand = (a, b) => a + Math.random() * (b - a);
const now = () => performance.now() / 1000;
let x = 0, y = 0, heading = Math.PI / 2;   // y is in page coordinates
let gait = 0, mode = 'enter', modeT = 0, clock = 0;
let behaviour = null, bT = 0, bDur = 0, bR = null, lastB = '', idleTime = 0;
let pose = basePose(), shown = 0, enterK = 0;
let lastScroll = -10, lastScrollY = scrollY, target = null, wanderSeed = Math.random() * 10;
let zT = 0, zIdx = 0, queue = [];

function newR() { return { side: Math.random() < 0.5 ? -1 : 1, a: Math.random() * 6, look: 0, i: Math.floor(Math.random() * 9) }; }
const noise = (t, s) => (Math.sin(t + s) * 0.6 + Math.sin(t * 2.3 + s * 1.7) * 0.3 + Math.sin(t * 0.37 + s * 3.1) * 0.4) / 1.3;

function restore() {
  try {
    const v = JSON.parse(sessionStorage.getItem(KEY) || 'null');
    if (v) { y = scrollY + v.sy * innerHeight; heading = v.h; mode = 'idle'; enterK = 1; pickIdle('sit'); return true; }
  } catch (e) {}
  return false;
}
function save() { try { sessionStorage.setItem(KEY, JSON.stringify({ sy: (y - scrollY) / innerHeight, h: heading })); } catch (e) {} }

function pickIdle(force) {
  let name = force;
  if (!name && queue.length) name = queue.shift();
  if (!name) {
    if (idleTime > rand(22, 38)) name = 'sleep';
    else {
      const opts = IDLE.filter((o) => o[0] !== lastB && !(narrow && (o[0] === 'spin' || o[0] === 'crouch')));
      let tot = opts.reduce((s, o) => s + o[3], 0), pick = Math.random() * tot;
      for (const o of opts) { pick -= o[3]; if (pick <= 0) { name = o[0]; break; } }
      name = name || 'sit';
      if (Math.random() < 0.3 && lastB !== 'sit') name = 'sit';
    }
  }
  const def = IDLE.find((o) => o[0] === name);
  behaviour = name; bT = 0; bR = newR(); lastB = name;
  bDur = name === 'sleep' ? Infinity : name === 'sit' ? rand(1.5, 3) : def ? rand(def[1], def[2]) : 3;
}

function gutterX(t) {
  const pad = narrow ? gut.w / 2 : 26;
  const span = Math.max(0, gut.w - 2 * pad);
  return gut.l + pad + (narrow ? 0 : span * (0.5 + 0.45 * noise(t * 0.18, wanderSeed)));
}

const ease = (cur, tgt, k, dt) => cur + (tgt - cur) * (1 - Math.exp(-k * dt));
function easePose(tgt, k, dt) {
  pose = blend(pose, tgt, 1 - Math.exp(-k * dt));
}
const angDiff = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));

const isHidden = () => off || document.body.classList.contains('sheet-open') || !!document.querySelector('.layer:not(.out)') || !!document.querySelector('[data-arrows]');

// ---- the loop
let raf = 0, last = 0, visible = false;
function frame(ts) {
  raf = 0;
  const t = ts / 1000;
  const dt = Math.min(0.05, last ? t - last : 0.016);
  last = t;
  step(dt);
  draw();
  schedule();
}
function schedule() {
  if (raf || demoManual || !visible) return;
  if (shown < 0.01 && isHidden()) return; // out of the way: rest until something changes
  if (mode === 'idle' && behaviour === 'sleep' && shown > 0.99) {
    setTimeout(() => { if (!raf) raf = requestAnimationFrame(frame); }, 70); // calmer while asleep
  } else raf = requestAnimationFrame(frame);
}

function step(dt) {
  clock += dt; modeT += dt;
  const sh = (innerHeight || 800);
  const scrolling = clock - lastScroll < 0.35;
  const wantY = scrollY + sh * 0.62;
  const minY = scrollY + 96 + 30 * scale, maxY = scrollY + sh - 50 * scale; // clear of the header
  const docMax = document.documentElement.scrollHeight - 30;

  if (mode === 'enter') {
    // a line slides in from the right edge, then draws itself into the cat
    if (modeT < dt * 1.5) { x = gutterX(clock); y = scrollY + sh * 0.55; heading = Math.PI / 2; }
    enterK = Math.min(1, Math.max(0, (modeT - 0.7) / 0.9));
    easePose(BEHAVIOURS.sit(modeT, bR || (bR = newR())), 6, dt);
    if (modeT > 1.8) { mode = 'idle'; pickIdle('look'); }
  } else if (scrolling || mode === 'wake' || (target && mode === 'walk')) {
    if (mode === 'idle') { mode = behaviour === 'sleep' ? 'wake' : 'walk'; modeT = 0; }
    if (mode === 'wake') {
      easePose(BEHAVIOURS.stretch(modeT, bR), 7, dt);
      if (modeT > 0.8) { mode = 'walk'; modeT = 0; }
    } else {
      const tx = target ? target[0] : gutterX(clock);
      const ty = target ? target[1] : wantY;
      const dx = tx - x, dy = Math.min(docMax, ty) - y, dist = Math.hypot(dx, dy);
      const run = dist > 320 * scale;
      const speed = (run ? 420 : Math.min(150, 50 + dist * 0.9)) * (0.85 + 0.15 * noise(clock * 0.7, 2)) * (narrow ? 0.8 : 1);
      if (dist > 3) {
        let want = Math.atan2(dy, dx);
        if (narrow) want = dy >= 0 ? Math.PI / 2 : -Math.PI / 2;
        heading += angDiff(heading, want) * Math.min(1, dt * (run ? 7 : 4.5));
        const mv = Math.min(dist, speed * dt);
        x += Math.cos(heading) * mv; y += Math.sin(heading) * mv;
        gait += (mv / (15 * scale)) * Math.PI;
        const r = bR || (bR = newR()); r.look = 0.6 * noise(clock * 0.9, 5);
        easePose(walk(clock, r, gait, run), 12, dt);
      } else if (!scrolling) {
        target = null; mode = 'idle'; idleTime = 0; pickIdle('sit');
      } else easePose(BEHAVIOURS.sit(clock, bR || newR()), 6, dt);
      if (!scrolling && !target && dist < 30) { mode = 'idle'; idleTime = 0; pickIdle('sit'); }
    }
    // never let it fall off screen while you scroll
    y = Math.min(Math.max(y, minY), maxY);
    if (!scrolling && !target && mode === 'walk' && modeT > 0.4) {
      // settle somewhere nearby to read with you
      const sy = scrollY + sh * rand(0.3, 0.8);
      target = [gutterX(clock + rand(0, 20)), sy];
    }
  } else {
    mode = 'idle';
    idleTime += dt; bT += dt;
    if (bT > bDur) pickIdle();
    const f = BEHAVIOURS[behaviour] || BEHAVIOURS.sit;
    if (behaviour === 'spin') { heading += bR.side * dt * 3.2; gait += dt * 9; }
    else if (behaviour === 'crouch' && bT > bDur - 0.35) { // little pounce
      x += Math.cos(heading) * dt * 90 * scale; y += Math.sin(heading) * dt * 90 * scale;
    } else {
      // face the text, or along the margin when it's narrow
      const face = narrow ? (Math.abs(angDiff(heading, Math.PI / 2)) < Math.PI / 2 ? Math.PI / 2 : -Math.PI / 2) : Math.PI + 0.35 * noise(clock * 0.05, 9);
      if (behaviour !== 'sleep') heading += angDiff(heading, face) * Math.min(1, dt * 1.2);
    }
    easePose(f(bT, bR, gait), behaviour === 'scratch' || behaviour === 'wash' ? 14 : 5, dt);
    y = Math.min(Math.max(y, minY), maxY);
  }

  // fade with sheets, the viewer, or the switch
  // on phones the margin is thin, so keep the cat lined up with it
  if (narrow && !(mode === 'idle' && behaviour === 'sleep')) {
    const v = Math.sin(heading) >= 0 ? Math.PI / 2 : -Math.PI / 2;
    heading += angDiff(heading, v) * Math.min(1, dt * 8);
  }
  // stay inside the margin, clear of the text
  const edge = narrow ? 8 * scale : 22;
  x = Math.min(Math.max(x, gut.l + edge), gut.r - edge);
  shown = ease(shown, isHidden() ? 0 : 1, 6, dt);

  // sleepy z's
  if (mode === 'idle' && behaviour === 'sleep' && bT > 2) {
    zT += dt;
    if (zT > 1.6) { zT = 0; zIdx = (zIdx + 1) % 3; zs[zIdx]._t = 0; }
  }
  zs.forEach((z) => { if (z._t != null) z._t += dt; });
}

function draw() {
  const sy = y - scrollY;
  const pts = shape(pose, x, sy, heading, scale);
  if (enterK < 1) {
    // from a straight line coming in from the right edge to the cat
    const n = pts.length / 2;
    const slide = Math.min(1, modeT / 0.7);
    const len = 70 * scale, x0 = gut.r + 6 - (gut.r + 6 - (x - len / 2)) * (1 - Math.pow(1 - slide, 3));
    const k = enterK * enterK * (3 - 2 * enterK);
    for (let i = 0; i < n; i++) {
      const lx = x0 + (i / (n - 1)) * len, ly = sy;
      pts[2 * i] = lx + (pts[2 * i] - lx) * k;
      pts[2 * i + 1] = ly + (pts[2 * i + 1] - ly) * k;
    }
  }
  path.setAttribute('d', toPath(pts));
  svg.style.opacity = shown.toFixed(3);
  svg.style.visibility = shown < 0.01 ? 'hidden' : 'visible';
  // z's float up from the head and fade
  zs.forEach((z) => {
    if (z._t == null || z._t > 3 || behaviour !== 'sleep') { z.setAttribute('d', ''); return; }
    const k = z._t / 3, s = (3 + 2 * k) * scale;
    const zx = x + 10 * scale + 6 * k * scale, zy = sy - 14 * scale - 18 * k * scale;
    z.setAttribute('d', `M${(zx - s / 2).toFixed(1)} ${(zy - s / 2).toFixed(1)}h${s.toFixed(1)}l${(-s).toFixed(1)} ${s.toFixed(1)}h${s.toFixed(1)}`);
    z.style.opacity = (k < 0.2 ? k / 0.2 : 1 - (k - 0.2) / 0.8).toFixed(2);
  });
}

// ---- still version for people who turn motion off: asleep in the margin, bottom right
function still() {
  measure();
  if (off) { svg.style.visibility = 'hidden'; return; }
  const p = BEHAVIOURS.sleep(0, { side: 1, a: 0 });
  path.setAttribute('d', toPath(shape(p, gut.l + gut.w / 2, innerHeight - 34 * scale, -Math.PI / 2, scale)));
  svg.style.opacity = '1'; svg.style.visibility = 'visible';
}

// ---- the switch in the footer
function wireSwitch() {
  document.querySelectorAll('[data-kitty-toggle]').forEach((b) => {
    b.hidden = false;
    const label = () => { b.textContent = off ? 'Bring the cat back' : 'Hide the cat'; b.setAttribute('aria-pressed', off ? 'true' : 'false'); };
    label();
    b.addEventListener('click', () => {
      off = !off;
      try { off ? localStorage.setItem(KEY, 'off') : localStorage.removeItem(KEY); } catch (e) {}
      label();
      if (calm.matches) still(); else { if (!off && shown < 0.05) { mode = 'enter'; modeT = 0; enterK = 0; } kick(); }
    });
  });
}

function kick() { visible = !document.hidden; if (calm.matches) return; schedule(); }
let demoManual = false;

function start() {
  if (document.querySelector('[data-kitty-off]')) return;
  document.body.appendChild(svg);
  wireSwitch();
  measure();
  addEventListener('resize', () => { measure(); if (calm.matches) still(); }, { passive: true });
  if (calm.matches) { still(); return; }
  x = gutterX(0); y = scrollY + innerHeight * 0.6;
  if (!restore()) { mode = 'enter'; modeT = 0; enterK = 0; }
  addEventListener('scroll', () => { lastScroll = clock; lastScrollY = scrollY; if (mode === 'idle') target = null; kick(); }, { passive: true });
  document.addEventListener('visibilitychange', kick);
  addEventListener('pagehide', save);
  // keep watching for sheets opening or closing, so it fades out of the way
  new MutationObserver(kick).observe(document.body, { childList: true, attributes: true, attributeFilter: ['class'] });
  kick();
  if (demo) {
    window.__kitty = {
      manual(on) { demoManual = on; },
      step(dt) { step(dt); draw(); },
      queue(list) { queue = list.slice(); if (mode === 'idle') pickIdle(); },
      play(name) { mode = 'idle'; pickIdle(name); },
      state() { return { mode, behaviour, x, y: y - scrollY, scale, narrow, gut }; },
      scrolled() { lastScroll = clock; if (mode === 'idle') target = null; },
    };
  }
}

const go = () => setTimeout(start, demo ? 0 : 900);
if (document.readyState === 'complete') go(); else addEventListener('load', go, { once: true });
