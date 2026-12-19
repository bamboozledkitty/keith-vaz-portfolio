// The live line cat. It walks in the page's side margins as you scroll, crosses to the other
// side now and then, and when you stop to read it does cat things nearby. Decorative only:
// it never takes clicks or taps, and it is drawn in two small boxes that scroll with the page,
// so it never lags behind the page on phones.
import { shape, toPath, basePose, sleepShape, N_BODY, N_TAIL, SEG_LEN, TAIL_SEG } from './kitty-shape.js';
import { BEHAVIOURS, IDLE, walk, blend } from './kitty-poses.js';
import { sideShape, resample, birdShape, SIDE_BACK } from './kitty-side.js';

const KEY = 'kitty';
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const demo = /[?&]kittydemo\b/.test(location.search);
let off = false;
try { off = localStorage.getItem(KEY) === 'off'; } catch (e) {}

const NS = 'http://www.w3.org/2000/svg';
function box(cls) {
  const el = document.createElementNS(NS, 'svg');
  el.setAttribute('aria-hidden', 'true');
  el.setAttribute('focusable', 'false');
  el.classList.add('kitty', cls);
  return el;
}
const catSvg = box('kc'), birdSvg = box('kb');
// a pale halo under the line keeps it visible when a browser forces dark mode
const halo = document.createElementNS(NS, 'path'), path = document.createElementNS(NS, 'path');
const g1 = document.createElementNS(NS, 'g'), g2 = document.createElementNS(NS, 'g');
const halo2 = document.createElementNS(NS, 'path'), path2 = document.createElementNS(NS, 'path');
halo.classList.add('kh'); halo2.classList.add('kh');
g1.append(halo, path); g2.append(halo2, path2); catSvg.append(g1, g2);
const zs = [0, 1, 2].map(() => { const z = document.createElementNS(NS, 'path'); z.classList.add('kz'); catSvg.appendChild(z); return z; });
const birdHalo = document.createElementNS(NS, 'path'), birdPath = document.createElementNS(NS, 'path');
birdHalo.classList.add('kh'); birdSvg.appendChild(birdHalo); birdSvg.appendChild(birdPath);

// ---- the page: both side margins, the content column, a steady screen height
let vw = 0, vh = 0, docH = 0, colL = 0, colR = 0, s = 1, narrow = false, BOX = 240, BB = 60;
const M = { L: { l: 0, r: 0 }, R: { l: 0, r: 0 } };
function measure() {
  const wrap = document.querySelector('.pg .wrap, .wrap');
  vw = document.documentElement.clientWidth;
  colL = 20; colR = vw - 20;
  if (wrap) {
    const b = wrap.getBoundingClientRect(), cs = getComputedStyle(wrap);
    colL = b.left + parseFloat(cs.paddingLeft); colR = b.right - parseFloat(cs.paddingRight);
  }
  M.L = { l: 0, r: colL }; M.R = { l: colR, r: vw };
  const mw = Math.min(colL, vw - colR);
  narrow = mw < 64;
  // phones: small enough to turn round in the thin margin (about 10px across walking); desktop draws it 1.5x
  s = narrow ? Math.max(0.5, Math.min(0.66, (mw - 4) / 24)) : 1.5;
  BOX = Math.ceil(240 * s); BB = narrow ? 40 : 64;
  catSvg.setAttribute('width', BOX); catSvg.setAttribute('height', BOX);
  birdSvg.setAttribute('width', BB); birdSvg.setAttribute('height', BB);
  docH = document.documentElement.scrollHeight;
  // the iPhone address bar changes the height as you scroll: ignore small growth
  const h = innerHeight, zoomed = window.visualViewport && Math.abs(visualViewport.scale - 1) > 0.01;
  if (!vh || (!zoomed && (Math.abs(h - vh) > 150 || h < vh))) vh = h;
}
const maxScroll = () => { if (scrollY > docH - innerHeight) docH = document.documentElement.scrollHeight; return Math.max(0, docH - innerHeight); };
const scrollPos = () => Math.min(Math.max(scrollY, 0), maxScroll()); // ignore rubber-banding

// ---- state (page coordinates throughout)
const rand = (a, b) => a + Math.random() * (b - a);
const ease = (cur, tgt, k, dt) => cur + (tgt - cur) * (1 - Math.exp(-k * dt));
const angDiff = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
const noise = (t, k) => (Math.sin(t + k) * 0.6 + Math.sin(t * 2.3 + k * 1.7) * 0.3 + Math.sin(t * 0.37 + k * 3.1) * 0.4) / 1.3;
let lastSide = 1;
const newR = () => ({ side: (lastSide = Math.random() < 0.8 ? lastSide : -lastSide), a: Math.random() * 6, look: 0, i: Math.floor(Math.random() * 9) });

let nx = 0, ny = 0, heading = Math.PI / 2; // the neck, and which way the head points
let trail = [[0, 0]];                        // where the neck has been, newest first: the body follows it
let side = 'R', free = false;                // which margin; free = allowed outside it (crossing, entering)
let mode = 'enter', modeT = 0, clock = 0, lastScrollT = -10, lastSy = 0, svF = 0;
let runK = 0, sleepK = 0, idleK = 1, curlK = 1, gentle = 0, pose = basePose(), gait = 0, moving = 0, speed = 0, pushed = 0, fitK = 1, hiddenNow = false, hidCheck = 0, lastOp = '', lastVis = 'unset', turnSign = 0, dirSign = 1, dirT = 0, tuck = 0;
let behaviour = 'sit', bT = 0, bDur = 2, bR = newR(), lastB = '', idleTime = 0, queue = [];
let task = null;                             // a walk: {pts:[[x,y]...], speed, then, cross}
let shown = 0, jump = 0, zT = 0, zIdx = 0, wander = Math.random() * 10, nextCross = 0;
let enter = null, bird = null, nextBird = 0, lastPts = null, lastFit = [1, 0];

const margin = (sd = side) => M[sd];
const midX = (sd = side) => (M[sd].l + M[sd].r) / 2;
function wanderX(t) {
  const m = margin(), pad = narrow ? (m.r - m.l) / 2 : 30;
  return narrow ? midX() : m.l + pad + Math.max(0, m.r - m.l - 2 * pad) * (0.5 + 0.45 * noise(t * 0.18, wander));
}
const edge = () => 8 * s + 4;
function clampY(y) { const sy = scrollPos(); return Math.min(Math.max(y, sy + edge() + 40 * s), sy + vh - edge() - 40 * s); }

