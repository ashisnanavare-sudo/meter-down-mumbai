// Connected Open-World Mumbai City Builder, Chunk Streaming, Traffic Signals & GPS Pathfinding
import * as THREE from '../vendor/three.module.js';
import {
  GRID_COORDS,
  ROAD_WIDTH,
  HALF_ROAD,
  LOCATIONS,
  FUEL_STATIONS,
  GARAGE_SPOTS,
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
  createPalmTree,
  createMetroViaductSegment,
  createStreetLamp,
} from './models.js';

export class MumbaiWorld {
  constructor(scene) {
    this.scene = scene;
    this.chunks = []; // { x, z, group }
    this.colliders = []; // { minX, maxX, minZ, maxZ }
    this.signals = []; // { x, z, nsMats: {r,y,g}, ewMats: {r,y,g} }
    this.streetLamps = []; // { glow }
    this.roadMaterials = [];
    this.roadTex = createRoadTextures();
    this.curbTex = createCurbTexture();
    this.sidewalkTex = createSidewalkTexture();
    this.zebraTex = createZebraTexture();

    this.buildBaseWorld();
  }

  addChunk(cx, cz) {
    const g = new THREE.Group();
    this.scene.add(g);
    const chunk = { x: cx, z: cz, group: g };
    this.chunks.push(chunk);
    return chunk;
  }

