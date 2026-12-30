// Connected 5x5 Open-World Mumbai City (20 Areas), Chunk LOD Streaming, Signals & Road-Graph GPS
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
  createBuildingFacadeTexture,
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
  createMetroViaductSegment,
  createStreetLamp,
} from './models.js';

export class MumbaiWorld {
  constructor(scene) {
    this.scene = scene;
    this.chunks = []; // { x, z, highGroup, lowGroup }
    this.colliders = []; // { minX, maxX, minZ, maxZ }
    this.signals = []; // { x, z, nsMats, ewMats, nsState, ewState }
    this.streetLamps = []; // { glow }
    this.roadMaterials = [];

    this.roadTex = createRoadTextures();
    this.curbTex = createCurbTexture();
    this.sidewalkTex = createSidewalkTexture();
    this.zebraTex = createZebraTexture();

    // Shared building facade textures (memory reuse instead of per-building canvas creation!)
    this.facadePool = {
      res: [
        createBuildingFacadeTexture('#e8d5b7', false),
        createBuildingFacadeTexture('#f3e5ab', false),
        createBuildingFacadeTexture('#d6ccc2', false),
        createBuildingFacadeTexture('#e5b8a4', false),
        createBuildingFacadeTexture('#d8e2dc', false),
      ],
      glass: [
        createBuildingFacadeTexture('#1e4e79', true),
        createBuildingFacadeTexture('#0f766e', true),
        createBuildingFacadeTexture('#334155', true),
        createBuildingFacadeTexture('#2563eb', true),
      ],
    };

    this.buildBaseWorld();
  }

  addChunk(cx, cz) {
    const highGroup = new THREE.Group();
    const lowGroup = new THREE.Group();
    this.scene.add(highGroup);
    this.scene.add(lowGroup);
    const chunk = { x: cx, z: cz, highGroup, lowGroup };
    this.chunks.push(chunk);
    return chunk;
  }

  buildBaseWorld() {
    // 1. Arabian Sea (West & South coastline)
    this.seaMat = new THREE.MeshStandardMaterial({
      color: 0x0e7490,
      roughness: 0.22,
      metalness: 0.55,
      emissive: 0x083344,
      emissiveIntensity: 0.18,
    });
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(2800, 2800), this.seaMat);
    sea.rotation.x = -Math.PI * 0.5;
    sea.position.set(-200, -1.6, 200);
    this.scene.add(sea);

    // Base land slab spanning the 5x5 city east of the Arabian Sea coast
    const landMat = new THREE.MeshStandardMaterial({ color: 0x57534e, roughness: 0.95 });
    const land = new THREE.Mesh(new THREE.PlaneGeometry(1420, 1460), landMat);
    land.rotation.x = -Math.PI * 0.5;
    land.position.set(50, -0.18, 0);
    land.receiveShadow = true;
    this.scene.add(land);

    // Shared road materials (switchable to wet puddle roughness map during monsoon!)
    this.roadMatNS = new THREE.MeshStandardMaterial({
      map: this.roadTex.map.clone(),
      bumpMap: this.roadTex.bumpMap,
      bumpScale: 0.08,
      roughness: 0.85,
      metalness: 0.04,
    });
    this.roadMatNS.map.needsUpdate = true;
    this.roadMatNS.map.repeat.set(1, 38);

    this.roadMatEW = new THREE.MeshStandardMaterial({
      map: this.roadTex.map.clone(),
      bumpMap: this.roadTex.bumpMap,
      bumpScale: 0.08,
      roughness: 0.85,
      metalness: 0.04,
    });
    this.roadMatEW.map.needsUpdate = true;
    this.roadMatEW.map.repeat.set(1, 38);
    this.roadMaterials.push(this.roadMatNS, this.roadMatEW);

