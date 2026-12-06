// Claude Vision in the browser. The desktop app had a see-through overlay over the whole screen and
// a setup window. Here the setup fills the page, and once you start, a floating window (Chrome's
// Document Picture-in-Picture) stays on top of every app with the camera, the readout and the
// answers. A one-time screen share lets a sign send Claude a picture of whatever you're looking at.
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
import { ScreenShare } from './screen.js';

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

const settings = { speak: store.get('speak', true), paused: false };

// { model, w, h }: the fit maps eye readings to screen pixels on a screen of w × h.
function loadCalibration() {
  const c = store.get('screen-calibration');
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

const video = $('video'), voidClip = $('void'), cam = $('cam');
const screenCanvas = $('screen'), sctx = screenCanvas.getContext('2d');
const status = $('status'), message = $('message'), caption = $('caption'), signs = $('signs');

function resizeScreen() {
  screenCanvas.width = Math.round(innerWidth * devicePixelRatio);
  screenCanvas.height = Math.round(innerHeight * devicePixelRatio);
  sctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
}
addEventListener('resize', resizeScreen);
resizeScreen();

let flashTimer;
function flash(text, ms = 3500) {
  message.textContent = text;
  clearTimeout(flashTimer);
  flashTimer = setTimeout(() => message.textContent === text && (message.textContent = ''), ms);
}

// Page pixels → pixels of the whole screen. Full screen: the same. Otherwise: where the page sits.
function pageOffset() {
  if (document.fullscreenElement) return { x: 0, y: 0 };
  return { x: screenX - (screen.availLeft ?? 0) + (outerWidth - innerWidth), y: screenY + (outerHeight - innerHeight) };
}

// --- ☰ menu ---------------------------------------------------------------------------------------

function renderMenu() {
  for (const b of document.querySelectorAll('[data-setting]')) b.setAttribute('aria-checked', String(Boolean(settings[b.dataset.setting])));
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
document.addEventListener('pointerdown', (e) => {
  if (!$('menu').hidden && !$('menu').contains(e.target) && !$('menu-btn').contains(e.target)) closeMenu();
});
for (const b of document.querySelectorAll('[data-setting]')) {
  b.onclick = () => {
    const key = b.dataset.setting;
    settings[key] = !settings[key];
    if (key === 'speak') {
      store.set('speak', settings.speak);
      if (!settings.speak) stopSpeaking();
    }
    renderMenu();
    renderFloating();
  };
}
$('m-recalibrate').onclick = () => {
  closeMenu();
  if (!cameraOn) return flash('Start the camera first: Begin Domain Expansion');
  if (step === 6) stopRunning();
  go(1);
  $('recalibrate').click();
};
$('m-fullscreen').onclick = () => {
  closeMenu();
  if (document.fullscreenElement) document.exitFullscreen();
  else document.documentElement.requestFullscreen().catch(() => {});
};
document.addEventListener('fullscreenchange', renderMenu);
renderMenu();

// --- Setup steps ---------------------------------------------------------------------------------

const DROP_MS = 900;              // blindfold slide
const APPEAR_MS = 400;            // Gojo fades in
const FLY_MS = 1100;              // hair flies off
const FLASH_MS = 350;             // eyes flash white as the blindfold clears them
const RECORD_MS = 1000;
// 0 begin → 1 calibration → 2 pick a gesture → 3 record → 4 test it (or 2 → 5 try your saved signs) → 6 running
const CAPTIONS = { 0: 'Begin Domain Expansion', 1: '', 2: '', 3: '', 4: '', 5: '', 6: '' };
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
  $('nav-back').hidden = n === 0 || n === 6;
  signs.hidden = n !== 5;
  $('running').hidden = n !== 6;
  domain.reset();
  if (n === 1) {
    gojoAt = now;
    flyAt = null;
    dropFrom = dropTo = 0;
    $('recalibrate').disabled = false;
    $('keep').hidden = !calibration;
  }
  if (n === 2) $('start').hidden = !commands.length;
  if (from === 2 && n >= 3 && n <= 5) flyAt = now; // moving on from Gojo: hair flies off
  if (n === 3) $('prompt').focus();
}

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
  if (e.key === 'Escape' && step > 0 && step < 6 && !recording && !calibrating && document.activeElement !== $('prompt')) go(BACK[step]);
});

