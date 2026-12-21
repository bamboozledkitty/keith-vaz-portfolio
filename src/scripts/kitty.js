// The live line cat. It walks the page's side margins as you scroll, seen from above. When you stop to
// read it turns side-on to sit, wash, play or nap. It crosses between lines through empty gaps only.
// It is never carried: scroll quickly and it is left behind, runs to catch up, and needs a breather.
// Decorative: it takes no clicks or taps, and its small canvas scrolls with the page.
import { Cat, TOP, sm, angDiff } from './cat-rig.js';
import { TOYS, zees } from './cat-toys.js';

const KEY = 'kitty', PI = Math.PI, DOWN = PI / 2, UP = -PI / 2, SIDE = .07;
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const demo = import.meta.env.DEV && /[?&]kittydemo\b/.test(location.search); // for testing on this computer only: left out of the published site
let off = false;
try { off = localStorage.getItem(KEY) === 'off'; } catch (e) {}

const canvas = (cls) => { const c = document.createElement('canvas'); c.className = 'kitty ' + cls; c.setAttribute('aria-hidden', 'true'); return c; };
const colour = canvas('kf'), lines = canvas('kl'), spare = document.createElement('canvas');
const F = colour.getContext('2d'), L = lines.getContext('2d'), S2 = spare.getContext('2d');
// a light line blended by difference: it reads dark on the page, and light if a browser forces dark mode
const INK = '#E4E0E2';

// ---- the page: both margins, the column between them, a steady screen height
let vw = 0, vh = 0, docH = 0, colL = 0, colR = 0, K = 1, narrow = false, BOX = 0, dpr = 1;
const M = { L: { l: 0, r: 0 }, R: { l: 0, r: 0 } };
function measure() {
  const wrap = document.querySelector('.pg .wrap, .wrap');
  vw = document.documentElement.clientWidth; colL = 20; colR = vw - 20;
  if (wrap) { const b = wrap.getBoundingClientRect(), cs = getComputedStyle(wrap); colL = b.left + parseFloat(cs.paddingLeft); colR = b.right - parseFloat(cs.paddingRight); }
  M.L = { l: 0, r: colL }; M.R = { l: colR, r: vw };
  const mw = Math.min(colL, vw - colR);
  narrow = mw < 96; // too thin for a side view: it sits in gaps between lines instead
  K = narrow ? Math.max(.56, Math.min(.8, (mw - 2) / 30)) : Math.min(.86, (mw - 8) / 152);
  BOX = Math.ceil(236 * K); dpr = Math.min(2, window.devicePixelRatio || 1);
  for (const c of [colour, lines, spare]) { const px = Math.round(BOX * dpr); if (c.width === px) continue; c.width = c.height = px; c.style.width = c.style.height = BOX + 'px'; }
  docH = document.documentElement.scrollHeight;
  // the iPhone address bar changes the height as you scroll: ignore small growth
  const h = innerHeight, zoomed = window.visualViewport && Math.abs(visualViewport.scale - 1) > .01;
  if (!vh || (!zoomed && (Math.abs(h - vh) > 150 || h < vh))) vh = h;
}
const scrollPos = () => Math.min(Math.max(scrollY, 0), Math.max(0, docH - innerHeight)); // ignore rubber-banding
const rand = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const midX = (sd = side) => (M[sd].l + M[sd].r) / 2;

// ---- where things are on the page, so it can stay out of their way
function things(rules) {
  const out = [], sy = scrollY, rg = document.createRange();
  document.querySelectorAll('.pg *').forEach((el) => {
    const leaf = /^(IMG|VIDEO|BUTTON|INPUT|CANVAS|svg)$/.test(el.tagName), words = !leaf && [...el.childNodes].filter((n) => n.nodeType === 3 && n.data.trim());
    if (!leaf && !words.length && !rules) return;
    const r = el.getBoundingClientRect(); if (!r.width || r.bottom < -80 || r.top > vh + 80) return;
    if (rules) { const cs = getComputedStyle(el); if (parseFloat(cs.borderTopWidth)) out.push([r.left, r.top + sy, r.right, r.top + sy]); if (parseFloat(cs.borderBottomWidth)) out.push([r.left, r.bottom + sy - 1, r.right, r.bottom + sy]); }
    if (!r.height) return;
    if (leaf) out.push([r.left, r.top + sy, r.right, r.bottom + sy]);
    else words.forEach((n) => { rg.selectNodeContents(n); for (const q of rg.getClientRects()) out.push([q.left, q.top + sy, q.right, q.bottom + sy]); });
  });
  return out;
}
// empty gaps between x0 and x1, tall enough to stand in. The floor is the top of whatever comes next
function gaps(x0, x1, lo = .14, hi = .94) {
  const sy = scrollPos(), need = 82 * K, out = []; let y = -1e9;
  for (const [, t, , b] of things(true).filter((r) => r[2] > x0 && r[0] < x1).sort((a, b) => a[1] - b[1])) { if (t - y > need) out.push(t - 1); y = Math.max(y, b); }
  if (y > 0 && docH - y > need + 6) out.push(y + need + 4);
  return out.filter((f) => f - need > sy + vh * .02 && f > sy + vh * lo && f < sy + vh * hi);
}

