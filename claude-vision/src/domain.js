// Infinite Void behind the user: the clip plays behind a person cut-out while a sign is held,
// fading in and out. Used by the setup window and the overlay's camera corner.
const HOLD_GRACE_MS = 250;        // a one-frame tracking dropout doesn't end the domain
const IN_MS = 250, OUT_MS = 450;  // fade

export class Domain {
  constructor(clip) {
    this.clip = clip;
    this.level = 0;               // 0 = normal camera, 1 = fully in the domain
    this.heldAt = -Infinity;      // last frame the sign matched
    this.last = performance.now();
    this.playing = false;
    this.mask = null;
    this.fresh = false;
    this.maskCanvas = document.createElement('canvas');
    this.person = document.createElement('canvas');
    clip.addEventListener('error', () => console.log(`Infinite Void clip can't load: ${clip.error?.message || clip.error?.code}`));
  }

  hold(now) {
    this.heldAt = now;
  }

  reset() {
    this.heldAt = -Infinity;
  }

  holding(now) {
    return now - this.heldAt < HOLD_GRACE_MS;
  }

  // Once per camera frame. Segmentation is only run while the domain is (about to be) visible.
  segment(segmenter, video, now) {
    this.mask = this.holding(now) || this.level > 0 ? segmenter.segment(video, now) : null;
    this.fresh = true;
  }

  // Advances the fade; the clip always opens from its first frame.
  tick(now) {
    const dt = now - this.last;
    this.last = now;
    this.level = Math.min(1, Math.max(0, this.level + (this.holding(now) ? dt / IN_MS : -dt / OUT_MS)));
    if (this.level > 0 && !this.playing) {
      this.playing = true;
      this.clip.currentTime = 0;
      // A sign let go within a frame or two pauses the clip before play() settles: that's not an error.
      this.clip.play().catch((err) => err.name !== 'AbortError' && console.log(`Infinite Void clip failed: ${err.message}`));
    } else if (this.level === 0 && this.playing) {
      this.playing = false;
      this.clip.pause();
    }
    return this.level;
  }

  // Draws the clip over the whole canvas, then the cut-out person on top.
  // videoTransform() sets ctx up so drawing the video at (0, 0, videoWidth, videoHeight) lands right.
  draw(ctx, video, videoTransform) {
    if (!this.level || !this.mask || !this.clip.videoWidth) return;
    const { width, height } = ctx.canvas, cw = this.clip.videoWidth, ch = this.clip.videoHeight;
    const k = Math.max(width / cw, height / ch);
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = this.level;
    ctx.drawImage(this.clip, (width - cw * k) / 2, (height - ch * k) / 2, cw * k, ch * k);
    ctx.globalAlpha = 1;
    if (this.fresh) this.cutOut(video);
    this.fresh = false;
    videoTransform();
    ctx.drawImage(this.person, 0, 0, video.videoWidth, video.videoHeight);
    ctx.restore();
  }

  // Video with the segmentation mask as its alpha.
  cutOut(video) {
    const { mask, maskCanvas, person } = this;
    if (maskCanvas.width !== mask.width || maskCanvas.height !== mask.height) Object.assign(maskCanvas, { width: mask.width, height: mask.height });
    const mctx = maskCanvas.getContext('2d');
    const img = mctx.createImageData(mask.width, mask.height);
    for (let i = 0; i < mask.data.length; i++) {
      img.data[i * 4 + 3] = Math.min(1, Math.max(0, (mask.data[i] - 0.3) / 0.4)) * 255; // sharpen the soft edge
    }
    mctx.putImageData(img, 0, 0);
    if (person.width !== video.videoWidth || person.height !== video.videoHeight) Object.assign(person, { width: video.videoWidth, height: video.videoHeight });
    const pctx = person.getContext('2d');
    pctx.globalCompositeOperation = 'copy';
    pctx.drawImage(video, 0, 0);
    pctx.globalCompositeOperation = 'destination-in';
    pctx.drawImage(maskCanvas, 0, 0, person.width, person.height);
  }
}
