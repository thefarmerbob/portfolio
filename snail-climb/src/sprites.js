// Characters, drawn procedurally at 1x into the 320x180 buffer.

const Sprites = {
  shells: {},
  shell(name) {
    if (!this.shells[name]) this.shells[name] = makeShell(SHELLS[name], 5);
    return this.shells[name];
  },
};

function makeShell(sc, r) {
  const size = 2 * r + 3, c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  const cx = r + 1;
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const dx = x - cx, dy = y - cx, d = Math.hypot(dx, dy);
      if (d > r + 0.5) continue;
      let col;
      if (d > r - 0.6) col = PAL.snailInk;
      else {
        const a = (Math.atan2(dy, dx) + Math.PI) / (2 * Math.PI);
        const k = d / 2.2 + a;
        if (k - Math.floor(k) < 0.3 && d > 0.8) col = sc.line;
        else if (dx + dy < -r * 0.5) col = sc.light;
        else col = sc.base;
      }
      g.fillStyle = col;
      g.fillRect(x, y, 1, 1);
    }
  return { canvas: c, r };
}

function bez(a, c, b, t) {
  const u = 1 - t;
  return { x: u * u * a.x + 2 * u * t * c.x + t * t * b.x, y: u * u * a.y + 2 * u * t * c.y + t * t * b.y };
}

// Big googly eye, 5x5, pupil wanders on its own. Dumb on purpose.
function drawGoogly(ctx, x, y, time, seed) {
  x = Math.round(x); y = Math.round(y);
  rect(ctx, x - 1, y - 2, 3, 5, PAL.snailInk);
  rect(ctx, x - 2, y - 1, 5, 3, PAL.snailInk);
  rect(ctx, x - 1, y - 1, 3, 3, PAL.paper);
  const px_ = Math.round(Math.sin(time * 1.3 + seed * 2.1) * 1.2);
  const py_ = Math.round(Math.cos(time * 0.8 + seed * 4.7) * 1.2);
  px(ctx, x + clamp(px_, -1, 1), y + clamp(py_, -1, 1), PAL.snailInk);
}

// ---------- climbing snail: elastic body pulled by the heavy shell ----------
// The physics only gives us E (eyes), T (tail) and sw (shell swing angle).
// SnailFX adds a springy shell so the body stretches and wobbles.

const SnailFX = {
  S: null, v: { x: 0, y: 0 }, J: { x: 0, y: 0 }, Jv: { x: 0, y: 0 },

  frame(s) {
    const E = s.E, T = s.T;
    let ux = T.x - E.x, uy = T.y - E.y;
    const len = Math.hypot(ux, uy) || 1;
    ux /= len; uy /= len;
    const reach = s.eyeHeld ? 8 : 5;
    const Hd = { x: E.x + ux * reach, y: E.y + uy * reach };
    const Tb = { x: T.x - ux * 2, y: T.y - uy * 2 };
    const mid = { x: (Tb.x + Hd.x) / 2, y: (Tb.y + Hd.y) / 2 };
    const target = { x: mid.x + Math.sin(s.sw) * 14, y: mid.y + 6 + Math.cos(s.sw) * 4 - Math.abs(Math.sin(s.sw)) * 3 };
    return { ux, uy, nx: -uy, ny: ux, Hd, Tb, mid, target };
  },

  update(s, dt) {
    const f = this.frame(s);
    if (!this.S) this.S = { ...f.target };
    const S = this.S, v = this.v;
    const ax = (f.target.x - S.x) * 70 - v.x * 3.2;
    const ay = (f.target.y - S.y) * 70 - v.y * 3.2 + 30;
    v.x += ax * dt; v.y += ay * dt;
    S.x += v.x * dt; S.y += v.y * dt;
    // don't let the body stretch forever
    const dx = S.x - f.mid.x, dy = S.y - f.mid.y, d = Math.hypot(dx, dy);
    if (d > 24) { S.x = f.mid.x + dx / d * 24; S.y = f.mid.y + dy / d * 24; }
    // eyes jiggle when the shell yanks
    this.Jv.x += (-this.J.x * 90 - this.Jv.x * 4 - ax * 0.015) * dt;
    this.Jv.y += (-this.J.y * 90 - this.Jv.y * 4 - ay * 0.015) * dt;
    this.J.x = clamp(this.J.x + this.Jv.x * dt, -3, 3);
    this.J.y = clamp(this.J.y + this.Jv.y * dt, -3, 3);
  },

  reset() { this.S = null; this.v = { x: 0, y: 0 }; },
};

