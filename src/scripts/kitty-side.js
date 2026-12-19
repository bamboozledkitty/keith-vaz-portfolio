// The cat seen from the side, as one open line, for its entrance; plus the little bird.
// Points come back as a flat array [x0,y0,x1,y1,...] in page pixels.

// Side view, facing +x, in the same units as the top-down cat (about 75 long).
// Starts at the tail tip and runs over the back, round the head, then along the
// underside with two legs, so it lines up with the top-down outline for the morph.
export function sideShape(gait, nx, ny, face, s, stand = 0) {
  const sw = 3.6 * (1 - stand);
  const f = sw * Math.sin(gait), h = sw * Math.sin(gait + Math.PI);
  const bob = 0.5 * (1 - stand) * Math.sin(gait * 2);
  const P = [
    [-46, -27], [-45, -21], [-42, -15], [-37, -11], [-31, -9.5],             // tail, curling up
    [-27, -11.5], [-18, -13], [-8, -13.2], [2, -12.8], [11, -12.4],         // back
    [15.5, -14], [18, -18], [19.2, -20], [20.4, -26.2], [23.4, -21.6],      // head, first ear
    [26, -26.8], [27.2, -20.4], [29.6, -17.4], [31.6, -13.8], [30.3, -11.2], // second ear, nose
    [27.4, -9.6], [22.5, -8.2], [20.5, -5],                                  // chin, chest
    [20 + f, 8.8], [16.6 + f, 8.8], [15.6, -2.4],                            // front leg
    [8, -3], [-4, -3.4], [-13.5, -3.4],                                      // belly
    [-15.5 + h, 8.8], [-19 + h, 8.8], [-23, -3.2], [-27.5, -6], [-30, -8.4], // hind leg, rump
  ];
  // neck sits at about (17, -10); the head bobs a touch while walking
  const out = [];
  for (const [px, py] of P) {
    const yy = py + (px > 12 ? bob : 0);
    out.push(nx + (px - 17) * face * s, ny + (yy + 10) * s);
  }
  return out;
}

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
