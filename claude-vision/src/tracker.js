import { RIGHT_HAND_LABEL } from './config.js';

// Face landmark indices used as anchors: nose tip, left cheek edge, right cheek edge.
// Absolute, so the page works with or without a trailing slash in its URL.
const VENDOR = new URL('../vendor/', import.meta.url).href;

const NOSE = 1, FACE_LEFT = 234, FACE_RIGHT = 454;

export function pickHands(result) {
  const hands = { right: null, left: null };
  result.landmarks.forEach((lm, i) => {
    const side = result.handedness[i][0].categoryName === RIGHT_HAND_LABEL ? 'right' : 'left';
    if (!hands[side]) hands[side] = lm;
  });
  return hands;
}

export function faceAnchors(lm) {
  const xy = (p) => [p.x, p.y];
  return { nose: xy(lm[NOSE]), left: xy(lm[FACE_LEFT]), right: xy(lm[FACE_RIGHT]) };
}

// GPU when the browser allows it, otherwise the (slower) CPU path instead of failing outright.
async function create(Task, fileset, options) {
  try {
    return await Task.createFromOptions(fileset, { ...options, baseOptions: { ...options.baseOptions, delegate: 'GPU' } });
  } catch {
    return Task.createFromOptions(fileset, { ...options, baseOptions: { ...options.baseOptions, delegate: 'CPU' } });
  }
}

export async function createTracker() {
  // Dynamic import keeps this module loadable in Node tests.
  const { FilesetResolver, HandLandmarker, FaceLandmarker } = await import(VENDOR + 'vision_bundle.mjs');
  const fileset = await FilesetResolver.forVisionTasks(VENDOR + 'wasm');
  const opts = (model) => ({ baseOptions: { modelAssetPath: model }, runningMode: 'VIDEO' });
  const hands = await create(HandLandmarker, fileset, { ...opts(VENDOR + 'hand_landmarker.task'), numHands: 2 });
  const face = await create(FaceLandmarker, fileset, {
    ...opts(VENDOR + 'face_landmarker.task'), numFaces: 1, outputFacialTransformationMatrixes: true,
  });
  return {
    // Skip a model when it isn't needed — each one costs a big share of the frame.
    detect(video, tMs, { face: wantFace = true, hands: wantHands = true } = {}) {
      const h = wantHands ? pickHands(hands.detectForVideo(video, tMs)) : { right: null, left: null };
      const r = wantFace ? face.detectForVideo(video, tMs) : null;
      const f = r?.faceLandmarks[0] ?? null;
      const matrix = r?.facialTransformationMatrixes?.[0]?.data ?? null;
      return { ...h, face: f ? faceAnchors(f) : null, faceLandmarks: f, matrix: matrix ? Array.from(matrix) : null };
    },
  };
}

// Starts the webcam into <video>; on failure shows the reason in statusEl and rethrows.
export async function startCamera(video, statusEl) {
  try {
    // 720p: the iris is only a few pixels wide, so more resolution means steadier landmarks.
    video.srcObject = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: 'user' } });
    await video.play();
  } catch (err) {
    statusEl.textContent = `Camera not available: ${err.name}`;
    throw err;
  }
}

// Person cut-out: confidence (0..1) per pixel that it's the user, for replacing the background.
export async function createSegmenter() {
  const { FilesetResolver, ImageSegmenter } = await import(VENDOR + 'vision_bundle.mjs');
  const fileset = await FilesetResolver.forVisionTasks(VENDOR + 'wasm');
  const seg = await create(ImageSegmenter, fileset, {
    baseOptions: { modelAssetPath: VENDOR + 'selfie_segmenter.tflite' },
    runningMode: 'VIDEO', outputConfidenceMasks: true, outputCategoryMask: false,
  });
  return {
    segment(video, tMs) {
      const r = seg.segmentForVideo(video, tMs);
      const m = r.confidenceMasks[0];
      const mask = { width: m.width, height: m.height, data: m.getAsFloat32Array().slice() };
      r.close();
      return mask;
    },
  };
}
