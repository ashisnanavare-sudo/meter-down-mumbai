// Vehicle Realism Upgrade V3 — Mumbai Traffic Pack
// Sculpted ExtrudeGeometry silhouettes, transparent glass with visible interiors,
// rotating multi-axle wheels, molded bumpers, mirrors, LED displays & animated brake lights.
import * as THREE from '../vendor/three.module.js';
import {
  makeCanvasTexture,
  createTireTreadTexture,
  createGlowSpriteTexture,
  createContactShadowTexture,
} from './textures.js';

// === SHARED AUTOMOTIVE MATERIALS & GEOMETRIES (low draw-call / memory reuse) ===
const tireTex = createTireTreadTexture();
const redGlowTex = createGlowSpriteTexture('rgba(255,60,40,0.95)', 'rgba(255,30,15,0.4)');
const warmGlowTex = createGlowSpriteTexture('rgba(255,246,200,0.95)', 'rgba(255,210,110,0.4)');
const amberGlowTex = createGlowSpriteTexture('rgba(255,190,40,0.95)', 'rgba(255,130,0,0.35)');
const shadowTex = createContactShadowTexture();

const M = {
  tire: new THREE.MeshStandardMaterial({ map: tireTex, roughness: 0.92, metalness: 0.04 }),
  rimSilver: new THREE.MeshStandardMaterial({ color: 0xd4d8de, roughness: 0.28, metalness: 0.78 }),
  rimDark: new THREE.MeshStandardMaterial({ color: 0x333942, roughness: 0.35, metalness: 0.6 }),
  chrome: new THREE.MeshStandardMaterial({ color: 0xe6eaf0, roughness: 0.16, metalness: 0.92 }),
  darkTrim: new THREE.MeshStandardMaterial({ color: 0x181b20, roughness: 0.52, metalness: 0.25 }),
  bumper: new THREE.MeshStandardMaterial({ color: 0x1f232a, roughness: 0.68, metalness: 0.12 }),
  wheelWell: new THREE.MeshBasicMaterial({ color: 0x0a0b0e }),
  glass: new THREE.MeshPhysicalMaterial({
    color: 0x9ec5d8,
    roughness: 0.08,
    metalness: 0.16,
    transparent: true,
    opacity: 0.36,
  }),
  busGlass: new THREE.MeshPhysicalMaterial({
    color: 0x4b7798,
    roughness: 0.08,
    metalness: 0.20,
    transparent: true,
    opacity: 0.36,
  }),
  interiorDark: new THREE.MeshStandardMaterial({ color: 0x2a2f36, roughness: 0.85 }),
  seatBlue: new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.78 }),
  seatRed: new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.8 }),
  headlight: new THREE.MeshBasicMaterial({ color: 0xfff5d6 }),
  drl: new THREE.MeshBasicMaterial({ color: 0xe0f2fe }),
  amber: new THREE.MeshBasicMaterial({ color: 0xf59e0b }),
  bestRed: new THREE.MeshPhysicalMaterial({ color: 0xc81e24, roughness: 0.32, metalness: 0.18, clearcoat: 0.65, clearcoatRoughness: 0.2 }),
  bestElectricRed: new THREE.MeshPhysicalMaterial({ color: 0xb91c22, roughness: 0.26, metalness: 0.25, clearcoat: 0.82, clearcoatRoughness: 0.14 }),
  bestCream: new THREE.MeshStandardMaterial({ color: 0xf5ebd2, roughness: 0.48 }),
  bestWhite: new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.38 }),
  electricBlue: new THREE.MeshBasicMaterial({ color: 0x0284c7 }),
  blackGloss: new THREE.MeshPhysicalMaterial({ color: 0x14171c, roughness: 0.24, metalness: 0.32, clearcoat: 0.72 }),
  taxiYellow: new THREE.MeshPhysicalMaterial({ color: 0xf5b700, roughness: 0.28, metalness: 0.12, clearcoat: 0.65 }),
  shadowMat: new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, opacity: 0.76, depthWrite: false }),
  plateYellow: new THREE.MeshBasicMaterial({
    map: makeCanvasTexture(128, 48, (ctx, w, h) => {
      ctx.fillStyle = '#f5b700'; ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#111'; ctx.lineWidth = 4; ctx.strokeRect(2, 2, w - 4, h - 4);
      ctx.fillStyle = '#111'; ctx.font = '900 22px monospace';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('MH 01 BEST', w / 2, h / 2 + 1);
    }),
  }),
  plateAuto: new THREE.MeshBasicMaterial({
    map: makeCanvasTexture(128, 72, (ctx, w, h) => {
      ctx.fillStyle = '#f5b700'; ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#111'; ctx.lineWidth = 6; ctx.strokeRect(3, 3, w - 6, h - 6);
      ctx.fillStyle = '#111'; ctx.font = '900 26px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('MH 01', w / 2, 30);
      ctx.font = '800 22px sans-serif'; ctx.fillText('AU 2026', w / 2, 57);
    }),
  }),
};

// Reusable wheel builder (returns rotatable Group resting cleanly on Y = 0!)
function makeWheel(radius, width, rimMat = M.rimSilver, isDual = false) {
  const g = new THREE.Group();
  const tireGeo = new THREE.CylinderGeometry(radius, radius, width, 16);
  tireGeo.rotateZ(Math.PI * 0.5);
  const rimGeo = new THREE.CylinderGeometry(radius * 0.58, radius * 0.58, width + 0.02, 12);
  rimGeo.rotateZ(Math.PI * 0.5);
  const hubGeo = new THREE.CylinderGeometry(radius * 0.24, radius * 0.24, width + 0.04, 8);
  hubGeo.rotateZ(Math.PI * 0.5);

  g.add(new THREE.Mesh(tireGeo, M.tire));
  g.add(new THREE.Mesh(rimGeo, rimMat));
  g.add(new THREE.Mesh(hubGeo, M.darkTrim));
  if (isDual) {
    const inner = new THREE.Mesh(tireGeo, M.tire);
    inner.position.x = 0.01;
    g.add(inner);
  }
  return g;
}

// Soft contact shadow decal matched to each vehicle footprint
function addContactShadow(parent, width, length) {
  const s = new THREE.Mesh(new THREE.PlaneGeometry(width, length), M.shadowMat);
  s.rotation.x = -Math.PI * 0.5;
  s.position.y = 0.032;
  parent.add(s);
}

// Helper for extruded beveled vehicle side profile (oriented along -Z forward, centered in X)
function extrudeSideProfile(pts, width, bevel = 0.08, mat) {
  const shape = new THREE.Shape();
  shape.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) shape.lineTo(pts[i][0], pts[i][1]);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: width - bevel * 2,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
  });
  geo.center(); // Centers X/Y/Z around origin
  // rotateY(-PI/2) maps shape X directly to +Z (rear) and -X to -Z (forward)!
  geo.rotateY(-Math.PI * 0.5);
  return new THREE.Mesh(geo, mat);
}

// LED destination board texture for BEST buses
function makeDestBoardTex(text, bg = '#0b1820', fg = '#ffcb05', sub = '') {
  return makeCanvasTexture(256, 64, (ctx, w, h) => {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, w - 4, h - 4);
    ctx.fillStyle = fg;
    ctx.font = '900 30px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, w / 2, sub ? 24 : h / 2 + 1);
    if (sub) {
      ctx.font = 'bold 16px sans-serif';
      ctx.fillStyle = '#fde68a';
      ctx.fillText(sub, w / 2, 48);
    }
  });
}

// Best branding side panel texture
function makeBestLiveryTex(bg = '#c81e24', stripe = '#f5ebd2', label = 'BEST · MUMBAI') {
  return makeCanvasTexture(256, 64, (ctx, w, h) => {
    ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = stripe; ctx.fillRect(0, 14, w, 36);
    ctx.fillStyle = bg === '#c81e24' ? '#b91c1c' : '#0369a1';
    ctx.font = '900 24px sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(label, w / 2, h / 2 + 1);
  });
}

