// The cat's toys: a butterfly, a coffee maker, dough that becomes croissants, and a croissant that rolls.
// Each one tells the cat what to do and draws itself. Lines go on the cat's canvas, warm colours on a
// second canvas underneath. Coordinates are the cat's own: ground at 100, the cat's middle at 66, nose to the right.
import { sm, lerp } from './cat-rig.js';
import { reactions, rnd } from './cat-react.js';

export const P2 = (d) => new Path2D(d);
export const stroke = (x, d, w = 1, a = 1) => { x.globalAlpha = a * x._a; x.lineWidth = w * x._w; x.stroke(typeof d === 'string' ? P2(d) : d); x.globalAlpha = x._a; };
export const fill = (x, d, c, a = 1) => { x.globalAlpha = a * x._a; x.fillStyle = c; x.fill(typeof d === 'string' ? P2(d) : d); x.globalAlpha = x._a; };
export const both = (L, F, f) => { L.save(); F.save(); f(L); f(F); };
export const back = (L, F) => { L.restore(); F.restore(); };

const CR = P2('M-16 5C-17-1-12-9-5-11.5C-2-12.8 3-12.8 6-11.5C13-9 18-1 16 5C15 7.5 12 7 11 4.5C9.5 1 5-1 0-1C-5-1-9.5 1-11 4.5C-12 7-15 7.5-16 5Z');
const CRL = P2('M-11.5-6.5C-9-4-8-1.5-8 1M-5-11.5C-3.5-8-3-4.5-3.5-1M5-11.5C3.8-8 3.3-4.5 3.8-1M11.8-6.5C9.3-4 8.3-1.5 8.3 1');
export function croissant(L, F, x, y, r, s, a = 1, sy = 1) {
  both(L, F, (c) => { c.translate(x, y); c.rotate(r); c.scale(s, s * sy); });
  fill(F, CR, '#E3B77E', a); F.strokeStyle = '#B9814A'; F.lineCap = 'round'; F.lineWidth = 1.2; F.globalAlpha = a * F._a; F.stroke(CRL);
  stroke(L, CR, 1 / s, a); back(L, F);
}
export const steam = (L, x, y, t, i, a) => { const p = (t * .37 + i * .41) % 1, w = 3 * Math.sin(t * 1.6 + i * 2); stroke(L, `M${x} ${y - p * 20}q${-w}-4 0-7.5t0-7.5`, 1, a * .6 * Math.sin(Math.PI * p)); };

// a soft little cloud
export const puff = (L, x, y, k) => { if (k <= 0 || k >= 1) return; for (let i = 0; i < 5; i++) { const a = i * 1.26 + .3, r = 4 + 12 * k, q = 2.5 + 3.5 * k; stroke(L, `M${x + r * Math.cos(a) - q} ${y + r * .7 * Math.sin(a)}a${q} ${q} 0 1 1 ${2 * q} 0`, .8, 1 - k); } };
// the paw that reaches out, joint by joint
export const REACH = [0, .22, .6, 1, 1];

// it stalks something, wiggles, leaps, and the thing gets away
export const stalk = (paint, flee = 64) => () => {
  let T = 0, ph = 0, t = 0, told = 0; const c = { x: 170, r: 0, v: -110, y: 0 }, R = reactions(), keen = Math.random() < .65;
  return {
    dur: 8.6, room: 84, miss() { R.go('peek'); },
    step(cat, dt) {
      T += dt; t += dt; this.a = Math.min(sm(T / .4), this.hit ? 1 - sm((T - this.hit - .7) / .7) : 1); this.move = 0; cat.air = 0;
      if (ph === 0) { if (cat.name !== 'pounce') cat.do('pounce'); if (cat.ready && cat.t > 1.9) { ph = 1; t = 0; cat.base = cat.name = 'leap'; cat.snap = 1.7; } }
      else if (ph === 1) { const k = Math.min(1, t / .48); cat.air = 20 * Math.sin(Math.PI * k); this.move = 26 * dt / .48 * (k < 1 ? 1 : 0); c.x -= this.move; if (k > .7 && c.v < 60) c.v = flee; if (k >= 1) { ph = 2; this.hit = T; t = 0; cat.snap = 1; cat.base = cat.name = 'pounce'; } }
      else { if (t > .3 && keen && !told) { told = 1; this.chase = (L, F, x, r, T2) => paint(L, F, { x, r, v: 120 }, T2); this.low = 1; } if (t > .9 && cat.name !== 'sit') cat.do('sit'); if (t > 1.5 && told < 2 && !this.chase) { told = 2; R.go('peek', 'tilt'); } } if (ph === 2) R.step(cat, dt);
      c.x += c.v * dt; c.r += c.v * dt * .08; c.v *= Math.exp(-dt * 1.5); if (ph === 0 && c.x < 139) c.v = 0;
      if (Math.abs(c.v) < 12) { c.v = 0; const r = Math.round(c.r / 6.2832) * 6.2832; c.r += (r - c.r) * (1 - Math.exp(-dt * 7)); }
      cat.extra = (g) => { g.turn = 0; if (ph === 2) { g.head[2] += .12 * Math.sin(t * 5) * Math.exp(-t); if (cat.name === 'sit') R.pose(g); } };
    },
    draw(L, F) { paint(L, F, c, T); },
  };
};

