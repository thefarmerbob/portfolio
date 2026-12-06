// Claude Vision in the browser. The desktop app had two windows: a see-through overlay over the whole
// screen (gaze dot, answer bubble, camera corner) and a setup window (calibration, recording signs, the
// Gojo / Infinite Void look). Here both live on one page, over a view of whatever you're looking at.
import { createTracker, createSegmenter, startCamera } from './tracker.js';
import { Domain } from './domain.js';
import { gazeFeatures, fitGaze, predictGaze, Smoother, clampToScreen, FeatureWindow, cleanSamples, isValidModel } from './gaze.js';
import { extractFrame } from './features.js';
import { closestCommand, confidence, GestureTrigger, shapeDistance, medoid } from './gesture.js';
import { GESTURE_THRESHOLD, GAZE_COLOR, GAZE_ALPHA } from './config.js';
import { SentenceBuffer, guessLanguage, speakable } from './speech.js';
import { gojoPose, drawGojo, drawSixEyes } from './gojo.js';
import { drawSkeleton } from './draw.js';
import { commandPreview } from './handPreview.js';
import { View } from './view.js';

const $ = (id) => document.getElementById(id);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const loadImage = (src) => new Promise((resolve, reject) => Object.assign(new Image(), { onload: (e) => resolve(e.target), onerror: reject, src }));
const ASSETS = new URL('../assets/', import.meta.url).href;
const API = new URL('../api/ask', import.meta.url).href;

// --- Saved in this browser only ---------------------------------------------------------------

const store = {
  get(key, fallback = null) {
    try {
      const v = localStorage.getItem(`claude-vision.${key}`);
      return v === null ? fallback : JSON.parse(v);
    } catch {
      return fallback;
    }
  },
  set(key, value) {
    try { localStorage.setItem(`claude-vision.${key}`, JSON.stringify(value)); } catch {}
  },
};

const settings = { mouseMode: false, speak: true, preview: true, ...store.get('settings', {}), paused: false };
const saveSettings = () => store.set('settings', { mouseMode: settings.mouseMode, speak: settings.speak, preview: settings.preview });

// { model, w, h }: the fit plus the page size it was made for.
function loadCalibration() {
  const c = store.get('calibration');
  return c && isValidModel(c.model) && c.w > 0 && c.h > 0 ? c : null;
}
let calibration = loadCalibration();

let commands = store.get('commands', []);
if (!Array.isArray(commands)) commands = [];
function saveCommands(next) {
  commands = next;
  store.set('commands', commands);
  renderSigns();
}

// --- Elements ------------------------------------------------------------------------------------

const video = $('video'), voidClip = $('void'), cam = $('cam'), cctx = cam.getContext('2d');
const screenCanvas = $('screen'), sctx = screenCanvas.getContext('2d');
const panel = $('panel'), status = $('status'), readout = $('readout'), message = $('message');
const caption = $('caption'), signs = $('signs');
const bubble = $('bubble'), answerEl = $('answer'), leftEl = $('left');

const view = new View($('view'), {
  onEnded: () => {
    flash('Sharing stopped · back to the sample page');
    renderMenu();
  },
});

function resizeScreen() {
  screenCanvas.width = Math.round(innerWidth * devicePixelRatio);
  screenCanvas.height = Math.round(innerHeight * devicePixelRatio);
  sctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
}
resizeScreen();

new ResizeObserver(() => {
  cam.width = Math.max(1, Math.round(cam.clientWidth * devicePixelRatio));
  cam.height = Math.max(1, Math.round(cam.clientHeight * devicePixelRatio));
}).observe(cam);

let flashTimer;
function flash(text, ms = 3000) {
  message.textContent = text;
  clearTimeout(flashTimer);
  flashTimer = setTimeout(() => message.textContent === text && (message.textContent = ''), ms);
}

// --- Big screen ⇄ mini screen ------------------------------------------------------------------

const CORNER = { w: 240, h: 135, margin: 16, readout: 20 };
let panelOpen = true;   // false = shrunk into the camera corner
let cameraOn = false;
let morphTimer;