// =========================================================================
// 1. PLAYER BAJAJ RE AUTO-RICKSHAW (Sculpted Beveled 3D Geometry + Cockpit)
// =========================================================================
export function createPlayerAutoV3(customization = {}) {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const lowerHex = customization.lower ?? 0x111317;
  const upperHex = customization.upper ?? 0xf5b700;
  const canopyHex = customization.canopy ?? 0x17191d;
  const pipingHex = customization.piping ?? 0xf4f4f0;
  const seatHex = customization.seat ?? 0x4a2e22;
  const rimHex = customization.rimColor ?? 0xd4d8de;
  const rimMetal = customization.rimMetalness ?? 0.78;
  const headlightHex = customization.headlight ?? 0xfff3c4;

  const lowerMat = new THREE.MeshPhysicalMaterial({
    color: lowerHex, roughness: 0.24, metalness: 0.28, clearcoat: 0.85, clearcoatRoughness: 0.16,
  });
  const upperMat = new THREE.MeshPhysicalMaterial({
    color: upperHex, roughness: 0.26, metalness: 0.12, clearcoat: 0.76, clearcoatRoughness: 0.16,
  });
  const canopyMat = new THREE.MeshStandardMaterial({ color: canopyHex, roughness: 0.88, metalness: 0.03 });
  const pipingMat = new THREE.MeshBasicMaterial({ color: pipingHex });
  const seatMat = new THREE.MeshStandardMaterial({ color: seatHex, roughness: 0.72 });
  const fenderMat = new THREE.MeshPhysicalMaterial({
    color: lowerHex, roughness: 0.26, metalness: 0.25, clearcoat: 0.75, side: THREE.DoubleSide,
  });
  const rimMat = new THREE.MeshStandardMaterial({ color: rimHex, roughness: 0.24, metalness: rimMetal });
  const hlLensMat = new THREE.MeshBasicMaterial({ color: headlightHex });
  const brakeLensMat = new THREE.MeshBasicMaterial({ color: 0xb91c1c });
  const indLMat = new THREE.MeshBasicMaterial({ color: 0x78350f });
  const indRMat = new THREE.MeshBasicMaterial({ color: 0x78350f });

  // Sculpted lower floor pan + step-through + rounded rear engine tub
  const floor = new THREE.Mesh(new THREE.BoxGeometry(1.54, 0.14, 2.38), lowerMat);
  floor.position.set(0, 0.30, 0.06);
  body.add(floor);

  // Sculpted curved rear engine housing (beveled side profile!)
  const rearProfile = extrudeSideProfile([
    [0.12, 0.28], [1.26, 0.28], [1.30, 0.52], [1.22, 0.92], [1.05, 1.04], [0.18, 1.04], [0.12, 0.72],
  ], 1.56, 0.09, lowerMat);
  rearProfile.position.set(0, 0.66, 0.72);
  rearProfile.castShadow = true;
  rearProfile.receiveShadow = true;
  body.add(rearProfile);

  // Yellow rear shoulder belt accent hugging curved deck
  const rearBelt = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.09, 1.02), upperMat);
  rearBelt.position.set(0, 1.03, 0.72);
  body.add(rearBelt);

  // Louvered rear vents
  const ventTex = makeCanvasTexture(256, 128, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    for (let i = 0; i < 6; i++) {
      const y = 14 + i * 18;
      ctx.fillStyle = '#050607';
      ctx.fillRect(24, y, 88, 9);
      ctx.fillRect(144, y, 88, 9);
      ctx.fillStyle = '#374151';
      ctx.fillRect(24, y + 9, 88, 2);
      ctx.fillRect(144, y + 9, 88, 2);
    }
  });
  const vents = new THREE.Mesh(new THREE.PlaneGeometry(1.06, 0.48), new THREE.MeshBasicMaterial({ map: ventTex, transparent: true }));
  vents.position.set(0, 0.68, 1.29);
  body.add(vents);

  // Flared rounded rear wheel arches + dark mudflaps
  [-0.78, 0.78].forEach((ax) => {
    const arch = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.25, 18, 1, true, 0, Math.PI), fenderMat);
    arch.rotation.z = Math.PI * 0.5;
    arch.position.set(ax, 0.28, 0.78);
    body.add(arch);
    const well = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.16, 14), M.wheelWell);
    well.rotation.z = Math.PI * 0.5;
    well.position.set(ax > 0 ? ax - 0.12 : ax + 0.12, 0.28, 0.78);
    body.add(well);
    const flap = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.23, 0.035), canopyMat);
    flap.position.set(ax, 0.20, 1.15);
    flap.rotation.x = 0.14;
    body.add(flap);
  });

  // Low contoured side doors / splash guards
  [-0.75, 0.75].forEach((sx) => {
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.42, 0.88), lowerMat);
    door.position.set(sx, 0.50, -0.04);
    body.add(door);
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.60, 6), M.chrome);
    rail.rotation.x = Math.PI * 0.5;
    rail.position.set(sx > 0 ? sx + 0.03 : sx - 0.03, 0.96, 0.14);
    body.add(rail);
  });

  // Sculpted sloped Bajaj RE front apron / nose cowl (beveled curved profile!)
  const noseLower = extrudeSideProfile([
    [-1.40, 0.36], [-0.90, 0.32], [-0.76, 0.96], [-1.14, 0.96], [-1.36, 0.74], [-1.42, 0.52],
  ], 1.38, 0.11, lowerMat);
  noseLower.position.set(0, 0.64, -1.06);
  noseLower.castShadow = true;
  body.add(noseLower);

  // Curved yellow upper cowl sweeping into windshield surround
  const noseYellow = extrudeSideProfile([
    [-1.34, 0.90], [-0.76, 0.90], [-0.74, 1.16], [-1.22, 1.16], [-1.36, 1.04],
  ], 1.44, 0.08, upperMat);
  noseYellow.position.set(0, 1.03, -1.03);
  body.add(noseYellow);

  // Front chrome molding trim strip across nose
  const noseTrim = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.04, 0.04), M.chrome);
  noseTrim.position.set(0, 0.96, -1.42);
  body.add(noseTrim);

  // Hollow 4-bar windshield frame & clear tinted glass (transparent for exterior AND cockpit!)
  const wsGroup = new THREE.Group();
  wsGroup.position.set(0, 1.48, -0.94);
  wsGroup.rotation.x = 0.16;
  const addWsBar = (bw, bh, bd, mat, bx, by, bz) => {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), mat);
    bar.position.set(bx, by, bz);
    wsGroup.add(bar);
  };
  addWsBar(1.48, 0.09, 0.09, upperMat, 0, 0.345, 0);
  addWsBar(1.48, 0.09, 0.09, upperMat, 0, -0.345, 0);
  addWsBar(0.11, 0.62, 0.09, upperMat, -0.685, 0, 0);
  addWsBar(0.11, 0.62, 0.09, upperMat, 0.685, 0, 0);
  addWsBar(1.28, 0.032, 0.095, M.darkTrim, 0, 0.285, 0);
  addWsBar(1.28, 0.032, 0.095, M.darkTrim, 0, -0.285, 0);
  addWsBar(0.038, 0.56, 0.095, M.darkTrim, -0.62, 0, 0);
  addWsBar(0.038, 0.56, 0.095, M.darkTrim, 0.62, 0, 0);
  wsGroup.add(new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.55, 0.025), M.glass));
  body.add(wsGroup);

  // Slim animated wiper blade resting flat at bottom edge
  const wiperPivot = new THREE.Group();
  wiperPivot.position.set(0.0, 1.24, -1.03);
  const wiperBlade = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.42, 0.015), M.darkTrim);
  wiperBlade.position.y = 0.2;
  wiperPivot.add(wiperBlade);
  wiperPivot.rotation.z = -1.32;
  body.add(wiperPivot);

  // Interior steering handlebar, twin-leg column & raised glowing digital fare meter console
  const handlebar = new THREE.Group();
  handlebar.position.set(0, 0.98, -0.78);
  const forkCol = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.044, 0.62, 8), M.darkTrim);
  forkCol.position.set(0, -0.32, -0.14);
  forkCol.rotation.x = 0.24;
  handlebar.add(forkCol);
  const hbBar = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.72, 8), M.chrome);
  hbBar.rotation.z = Math.PI * 0.5;
  handlebar.add(hbBar);
  [-0.36, 0.36].forEach((gx) => {
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.14, 8), canopyMat);
    grip.rotation.z = Math.PI * 0.5;
    grip.position.x = gx;
    handlebar.add(grip);
  });
  body.add(handlebar);

  const dashHood = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.16, 0.26), M.darkTrim);
  dashHood.position.set(0, 1.11, -0.88);
  body.add(dashHood);

  const meterScreenTex = makeCanvasTexture(128, 64, (ctx, w, h) => {
    ctx.fillStyle = '#071418'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#334155'; ctx.lineWidth = 4; ctx.strokeRect(2, 2, w - 4, h - 4);
    ctx.fillStyle = '#facc15'; ctx.font = 'bold 14px monospace'; ctx.fillText('METER', 10, 20);
    ctx.fillStyle = '#4ade80'; ctx.font = '900 22px monospace'; ctx.fillText('₹ 23.0', 10, 48);
    ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.arc(108, 22, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.arc(108, 42, 6, 0, Math.PI * 2); ctx.fill();
  });
  const dashMeter = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.15, 0.16), M.darkTrim);
  dashMeter.position.set(0.32, 1.34, -0.84);
  body.add(dashMeter);
  const meterFace = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.12), new THREE.MeshBasicMaterial({ map: meterScreenTex }));
  meterFace.position.set(0.32, 1.34, -0.758);
  body.add(meterFace);

  // Twin rounded chrome headlight cowls + additive glow sprites + dynamic SpotLight
  const hlHaloMat = new THREE.SpriteMaterial({
    map: warmGlowTex, color: headlightHex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.0,
  });
  const hlHalos = [];
  [-0.45, 0.45].forEach((hx) => {
    const hsg = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.14, 0.11, 16), M.chrome);
    hsg.rotation.x = Math.PI * 0.5;
    hsg.position.set(hx, 0.78, -1.42);
    body.add(hsg);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.105, 16), hlLensMat);
    lens.position.set(hx, 0.78, -1.48);
    lens.rotation.y = Math.PI;
    body.add(lens);
    const halo = new THREE.Sprite(hlHaloMat);
    halo.position.set(hx, 0.78, -1.58);
    halo.scale.set(1.1, 1.1, 1);
    body.add(halo);
    hlHalos.push(halo);
  });

  const headSpot = new THREE.SpotLight(headlightHex, 0, 52, Math.PI / 5.5, 0.55, 1.2);
  headSpot.position.set(0, 0.9, -1.35);
  const headTarget = new THREE.Object3D();
  headTarget.position.set(0, -0.2, -18);
  body.add(headSpot, headTarget);
  headSpot.target = headTarget;

  // Rear brake lights + white reverse lights + halos
  const revLensMat = new THREE.MeshBasicMaterial({ color: 0x3b424d });
  const brakeHaloMat = new THREE.SpriteMaterial({
    map: redGlowTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.55,
  });
  [-0.62, 0.62].forEach((tx) => {
    const hsg = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.15, 0.06), M.darkTrim);
    hsg.position.set(tx, 0.56, 1.30);
    body.add(hsg);
    const red = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.10, 0.07), brakeLensMat);
    red.position.set(tx + (tx > 0 ? 0.04 : -0.04), 0.56, 1.31);
    body.add(red);
    const rev = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 0.072), revLensMat);
    rev.position.set(tx + (tx > 0 ? -0.08 : 0.08), 0.56, 1.315);
    body.add(rev);
    const halo = new THREE.Sprite(brakeHaloMat);
    halo.position.set(tx, 0.56, 1.44);
    halo.scale.set(0.85, 0.85, 1);
    body.add(halo);
  });

  // Amber turn indicators (front & rear)
  const indLHaloMat = new THREE.SpriteMaterial({ map: amberGlowTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 });
  const indRHaloMat = new THREE.SpriteMaterial({ map: amberGlowTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 });
  [
    [-0.52, 1.03, -1.38, indLMat, indLHaloMat],
    [0.52, 1.03, -1.38, indRMat, indRHaloMat],
    [-0.68, 0.56, 1.315, indLMat, indLHaloMat],
    [0.68, 0.56, 1.315, indRMat, indRHaloMat],
  ].forEach(([ix, iy, iz, mat, hMat]) => {
    const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.085, 0.06), mat);
    bulb.position.set(ix, iy, iz);
    body.add(bulb);
    const hs = new THREE.Sprite(hMat);
    hs.position.set(ix, iy, iz + (iz > 0 ? 0.12 : -0.12));
    hs.scale.set(0.65, 0.65, 1);
    body.add(hs);
  });

  // RE emblem, plate, chrome rear bumper, exhaust muffler & red reflectors
  const reTex = makeCanvasTexture(64, 64, (ctx) => {
    ctx.fillStyle = '#111'; ctx.fillRect(4, 4, 56, 56);
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.strokeRect(4, 4, 56, 56);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 30px sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('RE', 32, 34);
  });
  const reBadge = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 0.18), new THREE.MeshBasicMaterial({ map: reTex }));
  reBadge.position.set(0, 0.78, -1.46);
  reBadge.rotation.y = Math.PI;
  body.add(reBadge);

  const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.50, 0.27), M.plateAuto);
  plate.position.set(0, 0.39, 1.34);
  body.add(plate);

  const rearBumper = new THREE.Mesh(new THREE.BoxGeometry(1.50, 0.065, 0.09), M.chrome);
  rearBumper.position.set(0, 0.27, 1.38);
  body.add(rearBumper);

  const reflMat = new THREE.MeshBasicMaterial({ color: 0xff2b20 });
  [-0.58, 0.58].forEach((rx) => {
    const refl = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.036, 0.02), reflMat);
    refl.position.set(rx, 0.27, 1.43);
    body.add(refl);
  });
  const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 0.34, 8), M.darkTrim);
  exhaust.rotation.x = Math.PI * 0.5;
  exhaust.position.set(0.34, 0.21, 1.40);
  body.add(exhaust);

  // Driver & Passenger Contoured Seats
  const driverSeat = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.14, 0.44), seatMat);
  driverSeat.position.set(0, 0.56, -0.34);
  body.add(driverSeat);
  const rearSeat = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.22, 0.52), seatMat);
  rearSeat.position.set(0, 0.62, 0.42);
  body.add(rearSeat);
  const rearBack = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.48, 0.14), seatMat);
  rearBack.position.set(0, 0.90, 0.66);
  body.add(rearBack);

  // Driver mesh
  const driverTorso = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.52, 0.26), new THREE.MeshStandardMaterial({ color: 0x1e40af, roughness: 0.78 }));
  driverTorso.position.set(0, 1.02, -0.34);
  body.add(driverTorso);
  const driverHead = new THREE.Mesh(new THREE.SphereGeometry(0.155, 10, 10), new THREE.MeshStandardMaterial({ color: 0x6f432c, roughness: 0.8 }));
  driverHead.position.set(0, 1.38, -0.34);
  body.add(driverHead);

  // Seated Passenger Mesh (hidden until picked up!)
  const passengerGroup = new THREE.Group();
  const paxShirtMat = new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.72 });
  const paxTorso = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.52, 0.28), paxShirtMat);
  paxTorso.position.set(0.24, 1.0, 0.36);
  passengerGroup.add(paxTorso);
  const paxHead = new THREE.Mesh(new THREE.SphereGeometry(0.155, 10, 10), new THREE.MeshStandardMaterial({ color: 0x7c4d32, roughness: 0.8 }));
  paxHead.position.set(0.24, 1.36, 0.36);
  passengerGroup.add(paxHead);
  passengerGroup.visible = false;
  body.add(passengerGroup);

  // Side roll-cage pillars
  const barGeo = new THREE.CylinderGeometry(0.022, 0.022, 1.15, 6);
  [[-0.75, 1.28, -0.06], [0.75, 1.28, -0.06], [-0.75, 1.28, 0.54], [0.75, 1.28, 0.54]].forEach(([bx, by, bz]) => {
    const bar = new THREE.Mesh(barGeo, M.darkTrim);
    bar.position.set(bx, by, bz);
    body.add(bar);
  });

  // Sculpted arched black rexine canopy hood + soft crown + rear canvas + clear vinyl rear window!
  const roofFlat = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.08, 2.2), canopyMat);
  roofFlat.position.set(0, 1.84, 0.18);
  roofFlat.castShadow = true;
  body.add(roofFlat);
  const roofCrown = new THREE.Mesh(
    new THREE.CylinderGeometry(0.79, 0.79, 2.2, 18, 1, false, Math.PI * 0.5, Math.PI),
    canopyMat
  );
  roofCrown.rotation.x = Math.PI * 0.5;
  roofCrown.scale.set(1, 1, 0.26);
  roofCrown.position.set(0, 1.85, 0.18);
  roofCrown.castShadow = true;
  body.add(roofCrown);

  const wsBrow = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.08, 0.16), upperMat);
  wsBrow.position.set(0, 1.84, -0.88);
  body.add(wsBrow);
  const rack = new THREE.Mesh(new THREE.BoxGeometry(1.10, 0.035, 0.035), M.chrome);
  rack.position.set(0, 2.0, 1.10);
  body.add(rack);

  // Rear canvas surround around translucent oval/rectangular window
  const rcTop = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.24, 0.10), canopyMat);
  rcTop.position.set(0, 1.72, 1.22); body.add(rcTop);
  const rcBot = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.26, 0.10), canopyMat);
  rcBot.position.set(0, 1.16, 1.22); body.add(rcBot);
  [-0.60, 0.60].forEach((rx) => {
    const rs = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.34, 0.10), canopyMat);
    rs.position.set(rx, 1.44, 1.22); body.add(rs);
  });
  const rearWin = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.32, 0.03), M.glass);
  rearWin.position.set(0, 1.44, 1.22);
  body.add(rearWin);

  // White rexine piping seams
  const pipeTop = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.032, 0.032), pipingMat);
  pipeTop.position.set(0, 1.84, 1.28); body.add(pipeTop);
  const pipeBot = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.032, 0.032), pipingMat);
  pipeBot.position.set(0, 1.04, 1.28); body.add(pipeBot);
  [-0.78, 0.78].forEach((px) => {
    const sp = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.80, 0.032), pipingMat);
    sp.position.set(px, 1.44, 1.28); body.add(sp);
    const qPanel = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.78, 0.68), canopyMat);
    qPanel.position.set(px, 1.44, 0.88); body.add(qPanel);
  });

  // Side Mirrors
  [-0.86, 0.86].forEach((mx) => {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.028, 0.028), M.darkTrim);
    arm.position.set(mx * 0.9, 1.46, -0.78); body.add(arm);
    const mir = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.088, 0.038, 12), lowerMat);
    mir.rotation.x = Math.PI * 0.5;
    mir.position.set(mx, 1.46, -0.78); body.add(mir);
  });

  // Meter Flag
  const flagPivot = new THREE.Group();
  flagPivot.position.set(-0.82, 0.98, -0.78);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.40, 6), M.chrome);
  pole.position.y = 0.2; flagPivot.add(pole);
  const fPlate = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.13, 0.22), new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.4 }));
  fPlate.position.set(0, 0.35, 0.06); flagPivot.add(fPlate);
  body.add(flagPivot);

  // 3 Functional Wheels + Front Pivoting Fender & Fork Legs!
  const frontSteerPivot = new THREE.Group();
  frontSteerPivot.position.set(0, 0.27, -1.24);
  const frontWheel = makeWheel(0.27, 0.17, rimMat);
  frontSteerPivot.add(frontWheel);
  const frontFender = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.22, 16, 1, true, 0, Math.PI), fenderMat);
  frontFender.rotation.z = Math.PI * 0.5;
  frontFender.position.set(0, 0.02, 0);
  frontSteerPivot.add(frontFender);
  [-0.12, 0.12].forEach((fx) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.48, 6), M.chrome);
    leg.position.set(fx, 0.24, 0.06);
    leg.rotation.x = -0.18;
    frontSteerPivot.add(leg);
  });
  root.add(frontSteerPivot);

  const rearWheels = [];
  [-0.78, 0.78].forEach((wx) => {
    const wg = makeWheel(0.27, 0.17, rimMat);
    wg.position.set(wx, 0.27, 0.78);
    root.add(wg);
    rearWheels.push(wg);
  });

  addContactShadow(root, 2.5, 3.6);

  return {
    root,
    body,
    frontSteerPivot,
    frontWheel,
    rearWheels,
    handlebar,
    wiperPivot,
    flagPivot,
    passengerGroup,
    paxShirtMat,
    headSpot,
    hlHalos,
    hlHaloMat,
    hlLensMat,
    brakeLensMat,
    revLensMat,
    brakeHaloMat,
    indLMat,
    indRMat,
    indLHaloMat,
    indRHaloMat,
    applyColors({ lower, upper, canopy, piping, seat, rimColor, rimMetalness, headlight }) {
      lowerMat.color.setHex(lower);
      fenderMat.color.setHex(lower);
      upperMat.color.setHex(upper);
      canopyMat.color.setHex(canopy);
      pipingMat.color.setHex(piping);
      if (seat !== undefined) seatMat.color.setHex(seat);
      if (rimColor !== undefined) rimMat.color.setHex(rimColor);
      if (rimMetalness !== undefined) rimMat.metalness = rimMetalness;
      hlLensMat.color.setHex(headlight);
      hlHaloMat.color.setHex(headlight);
      headSpot.color.setHex(headlight);
    },
  };
}

