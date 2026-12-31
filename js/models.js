// Detailed PBR 3D Vehicle, Pedestrian & Mumbai Landmark Builders
import * as THREE from '../vendor/three.module.js';
import {
  makeCanvasTexture,
  createTireTreadTexture,
  createGlowSpriteTexture,
  createContactShadowTexture,
  createRoadSignTexture,
  createRoofTileTexture,
  createBarkTexture,
  createLeafCanopyTexture,
  createBougainvilleaTexture,
  createStripedAwningTexture,
  createHomeFrontTexture,
  createSignBoardTexture,
  createWorkshopFrontTexture,
} from './textures.js';

const sharedTireTex = createTireTreadTexture();
const redGlowTex = createGlowSpriteTexture('rgba(255,60,40,0.95)', 'rgba(255,30,15,0.4)');
const warmGlowTex = createGlowSpriteTexture('rgba(255,246,200,0.95)', 'rgba(255,210,110,0.4)');
const amberGlowTex = createGlowSpriteTexture('rgba(255,190,40,0.95)', 'rgba(255,130,0,0.35)');
const sharedShadowTex = createContactShadowTexture();
const sharedSignTex = {
  speed: createRoadSignTexture('speed'),
  nopark: createRoadSignTexture('nopark'),
  warn: createRoadSignTexture('warn'),
};