// The setup window keeps a 16:9 camera between fixed bars, like the desktop window did.
function bigRect() {
  const w = Math.max(300, Math.min(712, innerWidth - 32, ((innerHeight - 32 - 128) * 16) / 9 + 72));
  const h = ((w - 72) * 9) / 16 + 128;
  return { x: (innerWidth - w) / 2, y: Math.max(16, (innerHeight - h) / 2), w, h };
}
const cornerRect = () => ({
  x: innerWidth - CORNER.margin - CORNER.w,
  y: innerHeight - CORNER.margin - CORNER.readout - CORNER.h,
  w: CORNER.w,
  h: CORNER.h,
});

function placePanel(animate) {
  const r = panelOpen ? bigRect() : cornerRect();
  panel.classList.toggle('no-anim', !animate);
  Object.assign(panel.style, { left: `${r.x}px`, top: `${r.y}px`, width: `${r.w}px`, height: `${r.h}px` });
  if (!animate) {
    void panel.offsetWidth; // apply now, without the transition
    panel.classList.remove('no-anim');
  }
}
placePanel(false);

function updateCorner() {
  const hidden = !panelOpen && !settings.preview;
  panel.hidden = hidden;
  $('corner-tab').hidden = !hidden;
}

function collapse() {
  if (!panelOpen || !cameraOn || recording || calibrating) return;
  clearTimeout(morphTimer);
  panelOpen = false;
  panel.classList.add('collapsed'); // just the camera, edge to edge, while it glides into the corner
  domain.reset();
  placePanel(true);
  updateCorner();
}

function expand() {
  if (panelOpen) return;
  panelOpen = true;
  updateCorner();
  placePanel(true);
  clearTimeout(morphTimer);
  morphTimer = setTimeout(() => panel.classList.remove('collapsed'), 380); // right where you left off
}

addEventListener('resize', () => {
  resizeScreen();
  placePanel(false);
  if (bubble.style.display === 'block') placeBubble(bubblePoint);
});

// Clicking anywhere outside the big screen (or the menu) shrinks it away.
document.addEventListener('pointerdown', (e) => {
  if (calibrating) return;
  const inMenu = $('menu').contains(e.target) || $('menu-btn').contains(e.target);
  if (!inMenu && !$('menu').hidden) closeMenu();
  if (panelOpen && !panel.contains(e.target) && !inMenu && !bubble.contains(e.target)) collapse();
});
panel.addEventListener('click', (e) => {
  if (!panelOpen && !e.target.closest('#corner-actions')) expand();
});
$('hide-preview').onclick = (e) => {
  e.stopPropagation();
  settings.preview = false;
  saveSettings();
  updateCorner();
  renderMenu();
};
$('corner-tab').onclick = () => {
  settings.preview = true;
  saveSettings();
  updateCorner();
  renderMenu();
};

// --- ☰ menu (the desktop app's menu-bar icon) ---------------------------------------------------

function renderMenu() {
  for (const b of document.querySelectorAll('[data-setting]')) b.setAttribute('aria-checked', String(Boolean(settings[b.dataset.setting])));
  for (const b of document.querySelectorAll('[data-source]')) b.classList.toggle('on', b.dataset.source === view.mode);
  $('m-fullscreen').textContent = document.fullscreenElement ? 'Exit full screen' : 'Full screen';
  $('m-fullscreen').hidden = !document.documentElement.requestFullscreen;
}
function closeMenu() {
  $('menu').hidden = true;
  $('menu-btn').setAttribute('aria-expanded', 'false');
}
$('menu-btn').onclick = () => {
  const open = $('menu').hidden;
  renderMenu();
  $('menu').hidden = !open;
  $('menu-btn').setAttribute('aria-expanded', String(open));
};
for (const b of document.querySelectorAll('[data-setting]')) {
  b.onclick = () => {
    const key = b.dataset.setting;
    settings[key] = !settings[key];
    if (key !== 'paused') saveSettings();
    if (key === 'speak' && !settings.speak) stopSpeaking();
    if (key === 'preview') updateCorner();
    if (key === 'mouseMode') smoother.point = null;
    renderMenu();
  };
}
for (const b of document.querySelectorAll('[data-source]')) {
  b.onclick = async () => {
    closeMenu();
    const source = b.dataset.source;
    if (source === 'sample') view.useSample();
    if (source === 'image') $('file').click();
    if (source === 'screen') {
      if (!navigator.mediaDevices?.getDisplayMedia) return flash('This browser can’t share a window. Try Chrome or Edge on a computer.', 4000);
      try {
        await view.shareScreen();
        flash('Sharing · look at the window here and make a sign', 4000);
      } catch (err) {
        if (err.name !== 'NotAllowedError' && err.name !== 'AbortError') flash(`Couldn’t share: ${err.message}`, 4000);
      }
    }
    hideBubble();
    renderMenu();
  };
}
$('file').onchange = async () => {
  const file = $('file').files[0];
  $('file').value = '';
  if (file) await openImage(file);
};
async function openImage(file) {
  try {
    await view.openImage(file);
    hideBubble();
  } catch {
    flash('That file couldn’t be opened as an image');
  }
  renderMenu();
}
$('m-recalibrate').onclick = () => {
  closeMenu();
  if (!cameraOn) return expand(), flash('Start the camera first: Begin Domain Expansion');
  calibrate();
};
$('m-signs').onclick = () => {
  closeMenu();
  expand();
};
$('m-fullscreen').onclick = () => {
  closeMenu();
  if (document.fullscreenElement) document.exitFullscreen();
  else document.documentElement.requestFullscreen().catch(() => {});
};
document.addEventListener('fullscreenchange', renderMenu);
renderMenu();

