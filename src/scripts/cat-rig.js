// The cat itself: one light skeleton that can be seen from any angle. Every joint has a place along
// the body (x), a height (y, ground = 100) and a distance to the side (z). Walking up or down the page
// the camera looks from above; when the cat turns to sit or cross the page, the camera tips down to
// its side. Both views are the same joints, so the change is one continuous movement.
// No libraries. Drawn as a single outline on a small canvas.

const POSES = {
  stand: { body: [[41.3,68.7,10.3],[51.8,65.6,11.7],[66,66.1,10.8],[79.3,66.1,10.9],[90.7,64.3,11],[100.2,58.2,9]], tail: [[34.7,61.7],[24.2,59.1],[17.6,50.4],[16.6,40],[14.7,30.4],[9,24.3]],
    nf: [[91.7,70.4,7.2],[90.7,80.9,4.5],[91.7,89.6,3.7],[92.6,96.1,3.5],[97.3,97.4,2.7]], ff: [[87.8,70.4,6.4],[85,80.9,4.2],[85,89.6,3.5],[86,96.1,3.4],[90.7,97.4,2.7]],
    nh: [[47,71.3,9.6],[51.8,80.9,6.2],[44.2,89.6,3.9],[46,96.1,3.5],[50.8,97.4,2.7]], fh: [[50.8,71.3,8.8],[58.4,80.9,5.5],[51.8,89.6,3.8],[53.6,96.1,3.4],[58.4,97.4,2.7]],
    head: [110.2,48.2,0.04], haunch: 0, raise: 0, front: 0, lap: 0, ear: 1 },
  sit: { body: [[56.5,87,12],[58.4,79.1,13.6],[64.1,69.5,12],[69.8,61.7,10.5],[73.6,55.6,9.7],[77.4,49.5,8.6]], tail: [[47,91.3],[37.5,97],[27.1,97.8],[16.6,95.7],[10,89.6],[7.1,81.7]],
    nf: [[75.5,65.2,7.2],[78.3,77.4,4.7],[79.3,87.8,3.9],[80.3,96.1,3.7],[85,97.4,2.7]], ff: [[79.3,65.2,6.4],[84,77.4,4.2],[86,87.8,3.7],[86.9,96.1,3.5],[91.7,97.4,2.7]],
    nh: [[58.4,85.2,11.2],[64.1,87,9.4],[66,93,5.7],[69.8,96.5,3.5],[75.5,97.4,2.7]], fh: [[60.3,85.2,10.4],[66,87.8,7.8],[68.8,93,4.9],[73.6,96.5,3.5],[79.3,97.4,2.7]],
    head: [81.7,38.6,0], haunch: 1, raise: 0, front: 0, lap: 1, ear: 1 },
  groom: { body: [[56.5,87,12],[57.5,79.1,13.6],[61.3,69.5,12.4],[67,61.7,10.9],[71.7,56.5,10.1],[76.5,53,8.6]], tail: [[47,91.3],[37.5,97],[27.1,97.8],[16.6,95.7],[10,89.6],[7.1,81.7]],
    nf: [[75.5,66.9,7.2],[86,72.2,4.7],[93.5,66.9,3.9],[95.5,60,4],[93.5,55.6,3.4]], ff: [[76.5,66.9,6.4],[80.3,78.3,4.2],[81.2,87.8,3.7],[82.2,96.1,3.5],[86.9,97.4,2.7]],
    nh: [[58.4,85.2,11.2],[64.1,87,9.4],[66,93,5.7],[69.8,96.5,3.5],[75.5,97.4,2.7]], fh: [[60.3,85.2,10.4],[66,87.8,7.8],[68.8,93,4.9],[73.6,96.5,3.5],[79.3,97.4,2.7]],
    head: [82.6,45.6,0.29], haunch: 1, raise: 1, front: 0, lap: 1, ear: 1 },
  stretch: { body: [[43.2,60,10.8],[50.8,61.7,11.9],[63.1,70.4,10.4],[75.5,79.1,9.7],[86,84.3,9.7],[94.5,82.6,8.6]], tail: [[37.5,53],[29,47.8],[25.1,39.1],[24.2,29.5],[21.4,20.8],[14.7,15.6]],
    nf: [[86.9,87.8,6.4],[97.3,92.2,4.2],[106.8,95.2,3.6],[115.4,96.5,3.5],[120.2,97.4,2.7]], ff: [[88.8,87,5.6],[101.2,91.3,3.9],[111.6,94.8,3.4],[121.1,96.5,3.4],[125.8,97.4,2.7]],
    nh: [[46,65.2,9.6],[49.9,77.4,6.2],[43.2,87.8,3.9],[42.3,96.1,3.5],[47,97.4,2.7]], fh: [[49.9,65.2,8.8],[56.5,77.4,5.5],[51.8,87.8,3.8],[51.8,96.1,3.4],[56.5,97.4,2.7]],
    head: [104.4,75.1,-0.11], haunch: 0, raise: 0, front: 0, lap: 0, ear: 0.9 },
  bat: { body: [[52.7,86.1,12],[55.5,77.4,13.6],[62.2,66.9,11.6],[68.8,58.2,10.5],[73.6,52.1,9.7],[78.3,46.1,8.6]], tail: [[44.2,91.3],[33.7,97],[23.3,97.4],[13.8,93.9],[8.1,87],[6.2,78.3]],
    nf: [[77.4,60.9,6.8],[89.8,60.9,4.5],[100.2,54.8,3.9],[106.8,46.1,4],[109.7,40.8,3.4]], ff: [[76.5,63.5,6.4],[86.9,70.4,4.2],[93.5,73.9,3.6],[97.3,71.3,3.5],[99.3,67.8,2.7]],
    nh: [[55.5,84.3,11.2],[62.2,86.1,9.4],[64.1,92.2,5.7],[68.8,96.5,3.5],[75.5,97.4,2.7]], fh: [[58.4,84.3,10.4],[65,87,7.8],[68.8,92.2,4.9],[75.5,96.5,3.5],[81.2,97.4,2.7]],
    head: [84.5,35.1,-0.2], haunch: 1, raise: 1, front: 0, lap: 0, ear: 1 },
  pounce: { body: [[41.3,70.4,11.2],[49.9,68.7,12.8],[62.2,74.8,11.6],[74.5,81.7,10.9],[85,84.3,10.6],[94.5,80.9,8.6]], tail: [[33.7,64.3],[24.2,61.7],[14.7,62.6],[6.2,60.9],[-1.5,54.8],[-5.3,46.9]],
    nf: [[86,87.8,6.4],[94.5,92.2,4.2],[101.2,94.8,3.7],[106.8,96.5,3.5],[111.6,97.4,2.7]], ff: [[83.1,88.7,5.6],[88.8,93,3.9],[93.5,95.7,3.4],[97.3,96.5,3.4],[102.1,97.4,2.7]],
    nh: [[47,75.6,11.2],[53.6,83.5,8.6],[45.1,90.4,4.6],[44.2,96.1,3.6],[49.9,97.4,2.7]], fh: [[49.9,75.6,9.6],[60.3,85.2,6.2],[52.7,91.3,3.9],[53.6,96.1,3.5],[59.4,97.4,2.7]],
    head: [103.5,74.3,0.05], haunch: 0.5, raise: 0, front: 0, lap: 0, ear: 1.05 },
  knead: { body: [[47,80.9,12],[50.8,73.9,13.2],[60.3,66.1,11.6],[69.8,60,10.5],[77.4,54.8,10.1],[84,49.5,8.6]], tail: [[39.4,87.8],[29.9,94.8],[19.5,95.7],[10.9,91.3],[6.2,83.5],[6.2,73.9]],
    nf: [[81.2,62.6,6.8],[90.7,69.5,4.5],[96.4,77.4,3.9],[100.2,83.5,3.9],[104.9,85.2,3.1]], ff: [[83.1,60.9,6.4],[94.5,66.9,4.2],[102.1,73,3.7],[106.8,79.1,3.7],[111.6,80.9,2.9]],
    nh: [[50.8,80.9,10.4],[58.4,86.1,7.4],[53.6,92.2,4.1],[54.6,96.1,3.6],[60.3,97.4,2.7]], fh: [[54.6,80.9,9.6],[64.1,86.1,6.6],[61.3,92.2,3.9],[64.1,96.1,3.5],[69.8,97.4,2.7]],
    head: [90.2,39.5,0.14], haunch: 1, raise: 1, front: 0, lap: 0, ear: 1 },
  sleep: { body: [[50.8,87.8,11.2],[57.5,82.6,14.4],[68.8,80,16.6],[81.2,81.7,15.1],[89.8,86.1,12.3],[94.5,89.6,9.9]], tail: [[39.9,86.1],[40.8,92.2],[48,94.8],[59.4,95.2],[70.8,94.3],[80.3,91.3]],
    nf: [[83.1,89.6,6.4],[88.8,94.8,3.9],[92.6,96.5,3.3],[96.4,97,3.2],[101.2,97.4,2.7]], ff: [[85,89.6,5.6],[92.6,94.8,3.9],[97.3,96.5,3.3],[102.1,97,3.2],[105.9,97.4,2.7]],
    nh: [[58.4,87.8,10.4],[65,89.6,7.8],[67.9,93,5.7],[71.7,95.7,3.5],[75.5,96.5,2.7]], fh: [[60.3,87.8,9.6],[66,89.6,7],[68.8,93,4.9],[72.7,95.7,3.5],[76.5,96.5,2.7]],
    head: [96.8,84.7,0.2], haunch: 1, raise: 0, front: 1, lap: 0, ear: 0.85 },
  leap: { body: [[43.2,65.2,10.3],[52.7,61.7,11.5],[66,60,10.4],[79.3,59.1,10.5],[89.8,56.5,10.6],[99.3,53,9]], tail: [[36.5,60.9],[26.1,60.9],[15.7,58.2],[6.2,53.9],[-2.4,51.3],[-11,52.1]],
    nf: [[90.7,61.7,7.2],[101.2,66.9,4.5],[109.7,68.7,3.7],[117.3,68.7,3.5],[121.1,66.9,2.7]], ff: [[86.9,62.6,6.4],[96.4,70.4,4.2],[104.9,73.9,3.5],[112.5,74.8,3.4],[116.3,73.9,2.7]],
    nh: [[46,66.9,9.6],[37.5,75.6,6.2],[29,79.1,3.9],[20.4,82.6,3.5],[16.6,85.2,2.7]], fh: [[49.9,66.9,8.8],[43.2,78.3,5.5],[34.7,83.5,3.8],[27.1,87.8,3.4],[23.3,90.4,2.7]],
    head: [110.2,45.6,-0.07], haunch: 0, raise: 0, front: 0, lap: 0, ear: 1 },
  coffee: { body: [[56.5,87,12],[58.4,79.1,13.6],[64.1,69.5,12],[69.8,61.7,10.5],[73.6,55.6,9.7],[77.4,49.5,8.6]], tail: [[47,91.3],[37.5,97],[27.1,97.8],[16.6,95.7],[10,89.6],[7.1,81.7]],
    nf: [[75.5,65.2,7.2],[78.3,77.4,4.7],[79.3,87.8,3.9],[80.3,96.1,3.7],[85,97.4,2.7]], ff: [[79.3,65.2,6.4],[84,77.4,4.2],[86,87.8,3.7],[86.9,96.1,3.5],[91.7,97.4,2.7]],
    nh: [[58.4,85.2,11.2],[64.1,87,9.4],[66,93,5.7],[69.8,96.5,3.5],[75.5,97.4,2.7]], fh: [[60.3,85.2,10.4],[66,87.8,7.8],[68.8,93,4.9],[73.6,96.5,3.5],[79.3,97.4,2.7]],
    head: [82.6,39.5,-0.03], haunch: 1, raise: 0, front: 0, lap: 1, ear: 1 },
};
const KEYS = ['lid', 'haunch', 'ear', 'tongue', 'raise', 'front', 'earL', 'earR', 'lap'], LIMBS = ['nf', 'ff', 'nh', 'fh'];
for (const n of ['sit', 'coffee', 'groom']) POSES[n].ff.forEach((q, i) => { q[0] += [1.5, 3, 3, 2.5, 2.5][i]; }); // sitting, the far front leg stands clear of the near one
for (const p of Object.values(POSES)) { p.look = [0, 0]; p.lid = p.earL = p.earR = 1; p.tongue = 0; p.eye = 1; }
export const lerp = (a, b, t) => a + (b - a) * t;
export const sm = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const angDiff = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));

