// The line cat, seen from above, as one line that starts and ends at the tip of the tail:
// tail tip -> one side of the tail -> one side of the body -> round the head (with ears)
// -> other side of the body -> other side of the tail -> round the tip.
// The proportions are the approved "Studio cat v2" design (canvas board DL5): a longer, slimmer
// body, a rounder head with forward-pointing ears, and a thick tail. Everything is driven by a
// small set of numbers (a "pose"), so any pose can morph into any other.

export const N_BODY = 8;
export const N_TAIL = 6;
export const HEAD_LEN = 11.2;              // nose to neck, in design units (1 unit = 1px at s = 1)
export const BODY_LEN = 28.8;              // neck to the base of the tail
export const SEG_LEN = BODY_LEN / N_BODY;  // one body segment
export const TAIL_SEG = 5;                 // one tail segment (the tail is 30 long)

export function basePose() {
  return {
    neck: 0,                 // head turn relative to the body (radians)
    bend: new Array(N_BODY).fill(0), // body bends, front to back
    tail: new Array(N_TAIL).fill(0), // tail bends, base to tip
    headLen: 1, bodyLen: 1, tailLen: 1,
    belly: 1, hips: 1, shoulders: 1,
    earL: 1, earR: 1,        // 1 = up and forward, 0.7 = flat back (running), lower = folded
    // paws: fore-aft offset (minus = forward) and how much they show beside the body
    paws: { fl: [0, 0], fr: [0, 0], hl: [0, 0], hr: [0, 0] },
    // the bounding run: k = how much the legs show (0 walking, 1 running);
    // st = 1 fully stretched (front paws reaching, hind paws pushing back), 0 gathered under
    // h = how much the hind pair shows (0 for front paws only); x = front paws reach right out past the nose (stretch)
    legs: { k: 0, st: 0.5, h: 1, x: 0 },
  };
}

const lerp = (a, b, t) => a + (b - a) * t;
function interp(table, d) {
  if (d <= table[0][0]) return table[0][1];
  for (let i = 1; i < table.length; i++) {
    const [d1, v1] = table[i];
    if (d <= d1) { const [d0, v0] = table[i - 1]; return lerp(v0, v1, (d - d0) / (d1 - d0)); }
  }
  return table[table.length - 1][1];
}
// half-width by distance from the nose (nose 0, neck 11.2, base of the tail 40)
const TOP_W = [[0, 0], [0.25, 1.8], [1, 3], [2.2, 4], [3.6, 4.6], [5.2, 4.9], [6.8, 4.9], [8.4, 4.5], [9.8, 4.1], [11.2, 4.1],
  [13.5, 4.9], [16, 5.4], [19, 5.5], [23, 5], [27, 4.9], [31, 5.3], [34.5, 5.2], [37, 4.3], [38.8, 3], [39.7, 2.1], [40, 1.8]];
const bump = (d, c, sig) => Math.exp(-((d - c) * (d - c)) / (2 * sig * sig));
// ear tips (along the head, out from the middle): up and forward, flat back, folded
const EAR_UP = [3.6, 6.8], EAR_FLAT = [5.0, 6.2], EAR_FOLD = [6.0, 5.2];
function earTip(e) {
  if (e >= 0.7) { const t = Math.min(1.25, (e - 0.7) / 0.3); return [lerp(EAR_FLAT[0], EAR_UP[0], t), lerp(EAR_FLAT[1], EAR_UP[1], t)]; }
  const t = Math.max(0, e / 0.7); return [lerp(EAR_FOLD[0], EAR_FLAT[0], t), lerp(EAR_FOLD[1], EAR_FLAT[1], t)];
}
// a leg seen from above: a short tube from the body edge (da, la) out to a round paw at (dp, lp),
// as (along, out) points, from the edge nearer the nose to the edge nearer the tail
function leg(da, la, dp, lp, hw, root) {
  let ux = dp - da, uy = lp - la; const L = Math.hypot(ux, uy) || 1; ux /= L; uy /= L;
  let nx = -uy, ny = ux;
  if (nx > 0) { nx = -nx; ny = -ny; }
  const pts = [[da - root, la - 0.1], [da + nx * hw * 1.15, la + ny * hw * 1.15 + 0.6], [dp + nx * hw, lp + ny * hw]];
  for (let k = 1; k < 9; k++) {
    const th = (Math.PI * k) / 9;
    pts.push([dp + (nx * Math.cos(th) + ux * Math.sin(th)) * hw * 1.15, lp + (ny * Math.cos(th) + uy * Math.sin(th)) * hw * 1.15]);
  }
  pts.push([dp - nx * hw, lp - ny * hw], [da - nx * hw * 1.15, la - ny * hw * 1.15 + 0.6], [da + root, la - 0.1]);
  return pts;
}