// Drop an image anywhere to look at it.
addEventListener('dragover', (e) => {
  if (![...e.dataTransfer.items].some((i) => i.kind === 'file')) return;
  e.preventDefault();
  $('drop').hidden = false;
});
addEventListener('dragleave', (e) => !e.relatedTarget && ($('drop').hidden = true));
addEventListener('drop', (e) => {
  e.preventDefault();
  $('drop').hidden = true;
  const file = [...e.dataTransfer.files].find((f) => f.type.startsWith('image/'));
  if (file) openImage(file);
});

let cursorPoint = null;
addEventListener('pointermove', (e) => (cursorPoint = { x: e.clientX, y: e.clientY }));

// --- Setup steps ---------------------------------------------------------------------------------

const DROP_MS = 900;              // blindfold slide
const APPEAR_MS = 400;            // Gojo fades in
const FLY_MS = 1100;              // hair flies off
const FLASH_MS = 350;             // eyes flash white as the blindfold clears them
const RECORD_MS = 1000;
// 0 begin → 1 calibration → 2 pick a gesture → 3 record → 4 test it  (or 2 → 5 try your saved signs)
const CAPTIONS = { 0: 'Begin Domain Expansion', 1: '', 2: '', 3: '', 4: '', 5: '' };
const BACK = { 1: 0, 2: 1, 3: 2, 4: 2, 5: 2 };

let step = 0;
let testCommand = null; // sign being tested (step 4)
const domain = new Domain(voidClip); // Infinite Void behind you while a sign is held
let gojoAt = -Infinity, flyAt = null; // Gojo appears at calibration, hair flies off once a gesture is picked

let dropFrom = 0, dropTo = 0, dropStart = 0; // blindfold: 0 = over the eyes, 1 = pulled down
const dropAt = (now) => dropFrom + (dropTo - dropFrom) * Math.min(1, (now - dropStart) / DROP_MS);
function setDrop(to) {
  const now = performance.now();
  dropFrom = dropAt(now);
  dropTo = to;
  dropStart = now;
}

function go(n) {
  const from = step, now = performance.now();
  step = n;
  for (const s of document.querySelectorAll('.step')) s.classList.toggle('active', Number(s.dataset.step) === n);
  caption.textContent = CAPTIONS[n];
  caption.classList.toggle('action', n === 0);
  $('nav-back').hidden = n === 0;
  signs.hidden = n !== 5;
  domain.reset();
  if (n === 1) {
    gojoAt = now;
    flyAt = null;
    dropFrom = dropTo = 0;
    $('recalibrate').disabled = false;
    $('keep').hidden = !calibration;
  }
  if (from === 2 && n >= 3) flyAt = now; // moving on from Gojo: hair flies off
  if (n === 3) $('prompt').focus();
}

// Briefly shows a message in the caption, then puts the step's own caption back.
async function flashCaption(text) {
  caption.textContent = text;
  await wait(2000);
  if (caption.textContent === text) caption.textContent = CAPTIONS[step];
}