// ---- the body follows the neck's path
const SEG = () => SEG_LEN * s * pose.bodyLen;
function seedTrail() {
  // rebuild the path from the body as it is drawn now
  trail = [[nx, ny]];
  let a = heading + Math.PI, x = nx, y = ny;
  for (let k = 0; k < N_BODY; k++) { a += pose.bend[k] || 0; x += SEG() * Math.cos(a); y += SEG() * Math.sin(a); trail.push([x, y]); }
  for (let k = 0; k < N_TAIL + 1; k++) { a += pose.tail[Math.min(k, N_TAIL - 1)] || 0; x += TAIL_SEG * s * Math.cos(a); y += TAIL_SEG * s * Math.sin(a); trail.push([x, y]); }
}
function pushTrail() {
  const h = trail[0];
  if (!h || Math.hypot(nx - h[0], ny - h[1]) >= 0.8) trail.unshift([nx, ny]);
  else { h[0] = nx; h[1] = ny; }
  let d = 0;
  for (let i = 1; i < trail.length; i++) {
    d += Math.hypot(trail[i][0] - trail[i - 1][0], trail[i][1] - trail[i - 1][1]);
    if (d > SEG_LEN * s * 1.3 * (N_BODY + 3) + TAIL_SEG * s * (N_TAIL + 1)) { trail.length = i + 1; break; }
  }
}
function trailBends() {
  // the angle of each body and tail segment, read off the path behind the neck
  const out = [];
  let prev = heading + Math.PI, i = 0, px = trail[0][0], py = trail[0][1];
  let cx = px, cy = py; // walking point along the trail
  for (let k = 0; k < N_BODY + N_TAIL; k++) {
    let need = k < N_BODY ? SEG() : TAIL_SEG * s * pose.tailLen;
    while (need > 0 && i < trail.length - 1) {
      const L = Math.hypot(trail[i + 1][0] - cx, trail[i + 1][1] - cy);
      if (L >= need) { const t = need / (L || 1); cx += (trail[i + 1][0] - cx) * t; cy += (trail[i + 1][1] - cy) * t; need = 0; }
      else { need -= L; i++; cx = trail[i][0]; cy = trail[i][1]; }
    }
    const a = Math.hypot(cx - px, cy - py) > 0.05 ? Math.atan2(cy - py, cx - px) : prev;
    const lim = k < N_BODY ? 0.7 : 0.45;
    out.push(Math.max(-lim, Math.min(lim, angDiff(prev, a))));
    prev += out[k]; px = cx; py = cy;
  }
  return out;
}
// carry the whole cat without walking (keeps it on screen when you scroll faster than it walks)
function carry(dx, dy) { if (!dx && !dy) return; nx += dx; ny += dy; trail.forEach((p) => { p[0] += dx; p[1] += dy; }); }

// ---- walking: the head turns at a set rate, and a reversal is one committed U-turn
function stepTo(tx, ty, vmax, dt, brisk, dash) {
  const dx = tx - nx, dy = ty - ny, dist = Math.hypot(dx, dy);
  if (dist < 1.5) { moving = ease(moving, 0, 10, dt); tuck = ease(tuck, 0, 12, dt); speed = 0; return true; }
  const want = Math.atan2(dy, dx);
  let diff = angDiff(heading, want);
  if (Math.abs(diff) > 2.2) {
    if (!turnSign) {
      // turn towards the roomier side of the margin, so the turn stays inside it
      const m = margin(), roomR = m.r - nx, roomL = nx - m.l;
      const plus = Math.sin(heading) >= 0 ? roomL >= roomR : roomR >= roomL;
      turnSign = free ? (diff > 0 ? 1 : -1) : (plus ? 1 : -1);
    }
    diff = turnSign * Math.abs(diff);
  } else if (Math.abs(diff) < 0.6) turnSign = 0;
  // in a thin margin it stops, tucks itself in a little, then turns round on the spot
  const curl = pose.bend.reduce((t, v) => t + Math.abs(v), 0);
  tuck = ease(tuck, narrow && (Math.abs(diff) > 0.9 || curl > 0.9) ? 1 : 0, Math.abs(diff) > 0.9 ? 12 : 4, dt);
  gentle = Math.max(0, gentle - dt);
  const w = (narrow ? 7 * Math.min(1, 0.3 + tuck) : 5.5) * (gentle > 0 ? 0.45 : 1);
  heading += Math.max(-w * dt, Math.min(w * dt, diff));
  // a dash (zoomies) keeps its speed until close and then pulls up sharply
  let v = brisk ? vmax : Math.min(vmax, 40 * s + dist * (dash ? 6 : 2.4));
  if (Math.abs(diff) > 0.9 && dist < 30 * s) v = Math.min(v, 6 * s);
  if (Math.abs(diff) > 0.9) v = Math.min(v, narrow ? (16 * s + 6) * (0.4 + 0.6 * tuck) : 70 * s + 8); // slow down to turn tightly
  // speed up and slow down smoothly, never in a jump
  const acc = 900 * s + 300;
  speed = Math.max(speed - acc * 1.6 * dt, Math.min(speed + acc * dt, v));
  const mv = Math.min(dist, speed * dt);
  nx += Math.cos(heading) * mv; ny += Math.sin(heading) * mv;
  gait += (mv / ((15 + 40 * runK) * s)) * Math.PI;
  moving = ease(moving, 1, 10, dt);
  pushTrail();
  return dist - mv < 1.5;
}

// ---- empty strips across the page, for crossing without walking over words
function bands(need = 22 * s + 8) {
  const sy = scrollPos(), out = [], spans = [];
  document.querySelectorAll('.pg p, .pg h1, .pg h2, .pg h3, .pg li, .pg a, .pg img, .pg picture, .pg dl, .pg figure, .pg span, .pg button, .pg .w, .pg .l, .pg nav').forEach((el) => {
    const r = el.getBoundingClientRect();
    if (!r.height || r.bottom < 0 || r.top > vh || r.right < colL || r.left > colR) return;
    spans.push([r.top - 4, r.bottom + 4]);
  });
  spans.sort((a, b) => a[0] - b[0]);
  let y = 0;
  for (const [a, b] of spans) {
    if (a - y >= need && y > 30 && a < vh - 30) out.push(sy + (y + a) / 2);
    y = Math.max(y, b);
  }
  if (vh - 30 - y >= need && y > 30) out.push(sy + (y + vh - 30) / 2);
  return out;
}