export function createPlayerAuto(customization = {}) {
  const root = new THREE.Group();
  const body = new THREE.Group(); // Suspends / pitches / rolls independently of wheels!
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
    color: lowerHex,
    roughness: 0.24,
    metalness: 0.28,
    clearcoat: 0.85,
    clearcoatRoughness: 0.16,
  });
  const upperMat = new THREE.MeshPhysicalMaterial({
    color: upperHex,
    roughness: 0.28,
    metalness: 0.1,
    clearcoat: 0.7,
    clearcoatRoughness: 0.18,
  });
  const canopyMat = new THREE.MeshStandardMaterial({ color: canopyHex, roughness: 0.9, metalness: 0.02 });
  const pipingMat = new THREE.MeshBasicMaterial({ color: pipingHex });
  const seatMat = new THREE.MeshStandardMaterial({ color: seatHex, roughness: 0.72 });
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x1a1c20, roughness: 0.42, metalness: 0.65 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe6e9ed, roughness: 0.18, metalness: 0.9 });
  const rimMat = new THREE.MeshStandardMaterial({ color: rimHex, roughness: 0.26, metalness: rimMetal });
  const tireMat = new THREE.MeshStandardMaterial({ map: sharedTireTex, roughness: 0.9 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xb8d4e0,
    roughness: 0.08,
    metalness: 0.12,
    transparent: true,
    opacity: 0.34,
  });
  const hlLensMat = new THREE.MeshBasicMaterial({ color: headlightHex });
  const brakeLensMat = new THREE.MeshBasicMaterial({ color: 0xb91c1c });
  const indLMat = new THREE.MeshBasicMaterial({ color: 0x78350f });
  const indRMat = new THREE.MeshBasicMaterial({ color: 0x78350f });

  // Lower floor pan & rear engine housing
  const floor = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.14, 2.38), lowerMat);
  floor.position.set(0, 0.32, 0.06);
  body.add(floor);

  const rearBody = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.74, 1.05), lowerMat);
  rearBody.position.set(0, 0.68, 0.74);
  rearBody.castShadow = true;
  rearBody.receiveShadow = true;
  body.add(rearBody);

  // Louvered rear vents
  const ventTex = makeCanvasTexture(256, 128, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    for (let i = 0; i < 6; i++) {
      const y = 14 + i * 18;
      ctx.fillStyle = '#050607';
      ctx.fillRect(24, y, 88, 9);
      ctx.fillRect(144, y, 88, 9);
      ctx.fillStyle = '#2d333b';
      ctx.fillRect(24, y + 9, 88, 2);
      ctx.fillRect(144, y + 9, 88, 2);
    }
  });
  const vents = new THREE.Mesh(new THREE.PlaneGeometry(1.06, 0.48), new THREE.MeshBasicMaterial({ map: ventTex, transparent: true }));
  vents.position.set(0, 0.68, 1.28);
  body.add(vents);

  // Rear wheel arches & rubber mudflaps (hollow curved fenders arching over +Y)
  const fenderMat = new THREE.MeshPhysicalMaterial({
    color: lowerHex, roughness: 0.28, metalness: 0.25, clearcoat: 0.7, side: THREE.DoubleSide,
  });
  [-0.78, 0.78].forEach((ax) => {
    const arch = new THREE.Mesh(
      new THREE.CylinderGeometry(0.36, 0.36, 0.24, 16, 1, true, 0, Math.PI),
      fenderMat
    );
    arch.rotation.z = Math.PI * 0.5;
    arch.position.set(ax, 0.28, 0.78);
    body.add(arch);
    const flap = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.04), canopyMat);
    flap.position.set(ax, 0.22, 1.14);
    flap.rotation.x = 0.14;
    body.add(flap);
  });

  // Low side doors
  [-0.76, 0.76].forEach((sx) => {
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.42, 0.85), lowerMat);
    door.position.set(sx, 0.52, -0.05);
    body.add(door);
  });

  // Front black cowl + yellow beltline + windshield surround
  const frontCowl = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.62, 0.54), lowerMat);
  frontCowl.position.set(0, 0.66, -1.08);
  frontCowl.castShadow = true;
  body.add(frontCowl);

  const yellowBelt = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.24, 0.62), upperMat);
  yellowBelt.position.set(0, 1.04, -1.02);
  body.add(yellowBelt);

  const rearBelt = new THREE.Mesh(new THREE.BoxGeometry(1.61, 0.08, 1.07), upperMat);
  rearBelt.position.set(0, 1.03, 0.74);
  body.add(rearBelt);

  // Hollow 4-bar windshield frame & clear glass (transparent for exterior AND cockpit camera!)
  const wsGroup = new THREE.Group();
  wsGroup.position.set(0, 1.46, -0.94);
  wsGroup.rotation.x = 0.16;
  const addWsBar = (bw, bh, bd, mat, bx, by, bz) => {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), mat);
    bar.position.set(bx, by, bz);
    wsGroup.add(bar);
  };
  // Yellow outer posts
  addWsBar(1.48, 0.09, 0.09, upperMat, 0, 0.345, 0);
  addWsBar(1.48, 0.09, 0.09, upperMat, 0, -0.345, 0);
  addWsBar(0.11, 0.62, 0.09, upperMat, -0.685, 0, 0);
  addWsBar(0.11, 0.62, 0.09, upperMat, 0.685, 0, 0);
  // Thin black rubber gasket inner bars
  addWsBar(1.28, 0.035, 0.095, frameMat, 0, 0.285, 0);
  addWsBar(1.28, 0.035, 0.095, frameMat, 0, -0.285, 0);
  addWsBar(0.04, 0.56, 0.095, frameMat, -0.62, 0, 0);
  addWsBar(0.04, 0.56, 0.095, frameMat, 0.62, 0, 0);
  // Clear windshield glass pane
  const wsGlass = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.55, 0.025), glassMat);
  wsGroup.add(wsGlass);
  body.add(wsGroup);

  // Animated windshield wiper pivot (rests flat along lower edge when dry)
  const wiperPivot = new THREE.Group();
  wiperPivot.position.set(0.0, 1.22, -1.03);
  const wiperBlade = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.42, 0.015), frameMat);
  wiperBlade.position.y = 0.2;
  wiperPivot.add(wiperBlade);
  wiperPivot.rotation.z = -1.28;
  body.add(wiperPivot);

  // Interior steering handlebar, fork column & glowing digital meter console (visible from Cockpit Cam!)
  const handlebar = new THREE.Group();
  handlebar.position.set(0, 0.96, -0.78);
  const forkCol = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.045, 0.62, 8), frameMat);
  forkCol.position.set(0, -0.32, -0.14);
  forkCol.rotation.x = 0.24;
  handlebar.add(forkCol);
  const hbBar = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.72, 8), chromeMat);
  hbBar.rotation.z = Math.PI * 0.5;
  handlebar.add(hbBar);
  [-0.36, 0.36].forEach((gx) => {
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.14, 8), canopyMat);
    grip.rotation.z = Math.PI * 0.5;
    grip.position.x = gx;
    handlebar.add(grip);
  });
  body.add(handlebar);

  // Curved dark dashboard cowling + painted digital fare meter screen
  const dashHood = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.18, 0.28), frameMat);
  dashHood.position.set(0, 1.09, -0.88);
  body.add(dashHood);

  const meterScreenTex = makeCanvasTexture(128, 64, (ctx, w, h) => {
    ctx.fillStyle = '#071418';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, w - 4, h - 4);
    ctx.fillStyle = '#facc15';
    ctx.font = 'bold 14px monospace';
    ctx.fillText('METER', 10, 20);
    ctx.fillStyle = '#4ade80';
    ctx.font = '900 22px monospace';
    ctx.fillText('₹ 23.0', 10, 48);
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath(); ctx.arc(108, 22, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ef4444';
    ctx.beginPath(); ctx.arc(108, 42, 6, 0, Math.PI * 2); ctx.fill();
  });
  const dashMeter = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.14, 0.16),
    new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.45 })
  );
  dashMeter.position.set(0.30, 1.15, -0.84);
  body.add(dashMeter);
  const meterFace = new THREE.Mesh(
    new THREE.PlaneGeometry(0.28, 0.11),
    new THREE.MeshBasicMaterial({ map: meterScreenTex })
  );
  meterFace.position.set(0.30, 1.15, -0.758);
  body.add(meterFace);

  // Twin headlights + additive glow sprites + real dynamic SpotLights
  const hlHaloMat = new THREE.SpriteMaterial({
    map: warmGlowTex,
    color: headlightHex,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    transparent: true,
    opacity: 0.0,
  });
  const hlHalos = [];
  [-0.44, 0.44].forEach((hx) => {
    const hsg = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.14, 0.1, 14), chromeMat);
    hsg.rotation.x = Math.PI * 0.5;
    hsg.position.set(hx, 0.78, -1.4);
    body.add(hsg);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.11, 14), hlLensMat);
    lens.position.set(hx, 0.78, -1.46);
    lens.rotation.y = Math.PI;
    body.add(lens);
    const halo = new THREE.Sprite(hlHaloMat);
    halo.position.set(hx, 0.78, -1.56);
    halo.scale.set(1.1, 1.1, 1);
    body.add(halo);
    hlHalos.push(halo);
  });

  // Dynamic headlight beam SpotLight
  const headSpot = new THREE.SpotLight(headlightHex, 0, 52, Math.PI / 5.5, 0.55, 1.2);
  headSpot.position.set(0, 0.9, -1.35);
  const headTarget = new THREE.Object3D();
  headTarget.position.set(0, -0.2, -18);
  body.add(headSpot);
  body.add(headTarget);
  headSpot.target = headTarget;

  // Front & rear brake lights + halos
  const brakeHaloMat = new THREE.SpriteMaterial({
    map: redGlowTex,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    transparent: true,
    opacity: 0.55,
  });
  [-0.64, 0.64].forEach((tx) => {
    const hsg = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, 0.06), frameMat);
    hsg.position.set(tx, 0.56, 1.28);
    body.add(hsg);
    const red = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.11, 0.07), brakeLensMat);
    red.position.set(tx + (tx > 0 ? 0.05 : -0.05), 0.56, 1.29);
    body.add(red);
    const halo = new THREE.Sprite(brakeHaloMat);
    halo.position.set(tx, 0.56, 1.42);
    halo.scale.set(0.85, 0.85, 1);
    body.add(halo);
  });

  // Left & Right Amber Turn Indicators (front & rear)
  const indLHaloMat = new THREE.SpriteMaterial({ map: amberGlowTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 });
  const indRHaloMat = new THREE.SpriteMaterial({ map: amberGlowTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 });
  [
    [-0.5, 1.03, -1.33, indLMat, indLHaloMat],
    [0.5, 1.03, -1.33, indRMat, indRHaloMat],
    [-0.69, 0.56, 1.295, indLMat, indLHaloMat],
    [0.69, 0.56, 1.295, indRMat, indRHaloMat],
  ].forEach(([ix, iy, iz, mat, hMat]) => {
    const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.09, 0.06), mat);
    bulb.position.set(ix, iy, iz);
    body.add(bulb);
    const hs = new THREE.Sprite(hMat);
    hs.position.set(ix, iy, iz + (iz > 0 ? 0.12 : -0.12));
    hs.scale.set(0.65, 0.65, 1);
    body.add(hs);
  });

  // RE Emblem + Plate + Chrome Bumpers
  const reTex = makeCanvasTexture(64, 64, (ctx) => {
    ctx.fillStyle = '#111'; ctx.fillRect(4, 4, 56, 56);
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.strokeRect(4, 4, 56, 56);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 30px sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('RE', 32, 34);
  });
  const reBadge = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.2), new THREE.MeshBasicMaterial({ map: reTex }));
  reBadge.position.set(0, 0.78, -1.44);
  reBadge.rotation.y = Math.PI;
  body.add(reBadge);

  const plateTex = makeCanvasTexture(128, 72, (ctx, w, h) => {
    ctx.fillStyle = '#f5b700'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#111'; ctx.lineWidth = 6; ctx.strokeRect(3, 3, w - 6, h - 6);
    ctx.fillStyle = '#111'; ctx.font = '900 28px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('MH 01', w / 2, 32);
    ctx.font = '800 24px sans-serif'; ctx.fillText('2026', w / 2, 58);
  });
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.28), new THREE.MeshBasicMaterial({ map: plateTex }));
  plate.position.set(0, 0.38, 1.3);
  body.add(plate);

  const rearBumper = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.06, 0.08), chromeMat);
  rearBumper.position.set(0, 0.28, 1.35);
  body.add(rearBumper);

  const frontGuard = new THREE.Mesh(
    new THREE.CylinderGeometry(0.34, 0.34, 0.25, 14, 1, true, 0, Math.PI),
    fenderMat
  );
  frontGuard.rotation.z = Math.PI * 0.5;
  frontGuard.position.set(0, 0.28, -1.24);
  body.add(frontGuard);

  // Driver & Passenger Seats
  const rearSeat = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.22, 0.52), seatMat);
  rearSeat.position.set(0, 0.62, 0.42);
  body.add(rearSeat);
  const rearBack = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.48, 0.14), seatMat);
  rearBack.position.set(0, 0.9, 0.66);
  body.add(rearBack);

  // Driver mesh
  const driverTorso = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.52, 0.26), new THREE.MeshStandardMaterial({ color: 0x1e40af, roughness: 0.78 }));
  driverTorso.position.set(0, 1.02, -0.34);
  body.add(driverTorso);
  const driverHead = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 10), new THREE.MeshStandardMaterial({ color: 0x6f432c, roughness: 0.8 }));
  driverHead.position.set(0, 1.38, -0.34);
  body.add(driverHead);

  // Seated Passenger Mesh (hidden until picked up!)
  const passengerGroup = new THREE.Group();
  const paxShirtMat = new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.72 });
  const paxTorso = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.52, 0.28), paxShirtMat);
  paxTorso.position.set(0.24, 1.0, 0.36);
  passengerGroup.add(paxTorso);
  const paxHead = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 10), new THREE.MeshStandardMaterial({ color: 0x7c4d32, roughness: 0.8 }));
  paxHead.position.set(0.24, 1.36, 0.36);
  passengerGroup.add(paxHead);
  passengerGroup.visible = false;
  body.add(passengerGroup);

  // Open side roll-cage bars connecting floor to canopy roof
  const barGeo = new THREE.CylinderGeometry(0.024, 0.024, 1.15, 6);
  [[-0.75, 1.26, -0.08], [0.75, 1.26, -0.08], [-0.75, 1.26, 0.52], [0.75, 1.26, 0.52]].forEach(([bx, by, bz]) => {
    const bar = new THREE.Mesh(barGeo, frameMat);
    bar.position.set(bx, by, bz);
    body.add(bar);
  });

  // Roof Canopy (spans smoothly front-to-back from windshield top at z=-0.92 to rear at z=1.28!)
  const roofFlat = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.08, 2.2), canopyMat);
  roofFlat.position.set(0, 1.82, 0.18);
  roofFlat.castShadow = true;
  body.add(roofFlat);

  const roofCrown = new THREE.Mesh(
    new THREE.CylinderGeometry(0.79, 0.79, 2.2, 18, 1, false, Math.PI * 0.5, Math.PI),
    canopyMat
  );
  roofCrown.rotation.x = Math.PI * 0.5;
  roofCrown.scale.set(1, 1, 0.24);
  roofCrown.position.set(0, 1.83, 0.18);
  roofCrown.castShadow = true;
  body.add(roofCrown);

  // Subtle top yellow windshield brow strip connecting frame to canopy
  const wsBrow = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.08, 0.16), upperMat);
  wsBrow.position.set(0, 1.83, -0.88);
  body.add(wsBrow);

  const rearCanvas = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.8, 0.12), canopyMat);
  rearCanvas.position.set(0, 1.44, 1.22);
  rearCanvas.castShadow = true;
  body.add(rearCanvas);

  const rearWinFrame = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.34, 0.04), pipingMat);
  rearWinFrame.position.set(0, 1.44, 1.29);
  body.add(rearWinFrame);
  const rearWin = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.28, 0.05), new THREE.MeshStandardMaterial({ color: 0xdce8ee, roughness: 0.18, transparent: true, opacity: 0.56 }));
  rearWin.position.set(0, 1.44, 1.3);
  body.add(rearWin);

  const pipeTop = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.035, 0.035), pipingMat);
  pipeTop.position.set(0, 1.82, 1.28);
  body.add(pipeTop);
  const pipeBot = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.035, 0.035), pipingMat);
  pipeBot.position.set(0, 1.03, 1.28);
  body.add(pipeBot);
  [-0.78, 0.78].forEach((px) => {
    const sp = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.8, 0.035), pipingMat);
    sp.position.set(px, 1.42, 1.28);
    body.add(sp);
    const qPanel = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.78, 0.68), canopyMat);
    qPanel.position.set(px, 1.42, 0.88);
    body.add(qPanel);
  });

  // Side Mirrors
  [-0.86, 0.86].forEach((mx) => {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.03, 0.03), frameMat);
    arm.position.set(mx * 0.9, 1.44, -0.78);
    body.add(arm);
    const mir = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.04, 12), lowerMat);
    mir.rotation.x = Math.PI * 0.5;
    mir.position.set(mx, 1.44, -0.78);
    body.add(mir);
  });

  // Meter Flag (flips down when carrying passenger!)
  const flagPivot = new THREE.Group();
  flagPivot.position.set(-0.82, 0.96, -0.78);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.4, 6), chromeMat);
  pole.position.y = 0.2;
  flagPivot.add(pole);
  const fPlate = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.13, 0.22), new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.4 }));
  fPlate.position.set(0, 0.35, 0.06);
  flagPivot.add(fPlate);
  body.add(flagPivot);

  // Chrome passenger grab rails, exhaust tailpipe & rear bumper reflector strips
  [-0.78, 0.78].forEach((gx) => {
    const grab = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.56, 6), chromeMat);
    grab.rotation.x = Math.PI * 0.5;
    grab.position.set(gx, 0.98, 0.14);
    body.add(grab);
  });
  const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 0.34, 8), frameMat);
  exhaust.rotation.x = Math.PI * 0.5;
  exhaust.position.set(0.32, 0.22, 1.38);
  body.add(exhaust);
  const reflMat = new THREE.MeshBasicMaterial({ color: 0xff2b20 });
  [-0.58, 0.58].forEach((rx) => {
    const refl = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.038, 0.02), reflMat);
    refl.position.set(rx, 0.28, 1.40);
    body.add(refl);
  });
  // Roof chrome carrier trim at rear edge
  const rack = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.04, 0.04), chromeMat);
  rack.position.set(0, 1.98, 1.12);
  body.add(rack);

  // 3 Functional Wheels with rim dish, center cap & brake hub (front inside steering pivot!)
  const wheelGeo = new THREE.CylinderGeometry(0.27, 0.27, 0.17, 20);
  wheelGeo.rotateZ(Math.PI * 0.5);
  const hubGeo = new THREE.CylinderGeometry(0.15, 0.15, 0.185, 16);
  hubGeo.rotateZ(Math.PI * 0.5);
  const capGeo = new THREE.CylinderGeometry(0.06, 0.06, 0.21, 10);
  capGeo.rotateZ(Math.PI * 0.5);
  const buildWheel = () => {
    const wg = new THREE.Group();
    wg.add(new THREE.Mesh(wheelGeo, tireMat));
    wg.add(new THREE.Mesh(hubGeo, rimMat));
    wg.add(new THREE.Mesh(capGeo, frameMat));
    return wg;
  };

  const frontSteerPivot = new THREE.Group();
  frontSteerPivot.position.set(0, 0.27, -1.24);
  const frontWheel = buildWheel();
  frontSteerPivot.add(frontWheel);
  root.add(frontSteerPivot);

  const rearWheels = [];
  [-0.78, 0.78].forEach((wx) => {
    const wg = buildWheel();
    wg.position.set(wx, 0.27, 0.78);
    root.add(wg);
    rearWheels.push(wg);
  });

  // Soft radial ground contact shadow (no hard rectangular box!)
  const blob = new THREE.Mesh(
    new THREE.PlaneGeometry(2.5, 3.6),
    new THREE.MeshBasicMaterial({ map: sharedShadowTex, transparent: true, opacity: 0.78, depthWrite: false })
  );
  blob.rotation.x = -Math.PI * 0.5;
  blob.position.y = 0.032;
  root.add(blob);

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