// =========================================================================
// 2A. BEST RED-AND-WHITE SINGLE-DECKER CITY BUS (Ashok Leyland / Tata style)
// =========================================================================
export function createBestSingleBusMesh(route = '103') {
  const g = new THREE.Group();
  const wheels = [];
  const brakeMat = new THREE.MeshBasicMaterial({ color: 0xb91c1c });

  const W = 2.56;
  const L = 9.8;
  // Sculpted beveled lower crimson hull
  const lower = extrudeSideProfile([
    [-4.9, 0.42], [4.9, 0.42], [4.9, 1.56], [-4.75, 1.56], [-4.9, 1.1],
  ], W, 0.08, M.bestRed);
  lower.position.set(0, 0.99, 0);
  lower.castShadow = true;
  g.add(lower);

  // Cream/white upper belt strip + BEST Mumbai branding
  const liveryMat = new THREE.MeshStandardMaterial({ map: makeBestLiveryTex('#c81e24', '#f5ebd2', 'BEST · MUMBAI'), roughness: 0.42 });
  [-1.29, 1.29].forEach((sx) => {
    const strip = new THREE.Mesh(new THREE.PlaneGeometry(8.6, 0.56), liveryMat);
    strip.position.set(sx, 1.38, 0);
    strip.rotation.y = sx > 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
    g.add(strip);
  });

  // Interior floor + rows of red/blue passenger seats visible through transparent windows!
  const floor = new THREE.Mesh(new THREE.BoxGeometry(W - 0.16, 0.12, L - 0.4), M.interiorDark);
  floor.position.set(0, 0.98, 0);
  g.add(floor);
  for (let sz = -2.8; sz <= 3.6; sz += 1.15) {
    [-0.78, 0.78].forEach((sx) => {
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.72, 0.42), M.seatRed);
      seat.position.set(sx, 1.48, sz);
      g.add(seat);
    });
  }

  // Glossy dark side window glass band + slim structural pillars
  const glassWrap = new THREE.Mesh(new THREE.BoxGeometry(W - 0.04, 1.10, L - 0.8), M.busGlass);
  glassWrap.position.set(0, 2.16, 0.18);
  g.add(glassWrap);
  for (let pz = -4.1; pz <= 4.3; pz += 1.65) {
    [-W / 2 + 0.01, W / 2 - 0.01].forEach((px) => {
      const pil = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.16, 0.14), M.bestCream);
      pil.position.set(px, 2.16, pz);
      g.add(pil);
    });
  }

  // Rounded sloped white roof + red stripe + rooftop AC pod
  const roof = extrudeSideProfile([
    [-4.85, 2.70], [4.85, 2.70], [4.85, 3.06], [4.4, 3.16], [-4.35, 3.16], [-4.8, 3.02],
  ], W - 0.02, 0.10, M.bestCream);
  roof.position.set(0, 2.93, 0);
  roof.castShadow = true;
  g.add(roof);
  const acPod = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.36, 2.9), M.bestWhite);
  acPod.position.set(0, 3.30, 0.4);
  g.add(acPod);

  // Front black panoramic windshield mask + transparent windshield + LED destination display!
  const mask = new THREE.Mesh(new THREE.BoxGeometry(W - 0.10, 1.45, 0.14), M.darkTrim);
  mask.position.set(0, 2.02, -4.86);
  g.add(mask);
  const frontGlass = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.24, 1.16), M.busGlass);
  frontGlass.position.set(0, 2.02, -4.94);
  frontGlass.rotation.y = Math.PI;
  g.add(frontGlass);
  const destBoard = new THREE.Mesh(
    new THREE.PlaneGeometry(1.75, 0.42),
    new THREE.MeshBasicMaterial({ map: makeDestBoardTex(`BEST ${route}`, '#071018', '#ffcb05', 'DADAR · CSMT') })
  );
  destBoard.position.set(0, 2.86, -4.92);
  destBoard.rotation.y = Math.PI;
  g.add(destBoard);

  // Left-side passenger folding doors (Indian left-hand curb boarding!)
  [-3.2, 1.9].forEach((dz) => {
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.95, 1.05), M.darkTrim);
    door.position.set(W / 2 + 0.01, 1.50, dz);
    g.add(door);
    const dGlass = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.95, 0.82), M.busGlass);
    dGlass.position.set(W / 2 + 0.01, 1.95, dz);
    g.add(dGlass);
  });

  // Molded front & rear dark bumpers + headlights, fog lamps, indicators & rear brake cluster
  [-4.96, 4.96].forEach((bz) => {
    const bump = new THREE.Mesh(new THREE.BoxGeometry(W + 0.04, 0.34, 0.24), M.bumper);
    bump.position.set(0, 0.56, bz);
    g.add(bump);
  });
  [-0.92, 0.92].forEach((lx) => {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.22, 0.08), M.headlight);
    hl.position.set(lx, 0.92, -4.94); g.add(hl);
    const indF = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.08), M.amber);
    indF.position.set(lx > 0 ? lx + 0.26 : lx - 0.26, 0.92, -4.94); g.add(indF);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.42, 0.08), brakeMat);
    tl.position.set(lx, 1.12, 4.94); g.add(tl);
  });
  // Rear engine vent grille & commercial plate
  const rGrille = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.62, 0.08), M.darkTrim);
  rGrille.position.set(0, 1.05, 4.92); g.add(rGrille);
  const fPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.24), M.plateYellow);
  fPlate.position.set(0, 0.56, -5.09); fPlate.rotation.y = Math.PI; g.add(fPlate);
  const rPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.24), M.plateYellow);
  rPlate.position.set(0, 0.56, 5.09); g.add(rPlate);

  // Extended dual-arm bus wing mirrors
  [-1.44, 1.44].forEach((mx) => {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.04, 0.04), M.darkTrim);
    arm.position.set(mx * 0.94, 2.24, -4.65); g.add(arm);
    const mir = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.34, 0.18), M.darkTrim);
    mir.position.set(mx, 2.08, -4.65); g.add(mir);
  });

  // 4 realistic rotating wheels tucked inside dark wheel wells
  [-2.9, 2.6].forEach((wz, ai) => {
    [-1.20, 1.20].forEach((wx) => {
      const well = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.58, 0.42, 12), M.wheelWell);
      well.rotation.z = Math.PI * 0.5;
      well.position.set(wx > 0 ? wx - 0.12 : wx + 0.12, 0.52, wz);
      g.add(well);
      const w = makeWheel(0.48, ai === 1 ? 0.36 : 0.28, M.rimSilver, ai === 1);
      w.position.set(wx, 0.48, wz);
      g.add(w);
      wheels.push(w);
    });
  });

  addContactShadow(g, 3.3, 10.6);
  g.userData = { wheels, brakeMat, length: L, width: W };
  return g;
}