// ---- what it does when you stop to read
function pickIdle(force) {
  let name = force;
  if (!name && queue.length) name = queue.shift();
  if (!name) {
    if (idleTime > rand(30, 48)) name = 'sleep';
    else {
      const opts = IDLE.filter((o) => o[0] !== lastB && !(narrow && (o[0] === 'spin' || o[0] === 'crouch')));
      const extra = [['wander', 0, 0, 2.4], ['zoomies', 0, 0, 0.6], ['cross', 0, 0, clock > nextCross ? 1.1 : 0], ['bird', 0, 0, clock > nextBird ? 0.9 : 0]];
      const all = opts.concat(extra.filter((o) => o[0] !== lastB && o[3] > 0));
      let pick = Math.random() * all.reduce((a, o) => a + o[3], 0);
      for (const o of all) { pick -= o[3]; if (pick <= 0) { name = o[0]; break; } }
      name = name || 'sit';
    }
  }
  if (narrow && (name === 'spin' || name === 'crouch')) name = 'swish';
  lastB = name; bT = 0; bR = newR();
  if (name === 'wander') { behaviour = 'walk'; startWalk([[wanderX(clock + rand(5, 30)), clampY(ny + (Math.random() < 0.5 ? -1 : 1) * rand(60, 200) * s)]], 70 * s + 20); return; }
  if (name === 'zoomies') {
    // a mad dash one way, then back, then a short one: aimed at the far end of the screen so each run is long
    behaviour = 'walk'; const sy = scrollPos(), dn = ny < sy + vh / 2, far = (k) => clampY(sy + vh * (k ? 0.9 : 0.1));
    const tz = startWalk([[wanderX(clock + 3), far(dn)], [wanderX(clock + 9), far(!dn)], [wanderX(clock + 13), clampY(sy + vh * rand(0.4, 0.6))]], 330 * s + 60); tz.dash = true; return;
  }
  if (name === 'cross') { if (!startCross(false)) pickIdle('sit'); return; }
  if (name === 'bird') { if (!startBird()) pickIdle('look'); return; }
  const def = IDLE.find((o) => o[0] === name);
  behaviour = name;
  bDur = name === 'sleep' ? Infinity : name === 'sit' ? rand(1.2, 2.4) : def ? rand(def[1], def[2]) : 3;
}
function startWalk(pts, speed, then) {
  if (mode !== 'walk' && mode !== 'follow') seedTrail();
  mode = 'walk'; modeT = 0; task = { pts, speed, then };
  return task;
}
function startCross(scrollingNow) {
  if (isHidden()) return false;
  const sy = scrollPos(), bs = bands().filter((b) => b > sy + vh * 0.2 && b < sy + vh * 0.85);
  if (!bs.length) return false;
  const by = bs.reduce((a, b) => (Math.abs(b - ny) < Math.abs(a - ny) ? b : a));
  const other = side === 'R' ? 'L' : 'R';
  nextCross = clock + rand(14, 30);
  free = true;
  const tx = midX(other);
  // it walks on down (or up) the far margin far enough to straighten out before it stops
  const tk = startWalk([[midX(), by], [tx, by], [tx, clampY(by + (Math.random() < 0.5 ? -1 : 1) * (narrow ? 120 : 60) * s)]], (scrollingNow ? 420 : 240) * s + 40);
  tk.cross = true; tk.band = by; tk.from = side;
  behaviour = 'walk';
  return true;
}

// ---- a bird drops into the margin, the cat stalks it and pounces, the bird gets away
function startBird() {
  if (isHidden() || free || (task && task.cross)) return false;
  const sy = scrollPos(), up = Math.random() < 0.5 ? -1 : 1;
  const ok = (y) => y > sy + edge() + 50 * s && y < sy + vh - edge() - 50 * s;
  let ly = ny + up * rand(80, 120) * s;
  if (!ok(ly)) ly = ny - up * rand(80, 120) * s;
  if (!ok(ly)) return false;
  const m = margin(), lx = narrow ? midX() : (m.l + m.r) / 2 + rand(-12, 12);
  const ex = side === 'R' ? vw - 14 : 14; // flies in from the screen edge on this side
  bird = { phase: 'in', t: 0, x: ex, y: ly - 50 * s, sx: ex, sy: ly - 50 * s, lx, ly, dir: 0, flap: 0, a: 0 };
  nextBird = clock + rand(45, 90);
  mode = 'idle'; task = null; behaviour = 'look'; lastB = 'bird'; bT = 0; bDur = 99;
  return true;
}
function birdAway() {
  const b = bird, sy = scrollPos();
  b.phase = 'away'; b.t = 0; b.sx = b.x; b.sy = b.y;
  b.tx = side === 'R' ? rand(vw * 0.3, vw * 0.55) : rand(vw * 0.45, vw * 0.7);
  b.ty = sy + edge() + rand(20, 60);
}
function stepBird(dt) {
  const b = bird; b.t += dt;
  if (b.phase === 'in') {
    const k = Math.min(1, b.t / 1.1), e = 1 - Math.pow(1 - k, 2);
    b.x = b.sx + (b.lx - b.sx) * e; b.y = b.sy + (b.ly - b.sy) * e - Math.sin(k * Math.PI) * 14 * s;
    b.dir = Math.atan2(b.ly - b.sy, b.lx - b.sx); b.flap = (Math.sin(b.t * 22) + 1) / 2; b.a = Math.min(1, b.t / 0.25);
    if (k >= 1) { b.phase = 'ground'; b.t = 0; }
  } else if (b.phase === 'ground') {
    // hops about and pecks
    const hp = Math.sin(b.t * 5.5);
    b.x = b.lx + Math.sin(b.t * 1.3) * (narrow ? 0.5 : 3) * s;
    b.y = b.ly - (hp > 0.92 ? 1.6 * s : 0);
    b.dir = Math.sin(b.t * 0.9) * 0.6 + (side === 'R' ? Math.PI : 0);
    b.flap = 0;
    if ((behaviour === 'pounce' && bT > 0.12) || b.t > 7) birdAway();
  } else {
    const k = Math.min(1, b.t / 1.5), e = k * k * (3 - 2 * k);
    b.x = b.sx + (b.tx - b.sx) * e; b.y = b.sy + (b.ty - b.sy) * e - Math.sin(k * Math.PI) * 30 * s;
    b.dir = Math.atan2(b.ty - b.sy, b.tx - b.sx); b.flap = (Math.sin(b.t * 26) + 1) / 2; b.a = 1 - Math.max(0, (k - 0.55) / 0.45);
    if (k >= 1) { bird = null; return; }
  }
  // stay on screen even if the page scrolls under it
  const sy = scrollPos();
  const r = narrow ? 10 : 14;
  b.x = Math.min(Math.max(b.x, r), vw - r);
  b.y = Math.min(Math.max(b.y, sy + r), sy + vh - r);
}

