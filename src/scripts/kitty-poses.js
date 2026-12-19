// Pose library. Each behaviour returns the target pose at time t (seconds since it began).
// `r` holds a few random numbers chosen when the behaviour starts, so no two runs look the same.
import { basePose, N_BODY, N_TAIL } from './kitty-shape.js';

const S = Math.sin;
const fill = (n, f) => Array.from({ length: n }, (_, i) => f(i));

export function walk(t, r, gait, run) {
  const p = basePose();
  const sway = run ? 0.09 : 0.06;
  p.bend = fill(N_BODY, (i) => sway * S(gait + i * 0.55));
  p.neck = 0.05 * S(gait * 0.5) + 0.25 * r.look;
  p.tail = fill(N_TAIL, (i) => (0.05 + 0.13 * S(t * (run ? 3 : 1.6) + i * 0.7 + r.a)) * (0.4 + i / N_TAIL));
  const st = run ? 5.5 : 4;
  p.paws.fl = [st * S(gait), 3.2];
  p.paws.hr = [st * S(gait), 3.4];
  p.paws.fr = [st * S(gait + Math.PI), 3.2];
  p.paws.hl = [st * S(gait + Math.PI), 3.4];
  p.bodyLen = run ? 1.08 : 1;
  return p;
}

function sitBase(t, r) {
  const p = basePose();
  p.bodyLen = 0.74; p.hips = 1.28; p.belly = 1.08 + 0.03 * S(t * 1.7);
  p.paws.fl = [-2.2, 2.6]; p.paws.fr = [-2.2, 2.6];
  p.paws.hl = [-2, 4.2]; p.paws.hr = [-2, 4.2];
  const side = r.side;
  p.tail = fill(N_TAIL, (i) => side * (0.34 + 0.04 * S(t * 0.8 + i)));
  return p;
}

const twitch = (t, r) => (((t * 0.37 + r.a) % 3.1) < 0.12 ? 0.55 : 1);