caption.onclick = async () => {
  if (step !== 0) return;
  if (!cameraOn) {
    caption.disabled = true;
    const ok = await start();
    caption.disabled = false;
    if (!ok) return;
  }
  go(1);
};
$('keep').onclick = () => {
  setDrop(1);
  go(2);
};
$('create').onclick = () => go(3);
$('nav-back').onclick = () => go(BACK[step]);
addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && panelOpen && step > 0 && !recording && !calibrating && document.activeElement !== $('prompt')) go(BACK[step]);
});

$('recalibrate').onclick = async () => {
  $('recalibrate').disabled = true;
  setDrop(1);
  await wait(DROP_MS + 500);
  await calibrate();
  if (step !== 1) return;
  if (calibration) return go(2);
  // Cancelled before there was any calibration: stay here and let them try again.
  setDrop(0);
  $('recalibrate').disabled = false;
};

function test(command) {
  testCommand = command;
  $('hint').textContent = `Claude will: ${command.prompt}`;
  go(4);
}

// --- Saved signs -----------------------------------------------------------------------------------

$('saved').onclick = () => go(5);
const trying = () => step === 4 || step === 5; // a sign can open the domain

function setListHidden(hidden) {
  signs.classList.toggle('collapsed', hidden);
  $('toggle-list').textContent = hidden ? 'Show list' : 'Hide list';
  store.set('signsHidden', hidden);
}
$('toggle-list').onclick = () => setListHidden(!signs.classList.contains('collapsed'));
setListHidden(Boolean(store.get('signsHidden', false)));

// Line drawing of the recorded hand pose.
const POSE_PX = 44; // drawn at 2× the 22px icon
function poseThumb(command) {
  const canvas = Object.assign(document.createElement('canvas'), { width: POSE_PX, height: POSE_PX });
  const ctx = canvas.getContext('2d');
  for (const { hand, points } of commandPreview(command)) {
    drawSkeleton(ctx, points, { color: hand === 'right' ? '#fff' : '#888', w: POSE_PX, h: POSE_PX, lineWidth: 2.5, radius: 1.5 });
  }
  return canvas;
}

function renderSigns() {
  $('saved').textContent = `Saved signs (${commands.length})`;
  $('saved').hidden = !commands.length;
  if (!commands.length && step === 5) go(2);
  signs.replaceChildren(...commands.map((c) => {
    const li = document.createElement('li');
    li.dataset.id = c.id;
    const label = Object.assign(document.createElement('p'), { textContent: c.prompt, title: c.prompt });
    const del = Object.assign(document.createElement('button'), { className: 'del', textContent: '×', title: 'Delete' });
    // Two clicks to delete, so a stray click doesn't lose a sign.
    del.onclick = (e) => {
      e.stopPropagation();
      if (del.dataset.confirm) return saveCommands(commands.filter((x) => x.id !== c.id));
      del.dataset.confirm = '1';
      del.textContent = 'Sure?';
      setTimeout(() => {
        delete del.dataset.confirm;
        del.textContent = '×';
      }, 2500);
    };
    li.append(poseThumb(c), label, del);
    return li;
  }));
}
renderSigns();

// --- Recording a sign ------------------------------------------------------------------------------

let recording = null; // [{ hands }] while recording
const canRecord = () => Boolean($('prompt').value.trim());
$('prompt').addEventListener('input', () => ($('record').disabled = !canRecord()));
$('prompt').addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    if (!$('record').disabled) $('record').click();
  }
  if (e.key === 'Escape') $('prompt').blur();
});