// ---- the loop
let raf = 0, last = 0, visible = false, demoManual = false;
const isHidden = () => off || document.body.classList.contains('sheet-open') || !!document.querySelector('.layer:not(.out)') || !!document.querySelector('[data-arrows]');
function frame(ts) {
  raf = 0;
  const t = ts / 1000, dt = Math.min(0.05, last ? t - last : 0.016);
  last = t;
  step(dt); drawDt = dt; draw(); schedule();
  if (demo && window.__kitty && window.__kitty.onframe) window.__kitty.onframe(dt);
}
function schedule() {
  if (raf || demoManual || !visible) return;
  if (shown < 0.01 && (hiddenNow = isHidden())) return; // out of the way: rest until something changes
  if (mode === 'idle' && behaviour === 'sleep' && shown > 0.99 && !bird) setTimeout(() => { if (!raf) raf = requestAnimationFrame(frame); }, 70);
  else raf = requestAnimationFrame(frame);
}

function faceIdle() {
  if (narrow) return Math.sin(heading) >= 0 ? Math.PI / 2 : -Math.PI / 2;
  return (side === 'R' ? Math.PI : 0) + 0.35 * noise(clock * 0.05, 9);
}

function step(dt) {
  clock += dt; modeT += dt;
  const sy = scrollPos();
  const sv = (sy - lastSy) / Math.max(dt, 1e-3); lastSy = sy;
  svF = ease(svF, sv, 5, dt);
  const scrolling = clock - lastScrollT < 0.3;
  if ((hidCheck -= dt) <= 0) { hiddenNow = isHidden(); hidCheck = 0.15; }
  const hidden = hiddenNow;
  jump = ease(jump, 0, 8, dt);

  if (mode === 'enter') stepEnter(dt);
  else {
    if (scrolling && !hidden && !(task && task.cross) && mode !== 'follow' && mode !== 'wake') {
      // you started scrolling: get up and come along
      if (bird && bird.phase !== 'away') birdAway();
      const wasAsleep = mode === 'idle' && behaviour === 'sleep';
      if (mode !== 'walk') seedTrail();
      task = null; idleTime = 0; modeT = 0; dirT = 0; dirSign = Math.sin(heading) >= 0 ? 1 : -1;
      if (wasAsleep) { mode = 'wake'; behaviour = 'stretch'; bT = 0; } else mode = 'follow';
    }
    if (mode === 'wake') {
      bT += dt; pose = blend(pose, slim(BEHAVIOURS.stretch(bT, bR)), 1 - Math.exp(-7 * dt));
      if (bT > 0.8) { seedTrail(); mode = 'follow'; modeT = 0; }
    } else if (mode === 'follow') stepFollow(dt, sy, scrolling);
    else if (mode === 'walk') stepWalk(dt);
    else stepIdle(dt);
  }
  if (bird) stepBird(dt);
  // a quick pace turns into a bound (one bound covers about a body length and a half)
  { const tgt = mode === 'enter' ? 0 : Math.max(0, Math.min(1, (speed - (170 * s + 30)) / (120 * s + 30))); runK = ease(runK, tgt, tgt > runK ? 9 : 5, dt); }

  // stay on screen: if you scroll faster than it walks, it is carried along
  if (mode !== 'enter') {
    const lo = sy + edge() + 14 * s, hi = sy + vh - edge() - 14 * s;
    const cy = ny < lo ? lo - ny : ny > hi ? hi - ny : 0;
    carry(0, cy);
    // being pushed against the way it faces: turn and walk that way rather than slide backwards
    pushed = cy && Math.sign(cy) !== Math.sign(Math.sin(heading)) ? Math.sign(cy) : 0;
    if (!free) { const m = margin(); carry(nx < m.l + 3 ? m.l + 3 - nx : nx > m.r - 3 ? m.r - 3 - nx : 0, 0); }
  }
  if (!(enter && enter.gone)) shown = ease(shown, hidden ? 0 : 1, 6, dt);

  // sleepy z's
  if (mode === 'idle' && behaviour === 'sleep' && bT > 2) {
    zT += dt;
    if (zT > 1.6) { zT = 0; zIdx = (zIdx + 1) % 3; zs[zIdx]._t = 0; }
  }
  zs.forEach((z) => { if (z._t != null) z._t += dt; });
}

function walkPose(dt) {
  bR.look = 0.5 * noise(clock * 0.9, 5);
  const wk = walk(clock, bR, gait, runK);
  pose = blend(pose, wk, 1 - Math.exp(-10 * dt));
  // the bound itself is too quick to blend: follow it directly, as far as the cat is running
  pose.bodyLen += (wk.bodyLen - pose.bodyLen) * runK;
  pose.legs.k = wk.legs.k; pose.legs.st = wk.legs.st; pose.legs.sp = narrow ? 0.4 : 1;
  const tb = trailBends();
  // the body follows the path, but a sharp kink passes along it smoothly rather than snapping the hips round
  const prevBend = pose.bend, bl = 4 * dt;
  pose.bend = tb.slice(0, N_BODY).map((v, i) => { const t = v + 0.04 * Math.sin(gait + i * 0.55) * moving; return prevBend[i] + Math.max(-bl, Math.min(bl, t - prevBend[i])); });
  // the tail trails along the path, with a lazy sway of its own
  const tw = wk.tail;
  const kt = 1 - Math.exp(-10 * dt), lim = (2.5 + 4 * runK) * dt, own = 0.5 + 0.5 * runK;
  pose.tail = pose.tail.map((v, i) => { const l = lim * (1.2 - 0.12 * i); return v + Math.max(-l, Math.min(l, (tb[N_BODY + i] * 0.85 + tw[i] * own - v) * kt)); }); // never a flick: the tip turns slowest
}

