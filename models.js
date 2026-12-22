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
    ctx.fillStyle = '#2c3038';
    ctx.fillRect(0, 0, w, h);

    // Asphalt grain
    for (let i = 0; i < 6000; i++) {
      const x = Math.random() * w;
      const y = Math.random() * h;
      const v = 34 + Math.floor(Math.random() * 28);
      ctx.fillStyle = `rgb(${v},${v + 2},${v + 6})`;
      ctx.fillRect(x, y, 2, 2);
    }

    // Subtle tire wear bands for 5 lanes
    ctx.fillStyle = 'rgba(18, 20, 24, 0.28)';
    for (let lane = 0; lane < 5; lane++) {
      const cx = (lane + 0.5) * (w / 5);
      ctx.fillRect(cx - 20, 0, 12, h);
      ctx.fillRect(cx + 8, 0, 12, h);
    }

    // Dashed lane lines
    ctx.fillStyle = 'rgba(255, 248, 225, 0.72)';
    for (let lane = 1; lane < 5; lane++) {
      const x = lane * (w / 5) - 3;
      for (let y = 16; y < h; y += 96) {
        ctx.fillRect(x, y, 6, 48);
      }
    }

    // Yellow outer edge stripes
    ctx.fillStyle = '#f5b700';
    ctx.fillRect(6, 0, 10, h);
    ctx.fillRect(w - 16, 0, 10, h);
  });
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 36);
  tex.anisotropy = 8;
  return tex;
}

