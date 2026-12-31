// Semi-Realistic Connected 5x5 Open-World Mumbai City (20 Areas)
// Modular buildings, InstancedMesh road/rooftop details, LOD chunk streaming, signals & BFS GPS
import * as THREE from '../vendor/three.module.js';
import {
  GRID_COORDS,
  ROAD_STEP,
  ROAD_WIDTH,
  HALF_ROAD,
  LOCATIONS,
  FUEL_STATIONS,
  GARAGE_SPOTS,
  AUTO_STANDS,
} from './data.js';
import {
  createRoadTextures,
  createCurbTexture,
  createSidewalkTexture,
  createSidewalkBumpTexture,
  createBuildingFacadeBundle,
  createShopfrontTexture,
  createBillboardTexture,
  createZebraTexture,
  makeCanvasTexture,
} from './textures.js';
import {
  createGatewayOfIndia,
  createCstStation,
  createSeaLinkPylon,
  createFuelStationMesh,
  createGarageBayMesh,
  createAutoStandMesh,
  createBusStopMesh,
  createMarketStallBlock,
  createPalmTree,
  createShadeTree,
  createMetroViaductSegment,
  createStreetLamp,
  createElectricPole,
  createRoadSignMesh,
  createRoadBarricadeMesh,
  createParkedBikeMesh,
  createVendorCartMesh,
  createFlowerPlanterMesh,
  createNeighborhoodHomeMesh,
  createRoadsideEateryMesh,
  createWorkshopShophouseMesh,
} from './models.js';