// === TRAFFIC VEHICLES ===
export function createBestBusMesh(route = '103') {
  const g = new THREE.Group();
  const redMat = new THREE.MeshPhysicalMaterial({ color: 0xcc1f24, roughness: 0.35, clearcoat: 0.6 });
  const creamMat = new THREE.MeshStandardMaterial({ color: 0xf7e4b2, roughness: 0.48 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(2.55, 4.1, 8.2), redMat);
  body.position.set(0, 2.5, 0);
  body.castShadow = true;
  g.add(body);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(2.48, 0.22, 8.1), creamMat);
  roof.position.set(0, 4.64, 0);
  g.add(roof);
  const mid = new THREE.Mesh(new THREE.BoxGeometry(2.59, 0.24, 8.24), creamMat);
  mid.position.set(0, 2.56, 0);
  g.add(mid);
  const winTex = makeCanvasTexture(256, 64, (ctx, w, h) => {
    ctx.fillStyle = '#ffeec2'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#1a1c20';
    for (let x = 0; x < w; x += 32) ctx.fillRect(x, 0, 5, h);
  });
  const wMat = new THREE.MeshBasicMaterial({ map: winTex });
  [1.7, 3.5].forEach((wy) => {
    [-1.29, 1.29].forEach((sx) => {
      const p = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 1.0), wMat);
      p.position.set(sx, wy, 0);
      p.rotation.y = sx > 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
      g.add(p);
    });
  });
  const boardTex = makeCanvasTexture(128, 32, (ctx, w, h) => {
    ctx.fillStyle = '#0d3b46'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#ffcb05'; ctx.font = 'bold 20px sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(`BEST ${route}`, w / 2, h / 2 + 1);
  });
  const bFront = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.44), new THREE.MeshBasicMaterial({ map: boardTex }));
  bFront.position.set(0, 2.56, -4.12);
  bFront.rotation.y = Math.PI;
  g.add(bFront);
  const bRear = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.44), new THREE.MeshBasicMaterial({ map: boardTex }));
  bRear.position.set(0, 2.56, 4.12);
  g.add(bRear);
  [-0.95, 0.95].forEach((tx) => {
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.2, 0.08), new THREE.MeshBasicMaterial({ color: 0xff3b30 }));
    tl.position.set(tx, 0.9, 4.12);
    g.add(tl);
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.2, 0.08), new THREE.MeshBasicMaterial({ color: 0xfff3c4 }));
    hl.position.set(tx, 0.9, -4.12);
    g.add(hl);
  });
  return g;
}

