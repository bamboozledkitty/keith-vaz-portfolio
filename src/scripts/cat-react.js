// What the cat does when something sudden happens. Each reaction lies on top of whatever it was doing,
// so it can be caught out in the middle of anything and then carry on.
import { sm, lerp } from './cat-rig.js';

const { sin, max, min, PI } = Math;
// rises between a and b, holds, falls between c and d
const env = (t, a, b, c, d) => sm((t - a) / (b - a)) * (1 - sm((t - c) / (d - c)));
const PAW = [0, .25, .6, 1, 1], LEGS = ['nf', 'ff', 'nh', 'fh'];
const shift = (g, x) => { for (const k of ['body', 'tail', ...LEGS]) g[k].forEach((q) => { q[0] += x; }); g.head[0] += x; };
// how long each lasts, how long the paws stay busy, and how sharply it happens
const KIND = { startle: [3.1, 1.6, 2], flinch: [.95, .6, 2.4], sneeze: [1.35, 1.2, 1.5], tilt: [1.8, .4, 1], leap: [1.5, 1.4, 2.3], perk: [1, .5, 1.6], peek: [2.2, 1, 1] };
const LIFT = { startle: (t) => 15 * sin(PI * max(0, min(1, (t - .06) / .4))), leap: (t) => 19 * sin(PI * max(0, min(1, (t - .26) / .62))) };
const DO = {
  // straight up in the air, ears flat, tail bolt upright, then it creeps back for a look
  startle(g, t) {
    const h = env(t, 0, .06, 1.2, 1.8), a = LIFT.startle(t) / 15, c = env(t, 1.6, 2.1, 2.6, 3.1), [bx, by] = g.tail[0];
    shift(g, -8 * h); g.head[0] -= 4 * h; g.head[1] -= 3 * h; g.ear *= lerp(1, .5, h);
    g.body.forEach((q, i) => { if (i > 0 && i < 4) q[1] -= 5 * a; });
    g.tail.forEach((q, i) => { q[0] = lerp(q[0], bx - 8 * h - i * 2.2 + sin(t * 40 + i) * .5, h); q[1] = lerp(q[1], by - i * 11, h); });
    PAW.forEach((m, i) => { g.nf[i][0] += 9 * a * m; g.ff[i][0] += 13 * a * m; g.nf[i][1] -= 3 * a * m; g.nh[i][0] -= 3 * a * m; });
    g.head[0] += 7 * c; g.head[1] += 4 * c; g.body[5][0] += 4 * c; g.head[2] += .12 * c; g.turn = 0;
  },
  // pulls its face back, then shakes its head
  flinch(g, t) { const h = env(t, 0, .07, .35, .8); shift(g, -4 * h); g.head[0] -= 8 * h; g.head[1] += 2 * h; g.head[2] -= .2 * h; g.body[5][0] -= 4 * h; g.nf[0][0] -= 2 * h; g.ear *= lerp(1, .55, h); g.turn = (g.turn || 0) + sin(t * 28) * env(t, .3, .38, .7, .95); },
  sneeze(g, t) { const u = env(t, 0, .38, .42, .52), d = env(t, .46, .54, .68, 1.15); g.head[1] += 10 * d - 5 * u; g.head[0] += 5 * d - 3 * u; g.head[2] += .4 * d - .24 * u; g.body[5][1] += 3 * d; g.ear *= 1 - .4 * d; g.turn = 0; },
  tilt(g, t) { const h = env(t, 0, .28, 1.25, 1.7); g.head[2] += .26 * h; g.head[0] += 3 * h; g.head[1] += 2 * h; g.earL = 1 - .3 * h; g.turn = .55 * h; },
  // gathers, then straight up with both paws
  leap(g, t) {
    const c = env(t, 0, .14, .2, .3), u = sm(1.5 * sin(PI * max(0, min(1, (t - .2) / .78))));
    g.body.forEach((q, i) => { q[1] += i * (1.2 * c - 2.2 * u); q[2] -= .5 * u; }); g.head[1] += 7 * c - 12 * u; g.head[0] += 4 * u; g.head[2] -= .3 * u; g.body[0][0] += 2 * sin(t * 45) * c;
    PAW.forEach((m, i) => { const a = g.nf[i], b = g.ff[i], k = i / 4; a[0] = lerp(a[0], 80 + 34 * k, u); a[1] = lerp(a[1], 53 - 32 * k, u); b[0] = lerp(b[0], 78 + 27 * k, u); b[1] = lerp(b[1], 52 - 38 * k, u); for (const n of ['nh', 'fh']) { g[n][i][1] += 5 * u * m; g[n][i][0] -= 5 * u * m; } });
    g.tail.forEach((q, i) => { q[1] -= i * 2 * u; }); if (u > .1) g.raise = 1; if (t < 1.2) g.lap = 0; g.ear *= 1 + .1 * u; g.turn = 0;
  },
  perk(g, t) { const h = env(t, 0, .08, .7, 1); g.head[1] -= 4 * h; g.head[0] += 2 * h; g.ear *= 1 + .16 * h; g.turn = 0; },
  // leans right in to see where it went
  peek(g, t) { const h = env(t, .1, .6, 1.6, 2.1); g.head[0] += 9 * h; g.head[1] += 8 * h; g.head[2] += .18 * h; g.body[5][0] += 6 * h; g.body[5][1] += 4 * h; g.body[4][0] += 3 * h; g.turn = .5 * sin(t * 5) * h; },
};
export function reactions() {
  let k = '', t = 0, then = '';
  return {
    go(n, next = '') { k = n; t = 0; then = next; },
    get busy() { return !!k && t < KIND[k][1]; }, get on() { return k; },
    step(cat, dt) { if (!k) return; t += dt; cat.air = LIFT[k] ? LIFT[k](t) : 0; cat.snap = t < (k === 'leap' ? 1.1 : .5) ? KIND[k][2] : 1; if (t > KIND[k][0]) { k = then; then = ''; t = 0; cat.air = 0; cat.snap = 1; } },
    pose(g) { if (k) DO[k](g, t); },
  };
}
export const rnd = (a, b) => a + Math.random() * (b - a);