// ---- state. (X, Y) is the ground under the cat's middle, in page coordinates
const cat = new Cat('stand');
let X = 0, Y = 0, side = 'R', mode = 'rest', route = [], clock = 0, lastScrollT = -10, lastSy = 0, then = null;
let face = PI, pitch = SIDE, act = null, toy = null, last = '', awake = 0, nextCross = 0, tired = 0, lost = 0, wander = Math.random() * 9;
let size = 1, shown = 0, hidden = false, hidT = 0, pivot = false, skip = 0, drawn = '';
const WALK = 70, BRISK = 125, JOG = 215, RUN = 380, PACE = [WALK, BRISK, JOG, RUN]; // its four speeds, in its own units
const PUFFED = .5; // how much running it takes before it has to stop and pant
let gear = 0, gearT = 0, hurry = 0;
// the slowest of the four that will do. It holds each one for a moment, so it never flickers between two
function pace(v, dt) { gearT += dt; let n = PACE.findIndex((p) => v <= p * 1.06); if (n < 0) n = 3; if (n < gear && v > PACE[gear - 1] * .86) n = gear; if (n !== gear && gearT > (n > gear ? .25 : .5)) { gear += Math.sign(n - gear); gearT = 0; } return PACE[gear]; }

const isHidden = () => off || document.body.classList.contains('sheet-open') || !!document.querySelector('.layer:not(.out)') || !!document.querySelector('[data-arrows]');
const onScreen = (pad = 0) => { const sy = scrollPos(); return Y > sy - 40 * K - pad && Y - 80 * K < sy + vh + pad; };

// ---- resting: side-on, with something to do
const DUR = { sit: [2.5, 5], groom: [4.5, 8], stretch: [2.4, 2.8], pant: [2.6, 3.4], sleep: [999, 999] };
const here = () => { side = X > vw / 2 ? 'R' : 'L'; };
function rest(yaw, p = SIDE) { here(); mode = 'rest'; route = []; cat.spring = 0; face = yaw; pitch = p; act = null; pivot = false; hurry = 0; begin(tired > PUFFED ? 'pant' : 'sit'); }
function begin(name) {
  act = { name, t: 0, dur: rand(...(DUR[name] || [1, 1])) }; last = name; toy = null; cat.extra = null; cat.snap = 1; cat.air = 0;
  if (name === 'pant') act.dur = 1.6 + 3 * tired; // the further it ran, the longer it takes
  if (TOYS[name]) { toy = TOYS[name](); act.dur = toy.dur; }
}
// is there room in front of it for a toy?
function room(u, h = 80) {
  if (pitch > .15) return false;
  const d = Math.cos(face) > 0 ? 1 : -1, x1 = X + d * u * K;
  if (x1 < 2 || x1 > vw - 2) return false;
  if (!narrow) return M[side].r - M[side].l > (u + 62) * K;
  const a = Math.min(X, x1), b = Math.max(X, x1); return !things().some((r) => r[2] > a && r[0] < b && r[3] > Y - h * K && r[1] < Y - 1);
}
// the toys come round in a shuffled cycle: each one gets its turn before any comes back, even from page to page
let bag = [], recent = [], NEXT = '', queued = '', carried = ''; try { bag = JSON.parse(sessionStorage.getItem(KEY + '-toys')) || []; } catch (e) {}
const STALKS = new Set(['pounce', 'mouse', 'laser', 'paper', 'ladybird']);
// how high each toy, or the jump it causes, can reach. Between two lines of text it only plays the ones that fit
const TALL = { balloon: 150, feather: 116, cursor: 116, plane: 116, leaf: 116, fly: 116, butterfly: 116, firefly: 104, mug: 104, blocks: 104, toggle: 104, jack: 104, toaster: 104, bubbles: 100, bee: 100 };
const fits = (n) => !!TOYS[n] && room(n === 'bake' ? 94 : STALKS.has(n) ? 104 : 86, TALL[n]);
function nextToy() {
  if (!room(86)) return '';
  const next = (n) => !recent.includes(n) && fits(n), hit = bag.find(next); if (hit) return hit;
  // nothing left that fits here: the ones still waiting keep their place, and the rest go round again behind them
  const more = Object.keys(TOYS).filter((n) => n !== 'roll' && !bag.includes(n)); for (let i = more.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [more[i], more[j]] = [more[j], more[i]]; }
  bag = bag.filter((n) => n !== 'roll').concat(more);
  return bag.find(next) || '';
}
function nextAct() {
  if (awake > 55 && last !== 'sleep') return begin('sleep');
  const front = pitch > .15, q = queued; queued = '';
  if (q && fits(q)) { carried = q; return begin(q); } // it caught up with the thing, so it plays some more
  const all = [['sit', 2], ['groom', front ? 0 : 2.5], ['stretch', front ? 0 : 1], ['toy', TOYS[last] ? 4 : 9], ['cross', clock > nextCross ? 2.5 : 0], ['stroll', narrow ? .5 : 1.2]]
    .filter(([n, w]) => w && n !== last && (n !== 'toy' || (NEXT = nextToy())));
  let k = Math.random() * all.reduce((a, o) => a + o[1], 0), name = 'sit';
  for (const o of all) { k -= o[1]; if (k <= 0) { name = o[0]; break; } }
  if (name === 'cross') { if (!cross()) begin('sit'); return; }
  if (name === 'stroll') return settle(true);
  if (name === 'toy') { name = NEXT; bag.splice(bag.indexOf(name), 1); recent = [...recent, name].slice(-5); carried = ''; try { sessionStorage.setItem(KEY + '-toys', JSON.stringify(bag)); } catch (e) {} }
  begin(name);
}
function stepRest(dt) {
  cat.speed = Math.max(0, cat.speed - 700 * dt); drift(dt); cat.face(face);
  if (!narrow) { // nudge it so its tail, its nose and any toy stay inside the margin
    const d = Math.cos(face) > 0 ? 1 : -1, m = M[side], a = m.l + (d > 0 ? 70 : toy ? 92 : 62) * K, b = m.r - (d > 0 ? (toy ? 92 : 62) : 70) * K, t = a > b ? (a + b) / 2 : clamp(X, a, b); X += clamp(t - X, -50 * dt, 50 * dt);
  } cat.pitchT = pitch;
  if (narrow && pitch > .15 && Math.abs(angDiff(cat.yaw, face)) > 1) { if (cat.name !== 'sit') cat.do('sit'); } // in a thin margin it turns round sitting down
  if (Math.abs(angDiff(cat.yaw, face)) > .5 || cat.speed > 30) return;
  act.t += dt; awake += dt; if (act.name !== 'pant') tired = Math.max(0, tired - .06 * dt);
  if (act.name === 'pant') { cat.pant = Math.min(.45 + .55 * tired, cat.pant + dt * 4); if (act.t > 1.3 && cat.name !== 'sit') cat.do('sit'); if (act.t > act.dur) { tired = 0; begin('sit'); } return; }
  cat.pant = Math.max(0, cat.pant - dt * .5);
  if (toy) { toy.step(cat, dt); if (toy.move) X += Math.cos(cat.yaw) * toy.move * K;
    if (toy.chase) { const p = toy.chase, low = toy.low; toy.chase = null; if (cross(p, low && act.name !== carried ? act.name : '')) return; if (toy.miss) toy.miss(); } // it got away: after it, if there is a clear path
    if (toy.end) act.t = act.dur + 1; } else if (cat.name !== act.name) cat.do(DUR[act.name] ? act.name : 'sit');
  if (act.t > act.dur) nextAct();
}

