import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';

function makeCanvasTexture(width, height, drawFn) {
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  const ctx = c.getContext('2d');
  drawFn(ctx, width, height);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createRoadTexture() {
  const tex = makeCanvasTexture(512, 512, (ctx, w, h) => {
    // Sunlit warm-grey stylized asphalt
    ctx.fillStyle = '#5c636a';
    ctx.fillRect(0, 0, w, h);

    // Fine illustrated grain speckles
    for (let i = 0; i < 9000; i++) {
      const x = Math.random() * w;
      const y = Math.random() * h;
      const v = 74 + Math.floor(Math.random() * 40);
      ctx.fillStyle = `rgb(${v},${v + 2},${v + 4})`;
      ctx.fillRect(x, y, 2, 2);
    }

    // Subtle darker tire track bands for 5 lanes
    ctx.fillStyle = 'rgba(42, 48, 54, 0.22)';
    for (let lane = 0; lane < 5; lane++) {
      const cx = (lane + 0.5) * (w / 5);
      ctx.fillRect(cx - 22, 0, 14, h);
      ctx.fillRect(cx + 8, 0, 14, h);
    }

    // Crisp cream dashed lane lines
    ctx.fillStyle = '#fef3c7';
    for (let lane = 1; lane < 5; lane++) {
      const x = lane * (w / 5) - 4;
      for (let y = 12; y < h; y += 92) {
        ctx.fillRect(x, y, 8, 46);
      }
    }

    // Bold cream outer edge lines
    ctx.fillStyle = '#fef3c7';
    ctx.fillRect(8, 0, 9, h);
    ctx.fillRect(w - 17, 0, 9, h);
  });
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 36);
  tex.anisotropy = 8;
  return tex;
}

export function createCurbTexture() {
  const tex = makeCanvasTexture(64, 512, (ctx, w, h) => {
    const stripe = 32;
    for (let y = 0; y < h; y += stripe) {
      ctx.fillStyle = (y / stripe) % 2 === 0 ? '#f5c400' : '#181c20';
      ctx.fillRect(0, y, w, stripe);
    }
  });
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 140);
  tex.anisotropy = 4;
  return tex;
}

export function createZebraCrossingMesh(width = 19.2) {
  const tex = makeCanvasTexture(512, 128, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#fff8e7';
    const bars = 10;
    const step = w / bars;
    for (let i = 0; i < bars; i++) {
      ctx.fillRect(i * step + 8, 12, step - 18, h - 24);
    }
  });
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(width, 5.2),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.9, depthWrite: false })
  );
  mesh.rotation.x = -Math.PI * 0.5;
  mesh.position.y = 0.03;
  return mesh;
}