// Builds the outline. Returns a flat array [x0,y0,x1,y1,...] in page pixels.
export function shape(p, x, y, heading, s = 1, atNeck = false) {
  const head = HEAD_LEN * p.headLen;
  const seg = SEG_LEN * p.bodyLen;
  const body = seg * N_BODY;
  const total = head + body;
  // centre line, built from the neck joint
  const fx = Math.cos(heading + p.neck), fy = Math.sin(heading + p.neck);
  const pts = [[head * fx, head * fy], [0, 0]];
  let a = heading + Math.PI, cx = 0, cy = 0;
  for (let k = 0; k < N_BODY; k++) { a += p.bend[k]; cx += seg * Math.cos(a); cy += seg * Math.sin(a); pts.push([cx, cy]); }
  const tailPts = [[cx, cy]];
  let tx = cx, ty = cy, ta = a;
  for (let k = 0; k < N_TAIL; k++) { ta += p.tail[k]; tx += TAIL_SEG * p.tailLen * Math.cos(ta); ty += TAIL_SEG * p.tailLen * Math.sin(ta); tailPts.push([tx, ty]); }
  const mid = atNeck ? [0, 0] : pts[1 + Math.round(N_BODY / 2)];
  const ox = -mid[0], oy = -mid[1];
  // dense, smoothed centre line by distance d from the nose
  const STEP = 0.6;
  const dist = [0, head];
  for (let k = 0; k < N_BODY; k++) dist.push(head + seg * (k + 1));
  const dense = [];
  for (let d = 0; d <= total + 1e-6; d += STEP) {
    let i = 1; while (i < dist.length - 1 && dist[i] < d) i++;
    const t = (d - dist[i - 1]) / (dist[i] - dist[i - 1] || 1);
    dense.push([lerp(pts[i - 1][0], pts[i][0], t), lerp(pts[i - 1][1], pts[i][1], t), d]);
  }
  for (let pass = 0; pass < 4; pass++) for (let i = 1; i < dense.length - 1; i++) {
    dense[i][0] = (dense[i - 1][0] + dense[i][0] * 2 + dense[i + 1][0]) / 4;
    dense[i][1] = (dense[i - 1][1] + dense[i][1] * 2 + dense[i + 1][1]) / 4;
  }
  // tangent and normal at each centre point
  const T = dense.map((_, i) => {
    const a0 = dense[Math.max(0, i - 1)], a1 = dense[Math.min(dense.length - 1, i + 1)];
    const ux = a1[0] - a0[0], uy = a1[1] - a0[1], l = Math.hypot(ux, uy) || 1;
    return [ux / l, uy / l];
  });
  const iAt = (d) => Math.max(0, Math.min(dense.length - 1, Math.round(d / STEP)));
  // a point given as (along, out) measured from the centre point at dref
  const at = (dref, d, lat) => {
    const i = iAt(dref), [cx0, cy0] = dense[i], [ux, uy] = T[i];
    return [cx0 + ux * (d - dense[i][2]) - uy * lat, cy0 + uy * (d - dense[i][2]) + ux * lat];
  };
  const U = (d) => (d <= head ? d / p.headLen : 11.2 + ((d - head) / body) * 28.8);
  const P = p.paws, Lg = p.legs || { k: 0, st: 0.5 };
  const wsc = lerp(1, lerp(1.1, 0.88, Lg.st), Lg.k);
  const width = (d, sgn) => {
    const u = U(d);
    let w = interp(TOP_W, u);
    if (u > 11.2) {
      w *= 1 + (p.shoulders - 1) * bump(u, 15, 3) + (p.belly - 1) * bump(u, 21, 3.5) + (p.hips - 1) * bump(u, 31, 3.2);
      w *= wsc;
    }
    const f = sgn > 0 ? P.fr : P.fl, h = sgn > 0 ? P.hr : P.hl;
    // a paw brought up to the face shows at the cheek, never on top of the ears
    w += 0.45 * f[1] * bump(u, Math.max(10.5, 15 + f[0]), 2.5);
    w += 0.45 * h[1] * bump(u, Math.max(10.5, 32 + h[0]), 2.5);
    return Math.max(0, w);
  };
  // the bounding legs, one pair at the shoulders and one at the hips
  const lobes = (sgn) => {
    if (Lg.k < 0.03) return [];
    const st = Lg.st, sp = Lg.sp ?? 1, x = Lg.x || 0, hk = Lg.h ?? 1, out = [];
    const dF = head + lerp(5.3, 3.8, Math.min(1, st)), dH = total - lerp(8, 7, Math.min(1, st));
    // gathered up, the front and hind paws stop short of each other
    const fReach = Math.min(lerp(2.9, -8, st), (dH - dF) * 0.5 - 2.6), hReach = Math.max(lerp(-2.4, 7.5, st), -((dH - dF) * 0.5 - 2.6));
    const spec = [
      [Math.min(1, Lg.k), dF, lerp(fReach + (sgn < 0 ? 1.2 * st : 0), 1 * p.headLen - dF, x), lerp(lerp(7.85, 7.5, Math.min(1, st)), 8.4, x), 1.05, lerp(1.5, 1.6, st)],
      [Math.min(1, Lg.k) * hk * (1 - x), dH, hReach - (sgn < 0 ? 0.8 * st : 0), lerp(8.25, 6.3, Math.min(1, st)), 1.1, lerp(1.5, 1.7, st)],
    ];
    for (const [k, da, reach, lp0, hw0, root0] of spec) {
      if (k < 0.03) continue;
      // `sp` keeps the legs shorter and tucked closer in where the margin is thin
      const la = width(da, sgn), dp = da + reach * k * sp, lp = lerp(la + 0.4, la + (lp0 - la) * sp, k);
      const hw = hw0 * Math.min(1, 0.45 + k), root = Math.max(1.1, root0 * Math.min(1, 0.45 + k));
      out.push({ lo: da - root, hi: da + root, pts: leg(da, la, dp, lp, hw, root).map(([dd, ll]) => at(da, dd, sgn * ll)) });
    }
    return out;
  };
  // one side of the body, nose to tail
  const sideList = (sgn) => {
    const out = [], legs = lobes(sgn), ear = sgn > 0 ? p.earR : p.earL;
    let earDone = false;
    const dE = 5.5 * p.headLen;
    for (let i = 1; i < dense.length; i++) {
      const d = dense[i][2], u = U(d);
      if (d <= head && u > 3.8 && u < 7.2) {
        if (!earDone) {
          earDone = true;
          const tip = earTip(ear);
          for (const [eu, el] of [[3.8, 4.6], tip, [7.2, 4.9]]) out.push(at(dE, eu * p.headLen, sgn * el));
        }
        continue;
      }
      const lb = legs.find((l) => d > l.lo && d < l.hi);
      if (lb) { if (!lb.done) { lb.done = true; out.push(...lb.pts); } continue; }
      const w = width(d, sgn), [ux, uy] = T[i];
      out.push([dense[i][0] - uy * sgn * w, dense[i][1] + ux * sgn * w]);
    }
    return out;
  };
  // the tail: a smoothed centre line from base to tip, drawn as a tube that thins to the tip
  const tl = [];
  for (let k = 0; k < tailPts.length - 1; k++) {
    const [x0, y0] = tailPts[k], [x1, y1] = tailPts[k + 1];
    for (let j = 0; j < 4; j++) tl.push([lerp(x0, x1, j / 4), lerp(y0, y1, j / 4)]);
  }
  tl.push(tailPts[tailPts.length - 1]);
  for (let pass = 0; pass < 3; pass++) for (let i = 1; i < tl.length - 1; i++) {
    tl[i] = [(tl[i - 1][0] + tl[i][0] * 2 + tl[i + 1][0]) / 4, (tl[i - 1][1] + tl[i][1] * 2 + tl[i + 1][1]) / 4];
  }
  const tn = tl.map((_, i) => {
    const a0 = tl[Math.max(0, i - 1)], a1 = tl[Math.min(tl.length - 1, i + 1)];
    const ux = a1[0] - a0[0], uy = a1[1] - a0[1], l = Math.hypot(ux, uy) || 1;
    return [ux / l, uy / l];
  });
  const tw = (i) => lerp(1.8, 1.2, Math.pow(i / (tl.length - 1), 0.8)) * lerp(1, wsc, 0.5);
  const tailSide = (sgn) => tl.map(([px, py], i) => [px - tn[i][1] * sgn * tw(i), py + tn[i][0] * sgn * tw(i)]);

  const out = [];
  const push = ([px, py]) => { out.push(x + (px + ox) * s, y + (py + oy) * s); };
  const tP = tailSide(1), tM = tailSide(-1);
  for (let i = tP.length - 1; i >= 0; i--) push(tP[i]);       // tail tip -> base, one side
  sideList(1).reverse().forEach(push);                        // tail base -> nose
  { const [ux, uy] = T[0]; push([dense[0][0] - ux * 0.15, dense[0][1] - uy * 0.15]); } // nose tip
  sideList(-1).forEach(push);                                 // nose -> tail base
  tM.forEach(push);                                           // base -> tail tip, other side
  { // round the tip, back to where the line started
    const n = tl.length - 1, [ex, ey] = tl[n], [ux, uy] = tn[n], w = tw(n);
    for (let j = 1; j < 8; j++) {
      const th = (Math.PI * j) / 8;
      push([ex + uy * w * Math.cos(th) + ux * w * Math.sin(th), ey - ux * w * Math.cos(th) + uy * w * Math.sin(th)]);
    }
    push(tP[n]);
  }
  return out;
}