// Calibration runs full screen so the dots span your whole screen, not just this tab.
$('recalibrate').onclick = async () => {
  $('recalibrate').disabled = true;
  const wentFull = !document.fullscreenElement && (await document.documentElement.requestFullscreen?.().then(() => true, () => false));
  setDrop(1);
  await wait(DROP_MS + 500);
  await calibrate();
  if (wentFull && document.fullscreenElement) document.exitFullscreen().catch(() => {});
  if (step !== 1) return;
  if (calibration) return go(2);
  setDrop(0); // cancelled before there was any calibration: stay here and let them try again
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
  $('start').hidden = !commands.length;
  if (!commands.length && step === 5) go(2);
  signs.replaceChildren(...commands.map((c) => {
    const li = document.createElement('li');
    li.dataset.id = c.id;
    const label = Object.assign(document.createElement('p'), { textContent: c.prompt, title: c.prompt });
    const del = Object.assign(document.createElement('button'), { className: 'del', textContent: '×', title: 'Delete' });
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

let tracker, segmenter, gojo, cameraOn = false;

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

// --- Running: screen share + floating window -------------------------------------------------------

const share = new ScreenShare({ onEnded: () => step === 6 && stopRunning('Screen sharing stopped') });
let pip = null; // the floating window, while open
let floating = null; // its elements

$('start').onclick = $('start-4').onclick = () => startRunning();
$('reopen').onclick = () => openFloating();
$('stop').onclick = () => stopRunning();

async function startRunning() {
  if (!('documentPictureInPicture' in window)) return flash('The floating window needs Chrome or Edge (version 116 or newer)', 5000);
  if (!navigator.mediaDevices?.getDisplayMedia) return flash('This browser can’t share the screen', 5000);
  if (!calibration) {
    flash('Calibrate first, so it knows where you’re looking');
    return go(1);
  }
  let surface;
  try {
    surface = await share.start();
  } catch (err) {
    if (err.name === 'NotAllowedError') flash('Claude Vision needs to see your screen to answer about it', 5000);
    else flash(`Couldn’t share the screen: ${err.message}`, 5000);
    return;
  }
  if (surface !== 'monitor') {
    share.stop();
    return flash('Pick “Entire screen”, so Claude can see whichever app you’re looking at', 6000);
  }
  go(6);
  await openFloating();
}

function stopRunning(note) {
  pip?.close();
  share.stop();
  hideAnswer();
  if (step === 6) go(2);
  if (note) flash(note);
}

const FLOAT_CSS = `
  * { box-sizing: border-box; }
  html, body { margin: 0; height: 100%; overflow: hidden; background: #000; color: #fff; font: 12px/1.4 system-ui, -apple-system, "Segoe UI", sans-serif; }
  #wrap { display: flex; flex-direction: column; height: 100%; }
  #view { position: relative; flex: 1; min-height: 0; }
  #cam { position: absolute; inset: 0; width: 100%; height: 100%; display: block; background: #111; }
  #answer { position: absolute; inset: 0; overflow: auto; padding: 10px 12px; background: rgba(0, 0, 0, .9); color: #f4f4f5; font-size: 14px; line-height: 1.45;
    white-space: pre-wrap; cursor: pointer; border-bottom: 1px solid #333; }
  #answer.error #text { color: #fca5a5; }
  #left { margin-top: 8px; color: #71717a; font-size: 11px; }
  #left:empty { display: none; }
  #bar { flex: none; display: flex; align-items: center; gap: 8px; height: 28px; padding: 0 6px; border-top: 1px solid #333; }
  #map { flex: none; width: 34px; height: 20px; border: 1px solid #555; }
  #readout { flex: 1; min-width: 0; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
  button { flex: none; font: inherit; font-size: 11px; color: #fff; background: #000; border: 1px solid #fff; border-radius: 0; padding: 1px 6px; cursor: pointer; }
  button:hover { background: #fff; color: #000; }
  video { display: none; }
  [hidden] { display: none !important; }
`;

async function openFloating() {
  if (pip) return pip.focus();
  try {
    pip = await documentPictureInPicture.requestWindow({ width: 360, height: 260 });
  } catch {
    // The share prompt can use up the click that's needed to open the window: ask for one more.
    flash('One more click: “Open the floating window”', 6000);
    return;
  }
  const doc = pip.document;
  doc.title = 'Claude Vision';
  doc.head.append(Object.assign(doc.createElement('style'), { textContent: FLOAT_CSS }));
  doc.body.innerHTML = `
    <div id="wrap">
      <div id="view"><canvas id="cam"></canvas><div id="answer" title="Click to close" hidden><div id="text"></div><div id="left"></div></div></div>
      <div id="bar"><canvas id="map" width="68" height="40" title="Where you’re looking on your screen"></canvas><span id="readout"></span><button id="pause"></button></div>
    </div>`;
  const q = (id) => doc.getElementById(id);
  floating = { cam: q('cam'), answer: q('answer'), text: q('text'), left: q('left'), map: q('map'), readout: q('readout'), pause: q('pause') };
  floating.answer.addEventListener('click', hideAnswer);
  floating.pause.onclick = () => {
    settings.paused = !settings.paused;
    renderFloating();
    renderMenu();
  };
  // The camera lives in the floating window while it's open: a visible window keeps it running
  // when this tab is in the background.
  doc.body.append(video, voidClip);
  video.play().catch(() => {});
  domain.reset();
  renderFloating();
  pip.addEventListener('pagehide', onFloatingClosed, { once: true });
  scheduled = false;
  schedule();
}

function onFloatingClosed() {
  $('stage').prepend(video, voidClip);
  video.play().catch(() => {});
  pip = null;
  floating = null;
  scheduled = false;
  schedule();
  if (step === 6 && share.active) flash('Floating window closed · open it again to carry on, or Stop', 5000);
}

function renderFloating() {
  if (floating) floating.pause.textContent = settings.paused ? 'Resume' : 'Pause';
}

// --- Gaze, signs and the main loop ------------------------------------------------------------------

const featureWindow = new FeatureWindow();
const smoother = new Smoother();
const trigger = new GestureTrigger();
let features = null;          // latest gaze features (null = no face / eyes closed)
let collector = null;         // array while calibration is collecting samples
let calibDot = null;          // {x, y} page position of the dot shown during calibration
let calibrating = false;
let gazePoint = null;         // smoothed gaze point, in screen pixels
let frame = null, lastTime = -1;

// The floating window keeps drawing while this tab is hidden, so it drives the loop when open.
let scheduled = false;
function schedule() {
  if (scheduled) return;
  scheduled = true;
  (pip ?? window).requestAnimationFrame(() => {
    scheduled = false;
    loop();
  });
}

function loop() {
  schedule();
  const now = performance.now();
  if (cameraOn && video.currentTime !== lastTime) {
    lastTime = video.currentTime;
    const running = step === 6 && pip && share.active;
    const firing = running && !settings.paused && !calibrating && calibration;
    frame = tracker.detect(video, now, { hands: Boolean(firing || recording !== null || trying()) });
    domain.segment(segmenter, video, now); // only runs while a sign is held
    features = gazeFeatures(frame.faceLandmarks, frame.matrix);
    if (collector && features) collector.push(features);
    const averaged = featureWindow.push(features);
    gazePoint = calibration ? smoother.push(averaged ? clampToScreen(predictGaze(calibration.model, averaged), calibration.w, calibration.h) : null) : null;
    const hands = extractFrame(frame, video.videoWidth / video.videoHeight);
    if (running) runFrame(now, hands, firing);
    else setupFrame(now, hands);
  }
  if (cameraOn) {
    if (floating) drawCorner(floating.cam, now);
    if (step !== 6 && !document.hidden) drawSetup(cam, now);
    if (floating) drawMap();
  }
  drawScreen();
}
schedule();

// Setup: recording a sign, or trying signs (the void opens while one is held).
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

// Running: quiet until a hand is close to a sign; then its instruction (green once it would fire).
function runFrame(now, hands, firing) {
  let text = '', color = '#fff';
  if (settings.paused) text = 'Paused';
  else if (!frame.faceLandmarks) text = 'Face not visible';
  else text = 'Watching';
  if (firing && gazePoint) {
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
  floating.readout.textContent = text;
  floating.readout.style.color = color;
}

// --- Drawing ---------------------------------------------------------------------------------------

const IRIS = [468, 473];

function fitCanvas(c) {
  const dpr = c.ownerDocument.defaultView?.devicePixelRatio ?? 1;
  const w = Math.max(1, Math.round(c.clientWidth * dpr)), h = Math.max(1, Math.round(c.clientHeight * dpr));
  if (c.width !== w || c.height !== h) Object.assign(c, { width: w, height: h });
}

// Draws the mirrored camera (and the void, while a sign is held) into ctx; returns the face pose.
function drawCamera(c, now) {
  fitCanvas(c);
  const ctx = c.getContext('2d');
  const vw = video.videoWidth, vh = video.videoHeight;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#111';
  ctx.fillRect(0, 0, c.width, c.height);
  if (!vw) return {};
  const k = Math.min(c.width / vw, c.height / vh);
  const sx = (vw - c.width / k) / 2, sy = (vh - c.height / k) / 2;
  const mirror = () => ctx.setTransform(-k, 0, 0, k, c.width + sx * k, -sy * k);
  mirror();
  ctx.drawImage(video, 0, 0, vw, vh);
  domain.tick(now);
  domain.draw(ctx, video, mirror);
  const lm = frame?.faceLandmarks;
  return { ctx, lm, vw, vh, pose: lm ? gojoPose(lm, vw, vh) : null };
}

// Floating window: Gojo's hair stays on (blindfold off), eyes cyan like the gaze dot.
function drawCorner(c, now) {
  const { ctx, lm, vw, vh, pose } = drawCamera(c, now);
  if (!pose) return;
  drawGojo(ctx, gojo, pose, 1);
  ctx.fillStyle = GAZE_COLOR;
  for (const i of IRIS) {
    ctx.beginPath();
    ctx.arc(lm[i].x * vw, lm[i].y * vh, vw / 160, 0, Math.PI * 2);
    ctx.fill();
  }
}

// Setup screen: the full Domain Expansion sequence.
function drawSetup(c, now) {
  const { ctx, lm, vw, vh, pose } = drawCamera(c, now);
  if (!pose) return;
  const fly = flyAt === null ? 0 : Math.min(1, (now - flyAt) / FLY_MS);
  if (step === 1 || step === 2 || (flyAt !== null && fly < 1)) {
    const drop = dropAt(now);
    drawGojo(ctx, gojo, pose, drop, { alpha: Math.min(1, (now - gojoAt) / APPEAR_MS), fly });
    const eyes = Math.min(1, Math.max(0, (drop - 0.3) / 0.2)) * (1 - Math.min(1, fly * 2.5));
    const since = now - (dropStart + DROP_MS * 0.3); // eyes clear once the blindfold is 30% down
    const flashOn = dropTo === 1 && since >= 0 ? Math.max(0, 1 - since / FLASH_MS) : 0;
    if (eyes > 0) drawSixEyes(ctx, lm, vw, vh, pose, eyes, flashOn);
  }
}

// Tiny map of your screen with a dot where you're looking (there's no dot over other apps).
function drawMap() {
  const c = floating.map, ctx = c.getContext('2d');
  ctx.clearRect(0, 0, c.width, c.height);
  if (!gazePoint || !calibration) return;
  ctx.globalAlpha = settings.paused ? 0.3 : features ? 1 : 0.35;
  ctx.fillStyle = GAZE_COLOR;
  ctx.beginPath();
  ctx.arc((gazePoint.x / calibration.w) * c.width, (gazePoint.y / calibration.h) * c.height, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
}

// On this page: calibration dots, and the gaze dot where it falls inside the page.
function drawScreen() {
  sctx.clearRect(0, 0, innerWidth, innerHeight);
  if (calibDot) {
    sctx.fillStyle = collector ? '#22c55e' : '#ef4444'; // red: look and click; green (smaller): hold your gaze
    sctx.beginPath();
    sctx.arc(calibDot.x, calibDot.y, collector ? 10 : 16, 0, Math.PI * 2);
    sctx.fill();
    return;
  }
  if (!gazePoint || calibrating || step === 0 || document.hidden) return;
  const o = pageOffset();
  sctx.globalAlpha = settings.paused ? 0.15 : features ? GAZE_ALPHA : 0.2;
  sctx.fillStyle = GAZE_COLOR;
  sctx.beginPath();
  sctx.arc(gazePoint.x - o.x, gazePoint.y - o.y, 12, 0, Math.PI * 2);
  sctx.fill();
  sctx.globalAlpha = 1;
}

// --- Asking Claude ---------------------------------------------------------------------------------

let answerSign = null; // id of the sign whose answer is showing
let askId = 0;

function onFire(command) {
  // The same sign again closes its answer.
  if (answerSign === command.id && floating && !floating.answer.hidden) return hideAnswer();
  answerSign = command.id;
  ask(command, gazePoint);
}

function showAnswer(text, { error = false } = {}) {
  if (!floating) return;
  floating.text.textContent = text;
  floating.left.textContent = '';
  floating.answer.classList.toggle('error', error);
  floating.answer.hidden = false;
}

function hideAnswer() {
  askId++; // drops an answer still streaming in
  stopSpeaking();
  answerSign = null;
  if (floating) floating.answer.hidden = true;
}

async function ask(command, point) {
  const id = ++askId;
  stopSpeaking();
  showAnswer('Thinking…');
  let empty = true;
  try {
    const shot = await share.capture(point, calibration);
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
        if (msg.text && floating) {
          if (empty) floating.text.textContent = '';
          empty = false;
          floating.text.textContent += msg.text;
          speak(sentences.push(msg.text));
        }
      }
    }
    speak(sentences.flush());
    if (left !== null && floating) floating.left.textContent = `${left} question${left === '1' ? '' : 's'} left today`;
  } catch (err) {
    if (id !== askId) return;
    stopSpeaking();
    showAnswer(`Claude error: ${err.message}`, { error: true });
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
    answerLang ??= guessLanguage(floating?.text.textContent ?? text);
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
// Samples are stored in screen pixels, so the fit works over every app.
async function collectAt(dots) {
  const samples = [];
  try {
    for (const [i, dot] of dots.entries()) {
      calibDot = dot;
      await waitForClickOnDot();
      await wait(COLLECT_DELAY_MS);
      collector = [];
      await wait(COLLECT_MS);
      const o = pageOffset();
      samples.push(...collector.map((f) => ({ features: f, x: dot.x + o.x, y: dot.y + o.y, dot: i })));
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
      calibration = { model: fitted, w: screen.width, h: screen.height };
      store.set('screen-calibration', calibration);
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

// ?test: lets an automated check run a question without a real hand in front of the camera.
if (new URLSearchParams(location.search).has('test')) {
  window.claudeVisionTest = { ask: (prompt, point = { x: 400, y: 300 }) => ask({ id: 'test', prompt }, point), go, share };
}