export function createAutoMesh({ bodyColor = 0xf5b700, lowerColor = 0x111317, stripeColor = 0xff7a00, isPlayer = false } = {}) {
  const g = new THREE.Group();
  const wheels = [];

  // Realistic materials matching the Bajaj RE Kaali-Peeli photo
  const blackBodyMat = new THREE.MeshPhysicalMaterial({
    color: lowerColor,
    roughness: 0.24,
    metalness: 0.25,
    clearcoat: 0.8,
    clearcoatRoughness: 0.18,
  });
  const yellowPaintMat = new THREE.MeshPhysicalMaterial({
    color: bodyColor,
    roughness: 0.28,
    metalness: 0.08,
    clearcoat: 0.65,
    clearcoatRoughness: 0.2,
  });
  const canopyMat = new THREE.MeshStandardMaterial({
    color: 0x17191d,
    roughness: 0.9,
    metalness: 0.02,
  });
  const stripeMat = new THREE.MeshStandardMaterial({ color: stripeColor, roughness: 0.35 });
  const pipingMat = new THREE.MeshBasicMaterial({ color: 0xf4f4f0 });
  const brownSeatMat = new THREE.MeshStandardMaterial({ color: 0x4a2e22, roughness: 0.72 });
  const frameBarMat = new THREE.MeshStandardMaterial({ color: 0x1a1c20, roughness: 0.4, metalness: 0.65 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xb8d4e0,
    roughness: 0.08,
    metalness: 0.15,
    transmission: 0.0,
    transparent: true,
    opacity: 0.42,
  });
  const rearWinMat = new THREE.MeshStandardMaterial({
    color: 0xdce8ee,
    roughness: 0.15,
    metalness: 0.25,
    transparent: true,
    opacity: 0.56,
  });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe6e9ed, roughness: 0.18, metalness: 0.88 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xd4d8de, roughness: 0.28, metalness: 0.78 });

  // Procedural tire tread texture
  const treadTex = makeCanvasTexture(128, 64, (ctx, w, h) => {
    ctx.fillStyle = '#141619';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#25292e';
    for (let x = 0; x < w; x += 12) {
      ctx.fillRect(x, 0, 5, h);
    }
    ctx.fillStyle = '#0a0b0d';
    ctx.fillRect(0, h * 0.32, w, 4);
    ctx.fillRect(0, h * 0.64, w, 4);
  });
  treadTex.wrapS = THREE.RepeatWrapping;
  treadTex.wrapT = THREE.RepeatWrapping;
  const tireMat = new THREE.MeshStandardMaterial({ map: treadTex, roughness: 0.9 });

  // === LOWER GLOSSY BLACK CHASSIS ===
  const floor = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.14, 2.38), blackBodyMat);
  floor.position.set(0, 0.32, 0.06);
  g.add(floor);

  // Rear engine compartment (sculpted glossy black metal)
  const rearBody = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.74, 1.05), blackBodyMat);
  rearBody.position.set(0, 0.68, 0.74);
  rearBody.castShadow = true;
  rearBody.receiveShadow = true;
  g.add(rearBody);

  // Slight sculpted rear engine hatch bulge
  const hatch = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.56, 0.12), blackBodyMat);
  hatch.position.set(0, 0.68, 1.28);
  g.add(hatch);

  // Rear louvered engine cooling vents
  const ventTex = makeCanvasTexture(256, 128, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    for (let i = 0; i < 6; i++) {
      const y = 14 + i * 18;
      ctx.fillStyle = '#050607';
      ctx.fillRect(24, y, 88, 9);
      ctx.fillRect(144, y, 88, 9);
      ctx.fillStyle = '#2a2f36';
      ctx.fillRect(24, y + 9, 88, 2);
      ctx.fillRect(144, y + 9, 88, 2);
    }
  });
  const vents = new THREE.Mesh(
    new THREE.PlaneGeometry(1.06, 0.48),
    new THREE.MeshBasicMaterial({ map: ventTex, transparent: true })
  );
  vents.position.set(0, 0.68, 1.35);
  g.add(vents);

  // Curved rear wheel arches & black rubber mudflaps
  [-0.78, 0.78].forEach((ax) => {
    const arch = new THREE.Mesh(
      new THREE.CylinderGeometry(0.38, 0.38, 0.24, 14, 1, false, 0, Math.PI),
      blackBodyMat
    );
    arch.rotation.z = Math.PI * 0.5;
    arch.rotation.x = -Math.PI * 0.5;
    arch.position.set(ax, 0.36, 0.78);
    g.add(arch);

    const flap = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.26, 0.04), canopyMat);
    flap.position.set(ax, 0.24, 1.16);
    flap.rotation.x = 0.14;
    g.add(flap);
  });

  // Low side entry door panels
  [-0.76, 0.76].forEach((sx) => {
    const sideLower = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.42, 0.85), blackBodyMat);
    sideLower.position.set(sx, 0.52, -0.05);
    g.add(sideLower);
  });

  // === YELLOW BELTLINE & WINDSHIELD SURROUND ===
  const frontCowl = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.62, 0.54), blackBodyMat);
  frontCowl.position.set(0, 0.66, -1.08);
  frontCowl.castShadow = true;
  g.add(frontCowl);

  // Yellow upper cowl wrap (iconic Kaali-Peeli split!)
  const yellowBelt = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.24, 0.62), isPlayer ? yellowPaintMat : stripeMat);
  yellowBelt.position.set(0, 1.04, -1.02);
  g.add(yellowBelt);

  // Subtle side yellow/rival trim strip at top of rear metal tub
  const rearBelt = new THREE.Mesh(new THREE.BoxGeometry(1.61, 0.07, 1.06), isPlayer ? yellowPaintMat : stripeMat);
  rearBelt.position.set(0, 1.02, 0.74);
  g.add(rearBelt);

  // Yellow front windshield frame with thin rubber gasket
  const wsOuter = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.76, 0.1), isPlayer ? yellowPaintMat : stripeMat);
  wsOuter.position.set(0, 1.46, -0.94);
  wsOuter.rotation.x = 0.16;
  g.add(wsOuter);

  const wsGasket = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.6, 0.11), frameBarMat);
  wsGasket.position.set(0, 1.46, -0.945);
  wsGasket.rotation.x = 0.16;
  g.add(wsGasket);

  const wsGlass = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.52, 0.12), glassMat);
  wsGlass.position.set(0, 1.46, -0.95);
  wsGlass.rotation.x = 0.16;
  g.add(wsGlass);

  // Front windshield wiper blade
  const wiper = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.44, 0.02), frameBarMat);
  wiper.position.set(-0.08, 1.44, -1.02);
  wiper.rotation.set(0.16, 0, -0.52);
  g.add(wiper);

  // Twin round glass headlights on sculpted front bezel
  const hlBezel = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.28, 0.16), blackBodyMat);
  hlBezel.position.set(0, 0.78, -1.36);
  g.add(hlBezel);
  [-0.44, 0.44].forEach((hx) => {
    const housing = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.14, 0.1, 14), chromeMat);
    housing.rotation.x = Math.PI * 0.5;
    housing.position.set(hx, 0.78, -1.43);
    g.add(housing);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.11, 14), new THREE.MeshBasicMaterial({ color: 0xfff8dc }));
    lens.position.set(hx, 0.78, -1.49);
    lens.rotation.y = Math.PI;
    g.add(lens);
  });

  // Amber front turn indicators
  [-0.48, 0.48].forEach((ix) => {
    const ind = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.07, 0.08), new THREE.MeshBasicMaterial({ color: 0xff7a00 }));
    ind.position.set(ix, 1.03, -1.32);
    g.add(ind);
  });

  // RE front emblem badge
  const reTex = makeCanvasTexture(64, 64, (ctx) => {
    ctx.fillStyle = '#111';
    ctx.fillRect(4, 4, 56, 56);
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, 56, 56);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 30px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('RE', 32, 34);
  });
  const reBadge = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.2), new THREE.MeshBasicMaterial({ map: reTex }));
  reBadge.position.set(0, 0.78, -1.46);
  reBadge.rotation.y = Math.PI;
  g.add(reBadge);

  // Curved front wheel mudguard
  const frontGuard = new THREE.Mesh(
    new THREE.CylinderGeometry(0.36, 0.36, 0.26, 12, 1, false, 0, Math.PI),
    blackBodyMat
  );
  frontGuard.rotation.z = Math.PI * 0.5;
  frontGuard.rotation.x = -Math.PI * 0.5;
  frontGuard.position.set(0, 0.36, -1.24);
  g.add(frontGuard);

  // === INTERIOR: BROWN VINYL SEATS & DRIVER ===
  const rearSeat = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.22, 0.52), brownSeatMat);
  rearSeat.position.set(0, 0.62, 0.42);
  g.add(rearSeat);
  const rearBack = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.48, 0.14), brownSeatMat);
  rearBack.position.set(0, 0.9, 0.66);
  g.add(rearBack);

  // Driver torso & head visible inside open cab
  const torso = new THREE.Mesh(
    new THREE.BoxGeometry(0.44, 0.54, 0.28),
    new THREE.MeshStandardMaterial({ color: isPlayer ? 0x1e40af : 0x475569, roughness: 0.78 })
  );
  torso.position.set(0, 1.04, -0.34);
  g.add(torso);
  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.16, 12, 10),
    new THREE.MeshStandardMaterial({ color: 0x6f432c, roughness: 0.8 })
  );
  head.position.set(0, 1.4, -0.34);
  g.add(head);

  // Open side tubular black roll-cage bars
  const barGeo = new THREE.CylinderGeometry(0.025, 0.025, 0.84, 6);
  [
    [-0.74, 1.42, -0.05],
    [0.74, 1.42, -0.05],
    [-0.74, 1.42, 0.55],
    [0.74, 1.42, 0.55],
  ].forEach(([bx, by, bz]) => {
    const bar = new THREE.Mesh(barGeo, frameBarMat);
    bar.position.set(bx, by, bz);
    g.add(bar);
  });

  // === MATTE BLACK REXINE FABRIC CANOPY WITH WHITE PIPING ===
  const roofCurve = new THREE.Mesh(
    new THREE.CylinderGeometry(0.8, 0.8, 2.24, 18, 1, false, 0, Math.PI),
    canopyMat
  );
  roofCurve.rotation.z = Math.PI * 0.5;
  roofCurve.rotation.y = Math.PI * 0.5;
  roofCurve.scale.set(1, 0.28, 1);
  roofCurve.position.set(0, 1.82, 0.16);
  roofCurve.castShadow = true;
  g.add(roofCurve);

  // Rear black fabric drop-back wall
  const rearCanvas = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.82, 0.18), canopyMat);
  rearCanvas.position.set(0, 1.42, 1.2);
  rearCanvas.castShadow = true;
  g.add(rearCanvas);

  // Clear horizontal rear plastic window (classic Bajaj RE!)
  const rearWinFrame = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.34, 0.04), pipingMat);
  rearWinFrame.position.set(0, 1.44, 1.29);
  g.add(rearWinFrame);
  const rearWin = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.28, 0.05), rearWinMat);
  rearWin.position.set(0, 1.44, 1.3);
  g.add(rearWin);

  // White stitched piping lines along rear canopy arch & sides
  const rearPipeTop = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.035, 0.035), pipingMat);
  rearPipeTop.position.set(0, 1.82, 1.28);
  g.add(rearPipeTop);
  const rearPipeBot = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.035, 0.035), pipingMat);
  rearPipeBot.position.set(0, 1.03, 1.28);
  g.add(rearPipeBot);
  [-0.78, 0.78].forEach((px) => {
    const sidePipe = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.8, 0.035), pipingMat);
    sidePipe.position.set(px, 1.42, 1.28);
    g.add(sidePipe);
  });

  // Side canvas quarter-panels behind the open door
  [-0.77, 0.77].forEach((sx) => {
    const qPanel = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.78, 0.68), canopyMat);
    qPanel.position.set(sx, 1.42, 0.88);
    g.add(qPanel);
  });

  // === REAR LICENSE PLATE, TAILLIGHTS & CHROME BUMPER ===
  const plateTex = makeCanvasTexture(128, 72, (ctx, w, h) => {
    ctx.fillStyle = '#f5b700';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#111';
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, w - 6, h - 6);
    ctx.fillStyle = '#111';
    ctx.font = '900 28px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(isPlayer ? 'MH 01' : 'MH 02', w / 2, 32);
    ctx.font = '800 24px sans-serif';
    ctx.fillText('2026', w / 2, 58);
  });
  const plate = new THREE.Mesh(
    new THREE.PlaneGeometry(0.5, 0.28),
    new THREE.MeshBasicMaterial({ map: plateTex })
  );
  plate.position.set(0, 0.38, 1.355);
  g.add(plate);

  // Realistic multi-lens taillights + additive red bloom halos
  const redHaloTex = makeCanvasTexture(128, 128, (ctx) => {
    const grd = ctx.createRadialGradient(64, 64, 6, 64, 64, 62);
    grd.addColorStop(0, 'rgba(255, 70, 50, 0.95)');
    grd.addColorStop(0.35, 'rgba(255, 40, 20, 0.45)');
    grd.addColorStop(1, 'rgba(255, 20, 0, 0)');
    ctx.fillStyle = grd;
    ctx.fillRect(0, 0, 128, 128);
  });
  const redHaloMat = new THREE.SpriteMaterial({
    map: redHaloTex,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    transparent: true,
    opacity: 0.72,
  });
  [-0.64, 0.64].forEach((tx) => {
    const hsg = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.16, 0.06), frameBarMat);
    hsg.position.set(tx, 0.56, 1.31);
    g.add(hsg);
    const red = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.11, 0.07), new THREE.MeshBasicMaterial({ color: 0xff3b30 }));
    red.position.set(tx + (tx > 0 ? 0.05 : -0.05), 0.56, 1.315);
    g.add(red);
    const amb = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.11, 0.07), new THREE.MeshBasicMaterial({ color: 0xf59e0b }));
    amb.position.set(tx + (tx > 0 ? -0.05 : 0.05), 0.56, 1.315);
    g.add(amb);
    const halo = new THREE.Sprite(redHaloMat);
    halo.position.set(tx, 0.56, 1.42);
    halo.scale.set(0.95, 0.95, 1);
    g.add(halo);
  });

  // Soft red taillight reflection streak on wet asphalt
  const streakTex = makeCanvasTexture(64, 128, (ctx) => {
    const grd = ctx.createLinearGradient(0, 0, 0, 128);
    grd.addColorStop(0, 'rgba(255, 50, 35, 0.52)');
    grd.addColorStop(0.55, 'rgba(255, 40, 25, 0.18)');
    grd.addColorStop(1, 'rgba(255, 30, 20, 0)');
    ctx.fillStyle = grd;
    ctx.fillRect(0, 0, 64, 128);
  });
  const streakMat = new THREE.MeshBasicMaterial({
    map: streakTex,
    blending: THREE.AdditiveBlending,
    transparent: true,
    depthWrite: false,
    opacity: 0.65,
  });
  [-0.62, 0.62].forEach((tx) => {
    const s = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 2.5), streakMat);
    s.rotation.x = -Math.PI * 0.5;
    s.position.set(tx, 0.035, 2.45);
    g.add(s);
  });

  // Chrome rear bumper bar
  const rearBumper = new THREE.Mesh(new THREE.BoxGeometry(1.46, 0.06, 0.08), chromeMat);
  rearBumper.position.set(0, 0.28, 1.38);
  g.add(rearBumper);

  // === ROUND CONVEX SIDE MIRRORS ===
  [-0.86, 0.86].forEach((mx) => {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.03, 0.03), frameBarMat);
    arm.position.set(mx * 0.9, 1.44, -0.78);
    g.add(arm);
    const mirror = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.04, 14), blackBodyMat);
    mirror.rotation.x = Math.PI * 0.5;
    mirror.position.set(mx, 1.44, -0.78);
    g.add(mirror);
  });

  // === METER FLAG ===
  const flagPivot = new THREE.Group();
  flagPivot.position.set(-0.82, 0.96, -0.78);
  const flagPole = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.4, 6), chromeMat);
  flagPole.position.y = 0.2;
  flagPivot.add(flagPole);
  const flagPlate = new THREE.Mesh(
    new THREE.BoxGeometry(0.04, 0.13, 0.22),
    new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.4 })
  );
  flagPlate.position.set(0, 0.35, 0.06);
  flagPivot.add(flagPlate);
  g.add(flagPivot);

  // === TREADED TIRES WITH SILVER STEEL DISH RIMS ===
  const wheelGeo = new THREE.CylinderGeometry(0.27, 0.27, 0.17, 18);
  wheelGeo.rotateZ(Math.PI * 0.5);
  const hubGeo = new THREE.CylinderGeometry(0.14, 0.14, 0.19, 12);
  hubGeo.rotateZ(Math.PI * 0.5);
  [
    [0, 0.27, -1.24],
    [-0.78, 0.27, 0.78],
    [0.78, 0.27, 0.78],
  ].forEach(([wx, wy, wz]) => {
    const wg = new THREE.Group();
    wg.position.set(wx, wy, wz);
    wg.add(new THREE.Mesh(wheelGeo, tireMat));
    wg.add(new THREE.Mesh(hubGeo, rimMat));
    g.add(wg);
    wheels.push(wg);
  });

  // Nitro boost flames
  const flameGroup = new THREE.Group();
  const flameMat = new THREE.MeshBasicMaterial({ color: 0xff7a00, transparent: true, opacity: 0.92 });
  const coreMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.95 });
  [-0.48, 0.48].forEach((fx) => {
    const outer = new THREE.Mesh(new THREE.ConeGeometry(0.2, 1.25, 8), flameMat);
    outer.rotation.x = Math.PI * 0.5;
    outer.position.set(fx, 0.34, 1.98);
    flameGroup.add(outer);
    const inner = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.76, 8), coreMat);
    inner.rotation.x = Math.PI * 0.5;
    inner.position.set(fx, 0.34, 1.78);
    flameGroup.add(inner);
  });
  flameGroup.visible = false;
  g.add(flameGroup);

  // Soft crisp ground shadow
  const blob = new THREE.Mesh(
    new THREE.PlaneGeometry(2.3, 3.4),
    new THREE.MeshBasicMaterial({ color: 0x0d1b24, transparent: true, opacity: 0.34, depthWrite: false })
  );
  blob.rotation.x = -Math.PI * 0.5;
  blob.position.y = 0.03;
  g.add(blob);

  return { group: g, wheels, flagPivot, flameGroup };
}