// =========================================================================
// 2B. BEST RED-AND-WHITE DOUBLE-DECKER BUS (6-wheel 3-axle classic coach)
// =========================================================================
export function createBestDoubleDeckerMesh(route = 'A-11') {
  const g = new THREE.Group();
  const wheels = [];
  const brakeMat = new THREE.MeshBasicMaterial({ color: 0xb91c1c });

  const W = 2.58;
  const L = 9.4;

  // Lower skirt (hollow above Y=1.28 so lower-deck passenger seats are visible through glass!)
  const lowerSkirt = extrudeSideProfile([
    [-4.7, 0.42], [4.7, 0.42], [4.7, 1.32], [-4.66, 1.32], [-4.7, 1.0],
  ], W, 0.08, M.bestRed);
  lowerSkirt.position.set(0, 0.87, 0);
  lowerSkirt.castShadow = true;
  g.add(lowerSkirt);

  // Mid-deck divider band (between lower & upper glass bays!)
  const midDeck = extrudeSideProfile([
    [-4.68, 2.22], [4.68, 2.22], [4.68, 3.04], [-4.66, 3.04],
  ], W - 0.02, 0.06, M.bestRed);
  midDeck.position.set(0, 2.63, 0);
  midDeck.castShadow = true;
  g.add(midDeck);

  // Upper deck curved roof cap
  const upperRoof = extrudeSideProfile([
    [-4.64, 3.96], [4.64, 3.96], [4.64, 4.24], [4.25, 4.38], [-4.22, 4.38], [-4.60, 4.22],
  ], W - 0.04, 0.08, M.bestRed);
  upperRoof.position.set(0, 4.17, 0);
  upperRoof.castShadow = true;
  g.add(upperRoof);

  // Iconic white horizontal belt divider stripe between decks + roof cream cap
  const belt = new THREE.Mesh(new THREE.BoxGeometry(W + 0.05, 0.24, L + 0.02), M.bestCream);
  belt.position.set(0, 2.46, 0);
  g.add(belt);
  const roofCap = new THREE.Mesh(new THREE.BoxGeometry(W - 0.2, 0.12, L - 0.6), M.bestCream);
  roofCap.position.set(0, 4.41, 0);
  g.add(roofCap);

  // Interior floors + rows of red passenger seats visible on BOTH decks!
  const lowFloor = new THREE.Mesh(new THREE.BoxGeometry(W - 0.24, 0.10, L - 0.5), M.interiorDark);
  lowFloor.position.set(0, 1.0, 0); g.add(lowFloor);
  [1.46, 3.24].forEach((dy) => {
    for (let sz = -2.8; sz <= 3.4; sz += 1.2) {
      [-0.74, 0.74].forEach((sx) => {
        const seat = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.58, 0.42), M.seatRed);
        seat.position.set(sx, dy, sz);
        g.add(seat);
      });
    }
  });

  // Transparent panoramic windows for lower AND upper decks + structural cream pillars
  [1.77, 3.50].forEach((wy) => {
    const winBand = new THREE.Mesh(new THREE.BoxGeometry(W - 0.06, 0.94, L - 0.4), M.busGlass);
    winBand.position.set(0, wy, 0.0);
    g.add(winBand);
    for (let pz = -4.3; pz <= 4.3; pz += 1.44) {
      [-W / 2 + 0.02, W / 2 - 0.02].forEach((px) => {
        const pil = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.98, 0.14), M.bestCream);
        pil.position.set(px, wy, pz);
        g.add(pil);
      });
    }
  });

  // Corner structural pillars framing windshields
  [[-W / 2 + 0.08, -4.55], [W / 2 - 0.08, -4.55], [-W / 2 + 0.08, 4.55], [W / 2 - 0.08, 4.55]].forEach(([cx, cz]) => {
    const cp = new THREE.Mesh(new THREE.BoxGeometry(0.16, 3.2, 0.22), M.bestRed);
    cp.position.set(cx, 2.6, cz);
    g.add(cp);
  });

  // Glowing front AND rear LED destination boards
  const ddTex = makeDestBoardTex(`BEST ${route}`, '#071018', '#ffcb05', 'DOUBLE DECKER');
  const dest = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.42), new THREE.MeshBasicMaterial({ map: ddTex }));
  dest.position.set(0, 2.46, -4.76); dest.rotation.y = Math.PI; g.add(dest);
  const destRear = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.42), new THREE.MeshBasicMaterial({ map: ddTex }));
  destRear.position.set(0, 2.46, 4.76); g.add(destRear);

  // Left side passenger folding door
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.9, 1.15), M.darkTrim);
  door.position.set(W / 2 + 0.02, 1.44, -2.9); g.add(door);

  // Bumpers, headlights, indicators, brake lights, plates & side mirrors
  [-4.76, 4.76].forEach((bz) => {
    const bump = new THREE.Mesh(new THREE.BoxGeometry(W + 0.04, 0.34, 0.24), M.bumper);
    bump.position.set(0, 0.56, bz); g.add(bump);
  });
  [-0.92, 0.92].forEach((lx) => {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.22, 0.08), M.headlight);
    hl.position.set(lx, 0.92, -4.74); g.add(hl);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.42, 0.08), brakeMat);
    tl.position.set(lx, 1.08, 4.74); g.add(tl);
  });
  const fPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.24), M.plateYellow);
  fPlate.position.set(0, 0.56, -4.89); fPlate.rotation.y = Math.PI; g.add(fPlate);
  const rPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.24), M.plateYellow);
  rPlate.position.set(0, 0.56, 4.89); g.add(rPlate);

  [-1.44, 1.44].forEach((mx) => {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.04, 0.04), M.darkTrim);
    arm.position.set(mx * 0.94, 2.08, -4.45); g.add(arm);
    const mir = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.36, 0.18), M.darkTrim);
    mir.position.set(mx, 1.92, -4.45); g.add(mir);
  });

  // 6 Rotating Wheels (conventional 3-axle double-decker coach!)
  [-2.85, 1.65, 2.95].forEach((wz, ai) => {
    [-1.20, 1.20].forEach((wx) => {
      const well = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 0.42, 12), M.wheelWell);
      well.rotation.z = Math.PI * 0.5;
      well.position.set(wx > 0 ? wx - 0.12 : wx + 0.12, 0.50, wz);
      g.add(well);
      const w = makeWheel(0.47, ai > 0 ? 0.34 : 0.28, M.rimSilver, ai === 1);
      w.position.set(wx, 0.47, wz);
      g.add(w);
      wheels.push(w);
    });
  });

  addContactShadow(g, 3.4, 10.2);
  g.userData = { wheels, brakeMat, length: L, width: W };
  return g;
}

