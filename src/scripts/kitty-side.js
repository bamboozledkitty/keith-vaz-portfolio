// The cat seen from the side, as one open line, for its entrance; plus the little bird.
// Points come back as a flat array [x0,y0,x1,y1,...] in page pixels.

// Side view, facing +x, from the approved design (canvas board DL5): tail up behind, a long level
// back, a round head with upright ears, and four legs with proper paws. Ground is at y = 40.
// The line starts at the tail tip and runs over the back, round the head, then along the underside
// and down and up each leg, so it lines up with the top-down outline for the morph.
const G = 40, NECK = [48.5, 24];
function head(ox, oy, rot) {
  const pts = [[0, 0], [0.1, -2.6], [1.4, -4.6], [2.4, -8.9, 1], [4.6, -6], [6.6, -8.7, 1], [7.6, -5.1],
    [9.2, -3.7], [10.3, -1.5, 1], [9.9, 0.2], [8.2, 1.6], [5.4, 2.4], [3, 3.8]];
  const c = Math.cos(rot), si = Math.sin(rot);
  return pts.map(([x, y, k]) => [ox + x * c - y * si, oy + x * si + y * c, k]);
}
function paw(xf, xb, lift) {
  const y = G - lift;
  return [[xf, y - 1.4], [xf - 0.3, y - 0.3], [xf - 1.2, y], [(xf + xb) / 2 - 0.4, y], [xb + 0.2, y - 0.2], [xb, y - 1]];
}
// one leg: points down the front, the paw, points up the back; the lower points move with the paw
function legLine(pre, xf, xb, post, dx, lift) {
  const wpre = pre.length === 3 ? [0, 0.45, 0.85] : [0, 0.6];
  const wpost = post.length >= 3 ? [0.85, 0.45, 0] : [0.6, 0];
  const out = pre.map(([x, y], i) => [x + dx * wpre[i], y - lift * wpre[i]]);
  out.push(...paw(xf + dx, xb + dx, lift));
  post.forEach(([x, y], i) => { const w = wpost[i] ?? 0; out.push([x + dx * w, y - lift * w]); });
  return out;
}
// Catmull-Rom through the points, kept sharp at the points marked as corners
function smooth(spec, n = 5) {
  const runs = []; let cur = [];
  for (const p of spec) { cur.push([p[0], p[1]]); if (p[2]) { runs.push(cur); cur = [[p[0], p[1]]]; } }
  if (cur.length > 1) runs.push(cur);
  const out = [];
  for (const r of runs) {
    if (r.length < 3) { (out.length ? r.slice(1) : r).forEach((q) => out.push(q)); continue; }
    const P = [r[0], ...r, r[r.length - 1]], seg = [];
    for (let i = 1; i < P.length - 2; i++) {
      const [p0, p1, p2, p3] = [P[i - 1], P[i], P[i + 1], P[i + 2]];
      for (let k = 0; k < n; k++) {
        const t = k / n, t2 = t * t, t3 = t2 * t;
        seg.push([0, 1].map((j) => 0.5 * (2 * p1[j] + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3)));
      }
    }
    seg.push(r[r.length - 1]);
    (out.length ? seg.slice(1) : seg).forEach((q) => out.push(q));
  }
  return out;
}
export function sideShape(gait, nx, ny, face, s, stand = 0) {
  const go = 1 - stand, A = 5.5 * go;
  const sw = (ph) => A * Math.sin(ph);
  const up = (ph) => 2.4 * go * Math.pow(Math.max(0, Math.cos(ph)), 1.5);
  const g1 = gait, g2 = gait + Math.PI; // diagonal pairs: near front with far hind, far front with near hind
  const bob = 0.5 * go * Math.sin(gait * 2), sway = 0.9 * Math.sin(gait * 0.5);
  const tail = [[4, 6], [3.4, 11], [4.8, 17.4], [8.8, 21.8], [14.2, 23.8]].map(([x, y]) => [x + sway * (1 - y / 24), y]);
  const back = [[19.8, 23], [25.6, 22.3], [33, 22.6], [41, 22.8], [46.2, 22.1], [49, 20.8]];
  const hd = head(49.2, 19 + bob, -0.03 * go * Math.sin(gait));
  const chest = [[52.8, 23 + bob * 0.6], [54.6, 25.4], [55, 28.4]];
  const nf = legLine([[54.8, 31.6], [54.9, 35.4]], 55.4, 52, [[52, 35.2], [51.8, 31.8]], sw(g1), up(g1)).concat([[51, 30.4]]);
  const ff = legLine([[50.4, 31.6], [50.2, 35.2]], 50.4, 47, [[47, 35], [47.2, 31.8]], sw(g2), up(g2));
  const belly = [[44, 31.8], [38, 31.5], [32.8, 30.4], [30, 29.2]];
  const fh = legLine([[28.6, 30.2], [28.8, 33.4], [28.2, 36.6]], 28.6, 25.2, [[25, 36.4], [24.8, 33.2], [25, 31]], sw(g1), up(g1));
  const nh = legLine([[24.4, 30.6], [24.6, 33.2], [23.2, 36.4]], 23.2, 19.8, [[19.4, 37.2], [18.8, 34.4], [16.6, 31.6]], sw(g2), up(g2))
    .concat([[14.8, 28.4], [14.6, 25.6]]);
  const pts = smooth([...tail, ...back, ...hd, ...chest, ...nf, ...ff, ...belly, ...fh, ...nh]);
  const out = [];
  for (const [px, py] of pts) out.push(nx + (px - NECK[0]) * face * s, ny + (py - NECK[1]) * s);
  return out;
}
// how far the side view reaches behind and ahead of its neck, and below it (design units)
export const SIDE_BACK = 46, SIDE_AHEAD = 12, SIDE_DOWN = 16;

// Resample an open polyline to n points evenly along its length, so two shapes can morph.
export function resample(a, n) {
  const pts = [];
  for (let i = 0; i < a.length; i += 2) pts.push([a[i], a[i + 1]]);
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const L = cum[cum.length - 1] || 1, out = [];
  let j = 1;
  for (let k = 0; k < n; k++) {
    const d = (k / (n - 1)) * L;
    while (j < pts.length - 1 && cum[j] < d) j++;
    const t = (d - cum[j - 1]) / (cum[j] - cum[j - 1] || 1);
    out.push(pts[j - 1][0] + (pts[j][0] - pts[j - 1][0]) * t, pts[j - 1][1] + (pts[j][1] - pts[j - 1][1]) * t);
  }
  return out;
}

// A small bird from above: body with two wings, flapping. `flap` 0..1, `perched` folds the wings.
export function birdShape(x, y, dir, flap, s, perched) {
  const w = perched ? 2.2 : 7 * (0.35 + 0.65 * flap);
  const lift = perched ? 0.6 : 3.2 * (1 - flap);
  const c = Math.cos(dir), si = Math.sin(dir);
  const P = [[-3.5, 0], [-1, -w], [0.4, -lift], [3.6, 0], [0.4, lift], [-1, w], [-3.5, 0], [-5.5, 0]];
  // wing tips swept back from the body
  const out = [];
  for (const [px, py] of P) out.push(x + (px * c - py * si) * s, y + (px * si + py * c) * s);
  return out;
}