export function createAutoMesh({ bodyColor = 0xf5b700, lowerColor = 0x181a1f, stripeColor = 0xff7a00, isPlayer = false } = {}) {
  const g = new THREE.Group();
  const wheels = [];

  const blackMat = new THREE.MeshStandardMaterial({ color: lowerColor, roughness: 0.35, metalness: 0.35 });
  const yellowMat = new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.32, metalness: 0.12 });
  const stripeMat = new THREE.MeshStandardMaterial({ color: stripeColor, roughness: 0.35 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0xaad8e6,
    roughness: 0.08,
    metalness: 0.7,
    transparent: true,
    opacity: 0.72,
  });
  const rubberMat = new THREE.MeshStandardMaterial({ color: 0x121212, roughness: 0.85 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xd9dde2, roughness: 0.3, metalness: 0.8 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe6e8eb, roughness: 0.2, metalness: 0.85 });

  // Shadow/chassis body
  const lower = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.56, 2.55), blackMat);
  lower.position.set(0, 0.58, 0.08);
  lower.castShadow = true;
  lower.receiveShadow = true;
  g.add(lower);

  // Rear fenders
  const fenderGeo = new THREE.BoxGeometry(1.68, 0.24, 0.92);
  const rearFender = new THREE.Mesh(fenderGeo, yellowMat);
  rearFender.position.set(0, 0.5, 0.72);
  g.add(rearFender);

  // Nose cone (front curved hood)
  const nose = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.56, 0.65), blackMat);
  nose.position.set(0, 0.62, -1.16);
  nose.castShadow = true;
  g.add(nose);

  const noseCap = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.59, 0.56, 12, 1, false, Math.PI * 0.5, Math.PI), yellowMat);
  noseCap.rotation.y = Math.PI * 0.5;
  noseCap.position.set(0, 0.62, -1.42);
  g.add(noseCap);

  // Painted yellow waist stripe
  const sideStripe = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.14, 2.48), isPlayer ? yellowMat : stripeMat);
  sideStripe.position.set(0, 0.86, 0.08);
  g.add(sideStripe);

  // Front windshield frame & glass
  const wsFrame = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.72, 0.09), yellowMat);
  wsFrame.position.set(0, 1.24, -0.96);
  wsFrame.rotation.x = 0.16;
  g.add(wsFrame);

  const wsGlass = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.54, 0.11), glassMat);
  wsGlass.position.set(0, 1.24, -0.97);
  wsGlass.rotation.x = 0.16;
  g.add(wsGlass);

  // Iconic rounded Mumbai auto canopy roof
  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.18, 2.18), yellowMat);
  roof.position.set(0, 1.66, 0.14);
  roof.castShadow = true;
  g.add(roof);

  const roofTop = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.1, 1.98), yellowMat);
  roofTop.position.set(0, 1.77, 0.14);
  g.add(roofTop);

  // Rear canvas cover
  const rearWall = new THREE.Mesh(new THREE.BoxGeometry(1.54, 0.82, 0.22), blackMat);
  rearWall.position.set(0, 1.26, 1.2);
  rearWall.castShadow = true;
  g.add(rearWall);

  // Rear mini window
  const rearWin = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.28, 0.25), glassMat);
  rearWin.position.set(0, 1.38, 1.21);
  g.add(rearWin);

  // Vertical pillars
  const pillarGeo = new THREE.BoxGeometry(0.08, 0.78, 0.08);
  [
    [-0.7, 1.26, -0.9],
    [0.7, 1.26, -0.9],
    [-0.72, 1.26, 0.15],
    [0.72, 1.26, 0.15],
  ].forEach(([px, py, pz]) => {
    const p = new THREE.Mesh(pillarGeo, chromeMat);
    p.position.set(px, py, pz);
    g.add(p);
  });

  // Interior driver silhouette
  const torso = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.52, 0.28),
    new THREE.MeshStandardMaterial({ color: isPlayer ? 0x1e40af : 0x334155, roughness: 0.7 })
  );
  torso.position.set(0, 1.05, -0.25);
  g.add(torso);

  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.18, 10, 10),
    new THREE.MeshStandardMaterial({ color: 0x7c4d32, roughness: 0.8 })
  );
  head.position.set(0, 1.4, -0.25);
  g.add(head);

  // Chrome bumper
  const bumper = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.1, 0.12), chromeMat);
  bumper.position.set(0, 0.36, -1.56);
  g.add(bumper);

  // Headlight
  const hlMat = new THREE.MeshBasicMaterial({ color: 0xfff5c0 });
  const headlight = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.08, 12), hlMat);
  headlight.rotation.x = Math.PI * 0.5;
  headlight.position.set(0, 0.68, -1.62);
  g.add(headlight);

  // Taillights
  const tlMat = new THREE.MeshBasicMaterial({ color: 0xff2a2a });
  [-0.56, 0.56].forEach((tx) => {
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.08), tlMat);
    tl.position.set(tx, 0.58, 1.38);
    g.add(tl);
  });

  // Number plate (MH 01)
  const plateTex = makeCanvasTexture(128, 48, (ctx, w, h) => {
    ctx.fillStyle = '#f5b700';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#111';
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, w - 4, h - 4);
    ctx.fillStyle = '#111';
    ctx.font = 'bold 24px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(isPlayer ? 'MH 01' : 'MH 02', w / 2, h / 2 + 1);
  });
  const plate = new THREE.Mesh(
    new THREE.PlaneGeometry(0.56, 0.2),
    new THREE.MeshBasicMaterial({ map: plateTex })
  );
  plate.position.set(0, 0.44, 1.39);
  g.add(plate);

  // Meter flag (flips down when race starts!)
  const flagPivot = new THREE.Group();
  flagPivot.position.set(-0.78, 0.92, -0.78);
  const flagPole = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.42, 6), chromeMat);
  flagPole.position.y = 0.21;
  flagPivot.add(flagPole);
  const flagPlate = new THREE.Mesh(
    new THREE.BoxGeometry(0.04, 0.14, 0.24),
    new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.4 })
  );
  flagPlate.position.set(0, 0.36, 0.06);
  flagPivot.add(flagPlate);
  g.add(flagPivot);

  // Wheels (1 front + 2 rear)
  const wheelGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.18, 16);
  wheelGeo.rotateZ(Math.PI * 0.5);
  const hubGeo = new THREE.CylinderGeometry(0.13, 0.13, 0.2, 10);
  hubGeo.rotateZ(Math.PI * 0.5);

  [
    [0, 0.28, -1.25],
    [-0.76, 0.28, 0.78],
    [0.76, 0.28, 0.78],
  ].forEach(([wx, wy, wz]) => {
    const wg = new THREE.Group();
    wg.position.set(wx, wy, wz);
    wg.add(new THREE.Mesh(wheelGeo, rubberMat));
    wg.add(new THREE.Mesh(hubGeo, rimMat));
    g.add(wg);
    wheels.push(wg);
  });

  // Nitro boost flame cones
  const flameGroup = new THREE.Group();
  const flameMat = new THREE.MeshBasicMaterial({ color: 0xff7a00, transparent: true, opacity: 0.9 });
  const coreMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.95 });
  [-0.45, 0.45].forEach((fx) => {
    const outer = new THREE.Mesh(new THREE.ConeGeometry(0.18, 1.15, 8), flameMat);
    outer.rotation.x = Math.PI * 0.5;
    outer.position.set(fx, 0.34, 1.9);
    flameGroup.add(outer);

    const inner = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.7, 8), coreMat);
    inner.rotation.x = Math.PI * 0.5;
    inner.position.set(fx, 0.34, 1.72);
    flameGroup.add(inner);
  });
  flameGroup.visible = false;
  g.add(flameGroup);

  // Subtle player roof chevron indicator
  if (isPlayer) {
    const dec = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.05, 0.65),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    dec.position.set(0, 1.84, 0.14);
    g.add(dec);
  }

  // Ground contact shadow
  const blob = new THREE.Mesh(
    new THREE.PlaneGeometry(2.1, 3.2),
    new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.28, depthWrite: false })
  );
  blob.rotation.x = -Math.PI * 0.5;
  blob.position.y = 0.03;
  g.add(blob);

  return { group: g, wheels, flagPivot, flameGroup };
}