// =========================================================================
// 2C. MODERN e-BEST ELECTRIC CITY BUS (Switch / Olectra style)
// =========================================================================
export function createBestElectricBusMesh(route = '332') {
  const g = new THREE.Group();
  const wheels = [];
  const brakeMat = new THREE.MeshBasicMaterial({ color: 0xb91c1c });

  const W = 2.56;
  const L = 9.9;

  // Lower skirt hull (hollow above Y=1.60 so blue electric seats show through panoramic glass!)
  const lowerHull = extrudeSideProfile([
    [-4.95, 0.40], [4.95, 0.40], [4.95, 1.60], [-4.88, 1.60], [-4.95, 1.15],
  ], W, 0.10, M.bestElectricRed);
  lowerHull.position.set(0, 1.0, 0);
  lowerHull.castShadow = true;
  g.add(lowerHull);

  // Aerodynamic roof crown
  const roofHull = extrudeSideProfile([
    [-4.85, 2.78], [4.95, 2.78], [4.95, 3.06], [4.55, 3.18], [-4.30, 3.18], [-4.82, 2.98],
  ], W - 0.02, 0.10, M.bestElectricRed);
  roofHull.position.set(0, 2.98, 0);
  roofHull.castShadow = true;
  g.add(roofHull);

  // Electric blue & white zero-emission livery band
  const eBand = new THREE.Mesh(new THREE.BoxGeometry(W + 0.04, 0.22, L - 0.6), M.electricBlue);
  eBand.position.set(0, 1.38, 0.1);
  g.add(eBand);
  const wBand = new THREE.Mesh(new THREE.BoxGeometry(W + 0.05, 0.08, L - 0.6), M.bestWhite);
  wBand.position.set(0, 1.52, 0.1);
  g.add(wBand);

  // Rooftop streamlined battery pack shroud
  const batteryPod = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.34, 6.2), M.darkTrim);
  batteryPod.position.set(0, 3.30, 0.2);
  g.add(batteryPod);
  const bStripe = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.08, 5.8), M.electricBlue);
  bStripe.position.set(0, 3.32, 0.2);
  g.add(bStripe);

  // Visible blue modern passenger seats inside panoramic flush glass
  for (let sz = -2.8; sz <= 3.6; sz += 1.15) {
    [-0.78, 0.78].forEach((sx) => {
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.68, 0.42), M.seatBlue);
      seat.position.set(sx, 1.52, sz);
      g.add(seat);
    });
  }
  const glassSide = new THREE.Mesh(new THREE.BoxGeometry(W + 0.02, 1.14, L - 1.1), M.busGlass);
  glassSide.position.set(0, 2.24, 0.18);
  g.add(glassSide);

  // Glossy wraparound black front face + panoramic windshield + glowing cyan/amber LED display
  const mask = new THREE.Mesh(new THREE.BoxGeometry(W - 0.04, 1.85, 0.16), M.blackGloss);
  mask.position.set(0, 2.02, -4.92);
  g.add(mask);
  const dest = new THREE.Mesh(
    new THREE.PlaneGeometry(1.9, 0.44),
    new THREE.MeshBasicMaterial({ map: makeDestBoardTex(`e-BEST ${route}`, '#050b12', '#38bdf8', 'ZERO EMISSION') })
  );
  dest.position.set(0, 2.66, -5.02); dest.rotation.y = Math.PI; g.add(dest);

  // Sleek LED DRL headlight strips & rear full-width LED tail light bar
  [-0.86, 0.86].forEach((lx) => {
    const drl = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.09, 0.06), M.drl);
    drl.position.set(lx, 0.94, -5.02); g.add(drl);
  });
  const rearBar = new THREE.Mesh(new THREE.BoxGeometry(W - 0.4, 0.14, 0.08), brakeMat);
  rearBar.position.set(0, 1.02, 5.0); g.add(rearBar);

  // Slim aerodynamic side mirrors
  [-1.40, 1.40].forEach((mx) => {
    const mir = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.30, 0.12), M.blackGloss);
    mir.position.set(mx, 2.20, -4.75); g.add(mir);
  });

  // Plates
  const fPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.24), M.plateYellow);
  fPlate.position.set(0, 0.56, -5.03); fPlate.rotation.y = Math.PI; g.add(fPlate);
  const rPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.24), M.plateYellow);
  rPlate.position.set(0, 0.56, 5.03); g.add(rPlate);

  // 6 Rotating Wheels (3-axle low-floor electric bus)
  [-3.0, 1.65, 2.95].forEach((wz, ai) => {
    [-1.20, 1.20].forEach((wx) => {
      const w = makeWheel(0.46, ai > 0 ? 0.32 : 0.26, M.rimDark, ai === 1);
      w.position.set(wx, 0.46, wz);
      g.add(w);
      wheels.push(w);
    });
  });

  addContactShadow(g, 3.3, 10.6);
  g.userData = { wheels, brakeMat, length: L, width: W };
  return g;
}