export function createTaxiMesh() {
  const g = new THREE.Group();
  const blackMat = new THREE.MeshPhysicalMaterial({ color: 0x15181c, roughness: 0.3, clearcoat: 0.6 });
  const yellowMat = new THREE.MeshStandardMaterial({ color: 0xf5b700, roughness: 0.35 });
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.72, 4.0), blackMat);
  base.position.set(0, 0.62, 0);
  g.add(base);
  const cab = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.64, 2.1), yellowMat);
  cab.position.set(0, 1.28, 0.12);
  g.add(cab);
  const win = new THREE.Mesh(new THREE.BoxGeometry(1.69, 0.44, 1.9), new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.2 }));
  win.position.set(0, 1.26, 0.12);
  g.add(win);
  [-0.68, 0.68].forEach((tx) => {
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 0.08), new THREE.MeshBasicMaterial({ color: 0xff3b30 }));
    tl.position.set(tx, 0.65, 2.02); g.add(tl);
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 0.08), new THREE.MeshBasicMaterial({ color: 0xfff3c4 }));
    hl.position.set(tx, 0.65, -2.02); g.add(hl);
  });
  return g;
}

export function createCarMesh(color = 0x3b82f6) {
  const g = new THREE.Group();
  const mat = new THREE.MeshPhysicalMaterial({ color, roughness: 0.28, metalness: 0.35, clearcoat: 0.7 });
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.66, 4.2), mat);
  base.position.set(0, 0.6, 0);
  g.add(base);
  const cab = new THREE.Mesh(new THREE.BoxGeometry(1.64, 0.56, 2.2), mat);
  cab.position.set(0, 1.2, 0.18);
  g.add(cab);
  const win = new THREE.Mesh(new THREE.BoxGeometry(1.67, 0.38, 1.95), new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.15 }));
  win.position.set(0, 1.18, 0.18);
  g.add(win);
  [-0.7, 0.7].forEach((tx) => {
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.14, 0.08), new THREE.MeshBasicMaterial({ color: 0xff3b30 }));
    tl.position.set(tx, 0.64, 2.12); g.add(tl);
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.14, 0.08), new THREE.MeshBasicMaterial({ color: 0xfff3c4 }));
    hl.position.set(tx, 0.64, -2.12); g.add(hl);
  });
  return g;
}

export function createTruckMesh() {
  const g = new THREE.Group();
  const cab = new THREE.Mesh(new THREE.BoxGeometry(2.3, 2.2, 2.2), new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.48 }));
  cab.position.set(0, 1.45, -2.1);
  g.add(cab);
  const cargo = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.5, 4.8), new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.62 }));
  cargo.position.set(0, 1.7, 1.4);
  g.add(cargo);
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.45, 0.3, 4.84), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
  stripe.position.set(0, 1.5, 1.4);
  g.add(stripe);
  [-0.85, 0.85].forEach((tx) => {
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.18, 0.08), new THREE.MeshBasicMaterial({ color: 0xff3b30 }));
    tl.position.set(tx, 0.85, 3.82); g.add(tl);
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.18, 0.08), new THREE.MeshBasicMaterial({ color: 0xfff3c4 }));
    hl.position.set(tx, 0.85, -3.22); g.add(hl);
  });
  return g;
}

export function createTrafficAutoMesh() {
  const g = new THREE.Group();
  const black = new THREE.MeshStandardMaterial({ color: 0x181b20, roughness: 0.4 });
  const yellow = new THREE.MeshStandardMaterial({ color: 0xf5b700, roughness: 0.4 });
  const low = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.72, 2.45), black);
  low.position.set(0, 0.64, 0);
  g.add(low);
  const top = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.86, 2.05), yellow);
  top.position.set(0, 1.42, 0.12);
  g.add(top);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.16, 2.15), black);
  roof.position.set(0, 1.88, 0.12);
  g.add(roof);
  [-0.58, 0.58].forEach((tx) => {
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.08), new THREE.MeshBasicMaterial({ color: 0xff3b30 }));
    tl.position.set(tx, 0.62, 1.24); g.add(tl);
  });
  return g;
}

export function createTwoWheelerMesh(isScooter = true) {
  const g = new THREE.Group();
  const colors = [0x0ea5e9, 0xe11d48, 0xf97316, 0x16a34a, 0x475569];
  const col = colors[Math.floor(Math.random() * colors.length)];
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.55, 1.65), new THREE.MeshStandardMaterial({ color: col, roughness: 0.42 }));
  body.position.set(0, 0.5, 0);
  g.add(body);
  const rider = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.62, 0.34), new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.75 }));
  rider.position.set(0, 1.08, 0.04);
  g.add(rider);
  const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.19, 10, 8), new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.25 }));
  helmet.position.set(0, 1.54, 0.04);
  g.add(helmet);
  if (isScooter) {
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.52, 0.52), new THREE.MeshStandardMaterial({ color: Math.random() < 0.5 ? 0xf97316 : 0xe11d48, roughness: 0.45 }));
    box.position.set(0, 1.06, 0.52);
    g.add(box);
  }
  return g;
}

export function createPedestrianMesh(shirtColor = 0x2563eb) {
  const g = new THREE.Group();
  const pantMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 });
  const legGeo = new THREE.BoxGeometry(0.14, 0.72, 0.16);
  const legL = new THREE.Mesh(legGeo, pantMat);
  legL.position.set(-0.09, 0.36, 0);
  g.add(legL);
  const legR = new THREE.Mesh(legGeo, pantMat);
  legR.position.set(0.09, 0.36, 0);
  g.add(legR);
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.58, 0.24), new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.75 }));
  torso.position.y = 1.0;
  g.add(torso);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), new THREE.MeshStandardMaterial({ color: 0x7c4d32, roughness: 0.8 }));
  head.position.y = 1.44;
  g.add(head);
  g.userData = { legL, legR, torso };
  return g;
}

// === LANDMARKS ===
export function createGatewayOfIndia() {
  const g = new THREE.Group();
  const stone = new THREE.MeshStandardMaterial({ color: 0xd4a56a, roughness: 0.78 });
  const trim = new THREE.MeshStandardMaterial({ color: 0xb68149, roughness: 0.75 });
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(36, 1.8, 18), trim);
  plinth.position.y = 0.9; g.add(plinth);
  [-9.5, 9.5].forEach((px) => {
    const pier = new THREE.Mesh(new THREE.BoxGeometry(8.5, 19, 10), stone);
    pier.position.set(px, 11.3, 0); g.add(pier);
  });
  const top = new THREE.Mesh(new THREE.BoxGeometry(27.6, 7.6, 10.2), stone);
  top.position.set(0, 21.8, 0); g.add(top);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(5.6, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), trim);
  dome.position.set(0, 25.8, 0); g.add(dome);
  [[-12, -4], [12, -4], [-12, 4], [12, 4]].forEach(([tx, tz]) => {
    const t = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.8, 28, 8), stone);
    t.position.set(tx, 15.8, tz); g.add(t);
  });
  return g;
}

