// The sky tells the story. Drawn at half resolution (160x90) so its pixels are
// twice as big as the characters'. A smooth gradient where every pixel's colour
// comes from its own altitude, so the top of the screen previews what is
// higher up: peach dusk, pink, lilac, periwinkle, then a deep night.
// Clouds, mountains and hills are tinted from the sky behind them.

// how fast the sky's colours change as you climb (1 = the original, very slow)
const SKY_SPEED = 2.5;
const STAGE_H = Math.round(280 / SKY_SPEED); // world pixels per stage

const SKIES = [
  { name: 'GARDEN AT DUSK' },
  { name: 'PINK HOUR' },
  { name: 'LILAC SKY' },
  { name: 'TWILIGHT' },
  { name: 'NIGHT' },
];

const RAMP = [
  [0, '#fbe3c4'], [160, '#f8c9b2'], [380, '#f2adbd'], [640, '#d9a6dc'],
  [900, '#ab98dd'], [1150, '#8b74c4'], [1400, '#5f4c97'], [1700, '#3a336f'], [2300, '#2a2756'],
].map(([a, c]) => [a, hexToRgb(c)]);

const RAMP_STEP = 4, RAMP_MAX = 2800;
const RAMP_LUT = [];
for (let a = 0; a <= RAMP_MAX; a += RAMP_STEP) {
  let i = 0;
  while (i < RAMP.length - 2 && a > RAMP[i + 1][0]) i++;
  const [a0, c0] = RAMP[i], [a1, c1] = RAMP[i + 1];
  const t = clamp((a - a0) / (a1 - a0), 0, 1);
  RAMP_LUT.push([lerp(c0[0], c1[0], t), lerp(c0[1], c1[1], t), lerp(c0[2], c1[2], t)]);
}
const rampAt = a => RAMP_LUT[clamp(Math.floor(a / RAMP_STEP), 0, RAMP_LUT.length - 1)];
const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

const BAYER = [0.125, 0.625, 0.875, 0.375];
const CREAM_RGB = hexToRgb('#fff6e8');

function makePeaks(seed, n, minH, maxH) {
  const h = new Array(BW).fill(0);
  for (let i = 0; i < n; i++) {
    const px_ = hash(i, seed) * (BW + 40) - 20, ph = minH + hash(i, seed + 1) * (maxH - minH), sl = 0.8 + hash(i, seed + 2) * 0.7;
    for (let x = 0; x < BW; x++) h[x] = Math.max(h[x], ph - Math.abs(x - px_) * sl);
  }
  return h.map(v => Math.round(v));
}
const PEAKS_FAR = makePeaks(71, 7, 16, 34);
const PEAKS_NEAR = makePeaks(91, 6, 10, 24);

const Sky = {
  init() {
    this.canvas = document.createElement('canvas');
    this.canvas.width = BW; this.canvas.height = BH;
    this.ctx = this.canvas.getContext('2d');
    this.img = this.ctx.createImageData(BW, BH);
  },

  params(alt) {
    const snow = alt < 900 ? 0 : alt < 1100 ? (alt - 900) / 200 : alt < 1600 ? 1 : 0.35;
    return { snow };
  },

  sunPos(alt) { return { x: 118 * 2, y: (54 + alt * 0.07) * 2 }; },

  // alt moves the scenery (parallax); col = alt * SKY_SPEED picks the colours
  render(alt, time) {
    const col = alt * SKY_SPEED;
    const p = this.params(col);
    const d = this.img.data;
    const ink = hexToRgb(PAL.ink);
    const off = alt * 0.12;
    const BAND = 10;
    const sunY = 54 + col * 0.07, moonY = 22 - Math.max(0, 1600 - col) * 0.07;
    const mBase = BH + 34 - clamp((alt - 100) * 0.1, 0, 40);
    for (let y = 0; y < BH; y++) {
      const pixAlt = col + (BH - 1 - y) * 3 * SKY_SPEED;
      const wy = y - off;
      for (let x = 0; x < BW; x++) {
        // smooth gradient in fine bands, dithered at each step
        const q = pixAlt / BAND;
        let bi = Math.floor(q);
        if (q - bi > BAYER[(x & 1) + ((y & 1) << 1)]) bi++;
        const sky = rampAt(bi * BAND);
        let c = sky;

        if (pixAlt > 1250) { // stars
          const sy = Math.floor(y - off * 0.5);
          if (hash(x * 7 + 3, sy) > 1 - 0.012 * clamp((pixAlt - 1250) / 400, 0, 1) && hash(x, sy + Math.floor(time * 2)) > 0.2) c = CREAM_RGB;
        }
        let dx = x - 118, dy = y - sunY;
        if (dx * dx + dy * dy <= 110) c = dy > 3 ? mix(CREAM_RGB, sky, 0.25) : CREAM_RGB;
        dx = x - 116; dy = y - moonY;
        if (dx * dx + dy * dy <= 42) c = CREAM_RGB;

        const n = fbm(x * 0.03 + time * 0.02 + 100, wy * 0.1 + Math.sin(x * 0.09 + wy * 0.02) * 0.3) + 0.06 * Math.sin(wy * 0.09);
        if (n > 0.62) c = mix(sky, CREAM_RGB, n > 0.7 ? 0.6 : 0.35);

        if (y > mBase - PEAKS_FAR[x]) c = mix(sky, ink, 0.22);
        if (y > mBase + 10 - PEAKS_NEAR[x]) c = mix(sky, ink, 0.42);
        if (wy > 62 + 5 * Math.sin(x * 0.07) + 3 * Math.sin(x * 0.19 + 1)) c = mix(sky, ink, 0.18);
        if (wy > 72 + 4 * Math.sin(x * 0.11 + 2) + 2 * Math.sin(x * 0.31)) c = mix(sky, ink, 0.32);

        const o = (y * BW + x) * 4;
        d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = 255;
      }
    }
    this.ctx.putImageData(this.img, 0, 0);
    return p;
  },
};
