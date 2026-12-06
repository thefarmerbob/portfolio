(function () {
  const fg = document.createElement('canvas');
  fg.width = W; fg.height = H;
  const ctx = fg.getContext('2d');
  // UI goes on its own layer: the world fills (and may crop at) the window edges,
  // the UI is fitted inside the window so labels never get cut off
  const ui = document.createElement('canvas');
  ui.width = W; ui.height = H;
  const uctx = ui.getContext('2d');
  const screen = document.getElementById('screen');
  const sctx = screen.getContext('2d');
  Sky.init();
  LB.init();

  // ---------- input ----------
  const keys = {}, pressed = {};
  const norm = e => (e.key.length === 1 ? e.key.toLowerCase() : e.key);
  addEventListener('keydown', e => {
    if (e.target.tagName === 'INPUT') return; // typing a name
    const k = norm(e);
    if (!keys[k]) pressed[k] = true;
    keys[k] = true;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
  });
  addEventListener('keyup', e => { keys[norm(e)] = false; });

  // ---------- state ----------
  const SIGNS = ['HELP!', 'HELP?', 'TAKE YOUR TIME', 'THE VIEW IS LOVELY', "HONESTLY IT'S NICE UP HERE", 'HE MADE TEA', 'NO RUSH ♥'];
  const q = new URLSearchParams(location.search);
  // the raven only comes if the snail stays on the same rocks too long (?peck=5 makes that 5s, for testing)
  const STILL_SECS = q.get('peck') ? +q.get('peck') : 12;

  const G = {
    scene: 'title', t: 0, time: 0, camTop: -150,
    player: { x: 70, face: 1, opts: {} }, lover: { x: 100, face: -1, opts: {} }, eaten: 0, beat: -1,
    raven: { x: 360, y: -200, face: -1, mode: 'away', carrying: false },
    particles: [], floaters: [], banner: null, hintT: 0, alarmT: 0, stage: 0, stillT: 0, home: [], best: 0, nameAsk: 0,
    snow: Array.from({ length: 70 }, (_, i) => ({ x: hash(i, 1) * W, y: hash(i, 2) * H, sp: 8 + hash(i, 3) * 10, w: hash(i, 4) < 0.3 ? 2 : 1 })),
  };

  function flyRaven(tx, ty, dur, onDone) {
    const r = G.raven;
    Object.assign(r, { mode: 'fly', fx: r.x, fy: r.y, tx, ty, ft: 0, dur, onDone });
  }

  function puff(x, y, n, type) {
    for (let i = 0; i < n; i++)
      G.particles.push({ x, y, vx: (Math.random() - 0.5) * 30, vy: -10 - Math.random() * 20, life: 1 + Math.random(), type });
  }

  function floater(x, y, text, color) {
    G.floaters.push({ x, y, text, color, life: 1.2 });
  }

  // ---------- the waiting page: two snails being dumb on a date ----------
  const BEAT = 3.2;
  const sunWorld = () => { const p = Sky.sunPos(0); return { x: p.x, y: p.y + G.camTop }; };
  const headOf = c => ({ x: c.x + c.face * 8, y: -6 });

  function titlePose() {
    const P = G.player, L = G.lover;
    const n = Math.floor(G.t / BEAT), bt = G.t - n * BEAT, beat = n % 5;
    const fresh = n !== G.beat;
    G.beat = n;
    P.face = 1; L.face = -1; P.opts = {}; L.opts = {};
    if (beat === 0) { // a very long tongue, the date retracts its eyes
      P.opts = { tongue: Math.min(11, Math.floor(bt * 6)) };
      L.opts = { eyeLen: 4 };
      if (fresh) floater(L.x, -26, '...', PAL.ink);
    } else if (beat === 1) { // both stare straight into the sun
      P.opts = { look: sunWorld(), eyeLen: 13, tongue: 2 };
      L.opts = { look: sunWorld(), eyeLen: 13 };
      L.face = 1;
      if (fresh) floater(P.x, -28, 'OOO', PAL.ink);
    } else if (beat === 2) { // one spins its eyes, the other eats a flower mid-date
      P.opts = { spin: true };
      L.face = 1; L.opts = { munch: true };
      G.eaten = Math.min(3, Math.floor(bt * 1.2));
      if (fresh || Math.floor(bt * 1.2) !== Math.floor((bt - 1 / 60) * 1.2)) floater(L.x + 12, -16, 'NOM', PAL.pink);
    } else if (beat === 3) { // eye kiss
      P.opts = { look: headOf(L), eyeLen: 7 };
      L.opts = { look: headOf(P), eyeLen: 7 };
      G.eaten = 0;
      if (Math.random() < 0.15) puff((P.x + L.x) / 2, -18, 1, 'heart');
    } else { // turns around and licks the fence
      P.face = -1; P.opts = { tongue: 4 };
      L.opts = { look: headOf(P), eyeLen: 11 };
      if (fresh) floater(P.x - 10, -24, 'LICK', PAL.pink);
    }
  }

  // Enter: the raven drops in while they are busy being dumb.
  function introPose() {
    const P = G.player, L = G.lover, t = G.t, r = G.raven;
    L.face = 1; L.opts = { munch: true };
    G.eaten = Math.min(2, Math.floor(t));
    if (t < 3.6) { P.face = 1; P.opts = { look: sunWorld(), eyeLen: 13, tongue: 3 }; }
    else if (t < 4.4) { P.opts = { look: { x: L.x + 8, y: -4 } }; }
    else if (t < 5.2) { P.opts = { look: { x: r.x, y: r.y }, eyeLen: 13 }; }
    else { P.face = 1; P.opts = { eyeLen: 12 }; }
  }

  function startIntro() {
    G.scene = 'intro'; G.t = 0; G.cue = {};
    G.player.x = 70; G.lover.x = 100;
    Object.assign(G.raven, { x: 360, y: -190, mode: 'away', carrying: false });
    floater(W - 30, G.camTop + 30, 'CAW!', PAL.ink);
  }
  const cue = (k, fn) => { if (!G.cue[k]) { G.cue[k] = true; fn(); } };

  // after the raven flies off with the date: a card explaining the controls
  function startHowto() {
    G.scene = 'howto'; G.t = 0;
  }

  function startClimb() {
    G.scene = 'climb'; G.t = 0;
    World.ensureHolds(-500);
    Climb.init(World.startTail, World.startEye);
    SnailFX.reset();
    Object.assign(G.raven, { mode: 'gone', carrying: true });
    G.stillT = 0; G.home = [];
    G.stage = 0;
    G.banner = { a: 'STAGE 1', b: SKIES[0].name, t: 0 };
    G.hintT = 8;
  }

  // ---------- raven visits ----------
  // If the snail hangs around on the same rocks for STILL_SECS, the raven flies in
  // and pecks ONE end off its rock, then leaves. Grabbing a new rock resets the clock.
  // Both ends gripping: it picks one, so the snail dangles.
  // Already dangling when it shows up: it pecks the last grip and the snail falls.
  // ends gripping a rock (lying on the ground doesn't count: nothing to peck off)
  const heldEnds = s => ['eye', 'tail'].filter(e => Climb.isHeld(e) && !(e === 'eye' ? s.eyeHold : s.tailHold)?.ground);

  function updatePeck(dt, s) {
    const r = G.raven;
    // rocks currently gripped; a rock not in G.home means the snail moved on
    const rocks = [s.eyeHeld && s.eyeHold, s.tailHeld && s.tailHold].filter(h => h && !h.ground);
    if (rocks.some(h => !G.home.includes(h))) { G.home = rocks; G.stillT = 0; }
    if (r.mode === 'gone') {
      if (!s.falling && s.splatT <= 0) G.stillT += dt;
      if (G.stillT >= STILL_SECS && !s.falling) {
        const side = Math.random() < 0.5 ? -1 : 1;
        const held = heldEnds(s);
        if (!held.length) return;
        Object.assign(r, { mode: 'incoming', x: side < 0 ? -24 : W + 24, y: G.camTop + 30, face: -side, t: 0, done: false,
          target: held[Math.floor(Math.random() * held.length)] });
        floater(side < 0 ? 26 : W - 26, G.camTop + 40, 'CAW!', PAL.ink);
      }
      return;
    }
    if (r.mode === 'incoming') {
      if (!heldEnds(s).includes(r.target)) {
        const held = heldEnds(s);
        if (!held.length) { r.mode = 'leave'; return; }
        r.target = held[0];
      }
      const P = r.target === 'eye' ? s.E : s.T;
      const tx = P.x - r.face * 11, ty = P.y - 1;
      const dx = tx - r.x, dy = ty - r.y, d = Math.hypot(dx, dy);
      if (Math.abs(dx) > 2) r.face = dx > 0 ? 1 : -1;
      const sp = 120 * dt;
      if (d <= sp) { r.x = tx; r.y = ty; r.mode = 'peck'; r.t = 0; }
      else { r.x += dx / d * sp; r.y += dy / d * sp; }
      return;
    }
    if (r.mode === 'peck') {
      r.t += dt;
      const P = r.target === 'eye' ? s.E : s.T;
      if (r.t > 0.5 && !r.done) {
        r.done = true;
        if (Climb.isHeld(r.target)) {
          for (const e of Climb.forceRelease(r.target)) if (e.t === 'fall') floater(e.x, e.y - 14, 'WAAA!', PAL.heart);
          floater(P.x, P.y - 12, 'PECK!', PAL.ink);
          puff(P.x, P.y, 8, 'spark');
        }
      }
      if (r.t > 0.9) { r.mode = 'leave'; puff(r.x, r.y, 4, 'feather'); }
      return;
    }
    if (r.mode === 'leave') {
      const dir = r.x < 160 ? -1 : 1;
      r.face = dir;
      r.x += dir * 130 * dt;
      r.y -= 50 * dt;
      if (r.x < -30 || r.x > W + 30) { r.mode = 'gone'; G.stillT = 0; }
    }
  }

  // ---------- update ----------
  // a new best this visit: save it if they have a name, otherwise offer (N) to add one
  function offerBest() {
    if (G.best < 1 || G.best <= LB.sent) return;
    if (LB.name) { if (LB.submit(G.best)) floater(160, G.camTop + 40, 'NEW BEST ' + G.best + 'M · SAVED ♥', PAL.ink); }
    else if (G.best >= 3 && G.best > (G.offered || 0)) { G.offered = G.best; G.nameAsk = 6; }
  }

  function update(dt) {
    if (pressed.l && !LB.typing) LB.toggle();
    if (pressed.n && !LB.typing) { for (const k in keys) keys[k] = false; LB.askName(Math.max(G.best, LB.sent)); }
    if (LB.open || LB.typing) { for (const k in pressed) delete pressed[k]; return; } // paused
    G.time += dt; G.t += dt; G.nameAsk -= dt;
    const r = G.raven;

    if (G.scene === 'title') {
      titlePose();
      if (pressed.Enter || pressed[' ']) startIntro();
    } else if (G.scene === 'intro') {
      const t = G.t;
      introPose();
      if (r.mode === 'away') flyRaven(G.lover.x + 10, -22, 1.6, () => {
        r.carrying = true;
        puff(r.x, r.y, 8, 'feather');
        flyRaven(G.lover.x + 100, -300, 2.6, () => { r.mode = 'gone'; });
      });
      if (t > 2.2) cue('ooo', () => floater(G.player.x, -30, 'OOO', PAL.ink));
      if (t > 3.6) cue('?', () => floater(G.player.x + 8, -28, '?', PAL.ink));
      if (t > 4.4) cue('!!', () => { floater(G.player.x, -30, '!!', PAL.heart); G.alarmT = 0.8; });
      if (t > 5.2) {
        G.player.x += 50 * dt;
        if (Math.random() < dt * 20) G.particles.push({ x: G.player.x - 10, y: -3 - Math.random() * 6, vx: -40, vy: 0, life: 0.3, type: 'dash' });
        if (G.player.x > 124) startHowto();
      }
      if (pressed.Enter || pressed[' ']) startHowto();
    } else if (G.scene === 'howto') {
      G.player.face = 1; G.player.opts = { look: { x: 200, y: -120 }, eyeLen: 12 };
      if ((pressed.Enter || pressed[' ']) && G.t > 0.4) startClimb();
    } else if (G.scene === 'climb') {
      World.ensureHolds(G.camTop - 200);
      const ev = Climb.update(dt, { left: keys.a, right: keys.d, eyes: pressed.ArrowUp, tail: pressed.ArrowDown }, World.holds);
      for (const e of ev) {
        if (e.t === 'miss') floater(e.x, e.y - 8, 'MISS', PAL.heart);
        if (e.t === 'fall') floater(e.x, e.y - 14, 'WAAA!', PAL.heart);
        if (e.t === 'tired') floater(e.x, e.y - 22, 'TOO TIRED', PAL.ink);
        if (e.t === 'landed') { offerBest(); floater(e.x, e.y - 14, 'OOF', PAL.ink); puff(e.x, e.y, 8, 'spark'); }
        if (e.t === 'grab') puff(e.x, e.y, 5, 'spark');
        if (e.t === 'reset') { SnailFX.reset(); puff(e.x, e.y, 6, 'spark'); }
      }
      G.hintT -= dt;
      const s = Climb.s;
      SnailFX.update(s, dt);
      // stage cards by height
      const n = Math.floor(Math.max(0, -(s.E.y + s.T.y) / 2 - 40) / STAGE_H);
      if (n > G.stage) {
        G.stage = n;
        G.banner = { a: 'STAGE ' + (n + 1), b: SKIES[Math.min(SKIES.length - 1, n)].name, t: 0 };
        offerBest();
      }
      const m = Math.max(0, Math.round(-(s.E.y + s.T.y) / 2 / 8));
      if (m > G.best) G.best = m;
      updatePeck(dt, s);
    }

    // raven
    if (r.mode === 'fly') {
      r.ft += dt;
      const k = Math.min(1, r.ft / r.dur), e = ease(k);
      const nx = lerp(r.fx, r.tx, e), ny = lerp(r.fy, r.ty, e) - Math.sin(k * Math.PI) * 14;
      if (Math.abs(nx - r.x) > 0.05) r.face = nx > r.x ? 1 : -1;
      r.x = nx; r.y = ny;
      if (k >= 1) { const cb = r.onDone; r.onDone = null; r.mode = 'idle'; if (cb) cb(); }
    }

    // camera
    let target = -150;
    if (G.scene === 'climb') target = Math.min(-150, (Climb.s.E.y + Climb.s.T.y) / 2 - 110);
    G.camTop += (target - G.camTop) * Math.min(1, dt * 3);

    // particles
    for (const p of G.particles) {
      p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.type === 'feather') { p.vy += 25 * dt; p.vx *= 0.97; }
      if (p.type === 'heart') { p.vx = Math.sin(G.time * 3 + p.y) * 6; p.vy = -12; }
    }
    G.particles = G.particles.filter(p => p.life > 0);
    for (const f of G.floaters) { f.life -= dt; f.y -= 10 * dt; }
    G.floaters = G.floaters.filter(f => f.life > 0);
    if (G.banner) G.banner.t += dt;
    G.alarmT -= dt;
    for (const k in pressed) delete pressed[k];
  }

  // ---------- render ----------
  function render() {
    const camTop = Math.round(G.camTop);
    const alt = Math.max(0, -(G.camTop + 150));
    if (Theme.update(alt * SKY_SPEED)) World.chunks.clear(); // wall art is baked with the line colour
    const sky = Sky.render(alt, G.time);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(Sky.canvas, 0, 0, W, H);

    ctx.save();
    ctx.translate(0, -camTop);
    World.drawWall(ctx, camTop);
    if (camTop + H > -20) World.drawGarden(ctx, G.time, G.scene === 'climb' ? 0 : G.eaten);
    if (G.scene === 'climb') World.drawHolds(ctx, camTop);

    if (G.scene !== 'climb') {
      const shake = G.alarmT > 0 ? Math.round(Math.sin(G.time * 40)) : 0;
      drawSideSnail(ctx, G.player.x + shake, 0, G.player.face, 'player', G.time, G.player.opts);
      if (!G.raven.carrying) drawSideSnail(ctx, G.lover.x, 0, G.lover.face, 'lover', G.time + 1, { bow: true, ...G.lover.opts });
    }
    if (G.scene === 'climb') {
      const s = Climb.s;
      drawClimbSnail(ctx, s, G.time);
      if (s.tired > 0) {
        const hx = Math.round((s.E.x + s.T.x) / 2), hy = Math.round(Math.min(s.E.y, s.T.y)) - 12;
        const w = 16, left = Math.ceil((1 - s.tired) * (w - 2));
        rect(ctx, hx - w / 2, hy, w, 4, PAL.ink);
        const hurry = s.tired > 0.7 && Math.floor(G.time * 8) % 2 === 0;
        if (!hurry) rect(ctx, hx - w / 2 + 1, hy + 1, left, 2, PAL.cream);
        if (s.tired > 0.4 && Math.floor(G.time * 3) % 2 === 0) { // sweat drop
          px(ctx, hx + w / 2 + 2, hy + 4, PAL.ink); px(ctx, hx + w / 2 + 2, hy + 5, PAL.ink);
        }
      }
    }

    // raven + lover + sign
    const r = G.raven;
    if (r.mode !== 'away' && r.mode !== 'gone') {
      const peck = r.mode === 'peck' ? Math.round(Math.abs(Math.sin(r.t * 18)) * 2) : 0;
      const rx = Math.round(r.x) + peck * r.face, ry = Math.round(r.y) + peck;
      const frame = Math.floor(G.time * (r.mode === 'peck' ? 8 : 14));
      if (r.carrying) {
        const sway = Math.round(Math.sin(G.time * 2) * 1);
        const lx = rx + sway - (G.scene === 'climb' ? r.face * 16 : 0), ly = ry + (G.scene === 'climb' ? 16 : 23);
        if (G.scene === 'climb') line(ctx, rx - r.face * 2, ry + 6, lx, ly - 12, PAL.raven); // dangling from its feet
        drawSideSnail(ctx, lx, ly, r.face, 'lover', G.time, { bow: true, still: true });
        if (G.scene === 'intro') drawSign(ctx, lx, ly + 5, SIGNS[0]);
        else if (r.mode !== 'peck') drawSign(ctx, lx, ly + 5, SIGNS[Math.min(SIGNS.length - 1, G.stage + 1)]);
      }
      drawRaven(ctx, rx, ry, r.face, frame);
    }

    for (const p of G.particles) {
      if (p.type === 'heart') drawHeart(ctx, p.x, p.y);
      else if (p.type === 'feather') { rect(ctx, p.x, p.y, 2, 1, PAL.raven); }
      else if (p.type === 'spark') px(ctx, p.x, p.y, PAL.ink);
      else if (p.type === 'dash') rect(ctx, p.x, p.y, 4, 1, PAL.ink);
    }
    for (const f of G.floaters) drawTextOutlined(ctx, f.text, f.x - textWidth(f.text) / 2, f.y, f.color, PAL.paper);
    ctx.restore();

    // snow (screen space)
    const nSnow = Math.floor(G.snow.length * sky.snow);
    for (let i = 0; i < nSnow; i++) {
      const s = G.snow[i];
      const y = (s.y + G.time * s.sp - G.camTop * 0.3) % H, yy = y < 0 ? y + H : y;
      const x = (s.x + Math.sin(G.time + i) * 4 + W) % W;
      rect(ctx, x, yy, s.w, 1, PAL.snow);
    }

    uctx.clearRect(0, 0, W, H);
    // edge things hug the window edges; centred cards are drawn in a 320x180 box in the middle
    const ox = Math.round((UI.w - W) / 2), oy = Math.round((UI.h - H) / 2);
    const centred = fn => { uctx.save(); uctx.translate(ox, oy); fn(); uctx.restore(); };
    if (G.scene === 'title') centred(() => HUD.title(uctx, G.time));
    if (G.scene === 'intro') HUD.skip(uctx);
    if (G.scene === 'howto') centred(() => HUD.howto(uctx, G.time));
    if (G.scene === 'climb') HUD.climb(uctx, G, Climb.s, keys);
    if ((G.scene === 'title' || G.scene === 'climb') && !(G.nameAsk > 0 && !LB.name)) HUD.boardHint(uctx);
    uctx.save(); uctx.translate(0, oy); HUD.banner(uctx, G.banner); uctx.restore();
    if (G.scene === 'climb' && G.nameAsk > 0 && !LB.name) HUD.nameAsk(uctx, G.best);
    if (LB.open) centred(() => LB.draw(uctx, G.time, G.best));

    sctx.imageSmoothingEnabled = false;
    const sw = screen.width, sh = screen.height;
    const cover = Math.max(sw / W, sh / H);
    sctx.drawImage(fg, (sw - W * cover) / 2, (sh - H * cover) / 2, W * cover, H * cover);
    sctx.drawImage(ui, 0, 0, sw, sh);
  }

  function resize() {
    // the canvas is the whole window: no purple bars (render() does the fitting)
    screen.width = innerWidth; screen.height = innerHeight;
    const fit = Math.min(innerWidth / W, innerHeight / H);
    UI.w = ui.width = Math.round(innerWidth / fit); UI.h = ui.height = Math.round(innerHeight / fit);
  }
  addEventListener('resize', resize);
  addEventListener('pagehide', () => LB.beacon(G.best));
  resize();

  // debug hooks: ?scene=intro, ?scene=climb, ?peck=5
  if (q.get('scene') === 'intro') startIntro();
  if (q.get('scene') === 'climb') startClimb();
  window.__G = G;

  let last = performance.now();
  function frame(now) {
    const dt = clamp((now - last) / 1000, 0, 0.05);
    last = now;
    update(dt);
    render();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
