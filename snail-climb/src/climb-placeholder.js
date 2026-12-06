// PLACEHOLDER MOTION. Just enough movement to show off the visuals.
// The real physics replaces this file. The renderer only reads Climb.s:
//
//   E          {x, y}  where the eye stalks are (on a rock when eyeHeld)
//   T          {x, y}  where the tail is (on a rock when tailHeld)
//   eyeHeld    bool
//   tailHeld   bool
//   eyeHold / tailHold   the World.holds entry being gripped, or null
//   sw         shell swing angle in radians (0 = hanging straight down)
//   falling    bool, true when both ends are off
//
// Both ends can be let go at once: the snail falls. Nothing catches it for you:
// P2 has to press the key while that end is right on a rock. If it hits the
// garden it splats for a moment, then resets onto the starting rocks.
// Hanging from a rock by only one end gets tiring: after TIRED_SECS the last
// grip gives out and the snail falls. s.tired goes 0..1 for the UI.
// Climb.forceRelease(end) is what the raven's peck calls.

const TIRED_SECS = 7;
const GRAB_R = 8;         // how close the end has to be to a rock (was 6)
const GRAB_BUFFER = 0.15; // seconds a missed grab keeps trying
//
// update() returns events ({t:'grab'|'miss'|'fall'|'landed'|'reset'|'tired', x, y}) for popups.