// a pose as a flat list of numbers, so every number can sit on its own spring
const flat = (p) => [...p.body.flat(), ...p.tail.flat(), ...LIMBS.flatMap((l) => p[l].flat()), ...p.head, ...p.look, ...KEYS.map((k) => p[k])];
const NB = 18, NT = 12, NL = 60, H0 = NB + NT + NL;
function unflat(v) {
  const take = (i, n, w) => Array.from({ length: n }, (_, k) => v.slice(i + k * w, i + k * w + w));
  const p = { body: take(0, 6, 3), tail: take(NB, 6, 2) };
  LIMBS.forEach((l, i) => { p[l] = take(NB + NT + i * 15, 5, 3); });
  p.head = v.slice(H0, H0 + 3); p.look = v.slice(H0 + 3, H0 + 5); p.eye = 1;
  KEYS.forEach((k, i) => { p[k] = v[H0 + 5 + i]; });
  return p;
}
// how quickly each part answers: the head leads, the body follows, the tail arrives last
const RATE = flat(POSES.stand).map((_, i) => (i < NB ? 8 : i < NB + NT ? 8.5 - ((i - NB) >> 1) * .8 : i < H0 ? 9 : i < H0 + 3 ? 10 : i < H0 + 5 ? 7 : [5, 11, 12].includes(i - H0) ? 26 : 9));
const LOW = new Set(['sit', 'groom', 'coffee', 'bat', 'knead', 'sleep']);