// ---- walking: straight up and down the margins, straight across through gaps
function go(legs, after) { if (toy && !toy.keep) toy = null; act = null; cat.spring = 0; cat.extra = null; cat.snap = 1; cat.air = 0; mode = 'go'; route = legs; then = after; pivot = false; }
function drift(dt) { // forward movement follows the way its body points, so the paws never slide
  const v = cat.speed * K * dt, c = Math.cos(cat.yaw), s = Math.sin(cat.yaw); X += c * v; Y += s * Math.sin(cat.pitch) * v;
}
// crossing the page it changes its mind as it goes: a walk, a playful jog, springy bounds or a short sprint
const MOODS = [['walk', BRISK, 2.2, 1.2, 2.2], ['jog', JOG, 3, 1, 2], ['spring', 205, 3, 1.3, 2.6], ['sprint', RUN, 1.6, .7, 1.1]]; // name, speed, how often, shortest and longest spell
function mood(g, d, dt) {
  if (d < 110) { cat.spring = 0; return g.mood ? Math.min(g.mood[1], BRISK) : g.v || BRISK; } // it always walks the last steps
  if (!g.mood || (g.moodT -= dt) <= 0) {
    const all = MOODS.filter((m) => m !== g.mood && !(g.chase && m[0] === 'walk') && !(m[0] === 'sprint' && d < 420)); let k = Math.random() * all.reduce((a, m) => a + m[2], 0);
    g.mood = all[0]; for (const m of all) { k -= m[2]; if (k <= 0) { g.mood = m; break; } } g.moodT = rand(g.mood[3], g.mood[4]);
  }
  cat.spring = g.mood[0] === 'spring' && Math.abs(Math.cos(cat.yaw)) > .95 ? 1 : 0; return g.mood[1];
}
function stepGo(dt) {
  const g = route[0]; if (!g) { const f = then; then = null; f ? f() : settle(); return; }
  if (mode === 'go' && g.follow) { g.y = followY(); g.x = midX(); }
  const tx = g.h ? g.x : clamp(g.x + (narrow ? 0 : 16 * Math.sin(clock * .5 + wander)), 16 * K, vw - 16 * K), dx = tx - X, dy = g.y - Y, d = Math.abs(g.h ? dx : dy) / K;
  const want = g.h ? (dx > 0 ? 0 : PI) : dy > 0 ? DOWN : UP, off0 = Math.abs(angDiff(cat.yaw, want));
  cat.pant = Math.max(0, cat.pant - dt * .6);
  if (d < 4 || (g.sign && off0 < .6 && Math.sign(g.h ? dx : dy) !== g.sign && !g.follow)) { if (!g.follow) route.shift(); if (g.follow) { cat.speed = Math.max(0, cat.speed - 500 * dt); drift(dt); } return; }
  g.sign = Math.sign(g.h ? dx : dy);
  if (!g.h && narrow && Math.abs(dx) > 5 && cat.pitch < .5 && Math.abs(Math.cos(cat.yaw)) > .8) { // small steps back into the margin before it turns
    cat.pitchT = SIDE; if (cat.name !== 'stand') cat.do('stand'); cat.speed += (34 - cat.speed) * Math.min(1, dt * 8); X += clamp(dx, -95 * dt, 95 * dt); return;
  }
  // in a thin margin it turns round sitting down, so it stays out of the words
  if (!g.h && narrow && off0 > 2.2 && !pivot) pivot = true;
  if (pivot) {
    cat.speed = Math.max(0, cat.speed - 900 * dt); drift(dt); cat.pitchT = .5; if (cat.name !== 'sit') cat.do('sit');
    if (cat.speed < 8) turn(want); if (off0 < .7 || g.h) pivot = false; X += clamp(tx - X, -40 * dt, 40 * dt); return;
  }
  if (cat.name !== 'stand') cat.do('stand');
  if (!cat.ready || (cat.t < .16 && cat.speed < 5)) { cat.speed = Math.max(0, cat.speed - 500 * dt); return; }
  turn(want); cat.pitchT = g.h ? SIDE : TOP;
  const last1 = route.length < 2, away = Math.abs(g.h ? dy : dx);
  const roam = g.h && g.play; if (!roam) cat.spring = 0;
  let v = Math.min(roam ? mood(g, d, dt) : pace(g.follow ? 50 + (d - 40) * .62 : g.v || BRISK, dt), (last1 ? 26 : 70) + d * 1.7);
  v *= off0 > 1 ? .3 : off0 > .5 ? .65 : 1; if (!g.h && narrow && (away > 8 || Math.abs(angDiff(cat.chain[3], want)) > .4)) v = Math.min(v, 22);
  cat.speed += clamp(v - cat.speed, -900 * dt, 430 * dt); drift(dt);
  if (g.h) Y += clamp(dy, -70 * dt, 70 * dt); else X += clamp(dx, -(narrow ? 75 : 45) * dt, (narrow ? 75 : 45) * dt);
  tired = clamp(tired + dt * (cat.speed > 280 ? .22 : cat.speed > 170 ? .03 : -.06), 0, 1); // only running wears it out
}
// when it turns right round, its head swings past the page, never off the screen
function turn(want) { const cur = cat.yaw, away = Math.abs(angDiff(cur, want)) > 2.2; cat.face(want, away ? (Math.sin(cur) > 0 ? 1 : -1) * (X > vw / 2 ? 1 : -1) : 0); }
const followY = () => clamp(scrollPos() + vh * .6, 90 * K, docH - 60 * K);