export const BEHAVIOURS = {
  sit(t, r) { const p = sitBase(t, r); p.neck = 0.12 * S(t * 0.4 + r.a); p.earL = twitch(t, r); return p; },

  loaf(t, r) {
    const p = sitBase(t, r);
    p.bodyLen = 0.8; p.hips = 1.12; p.belly = 1.14 + 0.04 * S(t * 1.5);
    p.paws = { fl: [0, 0.3], fr: [0, 0.3], hl: [0, 0.8], hr: [0, 0.8] };
    p.tail = fill(N_TAIL, () => r.side * 0.42);
    p.earR = twitch(t + 1.3, r);
    return p;
  },

  groom(t, r) { // licks its flank
    const p = sitBase(t, r);
    p.neck = r.side * (1.1 + 0.1 * S(t * 7));
    p.headLen = 0.9 + 0.05 * S(t * 7);
    p.bend = fill(N_BODY, (i) => (i < 4 ? r.side * 0.16 : 0));
    return p;
  },

  wash(t, r) { // washes its face with a front paw
    const p = sitBase(t, r);
    const k = (S(t * 5.5) + 1) / 2;
    const paw = r.side > 0 ? 'fr' : 'fl';
    p.paws[paw] = [-2 - 9 * k, 3.4];
    p.neck = r.side * (0.25 + 0.15 * k);
    p.headLen = 0.95;
    return p;
  },

  scratch(t, r) { // hind paw to the ear
    const p = sitBase(t, r);
    const paw = r.side > 0 ? 'hr' : 'hl';
    p.paws[paw] = [-17 + 1.4 * S(t * 32), 4.6];
    p.neck = -r.side * 0.45;
    if (r.side > 0) p.earR = 0.5; else p.earL = 0.5;
    p.bend = fill(N_BODY, () => r.side * 0.05);
    return p;
  },

  stretch(t, r) {
    const p = basePose();
    const k = Math.min(1, t / 0.6);
    p.bodyLen = 1 + 0.2 * k; p.belly = 0.86; p.hips = 1.05;
    p.paws.fl = [-11 * k, 4.2]; p.paws.fr = [-11 * k, 4.2];
    p.paws.hl = [4 * k, 3.4]; p.paws.hr = [4 * k, 3.4];
    p.headLen = 0.9; p.earL = p.earR = 0.7;
    p.tail = fill(N_TAIL, (i) => 0.08 * S(t * 2 + i));
    return p;
  },

  swish(t, r) { // tail swish while sitting
    const p = sitBase(t, r);
    p.tail = fill(N_TAIL, (i) => 0.42 * S(t * 4.2 + i * 0.65) * (0.3 + i / N_TAIL));
    p.neck = 0.2 * S(t * 0.5);
    return p;
  },

  look(t, r) { // looks around
    const p = sitBase(t, r);
    const steps = [0, 0.7, 0.7, -0.6, -0.6, 0.15, 0.15, -0.9, 0];
    const i = Math.floor(t / 0.55) % steps.length;
    p.neck = steps[(i + r.i) % steps.length] * r.side;
    p.earL = twitch(t, r);
    return p;
  },

  knead(t, r) { // kneads with front paws
    const p = sitBase(t, r);
    p.bodyLen = 0.82; p.hips = 1.15;
    p.paws.fl = [-3 + 2.5 * S(t * 7), 3 + S(t * 7)];
    p.paws.fr = [-3 - 2.5 * S(t * 7), 3 - S(t * 7)];
    p.earL = p.earR = 0.85;
    return p;
  },

  yawn(t, r) {
    const p = sitBase(t, r);
    const k = Math.sin(Math.min(1, t / 1.6) * Math.PI);
    p.headLen = 1 + 0.22 * k;
    p.earL = p.earR = 1 - 0.5 * k;
    p.neck = 0.1 * r.side;
    return p;
  },

  crouch(t, r) { // wiggles before a little pounce
    const p = basePose();
    p.bodyLen = 0.88; p.hips = 1.12; p.belly = 0.95;
    p.paws.fl = [-1.5, 2.5]; p.paws.fr = [-1.5, 2.5];
    p.paws.hl = [0, 3.8]; p.paws.hr = [0, 3.8];
    p.bend = fill(N_BODY, (i) => (i > 4 ? 0.09 * S(t * 16) : 0));
    p.tail = fill(N_TAIL, (i) => 0.25 * S(t * 9 + i * 0.8) * (i / N_TAIL));
    p.earL = p.earR = 1.15;
    return p;
  },

  spin(t, r, gait) { // chases its tail: walks in a tight circle
    const p = walk(t, r, gait, false);
    p.bend = fill(N_BODY, () => r.side * 0.2);
    p.neck = r.side * 0.45;
    p.tail = fill(N_TAIL, () => r.side * 0.22);
    return p;
  },

  sleep(t, r) { // curled up, breathing
    const p = basePose();
    const br = S(t * 1.5);
    p.bodyLen = 1.05; p.belly = 0.8 + 0.04 * br; p.hips = 0.82 + 0.03 * br; p.shoulders = 0.85;
    p.bend = fill(N_BODY, () => r.side * 0.42);
    p.neck = r.side * 0.75;
    p.headLen = 0.92;
    p.tail = fill(N_TAIL, () => r.side * 0.38);
    p.paws = { fl: [0, 0], fr: [0, 0], hl: [0, 0.4], hr: [0, 0.4] };
    p.earL = p.earR = 0.7;
    return p;
  },
};

// Idle actions picked at random while you read, with how long each lasts (seconds) and how often it's picked.
export const IDLE = [
  ['groom', 4, 7, 3], ['wash', 3, 5, 2], ['scratch', 1.6, 2.6, 1.2], ['swish', 3, 6, 1.6],
  ['look', 3, 5, 2], ['loaf', 5, 9, 2], ['knead', 2.5, 4, 1], ['yawn', 1.8, 1.8, 1],
  ['stretch', 1.8, 2.4, 1], ['spin', 1.8, 2.6, 0.6], ['crouch', 1.4, 2, 0.7],
];

export function blend(a, b, k) {
  const m = (x, y) => x + (y - x) * k;
  const o = basePose();
  for (const key of ['neck', 'headLen', 'bodyLen', 'tailLen', 'belly', 'hips', 'shoulders', 'earL', 'earR']) o[key] = m(a[key], b[key]);
  o.bend = a.bend.map((v, i) => m(v, b.bend[i]));
  o.tail = a.tail.map((v, i) => m(v, b.tail[i]));
  for (const k2 of ['fl', 'fr', 'hl', 'hr']) o.paws[k2] = [m(a.paws[k2][0], b.paws[k2][0]), m(a.paws[k2][1], b.paws[k2][1])];
  return o;
}