$('record').onclick = async () => {
  const prompt = $('prompt').value.trim().slice(0, 500);
  if (!prompt) return $('prompt').focus();
  const buttons = [$('record'), $('nav-back')];
  buttons.forEach((b) => (b.disabled = true));
  try {
    for (const n of ['3', '2', '1']) {
      caption.textContent = `Make the sign… ${n}`;
      await wait(700);
    }
    caption.textContent = 'Recording — hold it';
    recording = [];
    await wait(RECORD_MS);
    const frames = recording;
    recording = null;
    const hands = ['right', 'left'].filter((h) => frames.filter((f) => f.hands[h]).length >= frames.length / 2);
    const usable = frames.filter((f) => hands.every((h) => f.hands[h]));
    if (usable.length < 5 || !hands.length) {
      flashCaption('No hand seen — try again');
      return;
    }
    caption.textContent = '';
    const best = medoid(usable, (a, b) => shapeDistance(a.hands, b.hands, hands));
    const command = { id: crypto.randomUUID(), kind: 'ask', prompt, hands, shape: best.hands };
    saveCommands([...commands, command]);
    $('prompt').value = '';
    test(command);
  } finally {
    recording = null;
    buttons.forEach((b) => (b.disabled = false));
    $('record').disabled = !canRecord();
  }
};

// --- Camera and models -----------------------------------------------------------------------------

let tracker, segmenter, gojo;

async function start() {
  $('intro').hidden = true;
  status.textContent = 'Opening camera…';
  try {
    await startCamera(video, status);
  } catch (err) {
    status.textContent = err.name === 'NotAllowedError'
      ? 'The camera is blocked. Allow it for this site (the camera icon in the address bar), then press Begin again.'
      : err.name === 'NotFoundError' ? 'No camera found. Claude Vision needs a webcam.' : `Camera not available: ${err.message || err.name}`;
    return false;
  }
  status.textContent = 'Loading face and hand tracking…';
  try {
    [gojo, tracker, segmenter] = await Promise.all([
      Promise.all([loadImage(`${ASSETS}gojo-hair.png`), loadImage(`${ASSETS}gojo-blindfold.png`)]).then(([hair, band]) => ({ hair, band })),
      createTracker(),
      createSegmenter(),
    ]);
  } catch (err) {
    status.textContent = `Couldn’t load the tracking models: ${err.message || err}`;
    return false;
  }
  status.textContent = '';
  cameraOn = true;
  return true;
}

// Chrome pauses a hidden page's video; pick the camera back up when we're visible again.
document.addEventListener('visibilitychange', () => !document.hidden && video.paused && video.srcObject && video.play().catch(() => {}));

// --- Gaze and signs (the overlay) ------------------------------------------------------------------

const featureWindow = new FeatureWindow();
const smoother = new Smoother();
const trigger = new GestureTrigger();
let features = null;          // latest gaze features (null = no face / eyes closed)
let collector = null;         // array while calibration is collecting samples
let calibDot = null;          // {x, y} dot shown during calibration
let calibrating = false;
let gazePoint = null;         // smoothed on-page gaze point
let frame = null, lastTime = -1;

// The fit maps to the page size it was calibrated at; stretch it if the window changed since.
function predict(averaged) {
  const p = predictGaze(calibration.model, averaged);
  return clampToScreen({ x: (p.x * innerWidth) / calibration.w, y: (p.y * innerHeight) / calibration.h }, innerWidth, innerHeight);
}
const sizeChanged = () => calibration && (Math.abs(innerWidth / calibration.w - 1) > 0.15 || Math.abs(innerHeight / calibration.h - 1) > 0.15);

function loop() {
  requestAnimationFrame(loop);
  const now = performance.now();
  view.tick();
  if (cameraOn && video.currentTime !== lastTime) {
    lastTime = video.currentTime;
    const firing = !panelOpen && !settings.paused && !calibrating && (calibration || settings.mouseMode);
    const setupHands = panelOpen && (recording !== null || trying());
    frame = tracker.detect(video, now, { hands: Boolean(firing || setupHands) });
    domain.segment(segmenter, video, now); // only runs while a sign is held
    features = gazeFeatures(frame.faceLandmarks, frame.matrix);
    if (collector && features) collector.push(features);
    const averaged = featureWindow.push(features);
    if (settings.mouseMode) gazePoint = cursorPoint;
    else if (calibration) gazePoint = smoother.push(averaged ? predict(averaged) : null);
    else gazePoint = null;
    const hands = extractFrame(frame, video.videoWidth / video.videoHeight);
    if (panelOpen) setupFrame(now, hands);
    else overlayFrame(now, hands, firing);
  }
  if (cameraOn) drawCam(now);
  drawScreen();
}
requestAnimationFrame(loop);

