import { worstPointDistance } from './match.js';
import { MISSING_HAND_COST, GESTURE_THRESHOLD, GESTURE_HOLD_MS, GESTURE_COOLDOWN_MS, GESTURE_RELEASE_MS } from './config.js';

// Hand shape only — where the hand is doesn't matter for a command.
export function shapeDistance(a, b, hands) {
  const d = hands.map((h) => (a[h] && b[h] ? worstPointDistance(a[h], b[h]) : MISSING_HAND_COST));
  return d.reduce((s, v) => s + v, 0) / hands.length;
}

export function closestCommand(f, commands) {
  if (!f) return null;
  let best = null;
  for (const command of commands) {
    const distance = shapeDistance(f, command.shape, command.hands);
    if (!best || distance < best.distance) best = { command, distance };
  }
  return best;
}

export function matchCommand(f, commands) {
  const best = closestCommand(f, commands);
  return best && best.distance < GESTURE_THRESHOLD ? best : null;
}

// The item closest to all others — the most typical pose of a recording.
export function medoid(items, distance) {
  let best = items[0], bestSum = Infinity;
  for (const a of items) {
    const sum = items.reduce((s, b) => s + distance(a, b), 0);
    if (sum < bestSum) [best, bestSum] = [a, sum];
  }
  return best;
}

// 1 = perfect, 0.5 = exactly at the trigger threshold, 0 = twice the threshold or worse.
export const confidence = (distance) => Math.min(1, Math.max(0, 1 - distance / (2 * GESTURE_THRESHOLD)));

// One deliberate gesture = one fire: hold GESTURE_HOLD_MS, then the hand must drop (no match for
// GESTURE_RELEASE_MS — a one-frame flicker is not a release) and GESTURE_COOLDOWN_MS must pass
// before anything fires again.
export class GestureTrigger {
  constructor() {
    this.current = null;
    this.since = 0;
    this.lastFire = -Infinity;
    this.needsRelease = false;
    this.releasedSince = null;
  }

  update(command, tMs) {
    if (!command) {
      this.current = null;
      this.releasedSince ??= tMs;
      if (tMs - this.releasedSince >= GESTURE_RELEASE_MS) this.needsRelease = false;
      return { fired: null, progress: 0 };
    }
    this.releasedSince = null;
    if (command.id !== this.current) {
      this.current = command.id;
      this.since = tMs;
    }
    const ready = !this.needsRelease && tMs - this.lastFire >= GESTURE_COOLDOWN_MS;
    if (!ready) return { fired: null, progress: 0 };
    const progress = Math.min((tMs - this.since) / GESTURE_HOLD_MS, 1);
    if (progress < 1) return { fired: null, progress };
    this.lastFire = tMs;
    this.needsRelease = true;
    return { fired: command, progress: 1 };
  }
}