function stepFollow(dt, sy, scrolling) {
  // walk to stay about 60% down the screen, turning only when you clearly change direction
  const ty = sy + vh * 0.6, d = ty - ny;
  dirT += dt;
  // change direction only for a clear, settled change, and never in the middle of a turn
  if (Math.sign(d) !== dirSign && !turnSign && ((Math.abs(d) > 50 * s + 20 && dirT > 0.9) || pushed * Math.sign(d) > 0)) { dirSign = Math.sign(d); dirT = 0; }
  const vmax = (narrow ? 300 : 420) * s + 40;
  if (Math.sign(d) === dirSign || Math.abs(d) < 4) stepTo(wanderX(clock), ty, vmax, dt);
  else { moving = ease(moving, 0, 8, dt); speed = Math.max(0, speed - 1500 * dt); }
  walkPose(dt);
  // now and then, cross to the other side while you scroll
  if (scrolling && clock > nextCross && Math.abs(svF) < 120 && modeT > 2 && Math.random() < dt * 0.25) { if (startCross(true)) return; }
  if (!scrolling && clock - lastScrollT > 0.6) {
    // settle somewhere nearby
    startWalk([[wanderX(clock + rand(0, 20)), clampY(sy + vh * rand(0.35, 0.75))]], 110 * s + 20);
  }
}

function stepWalk(dt) {
  const tk = task;
  if (!tk) { mode = 'idle'; pickIdle('sit'); return; }
  if (tk.band != null) {
    const sy = scrollPos(), off = tk.band < sy + vh * 0.12 || tk.band > sy + vh * 0.88;
    const inCol = nx > colL && nx < colR;
    tk.colT = inCol ? (tk.colT || 0) + dt : 0;
    if ((off || tk.colT > 2.5) && inCol) {
      // head for the nearer margin straight away
      const near = nx < vw / 2 ? 'L' : 'R';
      tk.pts = [[midX(near), clampY(ny)]]; if (narrow) tk.pts.push([midX(near), clampY(ny + (ny - scrollPos() < vh / 2 ? 1 : -1) * 120 * s)]); tk.band = null; tk.speed = Math.max(tk.speed, 420 * s + 60); modeT = 0;
    }
  }
  // aim inside the screen as it is now: the page may have scrolled since the walk was planned.
  // If its target has scrolled off, head back towards the middle of the screen instead
  if (free && tk.band == null && Math.abs(clampY(tk.pts[0][1]) - tk.pts[0][1]) > 2) tk.pts[0][1] = clampY(ny + (ny - scrollPos() < vh / 2 ? 1 : -1) * 90 * s);
  const tx = tk.pts[0][0], ty = clampY(tk.pts[0][1]);
  const done = stepTo(tx, ty, tk.speed, dt, free, tk.dash);
  walkPose(dt);
  if (!done && modeT < (tk.cross ? 4 : 8)) return;
  tk.pts.shift(); modeT = 0;
  if (tk.pts.length) return;
  if (tk.then) tk.then();
  if (free) side = nx < vw / 2 ? 'L' : 'R';
  task = null;
  if (free && fits()) free = false;
  if (free) { // keep walking along the margin until the whole body is inside it
    const away = ny - scrollPos() < vh / 2 ? 1 : -1;
    const t2 = startWalk([[midX(), clampY(ny + away * 90 * s)]], 160 * s + 30);
    t2.cross = true; return;
  }
  mode = 'idle';
  pickIdle(lastB === 'bird' ? 'wash' : null);
}

// in a thin margin: tail tucked in, paws close, head turns kept small
function slim(tp) {
  if (!narrow) return tp;
  // a tail wrapped round a sitting cat wraps a little tighter; any other tail stays closer in
  const wrapped = Math.abs(tp.tail.reduce((a, v) => a + v, 0)) > 2;
  tp.tail = tp.tail.map((v) => v * (wrapped ? 1.15 : 0.55)); tp.tailLen *= 0.8; tp.neck *= 0.4;
  if (behaviour !== 'sleep') tp.bend = tp.bend.map((v) => v * 0.6);
  for (const k of ['fl', 'fr', 'hl', 'hr']) tp.paws[k][1] *= 0.75;
  if (tp.legs) tp.legs.sp = 0.4;
  return tp;
}
function stepIdle(dt) {
  tuck = ease(tuck, 0, 12, dt); speed = 0;
  if (free && !bird) { side = nx < vw / 2 ? 'L' : 'R'; const away = ny - scrollPos() < vh / 2 ? 1 : -1; const t2 = startWalk([[midX(), clampY(ny + away * 90 * s)]], 260 * s + 60); t2.cross = true; return; } // off its margin: hurry back
  // in a thin margin it lines itself up with the margin before it settles into anything
  if (narrow && !bird && behaviour !== 'sleep' && (Math.abs(Math.cos(heading)) > 0.4 || pose.bend.reduce((t, v) => t + Math.abs(v), 0) > 0.7)) {
    tuck = ease(tuck, 1, 12, dt);
    heading += Math.max(-4 * dt, Math.min(4 * dt, angDiff(heading, faceIdle())));
    pose = blend(pose, slim(walk(clock, bR, 0, 0)), 1 - Math.exp(-8 * dt));
    pose.bend = pose.bend.map((v) => v * Math.exp(-5 * dt)); // and straightens its body
    return;
  }
  idleTime += dt; bT += dt;
  moving = ease(moving, 0, 8, dt);
  if (bird && bird.phase !== 'away') {
    // watch the bird, wiggle, then pounce
    // in a thin margin it stays lined up with the margin and turns just its head to the bird
    const toBird = Math.atan2(bird.y - ny, bird.x - nx);
    const ang = narrow && behaviour !== 'pounce' ? (bird.y >= ny ? Math.PI / 2 : -Math.PI / 2) : toBird;
    if (bird.phase === 'ground' && behaviour === 'look' && bird.t > 0.8) { behaviour = 'crouch'; bT = 0; }
    if (behaviour === 'crouch' && bT > 1.3) { behaviour = 'pounce'; bT = 0; }
    if (behaviour === 'pounce') {
      // a quick leap towards it
      const d = Math.hypot(bird.lx - nx, bird.ly - ny);
      if (d > 22 * s && bT < 0.45) { const v = 260 * s * dt; heading += angDiff(heading, ang) * Math.min(1, dt * 6); nx += Math.cos(heading) * v; ny += Math.sin(heading) * v; pushTrail(); }
      jump = Math.max(jump, Math.sin(Math.min(1, bT / 0.45) * Math.PI));
    } else heading += Math.max(-3 * dt, Math.min(3 * dt, angDiff(heading, ang) * Math.min(1, dt * 4)));
    const f = behaviour === 'pounce' ? BEHAVIOURS.stretch : behaviour === 'crouch' ? BEHAVIOURS.crouch : BEHAVIOURS.look;
    const p = slim(f(bT, bR, gait));
    if (behaviour === 'look') p.neck = narrow ? Math.max(-0.5, Math.min(0.5, angDiff(heading, toBird))) : 0;
    pose = blend(pose, p, 1 - Math.exp(-9 * dt));
    return;
  }
  if (behaviour === 'pounce' || behaviour === 'crouch') { behaviour = 'sit'; bT = 0; bDur = 1.2; queue.unshift('look', 'wash'); }
  if (bT > bDur) { pickIdle(); if (mode !== 'idle') return; }
  const f = BEHAVIOURS[behaviour] || BEHAVIOURS.sit;
  if (behaviour === 'spin') { heading += bR.side * dt * 3.2; gait += dt * 9; }
  else if (behaviour === 'crouch' && bT > bDur - 0.35) { nx += Math.cos(heading) * dt * 90 * s; ny += Math.sin(heading) * dt * 90 * s; }
  else if (behaviour !== 'sleep') heading += Math.max(-2 * dt, Math.min(2 * dt, angDiff(heading, faceIdle()) * Math.min(1, dt * 1.2)));
  const rate = behaviour === 'sleep' ? 2.2 : bT > 0.7 && (behaviour === 'scratch' || behaviour === 'wash' || behaviour === 'knead') ? 12 : 3.2;
  pose = blend(pose, slim(f(bT, bR, gait)), 1 - Math.exp(-rate * dt));
}