export function createBestBusMesh(routeLabel = '103') {
  const g = new THREE.Group();
  const redMat = new THREE.MeshPhysicalMaterial({ color: 0xcc1f24, roughness: 0.34, metalness: 0.14, clearcoat: 0.65 });
  const creamMat = new THREE.MeshStandardMaterial({ color: 0xf7e4b2, roughness: 0.45 });
  const winGlowMat = new THREE.MeshBasicMaterial({ color: 0xffeec2 });
  const mullionMat = new THREE.MeshStandardMaterial({ color: 0x1a1c20, roughness: 0.5 });

  // Tall double-decker body
  const body = new THREE.Mesh(new THREE.BoxGeometry(2.55, 4.15, 8.2), redMat);
  body.position.set(0, 2.52, 0);
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // Cream roof cap & deck divider band
  const roof = new THREE.Mesh(new THREE.BoxGeometry(2.48, 0.22, 8.1), creamMat);
  roof.position.set(0, 4.68, 0);
  g.add(roof);

  const midBand = new THREE.Mesh(new THREE.BoxGeometry(2.59, 0.24, 8.26), creamMat);
  midBand.position.set(0, 2.58, 0);
  g.add(midBand);

  // Illuminated lower & upper deck window strips with mullions
  [1.72, 3.55].forEach((wy) => {
    const winTex = makeCanvasTexture(512, 96, (ctx, w, h) => {
      ctx.fillStyle = '#fff1cc';
      ctx.fillRect(0, 0, w, h);
      // Warm interior glow variation + vertical mullions
      for (let i = 0; i < 8; i++) {
        const x = i * 64;
        ctx.fillStyle = i % 3 === 0 ? 'rgba(255, 224, 150, 0.5)' : 'rgba(255, 245, 220, 0.85)';
        ctx.fillRect(x + 8, 10, 48, h - 20);
        // Subtle passenger silhouette
        if (i % 2 === 0) {
          ctx.fillStyle = 'rgba(40, 28, 22, 0.42)';
          ctx.beginPath();
          ctx.arc(x + 32, 46, 12, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillRect(x + 20, 58, 24, 30);
        }
        ctx.fillStyle = '#181c20';
        ctx.fillRect(x, 0, 8, h);
      }
      ctx.fillStyle = '#181c20';
      ctx.fillRect(w - 8, 0, 8, h);
    });
    const wMat = new THREE.MeshBasicMaterial({ map: winTex });
    [-1.29, 1.29].forEach((sx) => {
      const side = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 1.05), wMat);
      side.position.set(sx, wy, 0);
      side.rotation.y = sx > 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
      g.add(side);
    });
  });

  // Rear window + route board
  const rearWin = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.9), winGlowMat);
  rearWin.position.set(0, 3.55, 4.12);
  g.add(rearWin);

  const boardTex = makeCanvasTexture(256, 64, (ctx, w, h) => {
    ctx.fillStyle = '#0d3b46';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#ffcb05';
    ctx.font = 'bold 34px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`BEST  ${routeLabel}`, w / 2, h / 2 + 2);
  });
  const board = new THREE.Mesh(
    new THREE.PlaneGeometry(1.9, 0.44),
    new THREE.MeshBasicMaterial({ map: boardTex })
  );
  board.position.set(0, 2.58, 4.13);
  g.add(board);

  // Rear glowing red taillights
  [-0.96, 0.96].forEach((tx) => {
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.22, 0.08), new THREE.MeshBasicMaterial({ color: 0xff3b30 }));
    tl.position.set(tx, 0.92, 4.12);
    g.add(tl);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.28, 0.05), mullionMat);
    frame.position.set(tx, 0.92, 4.1);
    g.add(frame);
  });

  const wg = new THREE.CylinderGeometry(0.48, 0.48, 0.3, 14);
  wg.rotateZ(Math.PI * 0.5);
  const wMat = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.9 });
  [
    [-1.2, 0.48, -2.55],
    [1.2, 0.48, -2.55],
    [-1.2, 0.48, 2.45],
    [1.2, 0.48, 2.45],
  ].forEach(([wx, wy, wz]) => {
    const m = new THREE.Mesh(wg, wMat);
    m.position.set(wx, wy, wz);
    g.add(m);
  });

  return g;
}

