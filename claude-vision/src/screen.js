// Your whole screen, shared once with the browser's "share your screen" prompt, so a sign can send
// Claude a picture of whatever app you're looking at (the desktop app took a screenshot instead).
import { CROP_W, CROP_H, MAX_IMAGE_EDGE } from './config.js';

const clamp = (v, lo, hi) => Math.min(Math.max(v, lo), hi);

export class ScreenShare {
  constructor({ onEnded } = {}) {
    this.track = null;
    this.video = Object.assign(document.createElement('video'), { muted: true, playsInline: true });
    this.onEnded = onEnded;
  }

  get active() {
    return this.track?.readyState === 'live';
  }

  // Resolves to the shared surface: 'monitor' when a whole screen was picked.
  async start() {
    const stream = await navigator.mediaDevices.getDisplayMedia({
      video: { displaySurface: 'monitor', frameRate: 5 },
      audio: false,
      monitorTypeSurfaces: 'include',
      selfBrowserSurface: 'exclude',
      surfaceSwitching: 'exclude',
    });
    this.stop();
    const track = stream.getVideoTracks()[0];
    this.track = track;
    this.video.srcObject = stream;
    this.video.play().catch(() => {});
    track.addEventListener('ended', () => {
      if (this.track !== track) return;
      this.track = null;
      this.onEnded?.();
    });
    return track.getSettings().displaySurface ?? 'monitor';
  }

  stop() {
    const t = this.track;
    this.track = null;
    t?.stop();
    this.video.srcObject = null;
  }

  // ImageCapture keeps working while this tab is in the background; the <video> fallback may not.
  async frame() {
    if (typeof ImageCapture !== 'undefined') {
      try {
        return await new ImageCapture(this.track).grabFrame();
      } catch {}
    }
    return this.video;
  }

  // Whole screen + a zoom around the gaze point, as JPEG base64. point and size are in screen
  // pixels (CSS px); gaze comes back in pixels of the full image.
  async capture(point, size) {
    const img = await this.frame();
    const iw = img.width || img.videoWidth, ih = img.height || img.videoHeight;
    if (!iw) throw new Error('The screen share has no picture yet, try again');
    const k = iw / size.w; // image pixels per screen pixel
    const cw = Math.min(Math.round(CROP_W * k), iw), ch = Math.min(Math.round(CROP_H * k), ih);
    const cx = Math.round(clamp(point.x * k - cw / 2, 0, iw - cw));
    const cy = Math.round(clamp(point.y * k - ch / 2, 0, ih - ch));
    const full = toJpeg(img, 0, 0, iw, ih);
    const crop = toJpeg(img, cx, cy, cw, ch);
    img.close?.();
    return {
      full: full.data,
      crop: crop.data,
      gaze: {
        x: Math.round(clamp((point.x * full.width) / size.w, 0, full.width)),
        y: Math.round(clamp((point.y * full.height) / size.h, 0, full.height)),
        width: full.width,
        height: full.height,
      },
    };
  }
}

function toJpeg(src, x, y, w, h) {
  const r = Math.min(1, MAX_IMAGE_EDGE / Math.max(w, h));
  const out = Object.assign(document.createElement('canvas'), { width: Math.round(w * r), height: Math.round(h * r) });
  const ctx = out.getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(src, x, y, w, h, 0, 0, out.width, out.height);
  return { data: out.toDataURL('image/jpeg', 0.85).split(',')[1], width: out.width, height: out.height };
}