// ---- the entrance: walks in seen from the side, then turns into the view from above
// no room for the side view: fade in already in the margin, walking down it
function appearInMargin() {
  resetSleep();
  const sy = scrollPos();
  enter = null; side = 'R'; free = false; nx = midX('R'); ny = clampY(sy + vh * 0.5); heading = Math.PI / 2;
  pose = walk(0, bR, 0, false); seedTrail(); mode = 'walk'; modeT = 0; behaviour = 'walk'; shown = 0;
  task = { pts: [[midX('R'), clampY(ny + 80 * s)]], speed: 60 * s + 20 };
}
function planEnter() {
  const sy = scrollPos(), mw = M.R.r - M.R.l;
  if (mw >= (80 / 1.5) * s + 16) {
    // wide margins: walk in from the right-hand screen edge, facing left
    const x0 = vw - 4 - SIDE_BACK * s;
    enter = { face: -1, x0, x1: Math.max(M.R.l + 6 + 12 * s, x0 - 60 * s), y: sy + vh * 0.55 };
  } else {
    // thin margins (phones): stroll in along an empty strip to the right-hand margin
    const bs = bands(40 * s + 8).filter((b) => b > sy + vh * 0.25 && b < sy + vh * 0.8);
    if (!bs.length) { appearInMargin(); return; }
    enter = { face: 1, x0: 4 + SIDE_BACK * s, x1: midX('R') - 4 * s, y: bs[0] };
  }
  enter.phase = 'walk'; enter.x = enter.x0; enter.gait = 0; enter.t = 0;
  side = 'R'; free = true;
}
function stepEnter(dt) {
  const e = enter; e.t += dt;
  // if you scroll the strip away mid-stroll, hurry: turn now and head for the margin
  const sy = scrollPos();
  if (e.face > 0 && !e.gone && (e.y < sy + vh * 0.12 || e.y > sy + vh * 0.88)) e.gone = true;
  if (e.gone) { shown = ease(shown, 0, 14, dt); if (shown < 0.03) appearInMargin(); return; }
  const TURN = e.fast ? 0.45 : 0.9;
  // it keeps walking while it turns, so it never stands still over the page
  const v0 = 70 * s + 30, slow = v0 * 0.9 * 0.5;
  if (e.phase === 'walk' || e.phase === 'turn') {
    const v = e.phase === 'walk' ? v0 : v0 * Math.max(0.15, 1 - e.t / TURN);
    const dx = e.x1 - e.x, mv = Math.min(Math.abs(dx), v * dt);
    e.x += Math.sign(dx) * mv; e.gait += (mv / (22 * s)) * Math.PI * 2; // a stride matched to the step, so the paws don't slide
    if (e.phase === 'walk' && Math.abs(e.x1 - e.x) <= slow) { e.phase = 'turn'; e.t = 0; }
  }
  if (e.phase === 'turn' && e.t > TURN) {
    // hand over to the cat seen from above, then turn gently down the margin
    nx = e.x; ny = e.y; heading = e.face > 0 ? 0 : Math.PI;
    pose = walk(0, bR, 0, false); pose.bend = pose.bend.map(() => 0);
    seedTrail(); enter = null; mode = 'walk'; modeT = 0; behaviour = 'walk'; gentle = 1.2;
    const near = nx < vw / 2 ? 'L' : 'R';
    task = { pts: [[midX(near), clampY(ny + 70 * s)]], speed: (e.fast ? 260 : 120) * s + 30, cross: true };
  }
}

// does the whole drawing sit inside its margin?
function fits() {
  if (!lastPts) return false;
  const m = margin();
  for (let i = 0; i < lastPts.length; i += 2) if (lastPts[i] < m.l + 1 || lastPts[i] > m.r - 1) return false;
  return true;
}