// one leg of the walk: the paw stays planted, then lifts and swings forward
const STRIDE = 20;
function step(front, hx, hy, x0, phase, amp, duty, R) {
  const u = ((phase % 1) + 1) % 1, A = STRIDE / 2 * amp, st = u < duty, s = (u - duty) / (1 - duty);
  const fx = st ? A - 2 * A * (u / duty) : -A + 2 * A * sm(s), lift = st ? 0 : 6 * Math.min(1.6, amp) * Math.sin(Math.PI * s);
  const F = [x0 + fx - lift * .35, 96.1 - lift], at = (k, dx, dy = 0) => [lerp(hx, F[0], k) + dx, lerp(hy, F[1], k) + dy];
  const J = front ? [[hx, hy], at(.42, -2.5 - lift * .2), at(.77, -.5 + lift * .55), F, [F[0] + 4.3, F[1] + 1.5 + lift * .22]]
    : [[hx, hy], at(.4, 5.5 + lift * .5), at(.75, -5.5 - lift * .15), F, [F[0] + 4.6, F[1] + 1.5 + lift * .25]];
  return J.map((p, i) => [p[0], p[1], R[i][2]]);
}

// how far the legs stand out to the side, hip to toe
const SIDE_F = [4.5, 5.5, 6.3, 6.8, 7], SIDE_H = [5, 6.6, 7.2, 7.4, 7.4];
// the direction of the spine: where along the body each of the five followers sits
const KNOT = [36, 12, -18, -48, -84];
export const TOP = 1.13; // the camera when it walks up or down the page (1.57 would be straight above)