// Setup window: recording a sign, or trying signs (the void opens while one is held).
function setupFrame(now, hands) {
  if (recording) {
    if (hands && (hands.right || hands.left)) recording.push({ hands });
  } else if (trying()) {
    const best = closestCommand(hands, step === 4 ? [testCommand] : commands);
    const match = best && best.distance < GESTURE_THRESHOLD ? best.command : null;
    if (match) domain.hold(now);
    for (const li of signs.children) li.classList.toggle('live', li.dataset.id === match?.id);
  }
}

// Mini screen: quiet until a hand is close to a sign; then its instruction (green once it would fire).
function overlayFrame(now, hands, firing) {
  let text = '', color = '#fff';
  if (settings.paused) text = 'Paused';
  else if (!calibration && !settings.mouseMode) text = 'Not calibrated · ☰ → Recalibrate';
  else if (!commands.length) text = 'No signs yet · click here to make one';
  else if (!frame.faceLandmarks) text = 'Face not visible';
  else if (sizeChanged()) text = 'Window resized · recalibrate for best aim';
  if (firing && gazePoint && commands.length) {
    const best = closestCommand(hands, commands);
    const c = best ? confidence(best.distance) : 0;
    if (c >= 0.3) {
      text = best.command.prompt;
      color = c >= 0.5 ? '#22c55e' : '#fff';
    }
    const match = best && best.distance < GESTURE_THRESHOLD ? best.command : null;
    if (match) domain.hold(now);
    const r = trigger.update(match, now);
    if (r.fired) onFire(r.fired);
  }
  readout.textContent = text;
  readout.style.color = color;
}

// --- Drawing ---------------------------------------------------------------------------------------

const IRIS = [468, 473];

// Video pixels → canvas pixels: mirrored, whole frame.
function mirror() {
  const vw = video.videoWidth, vh = video.videoHeight;
  const k = Math.min(cam.width / vw, cam.height / vh);
  const sx = (vw - cam.width / k) / 2, sy = (vh - cam.height / k) / 2;
  cctx.setTransform(-k, 0, 0, k, cam.width + sx * k, -sy * k);
}

function drawCam(now) {
  if (!video.videoWidth) return;
  const vw = video.videoWidth, vh = video.videoHeight;
  cctx.setTransform(1, 0, 0, 1, 0, 0);
  cctx.fillStyle = '#111';
  cctx.fillRect(0, 0, cam.width, cam.height);
  mirror();
  cctx.drawImage(video, 0, 0, vw, vh);
  const lm = frame?.faceLandmarks;

  // Infinite Void replaces the background while a sign is held.
  domain.tick(now);
  domain.draw(cctx, video, mirror);
  if (!lm) return;
  const pose = gojoPose(lm, vw, vh);

  if (panel.classList.contains('collapsed')) {
    // Camera corner: Gojo's hair stays on (blindfold off), eyes cyan like the gaze dot.
    drawGojo(cctx, gojo, pose, 1);
    cctx.fillStyle = GAZE_COLOR;
    for (const i of IRIS) {
      cctx.beginPath();
      cctx.arc(lm[i].x * vw, lm[i].y * vh, vw / 160, 0, Math.PI * 2);
      cctx.fill();
    }
    return;
  }

  const fly = flyAt === null ? 0 : Math.min(1, (now - flyAt) / FLY_MS);
  if (step === 1 || step === 2 || (flyAt !== null && fly < 1)) {
    const drop = dropAt(now);
    drawGojo(cctx, gojo, pose, drop, { alpha: Math.min(1, (now - gojoAt) / APPEAR_MS), fly });
    const eyes = Math.min(1, Math.max(0, (drop - 0.3) / 0.2)) * (1 - Math.min(1, fly * 2.5));
    const since = now - (dropStart + DROP_MS * 0.3); // eyes clear once the blindfold is 30% down
    const flashOn = dropTo === 1 && since >= 0 ? Math.max(0, 1 - since / FLASH_MS) : 0;
    if (eyes > 0) drawSixEyes(cctx, lm, vw, vh, pose, eyes, flashOn);
  }
}

