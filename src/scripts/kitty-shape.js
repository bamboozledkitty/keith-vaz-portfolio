// The line cat, seen from above, as one open line:
// tail tip -> tail base -> one side of the body -> round the head (with ears) -> other side.
// Everything is driven by a small set of numbers (a "pose"), so any pose can morph into any other.

export const N_BODY = 8;
export const N_TAIL = 6;

export function basePose() {
  return {
    neck: 0,                 // head turn relative to the body (radians)
    bend: new Array(N_BODY).fill(0), // body bends, front to back
    tail: new Array(N_TAIL).fill(0), // tail bends, base to tip
    headLen: 1, bodyLen: 1, tailLen: 1,
    belly: 1, hips: 1, shoulders: 1,
    earL: 1, earR: 1,
    // paws: fore-aft offset (px, minus = forward) and how far they show beside the body
    paws: { fl: [0, 3], fr: [0, 3], hl: [0, 3], hr: [0, 3] },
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
const HEAD = [[0, 2.2], [1.2, 3.9], [3.5, 5.3], [7, 5.8], [9.5, 5.2], [11.2, 4.1], [12, 3.9]];
const bump = (d, c, sig) => Math.exp(-((d - c) * (d - c)) / (2 * sig * sig));

// Builds the outline. Returns a flat array [x0,y0,x1,y1,...] in page pixels.
export function shape(p, x, y, heading, s = 1, atNeck = false) {
  const head = 12 * p.headLen;
  const seg = 3.5 * p.bodyLen;
  const body = seg * N_BODY;
  const total = head + body;
  // centre line, built from the neck joint
  const fx = Math.cos(heading + p.neck), fy = Math.sin(heading + p.neck);
  const pts = [[head * fx, head * fy], [0, 0]];
  let a = heading + Math.PI, cx = 0, cy = 0;
  for (let k = 0; k < N_BODY; k++) { a += p.bend[k]; cx += seg * Math.cos(a); cy += seg * Math.sin(a); pts.push([cx, cy]); }
  const tailPts = [[cx, cy]];
  let tx = cx, ty = cy, ta = a;
  for (let k = 0; k < N_TAIL; k++) { ta += p.tail[k]; tx += 5 * p.tailLen * Math.cos(ta); ty += 5 * p.tailLen * Math.sin(ta); tailPts.push([tx, ty]); }
  // centre the cat on its middle
  const mid = atNeck ? [0, 0] : pts[1 + Math.round(N_BODY / 2)];
  const ox = -mid[0], oy = -mid[1];
  // dense, smoothed centre line by distance d from the nose
  const STEP = 0.9;
  const dist = [0, head];
  for (let k = 0; k < N_BODY; k++) dist.push(head + seg * (k + 1));
  const dense = [];
  for (let d = 0; d <= total + 1e-6; d += STEP) {
    let i = 1; while (i < dist.length - 1 && dist[i] < d) i++;
    const t = (d - dist[i - 1]) / (dist[i] - dist[i - 1] || 1);
    dense.push([lerp(pts[i - 1][0], pts[i][0], t), lerp(pts[i - 1][1], pts[i][1], t), d]);
  }
  for (let pass = 0; pass < 3; pass++) for (let i = 1; i < dense.length - 1; i++) {
    dense[i][0] = (dense[i - 1][0] + dense[i][0] * 2 + dense[i + 1][0]) / 4;
    dense[i][1] = (dense[i - 1][1] + dense[i][1] * 2 + dense[i + 1][1]) / 4;
  }
  const P = p.paws;
  const width = (d, side) => {
    let w;
    if (d <= head) {
      const u = d / head * 12;
      w = interp(HEAD, u);
      const ear = side > 0 ? p.earR : p.earL;
      // ears: a clean triangle at the back of the head, pointing out
      const e = u < 7.4 ? Math.max(0, (u - 5.2) / 2.2) : Math.max(0, 1 - (u - 7.4) / 1.4);
      w += 4.4 * ear * e * e;
    } else {
      const u = (d - head) / body * 28;
      w = interp([[0, 3.9], [3, 6 * p.shoulders], [10, 7 * p.belly], [19, 7 * p.hips], [24, 6.2 * p.hips], [27, 3.6], [28, 1.6]], u);
      const f = side > 0 ? P.fr : P.fl, h = side > 0 ? P.hr : P.hl;
      w += 0.7 * f[1] * bump(u, 3.5 + f[0], 1.9);
      w += 0.7 * h[1] * bump(u, 21 + h[0], 2.1);
    }
    return w;
  };
  const out = [];
  const push = (px, py) => {
    const X = (px + ox) * s, Y = (py + oy) * s;
    out.push(x + X, y + Y);
  };
  // tail: tip -> base (a single line, smoothed)
  const tl = [];
  for (let k = tailPts.length - 1; k > 0; k--) {
    const [x1, y1] = tailPts[k], [x0, y0] = tailPts[k - 1];
    for (let j = 0; j < 3; j++) tl.push([lerp(x1, x0, j / 3), lerp(y1, y0, j / 3)]);
  }
  tl.push(tailPts[0]);
  for (let pass = 0; pass < 2; pass++) for (let i = 1; i < tl.length - 1; i++) {
    tl[i] = [(tl[i - 1][0] + tl[i][0] * 2 + tl[i + 1][0]) / 4, (tl[i - 1][1] + tl[i][1] * 2 + tl[i + 1][1]) / 4];
  }
  tl.forEach(([px, py]) => push(px, py));
  const side = (sgn, reverse) => {
    const idx = dense.map((_, i) => i);
    if (reverse) idx.reverse();
    for (const i of idx) {
      const a0 = dense[Math.max(0, i - 1)], a1 = dense[Math.min(dense.length - 1, i + 1)];
      let tx = a1[0] - a0[0], ty = a1[1] - a0[1]; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l;
      const nx = -ty * sgn, ny = tx * sgn;
      const w = width(dense[i][2], sgn);
      push(dense[i][0] + nx * w, dense[i][1] + ny * w);
    }
  };
  side(1, true);   // tail base -> nose
  // nose tip
  { const a0 = dense[0], a1 = dense[1]; const tx = a0[0] - a1[0], ty = a0[1] - a1[1], l = Math.hypot(tx, ty) || 1; push(a0[0] + tx / l * 0.8, a0[1] + ty / l * 0.8); }
  side(-1, false); // nose -> tail base
  return out;
}

export function toPath(a) {
  let d = 'M' + a[0].toFixed(1) + ' ' + a[1].toFixed(1);
  for (let i = 2; i < a.length; i += 2) d += 'L' + a[i].toFixed(1) + ' ' + a[i + 1].toFixed(1);
  return d;
}

// The head position, for things like sleep "z"s.
export function headPoint(p, x, y, heading, s = 1) {
  const a = shape(p, x, y, heading, s);
  // nose sits in the middle of the outline after the tail; approximate with the outline's nose index
  const tailCount = N_TAIL * 3 + 1;
  const sideCount = (a.length / 2 - tailCount - 1) / 2;
  const i = (tailCount + sideCount) * 2;
  return [a[i], a[i + 1]];
}