export function toPath(a) {
  let d = 'M' + a[0].toFixed(1) + ' ' + a[1].toFixed(1);
  for (let i = 2; i < a.length; i += 2) d += 'L' + a[i].toFixed(1) + ' ' + a[i + 1].toFixed(1);
  return d;
}

// Asleep: the approved curled-up drawing (a round body, head tucked in, tail along the bottom),
// centred on (x, y), turned by `rot`, mirrored when side < 0.
let SLEEP = null;
function sleepBase() {
  if (SLEEP) return SLEEP;
  const o = shape(basePose(), 0, 0, -Math.PI / 2, 1, true); // nose up, neck at the origin
  const P = []; for (let i = 0; i < o.length; i += 2) P.push([o[i], o[i + 1] + HEAD_LEN]);
  let n = 0; P.forEach((q, i) => { if (q[1] < P[n][1]) n = i; });
  let a = n, b = n;
  while (a > 0 && P[a - 1][1] <= 11) a--;
  while (b < P.length - 1 && P[b + 1][1] <= 11) b++;
  const rad = (v) => (v * Math.PI) / 180;
  const r0 = rad(-168), H = P.slice(a, b + 1).map(([x, y]) => {
    const dx = x, dy = y - 11; return [-4.2 + dx * Math.cos(r0) - dy * Math.sin(r0), -4.6 + dx * Math.sin(r0) + dy * Math.cos(r0)];
  }).reverse();
  const R = 14.2;
  const arcr = (q0, q1, a0, a1, m = 18) => Array.from({ length: m + 1 }, (_, i) => { const q = q0 + ((q1 - q0) * i) / m, t = rad(a0 + ((a1 - a0) * i) / m); return [q * Math.cos(t), q * Math.sin(t)]; });
  const arc = (cx, cy, q, a0, a1) => { const m = Math.max(6, Math.floor(Math.abs(a1 - a0) / 4)); return Array.from({ length: m + 1 }, (_, i) => { const t = rad(a0 + ((a1 - a0) * i) / m); return [cx + q * Math.cos(t), cy + q * Math.sin(t)]; }); };
  const c150 = [(R - 0.1) * Math.cos(rad(150)), (R - 0.1) * Math.sin(rad(150))];
  const cap = arc(c150[0], c150[1], 1.5, 330, 150).slice(1, -1);
  SLEEP = [...arcr(R - 0.6, R - 1.6, 98, 150), ...cap, ...arcr(R + 1.4, R, 150, 80), ...arc(0, 0, R, 80, -150), ...H];
  return SLEEP;
}
export function sleepShape(x, y, rot, side, s = 1) {
  const c = Math.cos(rot), si = Math.sin(rot), out = [];
  for (const [px0, py] of sleepBase()) { const px = px0 * (side < 0 ? -1 : 1); out.push(x + (px * c - py * si) * s, y + (px * si + py * c) * s); }
  return out;
}