// ---- drawing
function bbox(pts) {
  let a = Infinity, b = -Infinity, c = Infinity, d = -Infinity;
  for (let i = 0; i < pts.length; i += 2) { a = Math.min(a, pts[i]); b = Math.max(b, pts[i]); c = Math.min(c, pts[i + 1]); d = Math.max(d, pts[i + 1]); }
  return [a, b, c, d];
}
function fitInside(pts, sy, dt = 0) {
  const [minX, maxX, minY, maxY] = bbox(pts);
  const m = free || enter ? { l: 0, r: vw } : margin();
  const L = m.l + 2, R = m.r - 2, T = sy + 3, B = sy + vh - 3;
  // too big for the space (a curled-up cat in a thin margin): shrink it, but only gradually,
  // so it never visibly pulses; whatever is left over becomes a slight squeeze across
  const need = Math.min(1, (R - L) / Math.max(1, maxX - minX), (B - T) / Math.max(1, maxY - minY));
  fitK = !dt ? need : need < fitK ? Math.max(need, fitK - 0.9 * dt) : Math.min(need, fitK + 0.5 * dt);
  const k = Math.min(fitK, 1);
  const kx = Math.min(1, (R - L) / Math.max(1, (maxX - minX) * k)), ky = Math.min(1, (B - T) / Math.max(1, (maxY - minY) * k));
  const cx = (minX + maxX) / 2, cy = (minY + maxY) / 2;
  if (k < 1 || kx < 1 || ky < 1) for (let i = 0; i < pts.length; i += 2) { pts[i] = cx + (pts[i] - cx) * k * kx; pts[i + 1] = cy + (pts[i + 1] - cy) * k * ky; }
  lastFit = [k, kx];
  const w = (maxX - minX) * k * kx, h = (maxY - minY) * k * ky, l0 = cx - w / 2, t0 = cy - h / 2;
  const dx = l0 < L ? L - l0 : l0 + w > R ? R - (l0 + w) : 0;
  const dy = t0 < T ? T - t0 : t0 + h > B ? B - (t0 + h) : 0;
  if (dx || dy) for (let i = 0; i < pts.length; i += 2) { pts[i] += dx; pts[i + 1] += dy; }
  return dx;
}
function place(el, size, cx, cy) {
  const x = Math.round(Math.min(Math.max(cx - size / 2, 0), Math.max(0, vw - size)));
  const y = Math.round(Math.min(Math.max(cy - size / 2, 0), Math.max(0, docH - size)));
  el.style.transform = `translate(${x}px,${y}px)`;
  return [x, y];
}

let drawDt = 0;
// back to the cat seen from above at once (after hiding, restoring or reappearing)
function resetSleep() {
  sleepK = 0; g2._k = ''; g1.style.opacity = ''; g2.style.opacity = '';
  path2.setAttribute('d', ''); halo2.setAttribute('d', '');
}
function draw() {
  const sy = scrollPos();
  let pts, pts2 = null;
  if (enter) {
    const e = enter, sp = sideShape(e.gait, e.x, e.y, e.face, s, e.phase === 'walk' ? 0 : Math.min(1, e.t / 0.5));
    if (e.phase === 'turn') {
      const k0 = Math.min(1, e.t / (e.fast ? 0.45 : 0.9)), k = k0 * k0 * (3 - 2 * k0);
      const wp = walk(0, bR, 0, false); wp.bend = wp.bend.map(() => 0);
      const top = shape(wp, e.x, e.y, e.face > 0 ? 0 : Math.PI, s, true);
      const A = resample(sp, 140), B = resample(top, 140);
      pts = A.map((v, i) => v + (B[i] - v) * k);
    } else pts = sp;
  } else {
    // curled up asleep it is wider than it is walking: in a thin margin it curls up a little smaller
    curlK = ease(curlK, narrow && mode === 'idle' && behaviour === 'sleep' ? 0.55 : 1, narrow ? 4 : 2.2, drawDt);
    // in a thin margin it sits a little smaller than it walks, so the sitting poses fit
    idleK = ease(idleK, narrow && (mode === 'idle' || mode === 'wake') ? 0.82 : 1, 3, drawDt);
    const sc = s * idleK * (1 + 0.18 * jump) * (1 - (narrow ? 0.45 : 0.32) * tuck) * curlK;
    pts = shape(pose, nx, ny, heading, sc, true);
    // settling to sleep, it dissolves into the curled-up drawing (and back out when it wakes)
    sleepK = ease(sleepK, mode === 'idle' && behaviour === 'sleep' && bT > 0.4 ? 1 : 0, 2.6, drawDt);
    if (sleepK > 0.004) {
      const [a0, a1, b0, b1] = bbox(pts), br = 1 + 0.025 * Math.sin(clock * 1.5);
      pts2 = sleepShape((a0 + a1) / 2, (b0 + b1) / 2, heading + Math.PI / 2, -(bR.side || 1), sc * 0.95 * br);
    }
  }
  if (pts2) { const n = pts.length, all = pts.concat(pts2); fitInside(all, sy, drawDt); pts = all.slice(0, n); pts2 = all.slice(n); }
  // every point on screen, and inside the margin unless it is crossing or entering
  const fdx = pts2 ? 0 : fitInside(pts, sy, drawDt);
  if (fdx && !enter && !free) carry(fdx * 0.25, 0); // let the body follow where it was drawn
  lastPts = pts2 ? pts.concat(pts2) : pts;
  const [minX, maxX, minY, maxY] = bbox(lastPts);
  const [bx, by] = place(catSvg, BOX, (minX + maxX) / 2, (minY + maxY) / 2);
  { const d = toPath(pts.map((v, i) => (i % 2 ? v - by : v - bx))); path.setAttribute('d', d); halo.setAttribute('d', d); }
  { const k = pts2 ? (sleepK * sleepK * (3 - 2 * sleepK)).toFixed(2) : '';
    if (g2._k !== k) { g2._k = k; g1.style.opacity = k ? (1 - k).toFixed(2) : ''; g2.style.opacity = k;
      if (!k) { path2.setAttribute('d', ''); halo2.setAttribute('d', ''); } }
    if (pts2) { const d = toPath(pts2.map((v, i) => (i % 2 ? v - by : v - bx))); path2.setAttribute('d', d); halo2.setAttribute('d', d); } }
  const op = shown.toFixed(2), vis = shown < 0.01 ? 'none' : '';
  if (op !== lastOp) { catSvg.style.opacity = op; lastOp = op; }
  if (vis !== lastVis) { catSvg.style.display = vis; catSvg.style.visibility = 'visible'; lastVis = vis; }
  // z's float up above the head and fade, kept inside the margin
  zs.forEach((z) => {
    if (z._t == null || z._t > 3 || behaviour !== 'sleep' || mode !== 'idle') { z.setAttribute('d', ''); return; }
    const k = z._t / 3, zsz = (3 + 2 * k) * s, m = margin();
    let zx = (minX + maxX) / 2 + (narrow ? 0 : 8 * s + 6 * k * s), zy = minY - 4 * s - 14 * k * s;
    zx = Math.min(Math.max(zx, m.l + zsz), m.r - zsz); zy = Math.max(zy, sy + zsz + 2);
    z.setAttribute('d', `M${(zx - bx - zsz / 2).toFixed(1)} ${(zy - by - zsz / 2).toFixed(1)}h${zsz.toFixed(1)}l${(-zsz).toFixed(1)} ${zsz.toFixed(1)}h${zsz.toFixed(1)}`);
    z.style.opacity = (k < 0.2 ? k / 0.2 : 1 - (k - 0.2) / 0.8).toFixed(2);
  });
  // the bird
  if (bird) {
    const [ox, oy] = place(birdSvg, BB, bird.x, bird.y);
    const bp = birdShape(bird.x, bird.y, bird.dir, bird.flap, narrow ? 0.95 : 1.6, bird.phase === 'ground');
    const bd = toPath(bp.map((v, i) => (i % 2 ? v - oy : v - ox))); birdPath.setAttribute('d', bd); birdHalo.setAttribute('d', bd);
    birdSvg.style.opacity = (shown * bird.a).toFixed(2); birdSvg.style.display = ''; birdSvg.style.visibility = 'visible';
  } else if (birdSvg.style.display !== 'none') { birdSvg.style.display = 'none'; birdPath.setAttribute('d', ''); birdHalo.setAttribute('d', ''); }
}

