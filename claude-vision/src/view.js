// What you look at in the browser version: a sample page, an image you open, or a window you share.
// Everything is drawn into one full-page canvas, so a "screenshot" is just a copy of that canvas,
// and the gaze dot / answer bubble (separate layers) never end up in it.
import { CROP_W, CROP_H, MAX_IMAGE_EDGE } from './config.js';

const clamp = (v, lo, hi) => Math.min(Math.max(v, lo), hi);

export class View {
  constructor(canvas, { onEnded } = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.mode = 'sample';
    this.image = null;
    this.video = Object.assign(document.createElement('video'), { muted: true, playsInline: true });
    this.stream = null;
    this.onEnded = onEnded;
    addEventListener('resize', () => this.resize());
    this.resize();
  }

  resize() {
    this.dpr = devicePixelRatio || 1;
    this.canvas.width = Math.round(innerWidth * this.dpr);
    this.canvas.height = Math.round(innerHeight * this.dpr);
    this.render();
  }

  render() {
    const { ctx } = this;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    if (this.mode === 'sample') drawSample(ctx, innerWidth, innerHeight);
    else if (this.mode === 'image') this.contain(this.image, this.image.width, this.image.height);
    else this.tick();
  }

  // Called every animation frame: only a shared window changes on its own.
  tick() {
    if (this.mode !== 'screen' || this.video.readyState < 2) return;
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.contain(this.video, this.video.videoWidth, this.video.videoHeight);
  }

  contain(src, w, h) {
    const { ctx } = this;
    ctx.fillStyle = '#111';
    ctx.fillRect(0, 0, innerWidth, innerHeight);
    const k = Math.min(innerWidth / w, innerHeight / h);
    ctx.drawImage(src, (innerWidth - w * k) / 2, (innerHeight - h * k) / 2, w * k, h * k);
  }

  useSample() {
    this.stopSharing();
    this.mode = 'sample';
    this.render();
  }

  async openImage(file) {
    const bitmap = await createImageBitmap(file);
    this.stopSharing();
    this.image = bitmap;
    this.mode = 'image';
    this.render();
  }

  async shareScreen() {
    const stream = await navigator.mediaDevices.getDisplayMedia({
      video: { frameRate: 15 }, audio: false,
      selfBrowserSurface: 'exclude', // sharing this tab would mirror itself forever
      surfaceSwitching: 'include',
    });
    this.stopSharing();
    this.stream = stream;
    this.video.srcObject = stream;
    await this.video.play();
    this.mode = 'screen';
    stream.getVideoTracks()[0].addEventListener('ended', () => {
      if (this.stream !== stream) return;
      this.useSample();
      this.onEnded?.();
    });
  }

  stopSharing() {
    this.stream?.getTracks().forEach((t) => t.stop());
    this.stream = null;
    this.video.srcObject = null;
  }

  // Whole view + a zoom around the gaze point (page pixels), as JPEG base64, like the desktop
  // app's screenshot + crop. gaze comes back in pixels of the full image.
  capture(point) {
    const src = this.canvas, k = src.width / innerWidth; // canvas pixels per page pixel
    const cw = Math.min(Math.round(CROP_W * k), src.width), ch = Math.min(Math.round(CROP_H * k), src.height);
    const cx = Math.round(clamp(point.x * k - cw / 2, 0, src.width - cw));
    const cy = Math.round(clamp(point.y * k - ch / 2, 0, src.height - ch));
    const full = toJpeg(src, 0, 0, src.width, src.height);
    const crop = toJpeg(src, cx, cy, cw, ch);
    return {
      full: full.data,
      crop: crop.data,
      gaze: {
        x: Math.round((point.x * full.width) / innerWidth),
        y: Math.round((point.y * full.height) / innerHeight),
        width: full.width,
        height: full.height,
      },
    };
  }
}

// Copies a region into a new canvas no bigger than MAX_IMAGE_EDGE on its long side.
function toJpeg(src, x, y, w, h) {
  const r = Math.min(1, MAX_IMAGE_EDGE / Math.max(w, h));
  const out = Object.assign(document.createElement('canvas'), { width: Math.round(w * r), height: Math.round(h * r) });
  const ctx = out.getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(src, x, y, w, h, 0, 0, out.width, out.height);
  return { data: out.toDataURL('image/jpeg', 0.85).split(',')[1], width: out.width, height: out.height };
}

// --- Sample page ---------------------------------------------------------------------------

const INK = '#141414', MUTED = '#6b6b6b', PAPER = '#f3f0e8', CARD = '#fffdf8';
const SANS = 'system-ui, -apple-system, "Segoe UI", sans-serif';
const MONO = 'ui-monospace, "SF Mono", Menlo, Consolas, monospace';

// Approximate hours of daylight in Berlin on the 15th of each month.
const DAYLIGHT = [['J', 8.0], ['F', 9.7], ['M', 11.9], ['A', 13.9], ['M', 15.7], ['J', 16.8], ['J', 16.3], ['A', 14.6], ['S', 12.6], ['O', 10.5], ['N', 8.6], ['D', 7.6]];

const CODE = [
  'function average(nums) {',
  '  let total = 0;',
  '  for (let i = 1; i < nums.length; i++) {',
  '    total += nums[i];',
  '  }',
  '  return total / nums.length;',
  '}',
];