export const TOYS = {
  butterfly() {
    const b = { x: 190, y: 4, up: 0 }, R = reactions(), at = rnd(4.4, 5.6); let T = 0, n = 0;
    return {
      dur: 13, room: 84,
      step(cat, dt) {
        T += dt; const L = T - at, nose = sm(L / .7) * (1 - sm((L - 2.3) / .25)), off = sm((L - 2.25) / .5); if (n === 0 && L > .5) { n = 1; R.go('perk'); } if (n === 1 && L > 2) { n = 2; R.go('sneeze', 'leap'); } R.step(cat, dt);
        const up = T > 1.2 && L < -.5, cy = (T % 1.5) / 1.5, hit = up && cat.ready && cy > .55 ? Math.sin((cy - .55) / .45 * Math.PI) : 0;
        if (up && cat.name !== 'bat') cat.do('bat'); if (!up && cat.name !== 'sit') cat.do('sit');
        b.up += (hit - b.up) * (1 - Math.exp(-dt * 9));
        const out = sm((L - 4.2) / 2.2), inn = 1 - sm(T / 1.8);
        b.x = 124 + 6 * Math.sin(T * 1.3) + 4 * Math.sin(T * 2.9) + b.up * 9 + inn * 8 - out * 14; b.y = 33 + 5 * Math.sin(T * 1.9) + 2 * Math.sin(T * 4.3) - b.up * 11 - inn * 34 - out * 44; b.x = lerp(b.x, 99, nose); b.y = lerp(b.y - 16 * off * (1 - out), 37 + .6 * Math.sin(T * 3), nose); this.open = nose;
        this.a = Math.min(sm(T / .9), 1 - sm((T - 11.8) / 1));
        cat.extra = (g) => { const dy = Math.max(-1.2, (b.y - g.head[1]) / 30); g.turn = 0; g.head[2] = -.2 + dy * .18; g.head[0] += Math.min(4, (b.x - 124) * .12);
          if (up) { REACH.forEach((m, i) => { g.nf[i][0] += m * lerp(-9, 10, hit); g.nf[i][1] += m * lerp(17, 1, hit); }); g.body[4][1] -= hit * 2; g.body[5][1] -= hit * 2; g.head[1] -= hit * 2; } if (nose > .5 && !R.busy) { g.head[2] = .06; g.head[0] = 82.6; g.head[1] = 39; g.ear = 1.1; } R.pose(g); };
      },
      draw(L, F) {
        const k = this.open > .9 ? .5 + .5 * Math.abs(Math.sin(T * 2.2)) : .35 + .65 * Math.abs(Math.sin(T * 13)), W = 'M0 0C3-8 11-9 10-3C9.5 .5 4 1 0 0C4 2 7 6.5 3.5 7C1 7 0 3 0 0Z';
        both(L, F, (c) => { c.translate(b.x, b.y); c.rotate((-18 + 10 * Math.sin(T * 2)) * Math.PI / 180); });
        for (const m of [1, -1]) { both(L, F, (c) => c.scale(m * k, 1)); fill(F, W, '#F0D0A4'); stroke(L, W); back(L, F); }
        stroke(L, 'M0-2V5M0-2C-1-5-2-6-3.5-7M0-2C1-5 2-6 3.5-7', 1.1); back(L, F);
      },
    };
  },
  coffee() {
    let T = 0, n = 0; const R = reactions();
    return {
      dur: 15.5, room: 84,
      step(cat, dt) {
        T += dt; this.a = Math.min(sm(T / .8), 1 - sm((T - 14.4) / 1));
        if (T < 14 && cat.name !== 'coffee') cat.do('coffee'); if (T >= 14 && cat.name !== 'sit') cat.do('sit');
        if (!n && T > 12) { n = 1; R.go('sneeze', 'tilt'); } R.step(cat, dt);
        const sniff = sm((T - 10.8) / .8) * (1 - sm((T - 13.2) / .7)), d = (T / .9) % 1, drip = T < 10;
        cat.extra = (g) => { g.turn = 0; g.head[2] = drip ? .02 + .07 * d * d : .1 + .06 * sniff; g.head[0] += 1 + sniff * 7; g.head[1] += sniff * 6; g.body[5][0] += sniff * 4; g.body[5][1] += sniff * 3; R.pose(g); };
      },
      draw(L, F) {
        both(L, F, (c) => c.translate(-8, 0));
        const level = Math.max(.02, sm(T / 10) * .9 + Math.min(1, T / 10) * .1), top = 96.2 - 12 * level, hw = 13 - Math.pow((top - 91) / 5.2, 2) * .8;
        fill(F, `M${134 - hw} ${top}H${134 + hw}Q148 92 146.3 95.7C143 97 125 97 121.7 95.7Q120 92 ${134 - hw} ${top}Z`, '#7A5238');
        stroke(L, 'M126 78C121 84 119 90 121 96C122 98.5 146 98.5 147 96C149 90 147 84 142 78Z M147 83C154 82 154 92 148 92 M117 58H151L139 75H129Z M123 78H145M124 62L130 72M134 62V72M144 62L138 72');
        if (T < 10) { const q = (T / .9) % 1; F.globalAlpha = F._a; F.fillStyle = '#7A5238'; F.beginPath(); F.arc(134, 78 + (top - 79) * q * q, 1.4, 0, 7); F.fill(); }
        [127, 135, 143].forEach((x, i) => steam(L, x, 54, T, i, .3 + .7 * sm(T / 6))); puff(L, 118, 44, (T - 11.8) / .9); back(L, F);
      },
    };
  },
  bake() {
    let T = 0, s = 0, baked = 0, ev = 0; const R = reactions(), at = rnd(3.6, 5.6);
    return {
      dur: 14, room: 96,
      step(cat, dt) {
        T += dt; const work = T < 8.4; if (ev === 0 && T > at) { ev = 1; R.go('sneeze'); } if (ev === 1 && T > 9) { ev = 2; R.go('perk', 'tilt'); } R.step(cat, dt); s = work && cat.ready && !R.busy ? Math.sin(T * 4.2) : 0; baked = sm((T - 8.6) / .7); this.a = Math.min(sm(T / .8), 1 - sm((T - 13) / .9));
        const n = work ? 'knead' : 'sit'; if (cat.name !== n) cat.do(n);
        cat.extra = (g) => { g.turn = 0; if (work) { [0, .3, .7, 1, 1].forEach((m, i) => { g.nf[i][1] += m * (1 + 3.6 * s); g.nf[i][0] += m * (3 + s * 1.5); g.ff[i][1] += m * (1 - 3.6 * s); g.ff[i][0] += m * (3 - s * 1.5); }); g.body[4][1] += s * 1.1; g.body[5][1] += Math.abs(s) * 1.3; g.head[1] += Math.abs(s) * 1.6; g.head[2] += s * .035; } else g.head[2] = .1; R.pose(g); };
      },
      draw(L, F) {
        const b = baked, d = `M96 92C95 ${84 + 3 * s} 103 ${81 + 3 * s} 112 ${82 - 1.5 * s}C126 ${80 - 3 * s} 140 ${83 - 1.5 * s} 141 92Z`;
        both(L, F, (c) => c.translate(-3, 0));
        if (b < 1) { fill(F, d, '#EBD9B8', 1 - b); stroke(L, d, 1, 1 - b); }
        if (b > .02) { [106, 125, 144].forEach((x) => croissant(L, F, x, 88.5, 0, .56 * (.4 + .6 * b), b, 1 + .12 * Math.sin(b * Math.PI))); [112, 133].forEach((x, i) => steam(L, x, 78, T, i, b)); }
        stroke(L, 'M92 93H158V97H92Z'); puff(L, 116, 76, (T - at + .1) / 1.1); back(L, F);
      },
    };
  },
  pounce: stalk((L, F, c) => croissant(L, F, c.x, 92 - Math.abs(Math.sin(c.r)) * 5, c.r, .85)),
  // rolling ahead of it while it crosses the page
  roll(paint = (L, F, x, r) => croissant(L, F, x, 92 - Math.abs(Math.sin(r)) * 5, r, .85)) {
    let x = 150, r = 0, T = 0, gone = 0;
    return {
      dur: 99, room: 0, a: 0, done: false,
      step(cat, dt) { T += dt; const v = cat.speed; r += (this.done ? 190 : v) * dt * .08; if (this.done) { gone += dt; x += 110 * dt; } else x = 136 + 9 * Math.sin(T * 1.7); this.a = Math.min(sm(T / .5), 1 - sm(gone / .7)); this.over = gone > .8; },
      draw(L, F) { paint(L, F, x, r, T); },
    };
  },
};

// z's drifting up from a sleeping cat
export function zees(L, t) { for (let i = 0; i < 3; i++) { const k = ((t / 4.8 + i / 3) % 1), z = 5 + 4 * k; if (t / 4.8 + i / 3 > 1) stroke(L, `M${100 + 8 * k + 2 * Math.sin(k * 6)} ${52 - 24 * k}h${z}l${-z} ${z}h${z}`, 1, Math.sin(Math.PI * k)); } }
