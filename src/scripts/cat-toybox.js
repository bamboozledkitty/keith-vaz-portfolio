// The rest of the cat's toys. Loaded on its own after the cat has settled, so it never slows the page down.
// Four ways to play: swat something in the air, tap something on the floor, stalk and leap, or just watch.
// Coordinates are the cat's own: ground at 100, the cat's middle at 66, nose to the right. Keep x under 153.
import { sm, lerp } from './cat-rig.js';
import { reactions, rnd } from './cat-react.js';
import { P2, stroke, fill, both, back, steam, puff, REACH, stalk } from './cat-toys.js';

const { sin, cos, abs, min, max, exp, PI, floor, random } = Math, TAU = PI * 2;
const C = { red: '#D98E78', green: '#A9C2A0', blue: '#A9C6D9', yellow: '#F0D28A', amber: '#E3B77E', brown: '#7A5238', cream: '#F3E6CF', grey: '#CFCBC6', pink: '#E9B9B5' };
const clamp = (v, a, b) => max(a, min(b, v));

// ---- drawing helpers
const at = (L, F, x, y, r, f, sx = 1, sy = sx) => { both(L, F, (c) => { c.translate(x, y); c.rotate(r); c.scale(sx, sy); }); f(); back(L, F); };
const cir = (x, y, r, ry = r) => `M${x - r} ${y}a${r} ${ry} 0 1 0 ${2 * r} 0a${r} ${ry} 0 1 0 ${-2 * r} 0Z`;
const box = (x, y, w, h, r = 0) => `M${x + r} ${y}h${w - 2 * r}q${r} 0 ${r} ${r}v${h - 2 * r}q0 ${r} ${-r} ${r}h${2 * r - w}q${-r} 0 ${-r} ${-r}v${2 * r - h}q0 ${-r} ${r} ${-r}Z`;
// a solid shape: hides the lines behind it, then colour, then outline
const solid = (L, F, d, c, w = 1) => { const p = P2(d); L.globalCompositeOperation = 'destination-out'; fill(L, p, '#000'); L.globalCompositeOperation = 'source-over'; if (c) fill(F, p, c); stroke(L, p, w); };
const ticks = (L, x, y, r, k, n = 6) => { if (k <= 0 || k >= 1) return; let d = ''; for (let i = 0; i < n; i++) { const a = i / n * TAU + .4, p = r + 4 * k; d += `M${x + p * cos(a)} ${y + p * sin(a)}l${3 * cos(a)} ${3 * sin(a)}`; } stroke(L, d, 1, 1 - k); };

// ---- surprises. A toy sets o.react to a reaction, or [reaction, the one after], o.flee when it makes a run for it, and o.gone when it is over
function surprises(o, me) {
  const R = reactions(); let fl = 0, gone = 0;
  me.miss = () => R.go(o.air ? 'leap' : 'peek', 'tilt');
  return { R, get k() { return fl; }, get gone() { return gone > 0; },
    step(cat, dt) {
      if (o.react) { R.go(...[].concat(o.react)); o.react = ''; }
      if (o.flee) { fl += dt / .5; if (fl > .7 && o.flee === 1) { o.flee = 2; me.low = !o.air; me.chase = (L, F, x, r, T) => { L.save(); F.save(); const dx = x - o.x, dy = o.air ? 4 * sin(T * 3) : 0; L.translate(dx, dy); F.translate(dx, dy); if (o.roam) o.roam(r); o.draw(L, F, T); L.restore(); F.restore(); }; } }
      if (o.gone || fl > 1) { gone += dt; if (gone > 3.4) me.end = true; }
      R.step(cat, dt);
    },
    draw(L, F, T) { if (fl >= 1) return; const q = fl * fl; L.save(); F.save(); const a = L._a; L._a = F._a = a * (1 - sm(fl)); L.translate(34 * q, o.air ? -14 * q : 0); F.translate(34 * q, o.air ? -14 * q : 0); o.draw(L, F, T); L._a = F._a = a; L.restore(); F.restore(); },
  };
}