// Backwards-compatible wrapper randomly picking from all 3 BEST bus models!
export function createBestBusMesh(route = '103', variant = 0) {
  if (variant % 3 === 1) return createBestDoubleDeckerMesh(route);
  if (variant % 3 === 2) return createBestElectricBusMesh(route);
  return createBestSingleBusMesh(route);
}

// =========================================================================
// 3. MUMBAI KAALI-PEELI TAXI (Sculpted Premier Padmini / Modern Cab)
// =========================================================================
export function createTaxiMesh() {
  const g = new THREE.Group();
  const wheels = [];
  const brakeMat = new THREE.MeshBasicMaterial({ color: 0xb91c1c });

  // Rounded black lower chassis
  const lower = extrudeSideProfile([
    [-2.05, 0.32], [2.05, 0.32], [2.08, 0.86], [1.92, 0.94], [-1.85, 0.94], [-2.08, 0.72],
  ], 1.80, 0.08, M.blackGloss);
  lower.position.set(0, 0.63, 0);
  lower.castShadow = true;
  g.add(lower);

  // Classic yellow upper cabin with sloping front/rear windshields
  const cabin = extrudeSideProfile([
    [-0.95, 0.92], [1.18, 0.92], [0.85, 1.56], [-0.52, 1.56],
  ], 1.58, 0.06, M.taxiYellow);
  cabin.position.set(0, 1.24, 0.14);
  cabin.castShadow = true;
  g.add(cabin);

  // Tinted glass wraparound windows + B-pillar
  const win = new THREE.Mesh(new THREE.BoxGeometry(1.60, 0.42, 1.72), M.busGlass);
  win.position.set(0, 1.26, 0.14);
  g.add(win);
  const bPillar = new THREE.Mesh(new THREE.BoxGeometry(1.64, 0.48, 0.12), M.taxiYellow);
  bPillar.position.set(0, 1.26, 0.12);
  g.add(bPillar);

  // Iconic roof "TAXI" beacon light
  const beacon = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.22), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
  beacon.position.set(0, 1.63, 0.05);
  g.add(beacon);

  // Chrome bumpers, front grille, round chrome headlights, mirrors & plates
  [-2.10, 2.10].forEach((bz) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.14, 0.16), M.chrome);
    b.position.set(0, 0.42, bz); g.add(b);
  });
  const grille = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.24, 0.08), M.chrome);
  grille.position.set(0, 0.66, -2.06); g.add(grille);

  [-0.64, 0.64].forEach((lx) => {
    const hl = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.08, 12), M.headlight);
    hl.rotation.x = Math.PI * 0.5; hl.position.set(lx, 0.72, -2.06); g.add(hl);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, 0.08), brakeMat);
    tl.position.set(lx, 0.70, 2.08); g.add(tl);
    const mir = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.10, 0.10), M.blackGloss);
    mir.position.set(lx > 0 ? 0.90 : -0.90, 1.04, -0.58); g.add(mir);
  });
  const fPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.54, 0.18), M.plateYellow);
  fPlate.position.set(0, 0.42, -2.19); fPlate.rotation.y = Math.PI; g.add(fPlate);
  const rPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.54, 0.18), M.plateYellow);
  rPlate.position.set(0, 0.42, 2.19); g.add(rPlate);

  // 4 Rotating Wheels
  [-1.30, 1.28].forEach((wz) => {
    [-0.86, 0.86].forEach((wx) => {
      const w = makeWheel(0.32, 0.20, M.rimSilver);
      w.position.set(wx, 0.32, wz);
      g.add(w);
      wheels.push(w);
    });
  });

  addContactShadow(g, 2.4, 4.7);
  g.userData = { wheels, brakeMat, length: 4.15, width: 1.85 };
  return g;
}