export class Cat {
  constructor(pose = 'stand', yaw = Math.PI / 2, pitch = TOP) {
    this.base = this.name = pose; this.queue = []; this.hold = 0; this.t = 0; this.clock = Math.random() * 20; this.seed = Math.random() * 9;
    this.v = flat(POSES[pose]); this.dv = this.v.map(() => 0);
    this.yaw = this.yawT = yaw; this.dyaw = 0; this.chain = KNOT.map(() => yaw); this.via = 0;
    this.pitch = this.pitchT = pitch; this.dpitch = 0;
    this.speed = 0; this.was = 0; this.gait = 0; this.w = 0; this.lean = 0; this.pant = 0; this.air = 0;
    this.glance = 4; this.flick = 2; this.extra = null; this.snap = 1; this.spring = this.bound = 0; // spring: 1 = it bounds along in springy hops
  }
  // change what it is doing. Going between floor and feet passes through a sit or a stand, the way a cat would
  do(name) {
    if (name === this.name) return;
    const from = this.base; this.name = name; this.t = 0; this.queue = []; this.extra = null;
    if (LOW.has(from) !== LOW.has(name)) { if (LOW.has(from) && from !== 'sit') this.queue.push(['sit', from === 'sleep' ? .6 : .3]); if (!LOW.has(from) && name !== 'sit') this.queue.push(['sit', .4]); if (!LOW.has(name) && name !== 'stand') this.queue.push(['stand', .28]); }
    else if (from === 'sleep' || name === 'sleep') { if (from !== 'sit' && name !== 'sit') this.queue.push(['sit', .3]); }
    this.queue.push([name, 0]); this.next();
  }
  next() { const n = this.queue.shift(); if (n) { this.base = n[0]; this.hold = n[1]; } }
  get ready() { return !this.queue.length; }
  face(a, via = 0) { if (Math.abs(angDiff(this.yawT, a)) > .01) { this.yawT = a; this.via = via; } }
  update(dt) {
    dt = Math.min(dt, 1 / 30); this.clock += dt; const c = this.clock;
    if (this.queue.length) { this.hold -= dt; if (this.hold <= 0) this.next(); } else this.t += dt;
    // turning: the head goes first and the rest of the body follows along behind it
    let d = angDiff(this.yaw, this.yawT);
    if (this.via && Math.abs(d) > 2) d = Math.abs(d) * this.via; else if (Math.abs(d) < 1.2) this.via = 0;
    this.dyaw += (60 * clamp(d, -1, 1) - 14 * this.dyaw) * dt; this.yaw += this.dyaw * dt;
    this.chain.forEach((a, i) => {
      const lead = i ? this.chain[i - 1] : this.yaw, k = i ? 4 + this.speed / 30 : 30;
      let n = a + angDiff(a, lead) * (1 - Math.exp(-dt * k)); const off = angDiff(lead, n), lim = [.1, .8, .95, .8, .8][i];
      if (Math.abs(off) > lim) n = lead + Math.sign(off) * lim; this.chain[i] = n;
    });
    this.dpitch += (46 * (this.pitchT - this.pitch) - 13 * this.dpitch) * dt; this.pitch += this.dpitch * dt;
    // walking, trotting, then bounding as it speeds up
    const v = this.speed, j = sm((v - 150) / 50); this.bound += ((v > 90 ? this.spring : 0) - this.bound) * (1 - Math.exp(-dt * 5)); const r = Math.max(sm((v - 260) / 90), this.bound); this.jog = j; this.run = r;
    // four gaits: walk (four even beats), fast walk (longer reach), jog (opposite legs together, a light bounce), run (gather and stretch)
    this.amp = v < 70 ? .6 + v * .0095 : v < 125 ? lerp(1.26, 1.5, (v - 70) / 55) : v < 215 ? lerp(1.5, 1.55, (v - 125) / 90) : lerp(1.55, 2.5, sm((v - 215) / 130)); this.amp = lerp(this.amp, 2.3, this.bound);
    this.duty = lerp(lerp(lerp(.63, .57, sm((v - 70) / 55)), .47, j), .34, r);
    this.gait += v * dt / (STRIDE * this.amp / this.duty);
    this.w += ((v > 4 ? 1 : 0) - this.w) * (1 - Math.exp(-dt * 8));
    this.lean += (clamp((v - this.was) / Math.max(dt, .001) / 260, -1, 1) - this.lean) * (1 - Math.exp(-dt * 6)); this.was = v;
    this.glance -= dt; if (this.glance < -1.8) this.glance = 5 + Math.random() * 7;
    this.flick -= dt; if (this.flick < -.14) { this.flick = 1.5 + Math.random() * 5; this.which = Math.random() < .5 ? 'earL' : 'earR'; }
    const g = unflat(flat(POSES[this.base])); this.life(g, this.base, this.t, c);
    // it looks a little towards you, and now and then straight at you
    const toYou = Math.sin(angDiff(this.chain[0], Math.PI / 2)), side = Math.cos(this.pitch);
    g.turn = clamp(toYou, -1, 1) * side * (this.glance < 0 && this.name === 'sit' && !this.extra ? 1.15 : .5);
    if (this.extra && this.ready) this.extra(g, this.t, c);
    if (this.flick < 0 && this.which) g[this.which] = .55;
    if (this.pant > .02) { const h = Math.sin(c * 17) * this.pant; g.body.forEach((b, i) => { b[2] += (i < 5 ? .9 : .3) * h; b[1] += .35 * h; }); g.head[1] += 5 * this.pant + h * 1.1; g.head[0] += 1.5 * this.pant; g.head[2] += .1 * this.pant; g.tongue = this.pant; g.turn *= 1 + .5 * this.pant; }
    g.look = [g.turn, 0];
    // the raised paw is always the one nearer to you
    if (Math.cos(this.chain[1]) < 0) { [g.nf, g.ff] = [g.ff, g.nf]; [g.nh, g.fh] = [g.fh, g.nh]; }
    const tgt = flat(g), k = this.snap, f = this.pant > .1 ? 2 : 1;
    // never faster than the frame rate can follow, or a part would overshoot further every frame
    for (let i = 0; i < tgt.length; i++) { const w = Math.min(RATE[i] * k * f, .7 / dt); this.dv[i] += (w * w * (tgt[i] - this.v[i]) - 1.75 * w * this.dv[i]) * dt; this.v[i] += this.dv[i] * dt; }
  }
  // the small things that keep it alive
  life(g, n, t, c) {
    const br = Math.sin(c * (n === 'sleep' ? 1.5 : 2.4)) * (n === 'sleep' ? 1.1 : .45);
    g.body.forEach((b, i) => { if (i > 0 && i < 5) { b[2] += br * .55; b[1] -= br * .5; } });
    if (n !== 'sleep') g.head[1] -= br * .4; else g.head[1] -= br * .25;
    const sway = n === 'sleep' ? 0 : LOW.has(n) ? .5 : 1;
    g.tail.forEach((q, i) => { const k = i / 5; q[0] += Math.sin(c * 1.5 - i * .55) * 2.6 * k * sway; q[1] += Math.cos(c * 1.15 - i * .5) * 1.8 * k * sway; });
    if (n === 'sleep' && Math.sin(c * .9) > .93) { g.tail[5][1] -= 3.5; g.tail[4][1] -= 1; g.ear = .95; }
    if (n === 'sit' || n === 'stand') { const q = Math.sin(c * .42 + this.seed) + Math.sin(c * .27); g.look = [.3 + .6 * Math.sign(q) * sm(Math.abs(q) * 2), .12 * q]; g.head[2] += .05 * q; g.head[0] += .8 * q; }
    if (n === 'groom') { const s = Math.sin(t * 5.2), wipe = sm((Math.sin(t * .95) - .15) * 2); g.tongue = wipe > .5 ? 0 : Math.max(0, s) * 1.2;
      g.head[1] += s * 1.1 * (1 - wipe); g.head[2] += s * .05 - wipe * .12;
      [0, .2, .6, 1, 1].forEach((k, i) => { g.nf[i][0] -= wipe * k * (3 + 2 * s); g.nf[i][1] -= wipe * k * (13 + 5 * s) - (1 - wipe) * k * s * 1.3; }); }
    if (n === 'stretch') { const r = sm(t / .9) * (t < 2.1 ? 1 : 0) * (1 + .15 * Math.sin(t * 9) * (t > .9 ? .5 : 0)); g.body[0][1] -= 2 * r; g.body[4][1] += 1.5 * r; g.head[1] += 1.5 * r; g.nf[3][0] += 2.5 * r; g.nf[4][0] += 2.5 * r; g.tail.forEach((q, i) => { q[0] += r * i * .6; }); }
    if (n === 'pounce') { const a = sm(t * 1.2) * Math.sin(t * 15) * 1.5; g.body[0][0] += a; g.body[1][0] += a * .7; g.nh[0][0] += a; g.fh[0][0] += a; g.tail.forEach((q, i) => { q[0] += a * (1 + i * .2); q[1] += Math.sin(t * 6 - i) * i * .6; }); }
  }
  pose() {
    const p = unflat(this.v), w = this.w, top = Math.sin(this.pitch), r = this.run || 0, j = (this.jog || 0) * (1 - r);
    if (w > .02 && !LOW.has(this.base)) {
      const amp = this.amp, du = this.duty, g = this.gait, W = POSES.stand, S = (k) => Math.sin(g * 2 * Math.PI + k);
      const bob = Math.sin(g * 4 * Math.PI) * .9 * w * (1 - r), b = r * w * S(-.94); // running, it gathers and stretches once a stride
      p.body[1][1] += bob; p.body[4][1] -= bob; p.body[5][1] -= bob * .8; p.head[1] -= bob * .6;
      p.body.forEach((q, i) => { q[0] += (i - 2.5) * 3 * b; q[1] -= (i > 0 && i < 4 ? 5 : 1) * Math.max(0, -b) - 1.2 * Math.max(0, b) - r * w * (i - 2.5) * 1.3 * S(2.83); });
      p.head[0] += 6.5 * b + 4 * r * w; p.head[1] += 5 * r * w + 1.6 * r * w * S(2.83);
      { const up = 1.7 * j * w * (.5 + .5 * Math.cos(g * 4 * Math.PI + .6)); p.body.forEach((q) => { q[1] -= up; }); p.head[1] -= up * .6; p.head[0] += 1.5 * j * w; } // the bounce of a jog
      p.body[4][1] -= Math.max(0, S(1)) * 1.2 * w; p.body[0][1] -= Math.max(0, S(-.6)) * 1.1 * w;
      p.tail.forEach((q, i) => { q[0] += S(-i * .75) * .55 * i * w; q[1] += Math.cos(g * 4 * Math.PI - i * .6) * .25 * i * w; q[1] = lerp(q[1], 60 + i * .6 + S(-i * .6) * i, r * w); q[0] = lerp(q[0], 34 - i * 8, r * w); });
      const l = this.lean; p.head[0] += 2.5 * l; p.body[5][0] += 1.8 * l; p.tail.forEach((q, i) => { q[0] -= l * i * 1.5; });
      const ph = (a, t, b) => g + lerp(lerp(a, t, this.jog), b, r), B = p.body;
      const L = { nh: step(0, B[0][0] + 6, B[0][1] + 3, 48, ph(0, 0, 0), amp, du, W.nh), nf: step(1, B[4][0] + 1, B[4][1] + 7, 91.6, ph(.25, .5, .5), amp, du, W.nf), fh: step(0, B[0][0] + 10, B[0][1] + 3, 52.7, ph(.5, .5, .13), amp, du, W.fh), ff: step(1, B[4][0] - 3, B[4][1] + 7, 87.8, ph(.75, 1, .63), amp, du, W.ff) };
      LIMBS.forEach((n) => p[n].forEach((q, i) => { q[0] = lerp(q[0], L[n][i][0], w); q[1] = lerp(q[1], L[n][i][1], w); }));
    }
    // seen from above, the tail trails out behind instead of standing up, with a slow sway of its own
    const low = LOW.has(this.base) ? 0 : top;
    p.tail.forEach((q, i) => { q[0] = lerp(q[0], 33 - i * 8.5, low * .85); q[1] = lerp(q[1], 62, low * .7); q[2] = low * i * 1.5 * Math.sin(this.clock * 1.5 - i * .7); });
    p.body.forEach((q, i) => { q[2] *= 1 + low * [.08, .1, .12, -.04, -.14, -.22][i]; q[3] = 0; });
    { const dx = p.body[0][0] - 6.6 - p.tail[0][0], k = Math.max(low, w * r); p.tail.forEach((q) => { q[0] += dx * k; }); } // the tail never leaves the body
    // a little weight moves from side to side over the planted paws
    const sway = w * (1 - r) * 1.1 * Math.sin(this.gait * 2 * Math.PI); p.body[0][3] = p.body[1][3] = sway; p.body[4][3] = -sway;
    return p;
  }

