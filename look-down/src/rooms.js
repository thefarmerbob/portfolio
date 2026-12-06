// The rooms behind the doors: real 3D, lit and shadowed, drawn in pencil and
// ink like the street. They are imagined; only the words in them are real.
window.Rooms = (function () {
  const A = window.Art, INK = 0x2a2320;
  const hand = '"Bradley Hand","Segoe Print","Noteworthy","Comic Sans MS",cursive';
  const serif = '"Newsreader","Iowan Old Style",Georgia,serif';
  const textures = {};

  function tex(c, rx, ry) {
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    if (rx) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); }
    return t;
  }
  function pencil(base, shade) {
    const key = base + shade;
    if (textures[key]) return textures[key];
    const c = A.mk(256, 256), g = c.getContext('2d');
    g.fillStyle = base; g.fillRect(0, 0, 256, 256);
    A.hatch(g, 0, 0, 256, 256, shade, { gap: 5, alpha: .3, len: 50 });
    A.hatch(g, 0, 0, 256, 256, '#fff6e0', { angle: .8, gap: 13, alpha: .18, width: 2, len: 40 });
    return (textures[key] = tex(c));
  }
  const lam = (base, shade, o) => new THREE.MeshLambertMaterial(Object.assign({ map: pencil(base, shade || '#2a2320') }, o));

  function wallpaper(base, stripe, shade) {
    const c = A.mk(512, 512), g = c.getContext('2d');
    g.fillStyle = base; g.fillRect(0, 0, 512, 512);
    for (let x = 0; x < 512; x += 64) { g.fillStyle = stripe; g.fillRect(x, 0, 28, 512); }
    A.hatch(g, 0, 0, 512, 512, shade, { gap: 6, alpha: .22, len: 70 });
    return c;
  }
  function planks(base, line) {
    const c = A.mk(512, 512), g = c.getContext('2d');
    g.fillStyle = base; g.fillRect(0, 0, 512, 512);
    A.hatch(g, 0, 0, 512, 512, line, { angle: .03, gap: 5, alpha: .4, len: 90 });
    for (let y = 0; y <= 512; y += 64) A.ink(g, [[0, y], [512, y]], { w: 2.4, c: line });
    for (let r = 0; r < 8; r++) A.ink(g, [[(r * 149) % 512, r * 64], [(r * 149) % 512, r * 64 + 64]], { w: 2, c: line });
    return c;
  }
  function checker(a, b) {
    const c = A.mk(512, 512), g = c.getContext('2d');
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.fillStyle = (x + y) % 2 ? a : b; g.fillRect(x * 64, y * 64, 64, 64); }
    A.hatch(g, 0, 0, 512, 512, '#2a2320', { gap: 6, alpha: .16, len: 60 });
    return c;
  }
  function textCanvas(w, h, bg, draw) {
    const c = A.mk(w, h), g = c.getContext('2d');
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    A.hatch(g, 0, 0, w, h, '#a8926a', { gap: 8, alpha: .14, len: 50 });
    draw(g, w, h);
    return c;
  }

  function kit(def) {
    const scene = new THREE.Scene();
    const ink = new THREE.LineBasicMaterial({ color: INK, transparent: true, opacity: .9 });
    const room = { def, scene, solids: [], exhibits: [], seen: 0, w: 8, d: 7, h: 3.3 };

    function block(w, h, d, x, y, z, m, o) {
      o = o || {};
      const geo = new THREE.BoxGeometry(w, h, d), mesh = new THREE.Mesh(geo, m);
      mesh.position.set(x, y, z);
      mesh.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0);
      mesh.castShadow = o.cast !== false; mesh.receiveShadow = true;
      if (o.ink !== false) mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo), ink));
      (o.to || scene).add(mesh);
      return mesh;
    }
    function cyl(r0, r1, h, x, y, z, m, o) {
      o = o || {};
      const geo = new THREE.CylinderGeometry(r0, r1, h, o.seg || 16), mesh = new THREE.Mesh(geo, m);
      mesh.position.set(x, y, z);
      mesh.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0);
      mesh.castShadow = o.cast !== false; mesh.receiveShadow = true;
      scene.add(mesh);
      return mesh;
    }
    function solid(x0, z0, x1, z1) { room.solids.push([Math.min(x0, x1), Math.min(z0, z1), Math.max(x0, x1), Math.max(z0, z1)]); }
    // A sheet of paper lying flat, or standing if o.up.
    function sheet(w, d, x, y, z, canvas, o) {
      o = o || {};
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshLambertMaterial({ map: tex(canvas), side: THREE.DoubleSide }));
      mesh.position.set(x, y, z);
      if (o.up) mesh.rotation.y = o.ry || 0; else { mesh.rotation.x = -Math.PI / 2; mesh.rotation.z = o.ry || 0; }
      mesh.receiveShadow = true;
      scene.add(mesh);
      return mesh;
    }
    function shell(w, d, h, paperTex, floorTex, wain, o) {
      o = o || {};
      room.w = w; room.d = d; room.h = h;
      const plane = (pw, ph, x, y, z, rx, ry, m) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(pw, ph), m); p.position.set(x, y, z); p.rotation.set(rx, ry, 0); p.receiveShadow = true; scene.add(p); return p; };
      const wall = new THREE.MeshLambertMaterial({ map: tex(paperTex, w / 1.6, h / 1.6) }), wall2 = new THREE.MeshLambertMaterial({ map: tex(paperTex, d / 1.6, h / 1.6) });
      const cutMat = new THREE.MeshLambertMaterial({ map: tex(paperTex, 1 / 1.6, 1 / 1.6) });
      // A wall with a real hole in it; c is the world position along the wall.
      const pierced = (len, list, x, z, ry) => {
        const sh = new THREE.Shape();
        sh.moveTo(-len / 2, 0); sh.lineTo(len / 2, 0); sh.lineTo(len / 2, h); sh.lineTo(-len / 2, h); sh.closePath();
        list.forEach((o2) => { const q = new THREE.Path(), l = o2.c - o2.w / 2, r = o2.c + o2.w / 2, b = o2.y - o2.h / 2, t = o2.y + o2.h / 2; q.moveTo(l, b); q.lineTo(l, t); q.lineTo(r, t); q.lineTo(r, b); q.closePath(); sh.holes.push(q); });
        const m = new THREE.Mesh(new THREE.ShapeGeometry(sh), cutMat); m.position.set(x, 0, z); m.rotation.y = ry; m.receiveShadow = true; scene.add(m);
      };
      const holes = o.holes || {};
      if (holes.n) pierced(w, holes.n, 0, -d / 2, 0); else plane(w, h, 0, h / 2, -d / 2, 0, 0, wall);
      plane(w, h, 0, h / 2, d / 2, 0, Math.PI, wall);
      plane(d, h, -w / 2, h / 2, 0, 0, Math.PI / 2, wall2);
      if (holes.e) pierced(d, holes.e, w / 2, 0, -Math.PI / 2); else plane(d, h, w / 2, h / 2, 0, 0, -Math.PI / 2, wall2);
      plane(w, d, 0, 0, 0, -Math.PI / 2, 0, new THREE.MeshLambertMaterial({ map: tex(floorTex, w / 3, d / 3) }));
      plane(w, d, 0, h, 0, Math.PI / 2, 0, lam(o.ceiling || '#efe6d2', o.ceilingShade || '#a5946f'));
      const wh = o.wainH === undefined ? .9 : o.wainH;
      if (wh) { const trim = lam(wain, '#2a2320'); [[w, wh, .05, 0, wh / 2, -d / 2 + .03], [w, wh, .05, 0, wh / 2, d / 2 - .03], [.05, wh, d, -w / 2 + .03, wh / 2, 0], [.05, wh, d, w / 2 - .03, wh / 2, 0]].forEach((b) => block(b[0], b[1], b[2], b[3], b[4], b[5], trim, { cast: false })); }
      // the way back to the street, at your back
      block(1.5, 2.5, .08, 0, 1.25, d / 2 - .06, lam(o.door || '#6a4a30', '#20130a'), { cast: false });
      block(.1, .1, .08, .55, 1.2, d / 2 - .12, lam('#d7b35a', '#6d4c10'), { cast: false });
    }
    function glow(x, y, z, color, power, dist, s) {
      const l = new THREE.PointLight(color, power, dist || 12, 1.7); l.position.set(x, y, z); scene.add(l);
      if (s) (room.flicker = room.flicker || []).push({ l, base: power, s });
      return l;
    }
    function tube(x, y, z, len) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(len, .05, .14), new THREE.MeshBasicMaterial({ color: 0xf2fbf4 }));
      m.position.set(x, y, z); scene.add(m);
    }
    // Each room brings its own weather: o = sky, ground, ambient, spot, spotColor, spotAt, spotTo, lamp
    function lights(lampX, lampZ, o) {
      o = o || {};
      scene.add(new THREE.HemisphereLight(o.sky || 0xf7ecdc, o.ground || 0x6a5e50, o.ambient === undefined ? 1.5 : o.ambient));
      const at = o.spotAt || [lampX, room.h - .55, lampZ], to = o.spotTo || [lampX, 0, lampZ];
      const spot = new THREE.SpotLight(o.spotColor || 0xfff0d8, o.spot === undefined ? 12 : o.spot, 26, o.cone || 1.25, .7, 1.2);
      spot.position.set(at[0], at[1], at[2]); spot.target.position.set(to[0], to[1], to[2]);
      spot.castShadow = true; spot.shadow.mapSize.set(1024, 1024); spot.shadow.camera.near = .2; spot.shadow.camera.far = 26; spot.shadow.bias = -.002;
      scene.add(spot, spot.target);
      if (o.lamp === false) return;
      cyl(.012, .012, .6, lampX, room.h - .3, lampZ, lam('#2a2320'), { cast: false });
      cyl(.09, .36, .28, lampX, room.h - .72, lampZ, lam(o.shade || '#c88f3a', '#6d4c10'), { cast: false });
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(.07, 10, 8), new THREE.MeshBasicMaterial({ color: o.lampOff ? 0x3a3a40 : 0xfff1c8 }));
      bulb.position.set(lampX, room.h - .85, lampZ); scene.add(bulb);
      if (!o.lampOff) scene.add((() => { const p = new THREE.PointLight(0xffe6c2, o.power === undefined ? 7 : o.power, 16, 1.6); p.position.set(lampX, room.h - .85, lampZ); return p; })());
    }
    function exhibit(key, x, y, z, standOff) {
      const data = def.exhibits[key];
      room.exhibits.push({ key, data, pos: new THREE.Vector3(x, y, z), standOff: standOff || 1.1, reach: Math.max(2.4, (standOff || 1.1) + 1.4), seen: false, halo: null });
    }
    return { room, scene, block, cyl, solid, sheet, shell, lights, exhibit, glow, tube };
  }

  // Casing, a deep reveal, glazing bars: the wall has thickness, and hides what is beside the opening.
  function openWindow(k, side, c, y, w, h, o) {
    o = o || {};
    const room = k.room, to = new THREE.Group(), depth = o.depth || .34, t = .09, m = lam(o.frame || '#ece0c6', '#6d5e49');
    if (side === 'n') to.position.set(c, y, -room.d / 2); else { to.position.set(room.w / 2, y, c); to.rotation.y = -Math.PI / 2; }
    k.scene.add(to);
    const box = (bw, bh, bd, x, by, z) => k.block(bw, bh, bd, x, by, z, m, { to, cast: false });
    box(w + t * 2, t, depth, 0, h / 2 + t / 2, -depth / 2 + .02); box(w + t * 2, t, depth, 0, -h / 2 - t / 2, -depth / 2 + .02);
    box(t, h, depth, -w / 2 - t / 2, 0, -depth / 2 + .02); box(t, h, depth, w / 2 + t / 2, 0, -depth / 2 + .02);
    if (o.sill !== false) box(w + .5, .05, .26, 0, -h / 2 - t - .02, .1);
    if (o.bars !== false) {
      box(.05, h, .05, 0, 0, -depth + .06); box(w, .05, .05, 0, h * .18, -depth + .06);
      const glass = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: o.tint || 0xd8e6ea, transparent: true, opacity: .1, depthWrite: false }));
      glass.position.z = -depth + .03; to.add(glass);
    }
    return to;
  }
  const flatBasic = (c) => new THREE.MeshBasicMaterial(c);
  function outPlane(k, w, h, x, y, z, rx, ry, mat) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.position.set(x, y, z); m.rotation.set(rx, ry, 0); k.scene.add(m); return m;
  }
  function outBox(parent, w, h, d, x, y, z, color, map) {
    const geo = new THREE.BoxGeometry(w, h, d), m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial(map ? { map } : { color }));
    m.position.set(x, y, z);
    m.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineBasicMaterial({ color: 0x15130f, transparent: true, opacity: .75 })));
    parent.add(m); return m;
  }
  function note(k, w, d, x, y, z, canvas, ry) { return k.sheet(w, d, x, y, z, canvas, { ry: ry || 0 }); }
  const paper = (w, h, draw, bg) => textCanvas(w, h, bg || '#f4ecd8', draw);
  const lines = (g, x, y, w, n, step) => { g.fillStyle = 'rgba(42,35,32,.55)'; for (let i = 0; i < n; i++) g.fillRect(x, y + i * step, w - (i * 37 % 70), 2.5); };

  /* ---------- 1. The Night of Broken Glass: blue dark, fire outside ---------- */
  function pharmacy(def) {
    const k = kit(def), { block, cyl, solid, sheet, shell, lights, exhibit, glow, scene, room } = k;
    shell(8.4, 7.4, 3.4, wallpaper('#c9c2a6', '#bbb394', '#4e5068'), planks('#6b5238', '#22160c'), '#3f5b58', { ceiling: '#b9b2a0', ceilingShade: '#3a3a52', holes: { e: [{ c: 1.5, y: 1.98, w: 3, h: 1.8 }] } });
    const W = room.w, D = room.d;
    lights(0, .6, { sky: 0x5a6fb0, ground: 0x2a1f22, ambient: 1.1, spot: 34, spotColor: 0xff8a3c, spotAt: [W / 2 - .15, 2.5, 1.5], spotTo: [-1.4, 0, -.9], cone: .95, lampOff: true, shade: '#54483a' });
    glow(W / 2 - .5, 1.7, 1.5, 0xff7a2e, 13, 13, 7);
    glow(-1.8, 2.5, -2, 0x5f7fd0, 2.4, 9);

    const wood = lam('#6a4a2c', '#1c1108'), dark = lam('#47301a', '#0e0704');
    const glassMats = ['#8a5a2b', '#3f6f8a', '#e9e2cf', '#5f7f58'].map((c) => new THREE.MeshLambertMaterial({ color: c, transparent: true, opacity: .9 }));
    const bottleGeo = new THREE.CylinderGeometry(.07, .08, .24, 10), neckGeo = new THREE.CylinderGeometry(.03, .05, .1, 8);
    let n = 0;
    function bottle(x, y, z, fallen) {
      const m = glassMats[n++ % glassMats.length], b = new THREE.Mesh(bottleGeo, m), t = new THREE.Mesh(neckGeo, m);
      b.position.set(x, y + .12, z); t.position.set(0, .17, 0); b.add(t);
      if (fallen) { b.position.y = y + .08; b.rotation.z = Math.PI / 2 + (n % 3) * .3; b.rotation.y = n * 1.3; }
      b.castShadow = true; scene.add(b);
    }
    // back shelves, looted in gaps
    for (let lv = 0; lv < 4; lv++) {
      const y = .75 + lv * .58;
      block(7.6, .05, .34, 0, y, -D / 2 + .22, wood, { rz: lv === 3 ? .03 : 0 });
      for (let i = 0; i < 26; i++) if ((i * 7 + lv * 5) % 3 === 0) bottle(-3.6 + i * .29, y + .03, -D / 2 + .22);
    }
    for (let i = 0; i < 5; i++) block(.07, 2.6, .34, -3.8 + i * 1.9, 1.75, -D / 2 + .22, dark, { rz: i === 1 ? .08 : 0 });
    solid(-W / 2, -D / 2, W / 2, -D / 2 + .5);
    // left wall hacked apart
    block(.34, .05, 2.6, -W / 2 + .22, 1.5, -.2, wood, { rz: .34 });
    block(.34, .05, 1.8, -W / 2 + .3, .75, -1.4, wood, { rz: -.5, rx: .1 });
    block(.06, 1.7, .34, -W / 2 + .3, .85, 1.1, dark, { rz: .3 });
    block(.9, .05, .24, -W / 2 + 1.1, .03, .2, wood, { ry: .7 });
    block(.7, .05, .2, -W / 2 + 1.6, .03, -1.2, dark, { ry: -.4 });
    block(1.1, .05, .3, 1.4, .03, 1.2, wood, { ry: 1.1 });
    for (let i = 0; i < 14; i++) bottle(-W / 2 + .7 + (i * 53 % 17) * .34, 0, -1.9 + (i * 31 % 13) * .34, true);
    // glass over everything
    const shards = new THREE.InstancedMesh(new THREE.ConeGeometry(.06, .012, 3), new THREE.MeshLambertMaterial({ color: 0xd8ecf0, transparent: true, opacity: .8 }), 420);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < 420; i++) {
      const a = i * 2.399, r = Math.sqrt(i / 420) * 4.4;
      dummy.position.set(Math.max(-W / 2 + .2, Math.min(W / 2 - .2, 1.6 + Math.cos(a) * r * 1.1)), .012, Math.max(-.5, Math.min(D / 2 - .3, 1.5 + Math.sin(a) * r * .8)));
      dummy.rotation.set(0, a * 3, 0); const sc = .5 + (i % 7) * .25; dummy.scale.set(sc, 1, sc); dummy.updateMatrix();
      shards.setMatrixAt(i, dummy.matrix);
    }
    scene.add(shards);
    // the counter
    block(5.6, 1, .8, 0, .5, -1.05, wood);
    block(5.8, .07, .96, 0, 1.03, -1.05, dark);
    solid(-2.9, -1.53, 2.9, -.57);
    // candy
    cyl(.2, .2, .42, -.5, 1.28, -1.05, new THREE.MeshLambertMaterial({ color: 0xcfe0dc, transparent: true, opacity: .55 }));
    cyl(.215, .215, .05, -.5, 1.51, -1.05, lam('#c99a35', '#6d4c10'));
    ['#d6453c', '#e9b23c', '#4b8f6a', '#3f6fae', '#e9d2c0'].forEach((c, i) => {
      for (let j = 0; j < 8; j++) { const b = new THREE.Mesh(new THREE.SphereGeometry(.045, 8, 6), new THREE.MeshLambertMaterial({ color: c })); b.position.set(-.5 + Math.cos(j * 1.3 + i) * (.04 + j * .017), 1.12 + i * .045, -1.05 + Math.sin(j * 1.3 + i) * (.04 + j * .017)); scene.add(b); }
    });
    exhibit('canister', -.5, 1.35, -1.05);
    // newspaper
    note(k, .54, .4, 1.15, 1.075, -.98, paper(540, 400, (g, w) => { g.fillStyle = '#2a2320'; g.font = '700 46px ' + serif; g.textAlign = 'center'; g.fillText('Attentat in Paris', w / 2, 62); g.fillRect(24, 80, w - 48, 3); g.textAlign = 'left'; g.font = '20px ' + serif; g.fillText('8. November 1938', 26, 112); for (let c = 0; c < 3; c++) lines(g, 26 + c * 168, 134, 150, 10, 24); }, '#e6dcc2'), .12);
    exhibit('newspaper', 1.15, 1.1, -.98, 1);
    // telegram
    note(k, .34, .22, 2.2, 1.075, -.9, paper(340, 220, (g, w) => { g.fillStyle = '#2a2320'; g.font = '700 22px Courier,monospace'; g.fillText('BLITZ-TELEGRAMM', 24, 40); g.font = '17px Courier,monospace'; g.fillText('10.11.38   1:20 UHR', 24, 72); lines(g, 24, 96, 280, 5, 22); }, '#d9c893'), -.2);
    exhibit('telegram', 2.2, 1.1, -.9, 1);
    // the bill, pinned to the wall
    sheet(.42, .56, -W / 2 + .07, 1.72, 1.95, paper(340, 460, (g, w) => { g.fillStyle = '#2a2320'; g.font = '700 24px ' + serif; g.textAlign = 'center'; g.fillText('Sühneleistung', w / 2, 46); g.textAlign = 'left'; lines(g, 26, 74, w - 52, 9, 26); g.font = '700 30px ' + serif; g.fillText('RM 1.000.000.000', 26, 410); }), { up: true, ry: Math.PI / 2 });
    exhibit('invoice', -W / 2 + .1, 1.72, 1.95, 1.1);
    // the plank
    block(.04, 1.7, .2, -W / 2 + .26, .83, 3, lam('#a87f4e', '#3b2312'), { rz: .22 });
    solid(-W / 2, 2.8, -W / 2 + .5, 3.2);
    exhibit('plank', -W / 2 + .3, 1.05, 3, 1.25);
    // the shop window, blown out; the street and the burning synagogue are really out there
    openWindow(k, 'e', 1.5, 1.98, 3, 1.8, { bars: false, frame: '#2c2a2c', depth: .3, sill: false });
    scene.background = new THREE.Color(0x120f24);
    const OX = W / 2;
    outPlane(k, 44, 44, OX + 22, -.02, 1.5, -Math.PI / 2, 0, flatBasic({ color: 0x24202a }));
    const shade = 0x0d0c16, bld = new THREE.Group(); scene.add(bld);
    outBox(bld, 7, 5.2, 8, OX + 15, 2.6, 2, 0x16121e); // synagogue
    const dome = new THREE.Mesh(new THREE.SphereGeometry(2.6, 16, 10, 0, 6.3, 0, 1.57), new THREE.MeshBasicMaterial({ color: shade })); dome.position.set(OX + 15, 5.2, 2); scene.add(dome);
    [[-9, 7, 6], [-2.2, 9, 5], [10, 8, 7], [17, 10, 6]].forEach((b) => outBox(bld, 6, b[1], b[2], OX + 16, b[1] / 2, b[0], shade));
    [-.8, 2, 4.8].forEach((z) => outPlane(k, 1, 2, OX + 11.47, 2.6, z, 0, -Math.PI / 2, flatBasic({ color: 0xffa650 })));
    const fireC = A.mk(128, 128), fg = fireC.getContext('2d'), rg = fg.createRadialGradient(64, 76, 4, 64, 64, 62); rg.addColorStop(0, 'rgba(255,226,140,1)'); rg.addColorStop(.4, 'rgba(255,130,40,.8)'); rg.addColorStop(1, 'rgba(255,60,10,0)'); fg.fillStyle = rg; fg.fillRect(0, 0, 128, 128);
    const fireT = tex(fireC), flames = [];
    for (let i = 0; i < 26; i++) { const f = new THREE.Sprite(new THREE.SpriteMaterial({ map: fireT, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: .42 })); const z = -1.5 + (i * 37 % 26) * .29, base = i % 3 === 0 ? 7.1 : 5.4; f.position.set(OX + 11.6 - (i % 3) * .3, base, z); f.userData = { base, sz: 1.8 + (i % 5) * .7, ph: i * 1.7 }; scene.add(f); flames.push(f); }
    const emberN = 90, pos = new Float32Array(emberN * 3), emberMeta = [];
    for (let i = 0; i < emberN; i++) emberMeta.push({ x: OX + 11 - (i % 7) * .4, z: -1.5 + (i * 41 % 29) * .26, sp: .8 + (i % 5) * .3, ph: i * .37 });
    const emberGeo = new THREE.BufferGeometry(); emberGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    scene.add(new THREE.Points(emberGeo, new THREE.PointsMaterial({ color: 0xffb066, size: .11, transparent: true, opacity: .9, depthWrite: false })));
    room.tick = (t) => {
      flames.forEach((f) => { const u = f.userData, q = Math.sin(t * 5 + u.ph) * .5 + Math.sin(t * 11 + u.ph * 2) * .3; f.scale.set(u.sz * (1 + q * .12), u.sz * (1.25 + q * .25), 1); f.position.y = u.base + q * .22; });
      emberMeta.forEach((e, i) => { const h = ((t * e.sp + e.ph) % 11); pos[i * 3] = e.x + Math.sin(t + e.ph) * .4; pos[i * 3 + 1] = 5 + h; pos[i * 3 + 2] = e.z + Math.sin(t * .7 + e.ph * 2) * .6; });
      emberGeo.attributes.position.needsUpdate = true;
    };
    // what is left of the plate glass, still in the frame
    const shardMat = new THREE.MeshBasicMaterial({ color: 0xbcd5e0, transparent: true, opacity: .5, side: THREE.DoubleSide, depthWrite: false });
    const hold = new THREE.Group(); hold.position.set(W / 2 + .14, 1.98, 1.5); hold.rotation.y = -Math.PI / 2; scene.add(hold);
    [[[-1.5, .9], [-.75, .9], [-1.5, .1]], [[1.5, .9], [.6, .9], [1.5, -.05]], [[-1.5, -.9], [-.5, -.9], [-1.5, -.15]], [[1.5, -.9], [.85, -.9], [1.5, -.35]], [[.05, .9], [.5, .9], [.25, .35]], [[-.3, -.9], [.2, -.9], [-.1, -.45]]].forEach((t) => {
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute([t[0][0], t[0][1], 0, t[1][0], t[1][1], 0, t[2][0], t[2][1], 0], 3)); hold.add(new THREE.Mesh(geo, shardMat));
    });
    exhibit('window', W / 2 + .05, 2.05, 1.5, 1.7);
    // sign, knocked crooked
    sheet(3.6, .46, 0, 2.98, -D / 2 + .05, textCanvas(900, 115, '#23394a', (g2, w) => { g2.fillStyle = '#e9c76a'; g2.font = '700 56px ' + serif; g2.textAlign = 'center'; g2.fillText('Albrecht-Dürer-Apotheke', w / 2, 76); }), { up: true }).rotation.z = -.05;
    return room;
  }

  /* ---------- 2. Aktion T4: long, cold, clean ---------- */
  function office(def) {
    const k = kit(def), { block, cyl, solid, sheet, shell, lights, exhibit, glow, tube, scene, room } = k;
    shell(11, 5.6, 2.9, paperPlain('#dfe4da', '#9aa596'), checker('#6d7670', '#59625d'), '#7f9488', { wainH: .95, ceiling: '#f4f6f0', ceilingShade: '#c5cdc2', door: '#59625d', holes: { e: [{ c: -.2, y: 1.75, w: 2.3, h: 1.35 }] } });
    const W = room.w, D = room.d;
    lights(0, 0, { sky: 0xe8f4ee, ground: 0xa8b4ac, ambient: 1.95, spot: 9, spotColor: 0xeafff2, cone: 1.35, lamp: false });
    [-3.6, 0, 3.6].forEach((x) => tube(x, 2.86, 0, 2));
    glow(0, 2.6, 0, 0xeafff2, 5, 14);
    const steel = lam('#7b8780', '#2c3430'), wood = lam('#8d8468', '#3a3424'), black = new THREE.MeshLambertMaterial({ color: 0x1f2022 });
    // a wall of files
    for (let i = 0; i < 8; i++) {
      const x = -W / 2 + .55 + i * .82;
      block(.76, 1.9, .5, x, .95, -D / 2 + .3, steel);
      for (let j = 0; j < 4; j++) { block(.66, .36, .02, x, .32 + j * .44, -D / 2 + .56, lam('#8d9992', '#39423d'), { cast: false }); block(.14, .05, .03, x, .36 + j * .44, -D / 2 + .58, lam('#d8dad2', '#6d6d62'), { cast: false, ink: false }); }
    }
    solid(-W / 2, -D / 2, -W / 2 + 6.75, -D / 2 + .6);
    // the long table
    block(5.2, .06, 1.1, 0, .78, -.6, wood);
    [[-2.5, -.45], [2.5, -.45], [-2.5, .45], [2.5, .45]].forEach((p) => block(.07, .76, .07, p[0], .38, -.6 + p[1], wood));
    solid(-2.7, -1.2, 2.7, 0);
    const chair = (x, z) => { block(.44, .05, .44, x, .46, z, black); block(.44, .5, .05, x, .74, z - .22, black); };
    [-1.4, 0, 1.4].forEach((x) => { chair(x, -1.62); });
    // stacks of forms
    const form = paper(280, 380, (g, w) => { g.fillStyle = '#2a2320'; g.font = '700 22px ' + serif; g.textAlign = 'center'; g.fillText('Meldebogen 1', w / 2, 40); g.textAlign = 'left'; lines(g, 22, 64, w - 44, 11, 27); });
    [[-1.9, .95], [-1.2, .95]].forEach((p, i) => { for (let j = 0; j < 6; j++) block(.28, .012, .38, p[0] + (j % 2) * .006, .82 + j * .014, -.55, lam('#efe7d4', '#a0957c'), { ink: false, cast: false }); sheet(.27, .37, p[0], .912, -.55, form); });
    exhibit('forms', -1.55, .95, -.55, 1.05);
    // three stamps
    [-.5, 0, .5].forEach((x, i) => { cyl(.04, .05, .14, x + .1, .9, -.3 - i * .06, wood); cyl(.07, .07, .03, x + .1, .83, -.3 - i * .06, black, { cast: false }); });
    exhibit('stamps', .1, .95, -.32, 1.05);
    // Anna's file, open
    block(.62, .02, .46, 1.9, .82, -.5, lam('#b89c6a', '#5b4726'), { cast: false, ink: false });
    sheet(.5, .38, 1.9, .835, -.5, paper(500, 380, (g) => { g.fillStyle = '#2a2320'; g.font = '700 26px Courier,monospace'; g.fillText('Lehnkering, Anna', 32, 54); g.font = '20px Courier,monospace'; g.fillText('geb. 2.8.1915', 32, 88); lines(g, 32, 118, 300, 8, 26); g.strokeStyle = '#6a5d50'; g.strokeRect(370, 40, 100, 130); }));
    exhibit('file', 1.9, .9, -.5, 1.05);
    // the map, hung on the free stretch of wall facing the room
    const BORDERS = {"DEU":[[9.92,54.98],[9.94,54.6],[10.95,54.36],[10.94,54.01],[11.96,54.2],[12.52,54.47],[13.65,54.08],[14.12,53.76],[14.35,53.25],[14.07,52.98],[14.44,52.62],[14.69,52.09],[14.61,51.75],[15.02,51.11],[14.57,51.0],[14.31,51.12],[14.06,50.93],[13.34,50.73],[12.97,50.48],[12.24,50.27],[12.42,49.97],[12.52,49.55],[13.03,49.31],[13.6,48.88],[13.24,48.42],[12.88,48.29],[13.03,47.64],[12.93,47.47],[12.62,47.67],[12.14,47.7],[11.43,47.52],[10.54,47.57],[10.4,47.3],[9.9,47.58],[9.59,47.53],[8.52,47.83],[8.32,47.61],[7.47,47.62],[7.59,48.33],[8.1,49.02],[6.66,49.2],[6.19,49.46],[6.24,49.9],[6.04,50.13],[6.16,50.8],[5.99,51.85],[6.59,51.85],[6.84,52.23],[7.09,53.14],[6.91,53.48],[7.1,53.69],[7.94,53.75],[8.12,53.53],[8.8,54.02],[8.57,54.4],[8.53,54.96],[9.28,54.83],[9.92,54.98]],"AUT":[[16.98,48.12],[16.9,47.71],[16.34,47.71],[16.53,47.5],[16.2,46.85],[16.01,46.68],[15.14,46.66],[14.63,46.43],[13.81,46.51],[12.38,46.77],[12.15,47.12],[11.16,46.94],[11.05,46.75],[10.44,46.89],[9.93,46.92],[9.48,47.1],[9.63,47.35],[9.59,47.53],[9.9,47.58],[10.4,47.3],[10.54,47.57],[11.43,47.52],[12.14,47.7],[12.62,47.67],[12.93,47.47],[13.03,47.64],[12.88,48.29],[13.24,48.42],[13.6,48.88],[14.34,48.56],[14.9,48.96],[15.25,49.04],[16.03,48.73],[16.5,48.79],[16.96,48.6],[16.88,48.47],[16.98,48.12]]};
    const mapC = A.mk(760, 920), g = mapC.getContext('2d'), mapW = 1.5, mapH = 1.5 * 920 / 760, mapX = 3.45, mapY = 1.72, wallZ = -D / 2;
    g.fillStyle = '#ece4cf'; g.fillRect(0, 0, 760, 920); A.hatch(g, 0, 0, 760, 920, '#a8926a', { gap: 8, alpha: .16, len: 60 });
    const P = (lon, lat) => [(lon - 5.3) / 12.4 * 680 + 40, (55.5 - lat) / 9.6 * 760 + 96];
    const trace = (ring, fill) => { g.beginPath(); ring.forEach((p, i) => { const q = P(p[0], p[1]); if (i) g.lineTo(q[0], q[1]); else g.moveTo(q[0], q[1]); }); g.closePath(); g.fillStyle = fill; g.fill(); g.strokeStyle = '#2a2320'; g.lineWidth = 2.6; g.lineJoin = 'round'; g.stroke(); };
    trace(BORDERS.DEU, '#d7d2bb'); trace(BORDERS.AUT, '#ccc6ac');
    g.fillStyle = '#2a2320'; g.textAlign = 'center'; g.font = '700 34px ' + serif; g.fillText('T4 killing centers, 1940–41', 380, 58);
    g.textAlign = 'left'; g.font = '700 25px ' + serif;
    const towns = [['Brandenburg', 12.55, 52.41, 16, -6], ['Bernburg', 11.74, 51.79, -128, 8], ['Sonnenstein', 13.94, 50.96, 16, 8], ['Hadamar', 8.04, 50.45, 16, 8], ['Grafeneck', 9.4, 48.39, 16, 8], ['Hartheim', 14, 48.3, 16, 8]];
    towns.forEach((c) => { const q = P(c[1], c[2]); g.fillStyle = '#2a2320'; g.fillText(c[0], q[0] + c[3], q[1] + c[4]); });
    g.font = 'italic 20px ' + serif; g.fillStyle = '#6a5d50'; g.textAlign = 'center'; g.fillText('Shown on present-day borders', 380, 892);
    block(mapW + .12, mapH + .12, .04, mapX, mapY, wallZ + .04, lam('#4a3a26', '#160d06'), { cast: false });
    const mapM = sheet(mapW, mapH, mapX, mapY, wallZ + .066, mapC, { up: true });
    const headMat = new THREE.MeshLambertMaterial({ color: 0xb01a26 });
    towns.forEach((c) => { const q = P(c[1], c[2]), px = mapX + (q[0] / 760 - .5) * mapW, py = mapY + (.5 - q[1] / 920) * mapH; const head = new THREE.Mesh(new THREE.SphereGeometry(.024, 10, 8), headMat); head.position.set(px, py, wallZ + .1); scene.add(head); });
    exhibit('map', mapX, mapY, wallZ + .1, 1.55);
    // through the window: a yard, and a real bus that comes and goes
    openWindow(k, 'e', -.2, 1.75, 2.3, 1.35, { frame: '#59625d', depth: .36, tint: 0xcfdadd });
    scene.background = new THREE.Color(0xb9c1c4);
    const OX = W / 2;
    const gravelC = A.mk(256, 256), gc = gravelC.getContext('2d'); gc.fillStyle = '#8b8c84'; gc.fillRect(0, 0, 256, 256); A.hatch(gc, 0, 0, 256, 256, '#4e4f49', { gap: 5, alpha: .4, len: 16 });
    outPlane(k, 60, 80, OX + 30, -.25, 0, -Math.PI / 2, 0, flatBasic({ map: tex(gravelC, 14, 18) }));
    const yard = new THREE.Group(); scene.add(yard);
    const villaC = A.mk(1024, 420), vg = villaC.getContext('2d'); vg.fillStyle = '#cfc8b4'; vg.fillRect(0, 0, 1024, 420); A.hatch(vg, 0, 0, 1024, 420, '#7f7a68', { gap: 7, alpha: .25, len: 60 }); vg.fillStyle = '#2c3036'; for (let r = 0; r < 2; r++) for (let i = 0; i < 9; i++) { vg.fillRect(40 + i * 110, 60 + r * 170, 58, 112); vg.strokeStyle = '#efe9d8'; vg.lineWidth = 5; vg.strokeRect(40 + i * 110, 60 + r * 170, 58, 112); }
    outPlane(k, 44, 18, OX + 17, 8.7, 0, 0, -Math.PI / 2, flatBasic({ map: tex(villaC) }));
    outBox(yard, 36, 1.9, .3, OX + 1.5, .75, 13, 0x8a8678); outBox(yard, 36, 1.9, .3, OX + 1.5, .75, -13, 0x8a8678);
    const trunk = flatBasic({ color: 0x2f2a24 });
    [[10, -7], [11.5, 6.5], [9, 12]].forEach((p) => { const tr = new THREE.Mesh(new THREE.CylinderGeometry(.09, .2, 5.6, 7), trunk); tr.position.set(OX + p[0], 2.5, p[1]); scene.add(tr); [[.9, .5], [-.8, .9], [.6, -.8], [-.7, -.6]].forEach((b, i) => { const br = new THREE.Mesh(new THREE.CylinderGeometry(.02, .06, 2.4, 5), trunk); br.position.set(OX + p[0] + b[0], 4.5 + i * .25, p[1] + b[1]); br.rotation.set(b[1] * .7, 0, -b[0] * .7); scene.add(br); }); });
    // the bus: grey, windows painted over
    const sideC = A.mk(512, 160), sc = sideC.getContext('2d'); sc.fillStyle = '#676b69'; sc.fillRect(0, 0, 512, 160); A.hatch(sc, 0, 0, 512, 160, '#2d2f2e', { gap: 5, alpha: .3, len: 50 }); sc.fillStyle = '#4b4e4c'; for (let i = 0; i < 7; i++) sc.fillRect(26 + i * 68, 22, 54, 52); sc.strokeStyle = '#1b1c1b'; sc.lineWidth = 3; for (let i = 0; i < 7; i++) sc.strokeRect(26 + i * 68, 22, 54, 52); sc.fillStyle = '#2d2f2e'; sc.fillRect(0, 96, 512, 4);
    const sideT = tex(sideC), bus = new THREE.Group(); bus.position.set(OX + 6.2, 0, -30); scene.add(bus);
    outBox(bus, 2.2, 2, 6.4, 0, 1.45, -.4, 0x676b69, sideT);
    outBox(bus, 2.1, 1.1, 1.3, 0, 1, 3.4, 0x565a58);
    outBox(bus, 1.5, .7, .06, 0, 1.7, 2.75, 0x2c2e2e);
    const wheels = [], wheelG = new THREE.CylinderGeometry(.46, .46, .28, 16), wheelM = new THREE.MeshBasicMaterial({ color: 0x14140f }), hubM = new THREE.MeshBasicMaterial({ color: 0x7c7f7b });
    [[-1.05, 2.9], [1.05, 2.9], [-1.05, -2.2], [1.05, -2.2]].forEach((w) => { const piv = new THREE.Group(); piv.position.set(w[0], .46, w[1]); const tire = new THREE.Mesh(wheelG, wheelM); tire.rotation.z = Math.PI / 2; const hub = new THREE.Mesh(new THREE.CylinderGeometry(.14, .14, .3, 12), hubM); hub.rotation.z = Math.PI / 2; piv.add(tire, hub); bus.add(piv); wheels.push(piv); });
    room.tick = (t) => {
      // cycle: drives in, waits at the door, drives away
      const T = 30, c = ((t % T) + T) % T, ease = (x) => x * x * (3 - 2 * x);
      let z;
      if (c < 8) z = -30 + 30 * ease(c / 8); else if (c < 20) z = 0; else z = 34 * ease((c - 20) / 10);
      const moved = z - (bus.userData.z === undefined ? z : bus.userData.z);
      bus.userData.z = z; bus.position.z = z - .2;
      wheels.forEach((w) => { w.rotation.x += moved / .46; });
      bus.position.y = moved ? Math.sin(t * 19) * .012 : 0;
    };
    exhibit('bus', W / 2 + .05, 1.72, -.2, 1.65);
    // urn and certificate on a shelf
    block(1.1, .05, .36, -W / 2 + .26, 1.35, 1.2, wood, { ry: Math.PI / 2 });
    cyl(.1, .11, .3, -W / 2 + .26, 1.53, 1.5, lam('#6a6d6c', '#232625'));
    cyl(.115, .115, .03, -W / 2 + .26, 1.69, 1.5, lam('#6a6d6c', '#232625'));
    sheet(.26, .36, -W / 2 + .06, 1.6, .95, paper(260, 360, (g2, w) => { g2.fillStyle = '#2a2320'; g2.font = '700 21px ' + serif; g2.textAlign = 'center'; g2.fillText('Sterbeurkunde', w / 2, 40); g2.textAlign = 'left'; lines(g2, 22, 66, w - 44, 10, 26); }), { up: true, ry: Math.PI / 2 });
    exhibit('urn', -W / 2 + .26, 1.55, 1.3, 1.1);
    // the sermon on a stool
    cyl(.2, .2, .5, -W / 2 + 1.1, .25, -1.5, black);
    solid(-W / 2 + .85, -1.75, -W / 2 + 1.35, -1.25);
    sheet(.3, .4, -W / 2 + 1.1, .51, -1.5, paper(300, 400, (g2, w) => { g2.fillStyle = '#2a2320'; g2.font = '700 24px ' + serif; g2.textAlign = 'center'; g2.fillText('Predigt', w / 2, 44); g2.font = '18px ' + serif; g2.fillText('3. August 1941', w / 2, 72); g2.textAlign = 'left'; lines(g2, 24, 100, w - 48, 10, 26); }));
    exhibit('sermon', -W / 2 + 1.1, .55, -1.5, 1.15);
    // staff transfers by the way out
    block(.3, .4, .02, -1.6, 1.45, D / 2 - .05, lam('#8d8468', '#3a3424'), { cast: false });
    sheet(.26, .34, -1.6, 1.44, D / 2 - .065, paper(260, 340, (g2, w) => { g2.fillStyle = '#2a2320'; g2.font = '700 18px Courier,monospace'; g2.fillText('Versetzung:', 20, 34); g2.fillText('Belzec', 20, 66); g2.fillText('Sobibor', 20, 92); g2.fillText('Treblinka', 20, 118); lines(g2, 20, 148, w - 40, 7, 24); }), { up: true, ry: Math.PI });
    exhibit('transfer', -1.6, 1.45, D / 2 - .08, 1.05);
    return room;
  }
  function paperPlain(base, shade) {
    const c = A.mk(512, 512), g = c.getContext('2d');
    g.fillStyle = base; g.fillRect(0, 0, 512, 512);
    A.hatch(g, 0, 0, 512, 512, shade, { gap: 9, alpha: .14, len: 70 });
    return c;
  }

  /* ---------- 3. The Knock: small, dark, warm, overcrowded ---------- */
  function apartment(def) {
    const k = kit(def), { block, cyl, solid, sheet, shell, lights, exhibit, glow, scene, room } = k;
    shell(6.8, 5.8, 2.75, damask('#8a4044', '#73353a'), planks('#4e3525', '#1a0f08'), '#3a2a22', { wainH: .55, ceiling: '#4f4438', ceilingShade: '#1c1610', door: '#2e2018', holes: { n: [{ c: .3, y: 1.6, w: 1.5, h: 1.45 }] } });
    const W = room.w, D = room.d;
    lights(-.4, .2, { sky: 0xe6bd92, ground: 0x4a3226, ambient: 1.55, spot: 11, spotColor: 0xffbd7a, spotAt: [-.3, 1.6, -.1], spotTo: [-.3, 0, -.1], cone: 1.5, lamp: false });
    glow(-.3, 1.2, -.1, 0xffae5e, 7, 10, 11);
    glow(.3, 1.9, -D / 2 + .5, 0x8ea2d6, 2, 6);
    const wood = lam('#4a2f1c', '#100804'), linen = lam('#cbbfa6', '#5e5442'), wool = lam('#3d4a55', '#10161c');
    // table, abandoned
    block(1.6, .06, 1, -.3, .76, -.1, wood);
    [[-.72, -.42], [.72, -.42], [-.72, .42], [.72, .42]].forEach((p) => block(.07, .74, .07, -.3 + p[0], .37, -.1 + p[1], wood));
    solid(-1.15, -.65, .55, .45);
    const plate = (x, z) => { cyl(.13, .1, .03, x, .805, z, lam('#d9d4c4', '#6d6452'), { cast: false }); };
    [[-.85, -.4], [-.3, -.48], [.25, -.4], [-.85, .22], [-.3, .28], [.25, .22]].forEach((p) => plate(p[0], p[1]));
    // candle
    cyl(.025, .03, .22, -.3, .9, -.1, lam('#e8e0cc', '#8a7f68'), { cast: false });
    const flame = new THREE.Mesh(new THREE.SphereGeometry(.03, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffd98a })); flame.position.set(-.3, 1.03, -.1); flame.scale.y = 1.8; scene.add(flame);
    // the caramel, cut in six
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3, c = new THREE.Mesh(new THREE.BoxGeometry(.028, .018, .028), new THREE.MeshLambertMaterial({ color: 0xc98a3a })); c.position.set(.25 + Math.cos(a) * .045, .832, -.4 + Math.sin(a) * .045); c.rotation.y = a; scene.add(c); }
    exhibit('table', .25, .86, -.4, .95);
    // chairs, one knocked over
    const chair = (x, z, ry, fallen) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; if (fallen) g.rotation.z = Math.PI / 2 - .05; scene.add(g); block(.42, .05, .42, 0, fallen ? .24 : .46, 0, wood, { to: g }); block(.42, .46, .05, 0, fallen ? .46 : .72, -.2, wood, { to: g }); [[-.17,-.17],[.17,-.17],[-.17,.17],[.17,.17]].forEach((p) => block(.04, .44, .04, p[0], fallen ? .02 : .22, p[1], wood, { to: g })); };
    chair(-.9, .85, Math.PI);
    chair(.65, .9, 2.4, true);
    // the back window: the building across the street is really there, and the raid moves through it
    openWindow(k, 'n', .3, 1.6, 1.5, 1.45, { frame: '#2e2018', depth: .3, tint: 0xaab8d4 });
    scene.background = new THREE.Color(0x151a30);
    const FZ = -D / 2 - 8.5, cx = .3;
    outPlane(k, 60, 60, cx, -12, FZ + 8, -Math.PI / 2, 0, flatBasic({ color: 0x14121a }));
    const wallC = A.mk(512, 512), wc = wallC.getContext('2d'); wc.fillStyle = '#3c363e'; wc.fillRect(0, 0, 512, 512); A.hatch(wc, 0, 0, 512, 512, '#1a161e', { gap: 6, alpha: .35, len: 50 });
    outPlane(k, 44, 40, cx, 6, FZ, 0, 0, flatBasic({ map: tex(wallC, 6, 6) }));
    const winGeo = new THREE.PlaneGeometry(1.15, 1.9), panes = [];
    for (let r = 0; r < 5; r++) for (let c = -4; c <= 4; c++) {
      const y = -3.05 + r * 3.05 + 1.6, x = cx + c * 2.7, m = new THREE.Mesh(winGeo, flatBasic({ color: 0x14131c }));
      m.position.set(x, y, FZ + .02); scene.add(m); panes.push({ m, r, c });
      const fr = flatBasic({ color: 0x1b1820 }); [[1.3, .08, 0, .95], [1.3, .08, 0, -.95], [.08, 1.9, -.6, 0], [.08, 1.9, .6, 0]].forEach((b) => { const bar = new THREE.Mesh(new THREE.PlaneGeometry(b[0], b[1]), fr); bar.position.set(x + b[2], y + b[3], FZ + .03); scene.add(bar); });
    }
    // the balcony straight across, with the wheelchair on it
    const metal = 0x0f0d13, balY = 1.6 - .95, bal = new THREE.Group(); bal.position.set(cx, balY, FZ); scene.add(bal);
    outBox(bal, 3.1, .14, 1.25, 0, 0, .64, 0x262228);
    [[3.1, .05, .04, 0, 1, 1.24], [.05, 1, 1.25, -1.53, .5, .64], [.05, 1, 1.25, 1.53, .5, .64]].forEach((b) => outBox(bal, b[0], b[1], b[2], b[3], b[4], b[5], metal));
    for (let i = 0; i < 15; i++) outBox(bal, .03, 1, .03, -1.4 + i * .2, .5, 1.24, metal);
    const chairG = new THREE.Group(); chairG.position.set(.72, .08, .6); chairG.rotation.y = -.5; bal.add(chairG);
    outBox(chairG, .46, .05, .44, 0, .5, 0, 0x34303a); outBox(chairG, .46, .5, .04, 0, .78, -.22, 0x34303a); outBox(chairG, .04, .22, .3, -.23, .66, 0, metal); outBox(chairG, .04, .22, .3, .23, .66, 0, metal);
    [-.27, .27].forEach((x) => { const wh = new THREE.Mesh(new THREE.TorusGeometry(.3, .025, 6, 18), flatBasic({ color: metal })); wh.rotation.y = Math.PI / 2; wh.position.set(x, .32, .03); chairG.add(wh); });
    // a figure and a lit room behind the balcony door
    const lit = panes.find((p) => p.r === 1 && p.c === 0).m;
    const shC = A.mk(128, 256), sg = shC.getContext('2d'); sg.fillStyle = '#100c10'; sg.beginPath(); sg.ellipse(64, 54, 22, 26, 0, 0, 7); sg.fill(); sg.fillRect(34, 28, 60, 12); sg.beginPath(); sg.moveTo(22, 256); sg.lineTo(22, 112); sg.quadraticCurveTo(64, 74, 106, 112); sg.lineTo(106, 256); sg.closePath(); sg.fill();
    const shT = tex(shC), shadowsMade = [[0, 1.5, .8], [1, 1.7, 1.25]].map((d) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(.52, 1.05), flatBasic({ map: shT, transparent: true, depthWrite: false })); m.position.set(cx, lit.position.y - .42, FZ + .05); m.userData = d; scene.add(m); return m; });
    const glowT = tex((() => { const c2 = A.mk(128, 128), gc2 = c2.getContext('2d'), rg = gc2.createRadialGradient(64, 64, 4, 64, 64, 62); rg.addColorStop(0, 'rgba(255,214,140,.55)'); rg.addColorStop(1, 'rgba(255,180,90,0)'); gc2.fillStyle = rg; gc2.fillRect(0, 0, 128, 128); return c2; })());
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); halo.scale.set(3.6, 3.6, 1); halo.position.set(cx, lit.position.y, FZ + .4); scene.add(halo);
    const dim = new THREE.Color(0x14131c), on = new THREE.Color(0xefc477), low = new THREE.Color(0x8a6c3a);
    room.tick = (t) => {
      // lights come on floor by floor, moving through the building, as a raid would
      const T = 22, c = ((t % T) + T) % T;
      panes.forEach((p) => {
        if (p.m === lit) { p.m.material.color.copy(on); return; }
        const rowStart = (4 - p.r) * 3.4 + (p.c + 4) * .28, active = c > rowStart && c < rowStart + 5.5;
        p.m.material.color.copy(active ? (Math.sin(t * 3 + p.c) > -.7 ? on : low) : dim);
      });
      shadowsMade.forEach((m) => { const u = m.userData; m.position.x = cx + Math.sin(t * .9 / u[1] + u[0] * 2) * .32; m.scale.setScalar(u[2]); m.position.y = lit.position.y - .95 + 1.05 * u[2] / 2; });
      halo.material.opacity = .78 + Math.sin(t * 7) * .05;
    };
    exhibit('window', cx, 1.6, -D / 2 + .02, 1.5);
    // where the piano stood
    sheet(1.62, 1.08, 2.25, .014, -1.6, textCanvas(486, 324, '#7a5a3f', (g2, w, h) => { A.hatch(g2, 0, 0, w, h, '#3a2616', { angle: .03, gap: 6, alpha: .3, len: 80 }); g2.strokeStyle = 'rgba(245,236,214,.35)'; g2.lineWidth = 3; g2.setLineDash([12, 8]); g2.strokeRect(8, 8, w - 16, h - 16); }));
    sheet(.32, .44, 1.8, .022, -1.05, paper(320, 440, (g2, w) => { g2.fillStyle = '#2a2320'; g2.font = 'italic 700 30px ' + serif; g2.textAlign = 'center'; g2.fillText('Chopin', w / 2, 50); for (let s = 0; s < 6; s++) for (let l = 0; l < 5; l++) g2.fillRect(24, 86 + s * 56 + l * 7, w - 48, 1.5); for (let n = 0; n < 34; n++) { const x = 36 + (n * 83 % (w - 70)), y = 88 + ((n * 41) % 6) * 56 + (n % 5) * 7; g2.beginPath(); g2.ellipse(x, y, 4.5, 3.4, -.4, 0, 7); g2.fill(); } }), .35);
    exhibit('piano', 2.25, .2, -1.6, 1.5);
    // radio on a shelf
    block(.9, .05, .3, -2.4, 1.3, -D / 2 + .18, wood);
    block(.5, .34, .24, -2.4, 1.5, -D / 2 + .18, lam('#6a4a2c', '#1c1108'));
    cyl(.05, .05, .02, -2.28, 1.46, -D / 2 + .31, lam('#d7c79c', '#6d5e49'), { rx: Math.PI / 2, cast: false });
    sheet(.24, .2, -2.48, 1.54, -D / 2 + .305, textCanvas(160, 130, '#3a2616', (g2, w, h) => { g2.strokeStyle = '#c9b07a'; g2.lineWidth = 3; for (let x = 10; x < w; x += 12) { g2.beginPath(); g2.moveTo(x, 8); g2.lineTo(x, h - 8); g2.stroke(); } }), { up: true });
    exhibit('radio', -2.4, 1.5, -D / 2 + .2, 1.05);
    // the kicked-in door on the left wall
    sheet(1.3, 2.4, -W / 2 + .05, 1.2, 1.6, textCanvas(260, 480, '#120b07', () => {}), { up: true, ry: Math.PI / 2 });
    const leaf = block(1.2, 2.3, .05, -W / 2 + .75, 1.15, 2.05, lam('#5c3d26', '#1a0f08'), { ry: .85, rz: .06 });
    [[-W / 2 + .05, 0.5],[ -W / 2 + .06, 2.72]].forEach((p) => block(.04, .9, .08, p[0], 1.1 + (p[1] > 2 ? .3 : 0), p[1], lam('#7a5a3f', '#1a0f08'), { rx: .3 }));
    for (let i = 0; i < 8; i++) block(.22 + i * .02, .02, .035, -W / 2 + .4 + (i * 37 % 11) * .1, .02, 1.1 + (i * 17 % 9) * .13, wood, { ry: i * 1.1, cast: false });
    solid(-W / 2, 1.5, -W / 2 + 1.2, 2.6);
    exhibit('door', -W / 2 + .3, 1.35, 1.6, 1.4);
    // coat on the wall, with the armband
    block(.5, .06, .05, -W / 2 + .08, 1.95, -.9, wood, { ry: Math.PI / 2 });
    block(.09, .98, .5, -W / 2 + .13, 1.42, -.9, wool, { cast: false });
    block(.1, .14, .52, -W / 2 + .13, 1.58, -.9, lam('#e8e4d8', '#7a7566'), { cast: false, ink: false });
    sheet(.13, .13, -W / 2 + .19, 1.58, -.9, (() => { const c = A.mk(128, 128), g2 = c.getContext('2d'); g2.fillStyle = '#e8e4d8'; g2.fillRect(0, 0, 128, 128); g2.strokeStyle = '#1e4f9e'; g2.lineWidth = 7; const tri = (r) => { g2.beginPath(); g2.moveTo(64, 64 - 48 * r); g2.lineTo(64 + 42 * 1, 64 + 24 * r); g2.lineTo(64 - 42 * 1, 64 + 24 * r); g2.closePath(); g2.stroke(); }; tri(1); tri(-1); return c; })(), { up: true, ry: Math.PI / 2 });
    exhibit('armband', -W / 2 + .2, 1.58, -.9, 1.1);
    // mattresses: seven to a room
    [[W / 2 - .95, .1], [W / 2 - .95, 1.05], [W / 2 - .95, 2]].forEach((p, i) => { block(1.7, .16, .85, p[0], .09, p[1], linen, { ry: i ? .03 * i : 0 }); block(.5, .1, .6, p[0] + .55, .22, p[1], lam('#8f8672', '#3a3528'), { cast: false }); });
    solid(W / 2 - 1.85, -.4, W / 2, 2.5);
    // ration card on the mattress crate
    block(.5, .44, .4, W / 2 - 2.15, .22, .55, wood);
    solid(W / 2 - 2.45, .3, W / 2 - 1.85, .8);
    sheet(.32, .22, W / 2 - 2.15, .452, .55, paper(320, 220, (g2, w) => { g2.fillStyle = '#2a2320'; g2.font = '700 22px ' + serif; g2.textAlign = 'center'; g2.fillText('Karta żywnościowa', w / 2, 34); g2.lineWidth = 2; g2.strokeStyle = '#2a2320'; for (let y = 0; y < 3; y++) for (let x = 0; x < 6; x++) g2.strokeRect(24 + x * 46, 56 + y * 50, 40, 44); }, '#c9d6b4'), .2);
    exhibit('ration', W / 2 - 2.15, .5, .55, .95);
    // suitcases by the door
    [[0, 0, .95, .34, .55, '#6a4a2c'], [.05, .34, .8, .28, .48, '#7a5a3a'], [.72, 0, .62, .42, .4, '#54402c']].forEach((c) => block(c[2], c[3], c[4], -1.8 + c[0], c[3] / 2 + c[1], 2.45, lam(c[5], '#1a0f08')));
    sheet(.5, .13, -1.8, .63, 2.45, paper(250, 66, (g2, w) => { g2.fillStyle = '#26366b'; g2.font = '30px ' + hand; g2.fillText('Szpilman', 40, 44); }, '#d9c893'));
    solid(-2.35, 2.15, -.85, 2.75);
    exhibit('suitcase', -1.5, .55, 2.45, 1.2);
    // sewing table: the symbols
    block(1.05, .05, .6, 2.55, .74, -D / 2 + 2.05 + .0, wood);
    [[-.45, -.24], [.45, -.24], [-.45, .24], [.45, .24]].forEach((p) => block(.05, .72, .05, 2.55 + p[0], .36, -D / 2 + 2.05 + p[1], wood));
    room.solids.push([2.05, -D / 2 + 1.7, 3.1, -D / 2 + 2.4]);
    sheet(.96, .54, 2.55, .772, -D / 2 + 2.05, (() => { const c = A.mk(620, 350), g2 = c.getContext('2d'); g2.fillStyle = '#39342c'; g2.fillRect(0, 0, 620, 350); A.hatch(g2, 0, 0, 620, 350, '#16120c', { gap: 5, alpha: .4, len: 40 }); const tri = (x, y, col) => { g2.fillStyle = col; g2.beginPath(); g2.moveTo(x - 38, y - 30); g2.lineTo(x + 38, y - 30); g2.lineTo(x, y + 38); g2.closePath(); g2.fill(); g2.strokeStyle = '#120e08'; g2.lineWidth = 3; g2.stroke(); }; ['#c22e2e', '#e58bb0', '#7a4aa8', '#3d8a4e', '#111111', '#7a4c26'].forEach((col, i) => tri(70 + i % 3 * 100, 86 + Math.floor(i / 3) * 150, col)); const star = (x, y) => { g2.fillStyle = '#e8c23a'; [[0,-42,36,24,-36,24],[0,42,36,-24,-36,-24]].forEach((t) => { g2.beginPath(); g2.moveTo(x+t[0],y+t[1]); g2.lineTo(x+t[2],y+t[3]); g2.lineTo(x+t[4],y+t[5]); g2.closePath(); g2.fill(); }); }; star(470, 110); star(470, 240); return c; })());
    exhibit('badges', 2.55, .82, -D / 2 + 2.05, 1.05);
    // the film, by the way out
    const posterC = A.mk(420, 600), pg = posterC.getContext('2d');
    pg.fillStyle = '#12121a'; pg.fillRect(0, 0, 420, 600);
    for (let i = 0; i < 14; i++) { pg.fillStyle = '#efe8d8'; pg.fillRect(30 + i * 26.5, 300, 24, 180); }
    pg.fillStyle = '#12121a'; [0, 1, 3, 4, 5, 7, 8, 10, 11, 12].forEach((i) => pg.fillRect(30 + i * 26.5 + 17, 300, 16, 112));
    pg.fillStyle = '#efe8d8'; pg.font = '300 62px ' + serif; pg.textAlign = 'center'; pg.fillText('The Pianist', 210, 170); pg.font = 'italic 28px ' + serif; pg.fillText('2002', 210, 216); pg.font = '22px ' + serif; pg.fillText('Warsaw, 1939–1945', 210, 540);
    sheet(.86, 1.23, 1.75, 1.65, D / 2 - .07, posterC, { up: true, ry: Math.PI });
    exhibit('film', 1.75, 1.6, D / 2 - .1, 1.3);
    return room;
  }
  function damask(base, dark) {
    const c = A.mk(512, 512), g = c.getContext('2d');
    g.fillStyle = base; g.fillRect(0, 0, 512, 512); g.fillStyle = dark;
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const px = x * 64 + (y % 2 ? 32 : 0), py = y * 64; g.beginPath(); g.ellipse(px, py + 32, 14, 24, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(px, py + 32, 24, 8, 0, 0, 7); g.fill(); }
    A.hatch(g, 0, 0, 512, 512, '#220d0e', { gap: 6, alpha: .3, len: 60 });
    return c;
  }

  /* ---------- 4. How Do You Remember?: white, enormous, daylight ---------- */
  function gallery(def) {
    const k = kit(def), { block, cyl, solid, sheet, shell, lights, exhibit, glow, scene, room } = k;
    shell(15, 13, 6.4, paperPlain('#f4f1ea', '#bcb6a8'), concrete(), '#ffffff', { wainH: 0, ceiling: '#f7f5ef', ceilingShade: '#c9c3b5', door: '#b8b2a2' });
    const W = room.w, D = room.d;
    lights(0, 0, { sky: 0xffffff, ground: 0xc9c3b5, ambient: 2.3, spot: 60, spotColor: 0xffffff, spotAt: [1.5, 6.3, 1], spotTo: [0, 0, 0], cone: 1.32, lamp: false });
    const sky = new THREE.Mesh(new THREE.PlaneGeometry(8, 6), new THREE.MeshBasicMaterial({ color: 0xf5fbff })); sky.rotation.x = Math.PI / 2; sky.position.set(0, 6.38, 0); scene.add(sky);
    const iron = lam('#4a4843', '#14130f'), concreteM = lam('#9d9a92', '#4f4d46'), white = lam('#fbf9f3', '#b9b3a4');

    // Budapest: the river along the left wall, the shoes at its edge
    const water = A.mk(256, 256), w = water.getContext('2d'); w.fillStyle = '#3d5f78'; w.fillRect(0, 0, 256, 256); A.hatch(w, 0, 0, 256, 256, '#a8c7d8', { angle: .05, gap: 9, alpha: .4, len: 50 });
    const river = new THREE.Mesh(new THREE.PlaneGeometry(1.9, D), new THREE.MeshBasicMaterial({ map: tex(water, 1, 6) })); river.rotation.x = -Math.PI / 2; river.position.set(-W / 2 + .95, .01, 0); scene.add(river);
    block(.34, .16, D, -W / 2 + 2.05, .08, 0, lam('#b8b2a2', '#5b5647'), { cast: false });
    solid(-W / 2, -D / 2, -W / 2 + 2.1, D / 2);
    for (let i = 0; i < 16; i++) {
      const z = -4.5 + i * .62, ry = (i * 2.3) % 1 - .5, x = -W / 2 + 2.05;
      [-.08, .08].forEach((o, j) => { const g = new THREE.Group(); g.position.set(x, .16, z + o * Math.cos(ry)); g.rotation.y = ry + Math.PI / 2 + j * .2; scene.add(g); block(.24, .05, .1, 0, .025, 0, iron, { to: g }); block(.09, .09, .09, -.06, .09, 0, iron, { to: g }); });
    }
    exhibit('shoes', -W / 2 + 2.1, .35, 0, 1.5);

    // Berlin: the empty library, seen through glass
    [[1.9, .06, 0, -.92], [1.9, .06, 0, .92], [.06, 1.9, -.92, 0], [.06, 1.9, .92, 0]].forEach((b) => block(b[0], .75, b[1], -3.4 + b[2], .375, 3 + b[3], white));
    block(1.9, .04, 1.9, -3.4, .03, 3, lam('#5f5c54', '#23211c'), { cast: false });
    const shelf = lam('#8f8b80', '#3d3a32');
    for (let y = 0; y < 3; y++) block(1.7, .025, 1.7, -3.4, .22 + y * .2, 3, shelf, { cast: false });
    for (let i = 0; i < 5; i++) block(.025, .68, 1.7, -4.15 + i * .375, .4, 3, shelf, { cast: false });
    solid(-4.4, 2, -2.4, 4);
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.7), new THREE.MeshLambertMaterial({ color: 0xbcd8e6, transparent: true, opacity: .32 })); glass.rotation.x = -Math.PI / 2; glass.position.set(-3.4, .76, 3); scene.add(glass);
    exhibit('library', -3.4, .85, 3, 1.5);

    // Hamburg: the lead column, sinking
    const lead = A.mk(256, 512), L = lead.getContext('2d'); L.fillStyle = '#44454a'; L.fillRect(0, 0, 256, 512); A.hatch(L, 0, 0, 256, 512, '#1d1e20', { gap: 6, alpha: .4, len: 40 });
    L.strokeStyle = 'rgba(218,220,226,.75)'; L.lineWidth = 2;
    for (let i = 0; i < 380; i++) { let x = (i * 137) % 244, y = 280 + (i * 53) % 232; L.beginPath(); L.moveTo(x, y); for (let j = 0; j < 5; j++) { x += 4 + (i * j) % 7; y += ((i + j) % 5) - 2; L.lineTo(x, y); } L.stroke(); }
    const col = new THREE.Mesh(new THREE.BoxGeometry(1, 2.8, 1), new THREE.MeshLambertMaterial({ map: tex(lead) })); col.position.set(-3.8, 1.4, -4); col.castShadow = true; scene.add(col);
    block(2, .04, 2, -3.8, .02, -4, concreteM, { cast: false });
    solid(-4.35, -4.55, -3.25, -3.45);
    exhibit('column', -3.8, 1.6, -3.5, 1.5);

    // Berlin: the field of blocks
    for (let x = 0; x < 4; x++) for (let z = 0; z < 3; z++) { const h = .55 + ((x * 3 + z * 5) % 5) * .32; block(.56, h, 1, -1.2 + x * .86, h / 2, -.9 + z * 1.2, concreteM); }
    solid(-1.55, -1.45, 1.65, 2);
    exhibit('field', .1, 1.3, 1.4, 1.9);

    // Montgomery: columns hung from the roof
    const rust = lam('#7a4426', '#2a1208');
    for (let x = 0; x < 6; x++) for (let z = 0; z < 3; z++) { const low = 1.1 + ((x * 7 + z * 11) % 5) * .24, top = 6.4; block(.46, top - low, .46, 1.3 + x * .72, (top + low) / 2, -5.3 + z * .72, rust); }
    solid(1, -5.7, 5.2, -3.7);
    exhibit('columns', 3, 1.8, -3.7, 1.6);

    // Buenos Aires: tiles set in the floor
    const tiles = A.mk(600, 400), t = tiles.getContext('2d'); t.fillStyle = '#6a6a64'; t.fillRect(0, 0, 600, 400);
    const cols = ['#e8c23a', '#d6453c', '#3f8fb0', '#4b8f6a', '#e58bb0', '#f1eee6'];
    for (let y = 0; y < 2; y++) for (let x = 0; x < 3; x++) { const X = 12 + x * 196, Y = 12 + y * 196, c = cols[(x * 2 + y * 3) % 6]; t.fillStyle = c; t.fillRect(X, Y, 184, 180); t.strokeStyle = '#2a2320'; t.lineWidth = 3; t.strokeRect(X, Y, 184, 180); t.fillStyle = cols[(x + y + 3) % 6]; for (let i = 0; i < 22; i++) { t.beginPath(); t.arc(X + 14 + ((i * 53 + x * 31) % 156), Y + 14 + ((i * 41 + y * 17) % 152), 5 + (i % 4) * 3, 0, 7); t.fill(); } }
    sheet(2.1, 1.4, 4.2, .012, -1.4, tiles);
    exhibit('tiles', 4.2, .2, -1.4, 1.6);

    // The quilt on the right wall
    const q = A.mk(768, 512), Q = q.getContext('2d'), fab = ['#b23a48', '#3f6fae', '#e9b23c', '#4b8f6a', '#7a4aa8', '#e9d2c0', '#d6703a', '#2d3f6c'];
    for (let y = 0; y < 4; y++) for (let x = 0; x < 6; x++) { const X = x * 128, Y = y * 128; Q.fillStyle = fab[(x * 3 + y * 5) % 8]; Q.fillRect(X, Y, 128, 128); A.hatch(Q, X, Y, 128, 128, '#120e0a', { gap: 7, alpha: .2, len: 30 }); Q.fillStyle = fab[(x * 5 + y * 3 + 2) % 8]; if ((x + y) % 2) { Q.beginPath(); Q.arc(X + 64, Y + 64, 34, 0, 7); Q.fill(); } else Q.fillRect(X + 28, Y + 40, 72, 48); Q.strokeStyle = '#f7f1e0'; Q.lineWidth = 3; Q.setLineDash([9, 6]); Q.strokeRect(X + 6, Y + 6, 116, 116); Q.setLineDash([]); }
    sheet(5.4, 3.6, W / 2 - .05, 2.7, 2.7, q, { up: true, ry: -Math.PI / 2 });
    exhibit('quilt', W / 2 - .08, 1.9, 2.7, 2.1);

    // Srebrenica: cups on a white cloth
    block(3, .03, 2, 3.2, .016, 3.9, white, { cast: false });
    solid(1.7, 2.9, 4.7, 4.9);
    const cups = new THREE.InstancedMesh(new THREE.CylinderGeometry(.04, .028, .06, 10), new THREE.MeshLambertMaterial({ color: 0xfaf7ee }), 460);
    const dm = new THREE.Object3D();
    for (let i = 0; i < 460; i++) { dm.position.set(1.85 + (i % 26) * .107, .06, 3.02 + Math.floor(i / 26) * .106); dm.updateMatrix(); cups.setMatrixAt(i, dm.matrix); }
    cups.castShadow = true; scene.add(cups);
    exhibit('cups', 3.2, .25, 3.9, 1.5);

    // Hiroshima: strings of cranes
    const craneG = new THREE.ConeGeometry(.055, .15, 4), cranes = ['#d6453c', '#e9b23c', '#3f8fb0', '#4b8f6a', '#e58bb0', '#7a4aa8'];
    for (let s = 0; s < 14; s++) {
      const x = 5.3 + (s * 53 % 19) * .05, z = -2.9 + (s * 31 % 17) * .13, m = new THREE.MeshLambertMaterial({ color: cranes[s % 6] });
      const str = new THREE.Mesh(new THREE.CylinderGeometry(.004, .004, 4.2, 4), lam('#efe6d2', '#a5946f')); str.position.set(x, 4.3, z); scene.add(str);
      for (let n = 0; n < 16; n++) { const c = new THREE.Mesh(craneG, m); c.position.set(x, 2.3 + n * .25, z); c.rotation.set(1.3, n, .4); scene.add(c); }
    }
    room.solids.push([5.2, -3.1, 6.3, -.7]);
    exhibit('cranes', 5.7, 2, -1.9, 1.9);

    // Munich: a marker on a wall, a stone in the floor
    block(.26, 2.5, .12, -2.9, 1.25, -1.1, lam('#c9c4b4', '#5b5647'));
    block(.5, .5, .04, -2.9, 2.05, -1.03, lam('#d7b35a', '#6d4c10'), { ink: false, cast: false });
    solid(-3.1, -1.25, -2.7, -.95);
    block(.28, .02, .28, -3.5, .012, -.55, lam('#c99a35', '#6d4c10'), { cast: false });
    exhibit('munich', -2.9, 1.7, -1.0, 1.5);
    return room;
  }
  function concrete() {
    const c = A.mk(512, 512), g = c.getContext('2d');
    g.fillStyle = '#d6d2c6'; g.fillRect(0, 0, 512, 512);
    A.hatch(g, 0, 0, 512, 512, '#7f7a6c', { gap: 8, alpha: .14, len: 80 });
    g.strokeStyle = 'rgba(100,95,84,.5)'; g.lineWidth = 2; g.strokeRect(0, 0, 512, 512);
    return c;
  }

  const builders = { pharmacy, office, apartment, gallery };
  return { build(def) { return builders[def.id](def); } };
})();