export function createTaxiMesh() {
  const g = new THREE.Group();
  const blackMat = new THREE.MeshStandardMaterial({ color: 0x181c20, roughness: 0.4, metalness: 0.2 });
  const yellowMat = new THREE.MeshStandardMaterial({ color: 0xffbe0b, roughness: 0.4, metalness: 0.08 });
  const winMat = new THREE.MeshStandardMaterial({ color: 0x2a3b4c, roughness: 0.2, metalness: 0.6 });

  const base = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.72, 4.1), blackMat);
  base.position.set(0, 0.64, 0);
  base.castShadow = true;
  g.add(base);

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.64, 2.15), yellowMat);
  cabin.position.set(0, 1.3, 0.15);
  cabin.castShadow = true;
  g.add(cabin);

  const glass = new THREE.Mesh(new THREE.BoxGeometry(1.69, 0.44, 1.92), winMat);
  glass.position.set(0, 1.28, 0.15);
  g.add(glass);

  const rack = new THREE.Mesh(
    new THREE.BoxGeometry(1.18, 0.08, 1.22),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.4, metalness: 0.6 })
  );
  rack.position.set(0, 1.68, 0.2);
  g.add(rack);

  [-0.7, 0.7].forEach((tx) => {
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, 0.08), new THREE.MeshBasicMaterial({ color: 0xff2d2d }));
    tl.position.set(tx, 0.68, 2.06);
    g.add(tl);
  });

  const wg = new THREE.CylinderGeometry(0.32, 0.32, 0.2, 12);
  wg.rotateZ(Math.PI * 0.5);
  const wMat = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.9 });
  [
    [-0.92, 0.32, -1.28],
    [0.92, 0.32, -1.28],
    [-0.92, 0.32, 1.25],
    [0.92, 0.32, 1.25],
  ].forEach(([wx, wy, wz]) => {
    const m = new THREE.Mesh(wg, wMat);
    m.position.set(wx, wy, wz);
    g.add(m);
  });

  return g;
}