export function createCstStation() {
  const g = new THREE.Group();
  const sand = new THREE.MeshStandardMaterial({ color: 0xc98863, roughness: 0.74 });
  const cream = new THREE.MeshStandardMaterial({ color: 0xf2dfc8, roughness: 0.68 });
  const domeMat = new THREE.MeshStandardMaterial({ color: 0x8b4c39, roughness: 0.62 });
  const wing = new THREE.Mesh(new THREE.BoxGeometry(58, 16, 14), sand);
  wing.position.set(0, 8, 0); g.add(wing);
  const tower = new THREE.Mesh(new THREE.CylinderGeometry(8.2, 9.2, 12, 8), cream);
  tower.position.set(0, 21.5, 0); g.add(tower);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(8, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58), domeMat);
  dome.position.set(0, 27.2, 0); g.add(dome);
  const spire = new THREE.Mesh(new THREE.ConeGeometry(1.1, 7.5, 8), cream);
  spire.position.set(0, 38.2, 0); g.add(spire);
  for (let wx = -24; wx <= 24; wx += 6) {
    if (Math.abs(wx) < 5) continue;
    const w = new THREE.Mesh(new THREE.BoxGeometry(2.4, 3.6, 14.4), new THREE.MeshBasicMaterial({ color: 0xffe4a3 }));
    w.position.set(wx, 9.2, 0); g.add(w);
  }
  return g;
}

export function createSeaLinkPylon() {
  const g = new THREE.Group();
  const pylonMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.48 });
  const cableMat = new THREE.MeshBasicMaterial({ color: 0xe2e8f0 });
  [-15, 15].forEach((lx) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(3.0, 60, 4.0), pylonMat);
    leg.position.set(lx * 0.82, 28, 0);
    leg.rotation.z = lx > 0 ? 0.18 : -0.18;
    g.add(leg);
  });
  [24, 46].forEach((cy) => {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(cy === 24 ? 24 : 15, 2.4, 3.4), pylonMat);
    beam.position.set(0, cy, 0); g.add(beam);
  });
  for (let i = 1; i <= 7; i++) {
    const dist = i * 18;
    const topY = 28 + i * 4;
    [-12.2, 12.2].forEach((sx) => {
      [1, -1].forEach((dir) => {
        const p1 = new THREE.Vector3(sx, topY, 0);
        const p2 = new THREE.Vector3(sx, 1.2, dir * dist);
        const len = p1.distanceTo(p2);
        const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, len, 4), cableMat);
        cable.position.copy(p1).add(p2).multiplyScalar(0.5);
        cable.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), p2.clone().sub(p1).normalize());
        g.add(cable);
      });
    });
  }
  return g;
}

export function createFuelStationMesh(label = 'CNG & PETROL') {
  const g = new THREE.Group();
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(14, 0.8, 12), new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 }));
  canopy.position.y = 5.4; g.add(canopy);
  const band = new THREE.Mesh(new THREE.BoxGeometry(14.3, 0.55, 12.3), new THREE.MeshBasicMaterial({ color: 0x16a34a }));
  band.position.y = 5.4; g.add(band);
  [[-5.6, -4.6], [5.6, -4.6], [-5.6, 4.6], [5.6, 4.6]].forEach(([px, pz]) => {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 5.4, 8), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.5 }));
    col.position.set(px, 2.7, pz); g.add(col);
  });
  [-2.4, 2.4].forEach((bx) => {
    const pump = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.7, 0.6), new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.4 }));
    pump.position.set(bx, 0.85, 0); g.add(pump);
  });
  const signTex = makeCanvasTexture(256, 64, (ctx, w, h) => {
    ctx.fillStyle = '#14532d'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#fde047'; ctx.font = 'bold 28px sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(label, w / 2, h / 2 + 1);
  });
  const sign = new THREE.Mesh(new THREE.BoxGeometry(9.5, 1.5, 0.2), new THREE.MeshBasicMaterial({ map: signTex }));
  sign.position.set(0, 6.45, 5.8); g.add(sign);
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(4.8, 5.6, 28),
    new THREE.MeshBasicMaterial({ color: 0x22c55e, side: THREE.DoubleSide, transparent: true, opacity: 0.65 })
  );
  ring.rotation.x = -Math.PI * 0.5; ring.position.y = 0.08; g.add(ring);
  return g;
}

export function createGarageBayMesh() {
  const g = new THREE.Group();
  const shed = new THREE.Mesh(new THREE.BoxGeometry(15, 6.2, 11), new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.55 }));
  shed.position.set(0, 3.1, -3); g.add(shed);
  const signTex = makeCanvasTexture(256, 64, (ctx, w, h) => {
    ctx.fillStyle = '#0d3b46'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#ffcb05'; ctx.font = '900 32px sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('AUTO GARAGE', w / 2, h / 2 + 1);
  });
  const sign = new THREE.Mesh(new THREE.BoxGeometry(11, 1.8, 0.25), new THREE.MeshBasicMaterial({ map: signTex }));
  sign.position.set(0, 6.9, 2.5); g.add(sign);
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(4.8, 5.6, 28),
    new THREE.MeshBasicMaterial({ color: 0xf5b700, side: THREE.DoubleSide, transparent: true, opacity: 0.65 })
  );
  ring.rotation.x = -Math.PI * 0.5; ring.position.set(0, 0.08, 3); g.add(ring);
  return g;
}

// Shared prop materials (massive draw/memory savings across 16 city chunks)
const propBarkMat = new THREE.MeshStandardMaterial({ map: createBarkTexture(false), roughness: 0.94 });
const propPalmBarkMat = new THREE.MeshStandardMaterial({ map: createBarkTexture(true), roughness: 0.92 });
const propLeafTex = createLeafCanopyTexture();
const propPalmLeafMat = new THREE.MeshStandardMaterial({ color: 0x3b8a34, roughness: 0.72, side: THREE.DoubleSide });
const propCanopyDark = new THREE.MeshStandardMaterial({ map: propLeafTex, color: 0xd0e8b8, roughness: 0.85 });
const propCanopyLight = new THREE.MeshStandardMaterial({ map: propLeafTex, color: 0xf4ffd4, roughness: 0.80 });
const propFlowerMat = new THREE.MeshStandardMaterial({ map: createBougainvilleaTexture(), roughness: 0.82 });
const propPlanterMat = new THREE.MeshStandardMaterial({ color: 0x3a4240, roughness: 0.88 });
const propLampGreenMat = new THREE.MeshStandardMaterial({ color: 0x1e4231, roughness: 0.48, metalness: 0.35 });
const propLampGoldMat = new THREE.MeshStandardMaterial({ color: 0xc9a036, roughness: 0.35, metalness: 0.65 });
const propSteelMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.52, metalness: 0.45 });
const propConcreteMat = new THREE.MeshStandardMaterial({ color: 0x8b8f94, roughness: 0.90 });
const propWoodMat = new THREE.MeshStandardMaterial({ color: 0x7c4824, roughness: 0.90 });
const propGlassMat = new THREE.MeshStandardMaterial({ color: 0x99c4d8, roughness: 0.2, metalness: 0.2, transparent: true, opacity: 0.46 });
const propTarpMats = [
  new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.78 }),
  new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.78 }),
  new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.78 }),
  new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.78 }),
];