export class MumbaiWorld {
  constructor(scene) {
    this.scene = scene;
    this.chunks = []; // { x, z, highGroup, lowGroup, detailGroup }
    this.colliders = []; // { minX, maxX, minZ, maxZ }
    this.signals = []; // { x, z, nsMats, ewMats, nsState, ewState }
    this.streetLamps = []; // { glow }
    this.roadMaterials = [];
    this.buildingMats = []; // For smooth night window emissive control
    this.detailGroups = []; // Toggled cleanly on LOW vs MEDIUM

    this.roadTex = createRoadTextures();
    this.curbTex = createCurbTexture();
    this.sidewalkTex = createSidewalkTexture();
    this.sidewalkBump = createSidewalkBumpTexture();
    this.zebraTex = createZebraTexture();

    // Shared building facade PBR material pool (color + warm night window emissive!)
    // Dramatic draw-call & VRAM savings versus creating 250+ unique materials.
    this.facadeMats = {
      res: [
        this.makeFacadeMat('#decbb0', 'residential', 1), // Warm sand beige
        this.makeFacadeMat('#e6d4a8', 'residential', 2), // Ochre cream
        this.makeFacadeMat('#c9bdb0', 'residential', 3), // Weathered concrete
        this.makeFacadeMat('#d9a993', 'residential', 4), // Mumbai terracotta peach
        this.makeFacadeMat('#c4d0c7', 'residential', 5), // Dusty seafoam green
        this.makeFacadeMat('#d2c5b8', 'residential', 6), // Pale taupe
      ],
      heritage: [
        this.makeFacadeMat('#cbb48b', 'heritage', 7), // Fort sandstone
        this.makeFacadeMat('#d6c6a9', 'heritage', 8), // Art Deco ivory
        this.makeFacadeMat('#b8896c', 'heritage', 9), // Colonial brick
      ],
      glass: [
        this.makeFacadeMat('#1e3a5f', 'glass', 10),
        this.makeFacadeMat('#134e4a', 'glass', 11),
        this.makeFacadeMat('#273549', 'glass', 12),
        this.makeFacadeMat('#1e40af', 'glass', 13),
      ],
    };

    this.shopMats = [0, 1, 2, 3].map((i) => new THREE.MeshStandardMaterial({
      map: createShopfrontTexture(i),
      roughness: 0.72,
      metalness: 0.08,
    }));

    this.billboardMats = [0, 1, 2, 3].map((i) => new THREE.MeshBasicMaterial({
      map: createBillboardTexture(i),
    }));

    // Shared architectural detail materials
    this.concreteMat = new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.90 });
    this.ledgeMat = new THREE.MeshStandardMaterial({ color: 0xd9cfc0, roughness: 0.85 });
    this.sintexMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.45, metalness: 0.05 });
    this.sintexBlackMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 });
    this.acMat = new THREE.MeshStandardMaterial({ color: 0xd4d4d8, roughness: 0.65, metalness: 0.25 });
    this.manholeMat = new THREE.MeshStandardMaterial({ color: 0x22262b, roughness: 0.7, metalness: 0.65 });
    this.drainMat = new THREE.MeshStandardMaterial({ color: 0x1f2428, roughness: 0.6, metalness: 0.72 });
    this.breakerMat = new THREE.MeshStandardMaterial({ color: 0xe5a910, roughness: 0.65 });
    this.wireMat = new THREE.LineBasicMaterial({ color: 0x1e242b, transparent: true, opacity: 0.75 });

    this.buildBaseWorld();
  }

  makeFacadeMat(hex, style, seed) {
    const bundle = createBuildingFacadeBundle(hex, style, seed);
    const isGlass = style === 'glass';
    const mat = new THREE.MeshStandardMaterial({
      map: bundle.map,
      emissive: isGlass ? 0xffe9b5 : 0xffd580,
      emissiveMap: bundle.emissiveMap,
      emissiveIntensity: 0.0,
      roughness: isGlass ? 0.24 : 0.82,
      metalness: isGlass ? 0.48 : 0.04,
    });
    this.buildingMats.push(mat);
    return mat;
  }

  addChunk(cx, cz) {
    const highGroup = new THREE.Group();
    const lowGroup = new THREE.Group();
    const detailGroup = new THREE.Group();
    highGroup.add(detailGroup);
    this.scene.add(highGroup);
    this.scene.add(lowGroup);
    const chunk = { x: cx, z: cz, highGroup, lowGroup, detailGroup };
    this.chunks.push(chunk);
    this.detailGroups.push(detailGroup);
    return chunk;
  }

  buildBaseWorld() {
    // 1. Arabian Sea (West & South coastline)
    this.seaMat = new THREE.MeshStandardMaterial({
      color: 0x0d5c75,
      roughness: 0.20,
      metalness: 0.58,
      emissive: 0x062938,
      emissiveIntensity: 0.14,
    });
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(2800, 2800), this.seaMat);
    sea.rotation.x = -Math.PI * 0.5;
    sea.position.set(-200, -1.6, 200);
    this.scene.add(sea);

    // Base warm-earth land slab spanning east of coast
    const landMat = new THREE.MeshStandardMaterial({ color: 0x4f4a44, roughness: 0.96 });
    const land = new THREE.Mesh(new THREE.PlaneGeometry(1420, 1460), landMat);
    land.rotation.x = -Math.PI * 0.5;
    land.position.set(50, -0.18, 0);
    land.receiveShadow = true;
    this.scene.add(land);

    // Shared detailed asphalt road materials
    this.roadMatNS = new THREE.MeshStandardMaterial({
      map: this.roadTex.map.clone(),
      bumpMap: this.roadTex.bumpMap,
      bumpScale: 0.09,
      roughness: 0.86,
      metalness: 0.04,
    });
    this.roadMatNS.map.needsUpdate = true;
    this.roadMatNS.map.repeat.set(1, 24);

    this.roadMatEW = new THREE.MeshStandardMaterial({
      map: this.roadTex.map.clone(),
      bumpMap: this.roadTex.bumpMap,
      bumpScale: 0.09,
      roughness: 0.86,
      metalness: 0.04,
    });
    this.roadMatEW.map.needsUpdate = true;
    this.roadMatEW.map.repeat.set(1, 24);
    this.roadMaterials.push(this.roadMatNS, this.roadMatEW);

    const span = 1380;
    const roadGeo = new THREE.PlaneGeometry(ROAD_WIDTH, span);
    GRID_COORDS.forEach((rx) => {
      const road = new THREE.Mesh(roadGeo, this.roadMatNS);
      road.rotation.x = -Math.PI * 0.5;
      road.position.set(rx, 0.01, 0);
      road.receiveShadow = true;
      this.scene.add(road);
    });
    GRID_COORDS.forEach((rz) => {
      const road = new THREE.Mesh(roadGeo, this.roadMatEW);
      road.rotation.x = -Math.PI * 0.5;
      road.rotation.z = Math.PI * 0.5;
      road.position.set(0, 0.015, rz);
      road.receiveShadow = true;
      this.scene.add(road);
    });

    const intMat = new THREE.MeshStandardMaterial({
      map: this.roadTex.intersectionMap,
      roughness: 0.82,
      metalness: 0.04,
    });
    const zebraMat = new THREE.MeshBasicMaterial({ map: this.zebraTex, transparent: true, opacity: 0.90, depthWrite: false });
    const curbMat = new THREE.MeshStandardMaterial({ map: this.curbTex, roughness: 0.84 });
    curbMat.map.repeat.set(1, 26);

    // 25 Signalised Intersections + Zebra Crossings + Yellow Hash Junctions
    const intGeo = new THREE.PlaneGeometry(ROAD_WIDTH + 0.4, ROAD_WIDTH + 0.4);
    const zebraGeo = new THREE.PlaneGeometry(ROAD_WIDTH - 2, 4.2);
    const signKinds = ['speed', 'nopark', 'warn'];

    GRID_COORDS.forEach((ix, gxIdx) => {
      GRID_COORDS.forEach((iz, gzIdx) => {
        const box = new THREE.Mesh(intGeo, intMat);
        box.rotation.x = -Math.PI * 0.5;
        box.position.set(ix, 0.02, iz);
        box.receiveShadow = true;
        this.scene.add(box);

        [
          [0, -(HALF_ROAD + 2.6), 0],
          [0, HALF_ROAD + 2.6, 0],
          [-(HALF_ROAD + 2.6), 0, Math.PI * 0.5],
          [HALF_ROAD + 2.6, 0, Math.PI * 0.5],
        ].forEach(([dx, dz, rot]) => {
          const z = new THREE.Mesh(zebraGeo, zebraMat);
          z.rotation.x = -Math.PI * 0.5;
          z.rotation.z = rot;
          z.position.set(ix + dx, 0.028, iz + dz);
          this.scene.add(z);
        });

        this.createIntersectionSignals(ix, iz);

        // Authentic Indian road sign near each intersection corner
        const sign = createRoadSignMesh(signKinds[(gxIdx + gzIdx) % signKinds.length]);
        sign.position.set(ix - HALF_ROAD - 2.2, 0, iz + HALF_ROAD + 6.5);
        this.scene.add(sign);

        const loc = LOCATIONS.find((l) => l.x === ix && l.z === iz);
        if (loc) this.addLocationSign(ix, iz, loc);
      });
    });

    // Instanced road surface micro-details (Manhole covers, Drain grates & Speed breakers — only 3 draw calls total!)
    this.buildInstancedRoadDetails();

    // Build all 16 city block quadrants (4x4 blocks inside 5x5 grid) as LOD-streamable chunks!
    this.sidewalkMat = new THREE.MeshStandardMaterial({
      map: this.sidewalkTex,
      bumpMap: this.sidewalkBump,
      bumpScale: 0.05,
      roughness: 0.90,
    });
    this.sidewalkMat.map.repeat.set(18, 18);
    this.sidewalkBump.repeat.set(18, 18);

    const lowBlockMat = new THREE.MeshStandardMaterial({
      color: 0xa69b8d,
      roughness: 0.92,
    });
    const sharedBoxGeo = new THREE.BoxGeometry(1, 1, 1);
    const sharedCylGeo = new THREE.CylinderGeometry(1, 1, 1, 10);

    // Collect rooftop Sintex tanks & AC units for chunk-local InstancedMesh!
    for (let gx = 0; gx < GRID_COORDS.length - 1; gx++) {
      for (let gz = 0; gz < GRID_COORDS.length - 1; gz++) {
        const bx = (GRID_COORDS[gx] + GRID_COORDS[gx + 1]) / 2;
        const bz = (GRID_COORDS[gz] + GRID_COORDS[gz + 1]) / 2;
        const blockSpan = ROAD_STEP - ROAD_WIDTH - 6; // 290m usable block
        const chunk = this.addChunk(bx, bz);

        // Low-detail LOD proxy block for distant skyline silhouette (textured warm tones, not harsh grey!)
        const proxy = new THREE.Mesh(sharedBoxGeo, lowBlockMat);
        proxy.scale.set(220, 26, 220);
        proxy.position.set(bx, 13, bz);
        chunk.lowGroup.add(proxy);

        // High-detail interlocking paver sidewalk slab
        const pad = new THREE.Mesh(new THREE.PlaneGeometry(blockSpan, blockSpan), this.sidewalkMat);
        pad.rotation.x = -Math.PI * 0.5;
        pad.position.set(bx, 0.03, bz);
        pad.receiveShadow = true;
        chunk.highGroup.add(pad);

        // Raised weathered black/yellow concrete curb borders around block
        const hSpan = blockSpan / 2;
        const cN = new THREE.Mesh(new THREE.BoxGeometry(blockSpan + 1, 0.34, 0.9), curbMat);
        cN.position.set(bx, 0.16, bz - hSpan); chunk.highGroup.add(cN);
        const cS = cN.clone(); cS.position.z = bz + hSpan; chunk.highGroup.add(cS);
        const cW = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.34, blockSpan + 1), curbMat);
        cW.position.set(bx - hSpan, 0.16, bz); chunk.highGroup.add(cW);
        const cE = cW.clone(); cE.position.x = bx + hSpan; chunk.highGroup.add(cE);

        const tankMatrices = [];
        const acMatrices = [];
        const tmpObj = new THREE.Object3D();

        // Modular Mumbai Buildings inside block
        const cellStep = 66;
        let bIdx = 0;
        for (let lx = -99; lx <= 99; lx += cellStep) {
          for (let lz = -99; lz <= 99; lz += cellStep) {
            const wx = bx + lx;
            const wz = bz + lz;
            bIdx++;

            if (FUEL_STATIONS.some((f) => Math.hypot(wx - f.x, wz - f.z) < 42)) continue;
            if (GARAGE_SPOTS.some((g) => Math.hypot(wx - g.x, wz - g.z) < 42)) continue;
            if (AUTO_STANDS.some((s) => Math.hypot(wx - s.x, wz - s.z) < 36)) continue;

            const isGlassDistrict =
              (Math.abs(wx + 320) < 160 && Math.abs(wz) < 160) || // BKC
              (Math.abs(wx + 320) < 160 && Math.abs(wz - 320) < 160) || // Lower Parel
              (wx > 180 && wz < -480); // Powai
            const isHeritageDistrict = wz > 300 && wx > -450 && wx < 450; // Fort / CSMT / Colaba

            const isGlass = isGlassDistrict && Math.random() < 0.62;
            const isHeritage = !isGlass && isHeritageDistrict && Math.random() < 0.6;
            const bW = 30 + Math.random() * 14;
            const bD = 30 + Math.random() * 14;
            const bH = isGlass ? 34 + Math.random() * 44 : isHeritage ? 18 + Math.random() * 18 : 16 + Math.random() * 26;

            const pool = isGlass ? this.facadeMats.glass : isHeritage ? this.facadeMats.heritage : this.facadeMats.res;
            const bMat = pool[(gx * 7 + gz * 3 + bIdx) % pool.length];

            // 1. Ground-floor retail shopfront plinth (non-glass buildings)
            const shopH = isGlass ? 0 : 4.6;
            if (shopH > 0) {
              const sMat = this.shopMats[bIdx % this.shopMats.length];
              const plinth = new THREE.Mesh(sharedBoxGeo, sMat);
              plinth.scale.set(bW + 0.5, shopH, bD + 0.5);
              plinth.position.set(wx, shopH / 2, wz);
              plinth.receiveShadow = true;
              chunk.highGroup.add(plinth);

              // Projecting concrete awning / canopy slab over shops
              const awning = new THREE.Mesh(sharedBoxGeo, this.ledgeMat);
              awning.scale.set(bW + 2.6, 0.45, bD + 2.6);
              awning.position.set(wx, shopH + 0.1, wz);
              chunk.detailGroup.add(awning);
            }

            // 2. Main upper building shaft
            const shaftH = bH - shopH;
            const bld = new THREE.Mesh(sharedBoxGeo, bMat);
            bld.scale.set(bW, shaftH, bD);
            bld.position.set(wx, shopH + shaftH / 2, wz);
            bld.receiveShadow = true;
            bld.castShadow = !isGlass; // Keep shadow cost crisp & reasonable
            chunk.highGroup.add(bld);

            // 3. Projecting mid-floor concrete cornice ledges + balcony accent bands (adds 3D silhouette!)
            if (!isGlass && bH > 18) {
              const midY = shopH + shaftH * 0.52;
              const cornice = new THREE.Mesh(sharedBoxGeo, this.ledgeMat);
              cornice.scale.set(bW + 1.4, 0.55, bD + 1.4);
              cornice.position.set(wx, midY, wz);
              chunk.detailGroup.add(cornice);
            }

            // 4. Rooftop parapet rim
            const parapet = new THREE.Mesh(sharedBoxGeo, this.ledgeMat);
            parapet.scale.set(bW + 0.9, 1.1, bD + 0.9);
            parapet.position.set(wx, bH + 0.45, wz);
            chunk.highGroup.add(parapet);

            // 5. Stairwell lift penthouse cabin on roof
            const cabin = new THREE.Mesh(sharedBoxGeo, this.concreteMat);
            cabin.scale.set(bW * 0.28, 3.8, bD * 0.28);
            cabin.position.set(wx + bW * 0.18, bH + 2.4, wz - bD * 0.16);
            chunk.detailGroup.add(cabin);

            // 6. Rooftop blue Sintex water tanks (instanced!)
            if (!isGlass) {
              for (let t = 0; t < 2; t++) {
                tmpObj.position.set(wx - bW * 0.22 + t * 2.4, bH + 1.9, wz + bD * 0.16);
                tmpObj.rotation.set(0, 0, 0);
                tmpObj.scale.set(0.95, 1.8, 0.95);
                tmpObj.updateMatrix();
                tankMatrices.push(tmpObj.matrix.clone());
              }
            }

            // 7. Sidewall AC condenser boxes (instanced!)
            for (let a = 0; a < 2; a++) {
              tmpObj.position.set(wx + bW / 2 + 0.35, shopH + 4.5 + a * 5.2, wz + (a === 0 ? -4 : 5));
              tmpObj.rotation.set(0, 0, 0);
              tmpObj.scale.set(0.6, 0.85, 1.25);
              tmpObj.updateMatrix();
              acMatrices.push(tmpObj.matrix.clone());
            }

            // 8. Occasional rooftop Mumbai advertisement hoarding
            if (bIdx % 5 === 0) {
              const bb = new THREE.Mesh(
                new THREE.BoxGeometry(11.5, 5.2, 0.5),
                this.billboardMats[(gx + gz + bIdx) % this.billboardMats.length]
              );
              bb.position.set(wx, bH + 3.6, wz + bD * 0.35);
              chunk.detailGroup.add(bb);
            }

            this.colliders.push({
              minX: wx - bW / 2 - 0.8,
              maxX: wx + bW / 2 + 0.8,
              minZ: wz - bD / 2 - 0.8,
              maxZ: wz + bD / 2 + 0.8,
            });
          }
        }

        // Emit per-chunk InstancedMeshes for rooftop Sintex tanks & AC units (2 draw calls total!)
        if (tankMatrices.length > 0) {
          const im = new THREE.InstancedMesh(sharedCylGeo, this.sintexMat, tankMatrices.length);
          tankMatrices.forEach((m, idx) => im.setMatrixAt(idx, m));
          im.instanceMatrix.needsUpdate = true;
          chunk.detailGroup.add(im);
        }
        if (acMatrices.length > 0) {
          const im = new THREE.InstancedMesh(sharedBoxGeo, this.acMat, acMatrices.length);
          acMatrices.forEach((m, idx) => im.setMatrixAt(idx, m));
          im.instanceMatrix.needsUpdate = true;
          chunk.detailGroup.add(im);
        }

        // Lush Sunlit Avenue Sidewalks: Spreading Trees, Ringed Palms, Heritage Lantern Lamps & Pink Bougainvillea Planters!
        const polePts = [];
        for (let i = -114; i <= 114; i += 38) {
          const edge = [
            [bx + i, bz - hSpan + 2.4, Math.PI, 0, 1],
            [bx + i, bz + hSpan - 2.4, 0, 0, -1],
            [bx - hSpan + 2.4, bz + i, -Math.PI * 0.5, 1, 0],
            [bx + hSpan - 2.4, bz + i, Math.PI * 0.5, -1, 0],
          ];
          edge.forEach(([px, pz, rot, inX, inZ], ei) => {
            if (FUEL_STATIONS.some((f) => Math.hypot(px - f.x, pz - f.z) < 28)) return;
            if (GARAGE_SPOTS.some((g) => Math.hypot(px - g.x, pz - g.z) < 28)) return;
            if (AUTO_STANDS.some((s) => Math.hypot(px - s.x, pz - s.z) < 24)) return;

            const slot = Math.abs(Math.round((i + 114) / 38));
            if (slot % 2 === 0) {
              // Alternating tall sunlit shade tree & ringed coconut palm right beside crisp B&W curb
              if ((slot + ei + gx + gz) % 3 === 0) {
                const p = createPalmTree(0.95 + (slot % 2) * 0.14);
                p.position.set(px, 0, pz);
                chunk.highGroup.add(p);
              } else {
                const tree = createShadeTree(0.95 + ((ei + gx) % 3) * 0.12);
                tree.position.set(px, 0, pz);
                chunk.highGroup.add(tree);
              }
            } else {
              // Heritage dark-green & gold lantern lamp
              const lamp = createStreetLamp();
              lamp.group.position.set(px, 0, pz);
              chunk.highGroup.add(lamp.group);
              this.streetLamps.push(lamp);
            }

            // Vibrant pink bougainvillea flower planter box tucked neatly along curb between trees & lamps!
            const fpx = px + (inZ !== 0 ? 11 : 0);
            const fpz = pz + (inX !== 0 ? 11 : 0);
            if (Math.abs(fpx - bx) < hSpan - 12 && Math.abs(fpz - bz) < hSpan - 12) {
              const planter = createFlowerPlanterMesh();
              planter.position.set(fpx, 0, fpz);
              if (inX !== 0) planter.rotation.y = Math.PI * 0.5;
              chunk.highGroup.add(planter);
            }
          });
        }

        // Cozy Street-Front Row: Pitched-Roof Homes, Open-Front Udupi/Chai Eateries & Weathered Workshops!
        let sfIdx = 0;
        for (let i = -96; i <= 96; i += 32) {
          const fronts = [
            [bx + i, bz - hSpan + 13.5, Math.PI],          // North sidewalk facing -Z
            [bx + i, bz + hSpan - 13.5, 0],                // South sidewalk facing +Z
            [bx - hSpan + 13.5, bz + i, -Math.PI * 0.5],   // West sidewalk facing -X
            [bx + hSpan - 13.5, bz + i, Math.PI * 0.5],    // East sidewalk facing +X
          ];
          fronts.forEach(([fx, fz, rot]) => {
            sfIdx++;
            if (FUEL_STATIONS.some((f) => Math.hypot(fx - f.x, fz - f.z) < 36)) return;
            if (GARAGE_SPOTS.some((g) => Math.hypot(fx - g.x, fz - g.z) < 36)) return;
            if (AUTO_STANDS.some((s) => Math.hypot(fx - s.x, fz - s.z) < 32)) return;

            const kind = (sfIdx + gx + gz) % 4;
            let bldg;
            if (kind === 0 || kind === 2) bldg = createNeighborhoodHomeMesh(sfIdx + gx);
            else if (kind === 1) bldg = createRoadsideEateryMesh(sfIdx + gz);
            else bldg = createWorkshopShophouseMesh(sfIdx);

            bldg.position.set(fx, 0, fz);
            bldg.rotation.y = rot;
            chunk.highGroup.add(bldg);

            // Solid collision box keeping auto out of street-front homes & eateries
            const isEW = Math.abs(Math.sin(rot)) > 0.5;
            const hx = isEW ? 5.4 : 7.0;
            const hz = isEW ? 7.0 : 5.4;
            this.colliders.push({ minX: fx - hx, maxX: fx + hx, minZ: fz - hz, maxZ: fz + hz });
          });
        }

        // Occasional electric utility poles along block perimeter
        [[-hSpan + 5, -60], [hSpan - 5, 60]].forEach(([ox, oz]) => {
          const ep = createElectricPole();
          ep.position.set(bx + ox, 0, bz + oz);
          chunk.detailGroup.add(ep);
          polePts.push(new THREE.Vector3(bx + ox, 7.5, bz + oz));
        });

        // Lightweight overhead utility wire segments (1 single LineSegments draw call!)
        if (polePts.length >= 2) {
          const lineVerts = [];
          for (let k = 0; k < polePts.length - 1; k++) {
            const a = polePts[k];
            const b = polePts[k + 1];
            if (a.distanceTo(b) < 95) {
              lineVerts.push(a.x, a.y, a.z, b.x, b.y, b.z);
            }
          }
          if (lineVerts.length > 0) {
            const wg = new THREE.BufferGeometry();
            wg.setAttribute('position', new THREE.Float32BufferAttribute(lineVerts, 3));
            chunk.detailGroup.add(new THREE.LineSegments(wg, this.wireMat));
          }
        }

        // Bus stops (two sides), Market awnings, Vendor carts, Parked motorcycles & Police barricades
        const bs1 = createBusStopMesh();
        bs1.position.set(bx - hSpan + 2.6, 0, bz - 18);
        chunk.highGroup.add(bs1);

        const bs2 = createBusStopMesh();
        bs2.position.set(bx + hSpan - 2.6, 0, bz + 18);
        bs2.rotation.y = Math.PI;
        chunk.detailGroup.add(bs2);

        const stall1 = createMarketStallBlock();
        stall1.position.set(bx - 22, 0, bz + hSpan - 2.8);
        stall1.rotation.y = Math.PI * 0.5;
        chunk.highGroup.add(stall1);

        const cart1 = createVendorCartMesh(gx + gz);
        cart1.position.set(bx + 18, 0, bz + hSpan - 3.0);
        cart1.rotation.y = Math.PI * 0.5;
        chunk.detailGroup.add(cart1);

        const cart2 = createVendorCartMesh(gx * 2 + gz + 1);
        cart2.position.set(bx - 18, 0, bz - hSpan + 3.0);
        cart2.rotation.y = -Math.PI * 0.5;
        chunk.detailGroup.add(cart2);

        // Parked commuter motorcycles along market sidewalk
        const bikeCols = [0x1e293b, 0xb91c1c, 0x1d4ed8, 0x0f766e];
        for (let b = 0; b < 3; b++) {
          const bike = createParkedBikeMesh(bikeCols[(b + gx + gz) % bikeCols.length]);
          bike.position.set(bx + 32 + b * 2.2, 0, bz + hSpan - 2.2);
          bike.rotation.y = 0.25;
          chunk.detailGroup.add(bike);
        }

        // Yellow police barricade near block corner
        const bar = createRoadBarricadeMesh();
        bar.position.set(bx - hSpan + 5.2, 0, bz - hSpan + 5.2);
        bar.rotation.y = Math.PI * 0.25;
        chunk.detailGroup.add(bar);
      }
    }

    // === ICONIC MUMBAI LANDMARKS ===
    const seaLinkChunk = this.addChunk(-640, 160);
    [80, 240].forEach((sz) => {
      const pylon = createSeaLinkPylon();
      pylon.position.set(-640, 0, sz);
      seaLinkChunk.highGroup.add(pylon);
    });
    const seawallMat = new THREE.MeshStandardMaterial({ color: 0xd8cfc0, roughness: 0.85 });
    for (let z = -640; z <= 640; z += 64) {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.15, 64), seawallMat);
      wall.position.set(-653.6, 0.58, z);
      seaLinkChunk.highGroup.add(wall);
    }
    this.colliders.push({ minX: -655.5, maxX: -652.5, minZ: -680, maxZ: 680 });

    // Elevated Metro Viaduct along Northern corridor (Andheri -> Powai -> Ghatkopar)
    const metroChunk = this.addChunk(0, -640);
    for (let mx = -560; mx <= 560; mx += 80) {
      const seg = createMetroViaductSegment(80);
      seg.rotation.y = Math.PI * 0.5;
      seg.position.set(mx, 0, -676);
      metroChunk.highGroup.add(seg);
    }

    // CSMT / CST Heritage Gothic Station at (0, 640)
    const cstChunk = this.addChunk(0, 640);
    const cst = createCstStation();
    cst.position.set(0, 0, 678);
    cst.rotation.y = Math.PI;
    cstChunk.highGroup.add(cst);

    // Gateway of India Monumental Arch at (640, 640)
    const gwChunk = this.addChunk(640, 640);
    const gw = createGatewayOfIndia();
    gw.position.set(678, 0, 640);
    gw.rotation.y = -Math.PI * 0.5;
    gwChunk.highGroup.add(gw);

    // Fuel / CNG Stations
    FUEL_STATIONS.forEach((fs) => {
      const m = createFuelStationMesh(fs.name.split(' ')[0] + ' CNG');
      m.position.set(fs.x, 0, fs.z);
      this.scene.add(m);
    });

    // Garage Bays
    GARAGE_SPOTS.forEach((gs) => {
      const m = createGarageBayMesh();
      m.position.set(gs.x, 0, gs.z);
      this.scene.add(m);
    });

    // Dedicated Auto-Rickshaw Stands
    AUTO_STANDS.forEach((st) => {
      const m = createAutoStandMesh();
      m.position.set(st.x, 0, st.z);
      this.scene.add(m);
    });
  }

  // Only 3 InstancedMesh draw calls for ALL road micro-details across the entire city!
  buildInstancedRoadDetails() {
    const tmp = new THREE.Object3D();
    const manholeMats = [];
    const drainMats = [];
    const breakerMats = [];

    GRID_COORDS.forEach((road) => {
      for (let pos = -580; pos <= 580; pos += 96) {
        if (GRID_COORDS.some((c) => Math.abs(c - pos) < 30)) continue;
        // Manhole covers on N-S road
        tmp.position.set(road + ((pos / 96) % 2 === 0 ? -3.4 : 3.4), 0.025, pos);
        tmp.rotation.set(0, 0, 0);
        tmp.scale.set(1, 1, 1);
        tmp.updateMatrix();
        manholeMats.push(tmp.matrix.clone());

        // Storm drain grates tucked by both curbs
        tmp.position.set(road - HALF_ROAD + 0.8, 0.026, pos + 24);
        tmp.scale.set(1, 1, 1);
        tmp.updateMatrix();
        drainMats.push(tmp.matrix.clone());

        tmp.position.set(road + HALF_ROAD - 0.8, 0.026, pos - 24);
        tmp.updateMatrix();
        drainMats.push(tmp.matrix.clone());
      }
      // Yellow-and-black speed breakers before intersections on E-W roads
      GRID_COORDS.forEach((ix) => {
        const bx = ix + 44;
        if (Math.abs(bx) < 620) {
          tmp.position.set(bx, 0.04, road);
          tmp.rotation.set(0, Math.PI * 0.5, 0);
          tmp.scale.set(1, 1, 1);
          tmp.updateMatrix();
          breakerMats.push(tmp.matrix.clone());
        }
      });
    });

    const mhGeo = new THREE.CylinderGeometry(0.55, 0.55, 0.03, 12);
    const mhInst = new THREE.InstancedMesh(mhGeo, this.manholeMat, manholeMats.length);
    manholeMats.forEach((m, i) => mhInst.setMatrixAt(i, m));
    mhInst.instanceMatrix.needsUpdate = true;
    this.scene.add(mhInst);

    const drGeo = new THREE.BoxGeometry(0.85, 0.03, 1.3);
    const drInst = new THREE.InstancedMesh(drGeo, this.drainMat, drainMats.length);
    drainMats.forEach((m, i) => drInst.setMatrixAt(i, m));
    drInst.instanceMatrix.needsUpdate = true;
    this.scene.add(drInst);

    const brGeo = new THREE.BoxGeometry(ROAD_WIDTH - 2.2, 0.14, 1.1);
    const brInst = new THREE.InstancedMesh(brGeo, this.breakerMat, breakerMats.length);
    breakerMats.forEach((m, i) => brInst.setMatrixAt(i, m));
    brInst.instanceMatrix.needsUpdate = true;
    this.scene.add(brInst);
  }

  // Toggle quality-dependent materials/details for LOW vs MEDIUM presets
  applyQuality(level) {
    const isMed = level !== 'LOW';
    this.roadMaterials.forEach((m) => {
      m.bumpMap = isMed ? this.roadTex.bumpMap : null;
      m.needsUpdate = true;
    });
    if (this.sidewalkMat) {
      this.sidewalkMat.bumpMap = isMed ? this.sidewalkBump : null;
      this.sidewalkMat.needsUpdate = true;
    }
    this.detailGroups.forEach((g) => {
      g.visible = isMed;
    });
  }

  addLocationSign(x, z, loc) {
    const tex = makeCanvasTexture(256, 80, (ctx, w, h) => {
      ctx.fillStyle = '#0f6a43';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#fff8e7';
      ctx.lineWidth = 6;
      ctx.strokeRect(4, 4, w - 8, h - 8);
      ctx.fillStyle = '#fde047';
      ctx.font = 'bold 26px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(loc.marathi, w / 2, 30);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 20px sans-serif';
      ctx.fillText(loc.name.toUpperCase(), w / 2, 60);
    });
    const g = new THREE.Group();
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.2, 6.2, 6),
      new THREE.MeshStandardMaterial({ color: 0x334155 })
    );
    pole.position.y = 3.1; g.add(pole);
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(6.4, 2.0, 0.2),
      new THREE.MeshBasicMaterial({ map: tex })
    );
    board.position.y = 6.2; g.add(board);
    g.position.set(x + HALF_ROAD + 2.4, 0, z - HALF_ROAD - 2.4);
    this.scene.add(g);
  }

  createIntersectionSignals(ix, iz) {
    const nsMats = {
      r: new THREE.MeshBasicMaterial({ color: 0xef4444 }),
      y: new THREE.MeshBasicMaterial({ color: 0x3f2e0f }),
      g: new THREE.MeshBasicMaterial({ color: 0x0f3f1e }),
    };
    const ewMats = {
      r: new THREE.MeshBasicMaterial({ color: 0x3f0f0f }),
      y: new THREE.MeshBasicMaterial({ color: 0x3f2e0f }),
      g: new THREE.MeshBasicMaterial({ color: 0x22c55e }),
    };

    const poleMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 });
    const makePost = (px, pz, mats) => {
      const post = new THREE.Group();
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 5.2, 6), poleMat);
      pole.position.y = 2.6; post.add(pole);
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.3, 0.35), poleMat);
      box.position.y = 5.2; post.add(box);
      const r = new THREE.Mesh(new THREE.CircleGeometry(0.14, 8), mats.r);
      r.position.set(0, 5.55, 0.19); post.add(r);
      const y = new THREE.Mesh(new THREE.CircleGeometry(0.14, 8), mats.y);
      y.position.set(0, 5.2, 0.19); post.add(y);
      const gr = new THREE.Mesh(new THREE.CircleGeometry(0.14, 8), mats.g);
      gr.position.set(0, 4.85, 0.19); post.add(gr);
      post.position.set(px, 0, pz);
      this.scene.add(post);
    };

    makePost(ix - HALF_ROAD - 1.5, iz - HALF_ROAD - 1.5, nsMats);
    makePost(ix + HALF_ROAD + 1.5, iz + HALF_ROAD + 1.5, ewMats);

    this.signals.push({ x: ix, z: iz, nsMats, ewMats, nsState: 'green', ewState: 'red' });
  }

  updateSignals(timeSec) {
    const cycle = timeSec % 24;
    let nsState = 'green';
    let ewState = 'red';
    if (cycle < 10) { nsState = 'green'; ewState = 'red'; }
    else if (cycle < 12) { nsState = 'yellow'; ewState = 'red'; }
    else if (cycle < 22) { nsState = 'red'; ewState = 'green'; }
    else { nsState = 'red'; ewState = 'yellow'; }

    for (let i = 0; i < this.signals.length; i++) {
      const sig = this.signals[i];
      sig.nsState = nsState;
      sig.ewState = ewState;
      sig.nsMats.r.color.setHex(nsState === 'red' ? 0xef4444 : 0x3b1212);
      sig.nsMats.y.color.setHex(nsState === 'yellow' ? 0xfacc15 : 0x3a320d);
      sig.nsMats.g.color.setHex(nsState === 'green' ? 0x22c55e : 0x0f361c);
      sig.ewMats.r.color.setHex(ewState === 'red' ? 0xef4444 : 0x3b1212);
      sig.ewMats.y.color.setHex(ewState === 'yellow' ? 0xfacc15 : 0x3a320d);
      sig.ewMats.g.color.setHex(ewState === 'green' ? 0x22c55e : 0x0f361c);
    }
  }

  getNearestIntersection(x, z) {
    const nx = GRID_COORDS.reduce((best, c) => (Math.abs(c - x) < Math.abs(best - x) ? c : best), GRID_COORDS[0]);
    const nz = GRID_COORDS.reduce((best, c) => (Math.abs(c - z) < Math.abs(best - z) ? c : best), GRID_COORDS[0]);
    return { x: nx, z: nz };
  }

  getSignalAt(x, z, axis) {
    for (let i = 0; i < this.signals.length; i++) {
      const s = this.signals[i];
      if (Math.hypot(x - s.x, z - s.z) < 28) {
        return axis === 'ns' ? s.nsState : s.ewState;
      }
    }
    return 'green';
  }

  setWetness(wetAmount) {
    this.roadMaterials.forEach((mat) => {
      if (wetAmount > 0.25) {
        mat.roughnessMap = this.roadTex.wetRoughnessMap;
        mat.roughness = 0.42 - wetAmount * 0.14;
        mat.metalness = 0.42 * wetAmount;
      } else {
        mat.roughnessMap = null;
        mat.roughness = 0.86;
        mat.metalness = 0.04;
      }
      mat.needsUpdate = true;
    });
  }

  setNightFactor(nightFactor) {
    const glow = Math.max(0, Math.min(1, nightFactor));
    for (let i = 0; i < this.streetLamps.length; i++) {
      this.streetLamps[i].glow.material.opacity = glow * 0.84;
    }
    // Warm lit building windows glow naturally at dusk/night/monsoon!
    const winGlow = Math.max(0, (glow - 0.25) * 1.15);
    for (let i = 0; i < this.buildingMats.length; i++) {
      this.buildingMats[i].emissiveIntensity = winGlow;
    }
  }

  updateStreaming(playerX, playerZ, highDist, midDist) {
    for (let i = 0; i < this.chunks.length; i++) {
      const c = this.chunks[i];
      const d = Math.hypot(c.x - playerX, c.z - playerZ);
      const hasLow = c.lowGroup.children.length > 0;
      if (d <= highDist + 160) {
        c.highGroup.visible = true;
        c.lowGroup.visible = false;
      } else if (hasLow && d <= midDist + 220) {
        c.highGroup.visible = false;
        c.lowGroup.visible = true;
      } else {
        c.highGroup.visible = false;
        c.lowGroup.visible = false;
      }
    }
  }

  computeRoute(sx, sz, tx, tz) {
    const startNode = this.getNearestIntersection(sx, sz);
    const endNode = this.getNearestIntersection(tx, tz);
    const key = (x, z) => `${x},${z}`;

    const startKey = key(startNode.x, startNode.z);
    const queue = [[startNode.x, startNode.z]];
    const parent = new Map();
    parent.set(startKey, null);

    while (queue.length > 0) {
      const [cx, cz] = queue.shift();
      if (cx === endNode.x && cz === endNode.z) break;
      const ix = GRID_COORDS.indexOf(cx);
      const iz = GRID_COORDS.indexOf(cz);
      const neighbors = [];
      if (ix > 0) neighbors.push([GRID_COORDS[ix - 1], cz]);
      if (ix < GRID_COORDS.length - 1) neighbors.push([GRID_COORDS[ix + 1], cz]);
      if (iz > 0) neighbors.push([cx, GRID_COORDS[iz - 1]]);
      if (iz < GRID_COORDS.length - 1) neighbors.push([cx, GRID_COORDS[iz + 1]]);
      for (const [nx, nz] of neighbors) {
        const nk = key(nx, nz);
        if (!parent.has(nk)) {
          parent.set(nk, [cx, cz]);
          queue.push([nx, nz]);
        }
      }
    }

    const pathNodes = [];
    let cur = [endNode.x, endNode.z];
    while (cur) {
      pathNodes.unshift({ x: cur[0], z: cur[1] });
      cur = parent.get(key(cur[0], cur[1])) || null;
    }

    const pts = [{ x: sx, z: sz }];
    pathNodes.forEach((n) => pts.push(n));
    pts.push({ x: tx, z: tz });
    return pts;
  }

  getNearestLocation(x, z) {
    let best = LOCATIONS[0];
    let bestD = Infinity;
    for (let i = 0; i < LOCATIONS.length; i++) {
      const loc = LOCATIONS[i];
      const d = Math.hypot(x - loc.x, z - loc.z);
      if (d < bestD) { bestD = d; best = loc; }
    }
    return best;
  }
}
