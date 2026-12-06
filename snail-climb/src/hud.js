// Screen-space UI, Celeste-style: minimal translucent dark bars hugging the
// screen edges, slanted ends, cream text. Nothing boxy in the middle of the play.

// size of the UI layer in game pixels: at least 320x180, same shape as the window
const UI = { w: W, h: H };

const HUD = {
  // translucent bar; slant: 'r' = right end leans, 'l' = left end leans, 'both'
  bar(ctx, x, y, w, h, slant = 'r', alpha = 1) {
    ctx.globalAlpha = alpha;
    ctx.fillStyle = PAL.ink;
    for (let i = 0; i < h; i++) {
      const x0 = x + (slant === 'l' || slant === 'both' ? Math.floor((h - 1 - i) / 2) : 0);
      const x1 = x + w - (slant === 'r' || slant === 'both' ? Math.floor(i / 2) : 0);
      ctx.fillRect(x0, y + i, x1 - x0, 1);
    }
    ctx.globalAlpha = 1;
  },

  key(ctx, x, y, label, down, hot) {
    const fill = down || hot ? PAL.paper : null;
    rect(ctx, x + 1, y, 7, 1, PAL.paper);
    rect(ctx, x + 1, y + 8, 7, 1, PAL.paper);
    rect(ctx, x, y + 1, 1, 7, PAL.paper);
    rect(ctx, x + 8, y + 1, 1, 7, PAL.paper);
    if (fill) rect(ctx, x + 1, y + 1, 7, 7, fill);
    drawText(ctx, label, x + 3, y + 2, fill ? PAL.ink : PAL.paper);
  },

  // filled = gripping, hollow = free (blinks)
  pip(ctx, x, y, on, blink) {
    if (on || blink) rect(ctx, x, y, 3, 3, PAL.paper);
    if (!on) px(ctx, x + 1, y + 1, PAL.ink);
  },

  climb(ctx, G, s, keys) {
    const blink = Math.floor(G.time * 4) % 2 === 0;

    // warning arrow while the raven is flying in from off screen
    const r = G.raven;
    if (r.mode === 'incoming' && (r.x < 0 || r.x > W) && blink) {
      const y = clamp(Math.round(r.y - G.camTop), 30, UI.h - 30);
      if (r.x < 0) fillPoly(ctx, [[3, y], [9, y - 5], [9, y + 5]], PAL.raven);
      else fillPoly(ctx, [[UI.w - 3, y], [UI.w - 9, y - 5], [UI.w - 9, y + 5]], PAL.raven);
    }

    // P1: swinger, bottom left
    this.bar(ctx, 0, UI.h - 17, 86, 17, 'r');
    drawText(ctx, 'P1', 4, UI.h - 11, PAL.paper);
    this.key(ctx, 14, UI.h - 13, 'A', !!keys.a, false);
    this.key(ctx, 25, UI.h - 13, 'D', !!keys.d, false);
    drawText(ctx, 'SWING', 37, UI.h - 14, PAL.paper);
    rect(ctx, 37, UI.h - 6, 34, 1, PAL.paper);
    const mx = 54 + Math.round(clamp(s.sw / 1.4, -1, 1) * 16);
    rect(ctx, mx - 1, UI.h - 8, 3, 3, SHELLS.player.base);

    // P2: grabber, bottom right
    const bw = 104, bx = UI.w - bw;
    this.bar(ctx, bx, UI.h - 17, bw, 17, 'l');
    drawText(ctx, 'P2', bx + 11, UI.h - 11, PAL.paper);
    this.key(ctx, bx + 21, UI.h - 13, '↑', !!keys.ArrowUp, !s.eyeHeld && blink);
    drawText(ctx, 'EYES', bx + 33, UI.h - 11, PAL.paper);
    this.pip(ctx, bx + 50, UI.h - 10, s.eyeHeld, blink);
    this.key(ctx, bx + 58, UI.h - 13, '↓', !!keys.ArrowDown, !s.tailHeld && blink);
    drawText(ctx, 'TAIL', bx + 70, UI.h - 11, PAL.paper);
    this.pip(ctx, bx + 87, UI.h - 10, s.tailHeld, blink);

    if (G.hintT > 0 && G.hintT < 5 && (!G.banner || G.banner.t > 3.2)) {
      const t = 'LET GO WITH ONE END · SWING · CATCH';
      drawTextOutlined(ctx, t, UI.w / 2 - textWidth(t) / 2, 30, PAL.paper, PAL.ink);
    }
  },

  // chapter card: a dark band slides in from the left
  banner(ctx, b) {
    if (!b || b.t > 3.2) return;
    const k = Math.min(1, b.t * 3, (3.2 - b.t) * 3);
    const w = Math.round(ease(clamp(k, 0, 1)) * 200);
    if (w < 4) return;
    this.bar(ctx, 0, 58, w, 36, 'r');
    if (k < 0.9) return;
    drawText(ctx, b.a, 14, 64, PAL.paper);
    drawText(ctx, b.b, 14, 74, PAL.paper, 2);
  },

  title(ctx, time) {
    const t = 'SNAIL CLIMB';
    drawTextOutlined(ctx, t, 160 - textWidth(t, 3) / 2, 30, PAL.paper, PAL.ink, 3);
    const sub = 'A CO-OP BOULDERING LOVE STORY';
    this.bar(ctx, 160 - textWidth(sub) / 2 - 10, 52, textWidth(sub) + 20, 11, 'both');
    drawText(ctx, sub, 160 - textWidth(sub) / 2, 55, PAL.paper);
    if (Math.floor(time * 2) % 2 === 0) drawTextOutlined(ctx, 'PRESS ENTER', 160 - textWidth('PRESS ENTER') / 2, 72, PAL.ink, PAL.paper);
  },

  // how to play: shown once, after the raven takes the date
  howto(ctx, time) {
    this.bar(ctx, 44, 14, 232, 130, 'none', 0.92);
    const head = 'HOW TO PLAY';
    drawText(ctx, head, 160 - textWidth(head, 2) / 2, 20, PAL.paper, 2);
    const rows = [
      ['P1', 'A', 'D', 'SWING THE SHELL LEFT / RIGHT'],
      ['P2', '↑', '', 'EYES: GRAB / LET GO OF A ROCK'],
      ['P2', '↓', '', 'TAIL: GRAB / LET GO OF A ROCK'],
    ];
    rows.forEach(([who, k1, k2, txt], i) => {
      const y = 40 + i * 13;
      drawText(ctx, who, 56, y + 2, PAL.paper);
      this.key(ctx, 68, y, k1, false, false);
      if (k2) this.key(ctx, 79, y, k2, false, false);
      drawText(ctx, txt, 94, y + 2, PAL.paper);
    });
    const tips = [
      'LET GO WITH ONE END, SWING, CATCH THE NEXT ROCK.',
      'LET GO OF BOTH ENDS AND YOU FALL.',
      "DON'T HANG BY ONE END TOO LONG, YOU GET TIRED.",
      'STAY ON THE SAME ROCKS TOO LONG',
      'AND THE RAVEN COMES TO PECK YOU OFF!',
    ];
    tips.forEach((t, i) => drawText(ctx, t, 160 - textWidth(t) / 2, 86 + i * 9, PAL.paper));
    if (Math.floor(time * 2) % 2 === 0) {
      const t = 'PRESS ENTER TO CLIMB';
      drawText(ctx, t, 160 - textWidth(t) / 2, 132, PAL.paper);
    }
  },

  // after a new best, for players without a name yet
  nameAsk(ctx, best) {
    const t = 'NEW BEST ' + best + 'M! PRESS N TO PUT YOUR NAME ON THE BOARD';
    this.bar(ctx, UI.w / 2 - textWidth(t) / 2 - 8, 6, textWidth(t) + 16, 11, 'both');
    drawText(ctx, t, UI.w / 2 - textWidth(t) / 2, 9, PAL.paper);
  },

  // corner hint for the leaderboard
  boardHint(ctx) {
    const t = 'L: LEADERBOARD';
    this.bar(ctx, 0, 6, textWidth(t) + 14, 11, 'r');
    drawText(ctx, t, 5, 9, PAL.paper);
  },

  skip(ctx) {
    const t = 'ENTER: SKIP';
    this.bar(ctx, UI.w - textWidth(t) - 14, UI.h - 13, textWidth(t) + 14, 11, 'l');
    drawText(ctx, t, UI.w - textWidth(t) - 5, UI.h - 10, PAL.paper);
  },
};