// =========================================================================
// 4. MODERN INDIAN PRIVATE CAR / HATCHBACK / SEDAN
// =========================================================================
export function createCarMesh(color = 0x3b82f6) {
  const g = new THREE.Group();
  const wheels = [];
  const brakeMat = new THREE.MeshBasicMaterial({ color: 0xb91c1c });
  const bodyMat = new THREE.MeshPhysicalMaterial({ color, roughness: 0.26, metalness: 0.36, clearcoat: 0.78 });

  const body = extrudeSideProfile([
    [-2.08, 0.32], [2.08, 0.32], [2.08, 0.92], [1.62, 0.98], [1.10, 1.48], [-0.45, 1.48], [-1.05, 0.96], [-2.02, 0.82],
  ], 1.84, 0.10, bodyMat);
  body.position.set(0, 0.90, 0);
  body.castShadow = true;
  g.add(body);

  const win = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.40, 1.92), M.busGlass);
  win.position.set(0, 1.22, 0.24);
  g.add(win);
  const bPillar = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.42, 0.12), M.darkTrim);
  bPillar.position.set(0, 1.22, 0.22);
  g.add(bPillar);

  const grille = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.22, 0.08), M.darkTrim);
  grille.position.set(0, 0.62, -2.09); g.add(grille);
  [-0.68, 0.68].forEach((lx) => {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.14, 0.08), M.drl);
    hl.position.set(lx, 0.72, -2.08); g.add(hl);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.16, 0.08), brakeMat);
    tl.position.set(lx, 0.78, 2.09); g.add(tl);
    const mir = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.10, 0.10), bodyMat);
    mir.position.set(lx > 0 ? 0.96 : -0.96, 1.02, -0.58); g.add(mir);
  });

  [-1.32, 1.32].forEach((wz) => {
    [-0.88, 0.88].forEach((wx) => {
      const w = makeWheel(0.33, 0.22, M.rimSilver);
      w.position.set(wx, 0.33, wz);
      g.add(w);
      wheels.push(w);
    });
  });

  addContactShadow(g, 2.45, 4.75);
  g.userData = { wheels, brakeMat, length: 4.2, width: 1.9 };
  return g;
}

// =========================================================================
// 5. INDIAN DELIVERY VAN (Tata Ace / Chhota Hathi style)
// =========================================================================
export function createDeliveryVanMesh() {
  const g = new THREE.Group();
  const wheels = [];
  const brakeMat = new THREE.MeshBasicMaterial({ color: 0xb91c1c });

  const cab = extrudeSideProfile([
    [-2.20, 0.38], [-0.70, 0.38], [-0.70, 2.02], [-1.52, 2.02], [-2.12, 1.25], [-2.22, 0.72],
  ], 1.88, 0.08, M.bestWhite);
  cab.position.set(0, 1.20, -1.45);
  cab.castShadow = true;
  g.add(cab);

  const ws = new THREE.Mesh(new THREE.PlaneGeometry(1.62, 0.72), M.busGlass);
  ws.position.set(0, 1.56, -2.02);
  ws.rotation.y = Math.PI;
  ws.rotation.x = 0.28;
  g.add(ws);

  const cargo = new THREE.Mesh(new THREE.BoxGeometry(2.02, 2.05, 3.05), new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.48 }));
  cargo.position.set(0, 1.44, 0.72);
  cargo.castShadow = true;
  g.add(cargo);
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.06, 0.26, 3.08), M.taxiYellow);
  stripe.position.set(0, 1.22, 0.72);
  g.add(stripe);

  const bump = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.22, 0.16), M.bumper);
  bump.position.set(0, 0.48, -2.26); g.add(bump);
  [-0.68, 0.68].forEach((lx) => {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.18, 0.08), M.headlight);
    hl.position.set(lx, 0.74, -2.26); g.add(hl);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.18, 0.08), brakeMat);
    tl.position.set(lx, 0.72, 2.26); g.add(tl);
    const mir = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.22, 0.10), M.darkTrim);
    mir.position.set(lx > 0 ? 1.02 : -1.02, 1.42, -1.92); g.add(mir);
  });

  [-1.48, 1.42].forEach((wz) => {
    [-0.90, 0.90].forEach((wx) => {
      const w = makeWheel(0.32, 0.20, M.rimDark);
      w.position.set(wx, 0.32, wz);
      g.add(w);
      wheels.push(w);
    });
  });

  addContactShadow(g, 2.6, 5.1);
  g.userData = { wheels, brakeMat, length: 4.5, width: 2.05 };
  return g;
}