    const span = 1380;
    GRID_COORDS.forEach((rx) => {
      const road = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_WIDTH, span), this.roadMatNS);
      road.rotation.x = -Math.PI * 0.5;
      road.position.set(rx, 0.01, 0);
      road.receiveShadow = true;
      this.scene.add(road);
    });
    GRID_COORDS.forEach((rz) => {
      const road = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_WIDTH, span), this.roadMatEW);
      road.rotation.x = -Math.PI * 0.5;
      road.rotation.z = Math.PI * 0.5;
      road.position.set(0, 0.015, rz);
      road.receiveShadow = true;
      this.scene.add(road);
    });

    const intMat = new THREE.MeshStandardMaterial({ color: 0x2d3138, roughness: 0.82 });
    const zebraMat = new THREE.MeshBasicMaterial({ map: this.zebraTex, transparent: true, opacity: 0.88, depthWrite: false });
    const curbMat = new THREE.MeshStandardMaterial({ map: this.curbTex, roughness: 0.8 });

    // Intersections, signals, zebra crossings & location signs (all 25 junctions!)
    GRID_COORDS.forEach((ix) => {
      GRID_COORDS.forEach((iz) => {
        const box = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_WIDTH + 0.4, ROAD_WIDTH + 0.4), intMat);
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
          const z = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_WIDTH - 2, 4.2), zebraMat);
          z.rotation.x = -Math.PI * 0.5;
          z.rotation.z = rot;
          z.position.set(ix + dx, 0.028, iz + dz);
          this.scene.add(z);
        });

        this.createIntersectionSignals(ix, iz);

        const loc = LOCATIONS.find((l) => l.x === ix && l.z === iz);
        if (loc) this.addLocationSign(ix, iz, loc);
      });
    });

    // Build all 16 city block quadrants (4x4 blocks inside 5x5 grid) as LOD-streamable chunks!
    const sidewalkMat = new THREE.MeshStandardMaterial({ map: this.sidewalkTex, roughness: 0.9 });
    sidewalkMat.map.repeat.set(14, 14);
    const lowBlockMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.92 });
    const sharedBoxGeo = new THREE.BoxGeometry(1, 1, 1);

    for (let gx = 0; gx < GRID_COORDS.length - 1; gx++) {
      for (let gz = 0; gz < GRID_COORDS.length - 1; gz++) {
        const bx = (GRID_COORDS[gx] + GRID_COORDS[gx + 1]) / 2;
        const bz = (GRID_COORDS[gz] + GRID_COORDS[gz + 1]) / 2;
        const blockSpan = ROAD_STEP - ROAD_WIDTH - 6; // 290m usable block
        const chunk = this.addChunk(bx, bz);

        // Low-detail LOD proxy block for distant visibility (single draw call!)
        const proxy = new THREE.Mesh(sharedBoxGeo, lowBlockMat);
        proxy.scale.set(220, 24, 220);
        proxy.position.set(bx, 12, bz);
        chunk.lowGroup.add(proxy);

        // High-detail sidewalk slab
        const pad = new THREE.Mesh(new THREE.PlaneGeometry(blockSpan, blockSpan), sidewalkMat);
        pad.rotation.x = -Math.PI * 0.5;
        pad.position.set(bx, 0.03, bz);
        pad.receiveShadow = true;
        chunk.highGroup.add(pad);

        // Curb borders around block
        const hSpan = blockSpan / 2;
        const cN = new THREE.Mesh(new THREE.BoxGeometry(blockSpan + 1, 0.34, 0.8), curbMat);
        cN.position.set(bx, 0.16, bz - hSpan); chunk.highGroup.add(cN);
        const cS = cN.clone(); cS.position.z = bz + hSpan; chunk.highGroup.add(cS);
        const cW = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.34, blockSpan + 1), curbMat);
        cW.position.set(bx - hSpan, 0.16, bz); chunk.highGroup.add(cW);
        const cE = cW.clone(); cE.position.x = bx + hSpan; chunk.highGroup.add(cE);

        // Buildings inside block (respecting fuel/garage/stand aprons!)
        const cellStep = 66;
        for (let lx = -99; lx <= 99; lx += cellStep) {
          for (let lz = -99; lz <= 99; lz += cellStep) {
            const wx = bx + lx;
            const wz = bz + lz;

            if (FUEL_STATIONS.some((f) => Math.hypot(wx - f.x, wz - f.z) < 42)) continue;
            if (GARAGE_SPOTS.some((g) => Math.hypot(wx - g.x, wz - g.z) < 42)) continue;
            if (AUTO_STANDS.some((s) => Math.hypot(wx - s.x, wz - s.z) < 36)) continue;

            // BKC / Lower Parel / Powai have glass corporate towers; older south/central have plaster blocks
            const isGlassDistrict =
              (Math.abs(wx + 320) < 160 && Math.abs(wz) < 160) || // BKC
              (Math.abs(wx + 320) < 160 && Math.abs(wz - 320) < 160) || // Lower Parel
              (wx > 180 && wz < -480); // Powai
            const isGlass = isGlassDistrict && Math.random() < 0.55;
            const bW = 30 + Math.random() * 14;
            const bD = 30 + Math.random() * 14;
            const bH = isGlass ? 32 + Math.random() * 42 : 14 + Math.random() * 26;
            const texPool = isGlass ? this.facadePool.glass : this.facadePool.res;
            const tex = texPool[Math.floor(Math.random() * texPool.length)];
            const bMat = new THREE.MeshStandardMaterial({
              map: tex,
              roughness: isGlass ? 0.25 : 0.78,
              metalness: isGlass ? 0.42 : 0.05,
            });
            const bld = new THREE.Mesh(sharedBoxGeo, bMat);
            bld.scale.set(bW, bH, bD);
            bld.position.set(wx, bH / 2, wz);
            bld.receiveShadow = true;
            chunk.highGroup.add(bld);

            this.colliders.push({
              minX: wx - bW / 2 - 0.8,
              maxX: wx + bW / 2 + 0.8,
              minZ: wz - bD / 2 - 0.8,
              maxZ: wz + bD / 2 + 0.8,
            });
          }
        }

        // Palms, streetlamps, bus stops & market stalls along block edges
        for (let i = -110; i <= 110; i += 73) {
          const edge = [
            [bx + i, bz - hSpan + 3.5, 0],
            [bx + i, bz + hSpan - 3.5, Math.PI],
            [bx - hSpan + 3.5, bz + i, Math.PI * 0.5],
            [bx + hSpan - 3.5, bz + i, -Math.PI * 0.5],
          ];
          edge.forEach(([px, pz, rot], ei) => {
            if (Math.random() < 0.4) {
              const p = createPalmTree(0.9 + Math.random() * 0.3);
              p.position.set(px, 0, pz);
              chunk.highGroup.add(p);
            } else if (ei % 2 === 0) {
              const lamp = createStreetLamp();
              lamp.group.position.set(px, 0, pz);
              lamp.group.rotation.y = rot;
              chunk.highGroup.add(lamp.group);
              this.streetLamps.push(lamp);
            }
          });
        }

        // Bus stop shelter & market stall per block for authentic Mumbai street feel
        const bs = createBusStopMesh();
        bs.position.set(bx - hSpan + 2.5, 0, bz);
        chunk.highGroup.add(bs);

        const stall = createMarketStallBlock();
        stall.position.set(bx, 0, bz + hSpan - 2.6);
        stall.rotation.y = Math.PI * 0.5;
        chunk.highGroup.add(stall);
      }
    }

    // === ICONIC MUMBAI LANDMARKS ===
    const seaLinkChunk = this.addChunk(-640, 160);
    [80, 240].forEach((sz) => {
      const pylon = createSeaLinkPylon();
      pylon.position.set(-640, 0, sz);
      seaLinkChunk.highGroup.add(pylon);
    });
    // Coastal Marine Drive / Worli / Juhu seawall barrier
    const seawallMat = new THREE.MeshStandardMaterial({ color: 0xdfd7c5, roughness: 0.82 });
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
        mat.roughness = 0.44 - wetAmount * 0.14;
        mat.metalness = 0.35 * wetAmount;
      } else {
        mat.roughnessMap = null;
        mat.roughness = 0.85;
        mat.metalness = 0.04;
      }
      mat.needsUpdate = true;
    });
  }

  setNightFactor(nightFactor) {
    const glow = Math.max(0, Math.min(1, nightFactor));
    for (let i = 0; i < this.streetLamps.length; i++) {
      this.streetLamps[i].glow.material.opacity = glow * 0.78;
    }
  }

  // Two-tier Chunk LOD Streaming:
  // Nearby -> highGroup visible; Mid-distance -> simplified lowGroup proxy; Far -> completely hidden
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

  // True Road-Graph BFS / Dijkstra pathfinding across the 5x5 Mumbai intersection network
  // Guarantees routes ALWAYS stay on connected roads and never cut through buildings!
  computeRoute(sx, sz, tx, tz) {
    const startNode = this.getNearestIntersection(sx, sz);
    const endNode = this.getNearestIntersection(tx, tz);
    const key = (x, z) => `${x},${z}`;

    const startKey = key(startNode.x, startNode.z);
    const endKey = key(endNode.x, endNode.z);

    // BFS on uniform 5x5 grid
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
