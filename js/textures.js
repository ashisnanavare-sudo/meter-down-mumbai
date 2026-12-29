// Procedural PBR Texture Generator (diffuse, bump/normal-ish, roughness, AO maps)
import * as THREE from '../vendor/three.module.js';

export function makeCanvasTexture(width, height, drawFn, isColor = true) {
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  const ctx = c.getContext('2d');
  drawFn(ctx, width, height);
  const tex = new THREE.CanvasTexture(c);
  if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function createRoadTextures() {
  const map = makeCanvasTexture(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#333840';
    ctx.fillRect(0, 0, w, h);

    // Realistic tarmac aggregate grain
    for (let i = 0; i < 8000; i++) {
      const x = Math.random() * w;
      const y = Math.random() * h;
      const v = 38 + Math.floor(Math.random() * 34);
      ctx.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
      ctx.fillRect(x, y, 2, 2);
    }

    // Tire wear polish tracks (4 lanes)
    ctx.fillStyle = 'rgba(18, 20, 24, 0.28)';
    for (let l = 0; l < 4; l++) {
      const cx = (l + 0.5) * (w / 4);
      ctx.fillRect(cx - 22, 0, 14, h);
      ctx.fillRect(cx + 8, 0, 14, h);
    }

    // Double yellow center divider
    ctx.fillStyle = '#eab308';
    ctx.fillRect(w / 2 - 7, 0, 4, h);
    ctx.fillRect(w / 2 + 3, 0, 4, h);

    // Dashed white lane lines
    ctx.fillStyle = 'rgba(255, 248, 225, 0.85)';
    [w * 0.25, w * 0.75].forEach((lx) => {
      for (let y = 16; y < h; y += 96) {
        ctx.fillRect(lx - 3, y, 6, 48);
      }
    });

    // Edge stripes
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(6, 0, 6, h);
    ctx.fillRect(w - 12, 0, 6, h);
  }, true);

  const bumpMap = makeCanvasTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 6500; i++) {
      const v = 90 + Math.floor(Math.random() * 75);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2);
    }
  }, false);

  const wetRoughnessMap = makeCanvasTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#a8a8a8';
    ctx.fillRect(0, 0, w, h);
    // Smooth rain puddles
    for (let i = 0; i < 20; i++) {
      const px = Math.random() * w;
      const py = Math.random() * h;
      const rx = 14 + Math.random() * 28;
      const ry = 20 + Math.random() * 44;
      const g = ctx.createRadialGradient(px, py, 2, px, py, Math.max(rx, ry));
      g.addColorStop(0, '#141414');
      g.addColorStop(0.6, '#303030');
      g.addColorStop(1, 'rgba(168,168,168,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(px, py, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }, false);

  [map, bumpMap, wetRoughnessMap].forEach((t) => {
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
  });
  return { map, bumpMap, wetRoughnessMap };
}

export function createCurbTexture() {
  const tex = makeCanvasTexture(64, 256, (ctx, w, h) => {
    const s = 32;
    for (let y = 0; y < h; y += s) {
      ctx.fillStyle = (y / s) % 2 === 0 ? '#f5c400' : '#181c20';
      ctx.fillRect(0, y, w, s);
    }
  }, true);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export function createSidewalkTexture() {
  const tex = makeCanvasTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#a89f91';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(70,62,54,0.35)';
    ctx.lineWidth = 3;
    for (let x = 0; x <= w; x += 32) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
    }
    for (let y = 0; y <= h; y += 32) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
    }
  }, true);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export function createBuildingFacadeTexture(baseHex, isGlass = false) {
  return makeCanvasTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, w, h);

    // AO shadow gradient near ground
    const ao = ctx.createLinearGradient(0, h - 64, 0, h);
    ao.addColorStop(0, 'rgba(0,0,0,0)');
    ao.addColorStop(1, 'rgba(0,0,0,0.28)');
    ctx.fillStyle = ao;
    ctx.fillRect(0, h - 64, w, 64);

    if (isGlass) {
      for (let y = 8; y < h - 8; y += 28) {
        ctx.fillStyle = 'rgba(180,225,255,0.22)';
        ctx.fillRect(0, y, w, 16);
        ctx.fillStyle = 'rgba(15,23,42,0.45)';
        ctx.fillRect(0, y + 16, w, 6);
      }
      for (let x = 0; x < w; x += 32) {
        ctx.fillStyle = 'rgba(15,23,42,0.28)';
        ctx.fillRect(x, 0, 3, h);
      }
    } else {
      // Concrete balcony slabs & shuttered windows
      for (let r = 0; r < 6; r++) {
        const y = 14 + r * 40;
        ctx.fillStyle = 'rgba(0,0,0,0.14)';
        ctx.fillRect(0, y + 26, w, 5);
        for (let c = 0; c < 4; c++) {
          const x = 14 + c * 62;
          const lit = Math.random() < 0.42;
          ctx.fillStyle = lit ? '#ffe6a8' : '#28323e';
          ctx.fillRect(x, y, 34, 22);
          ctx.strokeStyle = 'rgba(255,255,255,0.28)';
          ctx.lineWidth = 2;
          ctx.strokeRect(x, y, 34, 22);
        }
      }
    }
  }, true);
}

export function createTireTreadTexture() {
  const tex = makeCanvasTexture(128, 64, (ctx, w, h) => {
    ctx.fillStyle = '#141619';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#2b3038';
    for (let x = 0; x < w; x += 10) ctx.fillRect(x, 0, 4, h);
    ctx.fillStyle = '#090a0c';
    ctx.fillRect(0, h * 0.32, w, 4);
    ctx.fillRect(0, h * 0.64, w, 4);
  }, true);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export function createGlowSpriteTexture(innerRgba, midRgba) {
  return makeCanvasTexture(128, 128, (ctx) => {
    const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 60);
    g.addColorStop(0, innerRgba);
    g.addColorStop(0.35, midRgba);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
  }, true);
}

export function createZebraTexture() {
  return makeCanvasTexture(256, 64, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#f8fafc';
    for (let i = 0; i < 8; i++) {
      ctx.fillRect(i * 32 + 6, 6, 18, h - 12);
    }
  }, true);
}
