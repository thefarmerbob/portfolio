import { POS_WEIGHT, MATCH_THRESHOLD, KEYFRAMES, HOLD_FRAMES, BONE_OK, BONE_WARN, MISSING_HAND_COST } from './config.js';
import { HAND_CONNECTIONS } from './draw.js';

const pointDist = (a, b, i) => Math.hypot(a[2 * i] - b[2 * i], a[2 * i + 1] - b[2 * i + 1]);

// Worst point, not the mean: one finger out of place must block a match
// (averaging over 21 points let thumbs-up pass as a fist).
export function worstPointDistance(a, b) {
  let worst = 0;
  for (let i = 1; i < 21; i++) worst = Math.max(worst, pointDist(a.shape, b.shape, i));
  return worst;
}

function handDistance(a, b) {
  if (!a || !b) return MISSING_HAND_COST;
  return worstPointDistance(a, b) + POS_WEIGHT * Math.hypot(a.pos[0] - b.pos[0], a.pos[1] - b.pos[1]);
}

// Mean over the hands the sign uses; hands it doesn't use are ignored.
export function frameDistance(a, b, hands) {
  return hands.reduce((s, h) => s + handDistance(a[h], b[h]), 0) / hands.length;
}

export function missingHands(f, hands) {
  return f ? hands.filter((h) => !f[h]) : [...hands];
}

export function pickKeyframes(features, n) {
  if (features.length <= n) return [...features];
  return Array.from({ length: n }, (_, i) => features[Math.round((i * (features.length - 1)) / (n - 1))]);
}

export function boneErrors(user, ref, hands) {
  const out = {};
  for (const h of hands) {
    if (!user[h] || !ref[h]) continue;
    out[h] = HAND_CONNECTIONS.map(([, end]) => {
      const e = pointDist(user[h].shape, ref[h].shape, end);
      return e < BONE_OK ? 'ok' : e < BONE_WARN ? 'warn' : 'bad';
    });
  }
  return out;
}

// Walks through the sign's keyframes; each must be held HOLD_FRAMES frames in a row.
export class LearnSession {
  constructor(refFeatures, hands, opts = {}) {
    this.hands = hands;
    this.threshold = opts.threshold ?? MATCH_THRESHOLD;
    this.holdFrames = opts.holdFrames ?? HOLD_FRAMES;
    this.keys = pickKeyframes(refFeatures.filter(Boolean), opts.keyframes ?? KEYFRAMES);
    this.keyIndex = 0;
    this.held = 0;
  }

  get target() {
    return this.keys[Math.min(this.keyIndex, this.keys.length - 1)];
  }

  update(f) {
    if (this.keyIndex >= this.keys.length) {
      return { state: 'done', keyIndex: this.keyIndex, distance: null, missing: [], bones: null };
    }
    const missing = missingHands(f, this.hands);
    if (missing.length) {
      this.held = 0;
      return { state: 'tracking', keyIndex: this.keyIndex, distance: null, missing, bones: null };
    }
    const target = this.target;
    const distance = frameDistance(f, target, this.hands);
    const bones = boneErrors(f, target, this.hands);
    this.held = distance < this.threshold ? this.held + 1 : 0;
    if (this.held >= this.holdFrames) {
      this.keyIndex++;
      this.held = 0;
    }
    const state = this.keyIndex >= this.keys.length ? 'done' : 'tracking';
    return { state, keyIndex: this.keyIndex, distance, missing, bones };
  }
}