// ---- deciding where to go
function follow() { here(); if (cat.name === 'sleep') awake = 0; awake = Math.min(awake, 20); go([{ follow: true, y: followY(), x: midX() }]); }
function settle(stroll) {
  here();
  const sy = scrollPos(), dn = Math.sin(cat.yaw) >= 0 ? 1 : -1, inward = side === 'R' ? PI : 0;
  if (!stroll && clock > nextCross && tired < .4 && Math.random() < .35 && cross()) return;
  if (narrow) {
    const w = 64 * K, x = side === 'R' ? vw - 60 * K - 2 : 60 * K + 2, fl = gaps(side === 'R' ? x - w : 0, side === 'R' ? vw : x + w).filter((f) => !stroll || Math.abs(f - Y) > 20);
    if (fl.length) { const y = fl.reduce((a, b) => (Math.abs(b - Y) < Math.abs(a - Y) ? b : a)); return go([{ y, x: midX(), v: hurry || BRISK }, { h: true, y, x, v: WALK }], () => rest(inward)); }
    const y = clamp(Y + dn * rand(10, 60), sy + vh * .3, sy + vh * .85); return go([{ y, x: midX(), v: hurry || BRISK }], () => rest(DOWN, .2));
  }
  const y = clamp(Y + (stroll ? (Math.random() < .5 ? -1 : 1) * rand(90, 220) : dn * rand(20, 70)), sy + vh * .32, sy + vh * .84), yaw = Math.random() < .75 ? inward : PI - inward;
  const d = Math.cos(yaw) > 0 ? 1 : -1, m = M[side], spareW = Math.max(0, m.r - m.l - 146 * K) / 2, x = midX() - d * 12 * K + rand(-1, 1) * spareW * .5;
  go([{ y, x, v: hurry || (stroll ? WALK : BRISK) }], () => { rest(yaw); });
}
function cross(prey, again) {
  const a = colL - 6, b = colR + 6, fl = gaps(a, b, .16, .9); if (!fl.length) return false;
  const y = fl.reduce((p, q) => (Math.abs(q - Y) < Math.abs(p - Y) ? q : p)), to = side === 'R' ? 'L' : 'R', d = to === 'R' ? 1 : -1, chase = prey || Math.random() < .55;
  const x = narrow ? (to === 'R' ? vw - 64 * K : 64 * K) : midX(to) - d * 12 * K;
  if (prey && Math.abs(y - Y) > vh * .45) return false;
  nextCross = clock + rand(16, 34); last = 'cross';
  go([{ y, x: midX(), v: prey ? JOG : BRISK }, { h: true, y, x, v: BRISK, chase, play: true }], () => { side = to; if (toy) toy.done = true; const t = toy; rest(d > 0 ? 0 : PI); if (narrow) face = d > 0 ? PI : 0; toy = t && t.done ? t : toy; if (again && Math.random() < .6) queued = again; });
  return true;
}