// Shared pitched-roof & home/eatery/workshop materials
const propRoofMats = [
  new THREE.MeshStandardMaterial({ map: createRoofTileTexture('#8f3b26'), roughness: 0.86 }),
  new THREE.MeshStandardMaterial({ map: createRoofTileTexture('#b84523'), roughness: 0.84 }),
  new THREE.MeshStandardMaterial({ map: createRoofTileTexture('#5e3729'), roughness: 0.88 }),
];
const propHomeFrontMats = [
  new THREE.MeshStandardMaterial({ map: createHomeFrontTexture('#e9dcc2', '#5b331e', '#1f5a44'), roughness: 0.88 }),
  new THREE.MeshStandardMaterial({ map: createHomeFrontTexture('#dfd4be', '#4f2c1b', '#7f3e2b'), roughness: 0.88 }),
  new THREE.MeshStandardMaterial({ map: createHomeFrontTexture('#c7dad2', '#4a3222', '#1d5e59'), roughness: 0.88 }),
];
const propHomeWallMats = [
  new THREE.MeshStandardMaterial({ color: 0xe4d6ba, roughness: 0.9 }),
  new THREE.MeshStandardMaterial({ color: 0xd5c9b3, roughness: 0.9 }),
  new THREE.MeshStandardMaterial({ color: 0xbdd1c8, roughness: 0.9 }),
];
const propAwningMat = new THREE.MeshStandardMaterial({ map: createStripedAwningTexture('#155e33', '#f2cf3d'), roughness: 0.76, side: THREE.DoubleSide });
const propEaterySigns = [
  new THREE.MeshBasicMaterial({ map: createSignBoardTexture('UDUPI HOTEL', '#c2410c', '#fff8e7') }),
  new THREE.MeshBasicMaterial({ map: createSignBoardTexture('VADA PAV & CHAI', '#b91c1c', '#fef08a') }),
  new THREE.MeshBasicMaterial({ map: createSignBoardTexture('SHREE BAKERY', '#166534', '#fff8e7') }),
];
const propWorkshopFrontMats = [
  new THREE.MeshStandardMaterial({ map: createWorkshopFrontTexture('AUTO WORKSHOP'), roughness: 0.86 }),
  new THREE.MeshStandardMaterial({ map: createWorkshopFrontTexture('TYRE & PUNCTURE'), roughness: 0.86 }),
];

export function createPalmTree(scale = 1) {
  const g = new THREE.Group();
  // Ringed brown gently curved coconut palm trunk
  for (let i = 0; i < 4; i++) {
    const seg = new THREE.Mesh(
      new THREE.CylinderGeometry(0.19 - i * 0.015, 0.27 - i * 0.015, 2.0, 8),
      propPalmBarkMat
    );
    seg.position.set(i * 0.14, 0.95 + i * 1.72, 0);
    seg.rotation.z = -0.07 * (i + 1);
    seg.castShadow = true;
    g.add(seg);
  }
  const topX = 0.46;
  const topY = 7.0;
  const coc = new THREE.Mesh(new THREE.SphereGeometry(0.30, 7, 6), propWoodMat);
  coc.position.set(topX, topY - 0.15, 0);
  g.add(coc);
  // 9 broad lush arching fronds
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    const frond = new THREE.Group();
    frond.position.set(topX, topY, 0);
    frond.rotation.y = a;
    const inner = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.06, 0.76), propPalmLeafMat);
    inner.position.set(1.1, 0.34, 0);
    inner.rotation.z = 0.30;
    inner.castShadow = true;
    frond.add(inner);
    const tip = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.05, 0.50), propPalmLeafMat);
    tip.position.set(2.9, -0.14, 0);
    tip.rotation.z = -0.52;
    frond.add(tip);
    g.add(frond);
  }
  g.scale.setScalar(scale);
  return g;
}

// Tall spreading sunlit avenue tree (textured grey-brown trunk + layered olive/lime foliage)
export function createShadeTree(scale = 1) {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.46, 4.6, 8), propBarkMat);
  trunk.position.y = 2.3;
  trunk.castShadow = true;
  g.add(trunk);
  // Flared forked branches for natural silhouette
  [[-0.7, 4.2, 0.3, 0.42], [0.75, 4.3, -0.35, -0.45]].forEach(([bx, by, bz, rz]) => {
    const br = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.22, 2.2, 6), propBarkMat);
    br.position.set(bx, by, bz);
    br.rotation.z = rz;
    g.add(br);
  });
  const puffs = [
    [0, 6.0, 0, 2.9, propCanopyDark],
    [-1.7, 5.4, 0.9, 2.1, propCanopyLight],
    [1.75, 5.5, -0.7, 2.2, propCanopyLight],
    [0.4, 5.2, 1.6, 1.9, propCanopyDark],
    [-0.8, 6.7, -1.0, 2.0, propCanopyLight],
    [0.9, 6.4, 0.7, 1.85, propCanopyLight],
  ];
  puffs.forEach(([px, py, pz, r, mat]) => {
    const p = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), mat);
    p.position.set(px, py, pz);
    p.scale.y = 0.72;
    p.castShadow = true;
    g.add(p);
  });
  g.scale.setScalar(scale);
  return g;
}

export function createMetroViaductSegment(len = 80) {
  const g = new THREE.Group();
  const deck = new THREE.Mesh(new THREE.BoxGeometry(9.6, 1.8, len), propConcreteMat);
  deck.position.y = 11.0; g.add(deck);
  const parapetMat = new THREE.MeshStandardMaterial({ color: 0xdbeafe, roughness: 0.72 });
  [-4.6, 4.6].forEach((px) => {
    const par = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.2, len), parapetMat);
    par.position.set(px, 12.4, 0); g.add(par);
  });
  [-len * 0.33, len * 0.33].forEach((pz) => {
    const pier = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.45, 10.6, 8), propConcreteMat);
    pier.position.set(0, 5.3, pz); g.add(pier);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(7.2, 1.2, 2.8), propConcreteMat);
    cap.position.set(0, 10.1, pz); g.add(cap);
  });
  return g;
}

// Heritage dark-green & gold lantern streetlamp (matches sunlit avenue charm!)
export function createStreetLamp() {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.26, 0.9, 8), propLampGreenMat);
  base.position.y = 0.45; g.add(base);
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.23, 0.14, 8), propLampGoldMat);
  collar.position.y = 0.92; g.add(collar);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.125, 4.6, 7), propLampGreenMat);
  pole.position.y = 3.2; pole.castShadow = true; g.add(pole);
  const capLow = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.14, 0.16, 8), propLampGoldMat);
  capLow.position.y = 5.5; g.add(capLow);
  const lantern = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.68, 0.42), new THREE.MeshBasicMaterial({ color: 0xfff3d0 }));
  lantern.position.y = 5.9; g.add(lantern);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.32, 4), propLampGreenMat);
  roof.position.y = 6.38; roof.rotation.y = Math.PI * 0.25; g.add(roof);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: warmGlowTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.0 }));
  glow.position.set(0, 5.9, 0);
  glow.scale.set(5.2, 5.2, 1);
  g.add(glow);
  return { group: g, glow };
}

// Vibrant roadside concrete planter box bursting with magenta-pink bougainvillea flowers!
export function createFlowerPlanterMesh() {
  const g = new THREE.Group();
  const box = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.62, 1.15), propPlanterMat);
  box.position.y = 0.31;
  box.castShadow = true;
  g.add(box);
  const rim = new THREE.Mesh(new THREE.BoxGeometry(3.34, 0.10, 1.28), propConcreteMat);
  rim.position.y = 0.62;
  g.add(rim);
  [[-0.9, 0.98, 0, 0.62], [0, 1.12, 0.05, 0.72], [0.9, 0.96, -0.04, 0.64]].forEach(([fx, fy, fz, r]) => {
    const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0), propFlowerMat);
    bush.position.set(fx, fy, fz);
    bush.scale.set(1.1, 0.85, 0.88);
    g.add(bush);
  });
  return g;
}