const SCOOTER_BRANDS = [
  { name: 'twiggy', boxColor: 0xf97316, jacket: 0xfb923c, helmet: 0x1e293b, body: 0x334155 },
  { name: 'chomato', boxColor: 0xe11d48, jacket: 0xef4444, helmet: 0xf43f5e, body: 0x1f2937 },
  { name: 'papido', boxColor: 0xfacc15, jacket: 0x1e3a8a, helmet: 0xfacc15, body: 0x1e3a8a },
];

export function createScooterMesh() {
  const brand = SCOOTER_BRANDS[Math.floor(Math.random() * SCOOTER_BRANDS.length)];
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: brand.body, roughness: 0.45 });
  const jacketMat = new THREE.MeshStandardMaterial({ color: brand.jacket, roughness: 0.65 });
  const helmetMat = new THREE.MeshStandardMaterial({ color: brand.helmet, roughness: 0.3, metalness: 0.15 });
  const boxMat = new THREE.MeshStandardMaterial({ color: brand.boxColor, roughness: 0.4 });

  // Scooter chassis
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.56, 1.58), bodyMat);
  body.position.set(0, 0.5, 0);
  body.castShadow = true;
  g.add(body);

  // Rider torso + shoulders
  const rider = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.64, 0.36), jacketMat);
  rider.position.set(0, 1.12, -0.05);
  rider.castShadow = true;
  g.add(rider);

  // Helmet
  const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.21, 12, 10), helmetMat);
  helmet.position.set(0, 1.58, -0.05);
  helmet.castShadow = true;
  g.add(helmet);

  // Branded delivery box with crisp label texture
  const boxTex = makeCanvasTexture(256, 200, (ctx, w, h) => {
    ctx.fillStyle = '#' + brand.boxColor.toString(16).padStart(6, '0');
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, w - 16, h - 16);
    ctx.fillStyle = brand.name === 'papido' ? '#1e3a8a' : '#fff8e7';
    ctx.font = 'italic 900 54px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(brand.name, w / 2, h / 2 + 4);
  });
  const boxBackMat = new THREE.MeshBasicMaterial({ map: boxTex });
  const box = new THREE.Mesh(
    new THREE.BoxGeometry(0.84, 0.72, 0.64),
    [boxMat, boxMat, boxMat, boxMat, boxBackMat, boxMat]
  );
  box.position.set(0, 1.14, 0.5);
  box.castShadow = true;
  g.add(box);

  // White rear license plate
  const plateTex = makeCanvasTexture(96, 44, (ctx, w, h) => {
    ctx.fillStyle = '#fff8e7';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#111';
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, w - 4, h - 4);
    ctx.fillStyle = '#111';
    ctx.font = 'bold 20px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('MH01', w / 2, h / 2 + 1);
  });
  const plate = new THREE.Mesh(
    new THREE.PlaneGeometry(0.42, 0.19),
    new THREE.MeshBasicMaterial({ map: plateTex })
  );
  plate.position.set(0, 0.44, 0.8);
  g.add(plate);

  // Taillight
  const tl = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.1, 0.06), new THREE.MeshBasicMaterial({ color: 0xff3b30 }));
  tl.position.set(0, 0.62, 0.8);
  g.add(tl);

  // Wheels
  const wg = new THREE.CylinderGeometry(0.26, 0.26, 0.16, 12);
  wg.rotateZ(Math.PI * 0.5);
  const wMat = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.9 });
  [
    [0, 0.26, -0.58],
    [0, 0.26, 0.58],
  ].forEach(([wx, wy, wz]) => {
    const m = new THREE.Mesh(wg, wMat);
    m.position.set(wx, wy, wz);
    g.add(m);
  });

  // Ground shadow
  const blob = new THREE.Mesh(
    new THREE.CircleGeometry(0.9, 14),
    new THREE.MeshBasicMaterial({ color: 0x0d1b24, transparent: true, opacity: 0.3, depthWrite: false })
  );
  blob.rotation.x = -Math.PI * 0.5;
  blob.position.y = 0.03;
  g.add(blob);

  return g;
}

export function createPotholeMesh() {
  const g = new THREE.Group();
  const outer = new THREE.Mesh(
    new THREE.CircleGeometry(1.22, 12),
    new THREE.MeshBasicMaterial({ color: 0x26292d })
  );
  outer.rotation.x = -Math.PI * 0.5;
  outer.position.y = 0.02;
  g.add(outer);

  const puddle = new THREE.Mesh(
    new THREE.CircleGeometry(0.8, 12),
    new THREE.MeshStandardMaterial({ color: 0x3b4d5c, roughness: 0.18, metalness: 0.75 })
  );
  puddle.rotation.x = -Math.PI * 0.5;
  puddle.position.y = 0.03;
  g.add(puddle);

  const rim = new THREE.Mesh(
    new THREE.RingGeometry(1.08, 1.28, 14),
    new THREE.MeshBasicMaterial({ color: 0xffcb05, side: THREE.DoubleSide, transparent: true, opacity: 0.8 })
  );
  rim.rotation.x = -Math.PI * 0.5;
  rim.position.y = 0.035;
  g.add(rim);

  // Floating yellow warning triangle billboard above pothole!
  const triTex = makeCanvasTexture(128, 128, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.beginPath();
    ctx.moveTo(w / 2, 12);
    ctx.lineTo(w - 12, h - 14);
    ctx.lineTo(12, h - 14);
    ctx.closePath();
    ctx.fillStyle = '#ffcb05';
    ctx.fill();
    ctx.lineWidth = 8;
    ctx.strokeStyle = '#181c20';
    ctx.stroke();
    ctx.fillStyle = '#181c20';
    ctx.font = '900 66px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('!', w / 2, h - 30);
  });
  const warn = new THREE.Mesh(
    new THREE.PlaneGeometry(1.1, 1.1),
    new THREE.MeshBasicMaterial({ map: triTex, transparent: true, side: THREE.DoubleSide })
  );
  warn.position.set(0, 1.4, 0);
  g.add(warn);

  return g;
}