function step(dt) {
  clock += dt; const sy = scrollPos(), moved = Math.abs(sy - lastSy) > .5; lastSy = sy;
  if (moved) lastScrollT = clock;
  const quiet = clock - lastScrollT, scrolling = quiet < .25, across = mode === 'go' && route.some((g) => g.h) && Math.abs(X - midX()) > 30;
  if ((hidT -= dt) <= 0) { hidden = isHidden(); hidT = .15; }
  shown += ((hidden ? 0 : 1) - shown) * (1 - Math.exp(-dt * 7)); if (hidden) return;
  // left behind: it keeps running. Once you stop, it comes in from the edge it would have reached
  const seen = onScreen(); lost = seen ? 0 : lost + dt;
  if (!seen && lost > .25) {
    if (mode === 'rest' && toy) begin('sit'); // whatever it was playing with stays behind
    if (quiet > .45) {
      const up = Y < sy; side = X > vw / 2 ? 'R' : 'L'; X = midX(); const edge = up ? sy - 45 * K : sy + vh + 84 * K;
      // how far behind it was left decides it: a little out of sight and it jogs back, a long way and it runs in out of breath
      const gap = Math.max(0, up ? edge - Y : Y - edge) / K; tired = clamp(tired + gap / 2000, 0, 1); hurry = tired > PUFFED ? RUN : JOG;
      if (up ? Y < edge : Y > edge) Y = edge;
      if (cat.name !== 'stand') { cat.base = cat.name = 'stand'; cat.queue = []; }
      const w = up ? DOWN : UP; cat.yaw = cat.yawT = w; cat.chain.fill(w); cat.pitch = cat.pitchT = TOP; cat.speed = hurry * .85; gear = hurry === RUN ? 3 : 2; lost = -1.5; settle(false);
    }
  }
  const rel = (Y - sy) / vh, follows = mode === 'go' && route[0] && route[0].follow;
  if (across && !seen) route.length && (route[route.length - 1].v = RUN);
  if (!follows && !across && lost <= 0 && ((scrolling && (rel < .34 || rel > .86)) || (mode === 'rest' && (rel < .1 || rel > 1.02)))) follow();
  else if (follows && quiet > .3 && seen) settle();
  if (toy && toy.done) { toy.step(cat, dt); if (toy.over) toy = null; }
  if (mode === 'rest') stepRest(dt); else { const g = route[0]; if (g && g.chase && !toy && Math.abs(angDiff(cat.yaw, Math.sign(g.x - X) > 0 ? 0 : PI)) < .3) toy = TOYS.roll(typeof g.chase === 'function' ? g.chase : undefined); if (toy && toy.room === 0 && !toy.done) toy.step(cat, dt); stepGo(dt); }
  size += ((narrow && mode === 'rest' && pitch > .15 ? .8 : 1) - size) * (1 - Math.exp(-dt * 4)); // facing you in a thin margin it sits a little smaller
  cat.update(dt);
}

// ---- drawing
function draw() {
  if (intro) return;
  const vis = shown > .01 && (calm.matches || onScreen(60));
  const st = vis ? shown.toFixed(2) : 'no'; if (st !== drawn) { for (const c of [lines, colour]) { c.style.display = vis ? 'block' : 'none'; c.style.visibility = vis ? 'visible' : 'hidden'; c.style.opacity = vis ? st : 0; } drawn = st; }
  if (!vis) return;
  const left = clamp(Math.round(X - BOX / 2), 0, Math.max(0, vw - BOX)), top = clamp(Math.round(Y - BOX * .6), 0, Math.max(0, docH - BOX)), cx = X - left, cy = Y - top;
  L.setTransform(dpr, 0, 0, dpr, 0, 0); L.clearRect(0, 0, BOX, BOX); L.globalAlpha = 1;
  cat.draw(L, K * size, cx, cy, INK, S2);
  const t = `translate(${left}px,${top}px)`; lines.style.transform = colour.style.transform = t;
  const showToy = toy && toy.a > .01;
  if (showToy || F._used) { F.setTransform(1, 0, 0, 1, 0, 0); F.clearRect(0, 0, colour.width, colour.height); F._used = showToy; }
  const asleep = cat.name === 'sleep' && cat.ready && pitch < .15;
  if (showToy || asleep) {
    const d = Math.cos(cat.yaw) >= 0 ? 1 : -1;
    for (const c of [L, F]) { c.save(); c.setTransform(dpr * K * d, 0, 0, dpr * K, dpr * (cx - 66 * K * d), dpr * (cy - 100 * K)); c._a = showToy ? toy.a : 1; c._w = 1.25 / K; c.strokeStyle = INK; c.lineCap = c.lineJoin = 'round'; }
    if (showToy) toy.draw(L, F);
    if (asleep) { if (d < 0) { L.translate(200, 0); L.scale(-1, 1); L.translate(-8, 0); } zees(L, cat.t); }
    L.restore(); F.restore(); L.globalAlpha = F.globalAlpha = 1;
  }
}