export function createBestBusMesh(routeLabel = '103') {
  const g = new THREE.Group();
  const redMat = new THREE.MeshStandardMaterial({ color: 0xc81e1e, roughness: 0.4, metalness: 0.15 });
  const yellowMat = new THREE.MeshStandardMaterial({ color: 0xf5b700, roughness: 0.4 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1a1f28, roughness: 0.2, metalness: 0.6 });
  const creamMat = new THREE.MeshStandardMaterial({ color: 0xfaf3e0, roughness: 0.5 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(2.45, 2.75, 7.6), redMat);
  body.position.set(0, 1.8, 0);
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  const roof = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.18, 7.5), creamMat);
  roof.position.set(0, 3.22, 0);
  g.add(roof);

  const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.49, 0.24, 7.64), yellowMat);
  stripe.position.set(0, 1.48, 0);
  g.add(stripe);

  // Side windows strip
  const sideWin = new THREE.Mesh(new THREE.BoxGeometry(2.48, 0.88, 6.6), darkMat);
  sideWin.position.set(0, 2.38, 0);
  g.add(sideWin);

  // Front/back route board
  const boardTex = makeCanvasTexture(256, 64, (ctx, w, h) => {
    ctx.fillStyle = '#111827';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#ffd33d';
    ctx.font = 'bold 34px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`BEST  ${routeLabel}`, w / 2, h / 2 + 2);
  });
  const board = new THREE.Mesh(
    new THREE.PlaneGeometry(1.8, 0.42),
    new THREE.MeshBasicMaterial({ map: boardTex })
  );
  board.position.set(0, 2.75, 3.82);
  g.add(board);

  // Taillights
  const tlMat = new THREE.MeshBasicMaterial({ color: 0xff3b30 });
  [-0.92, 0.92].forEach((tx) => {
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.2, 0.08), tlMat);
    tl.position.set(tx, 0.85, 3.82);
    g.add(tl);
  });

  // Wheels
  const wg = new THREE.CylinderGeometry(0.46, 0.46, 0.28, 12);
  wg.rotateZ(Math.PI * 0.5);
  const wMat = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.9 });
  [
    [-1.16, 0.46, -2.35],
    [1.16, 0.46, -2.35],
    [-1.16, 0.46, 2.25],
    [1.16, 0.46, 2.25],
  ].forEach(([wx, wy, wz]) => {
    const m = new THREE.Mesh(wg, wMat);
    m.position.set(wx, wy, wz);
    g.add(m);
  });

  return g;
}

export function createTaxiMesh() {
  const g = new THREE.Group();
  const blackMat = new THREE.MeshStandardMaterial({ color: 0x15181c, roughness: 0.3, metalness: 0.35 });
  const yellowMat = new THREE.MeshStandardMaterial({ color: 0xf5b700, roughness: 0.3, metalness: 0.15 });
  const winMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.15, metalness: 0.7 });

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

  // Roof carrier
  const rack = new THREE.Mesh(
    new THREE.BoxGeometry(1.18, 0.08, 1.22),
    new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.4, metalness: 0.7 })
  );
  rack.position.set(0, 1.68, 0.2);
  g.add(rack);

  // Taillights
  const tlMat = new THREE.MeshBasicMaterial({ color: 0xff2d2d });
  [-0.7, 0.7].forEach((tx) => {
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, 0.08), tlMat);
    tl.position.set(tx, 0.68, 2.06);
    g.add(tl);
  });

  // Wheels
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

