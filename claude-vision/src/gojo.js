import { GAZE_COLOR, GAZE_ALPHA } from './config.js';

// Gojo's hair + blindfold drawn over the user's face. Both PNGs share one 420×420 frame.
const IMG_EYES = { x: 215, y: 282 };  // eye line centre in the image
const IMG_BAND_W = 245;               // blindfold width in image px
const BAND_FIT = 1.1;                 // blindfold width / face width
const BLINDFOLD_DROP = 1100;          // image px the blindfold falls — all the way off the face
const FLY_HEIGHT = 700;               // image px the hair travels when it flies off
const EYE_R = 33, EYE_L = 263, TEMPLE_R = 127, TEMPLE_L = 356, IRIS = [468, 473];

// Centre on the eyes, scale to the face, tilt with the head. w, h = video pixels.
export function gojoPose(lm, w, h) {
  const p = (i) => ({ x: lm[i].x * w, y: lm[i].y * h });
  const a = p(EYE_R), b = p(EYE_L), ta = p(TEMPLE_R), tb = p(TEMPLE_L);
  const faceW = Math.hypot(tb.x - ta.x, tb.y - ta.y);
  return {
    x: (a.x + b.x) / 2,
    y: (a.y + b.y) / 2,
    faceW,
    scale: (faceW * BAND_FIT) / IMG_BAND_W,
    angle: Math.atan2(b.y - a.y, b.x - a.x),
  };
}

// drop: 0 = blindfold over the eyes, 1 = fallen off (accelerating like it's dropped, fading on the way).
// alpha fades the whole look in; fly 0..1 sends the hair up and away while the blindfold fades.
export function drawGojo(ctx, imgs, pose, drop, { alpha = 1, fly = 0 } = {}) {
  ctx.save();
  ctx.translate(pose.x, pose.y);
  ctx.rotate(pose.angle);
  ctx.scale(pose.scale, pose.scale);
  ctx.translate(-IMG_EYES.x, -IMG_EYES.y);
  ctx.globalAlpha = alpha * (1 - fly) * (1 - Math.max(0, drop - 0.4) / 0.6);
  ctx.drawImage(imgs.band, 0, drop ** 2 * BLINDFOLD_DROP);
  // Hair: a little hop first, then shoots up with a spin.
  const lift = fly ** 2 * FLY_HEIGHT - Math.sin(Math.min(fly * 3, 1) * Math.PI) * 25;
  ctx.globalAlpha = alpha * (1 - Math.max(0, fly - 0.6) / 0.4);
  ctx.translate(IMG_EYES.x, 120 - lift);
  ctx.rotate(fly ** 2 * 0.6);
  ctx.drawImage(imgs.hair, -IMG_EYES.x, -120);
  ctx.restore();
}

// Six Eyes: once the blindfold is off, each iris gets the same cyan circle as the gaze dot.
// strength 0..1 fades them; flash 1..0 is a brief white burst as the eyes open.
export function drawSixEyes(ctx, lm, w, h, pose, strength, flash = 0) {
  const r = pose.faceW * 0.06;
  ctx.save();
  for (const i of IRIS) {
    const x = lm[i].x * w, y = lm[i].y * h;
    ctx.globalAlpha = GAZE_ALPHA * strength;
    ctx.fillStyle = GAZE_COLOR;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    if (flash > 0) {
      ctx.globalAlpha = flash;
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(x, y, r * (1 + 2.5 * flash), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}