// ---- the way in: a light line drifts in from the left of the screen, loops once,
// lands on the tip of the tail and traces the cat's outline from there. Then it gets on with its day
let intro = null, fx = null;
const FLY = 2.5, SKETCH = 2;
function sketch() {
  hidden = isHidden(); if (hidden || !onScreen()) return;
  cat.flick = cat.glance = 99; for (let i = 0; i < 90; i++) cat.update(1 / 60); cat.ready && (cat.t = 0);
  shown = 1; drawn = ''; draw();
  const W = lines.width, H = lines.height, img = L.getImageData(0, 0, W, H), a = img.data, ink = [];
  let mx = 0, my = 0;
  for (let i = 0; i < W * H; i++) if (a[i * 4 + 3]) { ink.push(i); mx += i % W; my += (i / W) | 0; }
  if (ink.length < 20) return;
  mx /= ink.length; my /= ink.length;
  // the line lands on the point furthest out (a tail tip or an ear) and follows the outline from there
  let s = ink[0], far = -1;
  for (const i of ink) { const dx = (i % W) - mx, dy = ((i / W) | 0) - my, f = dx * dx + dy * dy; if (f > far) { far = f; s = i; } }
  const d = new Float32Array(W * H).fill(-1), q = new Int32Array(ink.length); let h = 0, t = 0, top = 0;
  d[s] = 0; q[t++] = s;
  while (h < t) {
    const i = q[h++], x = i % W, y = (i / W) | 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const nx = x + dx, ny = y + dy; if ((!dx && !dy) || nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
      const j = ny * W + nx; if (!a[j * 4 + 3] || d[j] >= 0) continue;
      d[j] = d[i] + (dx && dy ? 1.41 : 1); if (d[j] > top) top = d[j]; q[t++] = j;
    }
  }
  const base = new Uint8ClampedArray(ink.length); ink.forEach((i, n) => { base[n] = a[i * 4 + 3]; });
  intro = { img, ink, base, d, top, t: 0, k: 1, sx: (s % W) / dpr, sy: ((s / W) | 0) / dpr };
  flight();
  paintSketch(0);
}
// the flight path, measured from the landing point so it follows the cat if the page scrolls
function flight() {
  const r = lines.getBoundingClientRect(), ex = r.left + intro.sx, ey = r.top + intro.sy, small = vw < 600;
  const c = canvas('kl'); c.style.position = 'fixed'; c.style.visibility = 'visible'; c.width = Math.round(vw * dpr); c.height = Math.round(innerHeight * dpr); c.style.width = vw + 'px'; c.style.height = innerHeight + 'px';
  document.body.append(c);
  // it drifts in from the left edge at about the cat's height, then glides right to land
  const sx = -ex - 40, R = small ? 16 : 26, lift = small ? 26 : 44;
  const B = [[sx, -lift * .6], [sx * .62, -lift * 1.5], [sx * .28, lift * .7], [0, 0]];
  const pts = [], len = [0];
  for (let k = 0; k <= 260; k++) {
    const u = k / 260, v = 1 - u, b = [v * v * v, 3 * v * v * u, 3 * v * u * u, u * u * u];
    let x = 0, y = 0; for (let j = 0; j < 4; j++) { x += B[j][0] * b[j]; y += B[j][1] * b[j]; }
    // one soft loop part way along, added on top of the swoop so it stays one fluid stroke
    const w = clamp((u - .5) / .26, 0, 1), th = 2 * PI * (w * w * (3 - 2 * w)), fade = Math.sin(PI * w);
    x += R * Math.sin(th) * (.6 + .4 * fade); y += -R * (1 - Math.cos(th)) * (.6 + .4 * fade);
    // and a gentle sway, like something carried on air, that settles as it lands
    const sway = Math.sin(u * 9) * 7 * (1 - u) * (1 - u); x += sway * .4; y += sway;
    pts.push([x, y]);
  }
  for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  // friction: it drags through the bends and flows on the open stretches, so the speed keeps changing like a real flick of a pen
  const bend = pts.map((p, i) => { if (!i || i === pts.length - 1) return 0; const a = Math.atan2(p[1] - pts[i - 1][1], p[0] - pts[i - 1][0]), b = Math.atan2(pts[i + 1][1] - p[1], pts[i + 1][0] - p[0]); return Math.abs(angDiff(a, b)) / Math.max(.5, len[i] - len[i - 1]); });
  const tm = [0]; for (let i = 1; i < pts.length; i++) { let c = 0, n = 0; for (let j = Math.max(1, i - 6); j <= Math.min(pts.length - 2, i + 6); j++) { c += bend[j]; n++; } tm.push(tm[i - 1] + (len[i] - len[i - 1]) * (1 + 26 * c / Math.max(1, n))); }
  fx = { c, x: c.getContext('2d'), pts, len, tm, total: len[len.length - 1], trail: small ? 120 : 200 };
}
function alongTime(e) { // how far along the path the head is, once the bends have slowed it
  const { tm, len } = fx, T = e * tm[tm.length - 1]; let lo = 1, hi = tm.length - 1;
  while (lo < hi) { const m = (lo + hi) >> 1; if (tm[m] < T) lo = m + 1; else hi = m; }
  const k = (T - tm[lo - 1]) / Math.max(1e-6, tm[lo] - tm[lo - 1]); return len[lo - 1] + clamp(k, 0, 1) * (len[lo] - len[lo - 1]);
}
function paintFx(dt) {
  if (!fx) return;
  const { x, pts, len, total, trail } = fx, r = lines.getBoundingClientRect(), ex = r.left + (intro ? intro.sx : fx.ex), ey = r.top + (intro ? intro.sy : fx.ey);
  if (intro) { fx.ex = intro.sx; fx.ey = intro.sy; }
  x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, fx.c.width, fx.c.height); x.setTransform(dpr, 0, 0, dpr, 0, 0);
  x.strokeStyle = x.fillStyle = INK; x.lineCap = 'round';
  const t = intro ? intro.t : FLY + SKETCH, u = clamp(t / FLY, 0, 1), e = .4 * (1 - Math.cos(PI * u)) / 2 + .6 * (1 - Math.pow(1 - u, 2.6)), head = alongTime(e); // glides in, then slows as if against air
  const tail = head - trail * (1 - clamp((t - FLY) / .5, 0, 1)); // after landing the trail runs into the cat
  if (head - tail > .5) {
    for (let i = 1; i < pts.length; i++) {
      if (len[i] < tail || len[i - 1] > head) continue;
      const f = clamp((len[i] - tail) / trail, 0, 1);
      x.globalAlpha = .08 + .5 * f; x.lineWidth = .25 + .85 * f; // a light, thin thread
      x.beginPath(); x.moveTo(ex + pts[i - 1][0], ey + pts[i - 1][1]); x.lineTo(ex + pts[i][0], ey + pts[i][1]); x.stroke();
    }
    if (u < 1) { let i = 1; while (i < pts.length - 1 && len[i] < head) i++;
      const hx = ex + pts[i][0], hy = ey + pts[i][1];
      const glow = 1 + .25 * Math.sin(t * 11);
      for (const [rr, aa] of [[6, .05], [4, .1], [2.4, .22]]) { x.globalAlpha = aa; x.beginPath(); x.arc(hx, hy, rr * glow, 0, 2 * PI); x.fill(); }
      x.globalAlpha = .7; x.beginPath(); x.arc(hx, hy, 1.2, 0, 2 * PI); x.fill();
    }
  }
  x.globalAlpha = 1;
  if (!intro) endFx();
}
function endFx() { if (fx) fx.c.remove(); fx = null; }
function paintSketch(dt) {
  const { img, ink, base, d, top } = intro, a = img.data, u = clamp((intro.t - FLY) / SKETCH, 0, 1);
  const e = .45 * (u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2) + .55 * (1 - Math.pow(1 - u, 2.4)), pen = u > 0 ? e * (top + 4) : -9, late = clamp((u - .82) / .18, 0, 1);
  // anything the line never reaches (a small separate mark) settles in as it finishes
  for (let n = 0; n < ink.length; n++) { const i = ink[n], v = d[i]; a[i * 4 + 3] = base[n] * (v < 0 ? late : clamp((pen - v) / 3, 0, 1)); }
  L.setTransform(1, 0, 0, 1, 0, 0); L.putImageData(img, 0, 0);
  paintFx(dt);
  if (u >= 1) {
    intro = null; drawn = ''; draw();
  }
}