  // ---- from the skeleton to the screen. K = screen pixels per unit; (cx, cy) = the ground under the cat
  project(K, cx, cy) {
    const p = this.pose(), C = this.chain, sp = Math.sin(this.pitch), cp = Math.cos(this.pitch);
    const ang = (u) => { if (u >= KNOT[0]) return C[0]; for (let i = 1; i < 5; i++) if (u >= KNOT[i]) return C[i] + angDiff(C[i], C[i - 1]) * (u - KNOT[i]) / (KNOT[i - 1] - KNOT[i]); return C[4]; };
    // the spine's path over the ground, built outwards from the middle of the body
    const D = 4, M = 26, gx = [], gz = []; gx[M] = gz[M] = 0;
    for (let i = M + 1; i <= 2 * M; i++) { const a = ang((i - M - .5) * D); gx[i] = gx[i - 1] + D * Math.cos(a); gz[i] = gz[i - 1] + D * Math.sin(a); }
    for (let i = M - 1; i >= 0; i--) { const a = ang((i - M + .5) * D); gx[i] = gx[i + 1] - D * Math.cos(a); gz[i] = gz[i + 1] - D * Math.sin(a); }
    const P = (x, y, z, r = 0) => {
      const u = x - 66, t = clamp(u / D + M, 0, 2 * M - .001), i = t | 0, k = t - i, a = ang(u);
      const X = lerp(gx[i], gx[i + 1], k) - Math.sin(a) * z, Z = lerp(gz[i], gz[i + 1], k) + Math.cos(a) * z;
      return [cx + X * K, cy + (Z * sp - (100 - y + this.air + 15 * this.bound * this.w * Math.max(0, Math.cos((this.gait - .42) * 2 * Math.PI)) ** 1.4) * cp) * K, r * K];
    };
    return { p, P, sp, cp };
  }
  draw(x, K, cx, cy, ink, spare) {
    const { p, P, sp, cp } = this.project(K, cx, cy), w = Math.max(1.15, Math.min(1.5, 2.3 * K)), mid = this.chain[2], facing = Math.cos(mid), side = cp * Math.abs(facing);
    const tube = (J) => curve(J), up = sm((sp - .5) / .4); // up: how much it is seen from above
    const leg = (n) => { const s = n[0] === 'n' ? 1 : -1, Z = n[1] === 'f' ? SIDE_F : SIDE_H; return tube(p[n].map((q, i) => P(q[0], q[1], s * lerp(Z[i], [2, 3, 5.5, 8.4, 8.8][i], up), q[2] * (1 - up * [.4, .3, .1, 0, 0][i])))); };
    const body = tube(p.body.map((q) => P(q[0], q[1], q[3], q[2]))), tail = curve(p.tail.map((q) => P(q[0], q[1], q[2] || 0)));
    const L = {}; LIMBS.forEach((n) => { L[n] = leg(n); });
    const away = (n) => (n[0] === 'n' ? 1 : -1) * facing * cp < -.12;
    const fill = (c, shapes, grow, c2) => { c.globalCompositeOperation = c2 ? 'destination-out' : 'source-over'; c.beginPath(); shapes.forEach((s) => blob(c, s, grow)); c.fill(); };
    const part = (shapes, head) => { x.fillStyle = x.strokeStyle = ink; fill(x, shapes, w); if (head) headInk(x, head, w); fill(x, shapes, 0, 1); if (head) headCut(x, head); x.globalCompositeOperation = 'source-over'; };
    const line = (pts, lw, a = 1) => { x.globalCompositeOperation = 'source-over'; x.globalAlpha = a; x.strokeStyle = ink; x.lineWidth = lw; smooth(x, pts); x.stroke(); x.globalAlpha = 1; };
    x.lineCap = x.lineJoin = spare.lineCap = spare.lineJoin = 'round';
    const H = headShape(p, P, sp, Math.sin(this.chain[0]) * sp);
    const near = LIMBS.filter((n) => !away(n)), tailOver = sm((p.front - .12) / .16) * side, fore = facing >= 0 ? 'nf' : 'ff', hind = facing >= 0 ? 'nh' : 'fh', other = fore === 'nf' ? 'ff' : 'nf';
    const sd = sm((side - .8) / .15), h = P(...p[hind][0].slice(0, 2), 0, p[hind][0][2]), dir = Math.sign(facing) || 1, solid = [body, ...near.map((n) => L[n])];
    // sitting, the hollow behind the front legs fills in as part of the same outline
    if (p.lap > .5 && sd > .03) { const k = sm((p.lap - .5) / .5) * sd, q = P(...p[p.raise > .5 ? other : fore][3].slice(0, 2), 0), y = q[1] - 9 * K; solid.push([[h[0], y, 9 * K * k], [lerp(h[0], q[0], .5), y, 10.5 * K * k], [q[0] - 3 * K * dir, y + 5 * K, 5 * K * k]]); }
    // the far legs: only where enough of one shows behind the near side, and then with a whole outline, never a stray tick
    const far = LIMBS.filter(away).map((n) => L[n]);
    if (far.length) {
      const c = spare, T = x.getTransform(), e = 1.1, r = (e + w + 1.2) * T.a, [m, o] = pads(c.canvas.width, c.canvas.height);
      c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, c.canvas.width, c.canvas.height); c.setTransform(T); c.fillStyle = c.strokeStyle = ink;
      fill(c, far, -e); fill(c, solid, e, 1); headCut(c, H, e * 2);
      c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'destination-in'; for (let i = 0; i < 5; i++) c.drawImage(c.canvas, 0, 0); // drop anything half-faded
      // what shows, grown a little, is where the leg's own outline may be seen. The line itself is always drawn whole, so it stays clean however little of it shows
      let from = c, to = m, grown = 0; // each step is small enough next to the last that the shape stays solid
      for (let q = 1; grown < r; q *= 2) { const g = Math.min(q, r - grown); to.globalCompositeOperation = 'copy'; to.drawImage(from.canvas, 0, 0); to.globalCompositeOperation = 'source-over'; for (let i = 0; i < 8; i++) to.drawImage(from.canvas, g * Math.cos(i * .7854), g * Math.sin(i * .7854)); grown += g; from = to; to = from === m ? c : m; }
      if (from !== m) { m.globalCompositeOperation = 'copy'; m.drawImage(from.canvas, 0, 0); }
      o.globalCompositeOperation = 'source-over'; o.clearRect(0, 0, o.canvas.width, o.canvas.height); o.setTransform(T); o.fillStyle = ink; fill(o, far, w); fill(o, far, 0, 1);
      o.setTransform(1, 0, 0, 1, 0, 0); o.globalCompositeOperation = 'destination-in'; o.drawImage(m.canvas, 0, 0);
      x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-over'; x.drawImage(o.canvas, 0, 0); x.restore();
    }
    if (tailOver < 1) line(tail, w);
    // a gap too small to read as a gap (a paw by the chin, the belly meeting a leg) is closed, so it never shows as a stray mark
    {
      const c = spare, T = x.getTransform(), e = 3.4, W = c.canvas.width, D = c.canvas.height, [m, o] = pads(W, D);
      const shrink = (to, r) => { to.globalCompositeOperation = 'copy'; to.drawImage(c.canvas, 0, 0); to.globalCompositeOperation = 'destination-in'; for (let i = 0; i < 28; i++) to.drawImage(c.canvas, r * T.a * Math.cos(i * .2244), r * T.a * Math.sin(i * .2244)); };
      c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, W, D); c.setTransform(T); c.fillStyle = c.strokeStyle = ink;
      fill(c, solid, e); c.beginPath(); blob(c, H.skull, e); c.fill();
      c.setTransform(1, 0, 0, 1, 0, 0); for (let i = 0; i < 3; i++) c.drawImage(c.canvas, 0, 0); // a gap that has all but closed counts as closed
      shrink(m, e); shrink(o, e - w);
      x.fillStyle = x.strokeStyle = ink; fill(x, solid, w); headInk(x, H, w);
      x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.drawImage(o.canvas, 0, 0); x.globalCompositeOperation = 'destination-out'; x.drawImage(m.canvas, 0, 0); x.restore();
      fill(x, solid, 0, 1); headCut(x, H); x.globalCompositeOperation = 'source-over';
    }
    // a part drawn over the others only when it is needed: the raised paw, or the head when it is in front of the body
    const over = (a, draw, cut) => { if (a < .03) return; const c = spare; c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, c.canvas.width, c.canvas.height); c.setTransform(x.getTransform()); c.fillStyle = c.strokeStyle = ink; draw(c); x.globalAlpha = a; cut(x); x.globalCompositeOperation = 'source-over'; x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.drawImage(c.canvas, 0, 0); x.restore(); x.globalAlpha = 1; };
    if (p.raise > .4) over(side > .7 ? 1 : 0, (c) => { fill(c, [L[fore]], w); fill(c, [L[fore]], 0, 1); fill(c, [body.map((q) => [q[0], q[1], q[2] * .93])], 0, 1); c.globalCompositeOperation = 'source-over'; }, (c) => { fill(c, [L[fore]], 0, 1); });
    { const R = h[2], a = sm((p.haunch - .4) / .08) * sd; if (a > .03) { x.globalAlpha = a; x.strokeStyle = ink; x.lineWidth = w * .85; x.beginPath(); x.moveTo(h[0] + R * .1 * dir, h[1] - R * .85); x.bezierCurveTo(h[0] + R * .8 * dir, h[1] - R * .9, h[0] + R * 1.25 * dir, h[1] - R * .2, h[0] + R * dir, h[1] + R * .45); x.stroke(); x.globalAlpha = 1; } }
    if (tailOver > .03) line(tail, w, tailOver);
    over(Math.max(sm((p.front - .75) / .25) * side, sm((Math.sin(this.chain[0]) - .36) / .1), up), (c) => { headInk(c, H, w); headCut(c, H); c.globalCompositeOperation = 'source-over'; }, (c) => headCut(c, H));
    if (p.tongue > .1) { const a = H.at(13.5, -8.2, -1.7), b = H.at(15, -8.2 - 7.5 * p.tongue, 0), c = H.at(13.5, -8.2, 1.7); x.strokeStyle = ink; x.lineWidth = w * .85; x.globalAlpha = Math.min(1, p.tongue * 1.5); x.beginPath(); x.moveTo(a[0], a[1]); x.bezierCurveTo(a[0], b[1], c[0], b[1], c[0], c[1]); x.stroke(); x.globalAlpha = 1; }
    this.H = H;
  }
}