// =========================================================================
// 6. INDIAN MINI / CITY TRUCK (Eicher / Tata Goods Carrier, 6 wheels)
// =========================================================================
export function createTruckMesh() {
  const g = new THREE.Group();
  const wheels = [];
  const brakeMat = new THREE.MeshBasicMaterial({ color: 0xb91c1c });

  const cab = extrudeSideProfile([
    [-3.15, 0.52], [-1.05, 0.52], [-1.05, 2.55], [-2.55, 2.55], [-3.08, 1.55],
  ], 2.26, 0.08, new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.44 }));
  cab.position.set(0, 1.54, -2.10);
  cab.castShadow = true;
  g.add(cab);

  const ws = new THREE.Mesh(new THREE.PlaneGeometry(1.96, 0.84), M.busGlass);
  ws.position.set(0, 1.98, -2.94);
  ws.rotation.y = Math.PI;
  ws.rotation.x = 0.24;
  g.add(ws);

  const crown = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.28, 1.2), M.taxiYellow);
  crown.position.set(0, 2.70, -1.95);
  g.add(crown);

  const cargo = new THREE.Mesh(new THREE.BoxGeometry(2.38, 2.35, 4.75), new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.68 }));
  cargo.position.set(0, 1.88, 1.40);
  cargo.castShadow = true;
  g.add(cargo);
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.42, 0.34, 4.80), M.taxiYellow);
  stripe.position.set(0, 1.55, 1.40);
  g.add(stripe);

  // Bullbar chrome bumper
  const bump = new THREE.Mesh(new THREE.BoxGeometry(2.34, 0.32, 0.24), M.bumper);
  bump.position.set(0, 0.64, -3.20); g.add(bump);
  const bull = new THREE.Mesh(new THREE.BoxGeometry(1.90, 0.56, 0.08), M.chrome);
  bull.position.set(0, 0.90, -3.32); g.add(bull);

  [-0.86, 0.86].forEach((lx) => {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.20, 0.08), M.headlight);
    hl.position.set(lx, 0.96, -3.20); g.add(hl);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.20, 0.08), brakeMat);
    tl.position.set(lx, 0.86, 3.80); g.add(tl);
    const mir = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.34, 0.12), M.darkTrim);
    mir.position.set(lx > 0 ? 1.24 : -1.24, 1.98, -2.75); g.add(mir);
  });

  // 6 Heavy rotating truck wheels
  [-2.10, 1.45, 2.55].forEach((wz, ai) => {
    [-1.08, 1.08].forEach((wx) => {
      const w = makeWheel(0.46, ai > 0 ? 0.32 : 0.26, M.rimSilver, ai === 1);
      w.position.set(wx, 0.46, wz);
      g.add(w);
      wheels.push(w);
    });
  });

  addContactShadow(g, 3.0, 7.6);
  g.userData = { wheels, brakeMat, length: 7.0, width: 2.4 };
  return g;
}

// =========================================================================
// 7. TRAFFIC KAALI-PEELI AUTO (Sculpted Bajaj RE silhouette + 3 rotating wheels!)
// =========================================================================
export function createTrafficAutoMesh(livery = null) {
  const g = new THREE.Group();
  const wheels = [];
  const brakeMat = new THREE.MeshBasicMaterial({ color: 0xb91c1c });
  const lowerMat = livery
    ? new THREE.MeshStandardMaterial({ color: livery.lower, roughness: 0.28, metalness: 0.25 })
    : M.blackGloss;
  const upperMat = livery
    ? new THREE.MeshStandardMaterial({ color: livery.upper, roughness: 0.30, metalness: 0.14 })
    : M.taxiYellow;

  const body = extrudeSideProfile([
    [-1.28, 0.32], [1.24, 0.32], [1.22, 0.98], [-0.82, 0.98], [-1.26, 0.82],
  ], 1.50, 0.08, lowerMat);
  body.position.set(0, 0.65, 0);
  body.castShadow = true;
  g.add(body);

  const upper = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.24, 1.98), upperMat);
  upper.position.set(0, 1.04, 0.04);
  g.add(upper);

  const ws = new THREE.Mesh(new THREE.PlaneGeometry(1.26, 0.56), M.glass);
  ws.position.set(0, 1.44, -0.96);
  ws.rotation.y = Math.PI;
  ws.rotation.x = 0.16;
  g.add(ws);

  const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.16, 2.08), M.darkTrim);
  canopy.position.set(0, 1.84, 0.12);
  g.add(canopy);
  const rc = new THREE.Mesh(new THREE.BoxGeometry(1.50, 0.72, 0.10), M.darkTrim);
  rc.position.set(0, 1.46, 1.12);
  g.add(rc);
  const rWin = new THREE.Mesh(new THREE.PlaneGeometry(0.84, 0.28), M.glass);
  rWin.position.set(0, 1.46, 1.18);
  g.add(rWin);

  [-0.44, 0.44].forEach((hx) => {
    const hl = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.10, 0.06, 10), M.headlight);
    hl.rotation.x = Math.PI * 0.5; hl.position.set(hx, 0.76, -1.31); g.add(hl);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.14, 0.06), brakeMat);
    tl.position.set(hx > 0 ? 0.56 : -0.56, 0.58, 1.28); g.add(tl);
  });

  const fw = makeWheel(0.26, 0.16, M.rimSilver);
  fw.position.set(0, 0.26, -1.16); g.add(fw); wheels.push(fw);
  [-0.74, 0.74].forEach((wx) => {
    const rw = makeWheel(0.26, 0.16, M.rimSilver);
    rw.position.set(wx, 0.26, 0.74); g.add(rw); wheels.push(rw);
  });

  addContactShadow(g, 2.2, 3.2);
  g.userData = { wheels, brakeMat, length: 2.6, width: 1.6 };
  return g;
}

// =========================================================================
// 8. INDIAN COMMUTER MOTORCYCLE / DELIVERY SCOOTER (2 rotating wheels!)
// =========================================================================
export function createTwoWheelerMesh(isScooter = true) {
  const g = new THREE.Group();
  const wheels = [];
  const brakeMat = new THREE.MeshBasicMaterial({ color: 0xb91c1c });
  const colors = [0x0ea5e9, 0xe11d48, 0xf97316, 0x16a34a, 0x334155, 0xf8fafc];
  const col = colors[Math.floor(Math.random() * colors.length)];
  const bodyMat = new THREE.MeshStandardMaterial({ color: col, roughness: 0.34, metalness: 0.35 });

  const wr = isScooter ? 0.24 : 0.31;
  const wz = isScooter ? 0.62 : 0.68;
  [-wz, wz].forEach((z) => {
    const w = makeWheel(wr, 0.10, M.rimSilver);
    w.position.set(0, wr, z);
    g.add(w);
    wheels.push(w);
  });

  if (isScooter) {
    const apron = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.64, 0.30), bodyMat);
    apron.position.set(0, 0.64, -0.46); apron.rotation.x = 0.24; g.add(apron);
    const deck = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.12, 0.72), M.darkTrim);
    deck.position.set(0, 0.36, -0.05); g.add(deck);
    const rearBody = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.42, 0.78), bodyMat);
    rearBody.position.set(0, 0.58, 0.42); g.add(rearBody);
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(0.54, 0.48, 0.48),
      new THREE.MeshStandardMaterial({ color: Math.random() < 0.5 ? 0xf97316 : 0xe11d48, roughness: 0.45 })
    );
    box.position.set(0, 1.06, 0.56); g.add(box);
  } else {
    const tank = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.28, 0.56), bodyMat);
    tank.position.set(0, 0.78, -0.18); g.add(tank);
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 0.74), M.darkTrim);
    seat.position.set(0, 0.74, 0.34); g.add(seat);
    const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.85, 6), M.chrome);
    exhaust.rotation.x = Math.PI * 0.48; exhaust.position.set(0.20, 0.36, 0.36); g.add(exhaust);
  }

  // Handlebar, front headlight & rear brake lamp
  const hb = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.05, 0.05), M.chrome);
  hb.position.set(0, isScooter ? 1.02 : 0.98, -0.46); g.add(hb);
  const hl = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.08), M.headlight);
  hl.position.set(0, isScooter ? 0.98 : 0.88, -0.58); g.add(hl);
  const tl = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.10, 0.06), brakeMat);
  tl.position.set(0, isScooter ? 0.76 : 0.78, wz + 0.18); g.add(tl);

  // Rider torso + helmet + visor
  const rider = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.58, 0.28), new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.78 }));
  rider.position.set(0, 1.12, 0.04); rider.rotation.x = -0.16; g.add(rider);
  const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.175, 10, 8), new THREE.MeshStandardMaterial({ color: col === 0x334155 ? 0xf8fafc : 0x111827, roughness: 0.24 }));
  helmet.position.set(0, 1.54, 0.00); g.add(helmet);

  addContactShadow(g, 1.0, 2.2);
  g.userData = { wheels, brakeMat, length: 1.85, width: 0.85 };
  return g;
}