// ---- still version for people who turn motion off: asleep in the margin
function still() {
  measure();
  if (off) { catSvg.style.display = 'none'; return; }
  side = 'R'; free = false;
  const sy = scrollPos();
  const pts = sleepShape(midX('R'), sy + vh - 40 * s, 0, 1, s * (narrow ? 0.55 : 1));
  fitInside(pts, sy);
  const [a, b, c, d] = bbox(pts);
  const [bx, by] = place(catSvg, BOX, (a + b) / 2, (c + d) / 2);
  { const d = toPath(pts.map((v, i) => (i % 2 ? v - by : v - bx))); path.setAttribute('d', d); halo.setAttribute('d', d); }
  catSvg.style.opacity = '1'; catSvg.style.display = ''; catSvg.style.visibility = 'visible';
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
      if (calm.matches) { still(); return; }
      if (!off && shown < 0.05 && !enter) {
        side = 'R'; free = false; nx = midX(); ny = clampY(scrollPos() + vh * 0.6); heading = Math.PI / 2;
        pose = BEHAVIOURS.sit(0, bR); seedTrail(); task = null; mode = 'idle'; pickIdle('sit'); resetSleep();
      }
      kick();
    });
  });
}

function kick() { visible = !document.hidden; hidCheck = 0; if (calm.matches) return; schedule(); }

function save() {
  try { sessionStorage.setItem(KEY, JSON.stringify({ sy: (ny - scrollPos()) / vh, side, h: heading })); } catch (e) {}
}
function restore() {
  try {
    const v = JSON.parse(sessionStorage.getItem(KEY) || 'null');
    if (!v) return false;
    side = v.side === 'L' ? 'L' : 'R'; free = false;
    nx = midX(); ny = clampY(scrollPos() + v.sy * vh);
    heading = narrow ? (Math.sin(v.h) >= 0 ? Math.PI / 2 : -Math.PI / 2) : v.h;
    pose = BEHAVIOURS.sit(0, bR); seedTrail(); mode = 'idle'; pickIdle('sit'); resetSleep();
    return true;
  } catch (e) { return false; }
}

function start() {
  if (document.querySelector('[data-kitty-off]')) return;
  document.body.appendChild(catSvg);
  document.body.appendChild(birdSvg);
  wireSwitch();
  measure();
  lastSy = scrollPos();
  addEventListener('resize', () => {
    const w = vw; measure();
    if (vw !== w && !enter) { free = false; nx = midX(); ny = clampY(ny); seedTrail(); task = null; if (mode === 'walk') { mode = 'idle'; pickIdle('sit'); } }
    if (calm.matches) still(); else if (!enter) { hiddenNow = isHidden(); draw(); }
  }, { passive: true });
  if (calm.matches) { still(); return; }
  nextCross = rand(8, 16); nextBird = rand(18, 35);
  if (!restore()) { mode = 'enter'; planEnter(); }
  addEventListener('scroll', () => { lastScrollT = clock; kick(); }, { passive: true });
  document.addEventListener('visibilitychange', kick);
  addEventListener('pagehide', save);
  // watch for sheets opening or closing, and for the page growing as images load
  new MutationObserver(() => { hidCheck = 0; docH = document.documentElement.scrollHeight; kick(); }).observe(document.body, { childList: true, attributes: true, attributeFilter: ['class'] });
  if (window.ResizeObserver) new ResizeObserver(() => { docH = document.documentElement.scrollHeight; }).observe(document.body);
  else setInterval(() => { if (!document.hidden) docH = document.documentElement.scrollHeight; }, 2000);
  kick();
  if (demo) {
    window.__kitty = {
      manual(on) { demoManual = on; },
      step(dt) { step(dt); drawDt = dt; draw(); if (this.onframe) this.onframe(dt); },
      onframe: null,
      queue(list) { queue = list.slice(); if (mode === 'idle') bDur = 0; },
      play(name) { if (mode === 'enter') return; mode = 'idle'; task = null; pickIdle(name); },
      bird() { return mode !== 'enter' && startBird(); },
      dbg() { return { tail: pose.tail.map((v) => +v.toFixed(2)), bend: pose.bend.map((v) => +v.toFixed(2)), trail: trail.length, tb: trailBends().map((v) => +v.toFixed(2)) }; },
      cross() { return mode !== 'enter' && startCross(false); },
      state() {
        const sy = scrollPos();
        return { bend: pose.bend.map((v) => +v.toFixed(2)), tail: pose.tail.map((v) => +v.toFixed(2)), trailN: trail.length, runK: +runK.toFixed(2), legK: +(pose.legs ? pose.legs.k : 0).toFixed(2), tk: task && { p: task.pts.map((q) => [Math.round(q[0]), Math.round(q[1] - sy)]), v: Math.round(task.speed), band: task.band }, spd: Math.round(speed), fit: lastFit, mode, behaviour, side, free, enter: enter && enter.phase, crossing: !!(task && task.cross), heading, nx: enter ? enter.x : nx, ny: (enter ? enter.y : ny) - sy, s, narrow, vw, vh, colL, colR, shown,
          pts: lastPts && lastPts.map((v, i) => (i % 2 ? v - sy : v)), bird: bird && { x: bird.x, y: bird.y - sy, phase: bird.phase, a: bird.a } };
      },
      scrolled() { lastScrollT = clock; },
    };
  }
}

const idle = window.requestIdleCallback || ((f) => setTimeout(f, 1));
const go = () => (demo ? start() : setTimeout(() => idle(start, { timeout: 1500 }), 1800));
if (document.readyState === 'complete') go(); else addEventListener('load', go, { once: true });