function drawClimbSnail(ctx, s, time) {
  const f = SnailFX.frame(s);
  const { ux, uy, nx, ny, Hd, Tb } = f;
  const S = SnailFX.S || f.target;
  const C = { x: 2 * S.x - (Tb.x + Hd.x) / 2, y: 2 * S.y - (Tb.y + Hd.y) / 2 }; // curve passes through the shell

  // body gets thinner the more it is stretched
  const pts = [];
  let curveLen = 0;
  for (let i = 0; i <= 24; i++) {
    const p = bez(Tb, C, Hd, i / 24);
    if (i) curveLen += Math.hypot(p.x - pts[i - 1].x, p.y - pts[i - 1].y);
    pts.push(p);
  }
  const rest = Math.hypot(Tb.x - Hd.x, Tb.y - Hd.y) + 10;
  const thin = clamp(Math.sqrt(rest / curveLen), 0.55, 1.1);
  pts.forEach((p, i) => {
    const t = i / 24;
    p.r = (t < 0.3 ? 0.4 + t * 4.2 : 1.6) * thin;
  });

  for (const p of pts) fillCircle(ctx, p.x, p.y, p.r + 1, PAL.snailInk);
  for (const p of pts) fillCircle(ctx, p.x, p.y, p.r, PAL.body);

  // tail curls round its rock
  if (s.tailHeld && s.tailHold && s.tailHold.ground) {
    rect(ctx, Tb.x - 2, -2, 5, 2, PAL.snailInk);
    rect(ctx, Tb.x - 1, -2, 3, 1, PAL.body);
  } else if (s.tailHeld && s.tailHold) {
    World.drawHold(ctx, s.tailHold);
    const h = s.tailHold, side = Tb.x <= h.x ? -1 : 1;
    const cx = h.x + side * h.hw;
    rect(ctx, cx - 1, h.y - 2, 3, 4, PAL.snailInk);
    rect(ctx, cx, h.y - 1, 1, 2, PAL.body);
  } else if (!s.tailHeld) {
    const w = Math.sin(time * 12) * 2;
    px(ctx, Tb.x - ux * 2 + nx * w, Tb.y - uy * 2 + ny * w, PAL.bodyDark);
  }

  // shell rides on the stretchy middle
  const sh = Sprites.shell('player');
  ctx.drawImage(sh.canvas, Math.round(S.x) - sh.r - 1, Math.round(S.y) - sh.r - 1);

  // little head with a dumb open mouth
  fillCircle(ctx, Hd.x, Hd.y, 2.4, PAL.snailInk);
  fillCircle(ctx, Hd.x, Hd.y, 1.5, PAL.body);
  const mx = Hd.x + nx * 1.5, my = Hd.y + ny * 1.5 + 1;
  px(ctx, mx, my, PAL.snailInk);
  if (Math.sin(time * 2) > -0.3) px(ctx, mx, my + 1, PAL.pink);

  // eye stalks: long, thin, floppy. Googly eyes either side of the rock when gripping.
  const J = SnailFX.J;
  let e1, e2;
  if (s.eyeHeld && s.eyeHold) {
    World.drawHold(ctx, s.eyeHold);
    const h = s.eyeHold, a = h.hw + 2;
    e1 = { x: h.x + nx * a, y: h.y + ny * a - 2 };
    e2 = { x: h.x - nx * a, y: h.y - ny * a - 2 };
  } else {
    const w = Math.sin(time * 7) * 1.5;
    e1 = { x: Hd.x + nx * 4 - ux * 7 + w + J.x * 2, y: Hd.y + ny * 4 - uy * 7 + J.y * 2 };
    e2 = { x: Hd.x - nx * 4 - ux * 6 - w + J.x * 3, y: Hd.y - ny * 4 - uy * 6 + J.y * 3 };
  }
  for (const [e, k] of [[e1, 1], [e2, -1]]) {
    const bend = { x: (Hd.x + e.x) / 2 + J.x * k, y: (Hd.y + e.y) / 2 + J.y - 1 };
    line(ctx, Hd.x, Hd.y, bend.x, bend.y, PAL.bodyDark);
    line(ctx, bend.x, bend.y, e.x, e.y, PAL.bodyDark);
  }
  drawGoogly(ctx, e1.x, e1.y, time, 1);
  drawGoogly(ctx, e2.x, e2.y, time, 2);
}