function drawScreen() {
  sctx.clearRect(0, 0, innerWidth, innerHeight);
  if (calibDot) {
    sctx.fillStyle = collector ? '#22c55e' : '#ef4444'; // red: look and click; green (smaller): hold your gaze
    sctx.beginPath();
    sctx.arc(calibDot.x, calibDot.y, collector ? 10 : 16, 0, Math.PI * 2);
    sctx.fill();
    return;
  }
  const p = gazePoint;
  if (!p || calibrating) return;
  sctx.globalAlpha = settings.paused ? 0.15 : settings.mouseMode || features ? GAZE_ALPHA : 0.2;
  sctx.fillStyle = GAZE_COLOR;
  sctx.beginPath();
  sctx.arc(p.x, p.y, 12, 0, Math.PI * 2);
  sctx.fill();
  sctx.globalAlpha = 1;
}

// --- Asking Claude ---------------------------------------------------------------------------------

let bubbleSign = null; // id of the sign whose answer is showing
let bubblePoint = null;
let askId = 0;

function onFire(command) {
  // The same sign again closes its answer.
  if (bubbleSign === command.id && bubble.style.display === 'block') return hideBubble();
  bubbleSign = command.id;
  ask(command, gazePoint);
}

const BUBBLE_GAP = 28;
function placeBubble(point) {
  if (!point) return;
  const { width, height } = bubble.getBoundingClientRect();
  const left = point.x + BUBBLE_GAP + width < innerWidth ? point.x + BUBBLE_GAP : Math.max(8, point.x - BUBBLE_GAP - width);
  const top = Math.min(Math.max(8, point.y - height / 2), innerHeight - height - 8);
  bubble.style.left = `${left}px`;
  bubble.style.top = `${top}px`;
}

function showBubble(point, answer) {
  bubblePoint = point;
  answerEl.textContent = answer;
  leftEl.textContent = '';
  bubble.classList.remove('error');
  bubble.style.display = 'block';
  placeBubble(point);
}

function hideBubble() {
  askId++; // drops an answer still streaming in
  stopSpeaking();
  bubble.style.display = 'none';
  bubbleSign = null;
}
bubble.addEventListener('click', hideBubble);

async function ask(command, point) {
  const id = ++askId;
  stopSpeaking();
  showBubble(point, 'Thinking…');
  let empty = true;
  const show = (text) => {
    if (empty) answerEl.textContent = '';
    empty = false;
    answerEl.textContent += text;
    placeBubble(point);
  };
  try {
    const shot = view.capture(point);
    const res = await fetch(API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt: command.prompt, ...shot }),
    });
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      throw new Error(body.error || `the server said ${res.status}`);
    }
    const left = res.headers.get('X-Questions-Left');
    // Newline-separated JSON: {"text"} pieces of the answer, or {"error"}.
    const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
    let buf = '';
    for (;;) {
      const { value, done } = await reader.read();
      if (id !== askId) return reader.cancel();
      if (done) break;
      buf += value;
      const lines = buf.split('\n');
      buf = lines.pop();
      for (const line of lines) {
        if (!line.trim()) continue;
        const msg = JSON.parse(line);
        if (msg.error) throw new Error(msg.error);
        if (msg.text) {
          show(msg.text);
          speak(sentences.push(msg.text));
        }
      }
    }
    speak(sentences.flush());
    if (left !== null) leftEl.textContent = `${left} question${left === '1' ? '' : 's'} left today`;
    placeBubble(point);
  } catch (err) {
    if (id !== askId) return;
    stopSpeaking();
    bubble.classList.add('error');
    answerEl.textContent = `Claude error: ${err.message}`;
    placeBubble(point);
  }
}

// --- Reading answers aloud (the browser's own voices, nothing sent anywhere) ------------------------

const sentences = new SentenceBuffer();
const synth = 'speechSynthesis' in window ? speechSynthesis : null;
let answerLang = null;

// Premium/Enhanced/Natural voices first, like the desktop app's pick of macOS voices.
function pickVoice(lang) {
  const own = (synth?.getVoices() ?? []).filter((v) => v.lang.toLowerCase().startsWith(lang));
  return own.find((v) => /premium/i.test(v.name)) ?? own.find((v) => /enhanced|natural/i.test(v.name))
    ?? own.find((v) => v.localService && v.default) ?? own.find((v) => v.localService) ?? own[0] ?? null;
}