export function createBoostPickupMesh() {
  const g = new THREE.Group();
  // Hexagonal Emerald Lightning emblem matching the arcade style!
  const hexTex = makeCanvasTexture(256, 256, (ctx, w, h) => {
    const cx = w / 2;
    const cy = h / 2;
    const drawHex = (r, fill, stroke, lw) => {
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI / 3) * i - Math.PI / 2;
        const x = cx + Math.cos(a) * r;
        const y = cy + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      if (fill) {
        ctx.fillStyle = fill;
        ctx.fill();
      }
      if (stroke) {
        ctx.strokeStyle = stroke;
        ctx.lineWidth = lw;
        ctx.stroke();
      }
    };
    drawHex(112, '#0d3b46', '#ffcb05', 14);
    drawHex(92, '#10b981', '#fff8e7', 8);

    // Crisp lightning bolt
    ctx.beginPath();
    ctx.moveTo(cx + 12, cy - 58);
    ctx.lineTo(cx - 32, cy + 8);
    ctx.lineTo(cx + 2, cy + 8);
    ctx.lineTo(cx - 16, cy + 60);
    ctx.lineTo(cx + 34, cy - 10);
    ctx.lineTo(cx, cy - 10);
    ctx.closePath();
    ctx.fillStyle = '#fff8e7';
    ctx.fill();
    ctx.strokeStyle = '#0d3b46';
    ctx.lineWidth = 6;
    ctx.stroke();
  });

  const badge = new THREE.Mesh(
    new THREE.PlaneGeometry(2.15, 2.15),
    new THREE.MeshBasicMaterial({ map: hexTex, transparent: true, side: THREE.DoubleSide })
  );
  badge.position.y = 1.65;
  g.add(badge);

  return { group: g, core: badge, ring: badge };
}

export function createBuntingMesh(width = 23) {
  const g = new THREE.Group();
  const rope = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.05, width, 6),
    new THREE.MeshBasicMaterial({ color: 0x262626 })
  );
  rope.rotation.z = Math.PI * 0.5;
  rope.position.set(0, 7.6, 0);
  g.add(rope);

  const colors = [0xe11d48, 0xffcb05, 0x0d9488, 0xf97316, 0xfff8e7];
  const count = 14;
  const flagGeo = new THREE.ConeGeometry(0.45, 0.95, 3);
  flagGeo.rotateX(Math.PI);
  for (let i = 0; i < count; i++) {
    const t = i / (count - 1);
    const fx = -width / 2 + 1.2 + t * (width - 2.4);
    const sag = Math.sin(t * Math.PI) * 0.95;
    const fl = new THREE.Mesh(
      flagGeo,
      new THREE.MeshBasicMaterial({ color: colors[i % colors.length], side: THREE.DoubleSide })
    );
    fl.position.set(fx, 7.15 - sag, 0);
    g.add(fl);
  }
  return g;
}

export function createMarketStallMesh(stripeColor = 0xdc2626) {
  const g = new THREE.Group();
  const awningTex = makeCanvasTexture(256, 128, (ctx, w, h) => {
    const col = '#' + stripeColor.toString(16).padStart(6, '0');
    const stripes = 8;
    const sw = w / stripes;
    for (let i = 0; i < stripes; i++) {
      ctx.fillStyle = i % 2 === 0 ? col : '#fff8e7';
      ctx.fillRect(i * sw, 0, sw, h);
    }
  });
  const awning = new THREE.Mesh(
    new THREE.BoxGeometry(4.6, 0.18, 9.5),
    new THREE.MeshStandardMaterial({ map: awningTex, roughness: 0.7 })
  );
  awning.position.set(0, 3.2, 0);
  awning.rotation.z = 0.22;
  g.add(awning);

  // Flower baskets underneath
  const flowerColors = [0xf59e0b, 0xec4899, 0xfef08a, 0xf97316];
  for (let bz = -3.4; bz <= 3.4; bz += 1.7) {
    const basket = new THREE.Mesh(
      new THREE.CylinderGeometry(0.62, 0.45, 0.55, 8),
      new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.9 })
    );
    basket.position.set(-1.1, 0.5, bz);
    g.add(basket);
    const blooms = new THREE.Mesh(
      new THREE.SphereGeometry(0.58, 8, 6),
      new THREE.MeshStandardMaterial({ color: flowerColors[Math.floor(Math.random() * flowerColors.length)], roughness: 0.8 })
    );
    blooms.position.set(-1.1, 0.95, bz);
    blooms.scale.y = 0.65;
    g.add(blooms);
  }
  return g;
}

export function createTrafficSignalMesh() {
  const g = new THREE.Group();
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5, metalness: 0.5 });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 7.6, 8), poleMat);
  pole.position.set(0, 3.8, 0);
  g.add(pole);

  const arm = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.22, 0.22), poleMat);
  arm.position.set(-2.6, 7.1, 0);
  g.add(arm);

  const box = new THREE.Mesh(new THREE.BoxGeometry(0.58, 1.5, 0.42), poleMat);
  box.position.set(-4.2, 6.2, 0);
  g.add(box);

  [
    [6.65, 0xef4444],
    [6.2, 0xf59e0b],
    [5.75, 0x22c55e],
  ].forEach(([ly, col]) => {
    const bulb = new THREE.Mesh(new THREE.CircleGeometry(0.17, 10), new THREE.MeshBasicMaterial({ color: col }));
    bulb.position.set(-4.2, ly, 0.22);
    g.add(bulb);
  });
  return g;
}

export function createChevronSignMesh() {
  const tex = makeCanvasTexture(256, 128, (ctx, w, h) => {
    ctx.fillStyle = '#ffcb05';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#0d3b46';
    for (let x = 20; x < w; x += 82) {
      ctx.beginPath();
      ctx.moveTo(x, 12);
      ctx.lineTo(x + 42, 12);
      ctx.lineTo(x + 70, h / 2);
      ctx.lineTo(x + 42, h - 12);
      ctx.lineTo(x, h - 12);
      ctx.lineTo(x + 28, h / 2);
      ctx.closePath();
      ctx.fill();
    }
  });
  const m = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 1.15, 0.16),
    new THREE.MeshBasicMaterial({ map: tex })
  );
  m.position.y = 1.2;
  return m;
}