const Climb = {
  s: null,

  init(tailHold, eyeHold) {
    this.s = {
      E: { x: eyeHold.x, y: eyeHold.y }, T: { x: tailHold.x, y: tailHold.y },
      eyeHeld: true, tailHeld: true, eyeHold, tailHold,
      sw: 0, swv: 0, phi: 0, phiv: 0, L: 24, push: 0, splatT: 0,
      falling: false, vx: 0, vy: 0, dangleT: 0, tired: 0, want: { eye: 0, tail: 0 },
    };
  },

  update(dt, inp, holds) {
    let s = this.s;
    const ev = [];
    // lying flat after a fall: wait, then start over at the bottom
    if (s.splatT > 0) {
      s.splatT -= dt;
      if (s.splatT <= 0) {
        this.init(World.startTail, World.startEye);
        ev.push({ t: 'reset', x: World.startEye.x, y: World.startEye.y });
      }
      return ev;
    }
    s.push = (inp.right ? 1 : 0) - (inp.left ? 1 : 0);

    // Player 1: the heavy shell builds momentum.
    s.swv += (-Math.sin(s.sw) * 14 + s.push * 16) * dt;
    s.swv *= Math.pow(0.25, dt);
    s.sw = clamp(s.sw + s.swv * dt, -1.4, 1.4);

    // Player 2: let go / catch, for either end, any time.
    if (inp.eyes) this.toggle('eye', holds, ev);
    if (inp.tail) this.toggle('tail', holds, ev);
    // a grab pressed a moment too early keeps trying for GRAB_BUFFER seconds
    for (const end of ['eye', 'tail']) {
      const w = s.want[end];
      if (w <= 0) continue;
      s.want[end] = w - dt;
      if (this.isHeld(end) || this.grab(end, holds, ev)) s.want[end] = 0;
      else if (s.want[end] <= 0) { const P = end === 'eye' ? s.E : s.T; ev.push({ t: 'miss', x: P.x, y: P.y }); }
    }

    if (s.falling) {
      s.vy = Math.min(s.vy + 260 * dt, 220);
      s.vx = s.vx * Math.pow(0.5, dt) + s.push * 50 * dt; // P1 can steer a little
      for (const P of [s.E, s.T]) { P.x += s.vx * dt; P.y += s.vy * dt; }
      if (Math.max(s.E.y, s.T.y) >= -2) {
        // splat: tail sticks to the ground, head flops over
        const x = clamp((s.E.x + s.T.x) / 2, WALL_L + 6, WALL_R - 6), dir = s.E.x >= s.T.x ? 1 : -1;
        s.falling = false;
        s.T.x = x; s.T.y = -1;
        s.tailHeld = true; s.tailHold = { ground: true, x, y: -1 };
        s.eyeHeld = false; s.eyeHold = null;
        s.L = 22; s.phi = dir * Math.PI / 2; s.phiv = 0;
        s.E.x = x + dir * 22; s.E.y = -1;
        s.splatT = 1.2;
        ev.push({ t: 'landed', x, y: -4 });
      }
      return ev;
    }

    // The free end swings around the end that is still holding on.
    const free = !s.eyeHeld ? 'E' : !s.tailHeld ? 'T' : null;

    // one end on a rock: the clock is ticking
    const anchorHold = free === 'E' ? s.tailHold : free === 'T' ? s.eyeHold : null;
    if (anchorHold && !anchorHold.ground) {
      s.dangleT += dt;
      if (s.dangleT >= TIRED_SECS) {
        ev.push({ t: 'tired', x: (s.E.x + s.T.x) / 2, y: (s.E.y + s.T.y) / 2 });
        this.release(free === 'E' ? 'tail' : 'eye', ev);
      }
    } else s.dangleT = 0;
    s.tired = clamp(s.dangleT / TIRED_SECS, 0, 1);
    if (s.falling) return ev;
    if (free) {
      const A = free === 'E' ? s.T : s.E, P = s[free];
      s.L += (26 - s.L) * Math.min(1, dt * 4);
      // hanging from a rock it swings down; lying on the ground it flops flat
      const onGround = (free === 'E' ? s.tailHold : s.eyeHold)?.ground;
      const grav = onGround ? Math.cos(s.phi) * Math.sign(Math.sin(s.phi) || 1) * 7 : -Math.sin(s.phi) * 7;
      s.phiv += (grav + s.push * 9) * dt;
      s.phiv *= Math.pow(0.4, dt);
      s.phi += s.phiv * dt;
      P.x = A.x + Math.sin(s.phi) * s.L;
      P.y = Math.min(-1, A.y + Math.cos(s.phi) * s.L);
    }
    return ev;
  },

  isHeld(end) { return end === 'eye' ? this.s.eyeHeld : this.s.tailHeld; },

  toggle(end, holds, ev) {
    if (this.isHeld(end)) { this.s.want[end] = 0; this.release(end, ev); }
    else if (!this.grab(end, holds, ev)) this.s.want[end] = GRAB_BUFFER;
  },

  // Let go of one end. If the other end is already off, the snail falls.
  release(end, ev = []) {
    const s = this.s, isEye = end === 'eye';
    if (!this.isHeld(end)) return ev;
    const wasDangling = !s.eyeHeld || !s.tailHeld;
    if (isEye) { s.eyeHeld = false; s.eyeHold = null; } else { s.tailHeld = false; s.tailHold = null; }
    if (wasDangling) {
      // carry some of the swing into the fall
      s.vx = Math.cos(s.phi) * s.phiv * s.L * 0.4;
      s.vy = -15;
      s.falling = true;
      ev.push({ t: 'fall', x: (s.E.x + s.T.x) / 2, y: (s.E.y + s.T.y) / 2 });
    } else {
      const P = isEye ? s.E : s.T, A = isEye ? s.T : s.E;
      s.phi = Math.atan2(P.x - A.x, P.y - A.y);
      s.phiv = s.swv * 0.8; // shell momentum carries into the swing
      s.L = Math.hypot(P.x - A.x, P.y - A.y);
    }
    return ev;
  },

  forceRelease(end) { return this.release(end, []); },

  // returns true if it caught a rock (a miss is reported by the grab buffer)
  grab(end, holds, ev) {
    const s = this.s, isEye = end === 'eye';
    const P = isEye ? s.E : s.T, A = isEye ? s.T : s.E;
    const anchor = isEye ? s.tailHold : s.eyeHold;
    const dangling = !s.falling && anchor;
    let best = null, bd = Infinity;
    for (const h of holds) {
      if (h === anchor) continue;
      // close to the free end...
      let d = Math.hypot(h.x - P.x, h.y - P.y);
      if (d > GRAB_R) d = Infinity;
      // ...or a rock the body is lying across, nearer than full stretch
      if (dangling && d === Infinity) {
        const dx = P.x - A.x, dy = P.y - A.y, len2 = dx * dx + dy * dy || 1;
        const t = clamp(((h.x - A.x) * dx + (h.y - A.y) * dy) / len2, 0, 1);
        const along = Math.hypot(h.x - A.x, h.y - A.y);
        const off = Math.hypot(h.x - (A.x + dx * t), h.y - (A.y + dy * t));
        if (along >= 12 && off <= GRAB_R - 2) d = off + 2;
      }
      if (d < bd) { bd = d; best = h; }
    }
    if (!best) return false;
    P.x = best.x; P.y = best.y;
    if (isEye) { s.eyeHeld = true; s.eyeHold = best; } else { s.tailHeld = true; s.tailHold = best; }
    if (s.falling) {
      // caught mid-fall: now dangling from this end
      s.falling = false;
      s.L = Math.max(14, Math.hypot(A.x - P.x, A.y - P.y));
      s.phi = Math.atan2(A.x - P.x, A.y - P.y);
      s.phiv = s.vx / s.L;
      s.swv += s.vx * 0.05;
    } else {
      s.swv += s.phiv * 0.3;
    }
    ev.push({ t: 'grab', x: P.x, y: P.y });
    return true;
  },
};