// Side view snail, for the garden and for the lover. Skinny, inchworm-y, dumb.
// opts: still, bow, tongue (px), look {x,y} (eyes stretch toward it), eyeLen,
//       spin (eyes orbit the head), munch (mouth chomps)
function drawSideSnail(ctx, x, y, face, scheme, time, opts = {}) {
  const st = opts.still ? 0 : Math.sin(time * 4);
  const rx = 9 + st * 1.5;
  fillEllipse(ctx, x, y - 1.5, rx + 1, 2.2, PAL.snailInk);
  fillEllipse(ctx, x, y - 1.5, rx, 1.2, PAL.body);

  const hx = x + face * (rx - 1), hy = y - 5 + (opts.still ? 0 : Math.round(st * 0.6));
  const neck = [];
  for (let i = 0; i <= 5; i++) neck.push({ x: lerp(x + face * (rx - 4), hx, i / 5), y: lerp(y - 2, hy, i / 5) });
  for (const p of neck) fillCircle(ctx, p.x, p.y, 2.1, PAL.snailInk);
  fillCircle(ctx, hx, hy, 2.6, PAL.snailInk);
  for (const p of neck) fillCircle(ctx, p.x, p.y, 1.1, PAL.body);
  fillCircle(ctx, hx, hy, 1.6, PAL.body);
  rect(ctx, Math.min(x, x + face * (rx - 3)), y - 2, Math.abs(face * (rx - 3)), 1, PAL.body);

  const sh = Sprites.shell(scheme);
  const shx = Math.round(x - face * 2), shy = y - 7;
  ctx.drawImage(sh.canvas, shx - sh.r - 1, shy - sh.r - 1);
  if (opts.bow) {
    const bx = shx + face, by = shy - sh.r - 1;
    px(ctx, bx - 2, by - 1, PAL.snailInk); px(ctx, bx + 2, by - 1, PAL.snailInk);
    px(ctx, bx - 1, by, PAL.pink); px(ctx, bx + 1, by, PAL.pink); px(ctx, bx, by, PAL.snailInk);
    px(ctx, bx - 2, by, PAL.pink); px(ctx, bx + 2, by, PAL.pink);
  }

  // mouth: chomping, a long dumb tongue, or just a tongue tip
  const mx = hx + face * 2, my = hy + 1;
  if (opts.munch) {
    const open = Math.floor(time * 8) % 2 === 0;
    px(ctx, mx, my, PAL.snailInk);
    if (open) px(ctx, mx, my + 1, PAL.snailInk);
  } else if (opts.tongue) {
    px(ctx, mx, my, PAL.snailInk);
    rect(ctx, face > 0 ? mx + 1 : mx - opts.tongue, my + 1, opts.tongue, 1, PAL.pink);
    px(ctx, mx + face * (opts.tongue + 1), my + 2, PAL.pink);
  } else {
    px(ctx, mx, my, PAL.snailInk);
    if (Math.sin(time * 1.7 + x) > -0.2) px(ctx, mx, my + 1, PAL.pink);
  }

  // eye stalks
  const w = opts.still ? 0 : Math.sin(time * 3) * 1.2;
  let e1 = { x: hx + face * 4 + w, y: hy - 9 }, e2 = { x: hx - face * 1 - w, y: hy - 8 };
  if (opts.look) {
    const dx = opts.look.x - hx, dy = opts.look.y - (hy - 2), d = Math.hypot(dx, dy) || 1, L = opts.eyeLen || 9;
    e1 = { x: hx + dx / d * L + 1, y: hy - 2 + dy / d * L - 1 };
    e2 = { x: hx + dx / d * (L - 2) - 1, y: hy - 2 + dy / d * (L - 2) + 2 };
  } else if (opts.spin) {
    const a = time * 7;
    e1 = { x: hx + Math.cos(a) * 7, y: hy - 4 + Math.sin(a) * 5 };
    e2 = { x: hx + Math.cos(a + Math.PI) * 7, y: hy - 4 + Math.sin(a + Math.PI) * 5 };
  } else if (opts.eyeLen) {
    const k = opts.eyeLen / 9;
    e1 = { x: hx + (e1.x - hx) * k, y: hy + (e1.y - hy) * k };
    e2 = { x: hx + (e2.x - hx) * k, y: hy + (e2.y - hy) * k };
  }
  for (const e of [e1, e2]) {
    const b = { x: (hx + e.x) / 2 + face, y: (hy + e.y) / 2 };
    line(ctx, hx, hy - 1, b.x, b.y, PAL.bodyDark);
    line(ctx, b.x, b.y, e.x, e.y + 2, PAL.bodyDark);
  }
  drawGoogly(ctx, e1.x, e1.y, time, face + 3);
  drawGoogly(ctx, e2.x, e2.y, time, face + 7);
}