// ---- the loop
let raf = 0, prev = 0, manual = false;
function frame(ts) {
  raf = 0; let dt = Math.min(.1, prev ? ts / 1000 - prev : .016);
  // sitting still or asleep needs fewer frames
  const lazy = mode === 'rest' && !toy && cat.ready && cat.t > 2.5 && shown > .99 ? (act && act.name === 'sleep' ? .06 : act && act.name === 'sit' ? .03 : 0) : 0;
  if (intro && isHidden()) { intro = null; endFx(); drawn = ''; } // hidden mid-entrance: stop and let it fade as usual
  if (intro) { const h = dt * intro.k; intro.t += h; prev = ts / 1000; paintSketch(h); schedule(); return; }
  if (dt < lazy && !fx) { schedule(); return; }
  prev = ts / 1000; const all = dt; while (dt > .001) { const h = Math.min(dt, 1 / 30); step(h); dt -= h; } draw(); paintFx(all); schedule();
}
function schedule() {
  if (raf || manual || document.hidden) return;
  if (shown < .01 && (hidden = isHidden())) { draw(); return; } // out of the way: rest until something changes
  raf = requestAnimationFrame(frame);
}
function kick() { if (calm.matches) return; hidT = 0; if (!raf) prev = 0; schedule(); }

function place(yaw, p, pose) { cat.base = cat.name = pose; cat.queue = []; cat.yaw = cat.yawT = yaw; cat.dyaw = 0; cat.chain.fill(yaw); cat.pitch = cat.pitchT = p; cat.dpitch = 0; cat.speed = 0; }
// for people who turn motion off: one still drawing of it asleep in the margin
let placed = false;
function still(move = true) {
  intro = null; endFx();
  measure(); hidden = isHidden(); if (hidden) { shown = 0; drawn = ''; draw(); return; }
  if (move || !placed) { side = 'R'; X = midX(); Y = scrollPos() + vh - 24; placed = true; }
  toy = null; cat.extra = null; cat.air = 0; cat.pant = 0; cat.flick = cat.glance = 99;
  size = narrow ? .8 : 1; place(narrow ? DOWN : PI, narrow ? .25 : SIDE, 'sleep'); pitch = cat.pitch; for (let i = 0; i < 90; i++) cat.update(1 / 60); cat.ready && (cat.t = 0); shown = 1; drawn = ''; draw();
}
let labels = [];
// the choice can change in another tab, or on a page you then come back from
function sync() { try { off = localStorage.getItem(KEY) === 'off'; } catch (e) {} labels.forEach((f) => f()); calm.matches ? still(false) : kick(); }
function wireSwitch() {
  document.querySelectorAll('[data-kitty-toggle]').forEach((b) => {
    b.hidden = false;
    const label = () => { b.textContent = off ? 'Bring the cat back' : 'Hide the cat'; };
    label(); labels.push(label);
    b.addEventListener('click', () => { off = !off; try { off ? localStorage.setItem(KEY, 'off') : localStorage.removeItem(KEY); } catch (e) {} labels.forEach((f) => f()); calm.matches ? still() : kick(); });
  });
}
function save() { try { sessionStorage.setItem(KEY, JSON.stringify({ y: (Y - scrollPos()) / vh, side })); } catch (e) {} }
function restore() {
  try { const v = JSON.parse(sessionStorage.getItem(KEY) || 'null'); if (!v || typeof v.y !== 'number') return false;
    side = v.side === 'L' ? 'L' : 'R'; X = midX(); Y = scrollPos() + vh * clamp(v.y, .35, .84); const p = narrow ? .2 : SIDE, w = narrow ? DOWN : side === 'R' ? PI : 0; place(w, p, 'sit'); rest(w, p); return true; } catch (e) { return false; }
}
function start() {
  if (document.querySelector('[data-kitty-off]')) return;
  document.body.append(colour, lines); wireSwitch(); measure(); lastSy = scrollPos();
  addEventListener('resize', () => {
    const w = vw; if ((intro || fx) && vw !== document.documentElement.clientWidth) { intro = null; endFx(); } measure(); drawn = '';
    if (calm.matches) { still(vw !== w); return; } // only a new width moves it: the iPhone address bar must not
    if (vw !== w) { X = midX(); Y = clamp(Y, scrollPos() + vh * .3, scrollPos() + vh * .84); toy = null; const p = narrow ? .2 : SIDE; place(narrow ? DOWN : side === 'R' ? PI : 0, p, 'sit'); rest(cat.yaw, p); }
    kick();
  }, { passive: true });
  addEventListener('pageshow', (e) => { if (e.persisted) sync(); });
  addEventListener('storage', (e) => { if (e.key === KEY && e.storageArea === localStorage) sync(); });
  // watch for sheets opening or closing, and for the page growing as images load
  new MutationObserver(() => { docH = document.documentElement.scrollHeight; if (!calm.matches) kick(); else if (isHidden() !== hidden) still(false); }).observe(document.body, { childList: true, attributes: true, attributeFilter: ['class'] });
  if (calm.matches) { still(); return; }
  if (calm.addEventListener) calm.addEventListener('change', () => { if (calm.matches) { cancelAnimationFrame(raf); raf = 0; still(); } else { rest(cat.yaw, pitch); kick(); } });
  import('./cat-toybox.js').then((m) => { Object.assign(TOYS, m.BOX); }).catch(() => {}); // the rest of the toys arrive after the cat does
  nextCross = rand(8, 16);
  if (!restore()) { side = 'R'; X = midX(); Y = scrollPos() + vh * .62; const p = narrow ? .2 : SIDE, w = narrow ? DOWN : PI; place(w, p, 'sit'); rest(w, p); }
  shown = 1; sketch(); // it is drawn in by a single line, then starts moving
  addEventListener('scroll', () => { if (intro) intro.k = 4; lastScrollT = clock; if (!raf) kick(); }, { passive: true });
  document.addEventListener('visibilitychange', kick);
  addEventListener('pagehide', save);
  if (window.ResizeObserver) new ResizeObserver(() => { docH = document.documentElement.scrollHeight; }).observe(document.body);
  kick();
  if (demo) window.__kitty = {
    manual(on) { manual = on; }, sketching: () => !!intro, run(sec) { intro = null; endFx(); for (let t = 0; t < sec; t += 1 / 60) step(1 / 60); draw(); },
    play(n) { begin(n); }, toys: () => Object.keys(TOYS), bag: () => bag, tire(v) { tired = v; }, gear: () => gear, mood: () => (route[0] && route[0].mood ? route[0].mood[0] : ''), cross, settle, follow, gaps, things, cost(n = 300) { const t = performance.now(); for (let i = 0; i < n; i++) { step(1 / 60); draw(); } return (performance.now() - t) / n; },
    state: () => ({ mode, act: act && act.name, toy: !!toy, name: cat.name, base: cat.base, X, Y, top: Y - scrollPos(), side, yaw: cat.yaw, pitch: cat.pitch, speed: cat.speed, tired, pant: cat.pant, seen: onScreen(), leg: route[0] && { ...route[0] }, legs: route.length, K, BOX, narrow, colL, colR, vw, vh, shown, lost }),
  };
}

const idle = window.requestIdleCallback || ((f) => setTimeout(f, 1));
const launch = () => (demo ? start() : setTimeout(() => idle(start, { timeout: 1500 }), 1800));
if (document.readyState === 'complete') launch(); else addEventListener('load', launch, { once: true });