const CARDS = [
  { title: 'A paragraph', draw: (ctx, x, y, w, h) => para(ctx, x, y, w, h,
    'The sky looks blue because air scatters short wavelengths of sunlight much more strongly than long ones. '
    + 'Blue light is bounced around the whole sky, so it reaches your eyes from every direction. At sunset the '
    + 'light crosses far more air on its way to you, most of the blue is scattered away before it arrives, and '
    + 'what is left looks orange and red.') },
  { title: 'Some code', draw: (ctx, x, y, w, h) => code(ctx, x, y, w, h) },
  { title: 'A chart', draw: (ctx, x, y, w, h) => chart(ctx, x, y, w, h) },
  { title: 'A sentence in German', draw: (ctx, x, y, w, h) => {
    const size = fit(h, 26);
    ctx.font = `italic ${size}px Georgia, serif`;
    ctx.fillStyle = INK;
    wrap(ctx, '„Wer A sagt, muss auch B sagen.“', x, y + size, w, size * 1.3, h);
  } },
  { title: 'An equation', draw: (ctx, x, y, w, h) => {
    const size = fit(h, 40);
    ctx.font = `${size}px Georgia, serif`;
    ctx.fillStyle = INK;
    ctx.fillText('e^(iπ) + 1 = 0', x, y + size);
  } },
  { title: 'How to use this', draw: (ctx, x, y, w, h) => {
    const size = fit(h, 15);
    ctx.font = `${size}px ${SANS}`;
    ctx.fillStyle = INK;
    wrap(ctx, 'Look at any box on this page and hold one of your signs. Claude gets a picture of the page and '
      + 'a zoom around where you were looking. To ask about something else, open the ☰ menu: share a window, '
      + 'or open an image.', x, y + size, w, size * 1.45, h);
  } },
];

const fit = (h, size) => Math.max(11, Math.min(size, h / 3));

function drawSample(ctx, W, H) {
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, W, H);
  const pad = Math.max(20, Math.min(56, W * 0.04));
  ctx.fillStyle = INK;
  ctx.font = `600 ${Math.min(34, W / 24)}px ${SANS}`;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText('Things to look at', pad, pad + 26);
  ctx.fillStyle = MUTED;
  ctx.font = `${Math.min(15, W / 50)}px ${SANS}`;
  ctx.fillText('A sample page. Look at something, hold a sign, and Claude answers about it.', pad, pad + 52);

  const cols = W > 900 ? 3 : W > 560 ? 2 : 1;
  const rows = Math.ceil(CARDS.length / cols);
  const top = pad + 76, gap = 18;
  const cw = (W - pad * 2 - gap * (cols - 1)) / cols;
  const ch = Math.max(120, (H - top - pad - gap * (rows - 1)) / rows);
  CARDS.forEach((card, i) => {
    const x = pad + (i % cols) * (cw + gap), y = top + Math.floor(i / cols) * (ch + gap);
    ctx.fillStyle = CARD;
    ctx.fillRect(x, y, cw, ch);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y + 0.5, cw - 1, ch - 1);
    ctx.fillStyle = MUTED;
    ctx.font = `600 11px ${SANS}`;
    ctx.fillText(card.title.toUpperCase(), x + 16, y + 24);
    ctx.save();
    ctx.beginPath();
    ctx.rect(x + 1, y + 1, cw - 2, ch - 2);
    ctx.clip();
    card.draw(ctx, x + 16, y + 36, cw - 32, ch - 52);
    ctx.restore();
  });
}

function wrap(ctx, text, x, y, w, lineH, maxH = Infinity) {
  let line = '', dy = 0;
  for (const word of text.split(' ')) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width > w && line) {
      ctx.fillText(line, x, y + dy);
      line = word;
      dy += lineH;
      if (dy > maxH) return;
    } else line = next;
  }
  if (line) ctx.fillText(line, x, y + dy);
}

function para(ctx, x, y, w, h, text) {
  const size = Math.max(11, Math.min(16, w / 26));
  ctx.font = `${size}px Georgia, serif`;
  ctx.fillStyle = INK;
  wrap(ctx, text, x, y + size, w, size * 1.45, h - size);
}

function code(ctx, x, y, w, h) {
  const size = Math.max(10, Math.min(14, w / 30, h / (CODE.length * 1.5)));
  ctx.font = `${size}px ${MONO}`;
  ctx.fillStyle = INK;
  CODE.forEach((l, i) => ctx.fillText(l, x, y + size + i * size * 1.5));
}

function chart(ctx, x, y, w, h) {
  ctx.fillStyle = INK;
  ctx.font = `12px ${SANS}`;
  ctx.fillText('Hours of daylight in Berlin, by month', x, y + 12);
  const top = y + 26, bottom = y + h - 16, max = 18;
  const bw = w / DAYLIGHT.length;
  DAYLIGHT.forEach(([m, hours], i) => {
    const bh = ((bottom - top) * hours) / max;
    ctx.fillStyle = INK;
    ctx.fillRect(x + i * bw + bw * 0.18, bottom - bh, bw * 0.64, bh);
    ctx.fillStyle = MUTED;
    ctx.font = `11px ${SANS}`;
    ctx.textAlign = 'center';
    ctx.fillText(m, x + i * bw + bw / 2, bottom + 13);
    ctx.textAlign = 'start';
  });
}
