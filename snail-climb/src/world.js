// The endless wall, its bouldering holds, and the garden at its base.
// World coordinates: x is screen x, y=0 is the ground, climbing goes to negative y.
// Terrain is drawn on a 2x grid (chunky, Celeste-like), characters stay 1x.

const WALL_L = 116, WALL_R = 204, CHUNK = 128;
// chunky hold shapes on the 2px grid
const HOLD_SHAPES = [
  ['.##.', '####', '.##.'],
  ['.###.', '#####', '.###.'],
  ['.##', '###', '##.'],
  ['##.', '###', '.##'],
];

const World = {
  chunks: new Map(),
  holds: [],

  // wall edges on the coarse (2px) grid
  edges(cy) {
    const b = Math.floor(cy / 3);
    let l = WALL_L / 2 + Math.round((hash(b, 11) - 0.5) * 3);
    let r = WALL_R / 2 + Math.round((hash(b, 23) - 0.5) * 3);
    if (hash(b, 31) < 0.12) l += 2;
    if (hash(b, 37) < 0.12) r -= 2;
    if (hash(b, 41) < 0.08) l -= 2;
    if (hash(b, 43) < 0.08) r += 2;
    return [l, r];
  },

  chunk(k) {
    if (this.chunks.has(k)) return this.chunks.get(k);
    const c = document.createElement('canvas');
    c.width = W; c.height = CHUNK;
    const g = c.getContext('2d');
    const set = (cx, cj, col) => { g.fillStyle = col; g.fillRect(cx * 2, cj * 2, 2, 2); };
    for (let cj = 0; cj < CHUNK / 2; cj++) {
      const cy = (k * CHUNK) / 2 + cj;
      if (cy >= 0) continue;
      const [l, r] = this.edges(cy);
      const [lu, ru] = this.edges(cy - 1);
      const [ld, rd] = this.edges(cy + 1);
      const high = cy * 2 < -3 * STAGE_H; // moss turns into snow up high
      for (let cx = l - 1; cx <= r + 1; cx++) {
        let col = null;
        const outside = cx < l || cx > r;
        if (outside) {
          // foliage / snow tufts poking out of the edges
          const side = cx < l ? 0 : 1, tuft = hash(Math.floor(cy / 2), 50 + side);
          if (tuft < 0.14 && (cx === l - 1 || cx === r + 1)) col = high ? PAL.snow : PAL.moss;
          if (col) set(cx, cj, col);
          continue;
        }
        // flat purple face, lilac rim on the left, a few specks: that's it
        if (cx === l || cx === r || cx < lu || cx > ru || cx < ld || cx > rd) col = PAL.ink;
        else if (cx === l + 1 || cx < lu + 1 || cx < ld + 1) col = PAL.wallRim;
        else {
          const h = hash(cx, cy);
          col = h < 0.005 ? PAL.ink : PAL.wall;
        }
        set(cx, cj, col);
      }
    }
    this.chunks.set(k, c);
    if (this.chunks.size > 40) this.chunks.delete(this.chunks.keys().next().value);
    return c;
  },

  drawWall(ctx, camTop) {
    for (let k = Math.floor(camTop / CHUNK); k <= Math.floor((camTop + H) / CHUNK); k++) {
      if (k >= 0) continue;
      ctx.drawImage(this.chunk(k), 0, k * CHUNK);
    }
  },

  // Holds are a chain of reachable rocks plus some decoys.
  ensureHolds(minY) {
    if (!this.holds.length) {
      this.rand = rng(1234);
      // a low row you can reach from the ground, then the chain upward
      for (const x of [128, 148, 168, 188]) this.holds.push(this.mkHold(x, -18));
      this.last = this.mkHold(158, -40);
      this.holds.push(this.last);
      this.startTail = this.holds[1];
      this.startEye = this.last;
    }
    const R = this.rand;
    while (this.last.y > minY - 80) {
      const prev = this.last;
      let ang = -Math.PI / 2 + (R() - 0.5) * 1.9;
      const dist = 19 + R() * 8;
      let nx = prev.x + Math.cos(ang) * dist;
      if (nx < WALL_L + 14 || nx > WALL_R - 14) { ang = -Math.PI - ang; nx = prev.x + Math.cos(ang) * dist; }
      const ny = prev.y + Math.sin(ang) * dist;
      this.last = this.mkHold(nx, ny);
      this.holds.push(this.last);
      if (R() < 0.5) {
        const dx = WALL_L + 14 + R() * (WALL_R - WALL_L - 28), dy = ny + (R() - 0.5) * 24;
        if (this.holds.slice(-6).every(h => Math.hypot(h.x - dx, h.y - dy) > 14)) this.holds.push(this.mkHold(dx, dy));
      }
    }
  },

  mkHold(x, y) {
    const R = this.rand;
    const shape = HOLD_SHAPES[Math.floor(R() * HOLD_SHAPES.length)];
    const cols = shape[0].length, rows = shape.length;
    return { x: Math.round(x / 2) * 2, y: Math.round(y / 2) * 2, shape, cols, rows, col: Math.floor(R() * HOLD_COLORS.length), hw: cols + 2 };
  },

  drawHolds(ctx, camTop) {
    for (const h of this.holds) {
      if (h.y < camTop - 10 || h.y > camTop + H + 10) continue;
      this.drawHold(ctx, h);
    }
  },

  // chunky 2x hold with a rounded ink ring
  drawHold(ctx, h) {
    if (h.ground) return;
    const solid = HOLD_COLORS[h.col] === 'ink';
    const base = solid ? PAL.ink : PAL.cream, light = PAL.cream;
    const ox = h.x - h.cols, oy = h.y - h.rows;
    const inside = (c, r) => c >= 0 && c < h.cols && r >= 0 && r < h.rows && h.shape[r][c] === '#';
    for (let r = -1; r <= h.rows; r++)
      for (let c = -1; c <= h.cols; c++) {
        let col = null;
        if (inside(c, r)) col = !inside(c - 1, r - 1) && !inside(c, r - 1) && !inside(c - 1, r) ? light : base;
        else if (inside(c - 1, r) || inside(c + 1, r) || inside(c, r - 1) || inside(c, r + 1)) col = PAL.ink;
        if (col) rect(ctx, ox + c * 2, oy + r * 2, 2, 2, col);
      }
  },

  drawGarden(ctx, time, eaten = 0) {
    // fence
    for (let x = 4; x < 56; x += 10) {
      rect(ctx, x - 2, -14, 6, 14, PAL.ink);
      rect(ctx, x, -12, 2, 12, PAL.cream);
    }
    rect(ctx, 0, -10, 60, 2, PAL.ink);
    rect(ctx, 0, -6, 60, 2, PAL.ink);

    // ground: mint with an ink edge and tufts
    rect(ctx, 0, 0, W, 60, PAL.grass);
    rect(ctx, 0, 0, W, 2, PAL.ink);
    for (let x = 0; x < W; x += 2) {
      const h = hash(x, 5);
      if (h < 0.3) { rect(ctx, x, -2, 2, 2, PAL.ink); rect(ctx, x, 0, 2, 2, PAL.grass); }
      if (h < 0.08) { rect(ctx, x, -4, 2, 2, PAL.ink); rect(ctx, x, -2, 2, 2, PAL.grass); rect(ctx, x, 0, 2, 2, PAL.grass); }
      if (hash(x, 9) < 0.05) rect(ctx, x, 10 + Math.floor(hash(x, 2) * 8) * 2, 2, 2, PAL.ink);
    }

    // flowers (the one at 114 is the lover's snack)
    const flowers = [[18, PAL.ink], [44, PAL.lilac], [114, PAL.ink], [236, PAL.lilac], [262, PAL.ink], [288, PAL.cream], [308, PAL.ink]];
    for (const [x, c] of flowers) {
      if (x === 114 && eaten >= 3) continue;
      rect(ctx, x, -4, 1, 4, PAL.ink);
      const w = x === 114 ? 3 - eaten : 3;
      if (w > 0) rect(ctx, x - 1, -7, w, 3, c);
      if (w > 1) px(ctx, x, -6, PAL.cream);
    }

    // mushrooms by the wall
    for (const [x, s] of [[222, 2], [212, 0]]) {
      rect(ctx, x - 1, -4 - s, 2, 4 + s, PAL.cream);
      rect(ctx, x - 4, -8 - s, 8, 2, PAL.ink);
      rect(ctx, x - 5, -6 - s, 10, 2, PAL.ink);
      rect(ctx, x - 3, -6 - s, 6, 2, PAL.ink);
      rect(ctx, x - 2, -6 - s, 2, 1, PAL.cream);
    }
  },
};