  buildBaseWorld() {
    // 1. Arabian Sea to the West & South of Marine Drive / Gateway
    const seaGeo = new THREE.PlaneGeometry(1800, 1800);
    this.seaMat = new THREE.MeshStandardMaterial({
      color: 0x0e7490,
      roughness: 0.22,
      metalness: 0.55,
      emissive: 0x083344,
      emissiveIntensity: 0.18,
    });
    const sea = new THREE.Mesh(seaGeo, this.seaMat);
    sea.rotation.x = -Math.PI * 0.5;
    sea.position.set(-200, -1.6, 200);
    this.scene.add(sea);

    // City base slab (sits slightly below roads, east of Sea Link coastline)
    const landMat = new THREE.MeshStandardMaterial({ color: 0x57534e, roughness: 0.95 });
    const land = new THREE.Mesh(new THREE.PlaneGeometry(980, 1020), landMat);
    land.rotation.x = -Math.PI * 0.5;
    land.position.set(70, -0.18, 0);
    land.receiveShadow = true;
    this.scene.add(land);

    // Coastal strip for Marine Drive & Bandra-Worli approach
    const coastStrip = new THREE.Mesh(new THREE.PlaneGeometry(70, 960), landMat);
    coastStrip.rotation.x = -Math.PI * 0.5;
    coastStrip.position.set(-420, -0.16, 0);
    this.scene.add(coastStrip);

    // Shared road material (dynamically switched to wetRoughnessMap during rain!)
    this.roadMatNS = new THREE.MeshStandardMaterial({
      map: this.roadTex.map.clone(),
      bumpMap: this.roadTex.bumpMap,
      bumpScale: 0.08,
      roughness: 0.85,
      metalness: 0.04,
    });
    this.roadMatNS.map.needsUpdate = true;
    this.roadMatNS.map.repeat.set(1, 28);

    this.roadMatEW = new THREE.MeshStandardMaterial({
      map: this.roadTex.map.clone(),
      bumpMap: this.roadTex.bumpMap,
      bumpScale: 0.08,
      roughness: 0.85,
      metalness: 0.04,
    });
    this.roadMatEW.map.needsUpdate = true;
    this.roadMatEW.map.repeat.set(1, 28);

    this.roadMaterials.push(this.roadMatNS, this.roadMatEW);

    const span = 940;
    // 3 North-South Avenues (X = -420, 0, +420)
    GRID_COORDS.forEach((rx) => {
      const road = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_WIDTH, span), this.roadMatNS);
      road.rotation.x = -Math.PI * 0.5;
      road.position.set(rx, 0.01, 0);
      road.receiveShadow = true;
      this.scene.add(road);
    });

    // 3 East-West Avenues (Z = -420, 0, +420)
    GRID_COORDS.forEach((rz) => {
      const road = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_WIDTH, span), this.roadMatEW);
      road.rotation.x = -Math.PI * 0.5;
      road.rotation.z = Math.PI * 0.5;
      road.position.set(0, 0.015, rz);
      road.receiveShadow = true;
      this.scene.add(road);
    });

    // Yellow-black curb strips along roads + Intersections with Zebra crossings & Traffic Signals
    const intMat = new THREE.MeshStandardMaterial({ color: 0x2d3138, roughness: 0.82 });
    const zebraMat = new THREE.MeshBasicMaterial({ map: this.zebraTex, transparent: true, opacity: 0.88, depthWrite: false });
    const curbMat = new THREE.MeshStandardMaterial({ map: this.curbTex, roughness: 0.8 });

    GRID_COORDS.forEach((ix) => {
      GRID_COORDS.forEach((iz) => {
        const box = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_WIDTH + 0.4, ROAD_WIDTH + 0.4), intMat);
        box.rotation.x = -Math.PI * 0.5;
        box.position.set(ix, 0.02, iz);
        box.receiveShadow = true;
        this.scene.add(box);

        // 4 zebra crossings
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

        // Traffic Signal Group at intersection
        this.createIntersectionSignals(ix, iz);

        // Neighborhood Signboard
        const loc = LOCATIONS.find((l) => l.x === ix && l.z === iz);
        if (loc) this.addLocationSign(ix, iz, loc);
      });
    });

    // Build 4 main city block quadrants as streamable chunks + perimeter chunks
    const blockCenters = [
      [-210, -210],
      [210, -210],
      [-210, 210],
      [210, 210],
    ];
    const buildingColors = ['#e8d5b7', '#f3e5ab', '#d6ccc2', '#cbd5e1', '#e5b8a4', '#d8e2dc', '#f5ebe0'];
    const glassColors = ['#1e4e79', '#0f766e', '#334155', '#2563eb'];

    const sidewalkMat = new THREE.MeshStandardMaterial({ map: this.sidewalkTex, roughness: 0.9 });
    sidewalkMat.map.repeat.set(16, 16);

    blockCenters.forEach(([bx, bz]) => {
      const chunk = this.addChunk(bx, bz);
      const pad = new THREE.Mesh(new THREE.PlaneGeometry(390, 390), sidewalkMat);
      pad.rotation.x = -Math.PI * 0.5;
      pad.position.set(bx, 0.03, bz);
      pad.receiveShadow = true;
      chunk.group.add(pad);

      // Curb rim around block
      const curbN = new THREE.Mesh(new THREE.BoxGeometry(392, 0.35, 0.8), curbMat);
      curbN.position.set(bx, 0.16, bz - 195);
      chunk.group.add(curbN);
      const curbS = curbN.clone();
      curbS.position.z = bz + 195;
      chunk.group.add(curbS);
      const curbW = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.35, 392), curbMat);
      curbW.position.set(bx - 195, 0.16, bz);
      chunk.group.add(curbW);
      const curbE = curbW.clone();
      curbE.position.x = bx + 195;
      chunk.group.add(curbE);

      // Populate procedural Mumbai buildings inside each block (respecting fuel/garage setbacks!)
      const step = 62;
      for (let lx = -142; lx <= 142; lx += step) {
        for (let lz = -142; lz <= 142; lz += step) {
          const wx = bx + lx;
          const wz = bz + lz;

          // Keep fuel station & garage aprons clear!
          if (FUEL_STATIONS.some((f) => Math.hypot(wx - f.x, wz - f.z) < 42)) continue;
          if (GARAGE_SPOTS.some((g) => Math.hypot(wx - g.x, wz - g.z) < 42)) continue;

          const isCommercial = wz < -120 || Math.abs(wx) > 250;
          const isGlass = isCommercial && Math.random() < 0.45;
          const bW = 30 + Math.random() * 14;
          const bD = 30 + Math.random() * 14;
          const bH = isGlass ? 32 + Math.random() * 44 : 16 + Math.random() * 28;
          const col = isGlass
            ? glassColors[Math.floor(Math.random() * glassColors.length)]
            : buildingColors[Math.floor(Math.random() * buildingColors.length)];

          const tex = createBuildingFacadeTexture(col, isGlass);
          const bMat = new THREE.MeshStandardMaterial({
            map: tex,
            roughness: isGlass ? 0.22 : 0.78,
            metalness: isGlass ? 0.45 : 0.05,
          });
          const bld = new THREE.Mesh(new THREE.BoxGeometry(bW, bH, bD), bMat);
          bld.position.set(wx, bH / 2, wz);
          bld.castShadow = false;
          bld.receiveShadow = true;
          chunk.group.add(bld);

          // Add collision box for building
          this.colliders.push({
            minX: wx - bW / 2 - 0.8,
            maxX: wx + bW / 2 + 0.8,
            minZ: wz - bD / 2 - 0.8,
            maxZ: wz + bD / 2 + 0.8,
          });
        }
      }

      // Palms & streetlamps around block perimeter
      for (let i = -168; i <= 168; i += 56) {
        [
          [bx + i, bz - 190, 0],
          [bx + i, bz + 190, Math.PI],
          [bx - 190, bz + i, Math.PI * 0.5],
          [bx + 190, bz + i, -Math.PI * 0.5],
        ].forEach(([lx, lz, rot]) => {
          if (Math.random() < 0.5) {
            const p = createPalmTree(0.9 + Math.random() * 0.35);
            p.position.set(lx, 0, lz);
            chunk.group.add(p);
          } else {
            const lamp = createStreetLamp();
            lamp.group.position.set(lx, 0, lz);
            lamp.group.rotation.y = rot;
            chunk.group.add(lamp.group);
            this.streetLamps.push(lamp);
          }
        });
      }
    });

    // === ICONIC MUMBAI LANDMARKS ===
    const lmChunkW = this.addChunk(-420, 210);
    // Bandra-Worli Sea Link Cable-Stayed Pylons
    [130, 290].forEach((sz) => {
      const pylon = createSeaLinkPylon();
      pylon.position.set(-420, 0, sz);
      lmChunkW.group.add(pylon);
    });
    // Marine Drive seawall & Queen's Necklace promenade lamps
    const seawallMat = new THREE.MeshStandardMaterial({ color: 0xdfd7c5, roughness: 0.82 });
    for (let z = -390; z <= 430; z += 42) {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.15, 42), seawallMat);
      wall.position.set(-433.6, 0.58, z);
      lmChunkW.group.add(wall);
    }
    this.colliders.push({ minX: -435.5, maxX: -432.5, minZ: -440, maxZ: 440 });

    // Ghatkopar Elevated Metro Viaduct along Northern corridor (Z = -420)
    const metroChunk = this.addChunk(210, -420);
    for (let mx = -340; mx <= 360; mx += 80) {
      const seg = createMetroViaductSegment(80);
      seg.rotation.y = Math.PI * 0.5;
      seg.position.set(mx, 0, -456);
      metroChunk.group.add(seg);
    }

    // CSMT / CST Heritage Gothic Station at (0, 420)
    const cstChunk = this.addChunk(0, 420);
    const cst = createCstStation();
    cst.position.set(0, 0, 458);
    cst.rotation.y = Math.PI;
    cstChunk.group.add(cst);

    // Gateway of India Monumental Arch at (420, 420)
    const gwChunk = this.addChunk(420, 420);
    const gw = createGatewayOfIndia();
    gw.position.set(458, 0, 420);
    gw.rotation.y = -Math.PI * 0.5;
    gwChunk.group.add(gw);

    // Fuel Stations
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
      ctx.font = 'bold 22px sans-serif';
      ctx.fillText(loc.name.toUpperCase(), w / 2, 60);
    });
    const g = new THREE.Group();
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.2, 6.2, 6),
      new THREE.MeshStandardMaterial({ color: 0x334155 })
    );
    pole.position.y = 3.1;
    g.add(pole);
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(6.4, 2.0, 0.2),
      new THREE.MeshBasicMaterial({ map: tex })
    );
    board.position.y = 6.2;
    g.add(board);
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

    this.signals.push({ x: ix, z: iz, nsMats, ewMats, nsGreen: false });
  }

  // Returns 'green' | 'yellow' | 'red' for axis ('ns' or 'ew')
  updateSignals(timeSec) {
    const cycle = timeSec % 24;
    let nsState = 'green';
    let ewState = 'red';
    if (cycle < 10) {
      nsState = 'green'; ewState = 'red';
    } else if (cycle < 12) {
      nsState = 'yellow'; ewState = 'red';
    } else if (cycle < 22) {
      nsState = 'red'; ewState = 'green';
    } else {
      nsState = 'red'; ewState = 'yellow';
    }

    this.signals.forEach((sig) => {
      sig.nsState = nsState;
      sig.ewState = ewState;
      sig.nsMats.r.color.setHex(nsState === 'red' ? 0xef4444 : 0x3b1212);
      sig.nsMats.y.color.setHex(nsState === 'yellow' ? 0xfacc15 : 0x3a320d);
      sig.nsMats.g.color.setHex(nsState === 'green' ? 0x22c55e : 0x0f361c);

      sig.ewMats.r.color.setHex(ewState === 'red' ? 0xef4444 : 0x3b1212);
      sig.ewMats.y.color.setHex(ewState === 'yellow' ? 0xfacc15 : 0x3a320d);
      sig.ewMats.g.color.setHex(ewState === 'green' ? 0x22c55e : 0x0f361c);
    });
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
    this.streetLamps.forEach((lamp) => {
      lamp.glow.material.opacity = glow * 0.78;
    });
  }

  updateStreaming(playerX, playerZ, viewDist) {
    const maxDist = viewDist + 230;
    for (let i = 0; i < this.chunks.length; i++) {
      const c = this.chunks[i];
      const d = Math.hypot(c.x - playerX, c.z - playerZ);
      c.group.visible = d <= maxDist;
    }
  }

  // Simple Manhattan grid GPS pathfinder from player (sx,sz) to target (tx,tz)
  computeRoute(sx, sz, tx, tz) {
    const nearestRoad = (v) =>
      GRID_COORDS.reduce((best, c) => (Math.abs(c - v) < Math.abs(best - v) ? c : best), GRID_COORDS[0]);

    const sRx = nearestRoad(sx);
    const sRz = nearestRoad(sz);
    const tRx = nearestRoad(tx);
    const tRz = nearestRoad(tz);

    const pts = [{ x: sx, z: sz }];
    if (Math.abs(sx - sRx) < Math.abs(sz - sRz)) {
      pts.push({ x: sRx, z: sz });
      pts.push({ x: sRx, z: tRz });
      pts.push({ x: tRx, z: tRz });
    } else {
      pts.push({ x: sx, z: sRz });
      pts.push({ x: tRx, z: sRz });
      pts.push({ x: tRx, z: tRz });
    }
    pts.push({ x: tx, z: tz });
    return pts;
  }

  getNearestLocation(x, z) {
    let best = LOCATIONS[0];
    let bestD = Infinity;
    for (const loc of LOCATIONS) {
      const d = Math.hypot(x - loc.x, z - loc.z);
      if (d < bestD) {
        bestD = d;
        best = loc;
      }
    }
    return best;
  }
}