// ---- the ways to play
const fade = (T, dur) => min(sm(T / .8), 1 - sm((T - dur + 1.1) / 1));
// sits up and swats at something in front of its face
const swat = (make, dur = 11, every = 1.6) => () => {
  const o = make(), me = {}, Q = surprises(o, me), R = Q.R; let T = 0, seen = -1, hit = 0;
  return Object.assign(me, {
    dur, room: 86,
    step(cat, dt) {
      T += dt; this.a = fade(T, dur); const up = T > 1.1 && T < dur - 2.4 && !R.busy && !Q.gone && !o.flee, n = floor(T / every), q = T / every - n;
      if (up && cat.name !== 'bat') cat.do('bat'); if (!up && cat.name !== 'sit') cat.do('sit');
      hit = up && cat.ready && q > .55 ? sin((q - .55) / .45 * PI) : 0;
      const now = hit > 0 && q > .7 && n !== seen; if (now) seen = n;
      o.step(T, dt, now); Q.step(cat, dt); const [x, y] = o.eye || [o.x, o.y];
      cat.extra = (g) => {
        const dy = clamp((y - g.head[1]) / 30, -1.2, 1.2); g.turn = 0; g.head[2] = -.16 + dy * .2; g.head[0] += clamp((x - 124) * .12, -3, 4);
        if (up) { REACH.forEach((m, i) => { g.nf[i][0] += m * lerp(-9, 9, hit); g.nf[i][1] += m * lerp(17, clamp(y - 42, -8, 12), hit); }); g.body[4][1] -= hit * 2; g.body[5][1] -= hit * 2; g.head[1] -= hit * 2; }
        R.pose(g);
      };
    },
    draw(L, F) { Q.draw(L, F, T); },
  });
};
// stays sitting and pats something on the floor. px, py: where the paw lands
const tap = (make, dur = 11, every = 2.1, px = 105, py = 88) => () => {
  const o = make(), me = {}, Q = surprises(o, me), R0 = Q.R; let T = 0, seen = -1, r = 0;
  return Object.assign(me, {
    dur, room: 86,
    step(cat, dt) {
      T += dt; this.a = fade(T, dur); const up = T > 1 && T < dur - 1.8 && !(o.stop && o.stop()) && !R0.busy && !Q.gone && !o.flee, n = floor(T / every), q = T / every - n;
      if (cat.name !== 'sit') cat.do('sit'); const go = up && cat.ready && q > .4 && q < .9 ? sin((q - .4) / .5 * PI) : 0; r += (go - r) * (1 - exp(-dt * 22));
      const now = go > 0 && q > .62 && n !== seen; if (now) seen = n;
      o.step(T, dt, now); Q.step(cat, dt); const [x, y] = o.eye || [o.x, o.y], R = sm(r);
      cat.extra = (g) => {
        g.turn = o.coy ? 1.1 : 0; if (!o.coy) g.head[2] = clamp((y - 45) / 105, -.25, .4); g.head[0] += 3 + clamp((x - 120) * .08, -1, 2); g.head[1] += clamp((y - 45) * .09, -2, 5);
        g.raise = R > .12 ? 1 : 0; REACH.forEach((m, i) => { const J = g.nf[i]; J[0] += m * R * (px - 80); J[1] += m * (R * (py - 96) - 9 * sin(PI * min(1, r * 1.1)) * (1 - R)) - (i === 1 ? 5 * R : 0); });
        g.body[4][0] += 2.5 * R; g.body[5][0] += 3.5 * R; g.head[0] += 2 * R;
        R0.pose(g);
      };
    },
    draw(L, F) { Q.draw(L, F, T); },
  });
};
// sits and follows it with its head
const watch = (make, dur = 13) => () => {
  const o = make(), me = {}, Q = surprises(o, me); let T = 0;
  return Object.assign(me, {
    dur, room: 86,
    step(cat, dt) {
      T += dt; this.a = fade(T, dur); if (cat.name !== 'coffee') cat.do('coffee'); o.step(T, dt); Q.step(cat, dt);
      cat.extra = (g) => { const [x, y] = o.eye; g.turn = 0; g.head[2] = clamp((y - 48) / 95, -.3, .35); g.head[0] += clamp((x - 128) * .12, -3, 3) + (o.lean || 0) * 8; g.head[1] += clamp((y - 48) * .07, -3, 4) + (o.lean || 0) * 5; g.body[5][0] += (o.lean || 0) * 4; Q.R.pose(g); };
    },
    draw(L, F) { Q.draw(L, F, T); },
  });
};