// ---- drawing helpers
// a smooth curve through the joints
function curve(P, N = 4) {
  const Q = [P[0], ...P, P[P.length - 1]], o = [];
  for (let i = 1; i < Q.length - 2; i++) { const [a, b, c, d] = [Q[i - 1], Q[i], Q[i + 1], Q[i + 2]]; for (let k = 0; k < N; k++) { const t = k / N, f = (j) => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t); o.push([f(0), f(1), f(2)]); } }
  o.push(P[P.length - 1]); return o;
}
// a chain of circles wrapped in a skin
function blob(x, S, grow) {
  for (let i = 0; i < S.length - 1; i++) {
    const [ax, ay, r0] = S[i], [bx, by, r1] = S[i + 1], a = Math.max(.1, r0 + grow), b = Math.max(.1, r1 + grow), dx = bx - ax, dy = by - ay, d = Math.hypot(dx, dy);
    if (d <= Math.abs(a - b) + .01) { const [X, Y, R] = a > b ? [ax, ay, a] : [bx, by, b]; x.moveTo(X + R, Y); x.arc(X, Y, R, 0, 6.2832); continue; }
    const t = Math.atan2(dy, dx), k = Math.acos((a - b) / d);
    x.moveTo(ax + a * Math.cos(t + k), ay + a * Math.sin(t + k)); x.arc(ax, ay, a, t + k, t - k + 6.2832); x.arc(bx, by, b, t - k, t + k); x.closePath();
  }
}
function smooth(x, P) { x.beginPath(); x.moveTo(P[0][0], P[0][1]); for (let i = 1; i < P.length - 1; i++) x.quadraticCurveTo(P[i][0], P[i][1], (P[i][0] + P[i + 1][0]) / 2, (P[i][1] + P[i + 1][1]) / 2); const e = P[P.length - 1]; x.lineTo(e[0], e[1]); }
// the head: a round skull, a short muzzle and two ears
function headShape(p, P, sp, down) {
  const [hx, hy, rot] = p.head, c = Math.cos(rot), s = Math.sin(rot), cl = Math.cos(p.look[0]), sl = Math.sin(p.look[0]);
  const at = (f, up, z, r = 0) => { const a = f * c + up * s, y = f * s - up * c; return P(hx + a * cl - z * sl, hy + y, a * sl + z * cl, r); };
  const ear = (m, e) => { const t = e * p.ear; return [at(4.6 * (1 - sp) - 3 * down, 7.4, 2.6 * m), at(1.2 - (down > 0 ? 11.5 : 5) * down, 8 + (10.5 + 8 * sp) * t, (7.8 + 3 * sp) * m), at(-3.6 * (1 - sp) - 1 * down, 4.2, (9.2 + 1.6 * sp) * m)]; };
  return { at, c: at(0, 0, 0), skull: [at(-1, .4, 0, 10.7 + .9 * sp), at(4, -2, 0, 8.6 + 1.2 * sp), at(9 - 3.6 * sp, -4, 0, 5.2 + 2 * sp)], ears: [ear(1, p.earR), ear(-1, p.earL)] };
}
const tri = (x, e) => { x.beginPath(); x.moveTo(e[0][0], e[0][1]); x.lineTo(e[1][0], e[1][1]); x.lineTo(e[2][0], e[2][1]); x.closePath(); };
function headInk(x, H, w) { x.globalCompositeOperation = 'source-over'; x.beginPath(); blob(x, H.skull, w); x.fill(); x.lineWidth = w * 2; H.ears.forEach((e) => { tri(x, e); x.fill(); x.stroke(); }); }
function headCut(x, H, grow = 0) { x.globalCompositeOperation = 'destination-out'; x.beginPath(); blob(x, H.skull, grow / 2); x.fill(); x.lineWidth = grow; H.ears.forEach((e) => { tri(x, e); x.fill(); if (grow) x.stroke(); }); }

let PADS; // two small work surfaces, made once
function pads(w, h) { PADS ||= [0, 1].map(() => document.createElement('canvas').getContext('2d')); PADS.forEach((c) => { if (c.canvas.width !== w || c.canvas.height !== h) { c.canvas.width = w; c.canvas.height = h; } }); return PADS; }