function speak(list) {
  if (!settings.speak || !synth) return;
  for (const s of list) {
    const text = speakable(s);
    if (!text) continue;
    answerLang ??= guessLanguage(answerEl.textContent);
    const u = new SpeechSynthesisUtterance(text);
    const voice = pickVoice(answerLang);
    if (voice) u.voice = voice;
    u.lang = voice?.lang ?? answerLang;
    u.rate = 1.05;
    synth.speak(u);
  }
}

function stopSpeaking() {
  synth?.cancel();
  sentences.flush();
  answerLang = null;
}

// --- Calibration -----------------------------------------------------------------------------------

const CALIB_SPOTS = [0.1, 0.5, 0.9];
const VALIDATE_SPOTS = [0.25, 0.75];
const COLLECT_DELAY_MS = 300;  // skip the click and the eye settling on the dot
const COLLECT_MS = 1000;
const shuffle = (a) => a.map((v) => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map(([, v]) => v);
const grid = (spots) => spots.flatMap((fy) => spots.map((fx) => ({ x: fx * innerWidth, y: fy * innerHeight })));

class Cancelled extends Error {}
let cancelCalibration = null;
addEventListener('keydown', (e) => e.key === 'Escape' && cancelCalibration?.());

function waitForClickOnDot() {
  return new Promise((resolve, reject) => {
    const onDown = (e) => {
      if (Math.hypot(e.clientX - calibDot.x, e.clientY - calibDot.y) > 60) return;
      removeEventListener('pointerdown', onDown);
      cancelCalibration = null;
      resolve();
    };
    addEventListener('pointerdown', onDown);
    cancelCalibration = () => {
      removeEventListener('pointerdown', onDown);
      cancelCalibration = null;
      reject(new Cancelled());
    };
  });
}

// Shows each dot; you look at it and click it; collects gaze features for COLLECT_MS.
async function collectAt(dots) {
  const samples = [];
  try {
    for (const [i, dot] of dots.entries()) {
      calibDot = dot;
      await waitForClickOnDot();
      await wait(COLLECT_DELAY_MS);
      collector = [];
      await wait(COLLECT_MS);
      samples.push(...collector.map((f) => ({ features: f, x: dot.x, y: dot.y, dot: i })));
      collector = null;
    }
  } finally {
    calibDot = null;
    collector = null;
  }
  return samples;
}

async function calibrate() {
  if (calibrating || !cameraOn) return;
  hideBubble();
  closeMenu();
  calibrating = true;
  document.body.classList.add('calibrating');
  try {
    for (;;) {
      message.textContent = 'Look at the dot, click it, and keep looking while you move your head a little · Esc to cancel';
      let fitted;
      try {
        fitted = fitGaze(cleanSamples(await collectAt(shuffle(grid(CALIB_SPOTS)))));
      } catch (err) {
        if (err instanceof Cancelled) throw err;
        message.textContent = 'Couldn’t see your face — starting again';
        await wait(2500);
        continue;
      }
      message.textContent = 'Checking accuracy · look at each dot and click it';
      const check = await collectAt(shuffle(grid(VALIDATE_SPOTS)));
      const errors = check.map((s) => {
        const p = predictGaze(fitted, s.features);
        return Math.hypot(p.x - s.x, p.y - s.y);
      });
      const meanError = errors.length ? `${Math.round(errors.reduce((a, b) => a + b, 0) / errors.length)} px` : 'unknown (face not seen)';
      calibration = { model: fitted, w: innerWidth, h: innerHeight };
      store.set('calibration', calibration);
      smoother.point = null;
      flash(`Calibrated · off by about ${meanError}`);
      break;
    }
  } catch (err) {
    if (!(err instanceof Cancelled)) throw err;
    flash(calibration ? 'Cancelled · keeping your previous calibration' : 'Cancelled · recalibrate when you’re ready');
  } finally {
    calibrating = false;
    document.body.classList.remove('calibrating');
  }
}

go(0);

// ?test: lets an automated check fire a question without a real hand in front of the camera.
if (new URLSearchParams(location.search).has('test')) {
  window.claudeVisionTest = { ask: (prompt, point = { x: innerWidth / 2, y: innerHeight / 2 }) => ask({ id: 'test', prompt }, point) };
}
