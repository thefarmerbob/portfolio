// Everything visible in the street is drawn here at load time, stroke by
// stroke, in fineliner and colored pencil.
window.Art = (function () {
  function makeRng(seed) {
    return function () {
      seed |= 0; seed = seed + 0x6D2B79F5 | 0;
      let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  let R = makeRng(1938);
  const rand = (a, b) => a + (b - a) * R();
  const pick = (a) => a[Math.floor(R() * a.length)];
  const INK = '#2a2320';
  const PPM = 90; // texture pixels per meter of wall

  function mk(w, h) { const c = document.createElement('canvas'); c.width = Math.round(w); c.height = Math.round(h); return c; }

  // Pencil shading: broken, slightly bent parallel strokes across a box.
  // Callers clip first if the shape is not a rectangle.
  function hatch(g, x, y, w, h, color, o) {
    o = Object.assign({ angle: 1.1, gap: 6, alpha: .25, width: 1.4, len: 60, jitter: 1.6 }, o);
    const cx = x + w / 2, cy = y + h / 2, D = Math.hypot(w, h) / 2 + 4;
    const ca = Math.cos(o.angle), sa = Math.sin(o.angle);
    g.save(); g.strokeStyle = color; g.globalAlpha = o.alpha; g.lineWidth = o.width; g.lineCap = 'round';
    g.beginPath();
    for (let d = -D; d < D; d += o.gap) {
      let s = -D + rand(0, o.len);
      while (s < D) {
        const l = o.len * rand(.6, 1.3), off = d + rand(-o.jitter, o.jitter);
        const x0 = cx + ca * s - sa * off, y0 = cy + sa * s + ca * off;
        const x1 = cx + ca * (s + l) - sa * (off + rand(-1.5, 1.5)), y1 = cy + sa * (s + l) + ca * (off + rand(-1.5, 1.5));
        if (Math.max(x0, x1) > x && Math.min(x0, x1) < x + w && Math.max(y0, y1) > y && Math.min(y0, y1) < y + h) {
          g.moveTo(x0, y0);
          g.quadraticCurveTo((x0 + x1) / 2 + rand(-2, 2), (y0 + y1) / 2 + rand(-2, 2), x1, y1);
        }
        s += l + rand(0, 7);
      }
    }
    g.stroke(); g.restore();
  }

  // Fineliner: a polyline that never quite holds straight.
  function ink(g, pts, o) {
    o = Object.assign({ c: INK, w: 2.2, close: false, wob: 1.1 }, o);
    g.save(); g.strokeStyle = o.c; g.lineWidth = o.w; g.lineJoin = 'round'; g.lineCap = 'round';
    g.beginPath(); g.moveTo(pts[0][0], pts[0][1]);
    const seq = o.close ? pts.concat([pts[0]]) : pts;
    for (let i = 1; i < seq.length; i++) {
      const a = seq[i - 1], b = seq[i], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 46));
      for (let k = 1; k <= n; k++) {
        const t = k / n, e = k === n ? 0 : o.wob;
        g.lineTo(a[0] + (b[0] - a[0]) * t + rand(-e, e), a[1] + (b[1] - a[1]) * t + rand(-e, e));
      }
    }
    g.stroke(); g.restore();
  }
  const box = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];

  function shape(g, trace, fill, shades, bounds, outline) {
    g.save(); g.beginPath(); trace(g); g.clip();
    g.fillStyle = fill; g.fillRect(bounds[0], bounds[1], bounds[2], bounds[3]);
    (shades || []).forEach((s) => hatch(g, bounds[0], bounds[1], bounds[2], bounds[3], s[0], s[1]));
    g.restore();
    if (outline !== false) { g.save(); g.beginPath(); trace(g); g.strokeStyle = INK; g.lineWidth = outline || 2.2; g.lineJoin = 'round'; g.stroke(); g.restore(); }
  }

  /* ---------- windows, doors, walls ---------- */

  function cat(g, cx, by, s) {
    const col = '#d9a15a';
    shape(g, (p) => {
      p.moveTo(cx - 20 * s, by); p.quadraticCurveTo(cx - 24 * s, by - 32 * s, cx - 13 * s, by - 44 * s);
      p.lineTo(cx - 16 * s, by - 66 * s); p.lineTo(cx - 5 * s, by - 56 * s); p.lineTo(cx + 5 * s, by - 56 * s);
      p.lineTo(cx + 16 * s, by - 66 * s); p.lineTo(cx + 13 * s, by - 44 * s);
      p.quadraticCurveTo(cx + 24 * s, by - 32 * s, cx + 20 * s, by); p.closePath();
    }, col, [['#9a5f22', { gap: 4, alpha: .55, len: 12 }]], [cx - 30 * s, by - 70 * s, 60 * s, 72 * s], 1.8);
    g.fillStyle = '#f6e7c8'; g.beginPath(); g.ellipse(cx, by - 38 * s, 8 * s, 6 * s, 0, 0, 7); g.fill();
    g.fillStyle = INK; g.beginPath(); g.arc(cx - 6.5 * s, by - 47 * s, 3 * s, 0, 7); g.arc(cx + 6.5 * s, by - 47 * s, 3 * s, 0, 7); g.fill();
    ink(g, [[cx - 2 * s, by - 39 * s], [cx, by - 37 * s], [cx + 2 * s, by - 39 * s]], { w: 1.2, wob: 0 });
  }

  function flowerBox(g, x, y, w) {
    const h = 24;
    for (let i = 0; i < 26; i++) {
      const fx = x + rand(0, w), fy = y - rand(2, 26);
      g.fillStyle = pick(['#3f6b35', '#5a8a3e', '#2e5430']);
      g.beginPath(); g.ellipse(fx, fy, rand(5, 10), rand(3, 6), rand(0, 3), 0, 7); g.fill();
    }
    for (let i = 0; i < 16; i++) {
      const fx = x + rand(4, w - 4), fy = y - rand(8, 32);
      g.fillStyle = pick(['#c8324a', '#e0607a', '#f0a23c', '#d84b6b']);
      g.beginPath(); g.arc(fx, fy, rand(3.5, 6.5), 0, 7); g.fill();
      g.strokeStyle = INK; g.lineWidth = .9; g.stroke();
    }
    shape(g, (p) => p.rect(x, y, w, h), '#4f7d8c', [['#21414e', { gap: 4, alpha: .55, len: 22 }]], [x, y, w, h]);
  }

  function windowPane(g, x, y, w, h, o) {
    const f = 9;
    shape(g, (p) => p.rect(x - f, y - f, w + 2 * f, h + 2 * f), o.frame, [[INK, { gap: 5, alpha: .2, len: 22 }]], [x - f, y - f, w + 2 * f, h + 2 * f]);
    shape(g, (p) => p.rect(x, y, w, h), '#26272e', [['#000', { gap: 4, alpha: .45, len: 40 }], ['#51607a', { gap: 8, alpha: .4, angle: .8, len: 40 }]], [x, y, w, h], 1.6);
    if (o.cat) cat(g, x + w * .25, y + h - 2, .72);
    if (o.curtain) {
      [0, 1].forEach((side) => {
        const cw = w * .3, sx = side ? x + w : x, d = side ? -1 : 1;
        shape(g, (p) => {
          p.moveTo(sx, y); p.lineTo(sx + d * cw, y);
          p.quadraticCurveTo(sx + d * cw * .55, y + h * .55, sx + d * cw * 1.08, y + h); p.lineTo(sx, y + h); p.closePath();
        }, '#f4efe3', [['#a7a59b', { angle: 1.57, gap: 6, alpha: .55, len: 90 }]], [x, y, w, h], 1.3);
      });
    }
    ink(g, [[x + w / 2, y], [x + w / 2, y + h]], { c: o.frame, w: 5, wob: .4 });
    ink(g, [[x, y + h * .42], [x + w, y + h * .42]], { c: o.frame, w: 5, wob: .4 });
    ink(g, box(x, y, w, h), { close: true, w: 1.5 });
    if (o.shutters) {
      [x - f - w * .46, x + w + f].forEach((sx) => {
        shape(g, (p) => p.rect(sx, y - f, w * .46, h + 2 * f), o.shutters, [[INK, { angle: 0, gap: 7, alpha: .5, len: 70, jitter: .4 }]], [sx, y - f, w * .46, h + 2 * f]);
      });
    }
    shape(g, (p) => p.rect(x - f - 7, y + h + f, w + 2 * f + 14, 9), '#dcd3c0', [[INK, { gap: 5, alpha: .25, len: 20 }]], [x - f - 7, y + h + f, w + 2 * f + 14, 9], 1.6);
    if (o.flowers) flowerBox(g, x - f + 2, y + h + f - 18, w + 2 * f - 4);
  }

  function scrollwork(g, x, y, w, h) {
    g.save(); g.strokeStyle = '#d6e3ea'; g.lineWidth = 1.7; g.globalAlpha = .9;
    const cell = w / 3;
    for (let cy = y + cell * .55; cy < y + h; cy += cell) {
      for (let cx = x + cell * .5; cx < x + w; cx += cell) {
        g.beginPath();
        for (let a = 0; a < 11; a += .35) {
          const r = 1 + a * cell * .043, px = cx + Math.cos(a) * r, py = cy + Math.sin(a) * r;
          a === 0 ? g.moveTo(px, py) : g.lineTo(px, py);
        }
        g.stroke();
      }
    }
    g.restore();
  }

  function door(g, cx, groundY, o) {
    const w = 1.42 * PPM, h = 2.75 * PPM, x = cx - w / 2, y = groundY - h, r = w / 2;
    const arch = (p, inset) => {
      p.moveTo(x + inset, groundY); p.lineTo(x + inset, y + r);
      p.arc(cx, y + r, r - inset, Math.PI, 0); p.lineTo(x + w - inset, groundY); p.closePath();
    };
    const bb = [x - 20, y - 20, w + 40, h + 24];
    shape(g, (p) => { p.moveTo(x - 15, groundY); p.lineTo(x - 15, y + r); p.arc(cx, y + r, r + 15, Math.PI, 0); p.lineTo(x + w + 15, groundY); p.closePath(); }, '#d6c7ab', [['#7f6c50', { gap: 5, alpha: .5, len: 22 }]], bb);
    shape(g, (p) => arch(p, 0), o.door, [['#0d1626', { gap: 4, alpha: .5, len: 60 }], ['#7f9ac0', { gap: 11, alpha: .25, angle: .7, len: 40 }]], bb);
    if (o.iron) { g.save(); g.beginPath(); arch(g, 10); g.clip(); scrollwork(g, x + 10, y + 8, w - 20, h); g.restore(); }
    else {
      ink(g, [[cx, y], [cx, groundY]], { w: 2 });
      [[x + 14, y + r + 8], [cx + 8, y + r + 8]].forEach((a) => ink(g, box(a[0], a[1], w / 2 - 22, h * .3), { close: true, w: 1.6 }));
      [[x + 14, y + r + h * .36], [cx + 8, y + r + h * .36]].forEach((a) => ink(g, box(a[0], a[1], w / 2 - 22, h * .3), { close: true, w: 1.6 }));
    }
    g.fillStyle = '#d7b35a'; g.beginPath(); g.arc(cx + (o.iron ? 18 : 9), y + h * .58, 5, 0, 7); g.fill(); g.strokeStyle = INK; g.lineWidth = 1.2; g.stroke();
    shape(g, (p) => p.rect(x - 24, groundY - 11, w + 48, 11), '#a79f91', [[INK, { gap: 4, alpha: .4, len: 25 }]], [x - 24, groundY - 11, w + 48, 11]);
  }

  function exposedStones(g, cx, cy, sz) {
    for (let i = 0; i < 9; i++) {
      const x = cx + rand(-sz, sz), y = cy + rand(-sz * .7, sz * .7), w = rand(26, 54), h = rand(15, 25);
      shape(g, (p) => p.roundRect(x, y, w, h, 4), pick(['#c6bba6', '#b3a58e', '#d3c6ae']), [['#6d5e49', { gap: 4, alpha: .5, len: 14 }]], [x, y, w, h], 1.4);
    }
  }

  const VARIANTS = [
    { w: 9, h: 10.5, base: '#ebcfa2', shade: '#b9833f', frame: '#b5463c', door: '#2f4b78', iron: true, cat: true, doorCol: 1 },
    { w: 8, h: 12, base: '#efe2c2', shade: '#b39a68', frame: '#5d7f76', door: '#6f3b2a', shutters: '#5c8a84', doorCol: 0 },
    { w: 10, h: 9.5, base: '#deaa96', shade: '#a2574b', frame: '#f2e9d8', door: '#30555a', flowers: true, doorCol: 2 },
    { w: 8.5, h: 11, base: '#dfb96b', shade: '#a26f22', frame: '#f4ecdb', door: '#2d3f6c', iron: true, stones: true, doorCol: 1 },
    { w: 9.5, h: 13, base: '#c9c4b4', shade: '#74705f', frame: '#8b4c3b', door: '#47331f', shutters: '#b5563f', stones: true, doorCol: 1 },
    { w: 7.5, h: 10, base: '#b9cbc7', shade: '#587a7a', frame: '#f5eedf', door: '#864028', flowers: true, doorCol: 0 },
    { w: 11, h: 11.5, base: '#d39a70', shade: '#8f4f2b', frame: '#ece0c6', door: '#27455e', iron: true, shutters: '#3f6673', doorCol: 2 },
    { w: 8, h: 9, base: '#bdc398', shade: '#6d7a42', frame: '#f4ecdb', door: '#723034', flowers: true, cat: true, doorCol: 1 }
  ];

  function facade(v) {
    const c = mk(v.w * PPM, v.h * PPM), g = c.getContext('2d'), W = c.width, H = c.height;
    g.fillStyle = v.base; g.fillRect(0, 0, W, H);
    hatch(g, 0, 0, W, H, v.shade, { angle: 1.15, gap: 5, alpha: .22, width: 1.5, len: 75 });
    hatch(g, 0, 0, W, H, '#fff5dc', { angle: 1.05, gap: 9, alpha: .3, width: 2.4, len: 55 });
    hatch(g, 0, H * .62, W, H * .38, v.shade, { angle: 1.3, gap: 7, alpha: .22, width: 2, len: 60 });
    for (let i = 0; i < 9; i++) {
      const sx = rand(0, W), sy = rand(0, H);
      g.save(); g.beginPath(); g.ellipse(sx, sy, rand(30, 110), rand(40, 150), rand(-.4, .4), 0, 7); g.clip();
      hatch(g, sx - 130, sy - 160, 260, 320, v.shade, { angle: 1.4, gap: 6, alpha: .22, len: 40 });
      g.restore();
    }
    if (v.stones) { exposedStones(g, W * .18, H * .3, 95); exposedStones(g, W * .84, H * .62, 75); }

    const n = Math.max(2, Math.floor(v.w / 2.9)), col = W / n, ground = H;
    const cols = [...Array(n).keys()];
    const winW = 1.02 * PPM, winH = 1.65 * PPM;
    const floors = [];
    for (let fy = 1.05; fy + 1.65 < v.h - .85; fy += 3.05) floors.push(fy);
    let catDone = !v.cat;
    floors.forEach((fy, fi) => {
      cols.forEach((ci) => {
        if (fi === 0 && ci === v.doorCol) return;
        const cx = col * (ci + .5), y = H - (fy + 1.65) * PPM;
        const putCat = !catDone && fi === 1 && R() > .3; if (putCat) catDone = true;
        windowPane(g, cx - winW / 2, y, winW, winH, {
          frame: v.frame, curtain: !putCat && R() > .3, shutters: fi > 0 ? v.shutters : null,
          flowers: v.flowers ? fi > 0 && R() > .25 : R() > .78, cat: putCat
        });
      });
    });

    g.save(); g.beginPath(); g.rect(0, H - .55 * PPM, W, .55 * PPM); g.clip();
    g.fillStyle = '#7f7a6f'; g.fillRect(0, H - .55 * PPM, W, .55 * PPM);
    hatch(g, 0, H - .55 * PPM, W, .55 * PPM, '#26252a', { gap: 4, alpha: .45, len: 22 });
    g.restore();
    ink(g, [[0, H - .55 * PPM], [W, H - .55 * PPM]], { w: 2.4 });
    door(g, col * (v.doorCol + .5), ground, v);

    const ty = .18 * PPM;
    g.fillStyle = 'rgba(255,248,226,.75)'; g.fillRect(0, ty, W, 18);
    hatch(g, 0, ty, W, 18, v.shade, { gap: 4, alpha: .4, len: 16 });
    ink(g, [[0, ty], [W, ty]], { w: 2 }); ink(g, [[0, ty + 18], [W, ty + 18]], { w: 2 });
    ink(g, [[2, 0], [2, H]], { w: 3 }); ink(g, [[W - 2, 0], [W - 2, H]], { w: 3 });

    v.doorU = (v.doorCol + .5) / n;
    return c;
  }

  function plaster() {
    const c = mk(512, 512), g = c.getContext('2d');
    g.fillStyle = '#ccb896'; g.fillRect(0, 0, 512, 512);
    hatch(g, 0, 0, 512, 512, '#6f5a3c', { gap: 5, alpha: .3, len: 60 });
    return c;
  }

  function eaveFront() {
    const c = mk(512, 64), g = c.getContext('2d');
    g.fillStyle = '#b4563a'; g.fillRect(0, 0, 512, 64);
    hatch(g, 0, 0, 512, 64, '#6b2518', { gap: 4, alpha: .5, len: 20 });
    for (let x = 0; x < 512; x += 32) {
      g.strokeStyle = INK; g.lineWidth = 2;
      g.beginPath(); g.moveTo(x, 64); g.lineTo(x, 22); g.arc(x + 16, 22, 16, Math.PI, 0); g.stroke();
    }
    ink(g, [[0, 2], [512, 2]], { w: 2.6, wob: 0 });
    return c;
  }
  function eaveUnder() {
    const c = mk(256, 64), g = c.getContext('2d');
    g.fillStyle = '#4c3626'; g.fillRect(0, 0, 256, 64);
    for (let x = 12; x < 256; x += 42) { g.fillStyle = '#26190f'; g.fillRect(x, 0, 13, 64); }
    return c;
  }

  /* ---------- the road ---------- */

  function road() {
    const S = 1024, rows = 16, perRow = 8, c = mk(S, S), g = c.getContext('2d');
    g.fillStyle = '#20232b'; g.fillRect(0, 0, S, S);
    const rh = S / rows, cw = S / perRow;
    const tones = ['#59677a', '#65748a', '#4e5b6e', '#6f8097', '#5a6a70', '#7a8796', '#46525f'];
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * cw / 2;
      for (let i = 0; i < perRow; i++) {
        const tone = pick(tones), hl = rand(.12, .34), seed = R() * 1e9 | 0;
        [-S, 0, S].forEach((dx) => {
          R = makeRng(seed);
          const x = i * cw + off + 3 + dx, y = r * rh + 3, w = cw - 7 - rand(0, 4), h = rh - 7;
          const tr = (p) => p.roundRect(x, y, w, h, 11);
          shape(g, tr, tone, [
            ['#10151f', { gap: 5, alpha: .34, len: 26, angle: 1.0 }],
            ['#a9c2d4', { gap: 11, alpha: hl, len: 18, angle: .45, width: 1.6 }]
          ], [x, y, w, h], 2);
          g.save(); g.beginPath(); tr(g); g.clip();
          g.strokeStyle = 'rgba(205,224,235,.34)'; g.lineWidth = 3;
          g.beginPath(); g.moveTo(x + 8, y + 7); g.lineTo(x + w - 18, y + 6); g.stroke();
          g.restore();
        });
        R = makeRng(seed ^ 77);
      }
    }
    return c;
  }

  function sky() {
    const c = mk(1024, 512), g = c.getContext('2d');
    const gr = g.createLinearGradient(0, 0, 0, 512);
    gr.addColorStop(0, '#3c8fa8'); gr.addColorStop(.55, '#79bcc4'); gr.addColorStop(1, '#c9e3d9');
    g.fillStyle = gr; g.fillRect(0, 0, 1024, 512);
    hatch(g, 0, 0, 1024, 512, '#1f6a8a', { angle: .6, gap: 7, alpha: .28, width: 2.4, len: 90 });
    hatch(g, 0, 0, 1024, 512, '#eaf6f1', { angle: .55, gap: 18, alpha: .3, width: 3, len: 70 });
    return c;
  }

  function socket(g, x, y, s) {
    for (let i = 0; i < 90; i++) {
      g.fillStyle = pick(['rgba(198,176,134,.8)', 'rgba(150,130,98,.7)', 'rgba(222,205,170,.7)']);
      const a = rand(0, 7), r = s * rand(.55, .95);
      g.beginPath(); g.arc(x + s / 2 + Math.cos(a) * r, y + s / 2 + Math.sin(a) * r * .9, rand(s * .006, s * .024), 0, 7); g.fill();
    }
    g.fillStyle = '#0f0e0d'; g.beginPath(); g.roundRect(x, y, s, s, s * .04); g.fill();
    const gr = g.createLinearGradient(x, y, x, y + s);
    gr.addColorStop(0, 'rgba(0,0,0,.9)'); gr.addColorStop(1, 'rgba(92,76,54,.75)');
    g.fillStyle = gr; g.beginPath(); g.roundRect(x + s * .05, y + s * .05, s * .9, s * .9, s * .02); g.fill();
    for (let i = 0; i < 80; i++) { g.fillStyle = 'rgba(140,120,88,.55)'; g.fillRect(x + rand(s * .1, s * .9), y + rand(s * .45, s * .92), rand(1, s * .02), rand(1, s * .014)); }
    ink(g, box(x, y, s, s), { close: true, w: s * .012, wob: s * .006 });
  }


  // the granite under the close-up
  function setts(g, S, plateBox) {
    g.fillStyle = '#3a3b3d'; g.fillRect(0, 0, S, S);
    const cell = S / 5.1;
    for (let r = -1; r < 7; r++) for (let i = -1; i < 7; i++) {
      const x = i * cell + (r % 2 ? cell * .45 : 0) + rand(-7, 7), y = r * cell * .95 + rand(-7, 7), w = cell - rand(10, 22), h = cell * .95 - rand(10, 22);
      g.fillStyle = pick(['#6f7276', '#7d8084', '#63666b', '#868a8c', '#71706d']);
      g.beginPath(); g.roundRect(x, y, w, h, 24); g.fill();
      g.save(); g.beginPath(); g.roundRect(x, y, w, h, 24); g.clip();
      for (let k = 0; k < 340; k++) { g.fillStyle = pick(['rgba(18,18,22,.3)', 'rgba(232,232,226,.24)', 'rgba(86,80,74,.3)']); g.fillRect(x + rand(0, w), y + rand(0, h), rand(1, 3.4), rand(1, 3.4)); }
      g.restore();
    }
    if (plateBox) {
      const [x, y, s] = plateBox;
      g.fillStyle = '#292826'; g.beginPath(); g.roundRect(x - 16, y - 16, s + 32, s + 32, 12); g.fill();
    }
  }

  function rose(g, cx, cy, s, rot) {
    g.save(); g.translate(cx, cy); g.rotate(rot || 0); g.scale(s, s);
    g.strokeStyle = '#3e5f33'; g.lineWidth = 6; g.lineCap = 'round';
    g.beginPath(); g.moveTo(0, 8); g.quadraticCurveTo(26, 90, 14, 180); g.stroke();
    [[-46, 92, 1.1, .6], [52, 128, .9, -.55]].forEach((l) => {
      g.save(); g.translate(l[0], l[1]); g.rotate(l[3]); g.scale(l[2], l[2]);
      g.fillStyle = '#5e8a50'; g.strokeStyle = INK; g.lineWidth = 2;
      g.beginPath(); g.moveTo(0, -46); g.quadraticCurveTo(38, -8, 0, 46); g.quadraticCurveTo(-38, -8, 0, -46); g.fill(); g.stroke();
      g.strokeStyle = 'rgba(30,50,26,.75)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(0, -44); g.lineTo(0, 42);
      for (let v = -26; v < 32; v += 14) { g.moveTo(0, v); g.lineTo(16, v - 11); g.moveTo(0, v); g.lineTo(-16, v - 11); }
      g.stroke(); g.restore();
    });
    const petal = (r, a, col) => {
      g.save(); g.rotate(a); g.fillStyle = col; g.strokeStyle = 'rgba(24,6,10,.85)'; g.lineWidth = 1.6;
      g.beginPath(); g.ellipse(0, -r * .46, r * .8, r * .66, 0, 0, 7); g.fill(); g.stroke(); g.restore();
    };
    [0, 1.25, 2.5, 3.75, 5].forEach((a) => petal(46, a, '#6d1420'));
    [.6, 2.1, 3.4, 4.8].forEach((a) => petal(32, a, '#8f1d2d'));
    [.1, 2, 4].forEach((a) => petal(20, a, '#ab2a3c'));
    petal(9, 1, '#4d0c15');
    g.restore();
  }

  function roseDecal() {
    const c = mk(320, 320), g = c.getContext('2d');
    rose(g, 150, 90, .72, -.25);
    return c;
  }

  /* ---------- street furniture ---------- */

  function tree(seed) {
    const save = R; R = makeRng(seed);
    const W = 800, H = 1000, c = mk(W, H), g = c.getContext('2d'), tips = [];
    g.translate(W / 2, H); g.scale(.6, .6); g.translate(-W / 2, -H);
    function limb(x, y, a, len, w, d) {
      const x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len;
      g.strokeStyle = '#5a4230'; g.lineWidth = w; g.lineCap = 'round';
      g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo((x + x2) / 2 + rand(-14, 14), (y + y2) / 2, x2, y2); g.stroke();
      if (w > 7) {
        g.strokeStyle = 'rgba(25,16,10,.8)'; g.lineWidth = 1.5;
        for (let k = 0; k < w * .75; k++) {
          const t0 = R(), px = rand(-w / 2, w / 2);
          g.beginPath(); g.moveTo(x + (x2 - x) * t0 + px, y + (y2 - y) * t0); g.lineTo(x + (x2 - x) * (t0 + .09) + px + rand(-1, 1), y + (y2 - y) * (t0 + .09)); g.stroke();
        }
      }
      if (d <= 0 || w < 3) { tips.push([x2, y2]); return; }
      const n = d > 3 ? 2 : 3;
      for (let i = 0; i < n; i++) limb(x2, y2, a + rand(-.75, .75), len * rand(.66, .84), w * .66, d - 1);
    }
    limb(W / 2, H - 5, -Math.PI / 2 + rand(-.06, .06), 300, 62, 6);
    const leaves = (count, cols, sz, spread) => {
      for (let i = 0; i < count; i++) {
        const t = pick(tips), x = t[0] + rand(-spread, spread), y = t[1] + rand(-spread, spread) * .8, s = rand(sz * .7, sz * 1.25);
        g.save(); g.translate(x, y); g.rotate(rand(0, 6.3));
        g.fillStyle = pick(cols); g.strokeStyle = 'rgba(25,40,20,.85)'; g.lineWidth = 1.1;
        g.beginPath(); g.moveTo(0, -s); g.quadraticCurveTo(s * .85, 0, 0, s); g.quadraticCurveTo(-s * .85, 0, 0, -s); g.fill(); g.stroke();
        g.beginPath(); g.moveTo(0, -s * .9); g.lineTo(0, s * .9); g.stroke();
        g.restore();
      }
    };
    leaves(1000, ['#2f5a2c', '#2a4f30', '#396634'], 24, 92);
    leaves(1100, ['#4f8a3c', '#5d9a45', '#6aa44c', '#437b3c'], 21, 80);
    leaves(420, ['#a1c867', '#8fbd5a', '#b9d57c'], 16, 60);
    R = save;
    return c;
  }

  function planter(seed, potCol) {
    const save = R; R = makeRng(seed);
    const W = 420, H = 520, c = mk(W, H), g = c.getContext('2d'), cx = W / 2, rim = H - 148;
    const blade = (cols, n, reach) => {
      for (let i = 0; i < n; i++) {
        const a = rand(-1.25, 1.25), len = rand(reach * .6, reach), w = rand(13, 25);
        const tx = cx + Math.sin(a) * len, ty = rim - Math.cos(a) * len + Math.abs(a) * 55, mx = cx + Math.sin(a) * len * .34, my = rim - Math.cos(a) * len * .72;
        g.fillStyle = pick(cols); g.strokeStyle = 'rgba(30,18,18,.85)'; g.lineWidth = 1.6;
        g.beginPath(); g.moveTo(cx - w / 2, rim); g.quadraticCurveTo(mx - w, my, tx, ty); g.quadraticCurveTo(mx + w, my, cx + w / 2, rim); g.closePath(); g.fill(); g.stroke();
        g.strokeStyle = 'rgba(30,18,18,.5)'; g.lineWidth = 1; g.beginPath(); g.moveTo(cx, rim); g.quadraticCurveTo(mx, my, tx, ty); g.stroke();
      }
    };
    blade(['#2f6132', '#3d7a3c', '#28522f'], 26, 300);
    blade(['#b52f3e', '#cf4150', '#9a2536', '#de6470'], 18, 330);
    blade(['#5c9a48', '#78b05a'], 11, 210);
    const potW = 158, potH = 142;
    shape(g, (p) => { p.moveTo(cx - potW / 2, rim); p.lineTo(cx + potW / 2, rim); p.quadraticCurveTo(cx + potW * .56, rim + potH * .55, cx + potW * .33, rim + potH); p.lineTo(cx - potW * .33, rim + potH); p.quadraticCurveTo(cx - potW * .56, rim + potH * .55, cx - potW / 2, rim); p.closePath(); },
      potCol, [['#451a0d', { gap: 4, alpha: .55, len: 40, angle: 1.45 }], ['#f4c49c', { gap: 12, alpha: .35, len: 30, angle: 1.3 }]], [cx - 110, rim, 220, potH + 4]);
    shape(g, (p) => p.rect(cx - potW / 2 - 12, rim - 13, potW + 24, 26), potCol, [['#451a0d', { gap: 4, alpha: .5, len: 28 }]], [cx - 110, rim - 16, 220, 32]);
    R = save;
    return c;
  }

  function lantern() {
    const W = 220, H = 360, c = mk(W, H), g = c.getContext('2d'), cx = 110;
    const halo = g.createRadialGradient(cx, 165, 8, cx, 165, 108);
    halo.addColorStop(0, 'rgba(255,205,105,.75)'); halo.addColorStop(1, 'rgba(255,205,105,0)');
    g.fillStyle = halo; g.fillRect(0, 40, W, 240);
    ink(g, [[cx, 8], [cx, 66]], { w: 7, wob: .4 });
    shape(g, (p) => { p.moveTo(cx - 62, 92); p.lineTo(cx, 44); p.lineTo(cx + 62, 92); p.closePath(); }, '#2b2926', [['#000', { gap: 4, alpha: .5, len: 20 }]], [cx - 66, 40, 132, 56]);
    shape(g, (p) => { p.moveTo(cx - 50, 92); p.lineTo(cx + 50, 92); p.lineTo(cx + 32, 236); p.lineTo(cx - 32, 236); p.closePath(); }, '#f0ae3d', [['#b45b13', { gap: 6, alpha: .55, len: 40, angle: 1.5 }], ['#ffe9a8', { gap: 12, alpha: .7, len: 30, angle: 1.45, width: 3 }]], [cx - 54, 88, 108, 152], 3.2);
    ink(g, [[cx, 92], [cx, 236]], { w: 3, wob: .4 });
    shape(g, (p) => p.rect(cx - 38, 236, 76, 18), '#2b2926', null, [cx - 40, 232, 80, 26]);
    return c;
  }

  function bunting() {
    const W = 1680, H = 220, c = mk(W, H), g = c.getContext('2d');
    const yAt = (x) => 18 + 90 * (1 - Math.pow((x - W / 2) / (W / 2), 2));
    g.strokeStyle = INK; g.lineWidth = 3; g.beginPath();
    for (let x = 0; x <= W; x += 20) x ? g.lineTo(x, yAt(x)) : g.moveTo(x, yAt(x));
    g.stroke();
    const cols = ['#c8413f', '#e9b23f', '#3e8fa0', '#df7a93', '#e78a3b', '#5b8a4d'];
    for (let x = 24, i = 0; x < W - 50; x += 84, i++) {
      const y1 = yAt(x), y2 = yAt(x + 58), mx = x + 29, my = (y1 + y2) / 2 + 76;
      shape(g, (p) => { p.moveTo(x, y1); p.lineTo(x + 58, y2); p.lineTo(mx, my); p.closePath(); }, cols[i % cols.length], [['#2a1a10', { gap: 5, alpha: .4, len: 20 }]], [x - 2, Math.min(y1, y2) - 2, 62, 90], 1.9);
    }
    return c;
  }

  // The end of the street. The tower carries no religious symbol on purpose.
  function streetEnd() {
    const W = 1120, H = 1740, c = mk(W, H), g = c.getContext('2d');
    const cx = W / 2, tw = 300, base = H;
    [[0, 1020, 440, '#d9b98d', '#99713f'], [680, 960, 440, '#cfa18b', '#8d5546']].forEach((h) => {
      const [x, top, w, col, sh] = h;
      shape(g, (p) => p.rect(x, top, w, base - top), col, [[sh, { gap: 6, alpha: .3, len: 70 }]], [x, top, w, base - top]);
      shape(g, (p) => { p.moveTo(x - 12, top); p.lineTo(x + w / 2, top - 120); p.lineTo(x + w + 12, top); p.closePath(); }, '#b5563c', [['#6b2518', { gap: 5, alpha: .55, len: 30 }]], [x - 12, top - 124, w + 24, 128]);
      for (let r = 0; r < 3; r++) for (let i = 0; i < 3; i++) windowPane(g, x + 62 + i * 126, top + 90 + r * 210, 66, 110, { frame: '#efe6d3', curtain: true });
    });
    const tt = 560;
    shape(g, (p) => p.rect(cx - tw / 2, tt, tw, base - tt), '#f0e9da', [['#8e8877', { gap: 6, alpha: .35, len: 70, angle: 1.3 }], ['#6d7f95', { gap: 12, alpha: .22, len: 50 }]], [cx - tw / 2, tt, tw, base - tt], 3);
    shape(g, (p) => { p.moveTo(cx - tw / 2 - 16, tt); p.lineTo(cx, 70); p.lineTo(cx + tw / 2 + 16, tt); p.closePath(); }, '#55909a', [['#16404c', { gap: 5, alpha: .55, len: 40, angle: 1.45 }], ['#bfe0dc', { gap: 13, alpha: .4, len: 30, angle: 1.4 }]], [cx - tw / 2 - 20, 66, tw + 40, tt - 60], 3);
    g.fillStyle = '#c99a35'; g.beginPath(); g.arc(cx, 62, 15, 0, 7); g.fill(); g.strokeStyle = INK; g.lineWidth = 2.4; g.stroke();
    [[tt + 110], [tt + 400]].forEach((a) => {
      const y = a[0];
      shape(g, (p) => { p.moveTo(cx - 54, y + 180); p.lineTo(cx - 54, y + 54); p.arc(cx, y + 54, 54, Math.PI, 0); p.lineTo(cx + 54, y + 180); p.closePath(); }, '#2d3440', [['#000', { gap: 4, alpha: .5, len: 40 }]], [cx - 58, y - 4, 116, 190], 2.6);
    });
    const dy = base - 330;
    shape(g, (p) => { p.moveTo(cx - 80, base); p.lineTo(cx - 80, dy + 80); p.arc(cx, dy + 80, 80, Math.PI, 0); p.lineTo(cx + 80, base); p.closePath(); }, '#6f3b2a', [['#22100a', { gap: 5, alpha: .55, len: 70, angle: 1.5 }]], [cx - 84, dy - 4, 168, 340], 3);
    return c;
  }

  function startWall() {
    const v = Object.assign({}, VARIANTS[2], { w: 22, h: 11, doorCol: 3 });
    return facade(v);
  }

  /* ---------- the figure, seen from behind ---------- */

  function figureCanvas() { return mk(320, 512); }
  const COAT = '#2f6470', COAT_D = '#123842', TROUSER = '#3b3531', SCARF = '#b23a3a', HAT = '#d9a441', HAIR = '#4a3324', SKIN = '#e0b48e', SHOE = '#231d1a';

  function limbShape(g, pts, w, col, shade) {
    g.lineJoin = 'round'; g.lineCap = 'round';
    g.strokeStyle = INK; g.lineWidth = w + 4.4;
    g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke();
    g.strokeStyle = col; g.lineWidth = w;
    g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke();
    if (shade) {
      g.strokeStyle = shade; g.globalAlpha = .55; g.lineWidth = w * .35;
      g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0] + w * .22, p[1]) : g.moveTo(p[0] + w * .22, p[1])); g.stroke();
      g.globalAlpha = 1;
    }
  }

  function head(g, cx, cy) {
    g.fillStyle = SKIN; g.beginPath(); g.ellipse(cx - 30, cy + 4, 5, 9, 0, 0, 7); g.ellipse(cx + 30, cy + 4, 5, 9, 0, 0, 7); g.fill();
    shape(g, (p) => p.ellipse(cx, cy + 6, 31, 35, 0, 0, 7), HAIR, [['#1d120b', { gap: 4, alpha: .55, len: 20, angle: 1.5 }]], [cx - 34, cy - 32, 68, 76], 2.2);
    shape(g, (p) => { p.moveTo(cx - 33, cy - 2); p.quadraticCurveTo(cx - 33, cy - 46, cx, cy - 46); p.quadraticCurveTo(cx + 33, cy - 46, cx + 33, cy - 2); p.closePath(); }, HAT, [['#8a5a14', { gap: 5, alpha: .6, len: 22, angle: 1.57 }]], [cx - 36, cy - 50, 72, 52], 2.2);
    shape(g, (p) => p.rect(cx - 35, cy - 8, 70, 13), '#c08a2c', [['#6d4610', { gap: 4, alpha: .6, len: 10, angle: 1.57 }]], [cx - 37, cy - 10, 74, 17], 2);
  }

  function walkFrame(phase) {
    const c = figureCanvas(), g = c.getContext('2d'), cx = 160;
    const s = Math.sin(phase), lift = (v) => Math.max(0, v);
    const bob = Math.abs(Math.cos(phase)) * 7, sway = s * 4;
    const hipY = 288 - bob, shoulderY = 132 - bob, foot = 488;
    const legs = [[-1, lift(s)], [1, lift(-s)]].sort((a, b) => b[1] - a[1]);
    legs.forEach(([side, up]) => {
      const fx = cx + side * 22 + sway * .4, fy = foot - up * 34;
      const kneeY = (hipY + fy) / 2 - up * 8;
      limbShape(g, [[cx + side * 21 + sway, hipY], [fx + side * 3, kneeY], [fx, fy - 16]], 30, TROUSER, '#17120f');
      shape(g, (p) => p.ellipse(fx, fy - 7, 19, 12 + (1 - up) * 2, 0, 0, 7), SHOE, null, [fx - 22, fy - 24, 44, 34]);
    });
    const hem = 352 - bob * .6;
    const coat = (p) => {
      p.moveTo(cx - 40 + sway, shoulderY - 3);
      p.quadraticCurveTo(cx - 62 + sway, shoulderY + 7, cx - 58 + sway, shoulderY + 44);
      p.lineTo(cx - 54 + sway * 1.4 - s * 5, hem + s * 5);
      p.quadraticCurveTo(cx + sway, hem + 9, cx + 54 + sway * 1.4 - s * 5, hem - s * 5);
      p.lineTo(cx + 58 + sway, shoulderY + 44);
      p.quadraticCurveTo(cx + 62 + sway, shoulderY + 7, cx + 40 + sway, shoulderY - 3); p.closePath();
    };
    [[-1, s], [1, -s]].forEach(([side, sw]) => {
      const hx = cx + side * (70 - sw * 3) + sway, hy = 312 - bob - sw * 14;
      limbShape(g, [[cx + side * 56 + sway, shoulderY + 22], [cx + side * 72 + sway, shoulderY + 96], [hx, hy - 12]], 26, COAT, COAT_D);
      g.fillStyle = SKIN; g.beginPath(); g.ellipse(hx, hy, 11, 13, 0, 0, 7); g.fill(); g.strokeStyle = INK; g.lineWidth = 2; g.stroke();
    });
    shape(g, coat, COAT, [[COAT_D, { gap: 5, alpha: .6, len: 34, angle: 1.45 }], ['#88bcc1', { gap: 12, alpha: .4, len: 26, angle: 1.3 }]], [cx - 76, shoulderY - 8, 152, hem - shoulderY + 22]);
    ink(g, [[cx + sway, shoulderY + 90], [cx + sway * 1.2, hem + 2]], { w: 1.8 });
    ink(g, [[cx - 40 + sway, shoulderY + 138], [cx + 40 + sway, shoulderY + 138]], { w: 1.7 });
    limbShape(g, [[cx - 34 + sway, shoulderY - 4], [cx + 36 + sway, shoulderY + 70]], 7, '#6b4326');
    shape(g, (p) => p.roundRect(cx + 16 + sway, shoulderY + 66, 62, 56, 8), '#83532c', [['#3c2410', { gap: 4, alpha: .55, len: 18 }]], [cx + 12 + sway, shoulderY + 62, 70, 64]);
    shape(g, (p) => p.ellipse(cx + sway, shoulderY - 4, 40, 18, 0, 0, 7), SCARF, [['#651a1e', { gap: 4, alpha: .6, len: 14, angle: .5 }]], [cx - 44 + sway, shoulderY - 24, 88, 40]);
    shape(g, (p) => p.roundRect(cx - 28 + sway, shoulderY + 6, 22, 66 + s * 3, 4), SCARF, [['#651a1e', { gap: 4, alpha: .6, len: 14, angle: 0 }]], [cx - 32 + sway, shoulderY + 2, 30, 80], 2);
    head(g, cx + sway * .8, 70 - bob);
    return c;
  }

  function kneelFrame() {
    const c = figureCanvas(), g = c.getContext('2d'), cx = 160, ground = 488;
    limbShape(g, [[cx - 40, 404], [cx - 56, 462], [cx - 44, ground - 8]], 30, TROUSER, '#17120f');
    limbShape(g, [[cx + 42, 404], [cx + 62, 448], [cx + 56, ground - 8]], 30, TROUSER, '#17120f');
    shape(g, (p) => p.ellipse(cx - 44, ground - 7, 21, 11, 0, 0, 7), SHOE, null, [cx - 68, ground - 20, 48, 26]);
    shape(g, (p) => p.ellipse(cx + 56, ground - 7, 21, 11, 0, 0, 7), SHOE, null, [cx + 32, ground - 20, 48, 26]);
    const sy = 262;
    shape(g, (p) => {
      p.moveTo(cx - 44, sy); p.quadraticCurveTo(cx - 84, sy + 72, cx - 76, ground - 42);
      p.quadraticCurveTo(cx, ground - 24, cx + 76, ground - 42); p.quadraticCurveTo(cx + 84, sy + 72, cx + 44, sy); p.closePath();
    }, COAT, [[COAT_D, { gap: 5, alpha: .6, len: 34, angle: 1.45 }], ['#88bcc1', { gap: 12, alpha: .4, len: 26, angle: 1.3 }]], [cx - 92, sy - 6, 184, ground - sy]);
    ink(g, [[cx, sy + 80], [cx, ground - 34]], { w: 1.8 });
    limbShape(g, [[cx - 36, sy + 8], [cx + 34, sy + 74]], 7, '#6b4326');
    shape(g, (p) => p.roundRect(cx + 14, sy + 70, 62, 56, 8), '#83532c', [['#3c2410', { gap: 4, alpha: .55, len: 18 }]], [cx + 10, sy + 66, 70, 64]);
    shape(g, (p) => p.ellipse(cx, sy - 4, 42, 18, 0, 0, 7), SCARF, [['#651a1e', { gap: 4, alpha: .6, len: 14, angle: .5 }]], [cx - 46, sy - 24, 92, 40]);
    head(g, cx, sy - 42);
    return c;
  }

  function blob() {
    const c = mk(128, 128), g = c.getContext('2d');
    const r = g.createRadialGradient(64, 64, 6, 64, 64, 63);
    r.addColorStop(0, 'rgba(12,16,28,.62)'); r.addColorStop(1, 'rgba(12,16,28,0)');
    g.fillStyle = r; g.fillRect(0, 0, 128, 128);
    return c;
  }
  function wallShade() {
    const c = mk(4, 128), g = c.getContext('2d');
    const r = g.createLinearGradient(0, 0, 0, 128);
    r.addColorStop(0, 'rgba(10,14,28,.68)'); r.addColorStop(1, 'rgba(10,14,28,0)');
    g.fillStyle = r; g.fillRect(0, 0, 4, 128);
    return c;
  }
  function glint() {
    const c = mk(128, 128), g = c.getContext('2d');
    const r = g.createRadialGradient(64, 64, 1, 64, 64, 34);
    r.addColorStop(0, 'rgba(255,246,204,.95)'); r.addColorStop(1, 'rgba(255,220,130,0)');
    g.fillStyle = r; g.fillRect(0, 0, 128, 128);
    g.strokeStyle = 'rgba(255,248,214,.95)'; g.lineWidth = 2; g.lineCap = 'round';
    g.beginPath(); g.moveTo(64, 6); g.lineTo(64, 122); g.moveTo(14, 64); g.lineTo(114, 64); g.stroke();
    return c;
  }
  /* ---------- the real stones, in pencil and brass ---------- */

  // Only the name and birth year: the sources confirm those, and we do not
  // reproduce the inscriptions.
  function stoneFace(g, x, y, s, stone) {
    g.save();
    const seedR = R; R = makeRng(stone.born * 7 + stone.name.length * 131);
    shape(g, (p) => p.roundRect(x, y, s, s, s * .03), '#c79a3f', [
      ['#8a6420', { angle: 1.15, gap: Math.max(2, s * .016), alpha: .42, width: Math.max(.8, s * .006), len: s * .25 }],
      ['#f3d890', { angle: .85, gap: Math.max(3, s * .028), alpha: .55, width: Math.max(1, s * .012), len: s * .2 }]
    ], [x, y, s, s], Math.max(1.4, s * .014));
    const gl = g.createLinearGradient(x, y, x + s, y + s);
    gl.addColorStop(0, 'rgba(255,240,190,.45)'); gl.addColorStop(.55, 'rgba(255,240,190,0)'); gl.addColorStop(1, 'rgba(84,54,12,.35)');
    g.fillStyle = gl; g.beginPath(); g.roundRect(x, y, s, s, s * .03); g.fill();

    const words = (stone.drawn || stone.name).toUpperCase().split(' ');
    const cx = x + s / 2, face = '700 ', fam = '"Gill Sans","Trebuchet MS",Verdana,sans-serif';
    let fs = s * .155;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    for (;;) {
      g.font = face + fs + 'px ' + fam;
      if (words.every((w) => g.measureText(w).width < s * .8) || fs < s * .06) break;
      fs *= .94;
    }
    const lines = words.concat(['JG. ' + stone.born]), lh = fs * 1.32;
    let ty = y + s / 2 - (lines.length - 1) * lh / 2;
    lines.forEach((t, i) => {
      if (i === lines.length - 1) g.font = '600 ' + (fs * .72) + 'px ' + fam;
      g.fillStyle = 'rgba(255,240,196,.55)'; g.fillText(t, cx + Math.max(.6, s * .004), ty + Math.max(.6, s * .004));
      g.fillStyle = '#3a2610'; g.fillText(t, cx, ty);
      ty += lh;
    });
    R = seedR;
    g.restore();
  }

  function worldStone(stone) {
    const S = 256, c = mk(S, S), g = c.getContext('2d');
    g.fillStyle = 'rgba(30,29,27,.85)'; g.beginPath(); g.roundRect(32, 32, 192, 192, 10); g.fill();
    stoneFace(g, 40, 40, 176, stone);
    return c;
  }

  /* ---------- a door left on the latch ---------- */

  const archPath = (p, w, h, r) => { p.moveTo(0, h); p.lineTo(0, r); p.arc(w / 2, r, w / 2, Math.PI, 0); p.lineTo(w, h); p.closePath(); };

  function doorLeaf(v) {
    const w = 128, h = 248, r = 64, c = mk(w, h), g = c.getContext('2d');
    shape(g, (p) => archPath(p, w, h, r), v.door, [['#0d1626', { gap: 4, alpha: .5, len: 60 }], ['#7f9ac0', { gap: 11, alpha: .25, angle: .7, len: 40 }]], [0, 0, w, h], 2.4);
    [[14, r + 8], [72, r + 8], [14, r + 80], [72, r + 80]].forEach((a) => ink(g, box(a[0], a[1], 42, 64), { close: true, w: 1.6 }));
    g.fillStyle = '#e4c26a'; g.beginPath(); g.arc(112, h * .58, 5.5, 0, 7); g.fill(); g.strokeStyle = INK; g.lineWidth = 1.2; g.stroke();
    return c;
  }

  // What you glimpse through the gap.
  function doorLight() {
    const w = 128, h = 248, r = 64, c = mk(w, h), g = c.getContext('2d');
    g.save(); g.beginPath(); archPath(g, w, h, r); g.clip();
    const gr = g.createRadialGradient(w * .3, h * .35, 8, w * .4, h * .5, h * .75);
    gr.addColorStop(0, '#fff3c4'); gr.addColorStop(.5, '#f4c466'); gr.addColorStop(1, '#a8651f');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    hatch(g, 0, 0, w, h, '#b06a1c', { gap: 6, alpha: .25, len: 40 });
    g.restore();
    return c;
  }

  function spill() {
    const c = mk(256, 256), g = c.getContext('2d');
    const r = g.createRadialGradient(128, 128, 4, 128, 128, 126);
    r.addColorStop(0, 'rgba(255,214,130,.8)'); r.addColorStop(.5, 'rgba(255,190,96,.28)'); r.addColorStop(1, 'rgba(255,180,80,0)');
    g.fillStyle = r; g.fillRect(0, 0, 256, 256);
    return c;
  }

  // A chalk rose by the doorstep, small enough to miss.
  function chalkMark() {
    const c = mk(128, 128), g = c.getContext('2d');
    g.strokeStyle = 'rgba(250,246,232,.92)'; g.lineWidth = 3.4; g.lineCap = 'round';
    g.beginPath();
    for (let a = 0; a < 15; a += .22) { const r = 3 + a * 2.3, x = 64 + Math.cos(a) * r + rand(-1, 1), y = 54 + Math.sin(a) * r * .9 + rand(-1, 1); if (a === 0) g.moveTo(x, y); else g.lineTo(x, y); }
    g.moveTo(64, 92); g.quadraticCurveTo(62, 108, 66, 124);
    g.moveTo(66, 108); g.quadraticCurveTo(80, 100, 88, 106);
    g.stroke();
    return c;
  }

  // Inside: a hallway table and whatever someone left on it.
  function hall(g, S, door, seed) {
    const saved = R; R = makeRng(seed * 97 + 13);
    const hues = [['#d9c28f', '#b2894a'], ['#b9c9b4', '#6f8a6a'], ['#d7ab9b', '#a56a55'], ['#b7c2cf', '#6d7f94']][seed % 4];
    g.fillStyle = hues[0]; g.fillRect(0, 0, S, S);
    for (let x = 0; x < S; x += 52) { g.fillStyle = 'rgba(255,250,232,.28)'; g.fillRect(x, 0, 24, S * .7); }
    hatch(g, 0, 0, S, S * .7, hues[1], { gap: 6, alpha: .3, len: 70 });

    shape(g, (p) => p.rect(0, S * .68, S, S * .32), '#7a5230', [['#3b2312', { angle: .05, gap: 8, alpha: .5, len: 110 }]], [0, S * .68, S, S * .32], 2.4);
    const glow = g.createRadialGradient(S * .24, S * .22, 10, S * .24, S * .22, S * .62);
    glow.addColorStop(0, 'rgba(255,240,180,.82)'); glow.addColorStop(1, 'rgba(255,214,130,0)');
    g.fillStyle = glow; g.fillRect(0, 0, S, S);

    // a lamp
    shape(g, (p) => { p.moveTo(S * .13, S * .3); p.lineTo(S * .35, S * .3); p.lineTo(S * .29, S * .13); p.lineTo(S * .19, S * .13); p.closePath(); }, '#f6dc94', [['#b57f2a', { gap: 6, alpha: .35, len: 30 }]], [S * .1, S * .1, S * .3, S * .22], 2.6);
    ink(g, [[S * .24, S * .3], [S * .24, S * .6]], { w: 5 });
    ink(g, [[S * .17, S * .6], [S * .31, S * .6]], { w: 5 });

    // a frame on the wall
    ink(g, box(S * .55, S * .1, S * .3, S * .22), { close: true, w: 3 });
    hatch(g, S * .57, S * .12, S * .26, S * .18, '#5b6a64', { gap: 4, alpha: .4, len: 30 });

    // the table
    shape(g, (p) => p.rect(S * .05, S * .6, S * .9, S * .05), '#5a3a1f', [['#22130a', { angle: .05, gap: 4, alpha: .5, len: 60 }]], [S * .05, S * .6, S * .9, S * .05], 2.6);
    [S * .1, S * .86].forEach((lx) => shape(g, (p) => p.rect(lx, S * .65, S * .04, S * .3), '#4a2f18', [['#160b05', { gap: 4, alpha: .5, len: 30 }]], [lx, S * .65, S * .04, S * .3], 2.2));

    // the clipping
    g.save(); g.translate(S * .54, S * .47); g.rotate(-.06);
    const w = S * .62, h = S * .36;
    g.save(); g.shadowColor = 'rgba(30,18,6,.55)'; g.shadowBlur = 14; g.shadowOffsetY = 6; g.fillStyle = '#f4ecd8'; g.fillRect(-w / 2, -h / 2, w, h); g.restore();
    hatch(g, -w / 2, -h / 2, w, h, '#bda982', { gap: 7, alpha: .2, len: 50 });
    ink(g, box(-w / 2, -h / 2, w, h), { close: true, w: 2 });
    g.fillStyle = INK; g.textAlign = 'center'; g.textBaseline = 'middle';
    let fs = S * .058; g.font = '700 ' + fs + 'px "Iowan Old Style",Georgia,serif';
    while (g.measureText(door.paper).width > w * .86) { fs *= .94; g.font = '700 ' + fs + 'px "Iowan Old Style",Georgia,serif'; }
    g.fillText(door.paper, 0, -h * .34);
    ink(g, [[-w * .44, -h * .2], [w * .44, -h * .2]], { w: 2 });
    for (let col = 0; col < 3; col++) for (let ln = 0; ln < 7; ln++) {
      const x0 = -w * .44 + col * w * .3;
      ink(g, [[x0, -h * .11 + ln * h * .08], [x0 + w * rand(.2, .27), -h * .11 + ln * h * .08]], { w: 1.4, c: 'rgba(42,35,32,.62)' });
    }
    g.restore();
    R = saved;
  }

  /* ---------- nightfall ---------- */

  function skyDusk() {
    const c = mk(1024, 512), g = c.getContext('2d');
    const gr = g.createLinearGradient(0, 0, 0, 512);
    gr.addColorStop(0, '#14173b'); gr.addColorStop(.5, '#3b3a72'); gr.addColorStop(.82, '#b5688a'); gr.addColorStop(1, '#f0a877');
    g.fillStyle = gr; g.fillRect(0, 0, 1024, 512);
    hatch(g, 0, 0, 1024, 512, '#0b0d2b', { angle: .6, gap: 7, alpha: .28, width: 2.4, len: 90 });
    for (let i = 0; i < 140; i++) { g.fillStyle = 'rgba(255,250,226,' + rand(.25, .9) + ')'; g.fillRect(rand(0, 1024), rand(0, 260), rand(1, 2.6), rand(1, 2.6)); }
    return c;
  }

  // The lit windows of a house, in the same places facade() put its windows.
  function windowGlow(v, seed) {
    const c = mk(v.w * PPM, v.h * PPM), g = c.getContext('2d'), W = c.width, H = c.height;
    const rng = makeRng(seed), n = Math.max(2, Math.floor(v.w / 2.9)), col = W / n, winW = 1.02 * PPM, winH = 1.65 * PPM;
    for (let fy = 1.05, fi = 0; fy + 1.65 < v.h - .85; fy += 3.05, fi++) {
      for (let ci = 0; ci < n; ci++) {
        if ((fi === 0 && ci === v.doorCol) || rng() > .62) continue;
        const cx = col * (ci + .5), y = H - (fy + 1.65) * PPM, x = cx - winW / 2;
        const gr = g.createLinearGradient(x, y, x, y + winH);
        gr.addColorStop(0, 'rgba(255,226,150,.92)'); gr.addColorStop(1, 'rgba(244,168,82,.88)');
        g.fillStyle = gr; g.fillRect(x + 7, y + 7, winW - 14, winH - 14);
        g.fillStyle = 'rgba(70,40,20,.6)'; g.fillRect(cx - 1.5, y + 7, 3, winH - 14); g.fillRect(x + 7, y + winH * .46, winW - 14, 3);
      }
    }
    return c;
  }

  function candle() {
    const c = mk(96, 160), g = c.getContext('2d');
    const glow = g.createRadialGradient(48, 64, 2, 48, 64, 46);
    glow.addColorStop(0, 'rgba(255,220,130,.7)'); glow.addColorStop(1, 'rgba(255,190,90,0)');
    g.fillStyle = glow; g.fillRect(0, 0, 96, 160);
    shape(g, (p) => p.roundRect(32, 100, 32, 54, 4), '#b34a3a', [['#5e1c18', { gap: 4, alpha: .5, len: 18 }]], [32, 100, 32, 54], 2);
    ink(g, [[48, 100], [48, 90]], { w: 2 });
    g.fillStyle = '#ffdf8c'; g.beginPath(); g.moveTo(48, 58); g.quadraticCurveTo(62, 80, 48, 92); g.quadraticCurveTo(34, 80, 48, 58); g.fill();
    g.fillStyle = '#fff6d4'; g.beginPath(); g.moveTo(48, 70); g.quadraticCurveTo(54, 82, 48, 90); g.quadraticCurveTo(42, 82, 48, 70); g.fill();
    return c;
  }

  function bucket() {
    const c = mk(360, 300), g = c.getContext('2d');
    ink(g, [[92, 110], [120, 26], [240, 26], [268, 110]], { w: 6 });
    shape(g, (p) => { p.moveTo(70, 110); p.lineTo(290, 110); p.lineTo(262, 280); p.lineTo(98, 280); p.closePath(); }, '#8f9ba3', [['#3d4950', { gap: 6, alpha: .5, len: 40 }], ['#e0e8ea', { gap: 15, alpha: .35, angle: .8, len: 30 }]], [60, 100, 240, 190], 3);
    g.fillStyle = '#c9ded6'; g.beginPath(); g.ellipse(180, 112, 110, 16, 0, 0, 7); g.fill(); g.strokeStyle = INK; g.lineWidth = 3; g.stroke();
    shape(g, (p) => p.roundRect(130, 84, 100, 40, 12), '#e8c75b', [['#a4842a', { gap: 5, alpha: .5, len: 20 }]], [130, 84, 100, 40], 2.6);
    return c;
  }

  function tarnish(g, x, y, s) {
    g.fillStyle = '#3a3027'; g.beginPath(); g.roundRect(x, y, s, s, s * .03); g.fill();
    for (let i = 0; i < s * 3; i++) { g.fillStyle = pick(['rgba(20,16,12,.5)', 'rgba(92,74,50,.45)', 'rgba(58,70,56,.42)']); g.fillRect(x + rand(0, s), y + rand(0, s), rand(1, 5), rand(1, 5)); }
  }

  function grain() {
    const S = 256, c = mk(S, S), g = c.getContext('2d'), im = g.createImageData(S, S);
    for (let i = 0; i < im.data.length; i += 4) {
      const v = 214 + R() * 41;
      im.data[i] = v; im.data[i + 1] = v * .985; im.data[i + 2] = v * .95; im.data[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    return c.toDataURL('image/png');
  }

  return {
    hatch, ink, shape, inkBox: box,
    makeRng, mk, VARIANTS, facade, plaster, eaveFront, eaveUnder, road, sky, socket, worldStone, setts, rose, roseDecal, stoneFace, doorLeaf, doorLight, spill, chalkMark, hall, skyDusk, windowGlow, candle, bucket, tarnish,
    tree, planter, lantern, bunting, streetEnd, startWall, walkFrame, kneelFrame, blob, wallShade, glint, grain
  };
})();