export const BOX = {
  // ---- in the air
  feather: swat(() => { let a = 0, v = 0, up = 0, when = rnd(4, 6.5); return { x: 124, y: 42,
    step(T, dt, hit) { if (hit) v += 2.1; v += (-9 * (a - .18 * sin(T * 1.4)) - 1.3 * v) * dt; a += v * dt; if (T > when) { when = 99; up = 1.5; this.react = ['leap', 'tilt']; } up = max(0, up - dt); const u = sm((1.5 - up) / .22) * sm(up / .5) * (up > 0 ? 1 : 0); this.x = 124 + 30 * sin(a); this.y = 12 + 30 * cos(a) - 22 * u; },
    draw(L, F) { stroke(L, `M152 34L132 10Q${130 + 10 * sin(a * .5)} 26 ${this.x} ${this.y}`); at(L, F, this.x, this.y, -a * 1.2 + .3, () => { solid(L, F, 'M0 0C-7 5-7 14-1 21C6 15 7 6 0 0Z', C.red); stroke(L, 'M0 0L-1 25M0 8L-4 6M0 12L4 9M-1 16L-4 13', .8); }); } }; }),
  bubbles: swat(() => { const b = [0, 1, 2, 3].map((i) => ({ x: 122 + i * 8, y: 88 - i * 19, r: 4.5 + (i * 7 % 4), p: 0 })), when = rnd(3.5, 6); let pop = 0; return { x: 124, y: 44,
    step(T, dt, hit) {
      if (!pop && T > when) { pop = 1; b[0].p = 0; b[0].x = 122; b[0].y = 58; } if (pop === 1) { const q = b[0], f = 1 - exp(-dt * 2.6); q.x += (98 - q.x) * f; q.y += (36 - q.y) * f; q.p = 0; if (q.x < 101.5) { pop = 2; q.p = .01; this.react = ['sneeze', 'tilt']; } }
      b.forEach((q, i) => { if (q.p) { q.p += dt * 3; if (q.p > 1.6) { q.p = 0; q.y = 92; q.x = 120 + random() * 22; } } else { q.y -= (9 + i * 1.5) * dt; q.x += 4 * cos(T * 1.3 + i * 2) * dt; if (q.y < 14) q.p = .01; } });
      const n = b.filter((q) => !q.p).sort((m, o) => pop === 1 ? (o === b[0]) - (m === b[0]) : Math.hypot(m.x - 121, m.y - 42) - Math.hypot(o.x - 121, o.y - 42))[0]; if (n) { this.x = n.x; this.y = n.y; if (hit && n.y < 66 && n.x < 136) n.p = .01; } },
    draw(L, F) { b.forEach((q) => { if (q.p) ticks(L, q.x, q.y, q.r - 2, q.p, 7); else { const d = cir(q.x, q.y, q.r); fill(F, d, C.blue, .35); stroke(L, d, .9); stroke(L, `M${q.x - q.r * .55} ${q.y - q.r * .1}q0 ${-q.r * .45} ${q.r * .45} ${-q.r * .5}`, .8); } }); } }; }),
  balloon: swat(() => { let vx = 0, vy = 0, n = 0, k = 0, end = 0; const last = 2 + floor(random() * 3), burst = random() < .5; return { x: 128, y: 38,
    step(T, dt, hit) { if (k) { k += dt; if (!burst) { const a = k * 8.5; this.x = 128 + 13 * sin(a) * min(1, k * 2); this.y = max(-30, 38 + 10 * sin(a * .7) - 44 * k * k); } return; } if (hit) { n++; vx += 26; vy -= 22; } if (n >= last) { if ((end += dt) > .1) { k = .001; this.gone = 1; this.react = burst ? ['startle', 'tilt'] : ['flinch', 'leap']; } } vx += (-5 * (this.x - 128) - 1.6 * vx) * dt; vy += (-5 * (this.y - 38) - 1.6 * vy) * dt; this.x += vx * dt; this.y += vy * dt + 2 * cos(T * 1.5) * dt; },
    draw(L, F, T) { if (k && burst) { const x = this.x, y = this.y; ticks(L, x, y, 8, k * 2.2, 9); if (k < 2) for (let i = 0; i < 5; i++) at(L, F, x + (i - 2) * 9 * sm(k * 2.5) + 2 * sin(k * 5 + i), min(97, y + 70 * k * k * (.6 + i * .12) - 10 * sin(min(PI, k * 8))), k * 4 + i, () => solid(L, F, 'M-3-2Q0-4 3-1L1 3Q-2 2-3-2Z', C.red), 1 - sm((k - 1.4) / .6)); return; } if (k > 1.6) return; const s = k ? 1 - .55 * k / 1.6 : 1; if (k) for (let i = 1; i < 4; i++) stroke(L, cir(128 + 13 * sin((k - i * .07) * 8.5), max(-26, 38 + 10 * sin((k - i * .07) * 5.95) - 44 * k * k) + 14, .8), .8, .7); at(L, F, this.x, this.y, k ? k * 8.5 : vx * .012, () => { stroke(L, `M0 13C${4 * sin(T * 2)} 22 ${-5 * sin(T * 2 + 1)} 32 ${3 * sin(T * 1.6)} 42`, .8); solid(L, F, 'M0-13C9-13 11-5 9 1C7 7 3 10 0 11C-3 10-7 7-9 1C-11-5-9-13 0-13Z', C.red); solid(L, F, 'M0 11L-2.5 14H2.5Z', C.red); stroke(L, 'M-5-5Q-4-9 0-9.5', .8); }, s); } }; }),
  bee: swat(() => { const tr = []; let z = 0, t = 0, n = 0; const when = rnd(3.5, 6); return { x: 126, y: 36,
    step(T, dt, hit) { if (hit) z = 1; z *= exp(-dt * 1.6); t += dt * (1.3 + 3 * z); this.x = 129 + 12 * sin(t); this.y = 36 + 9 * sin(t * 2) - 6 * z; const D = sm((T - when) / .3) * (1 - sm((T - when - .42) / .4)); this.x = lerp(this.x, 101, D); this.y = lerp(this.y, 36, D); if (!n && T > when + .2) { n = 1; z = 1; this.react = ['flinch', 'perk']; } tr.push([this.x, this.y]); if (tr.length > 46) tr.shift(); },
    draw(L, F, T) { for (let i = 2; i < tr.length - 10; i += 6) stroke(L, cir(tr[i][0], tr[i][1], .35), 1, i / 60); at(L, F, this.x, this.y, .25 * cos(t * 2), () => { const w = .5 + .5 * abs(sin(T * 40)); for (const s of [-1, 1]) at(L, F, 0, -3, s * .5, () => { fill(F, cir(0, -4.5, 2.6, 4.5), C.blue, .4); stroke(L, cir(0, -4.5, 2.6, 4.5), .8); }, w, 1); solid(L, F, cir(0, 0, 6.5, 4.6), C.yellow); stroke(L, 'M-1.5-4.3V4.3M2-4.2V4.2M-4.8-3C-6-5-7-6-8-6M-6.4 0L-6.3 0', 1.1); }, cos(t) < 0 ? 1 : -1, 1); } }; }),
  plane: swat(() => { let t = 2, b = 0; const when = rnd(4.5, 7); return { x: 130, y: 36, air: 1,
    step(T, dt, hit) { if (T > when && !this.flee) { this.flee = 1; this.react = 'perk'; } if (hit) b = 1; b *= exp(-dt * 1.4); t += dt * (1.1 + 2.4 * b); this.x = 131 + 13 * cos(t); this.y = 36 + 15 * sin(t); },
    roam() { t = -PI / 2; this.x = 131; this.y = 21; this.still = 1; },
    draw(L, F) { const a = t + PI / 2; if (!this.still) stroke(L, `M${131 + 13 * cos(t - .75)} ${36 + 15 * sin(t - .75)}A13 15 0 0 0 ${131 + 13 * cos(t - 1.5)} ${36 + 15 * sin(t - 1.5)}`, .7, .35); at(L, F, this.x, this.y, a, () => { solid(L, F, 'M12 0L-8-8L-4 0Z', C.cream); solid(L, F, 'M12 0L-4 0L-8 6Z', C.grey); }); } }; }),
  leaf: swat(() => { let v = 8; const when = rnd(4.5, 7); return { x: 126, y: 14, air: 1,
    step(T, dt, hit) { if (T > when && !this.flee) { this.flee = 1; this.react = 'perk'; } if (hit) v = -34; v += (9 - v) * dt * 1.7; this.y = clamp(this.y + v * dt, 12, 70); this.x = 127 + 9 * sin(T * 1.7); }, roam() { this.x = 127; this.y = 52; },
    draw(L, F, T) { at(L, F, this.x, this.y, .7 * cos(T * 1.7), () => { solid(L, F, 'M-10 3C-7-6 3-9 11-5C9 4 0 9-10 3Z', C.amber); stroke(L, 'M-14 5C-8 2 2-1 8-3.5M-3 1L-2-4M2-1L5 3', .8); }); } }; }),
  firefly: swat(() => { let z = 0, n = 0, dark = 0; const when = rnd(3.5, 5.5); return { x: 126, y: 36,
    step(T, dt, hit) { if (hit) z = 1; z *= exp(-dt * 1.8); this.x = 128 + 8 * sin(T * .9) + 4 * sin(T * 2.3) + 8 * z; this.y = 36 + 7 * sin(T * 1.2) + 3 * sin(T * 3.1) - 10 * z; const q = T - when; dark = sm(q / .2) * (1 - sm((q - 1.9) / .1)); if (!n && q > .2) { n = 1; this.react = 'peek'; } if (n === 1 && q > 1.95) { n = 2; this.react = ['startle', 'tilt']; } const near = sm((q - .3) / .2) * (1 - sm((q - 2.3) / 1)); this.x = lerp(this.x, 102, near); this.y = lerp(this.y, 20, near); },
    draw(L, F, T) { if (dark > .9) return; const g = dark ? 1 - dark : .35 + .65 * max(0, sin(T * 2.6)); fill(F, cir(this.x - 2, this.y + 1, 12), C.yellow, .22 * g); fill(F, cir(this.x - 2, this.y + 1, 7), C.yellow, .45 * g); at(L, F, this.x, this.y, -.3, () => { stroke(L, `M0-2C${-4 - 3 * abs(sin(T * 30))}-9 3-11 3-3`, .8); solid(L, F, cir(0, 0, 5, 2.7), C.yellow); stroke(L, 'M1.6-2.6V2.6M4.5-1.5C6-3 7-3 8-3', .9); }); } }; }),
  cursor: swat(() => { let tx = 126, ty = 38, k = 1, n = 0; return { x: 140, y: 20, eye: [126, 38],
    step(T, dt, hit) { if (hit) { k = 0; n++; tx = [142, 122, 136, 124][n % 4]; ty = [24, 46, 50, 34][n % 4]; if (n === 3) { ty = 4; tx = 128; this.react = ['leap', 'tilt']; } } k = min(1, k + dt * 2.2); const f = 1 - exp(-dt * 5); this.x += (tx - this.x) * f; this.y += (ty - this.y) * f; this.eye = [this.x, this.y]; },
    draw(L, F) { ticks(L, this.x, this.y, 4, k); at(L, F, this.x, this.y, 0, () => solid(L, F, 'M0 0V16L4 12.4L6.6 18.4L9.6 17L7 11.2H12.2Z', C.cream), 1 - .12 * sin(PI * k)); } }; }),

  // ---- on the floor
  yarn: tap(() => { let v = 0, r = 0, n = 0; const last = 2 + floor(random() * 2); return { x: 116, y: 89, roam(d) { this.x = 116; r = d * .8; },
    step(T, dt, hit) { if (hit && ++n >= last) { v = 150; this.flee = 1; this.react = 'perk'; } else if (hit) v = 58; v += (-3.2 * (this.x - 116) - 2.2 * v) * dt; this.x += v * dt; r += v * dt / 9; },
    draw(L, F) { stroke(L, `M${this.x - 2} 98C${this.x - 8} 99 ${lerp(108, this.x, .3)} 95 104 98.5`, .9); at(L, F, this.x, 89, r, () => { solid(L, F, cir(0, 0, 9.2), C.red); stroke(L, 'M-8-4C-2-8 5-5 8 3M-9 1C-3-4 4-1 5 7M-6 7C-4 1 1 2 1 9M2-9C6-7 8-3 9-1', .8); }); } }; }),
  ball: tap(() => { let v = 0, vy = 0, h = 0, r = 0, n = 0; const last = 2 + floor(random() * 3); return { x: 115, y: 92, roam(d) { this.x = 115; r = d; this.y = 91.5 - 13 * abs(sin(d * .55)); },
    step(T, dt, hit) { if (hit) { v = 60; vy = 74; if (++n >= last) { v = 150; vy = 95; this.flee = 1; this.react = 'perk'; } } v += (-3 * (this.x - 115) - 2 * v) * dt; this.x += v * dt; r += v * dt / 7; vy -= 210 * dt; h += vy * dt; if (h < 0) { h = 0; vy = vy < -14 ? -vy * .62 : 0; } this.y = 91.5 - h; },
    draw(L, F) { at(L, F, this.x, this.y, r, () => { solid(L, F, cir(0, 0, 7), C.green); stroke(L, 'M-5.5-4.3C-1-2-1 3-5 5M5.5-4.3C1-2 1 3 5 5', .8); }); } }; }),
  pencil: tap(() => { let k = 1, n = 0; return { x: 124, y: 93,
    step(T, dt, hit) { if (hit) { k = 0; n++; this.react = n === 1 ? ['flinch', 'tilt'] : ''; } k = min(1, k + dt * 1.25); this.y = 94.5 - 22 * sin(PI * k) * (1 - .2 * k); },
    draw(L, F) { at(L, F, 125, this.y, sm(k) * TAU, () => { solid(L, F, 'M-17-3H11V3H-17Z', C.yellow); solid(L, F, 'M11-3L19 0L11 3Z', C.cream); solid(L, F, 'M-17-3H-21Q-22.5-3-22.5 0Q-22.5 3-21 3H-17Z', C.pink); stroke(L, 'M16.5-1.1L19 0L16.5 1.1M-16-1H10', .8); }); } }; }),
  jack: tap(() => { let u = 0, v = 0, on = 0, n = 0; return { x: 122, y: 80,
    step(T, dt, hit) { if (hit) { on = 1 - on; if (on) this.react = n++ ? 'flinch' : ['startle', 'tilt']; } v += (170 * (on - u) - 7 * v) * dt; u += v * dt; if (u < 0) { u = 0; v = max(0, v); } this.y = 80 - 26 * u; },
    draw(L, F, T) { const h = 28 * u, w = 2.5 * sin(T * 6) * u; if (u > .06) { let d = `M122 82`; for (let i = 1; i <= 8; i++) d += `L${122 + (i % 2 ? 5 : -5) + w * i / 8} ${82 - h * i / 8}`; stroke(L, d, .9); at(L, F, 122 + w, 80 - h, w * .05, () => { solid(L, F, 'M0-15L2.5-9.5L8.5-9L4-5L5.5 1L0-2L-5.5 1L-4-5L-8.5-9L-2.5-9.5Z', C.yellow); }, .5 + .5 * min(1, u)); } solid(L, F, box(111, 80, 22, 17.5, 1.5), C.blue); stroke(L, u > .1 ? 'M133 80L142 73' : 'M110 79.5H134'); stroke(L, 'M122 84.5L126 89L122 93.5L118 89Z', .8); } }; }, 11.5, 1.9, 103, 82),
  dominoes: tap(() => { let f = -1; const a = Array(6).fill(0); return { x: 118, y: 88, stop: () => false,
    step(T, dt, hit) { if (hit && a[0] < .05) f = 0; if (f >= 0) { const b = f; f += dt; if (b < .75 && f >= .75) this.react = ['flinch', 'tilt']; } a.forEach((v, i) => { const down = f > i * .13 && f < 2.6 + (5 - i) * .12, t = down ? (i === 5 ? 1.5 : 1.02) : 0; a[i] += (t - v) * (1 - exp(-dt * (down ? 11 : 6))); }); if (f > 4) f = -1; this.x = f < 0 ? 114 : min(140, 112 + f * 45); },
    draw(L, F) { a.forEach((r, i) => at(L, F, 112 + i * 5.1, 97.5, r, () => { solid(L, F, box(-3, -17, 3, 17, .8), [C.cream, C.red, C.cream, C.green, C.cream, C.blue][i]); })); } }; }, 13, 4.4, 106, 86),
  wobbler: tap(() => { let a = 0, v = 0, n = 0, t = 9; return { x: 120, y: 84,
    step(T, dt, hit) { if (hit) { n++; t = 0; v += n % 2 ? 5.4 : 8; } const b = t; t += dt; if (n && n % 2 === 0 && b < .62 && t >= .62) this.react = ['flinch', 'tilt']; v += (-34 * a - 1.5 * v) * dt; a += v * dt; this.x = 120 + 14 * sin(a); },
    draw(L, F) { at(L, F, 120 + a * 8, 97.5, a, () => { solid(L, F, 'M0-29C7-29 8-21 7.5-18C11-14 12-8 9-3C6 1-6 1-9-3C-12-8-11-14-7.5-18C-8-21-7-29 0-29Z', C.red); fill(F, 'M-9.8-9C-5-6 5-6 9.8-9C11-5 8-1 5-.5C1 .4-1 .4-5-.5C-8-1-11-5-9.8-9Z', C.cream); stroke(L, 'M-9.8-9C-5-6 5-6 9.8-9M-2.5-22V-21M2.5-22V-21M-1.5-18.5Q0-17 1.5-18.5', .9); }); } }; }, 11, 2.6, 106, 80),
  // the classic: one small push at a time, off the edge, then not a care in the world
  mug: tap(() => { let n = 0, px = 112, x = 112, y = 0, vy = 0, r = 0, t = 0; return { x: 116, y: 66, stop: () => n >= 3,
    step(T, dt, hit) { if (hit) { n++; px = [112, 117, 122, 135][n]; } x += (px - x) * (1 - exp(-dt * 9)); if (n >= 3 && x > 129) { t += dt; vy += 260 * dt; y = min(18.8, y + vy * dt); r = min(1.57, r + dt * 5); if (y > 18 && !this.crash) { this.crash = 1; this.react = 'startle'; } this.coy = t > 3.2; } this.x = x; this.y = 66 + y; },
    draw(L, F, T) { stroke(L, 'M105 74H130M109 74V98M126 74V98'); if (!t) steam(L, x, 60, T, 0, .8); at(L, F, x, 74 + y, r, () => { solid(L, F, 'M-5-11H5V-2Q5 0 3 0H-3Q-5 0-5-2Z', C.blue); stroke(L, 'M5-9C10-9 10-3 5-3'); }); if (y > 18) { const k = sm((t - .4) / .6); fill(F, `M${140} 98.5Q${140 + 5 * k} 96 ${140 + 10 * k} 98.5Z`, C.brown); ticks(L, 137, 92, 7, (t - .42) * 2.4, 5); } } }; }, 13, 1.9, 103, 68),
  top: tap(() => { let w = 14, p = 0, r = 0, f = 0; const when = rnd(4.5, 6.5); return { stop: () => f > 0, x: 120, y: 86,
    step(T, dt, hit) { if (T > when) { if (!f) { this.react = ['perk', 'peek']; } f = min(1, f + dt * 1.6); w *= exp(-dt * 2.5); } if (hit) w = 26; w += ((f ? 0 : 7) - w) * dt * .5; p += dt * 5; r += w * dt; this.x = 121 + 5 * sin(T * .8); },
    draw(L, F, T) { at(L, F, this.x, 98, sin(p) * max(0, .24 - w * .0075) * (1 - f) + f * (.95 + .12 * sin(T * 9) * exp(-max(0, T - when - .6) * 2)), () => { solid(L, F, 'M0 0L-12-13Q0-19 12-13Z', C.green); fill(F, 'M-7.5-8H7.5L12-13Q0-9-12-13Z', C.yellow); for (let i = 0; i < 3; i++) { const s = sin(r + i * 2.09); if (cos(r + i * 2.09) > 0) stroke(L, `M${11 * s}-13.5L${1 * s}-2`, .8); } stroke(L, 'M0-16V-23M-2-23H2', 1.3); }); } }; }, 11, 2.4, 105, 85),
  blocks: tap(() => { let n = 0, k = 0, w = 0; const E = [[120, 98, 0], [136, 98, 1.571], [146, 98, 3.142]]; return { x: 120, y: 76, stop: () => n >= 3,
    step(T, dt, hit) { if (hit) { n++; w = 1; } if (k > .45 && !this.crash) { this.crash = 1; this.react = ['startle', 'tilt']; } w *= exp(-dt * 2.2); if (n >= 3) k = min(1, k + dt * 1.7); this.x = 120 + 16 * k; this.y = 74 + 16 * k; },
    draw(L, F, T) { [C.yellow, C.red, C.blue].forEach((c, i) => { const s = i * 1.3 * w * sin(T * 13) + i * n * .7, q = k * k, [ex, ey, er] = E[i]; at(L, F, lerp(120 + s, ex, k), lerp(98 - i * 13 - 6.5, ey - 6.5, q) - (i ? 6 * sin(PI * k) : 0), er * k, () => { solid(L, F, box(-6.5, -6.5, 13, 13, 1.5), c); stroke(L, [cir(0, 0, 3), 'M0-3.5L3.5 3H-3.5Z', 'M-3-3H3V3H-3Z'][i], .8); }); }); } }; }, 10.5, 1.9, 107, 72),
  toggle: tap(() => { let on = 0, u = 0, v = 0, n = 0; const when = rnd(4.6, 6.4); return { x: 122, y: 86,
    step(T, dt, hit) { if (hit) on = 1 - on; if (!n && T > when) { n = 1; on = 1 - on; this.react = ['startle', 'tilt']; } v += (190 * (on - u) - 19 * v) * dt; u += v * dt; this.x = 116 + 14 * u; },
    draw(L, F) { const d = box(108, 80, 32, 17, 8.5); fill(F, d, C.grey, 1 - clamp(u, 0, 1)); fill(F, d, C.green, clamp(u, 0, 1)); stroke(L, d); solid(L, F, cir(116.5 + 15 * u, 88.5, 6), '#FFFFFF'); } }; }, 11, 1.9, 106, 86),

  // ---- worth a leap
  mouse: stalk((L, F, c, T) => at(L, F, c.x, 98, 0, () => { const v = abs(c.v) > 4; stroke(L, `M-9-2C-15-1-15-7-21${-5 + 2 * sin(T * (v ? 20 : 3))}`, .9); solid(L, F, 'M-9-1C-10-9-2-13 5-9C9-7 12-4 13-1.5Q13 0 11 0H-8Q-9 0-9-1Z', C.grey); solid(L, F, cir(3, -9.5, 2.8), C.pink, .9); stroke(L, 'M8.5-5V-4.5M-3-11V-15M-5.5-15H-.5M13-1.5L15-2', .9); }, c.v < 0 ? -1 : 1, 1)),
  laser: stalk((L, F, c, T) => { const x = c.x + 3 * sin(T * 9) + 2 * sin(T * 5.3), y = 97 - 1.2 * abs(sin(T * 7)); fill(F, cir(x, y, 7, 3.4), '#E2543F', .25); fill(F, cir(x, y, 3.2, 1.8), '#E2543F'); }, 78),
  paper: stalk((L, F, c) => at(L, F, c.x, 90.5 - abs(sin(c.r)) * 5, c.r, () => { solid(L, F, 'M-7-3L-3-8L3-7L8-3L6 4L2 8L-5 6L-8 2Z', C.cream); stroke(L, 'M-7-3L-1-1L3-7M-1-1L-5 6M-1-1L6 4M2 1L8-3', .8); })),
  ladybird: stalk((L, F, c, T) => at(L, F, c.x, 98, 0, () => { const s = abs(c.v) > 4 ? sin(T * 30) : 0; stroke(L, `M-4 0l${-1.5 + s} 1M0 0l${s} 1.2M4 0l${1.5 + s} 1M8-4C10-7 11-7 12-7`, .9); solid(L, F, 'M5-5Q10-5 10-1Q9 0 5 0Z', C.brown); solid(L, F, 'M-8 0C-9-11 6-12 7 0Z', C.red); fill(F, cir(-3.5, -4, 1.4) + cir(1.5, -6, 1.3) + cir(3, -2.5, 1.2), C.brown); stroke(L, 'M-1-8.5L0 0', .8); }, c.v < 0 ? -1 : 1, 1), 50),

  // ---- an uninvited fly: it zips about, stops dead, lands on the cat's nose, and has to go
  fly: () => {
    const R = reactions(), b = { x: 172, y: 10 }, go = [[132, 30], [112, 12], [140, 52], [118, 26], [136, 18]], land = rnd(5.2, 6.4); let T = 0, n = 0, i = -1, ch = 0, me;
    return (me = {
      dur: 11.5, room: 86, air: 1, miss() { R.go('leap', 'tilt'); },
      step(cat, dt) {
        T += dt; const wash = T < 1.5; if (wash && cat.name !== 'groom') cat.do('groom'); if (!wash && cat.name !== 'sit') cat.do('sit');
        if (T > 1.5 && !n) { n = 1; R.go('perk'); }
        const k = floor((T - 1.2) / .85), on = T > land && T < land + 1.7, q = on ? [98, 36] : go[((k % 5) + 5) % 5]; if (k !== i) i = k;
        if (n === 1 && T > land + 1.1) { n = 2; R.go('sneeze'); } const away = sm((T - land - 1.75) / .5);
        const f = 1 - exp(-dt * 9); if (T > 1.2) { b.x += (q[0] + (on ? 0 : 1.5 * sin(T * 23)) - b.x) * f; b.y += (q[1] + (on ? 0 : 1.5 * cos(T * 19)) - b.y) * f; }
        if (n === 2 && away > .5 && !ch) { ch = 1; me.chase = (L, F, x, r, t) => me.bug(L, x + 4 * sin(t * 9), 42 + 9 * sin(t * 4), 1); }
        this.a = sm((T - 1.2) / .3) * (1 - away); if (T > land + 6) this.end = true; R.step(cat, dt); this.on = on;
        cat.extra = (g) => { if (T > 1.5) { g.turn = 0; const s = 1 - away; g.head[2] = clamp((b.y - 40) / 80, -.3, .25) * s; g.head[0] += clamp((b.x - 120) * .1, -2, 3) * s; if (on && !R.busy) { g.head[0] = 82; g.head[1] = 39; g.head[2] = .06; g.ear = .8; } } R.pose(g); };
      },
      bug(L, x, y, fl) { stroke(L, cir(x, y, 1.9, 1.5), 1.6); stroke(L, fl ? `M${x} ${y - 1}l${-3 - sin(T * 60)} -4M${x} ${y - 1}l${3 + sin(T * 60)} -4` : `M${x} ${y - 1}l-4 -1.5M${x} ${y - 1}l-3 -3`, .8); },
      draw(L) { this.bug(L, b.x, b.y - (this.on ? 1 : 0), !this.on); },
    });
  },

  // ---- just watching
  fishbowl: watch(() => ({ eye: [130, 80], at: rnd(6, 8.5), n: 0,
    step(T) { const j = T - this.at; this.j = j > 0 && j < .95 ? j / .95 : 0; if (!this.n && j > .5) { this.n = 1; this.react = ['flinch', 'peek']; } this.x = 131 + 8.5 * sin(T * .9); this.y = 82 + 3 * sin(T * 1.7); this.eye = [this.x, this.y]; if (this.j) { this.x = lerp(122, 140, this.j); this.y = 80 - 46 * sin(PI * this.j); this.eye = [this.x, this.y]; } this.lean = .6 * sm((T - 3) / 1) * (1 - sm((T - this.at) / .2)); },
    draw(L, F, T) { const d = 'M121 63C112 70 111 88 121 97H141C151 88 150 70 141 63Z'; fill(F, 'M114.5 74Q122 72 131 74T147.5 74C149 83 147 91 141 97H121C115 91 113 83 114.5 74Z', C.blue, .5); stroke(L, d); stroke(L, `M119 63H143M114.5 74Q122 ${72 + sin(T * 2)} 131 74T147.5 74M140 97C138 91 142 89 139 84`, .9); { const s = T - this.at; for (const [x, q] of [[122, s - .12], [140, s - .9]]) if (q > 0 && q < .6) for (let i = 0; i < 4; i++) stroke(L, cir(x + (i - 1.5) * 18 * q, 72 - 60 * q * (1 - q / .5) * (1 + .3 * (i % 2)), .9), .8, 1 - q / .6); } at(L, F, this.x, this.y, this.j ? -1.2 * cos(PI * this.j) : 0, () => { solid(L, F, `M6 0C3-5-3-4-5 0L-10 ${-4 + sin(T * 9)}V${4 + sin(T * 9)}L-5 0C-3 4 3 5 6 0Z`, C.amber); stroke(L, 'M2.5-1V-.6', 1.2); }, this.j || cos(T * .9) > 0 ? 1 : -1, 1); for (let i = 0; i < 2; i++) { const k = (T * .4 + i * .5) % 1; stroke(L, cir(137 + 3 * i, 88 - 13 * k, 1.1), .7, sin(PI * k)); } } }), 14),
  flower: watch(() => ({ eye: [130, 76], n: 0,
    step(T) { if (!this.n && T > 9.3) { this.n = 1; this.react = ['sneeze', 'tilt']; } this.g = sm((T - .8) / 5); this.b = sm((T - 5.4) / 1.6); this.eye = [130, 84 - 24 * this.g]; this.lean = sm((T - 8) / 1) * (1 - sm((T - 9.7) / .3)); },
    draw(L, F, T) { const g = this.g, s = 2 * sin(T * 1.3) * g, y = 84 - 27 * g; stroke(L, `M131 84Q${130 - s} ${84 - 13 * g} ${131 + s} ${y}`, 1.2); for (const [m, k] of [[-1, .35], [1, .6]]) if (g > k) at(L, F, 131, 84 - 27 * g * k, 0, () => solid(L, F, 'M0 0C3-6 9-6 12-4C9 1 4 2 0 0Z', C.green), m * sm((g - k) * 4), sm((g - k) * 4)); if (g > .3) at(L, F, 131 + s, y, s * .05, () => { const b = this.b; if (b > .05) for (let i = 0; i < 6; i++) at(L, F, 0, 0, i * TAU / 6, () => solid(L, F, 'M0 0C-5-4-4-10 0-10.5C4-10 5-4 0 0Z', C.pink, .9), b); solid(L, F, cir(0, 0, 3 + .4 * b), b > .4 ? C.yellow : C.green); }); solid(L, F, 'M121 84H141L138 98H124Z', C.red); solid(L, F, box(119.5, 81, 23, 5, 1), C.red); puff(L, 118, 52, (T - 9.1) / 1); } }), 14),
  metronome: watch(() => ({ eye: [130, 70], at: rnd(4, 5.5), p: 0, n: 0,
    step(T, dt) { const q = T > this.at && T < this.at + 3; if (q && !this.n) { this.n = 1; this.react = 'perk'; } if (!q && this.n === 1) { this.n = 2; this.react = ['flinch', 'tilt']; } this.p += dt * (q ? 10 : 3.1); this.r = .42 * sin(this.p); this.eye = [131 + 34 * this.r, 64]; },
    draw(L, F) { solid(L, F, 'M126 62H136L143 98H119Z', C.amber); stroke(L, 'M121 89H141'); at(L, F, 131, 88, this.r, () => { stroke(L, 'M0 0V-34', 1.2); solid(L, F, 'M-3.5-27H3.5L2.5-21H-2.5Z', C.brown); }); } }), 11),
  toaster: watch(() => { let u = 0, v = 0, n = 0; return { eye: [130, 78],
    step(T, dt) { const k = floor((T - .2) / 3.8), up = T > 4 && (T - .2) % 3.8 < 1.7; if (up && n !== k) { this.react = n ? 'flinch' : ['startle', 'tilt']; n = k; v = 190; } v += (up ? -520 : 0) * dt; if (up) { u = max(9, u + v * dt); if (u === 9) v = 0; } else { u += (0 - u) * (1 - exp(-dt * 5)); } this.u = u; this.eye = [131, 76 - u]; },
    draw(L, F, T) { [124, 133].forEach((x) => { const y = 76 - u; if (u > 1) solid(L, F, `M${x - 4} 80V${y - 1}C${x - 7} ${y - 8} ${x + 10} ${y - 8} ${x + 7} ${y - 1}V80Z`, C.amber); }); solid(L, F, box(114, 78, 34, 19.5, 5), C.blue); stroke(L, `M148 ${84 + 5 * (u < 4 ? 1 : 0)}H152M119 97.5V99M143 97.5V99M120 91H128`); if (u < 4) [125, 137].forEach((x, i) => steam(L, x, 75, T, i, .7)); } }; }, 13),
};