// Cozy 1-story pitched-roof neighborhood home (terracotta tiles, wooden door & shuttered windows!)
export function createNeighborhoodHomeMesh(variant = 0) {
  const g = new THREE.Group();
  const w = 13.5;
  const d = 10.2;
  const h = 5.4;
  const fMat = propHomeFrontMats[variant % propHomeFrontMats.length];
  const wMat = propHomeWallMats[variant % propHomeWallMats.length];
  const rMat = propRoofMats[variant % propRoofMats.length];

  const box = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [wMat, wMat, wMat, wMat, fMat, wMat]);
  box.position.y = h / 2;
  box.castShadow = true;
  box.receiveShadow = true;
  g.add(box);

  // Sloped double-pitched terracotta tiled roof with overhanging eaves
  const slopeGeo = new THREE.BoxGeometry(w + 1.4, 0.36, d * 0.64);
  const frontRoof = new THREE.Mesh(slopeGeo, rMat);
  frontRoof.position.set(0, h + 1.45, d * 0.25);
  frontRoof.rotation.x = 0.44;
  frontRoof.castShadow = true;
  g.add(frontRoof);
  const backRoof = new THREE.Mesh(slopeGeo, rMat);
  backRoof.position.set(0, h + 1.45, -d * 0.25);
  backRoof.rotation.x = -0.44;
  g.add(backRoof);
  const ridge = new THREE.Mesh(new THREE.BoxGeometry(w + 1.5, 0.28, 0.42), rMat);
  ridge.position.y = h + 2.75;
  g.add(ridge);
  // Solid gable end walls closing the pitched roof cleanly
  const gableShape = new THREE.Shape();
  gableShape.moveTo(-d * 0.5, 0);
  gableShape.lineTo(d * 0.5, 0);
  gableShape.lineTo(0, 2.7);
  gableShape.closePath();
  const gableGeo = new THREE.ExtrudeGeometry(gableShape, { depth: 0.4, bevelEnabled: false });
  gableGeo.rotateY(Math.PI * 0.5);
  [-w / 2, w / 2 - 0.4].forEach((gx) => {
    const gm = new THREE.Mesh(gableGeo, wMat);
    gm.position.set(gx, h, 0);
    g.add(gm);
  });
  const stoop = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.28, 1.5), propConcreteMat);
  stoop.position.set(0, 0.14, d / 2 + 0.72);
  g.add(stoop);
  return g;
}

// Open-front Mumbai Udupi / Vada-Pav / Chai eatery with striped awning & wooden benches!
export function createRoadsideEateryMesh(variant = 0) {
  const g = new THREE.Group();
  const w = 12.6;
  const d = 8.4;
  const wallMat = propHomeWallMats[variant % propHomeWallMats.length];
  const rMat = propRoofMats[1]; // Warm bright terracotta roof

  // Back & side walls (open front dining porch!)
  const back = new THREE.Mesh(new THREE.BoxGeometry(w, 4.4, d * 0.58), wallMat);
  back.position.set(0, 2.2, -d * 0.21);
  back.castShadow = true;
  g.add(back);
  // Porch slab
  const slab = new THREE.Mesh(new THREE.BoxGeometry(w + 0.4, 0.24, d + 0.6), propConcreteMat);
  slab.position.set(0, 0.12, 0);
  slab.receiveShadow = true;
  g.add(slab);
  // Wooden front support posts
  [-w / 2 + 0.35, w / 2 - 0.35].forEach((px) => {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 4.0, 6), propWoodMat);
    p.position.set(px, 2.0, d / 2 - 0.25);
    g.add(p);
  });
  // Sloped bright terracotta front roof
  const roof = new THREE.Mesh(new THREE.BoxGeometry(w + 1.2, 0.34, d + 1.6), rMat);
  roof.position.set(0, 4.85, 0.35);
  roof.rotation.x = 0.26;
  roof.castShadow = true;
  g.add(roof);
  // Bold signboard fascia + green-yellow striped awning overhang!
  const sign = new THREE.Mesh(new THREE.BoxGeometry(w - 0.8, 1.15, 0.24), propEaterySigns[variant % propEaterySigns.length]);
  sign.position.set(0, 4.05, d / 2 + 0.15);
  g.add(sign);
  const awning = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.2, 1.25), propAwningMat);
  awning.position.set(0, 3.15, d / 2 + 0.55);
  awning.rotation.x = -0.35;
  g.add(awning);
  // Wooden dining bench + snack counter inside open porch
  const counter = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.1, 1.3), propWoodMat);
  counter.position.set(-2.6, 0.65, 1.4);
  g.add(counter);
  const table = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.12, 1.3), propWoodMat);
  table.position.set(2.8, 0.92, 1.6);
  g.add(table);
  const bench = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.12, 0.55), propWoodMat);
  bench.position.set(2.8, 0.50, 2.55);
  g.add(bench);
  // Potted plant beside eatery
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.24, 0.55, 8), propRoofMats[1]);
  pot.position.set(-w / 2 + 0.6, 0.28, d / 2 + 0.65);
  g.add(pot);
  const plant = new THREE.Mesh(new THREE.DodecahedronGeometry(0.55, 0), propCanopyLight);
  plant.position.set(-w / 2 + 0.6, 0.95, d / 2 + 0.65);
  g.add(plant);
  return g;
}

// Weathered 2-story Mumbai Workshop / Auto Garage shophouse
export function createWorkshopShophouseMesh(variant = 0) {
  const g = new THREE.Group();
  const w = 13.0;
  const d = 10.6;
  const fMat = propWorkshopFrontMats[variant % propWorkshopFrontMats.length];
  const sideMat = new THREE.MeshStandardMaterial({ color: 0x627380, roughness: 0.9 });
  const rMat = propRoofMats[2];

  const base = new THREE.Mesh(new THREE.BoxGeometry(w, 4.8, d), [sideMat, sideMat, sideMat, sideMat, fMat, sideMat]);
  base.position.y = 2.4;
  base.castShadow = true;
  g.add(base);
  const upper = new THREE.Mesh(new THREE.BoxGeometry(w, 4.2, d - 0.6), propHomeFrontMats[1]);
  upper.position.set(0, 6.9, -0.3);
  upper.castShadow = true;
  g.add(upper);
  const balcony = new THREE.Mesh(new THREE.BoxGeometry(w + 0.4, 0.3, 1.4), propConcreteMat);
  balcony.position.set(0, 4.85, d / 2 + 0.3);
  g.add(balcony);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(w + 1.0, 0.38, d + 0.8), rMat);
  roof.position.set(0, 9.2, 0);
  roof.rotation.x = 0.16;
  g.add(roof);
  return g;
}

export function createElectricPole() {
  const g = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.BoxGeometry(0.24, 8.2, 0.24), propConcreteMat);
  pole.position.y = 4.1; g.add(pole);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.14, 0.14), propSteelMat);
  arm.position.y = 7.4; g.add(arm);
  [-1.0, 0, 1.0].forEach((ix) => {
    const ins = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.22, 6), new THREE.MeshStandardMaterial({ color: 0xe2e8f0 }));
    ins.position.set(ix, 7.58, 0); g.add(ins);
  });
  return g;
}

export function createRoadSignMesh(kind = 'speed') {
  const g = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 3.0, 6), propSteelMat);
  pole.position.y = 1.5; g.add(pole);
  const plate = new THREE.Mesh(
    new THREE.PlaneGeometry(0.85, 0.85),
    new THREE.MeshBasicMaterial({ map: sharedSignTex[kind] || sharedSignTex.speed, transparent: true, side: THREE.DoubleSide })
  );
  plate.position.set(0, 2.95, 0.06);
  g.add(plate);
  return g;
}

export function createRoadBarricadeMesh() {
  const g = new THREE.Group();
  const yellow = new THREE.MeshStandardMaterial({ color: 0xf5b700, roughness: 0.55 });
  [-0.95, 0.95].forEach((lx) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.09, 1.05, 0.65), yellow);
    leg.position.set(lx, 0.52, 0); g.add(leg);
  });
  const bar1 = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.28, 0.08), yellow);
  bar1.position.y = 0.88; g.add(bar1);
  const bar2 = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.2, 0.08), new THREE.MeshBasicMaterial({ color: 0x111827 }));
  bar2.position.y = 0.56; g.add(bar2);
  return g;
}