export function createPalmTreeMesh(scale = 1) {
  const g = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x7c5338, roughness: 0.9 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x2a8c4a, roughness: 0.72, side: THREE.DoubleSide });

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.36, 7.5, 7), trunkMat);
  trunk.position.y = 3.75;
  trunk.rotation.z = (Math.random() - 0.5) * 0.12;
  trunk.castShadow = true;
  g.add(trunk);

  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2;
    const frond = new THREE.Mesh(new THREE.ConeGeometry(0.85, 3.8, 4), leafMat);
    frond.position.set(Math.cos(angle) * 1.4, 7.2, Math.sin(angle) * 1.4);
    frond.rotation.z = -Math.PI * 0.38;
    frond.rotation.y = -angle;
    g.add(frond);
  }
  g.scale.setScalar(scale);
  return g;
}

export function createGantrySign(topLine, bottomLine, width = 22) {
  const g = new THREE.Group();
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.4, metalness: 0.6 });

  [-width / 2, width / 2].forEach((px) => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 8.6, 8), steelMat);
    pole.position.set(px, 4.3, 0);
    pole.castShadow = true;
    g.add(pole);
  });

  const bar = new THREE.Mesh(new THREE.BoxGeometry(width + 0.8, 0.45, 0.45), steelMat);
  bar.position.set(0, 7.4, 0);
  g.add(bar);

  const signTex = makeCanvasTexture(1024, 220, (ctx, w, h) => {
    ctx.fillStyle = '#0d5c46';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#fff8e7';
    ctx.lineWidth = 10;
    ctx.strokeRect(12, 12, w - 24, h - 24);
    ctx.fillStyle = '#fff8e7';
    ctx.textAlign = 'center';
    ctx.font = 'bold 58px sans-serif';
    ctx.fillText(topLine, w / 2, 92);
    ctx.fillStyle = '#ffcb05';
    ctx.font = 'bold 64px sans-serif';
    ctx.fillText(bottomLine, w / 2, 168);
  });
  const board = new THREE.Mesh(
    new THREE.BoxGeometry(12.5, 2.7, 0.28),
    new THREE.MeshBasicMaterial({ map: signTex })
  );
  board.position.set(0, 7.8, 0.2);
  g.add(board);

  return g;
}

export function createFinishArch(width = 21) {
  const g = new THREE.Group();
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x0d3b46, roughness: 0.4 });
  [-width / 2, width / 2].forEach((px) => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.44, 10, 10), poleMat);
    pole.position.set(px, 5, 0);
    g.add(pole);
  });

  const tex = makeCanvasTexture(512, 128, (ctx, w, h) => {
    const sq = 32;
    for (let y = 0; y < h; y += sq) {
      for (let x = 0; x < w; x += sq) {
        ctx.fillStyle = (x / sq + y / sq) % 2 === 0 ? '#0d3b46' : '#fff8e7';
        ctx.fillRect(x, y, sq, sq);
      }
    }
    ctx.fillStyle = '#ffcb05';
    ctx.fillRect(w * 0.22, h * 0.2, w * 0.56, h * 0.6);
    ctx.strokeStyle = '#0d3b46';
    ctx.lineWidth = 6;
    ctx.strokeRect(w * 0.22, h * 0.2, w * 0.56, h * 0.6);
    ctx.fillStyle = '#0d3b46';
    ctx.font = '900 46px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('FINISH', w / 2, h / 2 + 2);
  });
  const banner = new THREE.Mesh(
    new THREE.BoxGeometry(width + 0.6, 2.5, 0.55),
    new THREE.MeshBasicMaterial({ map: tex })
  );
  banner.position.set(0, 8.8, 0);
  g.add(banner);

  return g;
}

export function createGatewayOfIndiaMesh() {
  const g = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0xd9a86c, roughness: 0.78, metalness: 0.04 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xb68149, roughness: 0.75 });
  const darkArchMat = new THREE.MeshStandardMaterial({ color: 0x3b2a1a, roughness: 0.9 });

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(36, 1.8, 18), trimMat);
  plinth.position.set(0, 0.9, 0);
  g.add(plinth);

  [-9.5, 9.5].forEach((px) => {
    const pier = new THREE.Mesh(new THREE.BoxGeometry(8.5, 19, 10), stoneMat);
    pier.position.set(px, 11.3, 0);
    pier.castShadow = true;
    g.add(pier);
    const recess = new THREE.Mesh(new THREE.BoxGeometry(3.4, 9.5, 10.4), darkArchMat);
    recess.position.set(px, 8.2, 0);
    g.add(recess);
  });

  const upperBlock = new THREE.Mesh(new THREE.BoxGeometry(27.6, 7.6, 10.2), stoneMat);
  upperBlock.position.set(0, 21.8, 0);
  upperBlock.castShadow = true;
  g.add(upperBlock);

  const archRing = new THREE.Mesh(new THREE.TorusGeometry(5.2, 1.15, 8, 24, Math.PI), trimMat);
  archRing.position.set(0, 14.5, 4.9);
  g.add(archRing);
  const archRingBack = archRing.clone();
  archRingBack.position.z = -4.9;
  g.add(archRingBack);

  const cornice = new THREE.Mesh(new THREE.BoxGeometry(29.2, 1.3, 11.4), trimMat);
  cornice.position.set(0, 25.8, 0);
  g.add(cornice);

  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(5.6, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.55),
    trimMat
  );
  dome.position.set(0, 26.2, 0);
  g.add(dome);
  const finial = new THREE.Mesh(new THREE.ConeGeometry(0.65, 3.6, 8), trimMat);
  finial.position.set(0, 32.8, 0);
  g.add(finial);

  [
    [-12.2, -4.4],
    [12.2, -4.4],
    [-12.2, 4.4],
    [12.2, 4.4],
  ].forEach(([tx, tz]) => {
    const turret = new THREE.Mesh(new THREE.CylinderGeometry(1.65, 1.85, 28, 8), stoneMat);
    turret.position.set(tx, 15.8, tz);
    g.add(turret);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(1.85, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.6), trimMat);
    cap.position.set(tx, 29.8, tz);
    g.add(cap);
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.28, 2.2, 6), trimMat);
    spike.position.set(tx, 32.2, tz);
    g.add(spike);
  });

  return g;
}