// The raven: the only pure black thing in the game.
function drawRaven(ctx, x, y, f, frame) {
  const K = PAL.raven;
  const P = (dx, dy) => [x + dx * f, y + dy];
  fillPoly(ctx, [P(-5, -2), P(-13, -5), P(-13, 1), P(-5, 2)], K);
  fillEllipse(ctx, x, y, 7, 4, K);
  fillCircle(ctx, x + 6 * f, y - 3, 3.2, K);
  fillPoly(ctx, [P(8, -4.5), P(13, -2.5), P(8, -1)], K);
  const wings = [
    [P(-3, -2), P(-10, -12), P(-1, -14), P(4, -2)],
    [P(-4, -2), P(-15, -4), P(-7, 2), P(3, 0)],
    [P(-3, 0), P(-9, 10), P(0, 11), P(4, 1)],
    [P(-4, -2), P(-15, -4), P(-7, 2), P(3, 0)],
  ];
  fillPoly(ctx, wings[frame % 4], K);
  line(ctx, x - f, y + 3, x - f, y + 7, K);
  line(ctx, x + 2 * f, y + 3, x + 2 * f, y + 7, K);
  px(ctx, x + 7 * f, y - 4, PAL.cream);
}

function drawSign(ctx, cx, ty, text) {
  const lines = wrapWords(text.toUpperCase(), 11);
  const w = Math.max(...lines.map(l => textWidth(l))) + 6, h = lines.length * 6 + 4;
  const x0 = Math.round(cx - w / 2);
  line(ctx, cx, ty - 4, cx, ty, PAL.inkSoft);
  rect(ctx, x0 + 1, ty, w - 2, h, PAL.ink);
  rect(ctx, x0, ty + 1, w, h - 2, PAL.ink);
  rect(ctx, x0 + 1, ty + 1, w - 2, h - 2, PAL.paper);
  lines.forEach((l, i) => drawText(ctx, l, Math.round(cx - textWidth(l) / 2), ty + 3 + i * 6, PAL.ink));
}

const HEART = ['.#.#.', '#####', '.###.', '..#..'];
function drawHeart(ctx, x, y, c = PAL.heart) {
  x = Math.round(x) - 2; y = Math.round(y);
  for (let r = 0; r < 4; r++)
    for (let k = 0; k < 5; k++) if (HEART[r][k] === '#') px(ctx, x + k, y + r, c);
  px(ctx, x + 1, y + 1, PAL.heartLight);
}