export function createParkedBikeMesh(color = 0x1e293b) {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color, roughness: 0.35, metalness: 0.45 });
  const tireGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.1, 10);
  tireGeo.rotateZ(Math.PI * 0.5);
  [-0.65, 0.65].forEach((wz) => {
    const w = new THREE.Mesh(tireGeo, propSteelMat);
    w.position.set(0, 0.28, wz); g.add(w);
  });
  const frame = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.42, 1.25), bodyMat);
  frame.position.set(0, 0.58, 0); g.add(frame);
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.14, 0.72), propBarkMat);
  seat.position.set(0, 0.80, 0.18); g.add(seat);
  const hb = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.06, 0.06), propSteelMat);
  hb.position.set(0, 0.96, -0.46); g.add(hb);
  g.rotation.z = 0.12; // Parked leaning gently on kickstand
  return g;
}

const cartSigns = [
  new THREE.MeshBasicMaterial({ map: createSignBoardTexture('भेळ पुरी · Bhel', '#c8281c', '#fff8e7') }),
  new THREE.MeshBasicMaterial({ map: createSignBoardTexture('नारळ पाणी', '#15803d', '#ffffff') }),
  new THREE.MeshBasicMaterial({ map: createSignBoardTexture('वडा पाव · Chai', '#b45309', '#fef08a') }),
];
const cartBodyMats = [
  new THREE.MeshStandardMaterial({ color: 0xc8281c, roughness: 0.72 }),
  new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.72 }),
  new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.72 }),
];
const coconutMat = new THREE.MeshStandardMaterial({ color: 0x65a30d, roughness: 0.65 });

export function createVendorCartMesh(variant = 0) {
  const g = new THREE.Group();
  const idx = variant % 3;
  const cart = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.84, 2.45), cartBodyMats[idx]);
  cart.position.y = 0.86;
  cart.castShadow = true;
  g.add(cart);
  const counter = new THREE.Mesh(new THREE.BoxGeometry(1.60, 0.08, 2.55), propConcreteMat);
  counter.position.y = 1.30;
  g.add(counter);
  [-0.78, 0.78].forEach((wx) => {
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.09, 12), propSteelMat);
    wheel.rotation.z = Math.PI * 0.5;
    wheel.position.set(wx, 0.36, 0);
    g.add(wheel);
  });
  [[-0.68, -1.1], [0.68, -1.1], [-0.68, 1.1], [0.68, 1.1]].forEach(([px, pz]) => {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 1.45, 5), propConcreteMat);
    p.position.set(px, 1.98, pz);
    g.add(p);
  });
  // Bold painted Marathi+English signboard fascia on both sides!
  [-0.76, 0.76].forEach((sx) => {
    const board = new THREE.Mesh(new THREE.PlaneGeometry(2.55, 0.52), cartSigns[idx]);
    board.position.set(sx, 2.54, 0);
    board.rotation.y = sx > 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
    g.add(board);
  });
  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.08, 2.75), propTarpMats[idx]);
  roof.position.set(0, 2.82, 0);
  g.add(roof);
  if (idx === 1) {
    // Stacked fresh green tender coconuts!
    for (let cx = -0.35; cx <= 0.35; cx += 0.35) {
      for (let cz = -0.8; cz <= 0.8; cz += 0.4) {
        const coc = new THREE.Mesh(new THREE.DodecahedronGeometry(0.18, 0), coconutMat);
        coc.position.set(cx, 1.50, cz);
        g.add(coc);
      }
    }
  } else {
    // Colorful snack trays on top
    const crates = [0xef4444, 0xfacc15, 0x22c55e, 0xf97316];
    crates.forEach((cc, i) => {
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.24, 0.48), new THREE.MeshStandardMaterial({ color: cc, roughness: 0.7 }));
      box.position.set((i % 2 ? 0.32 : -0.32), 1.44, i < 2 ? -0.45 : 0.45);
      g.add(box);
    });
  }
  return g;
}

export function createDeliveryVanMesh() {
  const g = new THREE.Group();
  const cab = new THREE.Mesh(
    new THREE.BoxGeometry(1.9, 1.85, 1.55),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.38 })
  );
  cab.position.set(0, 1.15, -1.55);
  g.add(cab);
  const cargo = new THREE.Mesh(
    new THREE.BoxGeometry(1.98, 2.0, 3.05),
    new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.5 })
  );
  cargo.position.set(0, 1.25, 0.72);
  g.add(cargo);
  const stripe = new THREE.Mesh(
    new THREE.BoxGeometry(2.02, 0.24, 3.08),
    new THREE.MeshBasicMaterial({ color: 0xfacc15 })
  );
  stripe.position.set(0, 1.1, 0.72);
  g.add(stripe);
  [-0.68, 0.68].forEach((tx) => {
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 0.08), new THREE.MeshBasicMaterial({ color: 0xff3b30 }));
    tl.position.set(tx, 0.72, 2.26); g.add(tl);
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 0.08), new THREE.MeshBasicMaterial({ color: 0xfff3c4 }));
    hl.position.set(tx, 0.72, -2.35); g.add(hl);
  });
  return g;
}

export function createBusStopMesh() {
  const g = new THREE.Group();
  // BEST Mumbai Bus Stop Shelter (curved red fascia, tinted glass back, steel bench & route board)
  const roof = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.22, 6.6), new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.45 }));
  roof.position.set(0, 3.18, 0); roof.rotation.z = 0.06; g.add(roof);
  const backFrame = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.6, 6.0), propSteelMat);
  backFrame.position.set(1.05, 1.5, 0); g.add(backFrame);
  const backGlass = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.1, 5.4), propGlassMat);
  backGlass.position.set(1.05, 1.65, 0); g.add(backGlass);
  const bench = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.14, 4.6), propSteelMat);
  bench.position.set(0.45, 0.56, 0); g.add(bench);
  [-2.8, 2.8].forEach((pz) => {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 3.18, 6), propSteelMat);
    p.position.set(-0.95, 1.59, pz); g.add(p);
  });
  const signTex = makeCanvasTexture(256, 64, (ctx, w, h) => {
    ctx.fillStyle = '#facc15'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#b91c1c'; ctx.font = '900 32px sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('BEST BUS STOP', w / 2, h / 2 + 2);
  });
  const sign = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.58, 3.0), new THREE.MeshBasicMaterial({ map: signTex }));
  sign.position.set(-1.18, 3.38, 0); g.add(sign);
  return g;
}

export function createAutoStandMesh() {
  const g = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 3.4, 6), propSteelMat);
  pole.position.y = 1.7; g.add(pole);
  const tex = makeCanvasTexture(256, 96, (ctx, w, h) => {
    ctx.fillStyle = '#f5b700'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#111'; ctx.lineWidth = 8; ctx.strokeRect(4, 4, w - 8, h - 8);
    ctx.fillStyle = '#111'; ctx.font = '900 32px sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('AUTO STAND', w / 2, h / 2 + 2);
  });
  const board = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.96, 0.14), new THREE.MeshBasicMaterial({ map: tex }));
  board.position.y = 3.5; g.add(board);
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(4.2, 4.9, 24),
    new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide, transparent: true, opacity: 0.65 })
  );
  ring.rotation.x = -Math.PI * 0.5; ring.position.y = 0.07; g.add(ring);
  return g;
}

export function createMarketStallBlock() {
  const g = new THREE.Group();
  const tarpMat = propTarpMats[Math.floor(Math.random() * propTarpMats.length)];
  const awning = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.16, 6.2), tarpMat);
  awning.position.set(0, 2.85, 0); awning.rotation.z = 0.22; g.add(awning);
  const valance = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.45, 6.2), new THREE.MeshBasicMaterial({ color: 0xfde047 }));
  valance.position.set(-1.68, 2.45, 0); g.add(valance);
  [-2.8, 2.8].forEach((pz) => {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.6, 5), propSteelMat);
    p.position.set(-1.45, 1.3, pz); g.add(p);
  });
  const counter = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.96, 5.6), propWoodMat);
  counter.position.set(0.35, 0.48, 0); g.add(counter);
  return g;
}