export function createCstStationMesh() {
  const g = new THREE.Group();
  const sandMat = new THREE.MeshStandardMaterial({ color: 0xcc8c66, roughness: 0.72 });
  const creamMat = new THREE.MeshStandardMaterial({ color: 0xf7e6d0, roughness: 0.68 });
  const domeMat = new THREE.MeshStandardMaterial({ color: 0x914c38, roughness: 0.6 });
  const glowWinMat = new THREE.MeshBasicMaterial({ color: 0xffe4a3 });

  const wing = new THREE.Mesh(new THREE.BoxGeometry(58, 16, 14), sandMat);
  wing.position.set(0, 8, 0);
  g.add(wing);

  [6.5, 11.8, 16.2].forEach((hy) => {
    const band = new THREE.Mesh(new THREE.BoxGeometry(58.8, 0.75, 14.6), creamMat);
    band.position.set(0, hy, 0);
    g.add(band);
  });

  for (let wx = -24; wx <= 24; wx += 6) {
    if (Math.abs(wx) < 5) continue;
    const win = new THREE.Mesh(new THREE.BoxGeometry(2.4, 3.6, 14.4), glowWinMat);
    win.position.set(wx, 9.2, 0);
    g.add(win);
  }

  const baseTower = new THREE.Mesh(new THREE.CylinderGeometry(8.2, 9.2, 12, 8), creamMat);
  baseTower.position.set(0, 21.5, 0);
  g.add(baseTower);

  const mainDome = new THREE.Mesh(
    new THREE.SphereGeometry(8.0, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58),
    domeMat
  );
  mainDome.position.set(0, 27.2, 0);
  g.add(mainDome);

  const spire = new THREE.Mesh(new THREE.ConeGeometry(1.1, 7.5, 8), creamMat);
  spire.position.set(0, 38.2, 0);
  g.add(spire);

  [-24, -12, 12, 24].forEach((sx, idx) => {
    const h = idx === 1 || idx === 2 ? 25 : 22;
    const t = new THREE.Mesh(new THREE.BoxGeometry(4.2, h, 4.2), sandMat);
    t.position.set(sx, h / 2, 5.2);
    g.add(t);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(3.2, 8.5, 4), domeMat);
    roof.rotation.y = Math.PI * 0.25;
    roof.position.set(sx, h + 4.1, 5.2);
    g.add(roof);
  });

  return g;
}

// Procedural wet asphalt puddle roughnessMap (dark smooth puddles reflect streetlights & taillights!)
export function createWetRoadRoughnessMap() {
  const tex = makeCanvasTexture(256, 256, (ctx, w, h) => {
    // Damp tarmac base (~0.62 roughness)
    ctx.fillStyle = '#9e9e9e';
    ctx.fillRect(0, 0, w, h);

    // Subtle tire sheen strips
    ctx.fillStyle = '#686868';
    for (let lane = 0; lane < 5; lane++) {
      const cx = (lane + 0.5) * (w / 5);
      ctx.fillRect(cx - 12, 0, 24, h);
    }

    // Mirror-smooth dark rain puddles (~0.08–0.18 roughness)
    for (let i = 0; i < 24; i++) {
      const px = Math.random() * w;
      const py = Math.random() * h;
      const rx = 14 + Math.random() * 28;
      const ry = 20 + Math.random() * 44;
      const grd = ctx.createRadialGradient(px, py, 2, px, py, Math.max(rx, ry));
      grd.addColorStop(0, '#141414');
      grd.addColorStop(0.55, '#2b2b2b');
      grd.addColorStop(1, 'rgba(158,158,158,0)');
      ctx.fillStyle = grd;
      ctx.beginPath();
      ctx.ellipse(px, py, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  });
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 22);
  return tex;
}

// Overhead warm golden fairy string lights across Mumbai streets
export function createStringLightsMesh(width = 23) {
  const g = new THREE.Group();
  const wireMat = new THREE.MeshBasicMaterial({ color: 0x1e2024 });
  const bulbTex = makeCanvasTexture(64, 64, (ctx) => {
    const grd = ctx.createRadialGradient(32, 32, 3, 32, 32, 30);
    grd.addColorStop(0, 'rgba(255, 248, 210, 1)');
    grd.addColorStop(0.3, 'rgba(255, 210, 120, 0.72)');
    grd.addColorStop(1, 'rgba(255, 160, 60, 0)');
    ctx.fillStyle = grd;
    ctx.fillRect(0, 0, 64, 64);
  });
  const bulbMat = new THREE.SpriteMaterial({
    map: bulbTex,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    transparent: true,
    opacity: 0.92,
  });

  [0, 3.2].forEach((zOff, row) => {
    const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, width, 4), wireMat);
    wire.rotation.z = Math.PI * 0.5;
    wire.position.set(0, 8.2 + row * 0.45, zOff);
    g.add(wire);
    const count = 13;
    for (let i = 0; i < count; i++) {
      const t = i / (count - 1);
      const x = -width / 2 + 1 + t * (width - 2);
      const sag = Math.sin(t * Math.PI) * 1.1;
      const bulb = new THREE.Sprite(bulbMat);
      bulb.position.set(x, 8.05 + row * 0.45 - sag, zOff);
      bulb.scale.set(0.85, 0.85, 1);
      g.add(bulb);
    }
  });
  return g;
}

const SHOP_SIGNS = [
  { bg: '#14532d', fg: '#fde047', text: 'चहा' },
  { bg: '#991b1b', fg: '#fff8e7', text: 'वाडा' },
  { bg: '#1e3a8a', fg: '#fde047', text: 'किराणा' },
  { bg: '#86198f', fg: '#fff8e7', text: 'मेडिकल' },
  { bg: '#b45309', fg: '#fff8e7', text: 'हॉटेल' },
  { bg: '#0f766e', fg: '#fef08a', text: 'बेकरी' },
];

export function createGlowingShopSignMesh() {
  const s = SHOP_SIGNS[Math.floor(Math.random() * SHOP_SIGNS.length)];
  const tex = makeCanvasTexture(128, 256, (ctx, w, h) => {
    ctx.fillStyle = s.bg;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = s.fg;
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, w - 16, h - 16);
    ctx.fillStyle = s.fg;
    ctx.font = 'bold 42px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const chars = Array.from(s.text);
    const step = (h - 48) / Math.max(1, chars.length);
    chars.forEach((ch, idx) => {
      ctx.fillText(ch, w / 2, 34 + idx * step + step * 0.45);
    });
  });
  const m = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 2.4, 0.16),
    new THREE.MeshBasicMaterial({ map: tex })
  );
  return m;
}
