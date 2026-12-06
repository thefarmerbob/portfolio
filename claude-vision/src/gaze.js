import { GAZE_RIDGE, GAZE_SMOOTHING, GAZE_FEATURE_FRAMES, CALIB_MIN_DOTS, CALIB_MIN_SAMPLES, CALIB_KEEP } from './config.js';

// MediaPipe face mesh indices (478-point model with irises).
const EYES = [
  { outer: 33, inner: 133, top: 159, bottom: 145, iris: 468 },   // subject's left eye
  { outer: 263, inner: 362, top: 386, bottom: 374, iris: 473 },  // subject's right eye
];
export const FEATURE_COUNT = 9;
// Smallest spread each feature is expected to have, in its own units:
// [lu, lv, ru, rv, yaw, pitch, x/z, y/z, z]. Standardising by a near-zero calibration spread
// (e.g. head held still) would magnify a small head tilt later into a jump of hundreds of pixels.
const MIN_STD = [0.02, 0.02, 0.02, 0.02, 0.05, 0.05, 0.02, 0.02, 2];
const EYE_CLOSED = 0.15; // lid gap / eye width below this = closed

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

// Iris position inside each eye (u along outer→inner corner axis, v perpendicular), both
// normalised by eye width, plus head pose from MediaPipe's 3D face transform (column-major 4×4):
// yaw, pitch, head position as angles from the camera (x/z, y/z) and distance z (≈ cm).
export function gazeFeatures(lm, matrix) {
  if (!lm || !matrix) return null;
  const z = matrix[14];
  if (Math.abs(z) < 1e-6) return null;
  const out = [];
  for (const e of EYES) {
    const o = lm[e.outer], i = lm[e.inner], iris = lm[e.iris];
    const width = dist(o, i);
    if (!width || dist(lm[e.top], lm[e.bottom]) < EYE_CLOSED * width) return null;
    const ax = (i.x - o.x) / width, ay = (i.y - o.y) / width;
    const dx = iris.x - (o.x + i.x) / 2, dy = iris.y - (o.y + i.y) / 2;
    out.push((dx * ax + dy * ay) / width, (dy * ax - dx * ay) / width);
  }
  const yaw = Math.atan2(matrix[8], matrix[10]);
  const pitch = Math.atan2(-matrix[9], Math.hypot(matrix[8], matrix[10]));
  return [...out, yaw, pitch, matrix[12] / z, matrix[13] / z, z];
}

// Solves A x = b in place (Gaussian elimination with partial pivoting).
function solve(A, b) {
  const n = b.length;
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
    [A[c], A[p]] = [A[p], A[c]];
    [b[c], b[p]] = [b[p], b[c]];
    for (let r = c + 1; r < n; r++) {
      const f = A[r][c] / A[c][c];
      for (let k = c; k < n; k++) A[r][k] -= f * A[c][k];
      b[r] -= f * b[c];
    }
  }
  const x = Array(n).fill(0);
  for (let r = n - 1; r >= 0; r--) {
    let s = b[r];
    for (let k = r + 1; k < n; k++) s -= A[r][k] * x[k];
    x[r] = s / A[r][r];
  }
  return x;
}

// Ridge regression from features to screen x and y, fitted on calibration samples.
export function fitGaze(samples, ridge = GAZE_RIDGE) {
  const perDot = new Map();
  for (const s of samples) perDot.set(s.dot, (perDot.get(s.dot) ?? 0) + 1);
  const goodDots = [...perDot.values()].filter((n) => n >= CALIB_MIN_SAMPLES).length;
  if (goodDots < CALIB_MIN_DOTS) throw new Error('Not enough data');

  const d = samples[0].features.length;
  const mean = Array(d).fill(0), std = Array(d).fill(0);
  for (const s of samples) s.features.forEach((v, j) => (mean[j] += v / samples.length));
  for (const s of samples) s.features.forEach((v, j) => (std[j] += (v - mean[j]) ** 2 / samples.length));
  for (let j = 0; j < d; j++) std[j] = Math.max(Math.sqrt(std[j]), MIN_STD[j] ?? 1e-6);

  const rows = samples.map((s) => [...s.features.map((v, j) => (v - mean[j]) / std[j]), 1]);
  const n = d + 1;
  const fit = (target) => {
    const A = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) =>
      rows.reduce((sum, r) => sum + r[i] * r[j], 0) + (i === j && i < d ? ridge * samples.length : 0)));
    const b = Array.from({ length: n }, (_, i) => rows.reduce((sum, r, k) => sum + r[i] * target[k], 0));
    return solve(A, b);
  };
  return { mean, std, wx: fit(samples.map((s) => s.x)), wy: fit(samples.map((s) => s.y)) };
}

export function predictGaze(model, features) {
  const row = [...features.map((v, j) => (v - model.mean[j]) / model.std[j]), 1];
  const dot = (w) => row.reduce((s, v, j) => s + v * w[j], 0);
  return { x: dot(model.wx), y: dot(model.wy) };
}

export class Smoother {
  constructor(alpha = GAZE_SMOOTHING) {
    this.alpha = alpha;
    this.point = null;
  }

  push(p) {
    if (!p) return this.point;
    this.point = this.point
      ? { x: this.point.x + this.alpha * (p.x - this.point.x), y: this.point.y + this.alpha * (p.y - this.point.y) }
      : { ...p };
    return this.point;
  }
}

// Moving average of the last n feature vectors; a null (blink / face lost) starts over.
export class FeatureWindow {
  constructor(n = GAZE_FEATURE_FRAMES) {
    this.n = n;
    this.frames = [];
  }

  push(f) {
    if (!f) {
      this.frames = [];
      return null;
    }
    this.frames.push(f);
    if (this.frames.length > this.n) this.frames.shift();
    return f.map((_, j) => this.frames.reduce((s, fr) => s + fr[j], 0) / this.frames.length);
  }
}

const median = (xs) => {
  const s = [...xs].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

// Per calibration dot, keeps the CALIB_KEEP share of frames closest to that dot's median reading,
// dropping glances away, half-blinks and tracking glitches.
export function cleanSamples(samples, keep = CALIB_KEEP) {
  const byDot = new Map();
  for (const s of samples) byDot.set(s.dot, [...(byDot.get(s.dot) ?? []), s]);
  const kept = [];
  for (const group of byDot.values()) {
    const med = group[0].features.map((_, j) => median(group.map((s) => s.features[j])));
    const dist = (s) => Math.hypot(...s.features.map((v, j) => (v - med[j]) / (MIN_STD[j] ?? 1)));
    const sorted = [...group].sort((a, b) => dist(a) - dist(b));
    kept.push(...sorted.slice(0, Math.ceil(group.length * keep)));
  }
  return kept;
}

const finiteArray = (a, n) => Array.isArray(a) && a.length === n && a.every(Number.isFinite);

// A saved model is usable only if it matches the current feature set and holds real numbers.
export function isValidModel(m, d = FEATURE_COUNT) {
  return Boolean(m) && finiteArray(m.mean, d) && finiteArray(m.std, d) && finiteArray(m.wx, d + 1) && finiteArray(m.wy, d + 1);
}

export const clampToScreen = (p, w, h) => ({ x: Math.min(Math.max(p.x, 0), w), y: Math.min(Math.max(p.y, 0), h) });