export function createScooterMesh(color = 0x0ea5e9) {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color, roughness: 0.35, metalness: 0.2 });
  const boxColors = [0xf97316, 0x10b981, 0xef4444];
  const boxMat = new THREE.MeshStandardMaterial({
    color: boxColors[Math.floor(Math.random() * boxColors.length)],
    roughness: 0.4,
  });

  // Body
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.55, 1.55), bodyMat);
  body.position.set(0, 0.52, 0);
  body.castShadow = true;
  g.add(body);

  // Rider
  const rider = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.62, 0.34),
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.7 })
  );
  rider.position.set(0, 1.05, 0.05);
  g.add(rider);

  const helmet = new THREE.Mesh(
    new THREE.SphereGeometry(0.18, 10, 10),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.25, metalness: 0.3 })
  );
  helmet.position.set(0, 1.48, 0.05);
  g.add(helmet);

  // Delivery box (signals "launchable scooter!")
  const box = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.52, 0.54), boxMat);
  box.position.set(0, 1.02, 0.55);
  box.castShadow = true;
  g.add(box);

  // Wheels
  const wg = new THREE.CylinderGeometry(0.24, 0.24, 0.14, 10);
  wg.rotateZ(Math.PI * 0.5);
  const wMat = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.9 });
  [
    [0, 0.24, -0.58],
    [0, 0.24, 0.58],
  ].forEach(([wx, wy, wz]) => {
    const m = new THREE.Mesh(wg, wMat);
    m.position.set(wx, wy, wz);
    g.add(m);
  });

  // Glowing target ring underneath so players recognize they can launch scooters
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.62, 0.8, 18),
    new THREE.MeshBasicMaterial({ color: 0xffb703, side: THREE.DoubleSide, transparent: true, opacity: 0.55 })
  );
  ring.rotation.x = -Math.PI * 0.5;
  ring.position.y = 0.05;
  g.add(ring);

  return g;
}

export function createPotholeMesh() {
  const g = new THREE.Group();
  const outer = new THREE.Mesh(
    new THREE.CircleGeometry(1.18, 12),
    new THREE.MeshBasicMaterial({ color: 0x1b1e23 })
  );
  outer.rotation.x = -Math.PI * 0.5;
  outer.position.y = 0.02;
  g.add(outer);

  const puddle = new THREE.Mesh(
    new THREE.CircleGeometry(0.76, 12),
    new THREE.MeshStandardMaterial({ color: 0x26323f, roughness: 0.15, metalness: 0.8 })
  );
  puddle.rotation.x = -Math.PI * 0.5;
  puddle.position.y = 0.03;
  g.add(puddle);

  const rim = new THREE.Mesh(
    new THREE.RingGeometry(1.06, 1.24, 14),
    new THREE.MeshBasicMaterial({ color: 0xf59e0b, side: THREE.DoubleSide, transparent: true, opacity: 0.5 })
  );
  rim.rotation.x = -Math.PI * 0.5;
  rim.position.y = 0.035;
  g.add(rim);

  return g;
}

export function createBoostPickupMesh() {
  const g = new THREE.Group();
  const core = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.55, 0),
    new THREE.MeshStandardMaterial({
      color: 0x22c55e,
      emissive: 0x16a34a,
      emissiveIntensity: 0.8,
      roughness: 0.15,
      metalness: 0.4,
    })
  );
  core.position.y = 1.05;
  g.add(core);

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.82, 0.07, 8, 22),
    new THREE.MeshBasicMaterial({ color: 0xfef08a })
  );
  ring.position.y = 1.05;
  g.add(ring);

  return { group: g, core, ring };
}

