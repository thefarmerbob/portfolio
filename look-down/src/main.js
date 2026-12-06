(function () {
  const STONES = window.STONES, ROOMS = window.ROOMS, FURTHER = window.FURTHER, CLOSING = window.CLOSING, Art = window.Art;
  const HALF = 4.2;               // half the street's width, meters
  const SPACING = 8.5, FIRST = 11; // where the stones fall along the street
  const END = FIRST + SPACING * (STONES.length - 1) + 15;
  const SPEED = 5, REACH = 1.7, DOOR_REACH = 1.75, STOP = .62; // nobody walks across a stone
  const CAM_BACK = 5.4, CAM_UP = 3.05;
  const STEP_LEN = 1.5, DOOR_W = 1.42, DOOR_H = 2.75;
  const SAVE_KEY = 'look-down-v3';
  const stillness = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const debug = location.search.includes('debug');
  const $ = (id) => document.getElementById(id);
  const rand = Art.makeRng(1996);
  const lerp = (a, b, t) => a + (b - a) * t;

  const frame = $('frame'), canvas = $('view');
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: debug }); }
  catch (e) { location.replace('read.html?nowebgl'); return; }
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false; // the rooms hold still, so draw shadows once on entry
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(58, 1, .3, 900);
  scene.fog = new THREE.Fog(0xd8dfd0, 55, 560);
  const maxAniso = renderer.capabilities.getMaxAnisotropy();

  function tex(canvasEl, repeatX, repeatY) {
    const t = new THREE.CanvasTexture(canvasEl);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = maxAniso;
    if (repeatX) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeatX, repeatY); }
    return t;
  }
  const decalMat = (map, extra) => new THREE.MeshBasicMaterial(Object.assign({
    map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2
  }, extra));
  const spriteOf = (map, h, aspect, cx, cy) => {
    const m = new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, alphaTest: .02 });
    const s = new THREE.Sprite(m);
    s.scale.set(h * aspect, h, 1); s.center.set(cx === undefined ? .5 : cx, cy === undefined ? 0 : cy);
    return s;
  };
  function flat(map, w, d, x, z, y, extra) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), decalMat(map, extra));
    m.rotation.x = -Math.PI / 2; m.position.set(x, y, z);
    scene.add(m);
    return m;
  }
  // Lights keep their color when the street goes dark.
  const glowing = (m) => { m.userData.lit = true; return m; };

  /* ---------- sound, all of it made here ---------- */

  const Sound = (function () {
    let ctx = null, master = null, wind = null, muted = false;
    try { muted = localStorage.getItem('look-down-mute') === '1'; } catch (e) {}
    function noise(seconds) {
      const b = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      return b;
    }
    function label() { $('sound').setAttribute('aria-pressed', muted ? 'true' : 'false'); }
    function start() {
      label();
      if (ctx) return;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      master = ctx.createGain(); master.gain.value = muted ? 0 : .9; master.connect(ctx.destination);
      const src = ctx.createBufferSource(); src.buffer = noise(4); src.loop = true;
      const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 420;
      wind = ctx.createGain(); wind.gain.value = .025;
      const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = .11; lg.gain.value = 140;
      lfo.connect(lg); lg.connect(f.frequency); lfo.start();
      src.connect(f); f.connect(wind); wind.connect(master); src.start();
    }
    function burst(freq, q, gain, time, type) {
      if (!ctx || muted) return;
      const s = ctx.createBufferSource(); s.buffer = noise(time + .05);
      const f = ctx.createBiquadFilter(); f.type = type || 'bandpass'; f.frequency.value = freq; f.Q.value = q;
      const g = ctx.createGain(), t = ctx.currentTime;
      g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(.0008, t + time);
      s.connect(f); f.connect(g); g.connect(master); s.start();
    }
    let side = 0;
    return {
      start,
      step() { side = 1 - side; burst(side ? 520 : 460, .9, .1, .1); burst(1900, 2.5, .02, .05); },
      chime() {
        if (!ctx || muted) return;
        [1180, 1772, 2361].forEach((fq, i) => {
          const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime;
          o.frequency.value = fq; o.type = 'sine';
          g.gain.setValueAtTime(.045 / (i + 1), t); g.gain.exponentialRampToValueAtTime(.0006, t + 1.5 - i * .3);
          o.connect(g); g.connect(master); o.start(); o.stop(t + 1.6);
        });
      },
      creak() {
        if (!ctx || muted) return;
        const o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain(), t = ctx.currentTime;
        o.type = 'sawtooth'; o.frequency.setValueAtTime(70, t); o.frequency.exponentialRampToValueAtTime(130, t + .75);
        f.type = 'bandpass'; f.frequency.value = 700; f.Q.value = 3;
        g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.05, t + .08); g.gain.exponentialRampToValueAtTime(.0005, t + .85);
        o.connect(f); f.connect(g); g.connect(master); o.start(); o.stop(t + .9);
      },
      toggle() {
        muted = !muted;
        try { localStorage.setItem('look-down-mute', muted ? '1' : '0'); } catch (e) {}
        if (master) master.gain.value = muted ? 0 : .9;
        label();
      }
    };
  })();

  /* ---------- the street ---------- */

  let buildings = [], stones = [], doors = [], fading = [], obstacles = [];
  let player, shadow, walkMaps, kneelMap, glintMap, bucketSprite, bucketSpill;
  const windowMats = [], lampGlows = [], candles = [];
  let skyCanvas, skyTex, skyDay, skyNight;

  function buildWorld() {
    skyDay = Art.sky(); skyNight = Art.skyDusk();
    skyCanvas = Art.mk(1024, 512); skyCanvas.getContext('2d').drawImage(skyDay, 0, 0);
    skyTex = tex(skyCanvas); scene.background = skyTex;

    const roadLen = END + 70;
    const road = new THREE.Mesh(new THREE.PlaneGeometry(HALF * 2 + 8, roadLen),
      new THREE.MeshBasicMaterial({ map: tex(Art.road(), (HALF * 2 + 8) / 4, roadLen / 4) }));
    road.rotation.x = -Math.PI / 2; road.position.set(0, 0, -roadLen / 2 + 34);
    scene.add(road);

    const shadeTex = tex(Art.wallShade());
    [-1, 1].forEach((side) => {
      const m = flat(shadeTex, roadLen, 2.7, side * (HALF - 1.3), -roadLen / 2 + 34, .006);
      m.rotation.z = side < 0 ? Math.PI / 2 : -Math.PI / 2;
    });

    const variants = Art.VARIANTS.map((v, n) => {
      const canvasEl = Art.facade(v);
      const glow = glowing(new THREE.MeshBasicMaterial({ map: tex(Art.windowGlow(v, 40 + n)), transparent: true, opacity: 0, depthWrite: false }));
      windowMats.push(glow);
      return Object.assign(v, {
        mat: new THREE.MeshBasicMaterial({ map: tex(canvasEl) }),
        geo: new THREE.BoxGeometry(6, v.h, v.w),
        glow, glowGeo: new THREE.PlaneGeometry(v.w, v.h)
      });
    });
    const sideMat = new THREE.MeshBasicMaterial({ map: tex(Art.plaster()), color: 0xbdb3a6 });
    const eaveFront = new THREE.MeshBasicMaterial({ map: tex(Art.eaveFront(), 3, 1) });
    const eaveUnder = new THREE.MeshBasicMaterial({ map: tex(Art.eaveUnder(), 8, 1) });

    [-1, 1].forEach((side) => {
      let z = 32, last = -1;
      while (z > -END - 10) {
        let i; do { i = Math.floor(rand() * variants.length); } while (i === last);
        last = i;
        const v = variants[i], setback = rand() * .3, x = side * (HALF + setback + 3);
        const street = v.mat.clone(); street.color.setScalar(side < 0 ? .93 : 1);
        const mats = [sideMat, sideMat, sideMat, sideMat, sideMat, sideMat];
        mats[side < 0 ? 0 : 1] = street;
        const b = new THREE.Mesh(v.geo, mats);
        b.position.set(x, v.h / 2, z - v.w / 2);
        scene.add(b);

        const lit = new THREE.Mesh(v.glowGeo, v.glow);
        lit.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;
        lit.position.set(side * (HALF + setback - .02), v.h / 2, z - v.w / 2);
        scene.add(lit);

        const eaveMats = [side < 0 ? eaveFront : eaveUnder, side < 0 ? eaveUnder : eaveFront, eaveUnder, eaveUnder, eaveFront, eaveFront];
        const eave = new THREE.Mesh(new THREE.BoxGeometry(1, .46, v.w + .06), eaveMats);
        eave.position.set(side * (HALF + setback - .4), v.h + .08, z - v.w / 2);
        scene.add(eave);

        const doorZ = side < 0 ? z - v.doorU * v.w : (z - v.w) + v.doorU * v.w;
        buildings.push({ side, zFront: z, zBack: z - v.w, doorZ, setback, used: false, v });
        z -= v.w;
      }
    });

    placeStones();
    placeDoors();
    placeFurniture();
    placeEnds();
  }

  function placeStones() {
    glintMap = tex(Art.glint());
    const sides = [1, -1, -1, 1, -1, 1, 1, -1, 1, -1];
    const roseMap = tex(Art.roseDecal());
    STONES.forEach((data, i) => {
      const target = -(FIRST + SPACING * i), side = sides[i % sides.length];
      const b = buildings.filter((h) => h.side === side && !h.used).sort((p, q) => Math.abs(p.doorZ - target) - Math.abs(q.doorZ - target))[0];
      b.used = true;
      const x = side * (HALF - .95 + b.setback * .5), z = b.doorZ + (data.door !== undefined ? (side > 0 ? 1.35 : -1.35) : 0);
      const mesh = flat(tex(Art.worldStone(data)), .78, .78, x, z, .014, { color: 0x8f8574 });
      const rose = flat(roseMap, .66, .66, x + (side > 0 ? -.64 : .64), z + .1, .018);
      rose.visible = false;
      const spark = new THREE.Sprite(glowing(new THREE.SpriteMaterial({ map: glintMap, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 })));
      spark.scale.set(.82, .82, 1); spark.position.set(x, .14, z);
      scene.add(spark);
      stones.push({ kind: 'stone', i, data, side, x, z, mesh, rose, spark, b, read: false, phase: rand() * 6.28 });
      obstacles.push({ x, z, r: STOP });
    });
  }

  function placeDoors() {
    const leafMaps = new Map();
    const lightMap = tex(Art.doorLight()), spillMap = tex(Art.spill()), chalkMap = tex(Art.chalkMark());
    const lightGeo = new THREE.PlaneGeometry(DOOR_W, DOOR_H), leafGeo = new THREE.PlaneGeometry(DOOR_W, DOOR_H);
    leafGeo.translate(DOOR_W / 2, 0, 0); // hinged on one edge

    ROOMS.forEach((data, i) => {
      const b = stones.find((s) => s.data.door === i).b; // the door of the house this stone belongs to
      const wall = b.side * (HALF + b.setback), base = b.side < 0 ? Math.PI / 2 : -Math.PI / 2;
      if (!leafMaps.has(b.v)) leafMaps.set(b.v, tex(Art.doorLeaf(b.v)));

      const light = new THREE.Mesh(lightGeo, glowing(new THREE.MeshBasicMaterial({ map: lightMap, transparent: true, alphaTest: .5 })));
      light.rotation.y = base; light.position.set(wall - b.side * .012, DOOR_H / 2, b.doorZ);
      scene.add(light);

      const hinge = new THREE.Group();
      hinge.position.set(wall - b.side * .025, DOOR_H / 2, b.doorZ + (b.side < 0 ? DOOR_W / 2 : -DOOR_W / 2));
      hinge.rotation.y = base;
      hinge.add(new THREE.Mesh(leafGeo, new THREE.MeshBasicMaterial({ map: leafMaps.get(b.v), transparent: true, alphaTest: .5, side: THREE.DoubleSide })));
      scene.add(hinge);

      const spillMesh = flat(spillMap, 4.2, 4.2, wall - b.side * 1.2, b.doorZ, .009, { opacity: 0 });
      glowing(spillMesh.material);
      flat(chalkMap, .55, .55, wall - b.side * .42, b.doorZ + (b.side < 0 ? 1.05 : -1.05), .012, { opacity: .85 });
      doors.push({ kind: 'door', i, data, side: b.side, x: wall, z: b.doorZ, hinge, base, spill: spillMesh, open: .08, target: .08, found: false, woken: false, phase: rand() * 6.28 });
    });
  }

  function placeFurniture() {
    const clear = (side, z, gap) => !stones.some((s) => (s.x > 0) === (side > 0) && Math.abs(s.z - z) < gap);
    const treeMaps = [101, 202, 303].map((s) => tex(Art.tree(s)));
    const potMaps = [[11, '#b9673f'], [22, '#a8532f'], [33, '#c88a4f']].map((p) => tex(Art.planter(p[0], p[1])));
    const lanternMap = tex(Art.lantern()), haloMap = tex(Art.spill());
    const blobMap = tex(Art.blob());

    buildings.forEach((b, idx) => {
      const edge = b.zBack;
      if (idx % 3 === 1 && clear(b.side, edge, 3)) {
        const h = 7 + rand() * 1.5, t = spriteOf(treeMaps[Math.floor(rand() * 3)], h, .8);
        const x = b.side * (HALF - 1.45);
        t.position.set(x, 0, edge);
        scene.add(t); fading.push(t);
        flat(blobMap, 3, 1.5, x, edge, .01);
        obstacles.push({ x, z: edge, r: .55 });
      } else if (clear(b.side, edge, 1.9)) {
        const h = 1.2 + rand() * .6, p = spriteOf(potMaps[Math.floor(rand() * 3)], h, 420 / 520);
        const x = b.side * (HALF - .42 + b.setback * .3);
        p.position.set(x, 0, edge);
        scene.add(p);
        flat(blobMap, 1.3, .7, x, edge, .01);
        obstacles.push({ x, z: edge, r: .42 });
      }
      if (rand() > .4) {
        const lz = b.doorZ + 1.55, lx = b.side * (HALF + b.setback - .34);
        const l = spriteOf(lanternMap, .92, 220 / 360, .5, .5);
        l.position.set(lx, 3.25, lz);
        scene.add(l);
        const halo = new THREE.Sprite(glowing(new THREE.SpriteMaterial({ map: haloMap, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 })));
        halo.scale.set(3.4, 3.4, 1); halo.position.set(lx, 3.1, lz);
        scene.add(halo); lampGlows.push(halo);
      }
    });

    const buntingMap = tex(Art.bunting());
    const mat = new THREE.MeshBasicMaterial({ map: buntingMap, transparent: true, depthWrite: false, side: THREE.DoubleSide, alphaTest: .02 });
    const geo = new THREE.PlaneGeometry(HALF * 2 + .3, 1.15);
    for (let z = -8; z > -END + 3; z -= 23) {
      const m = new THREE.Mesh(geo, mat); m.position.set(0, 6.3, z); scene.add(m);
    }
  }

  function placeEnds() {
    const endW = HALF * 2 + 14, endH = endW * 1740 / 1120;
    const end = new THREE.Mesh(new THREE.PlaneGeometry(endW, endH), new THREE.MeshBasicMaterial({ map: tex(Art.streetEnd()), transparent: true, alphaTest: .02 }));
    end.position.set(0, endH / 2, -END - 7);
    scene.add(end);
    const startCanvas = Art.startWall();
    const start = new THREE.Mesh(new THREE.PlaneGeometry(22, 11), new THREE.MeshBasicMaterial({ map: tex(startCanvas), side: THREE.DoubleSide }));
    start.rotation.y = Math.PI; start.position.set(0, 5.5, 26);
    scene.add(start);

    bucketSprite = spriteOf(tex(Art.bucket()), .95, 360 / 300);
    glowing(bucketSprite.material);
    bucketSprite.position.set(0, 0, -END + 8); bucketSprite.visible = false;
    scene.add(bucketSprite);
    bucketSpill = flat(tex(Art.spill()), 5.5, 5.5, 0, -END + 8, .009, { opacity: 0 });
    glowing(bucketSpill.material);
  }

  function buildFigure() {
    const n = 8;
    walkMaps = [...Array(n).keys()].map((i) => tex(Art.walkFrame(i / n * Math.PI * 2)));
    kneelMap = tex(Art.kneelFrame());
    player = spriteOf(walkMaps[0], 2.02, 320 / 512, .5, 22 / 512);
    glowing(player.material);
    scene.add(player);
    shadow = flat(tex(Art.blob()), 1.7, 1, 0, 0, .012);
  }

  /* ---------- memory ---------- */

  const load = () => { try { return JSON.parse(localStorage.getItem(SAVE_KEY)) || {}; } catch (e) { return {}; } };
  function save() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify({
        stones: stones.filter((s) => s.read).map((s) => s.i),
        doors: doors.filter((d) => d.found).map((d) => d.i),
        seen: G.seen, polished: G.polished
      }));
    } catch (e) { /* a private window keeps nothing, and the walk still works */ }
  }
  function forget() { try { localStorage.removeItem(SAVE_KEY); } catch (e) {} }

  function markRead(stone, quiet) {
    stone.read = true;
    stone.mesh.material.color.setHex(0xffffff);
    stone.rose.visible = true;
    stone.spark.visible = false;
    const li = $('slots').children[stone.i];
    li.classList.add('found');
    const b = li.firstChild;
    b.style.backgroundImage = stone.data.photo ? 'url(' + stone.data.photo.src + ')' : 'linear-gradient(135deg,#e6c063,#a97c2a)';
    b.setAttribute('aria-label', stone.data.name);
    b.title = stone.data.name;
    if (!quiet && stone.data.door !== undefined) {
      const d = doors[stone.data.door];
      if (!d.found && !d.woken) {
        d.woken = true; d.target = .24;
        G.pendingSay = 'The door beside this stone is open.';
      }
    }
  }
  function markFound(door) {
    door.found = true; door.woken = true;
    if (door.hinge) door.target = .9;
    $('pips').children[door.i].classList.add('open');
  }

  /* ---------- reading: a sheet beside the world ---------- */

  const G = { mode: 'intro', x: -.4, z: 2, heading: 1, theta: 0, thetaTarget: 0, stride: 0, moving: 0, tilt: 0, shift: 0,
              near: null, kneel: 0, cine: 0, duskT: 0, focus: null, endShown: false, dusk: 0, duskOn: false, polished: false,
              room: null, door: null, px: 0, pz: 0, yaw: 0, ex: null, exK: 0, seen: {} };
  const keys = {}; let touch = null, moved = false, sayTimer = 0;
  const rooms = {};

  function say(text, ms) {
    const t = $('toast');
    t.textContent = text; t.classList.add('on');
    clearTimeout(sayTimer); sayTimer = setTimeout(() => t.classList.remove('on'), ms || 6000);
  }

  const S = 680, P = 310, PX = (S - P) / 2;
  const settsCanvas = $('plate-setts'), stoneCanvas = $('plate-note'), roseCanvas = $('plate-rose');
  const para = (text, cls) => { const p = document.createElement('p'); p.textContent = text; if (cls) p.className = cls; return p; };
  const linkTo = (t, u) => Object.assign(document.createElement('a'), { textContent: t, href: u, target: '_blank', rel: 'noopener' });

  function fillPlate(data, wasRead) {
    [settsCanvas, stoneCanvas, roseCanvas].forEach((c) => c.getContext('2d').clearRect(0, 0, S, S));
    const photo = $('plate-photo'), credit = $('plate-credit'), has = !!data.photo;
    photo.hidden = !has; stoneCanvas.hidden = settsCanvas.hidden = has;
    credit.innerHTML = '';
    if (has) {
      photo.src = data.photo.src; photo.alt = 'Photograph of the brass stone for ' + data.name;
      credit.append('Photo: ', linkTo(data.photo.by, data.photo.page), ', ', linkTo(data.photo.license, data.photo.licenseUrl), ', cropped.');
    } else {
      Art.setts(settsCanvas.getContext('2d'), S, [PX, PX, P]);
      Art.stoneFace(stoneCanvas.getContext('2d'), PX, PX, P, data);
      credit.textContent = 'Drawing. No openly licensed photograph found.';
    }
    const face = has ? photo : stoneCanvas;
    Art.rose(roseCanvas.getContext('2d'), 66, 572, .58, -.32);
    face.style.transition = 'none';
    face.classList.toggle('aged', !wasRead);
    roseCanvas.classList.remove('on');
    void face.offsetWidth;
    face.style.transition = '';
    requestAnimationFrame(() => requestAnimationFrame(() => { face.classList.remove('aged'); roseCanvas.classList.add('on'); }));
  }

  function showSheet(o) {
    $('kicker').textContent = o.kicker;
    $('title').textContent = o.title;
    $('meta').textContent = o.meta || '';
    $('plate-wrap').hidden = !o.stone;
    if (o.stone) fillPlate(o.stone, o.wasRead);
    $('quote').hidden = !(o.en || o.de);
    $('q-en').textContent = o.en || o.de || '';
    $('q-de').textContent = o.en && o.de ? o.de : '';
    $('q-de').hidden = !(o.en && o.de);
    $('q-by').textContent = o.by || '';
    const body = $('read-body'); body.innerHTML = '';
    (o.body || []).forEach((t) => body.appendChild(para(t)));
    $('fact').hidden = !o.fact;
    $('fact-text').textContent = o.fact || '';
    const src = $('sources'); src.innerHTML = '';
    (o.links || []).forEach((l, n) => { if (n) src.append(' · '); src.appendChild(linkTo(l[0], l[1])); });
    const out = $('out');
    out.hidden = !o.out;
    if (o.out) { out.href = o.out[1]; out.textContent = o.out[0] + ' ↗'; }
    $('stand').innerHTML = o.close + ' <kbd class="keys">E</kbd>';
    $('sheet-scroll').scrollTop = 0;
    setTimeout(() => { if (G.mode !== 'read' && G.mode !== 'exhibit') return; $('sheet').classList.add('on'); frame.classList.add('sheet-on'); $('stand').focus({ preventScroll: true }); }, o.delay || 0);
    $('prompt').classList.remove('on');
  }

  function stoneSheet(stone, wasRead, delay) {
    const d = stone.data;
    showSheet({
      kicker: 'Stone ' + (stone.i + 1) + ' of ' + STONES.length, title: d.name, meta: 'Born ' + d.born + ' · ' + d.place,
      stone: d, wasRead, body: d.story, fact: d.fact, links: d.sources,
      close: 'Close', delay
    });
  }

  function openStone(stone) {
    G.mode = 'read'; G.focus = stone;
    const wasRead = stone.read;
    if (!wasRead) { markRead(stone); save(); Sound.chime(); }
    stoneSheet(stone, wasRead, stillness ? 0 : 480);
  }
  // Reading a stone again from the row at the bottom, wherever you are.
  function reopen(stone) {
    if (G.mode !== 'walk' && G.mode !== 'room') return;
    G.back2 = G.mode; G.mode = 'read';
    stoneSheet(stone, true, 0);
  }

  const allFound = () => stones.every((s) => s.read) && doors.every((d) => d.found);

  function closeCard() {
    $('sheet').classList.remove('on'); frame.classList.remove('sheet-on');
    if (G.ex) { G.ex = null; G.mode = 'room'; canvas.focus({ preventScroll: true }); afterExhibit(); return; }
    if (G.back2 === 'room') { G.back2 = null; G.mode = 'room'; return; }
    G.back2 = null;
    G.mode = 'walk'; G.focus = null;
    canvas.focus({ preventScroll: true });
    if (allFound() && !G.duskOn) { startDusk(false); return; }
    if (G.pendingSay) { say(G.pendingSay, 8000); G.pendingSay = null; }
  }

  /* ---------- the rooms ---------- */

  function fadeThen(fn) {
    G.mode = 'fading';
    $('prompt').classList.remove('on');
    $('fade').classList.add('on');
    setTimeout(() => { fn(); setTimeout(() => $('fade').classList.remove('on'), 90); }, stillness ? 60 : 440);
  }

  function enterRoom(door) {
    G.focus = door; G.door = door;
    if (door.hinge) door.target = 1.3;
    Sound.creak();
    G.mode = 'fading';
    $('prompt').classList.remove('on');
    setTimeout(() => fadeThen(() => {
      const room = rooms[door.data.id] || (rooms[door.data.id] = prepareRoom(door.data));
      const first = !door.found;
      if (first) { markFound(door); save(); }
      G.room = room; G.px = 0; G.pz = room.d / 2 - 1.15; G.yaw = 0; G.exK = 0; G.focus = null; G.kneel = 0;
      renderer.shadowMap.needsUpdate = true;
      $('roombar').classList.add('on'); frame.classList.add('in-room');
      $('room-name').textContent = door.data.name; $('room-where').textContent = door.data.where;
      updateRoomCount();
      camera.fov = frame.clientWidth < frame.clientHeight ? 84 : 68; camera.updateProjectionMatrix();
      G.mode = 'room';
      if (first) {
        G.back2 = 'room'; G.mode = 'read';
        showSheet({ kicker: door.data.date, title: door.data.name, meta: door.data.where, body: door.data.intro, close: 'Continue', delay: 500 });
      }
      if (!G.roomCoached) {
        G.roomCoached = true;
        const c = $('coach');
        c.innerHTML = matchMedia('(hover: none)').matches ? 'Hold to walk, hold at the edge to turn' : '<kbd>↑</kbd> <kbd>↓</kbd> walk &nbsp;<kbd>←</kbd> <kbd>→</kbd> turn &nbsp;<kbd>E</kbd> look';
        c.style.opacity = 1;
        c.classList.add('roomy');
        setTimeout(() => { c.style.opacity = 0; }, 8000);
      }
    }), stillness ? 0 : 420);
  }

  function prepareRoom(def) {
    const room = window.Rooms.build(def);
    const c = Art.mk(64, 64), mk = c.getContext('2d'); mk.fillStyle = 'rgba(30,22,14,.55)'; mk.beginPath(); mk.arc(32, 32, 26, 0, 7); mk.fill(); mk.strokeStyle = '#f0cf7a'; mk.lineWidth = 5; mk.beginPath(); mk.arc(32, 32, 20, 0, 7); mk.stroke(); mk.fillStyle = '#f0cf7a'; mk.beginPath(); mk.arc(32, 32, 8, 0, 7); mk.fill();
    const halo = tex(c);
    room.exhibits.forEach((e) => {
      e.seen = !!(G.seen[def.id] && G.seen[def.id].includes(e.key));
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: halo, transparent: true, depthWrite: false, depthTest: false, opacity: .9 }));
      sp.scale.set(.13, .13, 1); sp.position.copy(e.pos); sp.position.y += .2; room.scene.add(sp); e.halo = sp;
    });
    room.seen = room.exhibits.filter((e) => e.seen).length;
    room.flicker = room.flicker || [];
    return room;
  }

  function updateRoomCount() {
    const r = G.room; if (!r) return;
    $('room-count').textContent = r.seen + ' of ' + r.exhibits.length + ' viewed';
  }

  function openExhibit(e) {
    G.mode = 'exhibit'; G.ex = e;
    const dx = G.px - e.pos.x, dz = G.pz - e.pos.z, len = Math.hypot(dx, dz) || 1;
    G.exFrom = new THREE.Vector3(e.pos.x + dx / len * e.standOff, e.pos.y + .32, e.pos.z + dz / len * e.standOff);
    const d = e.data, r = G.room;
    if (!e.seen) {
      e.seen = true; r.seen++;
      (G.seen[r.def.id] = G.seen[r.def.id] || []).push(e.key);
      save(); Sound.chime();
    }
    updateRoomCount();
    showSheet({ kicker: r.def.name, title: d.title, body: d.body, links: d.also, out: [d.link[0], d.link[1]], close: 'Back', delay: stillness ? 0 : 280 });
  }
  function afterExhibit() {
    const r = G.room;
    if (r && r.seen === r.exhibits.length && !r.told) { r.told = true; say('All objects viewed. The exit is behind you.', 6000); }
  }

  function leaveRoom() {
    const door = G.door;
    fadeThen(() => {
      G.room = null; G.mode = 'walk'; G.focus = null; G.door = null;
      $('roombar').classList.remove('on'); frame.classList.remove('in-room');
      if (door && door.hinge) door.target = .9;
      resize();
      canvas.focus({ preventScroll: true });
      if (allFound() && !G.duskOn) startDusk(false);
    });
    Sound.creak();
  }

  /* ---------- after the tenth stone ---------- */

  function startDusk(instant) {
    G.duskOn = true;
    scene.traverse((o) => {
      const list = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
      list.forEach((m) => { if (!m.userData.lit && !m.userData.day) m.userData.day = m.color.clone(); });
    });
    const flame = tex(Art.candle());
    stones.forEach((s) => {
      const c = spriteOf(flame, .62, 96 / 160, .5, .02);
      glowing(c.material);
      c.material.opacity = 0;
      c.position.set(s.x + (s.side > 0 ? -.48 : .48), 0, s.z - .42);
      scene.add(c);
      candles.push({ sprite: c, phase: rand() * 6.28, h: .62, delay: instant ? 0 : rand() * 3.5 });
    });
    bucketSprite.visible = true;
    if (instant) G.dusk = .999;
    else say('All stones and rooms found. A cleaning bucket is at the end of the street.', 9000);
  }

  function applyDusk(dt, t) {
    if (!G.duskOn) return;
    const prev = G.dusk;
    G.dusk = Math.min(1, G.dusk + dt / (stillness ? .1 : 7));
    const k = G.dusk * G.dusk * (3 - 2 * G.dusk);
    if (G.dusk !== prev || !G.duskApplied) {
      G.duskApplied = G.dusk === 1;
      scene.traverse((o) => {
        const list = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
        list.forEach((m) => { if (m.userData.day) m.color.copy(m.userData.day).multiply(new THREE.Color(lerp(1, .36, k), lerp(1, .38, k), lerp(1, .62, k))); });
      });
      scene.fog.color.setRGB(lerp(.847, .22, k), lerp(.875, .22, k), lerp(.816, .4, k));
      const g = skyCanvas.getContext('2d');
      g.globalAlpha = 1; g.drawImage(skyDay, 0, 0); g.globalAlpha = k; g.drawImage(skyNight, 0, 0); g.globalAlpha = 1;
      skyTex.needsUpdate = true;
      windowMats.forEach((m) => { m.opacity = k; });
      lampGlows.forEach((m) => { m.material.opacity = k * .9; });
      bucketSpill.material.opacity = k * .8;
    }
    candles.forEach((c) => {
      const on = Math.min(1, Math.max(0, (G.duskT - c.delay) / 1.2));
      c.sprite.material.opacity = on;
      const flick = stillness ? 1 : 1 + Math.sin(t * 9 + c.phase) * .04 + Math.sin(t * 17 + c.phase * 2) * .025;
      const big = 1 + G.cine * 1.8;
      c.sprite.scale.set(c.h * .6 * flick * big, c.h * flick * big, 1);
    });
    G.duskT += dt;
  }

  /* ---------- polishing: the ten stones, by hand ---------- */

  const TILE = 170, GAP = 14;
  let COLS = 5, ROWS = 2, POL_W = 0, POL_H = 0;
  const polish = { tiles: [], ctx: null, base: null, done: 0, drawing: false };

  function tileAt(col, row) { return [20 + col * (TILE + GAP), 20 + row * (TILE + GAP)]; }

  function openPolish() {
    G.mode = 'polish';
    const base = $('polish-base'), top = $('polish-top');
    COLS = frame.clientWidth < 620 ? 3 : 5; ROWS = Math.ceil(stones.length / COLS);
    POL_W = COLS * TILE + (COLS - 1) * GAP + 40; POL_H = ROWS * TILE + (ROWS - 1) * GAP + 40;
    $('polish-wrap').style.aspectRatio = POL_W + ' / ' + POL_H;
    base.width = top.width = POL_W; base.height = top.height = POL_H;
    const bg = base.getContext('2d'); polish.ctx = top.getContext('2d');
    bg.fillStyle = '#1d1a18'; bg.fillRect(0, 0, POL_W, POL_H);
    polish.tiles = []; polish.done = 0;
    stones.forEach((s, i) => {
      const col = i % COLS, row = Math.floor(i / COLS), xy = tileAt(col, row);
      if (photoCache[i] && photoCache[i].complete && photoCache[i].naturalWidth) bg.drawImage(photoCache[i], xy[0], xy[1], TILE, TILE);
      else Art.stoneFace(bg, xy[0], xy[1], TILE, s.data);
      Art.tarnish(polish.ctx, xy[0], xy[1], TILE);
      polish.tiles.push({ x: xy[0], y: xy[1], cells: new Set(), done: false, i });
    });
    updatePolish();
    $('polish').classList.add('on');
    $('polish-done').disabled = true;
    $('polish-done').focus({ preventScroll: true });
  }

  function finishTile(t) {
    if (t.done) return;
    t.done = true; polish.done++;
    polish.ctx.save(); polish.ctx.globalCompositeOperation = 'source-over'; polish.ctx.clearRect(t.x - 2, t.y - 2, TILE + 4, TILE + 4); polish.ctx.restore();
    Sound.chime();
    updatePolish();
  }

  function updatePolish() {
    const n = polish.done, name = n ? stones[polish.tiles.filter((t) => t.done).slice(-1)[0].i].data.name : '';
    $('polish-status').textContent = n === stones.length ? 'All ten stones cleaned.' : n ? name + '. ' + (stones.length - n) + ' left.' : 'Rub each stone to clean it.';
    $('polish-done').disabled = n !== stones.length;
    if (n === stones.length) $('polish-done').focus({ preventScroll: true });
  }

  function rub(x1, y1) {
    // Fast swipes arrive as far-apart points, so fill in the line between them.
    const from = polish.last || [x1, y1], steps = Math.max(1, Math.ceil(Math.hypot(x1 - from[0], y1 - from[1]) / 12));
    polish.last = [x1, y1];
    const g = polish.ctx; g.save(); g.globalCompositeOperation = 'destination-out';
    for (let n = 1; n <= steps; n++) {
      const cx = from[0] + (x1 - from[0]) * n / steps, cy = from[1] + (y1 - from[1]) * n / steps;
      for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(cx + (Math.random() - .5) * 34, cy + (Math.random() - .5) * 34, 13 + Math.random() * 12, 0, 7); g.fill(); }
      polish.tiles.forEach((t) => {
        if (t.done || cx < t.x - 12 || cy < t.y - 12 || cx > t.x + TILE + 12 || cy > t.y + TILE + 12) return;
        const size = TILE / 6, a = Math.floor((cx - t.x) / size), b = Math.floor((cy - t.y) / size);
        for (let u = -1; u <= 1; u++) for (let v = -1; v <= 1; v++) if (a + u >= 0 && a + u < 6 && b + v >= 0 && b + v < 6) t.cells.add((a + u) + ',' + (b + v));
        if (t.cells.size >= 22) finishTile(t);
      });
    }
    g.restore();
  }
  const polishPoint = (e) => { const r = $('polish-top').getBoundingClientRect(); return [(e.clientX - r.left) * POL_W / r.width, (e.clientY - r.top) * POL_H / r.height]; };

  function finishPolish() {
    $('polish').classList.remove('on');
    G.polished = true; save();
    readNames();
  }

  // People read the names aloud at these ceremonies. So does the street.
  let namesTimer = 0;
  function readNames() {
    G.mode = 'names'; G.back = [G.x, G.z];
    G.x = 0; G.z = -END * .42;
    frame.classList.add('cine'); $('prompt').classList.remove('on');
    const nm = $('names-name'), pl = $('names-place');
    nm.textContent = pl.textContent = '';
    $('names').classList.add('on');
    const each = stillness ? 900 : 1900;
    let i = 0;
    const next = () => {
      if (i >= stones.length) { namesTimer = setTimeout(endNames, 700); return; }
      nm.style.opacity = pl.style.opacity = 0;
      namesTimer = setTimeout(() => {
        nm.textContent = stones[i].data.name; pl.textContent = stones[i].data.place;
        nm.style.opacity = pl.style.opacity = 1;
        i++;
        namesTimer = setTimeout(next, each);
      }, stillness ? 0 : 520);
    };
    namesTimer = setTimeout(next, 700);
  }
  function endNames() {
    clearTimeout(namesTimer);
    $('names').classList.remove('on'); frame.classList.remove('cine');
    if (G.back) { G.x = G.back[0]; G.z = G.back[1]; G.back = null; }
    renderClosing();
  }

  /* ---------- endings ---------- */

  function renderClosing() {
    const body = $('end-body'); body.innerHTML = '';
    $('end-title').textContent = CLOSING.title;
    CLOSING.body.forEach((t) => body.appendChild(para(t)));
    body.appendChild(para(CLOSING.go, 'go'));
    const list = (title, items) => {
      const h = document.createElement('h3'); h.textContent = title; body.appendChild(h);
      const ul = document.createElement('ul');
      items.forEach((it) => { const li = document.createElement('li'); li.appendChild(linkTo(it[0] + ' ↗', it[1])); if (it[2]) li.appendChild(Object.assign(document.createElement('small'), { textContent: it[2] })); ul.appendChild(li); });
      body.appendChild(ul);
    };
    list('Locating stones', CLOSING.links);
    list('Further reading', FURTHER.map((f) => [f[0], f[2], f[1]]));
    const box = $('end-actions'); box.innerHTML = '';
    const add = (label, fn, cls) => { const b = document.createElement('button'); b.className = 'btn' + (cls ? ' primary' : ''); b.textContent = label; b.onclick = fn; box.appendChild(b); return b; };
    const first = add('Return to the street', closeEnd, true);
    add('Start over', () => { forget(); location.reload(); });
    G.mode = 'end'; $('end').classList.add('on'); $('end').scrollTop = 0; first.focus({ preventScroll: true });
  }
  function closeEnd() { $('end').classList.remove('on'); G.mode = 'walk'; canvas.focus({ preventScroll: true }); }

  function turnAround() {
    G.heading *= -1; G.thetaTarget += Math.PI;
    hideCoach();
  }
  function hideCoach() { if (!moved) { moved = true; setTimeout(() => { $('coach').style.opacity = 0; }, 1800); } }

  function begin() {
    Sound.start();
    $('intro').classList.add('off'); frame.classList.remove('pre');
    $('coach').style.opacity = 1;
    G.mode = 'walk';
    canvas.tabIndex = -1; canvas.focus({ preventScroll: true });
  }

  function act(target) {
    if (target.kind === 'stone') openStone(target);
    else if (target.kind === 'door') enterRoom(target);
    else if (target.kind === 'exhibit') openExhibit(target.e);
    else if (target.kind === 'exit') leaveRoom();
    else openPolish();
  }

  /* ---------- input ---------- */

  const K = { up: ['ArrowUp', 'KeyW'], left: ['ArrowLeft', 'KeyA'], right: ['ArrowRight', 'KeyD'], down: ['ArrowDown', 'KeyS'] };
  const held = (list) => list.some((k) => keys[k]);
  addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const use = e.code === 'KeyE' || e.code === 'Enter' || e.code === 'Space';
    if (e.code === 'KeyM' && !e.repeat && G.mode !== 'intro') { Sound.toggle(); return; }
    if (G.mode === 'intro') { if (e.code === 'Enter' && !$('begin').disabled && document.activeElement !== $('begin')) begin(); return; }
    if (G.mode === 'read' || G.mode === 'exhibit') {
      if ((e.code === 'Escape' || e.code === 'KeyE') && $('sheet').classList.contains('on')) { e.preventDefault(); closeCard(); }
      return;
    }
    if (G.mode === 'end') { if (e.code === 'Escape') closeEnd(); return; }
    if (G.mode === 'names') { if (e.code === 'Escape' || e.code === 'KeyE' || e.code === 'Enter' || e.code === 'Space') endNames(); return; }
    if (G.mode === 'polish') {
      if (e.code === 'Escape') { $('polish').classList.remove('on'); G.mode = 'walk'; canvas.focus({ preventScroll: true }); return; }
      if (e.code === 'KeyE' && !e.repeat) { const t = polish.tiles.find((x) => !x.done); if (t) finishTile(t); }
      return;
    }
    if (G.mode === 'fading') return;
    if ([...K.up, ...K.down, ...K.left, ...K.right, 'Space'].includes(e.code)) e.preventDefault();
    if (G.mode === 'walk' && K.down.includes(e.code) && !e.repeat) turnAround();
    if (use && !e.repeat && G.near) { e.preventDefault(); act(G.near); return; }
    keys[e.code] = true;
  });
  addEventListener('keyup', (e) => { keys[e.code] = false; });
  addEventListener('blur', () => { for (const k in keys) keys[k] = false; touch = null; });

  canvas.addEventListener('pointerdown', (e) => { if (G.mode === 'walk' || G.mode === 'room') { touch = { x: e.clientX }; canvas.setPointerCapture(e.pointerId); } });
  canvas.addEventListener('pointermove', (e) => { if (touch) touch.x = e.clientX; });
  ['pointerup', 'pointercancel'].forEach((n) => canvas.addEventListener(n, () => { touch = null; }));
  $('begin').onclick = begin;
  $('stand').onclick = closeCard;
  $('prompt').onclick = () => { if (G.near && (G.mode === 'walk' || G.mode === 'room')) act(G.near); };
  $('turn').onclick = () => { if (G.mode === 'walk') turnAround(); };
  $('polish-done').onclick = finishPolish;
  $('names').onclick = endNames;
  $('sound').onclick = () => Sound.toggle();
  $('restart').onclick = () => { forget(); location.reload(); };

  const pt = $('polish-top');
  pt.addEventListener('pointerdown', (e) => { polish.drawing = true; polish.last = null; pt.setPointerCapture(e.pointerId); const p = polishPoint(e); rub(p[0], p[1]); });
  pt.addEventListener('pointermove', (e) => { if (polish.drawing) { const p = polishPoint(e); rub(p[0], p[1]); } });
  ['pointerup', 'pointercancel'].forEach((n) => pt.addEventListener(n, () => { polish.drawing = false; }));

  /* ---------- the walk ---------- */

  function promptText(n) {
    if (n.kind === 'stone') return 'read';
    if (n.kind === 'door') return 'enter: ' + n.data.date;
    if (n.kind === 'exhibit') return n.e.data.label;
    if (n.kind === 'exit') return 'exit';
    return 'clean the stones';
  }

  const projected = new THREE.Vector3();
  function hangPrompt(n, world) {
    const pr = $('prompt');
    if (!n) { pr.classList.remove('on'); return; }
    const word = promptText(n), touchy = matchMedia('(hover: none)').matches, html = touchy ? word[0].toUpperCase() + word.slice(1) : '<kbd>E</kbd> ' + word;
    if (pr.dataset.word !== html) { pr.innerHTML = html; pr.dataset.word = html; }
    projected.copy(world).project(camera);
    const W = frame.clientWidth, H = frame.clientHeight, bw = pr.offsetWidth, bh = pr.offsetHeight;
    const x = Math.max(8, Math.min(W - bw - 8, (projected.x * .5 + .5) * W - bw / 2));
    const y = Math.max(8, Math.min(H - bh - 66, (-projected.y * .5 + .5) * H - bh - 14));
    pr.style.transform = 'translate(' + Math.round(x) + 'px,' + Math.round(y) + 'px)';
    pr.classList.add('on');
  }

  const anchor = new THREE.Vector3();
  function walk(dt) {
    let f = held(K.up) ? 1 : 0, lat = (held(K.right) ? 1 : 0) - (held(K.left) ? 1 : 0);
    if (touch) {
      f = 1;
      const r = canvas.getBoundingClientRect(), d = (touch.x - (r.left + r.width / 2)) / (r.width * .32);
      lat = Math.abs(d) < .16 ? 0 : Math.max(-1, Math.min(1, d));
    }
    if (f || lat) hideCoach();
    const speed = SPEED * f, turning = Math.abs(G.theta - G.thetaTarget) > .35;
    const go = turning ? 0 : 1;
    G.z -= G.heading * speed * dt * go;
    G.x += G.heading * lat * SPEED * .72 * dt * go;
    G.x = Math.max(-(HALF - .5), Math.min(HALF - .5, G.x));
    G.z = Math.max(-END + 1, Math.min(8, G.z));
    obstacles.forEach((o) => {
      const dx = G.x - o.x, dz = G.z - o.z, d = Math.hypot(dx, dz);
      if (d < o.r && d > 1e-4) { G.x += dx / d * (o.r - d); G.z += dz / d * (o.r - d); }
    });
    const active = (f || lat) && go;
    if (active) {
      const was = Math.floor(G.stride / Math.PI);
      G.stride += dt * SPEED / STEP_LEN * Math.PI;
      if (Math.floor(G.stride / Math.PI) !== was) Sound.step();
    }
    G.moving = active ? 1 : 0;
    G.tilt += ((lat * .11 * (active ? 1 : 0)) - G.tilt) * Math.min(1, dt * 9);

    G.near = null;
    let best = Infinity;
    stones.forEach((s) => { const d = Math.hypot(s.x - G.x, s.z - G.z); if (d < REACH && d < best) { best = d; G.near = s; anchor.set(s.x, .15, s.z); } });
    doors.forEach((o) => {
      const d = Math.hypot(o.x - G.x, o.z - G.z); if (d < DOOR_REACH && d < best) { best = d; G.near = o; anchor.set(o.x, 2.2, o.z); }
    });
    if (bucketSprite.visible) { const d = Math.hypot(bucketSprite.position.x - G.x, bucketSprite.position.z - G.z); if (d < 2 && d < best) { best = d; G.near = { kind: 'bucket' }; anchor.set(bucketSprite.position.x, 1.1, bucketSprite.position.z); } }

    if (G.z < -END + 6 && G.heading > 0 && !G.duskOn) {
      if (!G.endShown) {
        G.endShown = true;
        const left = stones.filter((s) => !s.read).length, rooms2 = doors.filter((d) => !d.found).length, bits = [];
        if (left) bits.push(left + (left === 1 ? ' stone' : ' stones'));
        if (rooms2) bits.push(rooms2 + (rooms2 === 1 ? ' room' : ' rooms'));
        if (bits.length) say(bits.join(' and ') + ' not yet found.', 7000);
      }
    } else if (G.z > -END + 20) G.endShown = false;
  }

  function walkRoom(dt) {
    const r = G.room;
    let f = (held(K.up) ? 1 : 0) - (held(K.down) ? 1 : 0), turn = (held(K.right) ? 1 : 0) - (held(K.left) ? 1 : 0);
    if (touch) {
      const c = canvas.getBoundingClientRect(), d = (touch.x - (c.left + c.width / 2)) / (c.width * .5);
      turn = Math.abs(d) < .12 ? 0 : Math.max(-1, Math.min(1, d * 1.5));
      f = Math.abs(d) < .55 ? 1 : 0;
    }
    G.yaw += turn * 1.9 * dt;
    const sp = 2.7 * f * dt, nx = G.px + Math.sin(G.yaw) * sp, nz = G.pz - Math.cos(G.yaw) * sp, pad = .32;
    const free = (x, z) => Math.abs(x) < r.w / 2 - pad && Math.abs(z) < r.d / 2 - pad && !r.solids.some((b) => x > b[0] - pad && x < b[2] + pad && z > b[1] - pad && z < b[3] + pad);
    if (free(nx, G.pz)) G.px = nx;
    if (free(G.px, nz)) G.pz = nz;
    if (f) { G.stride += dt * 7; if (Math.floor(G.stride / Math.PI) !== G.lastStep) { G.lastStep = Math.floor(G.stride / Math.PI); Sound.step(); } }

    G.near = null; let best = 0.38;
    const fx = Math.sin(G.yaw), fz = -Math.cos(G.yaw);
    r.exhibits.forEach((e) => {
      const dx = e.pos.x - G.px, dz = e.pos.z - G.pz, d = Math.hypot(dx, dz);
      if (d > (e.reach || 2.4) || d < .001) return;
      const face = (dx * fx + dz * fz) / d, score = face - d * .12;
      if (face > .55 && score > best) { best = score; G.near = { kind: 'exhibit', e }; anchor.copy(e.pos).setY(e.pos.y + .36); }
    });
    if (G.pz > r.d / 2 - 1.7 && Math.abs(G.px) < 1.5 && Math.cos(G.yaw) < -.2) { G.near = { kind: 'exit' }; anchor.set(0, 2.1, r.d / 2 - .1); }
  }

  const camTo = new THREE.Vector3(), look = new THREE.Vector3();
  function animateRoom(dt, t) {
    const r = G.room;
    G.exK += ((G.ex ? 1 : 0) - G.exK) * Math.min(1, dt * 4.5);
    const k = G.exK * G.exK * (3 - 2 * G.exK), bob = (G.moving || held(K.up)) && !stillness ? Math.sin(G.stride * 2) * .012 : 0;
    camTo.set(G.px, 1.62 + bob, G.pz);
    look.set(G.px + Math.sin(G.yaw) * 4, 1.45, G.pz - Math.cos(G.yaw) * 4);
    if (G.ex && G.exFrom) G.exSaved = { from: G.exFrom.clone(), to: G.ex.pos.clone() };
    if (G.exSaved) { camTo.lerp(G.exSaved.from, k); look.lerp(G.exSaved.to, k); }
    camera.position.copy(camTo); camera.lookAt(look);
    if (r.tick) r.tick(stillness ? 9 : t);
    r.flicker.forEach((f) => { f.l.intensity = f.base * (stillness ? 1 : 1 + Math.sin(t * f.s) * .14 + Math.sin(t * f.s * 2.7 + 1) * .1); });
    r.exhibits.forEach((e) => {
      const near = G.near && G.near.e === e, pulse = stillness ? .7 : .5 + Math.sin(t * 2.2 + e.pos.x * 3) * .28;
      e.halo.visible = !e.seen && !G.ex;
      e.halo.material.opacity = near ? 1 : .55 + pulse * .45;
      const s = .1 + pulse * .04; e.halo.scale.set(s, s, 1);
    });
  }

  function animate(dt, t) {
    const target = G.mode === 'read' && G.focus ? 1 : G.focus && G.focus.kind === 'door' ? 1 : 0;
    G.kneel += (target - G.kneel) * Math.min(1, dt * 6);
    const atDoor = G.focus && G.focus.kind === 'door';
    if (G.kneel > .4 && !atDoor) player.material.map = kneelMap;
    else if (G.moving) player.material.map = walkMaps[Math.floor(G.stride / (Math.PI * 2) * 8 + 800) % 8];
    else player.material.map = walkMaps[0];

    player.material.rotation = -G.tilt;
    player.position.set(G.x, 0, G.z);
    shadow.position.set(G.x, .012, G.z);

    G.theta += (G.thetaTarget - G.theta) * Math.min(1, dt * (stillness ? 60 : 4.6));
    const sn = Math.sin(G.theta), cs = Math.cos(G.theta);
    const radius = CAM_BACK - 3.6 * Math.abs(sn);
    G.cine += ((G.mode === 'names' ? 1 : 0) - G.cine) * Math.min(1, dt * 1.1);
    const follow = G.x * .62;
    let cx = follow + sn * radius, cz = G.z + cs * radius, cy = CAM_UP;
    let lx = follow - sn * 7, lz = G.z - cs * 7, ly = 1.15;
    if (G.mode === 'intro' && !stillness) { cx += Math.sin(t * .22) * .9; cy += .9 + Math.sin(t * .17) * .2; ly += 1.6; }
    if (G.kneel > .002 && G.focus) {
      const k = G.kneel * G.kneel * (3 - 2 * G.kneel), s = G.focus;
      if (atDoor) {
        const tz = s.z + cs * 2.2;
        const tx = s.x - s.side * 2.8;
        cx += (tx - cx) * k; cz += (tz - cz) * k; cy += (1.9 - cy) * k;
        lx += (s.x - lx) * k; lz += (s.z - lz) * k; ly += (1.45 - ly) * k;
      } else {
        cx += (G.x * .9 + (s.x - G.x) * .2 - cx) * k; cz += (G.z + cs * 3.1 - cz) * k; cy += (2.05 - cy) * k;
        lx += (s.x - lx) * k; lz += (s.z - lz) * k; ly += (.1 - ly) * k;
      }
    }
    if (G.cine > .001) {
      const k = G.cine * G.cine * (3 - 2 * G.cine);
      cx += (0 - cx) * k; cy += (8 - cy) * k; cz += (G.z + 6 - cz) * k;
      lx += (0 - lx) * k; ly += (.4 - ly) * k; lz += (G.z - 42 - lz) * k;
    }
    if (G.moving && !stillness) cy += Math.sin(G.stride * 2) * .018;
    camera.position.set(cx, cy, cz);
    camera.lookAt(lx, ly, lz);

    stones.forEach((s) => {
      if (s.read) return;
      const dist = Math.hypot(s.x - G.x, s.z - G.z);
      if (stillness) { s.spark.material.opacity = dist < 40 ? .7 : 0; return; }
      const wave = Math.pow(Math.max(0, Math.sin(t * 1.15 + s.phase)), 22);
      s.spark.material.opacity = (dist < 46 ? 1 : 0) * Math.min(1, wave * 1.3);
      const sc = .62 + wave * .55; s.spark.scale.set(sc, sc, 1);
    });

    doors.forEach((d) => {
      if (d.hinge) { d.open += (d.target - d.open) * Math.min(1, dt * 3.2); d.hinge.rotation.y = d.base - d.open; }
      const pulse = stillness ? .6 : .55 + Math.sin(t * 1.6 + d.phase) * .22;
      if (d.found) { d.spill.material.opacity = .4; return; }
      const dist = Math.hypot(d.z - G.z, d.x - G.x);
      const close = Math.max(0, 1 - dist / (d.woken ? 34 : 11));
      d.spill.material.opacity = Math.min(1, (d.woken ? 1.6 : .45) * Math.min(1, close * (d.woken ? 1.5 : 1)) * pulse);
    });

    fading.forEach((f) => {
      const dz = Math.abs(f.position.z - camera.position.z), dx = Math.abs(f.position.x - camera.position.x);
      const near = dz < 5.5 && dx < 3.4 ? Math.max(0, (dz - 1.2) / 4.3) : 1;
      f.material.opacity += (Math.max(.08, near) - f.material.opacity) * .2;
    });
  }

  // With a sheet open, the subject slides into the part of the screen left over.
  function applyShift(dt) {
    const on = $('sheet').classList.contains('on') ? 1 : 0;
    G.shift += (on - G.shift) * Math.min(1, dt * 6);
    const w = frame.clientWidth, h = frame.clientHeight, narrow = w <= 760;
    if (G.shift < .002) { if (camera.view && camera.view.enabled) camera.clearViewOffset(); return; }
    const sheetW = Math.min(470, w * .4);
    if (narrow) camera.setViewOffset(w, h, 0, h * .24 * G.shift, w, h);
    else camera.setViewOffset(w, h, (sheetW / 2) * G.shift, 0, w, h);
  }

  function resize() {
    const w = frame.clientWidth, h = frame.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = G.room ? (w < h ? 84 : 68) : (w < h ? 76 : 58);
    camera.updateProjectionMatrix();
  }
  addEventListener('resize', resize);

  let lastT = performance.now();
  function frameLoop(now) {
    const raw = (now - lastT) / 1000, dt = Math.min(.05, raw), t = now / 1000; lastT = now;
    if (G.room) {
      if (G.mode === 'room') { walkRoom(dt); } else { G.near = null; }
      animateRoom(dt, t);
      applyShift(dt);
      renderer.render(G.room.scene, camera);
    } else {
      if (G.mode === 'walk') walk(dt); else { G.moving = 0; G.tilt *= .85; G.near = null; }
      animate(dt, t);
      applyDusk(Math.min(raw, .25), t);
      applyShift(dt);
      renderer.render(scene, camera);
    }
    camera.updateMatrixWorld();
    if ((G.mode === 'walk' || G.mode === 'room') && G.near) hangPrompt(G.near, anchor); else if (G.mode === 'walk' || G.mode === 'room') hangPrompt(null);
    requestAnimationFrame(frameLoop);
  }

  const photoCache = [];
  function preloadPhotos() {
    STONES.forEach((d, i) => { if (d.photo) { const im = new Image(); im.src = d.photo.src; photoCache[i] = im; } });
  }

  function restore() {
    const s = load();
    let any = false;
    G.seen = s.seen || {};
    (s.stones || []).forEach((i) => { if (stones[i]) { markRead(stones[i], true); any = true; } });
    (s.doors || []).forEach((i) => { if (doors[i]) { if (doors[i].hinge) doors[i].open = .9; markFound(doors[i]); any = true; } });
    G.polished = !!s.polished;
    if (allFound()) startDusk(true);
    if (any) { $('begin').dataset.resume = '1'; $('restart').hidden = false; }
  }

  function boot() {
    $('grain').style.backgroundImage = 'url(' + Art.grain() + ')';
    STONES.forEach((d, i) => {
      const li = document.createElement('li'), b = document.createElement('button');
      b.setAttribute('aria-label', 'Stone ' + (i + 1) + ', not found yet');
      b.onclick = () => { if (stones[i].read) reopen(stones[i]); };
      li.appendChild(b); $('slots').appendChild(li);
    });
    ROOMS.forEach(() => { const d = document.createElement('div'); d.innerHTML = '<svg viewBox="0 0 16 24"><path class="door" d="M1.5 23V8a6.5 6.5 0 0 1 13 0v15z"/></svg>'; $('pips').appendChild(d); });
    buildWorld();
    buildFigure();
    resize();
    restore();
    preloadPhotos();
    if (debug) window.__street = { Sound, G, stones, doors, rooms, begin, openStone, enterRoom, leaveRoom, openExhibit, closeCard, openPolish, finishTile, polish, finishPolish, renderClosing, startDusk, readNames, END, scene, camera };
    const b = $('begin'); b.disabled = false; b.textContent = b.dataset.resume ? 'Continue' : 'Begin';
    b.focus({ preventScroll: true });
    requestAnimationFrame(frameLoop);
  }
  requestAnimationFrame(() => setTimeout(boot, 30));
})();