export function createPalmTreeMesh(scale = 1) {
  const g = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6b4f3a, roughness: 0.9 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x2e7d32, roughness: 0.7, side: THREE.DoubleSide });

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
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.4, metalness: 0.7 });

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
    ctx.fillStyle = '#0f6a43';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 10;
    ctx.strokeRect(12, 12, w - 24, h - 24);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.font = 'bold 58px sans-serif';
    ctx.fillText(topLine, w / 2, 92);
    ctx.fillStyle = '#fde047';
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
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x181a1f, roughness: 0.4 });
  [-width / 2, width / 2].forEach((px) => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.44, 10, 10), poleMat);
    pole.position.set(px, 5, 0);
    g.add(pole);
  });

  const tex = makeCanvasTexture(512, 128, (ctx, w, h) => {
    const sq = 32;
    for (let y = 0; y < h; y += sq) {
      for (let x = 0; x < w; x += sq) {
        ctx.fillStyle = (x / sq + y / sq) % 2 === 0 ? '#111111' : '#ffffff';
        ctx.fillRect(x, y, sq, sq);
      }
    }
    ctx.fillStyle = '#f5b700';
    ctx.fillRect(w * 0.22, h * 0.22, w * 0.56, h * 0.56);
    ctx.fillStyle = '#111111';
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
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0xd4a56a, roughness: 0.78, metalness: 0.05 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xb68149, roughness: 0.75 });
  const darkArchMat = new THREE.MeshStandardMaterial({ color: 0x3b2a1a, roughness: 0.9 });

  // Stone quay plinth
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(36, 1.8, 18), trimMat);
  plinth.position.set(0, 0.9, 0);
  g.add(plinth);

  // Left & right main piers forming central triumphal arch
  [-9.5, 9.5].forEach((px) => {
    const pier = new THREE.Mesh(new THREE.BoxGeometry(8.5, 19, 10), stoneMat);
    pier.position.set(px, 11.3, 0);
    pier.castShadow = true;
    g.add(pier);

    // Side mini arch recesses
    const recess = new THREE.Mesh(new THREE.BoxGeometry(3.4, 9.5, 10.4), darkArchMat);
    recess.position.set(px, 8.2, 0);
    g.add(recess);
  });

  // Central vaulted lintel & upper gallery
  const upperBlock = new THREE.Mesh(new THREE.BoxGeometry(27.6, 7.6, 10.2), stoneMat);
  upperBlock.position.set(0, 21.8, 0);
  upperBlock.castShadow = true;
  g.add(upperBlock);

  // Arch curve cap
  const archRing = new THREE.Mesh(
    new THREE.TorusGeometry(5.2, 1.15, 8, 24, Math.PI),
    trimMat
  );
  archRing.position.set(0, 14.5, 4.9);
  g.add(archRing);
  const archRingBack = archRing.clone();
  archRingBack.position.z = -4.9;
  g.add(archRingBack);

  // Cornice band
  const cornice = new THREE.Mesh(new THREE.BoxGeometry(29.2, 1.3, 11.4), trimMat);
  cornice.position.set(0, 25.8, 0);
  g.add(cornice);

  // Central Indo-Saracenic dome
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(5.6, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.55),
    trimMat
  );
  dome.position.set(0, 26.2, 0);
  g.add(dome);
  const finial = new THREE.Mesh(new THREE.ConeGeometry(0.65, 3.6, 8), trimMat);
  finial.position.set(0, 32.8, 0);
  g.add(finial);

  // Four corner turrets with mini domes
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

  // Warm accent light glow under arch
  const glow = new THREE.Mesh(
    new THREE.PlaneGeometry(9.5, 12),
    new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0.2, side: THREE.DoubleSide })
  );
  glow.position.set(0, 9.2, 0);
  g.add(glow);

  return g;
}

export function createCstStationMesh() {
  const g = new THREE.Group();
  const sandMat = new THREE.MeshStandardMaterial({ color: 0xc98863, roughness: 0.72 });
  const creamMat = new THREE.MeshStandardMaterial({ color: 0xf2dfc8, roughness: 0.68 });
  const domeMat = new THREE.MeshStandardMaterial({ color: 0x8b4c39, roughness: 0.6 });
  const glowWinMat = new THREE.MeshBasicMaterial({ color: 0xffdfa0 });

  // Grand Gothic horizontal wing
  const wing = new THREE.Mesh(new THREE.BoxGeometry(58, 16, 14), sandMat);
  wing.position.set(0, 8, 0);
  g.add(wing);

  // Cream cornice trim lines
  [6.5, 11.8, 16.2].forEach((hy) => {
    const band = new THREE.Mesh(new THREE.BoxGeometry(58.8, 0.75, 14.6), creamMat);
    band.position.set(0, hy, 0);
    g.add(band);
  });

  // Glowing arched window rows
  for (let wx = -24; wx <= 24; wx += 6) {
    if (Math.abs(wx) < 5) continue;
    const win = new THREE.Mesh(new THREE.BoxGeometry(2.4, 3.6, 14.4), glowWinMat);
    win.position.set(wx, 9.2, 0);
    g.add(win);
  }

  // Central octagonal tower base + grand ribbed dome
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

  // Flanking Gothic spires/turrets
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

