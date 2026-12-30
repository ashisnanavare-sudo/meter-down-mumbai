// High-detail Procedural PBR Texture & Atlas Generator for Semi-Realistic Mumbai WebGL
import * as THREE from '../vendor/three.module.js';

// Deterministic pseudo-random helper so buildings/roads look hand-crafted & repeatable
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function makeCanvasTexture(width, height, drawFn, isColor = true, maxAniso = 4) {
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  const ctx = c.getContext('2d');
  drawFn(ctx, width, height);
  const tex = new THREE.CanvasTexture(c);
  if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

export function createRoadTextures() {
  const rng = mulberry32(101);
  const map = makeCanvasTexture(512, 1024, (ctx, w, h) => {
    // Rich weathered Mumbai dark-grey tarmac base (not flat grey!)
    ctx.fillStyle = '#2d3136';
    ctx.fillRect(0, 0, w, h);

    // Subtle tonal patches across the carriageway
    for (let i = 0; i < 40; i++) {
      const px = rng() * w;
      const py = rng() * h;
      const pw = 36 + rng() * 96;
      const ph = 48 + rng() * 140;
      const shade = 34 + Math.floor(rng() * 20);
      ctx.fillStyle = `rgba(${shade},${shade + 2},${shade + 4},0.32)`;
      ctx.fillRect(px, py, pw, ph);
    }

    // Fine asphalt aggregate grain (seamless feel)
    for (let i = 0; i < 22000; i++) {
      const x = rng() * w;
      const y = rng() * h;
      const v = 30 + Math.floor(rng() * 44);
      const s = rng() < 0.85 ? 1.5 : 2.5;
      ctx.fillStyle = `rgba(${v},${v + 1},${v + 3},0.65)`;
      ctx.fillRect(x, y, s, s);
    }

    // Darker asphalt repair patches (authentic Mumbai patchwork)
    for (let i = 0; i < 12; i++) {
      const rx = 28 + rng() * (w - 110);
      const ry = rng() * (h - 90);
      const rw = 34 + rng() * 58;
      const rh = 30 + rng() * 72;
      ctx.fillStyle = 'rgba(20, 23, 27, 0.56)';
      ctx.fillRect(rx, ry, rw, rh);
      ctx.strokeStyle = 'rgba(10, 12, 14, 0.6)';
      ctx.lineWidth = 2;
      ctx.strokeRect(rx, ry, rw, rh);
    }

    // Tire wear polish tracks + subtle oil streaks along 4 lanes
    for (let l = 0; l < 4; l++) {
      const cx = (l + 0.5) * (w / 4);
      const gradL = ctx.createLinearGradient(cx - 32, 0, cx + 32, 0);
      gradL.addColorStop(0, 'rgba(15,17,20,0)');
      gradL.addColorStop(0.28, 'rgba(14,16,19,0.34)');
      gradL.addColorStop(0.5, 'rgba(12,13,16,0.16)');
      gradL.addColorStop(0.72, 'rgba(14,16,19,0.34)');
      gradL.addColorStop(1, 'rgba(15,17,20,0)');
      ctx.fillStyle = gradL;
      ctx.fillRect(cx - 32, 0, 64, h);
    }

    // Subtle sealed tar cracks
    ctx.strokeStyle = 'rgba(12, 13, 15, 0.72)';
    for (let i = 0; i < 16; i++) {
      let cx = 20 + rng() * (w - 40);
      let cy = rng() * h;
      ctx.lineWidth = 1.2 + rng() * 1.4;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      for (let s = 0; s < 5; s++) {
        cx += (rng() - 0.5) * 28;
        cy += (rng() - 0.5) * 44;
        ctx.lineTo(cx, cy);
      }
      ctx.stroke();
    }

    // Shoulder dust/sand grime near curbs
    const leftDust = ctx.createLinearGradient(0, 0, 38, 0);
    leftDust.addColorStop(0, 'rgba(122, 108, 86, 0.55)');
    leftDust.addColorStop(1, 'rgba(122, 108, 86, 0)');
    ctx.fillStyle = leftDust;
    ctx.fillRect(0, 0, 38, h);

    const rightDust = ctx.createLinearGradient(w, 0, w - 38, 0);
    rightDust.addColorStop(0, 'rgba(122, 108, 86, 0.55)');
    rightDust.addColorStop(1, 'rgba(122, 108, 86, 0)');
    ctx.fillStyle = rightDust;
    ctx.fillRect(w - 38, 0, 38, h);

    // Double yellow center divider with slight paint wear
    ctx.fillStyle = '#e5a910';
    ctx.fillRect(w / 2 - 8, 0, 5, h);
    ctx.fillRect(w / 2 + 3, 0, 5, h);
    // Scuffs on yellow line
    for (let i = 0; i < 70; i++) {
      ctx.fillStyle = 'rgba(42, 46, 51, 0.35)';
      ctx.fillRect(w / 2 - 9 + rng() * 18, rng() * h, 4 + rng() * 6, 4 + rng() * 14);
    }

    // Dashed white lane dividers
    ctx.fillStyle = 'rgba(241, 238, 224, 0.80)';
    [w * 0.25, w * 0.75].forEach((lx) => {
      for (let y = 20; y < h; y += 128) {
        ctx.fillRect(lx - 3.5, y, 7, 64);
      }
    });

    // Edge stripes
    ctx.fillStyle = 'rgba(235, 236, 232, 0.78)';
    ctx.fillRect(10, 0, 6, h);
    ctx.fillRect(w - 16, 0, 6, h);
  }, true, 8);

  const bumpMap = makeCanvasTexture(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 18000; i++) {
      const v = 72 + Math.floor(rng() * 108);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(rng() * w, rng() * h, 2, 2);
    }
    // Cracks recessed in bump map
    ctx.strokeStyle = '#262626';
    for (let i = 0; i < 12; i++) {
      let cx = rng() * w;
      let cy = rng() * h;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      for (let s = 0; s < 4; s++) {
        cx += (rng() - 0.5) * 32;
        cy += (rng() - 0.5) * 44;
        ctx.lineTo(cx, cy);
      }
      ctx.stroke();
    }
  }, false, 4);

  const wetRoughnessMap = makeCanvasTexture(512, 512, (ctx, w, h) => {
    // Damp tarmac base (darker = glossier)
    ctx.fillStyle = '#8c8c8c';
    ctx.fillRect(0, 0, w, h);
    // Rain tire sheen bands
    for (let l = 0; l < 4; l++) {
      const cx = (l + 0.5) * (w / 4);
      ctx.fillStyle = 'rgba(42,42,42,0.55)';
      ctx.fillRect(cx - 24, 0, 14, h);
      ctx.fillRect(cx + 10, 0, 14, h);
    }
    // Irregular monsoon puddles (mirror-smooth near center)
    for (let i = 0; i < 28; i++) {
      const px = rng() * w;
      const py = rng() * h;
      const rx = 20 + rng() * 52;
      const ry = 28 + rng() * 76;
      const g = ctx.createRadialGradient(px, py, 2, px, py, Math.max(rx, ry));
      g.addColorStop(0, '#0a0a0a');
      g.addColorStop(0.55, '#262626');
      g.addColorStop(1, 'rgba(140,140,140,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(px, py, rx, ry, rng() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
  }, false, 4);

  const intersectionMap = makeCanvasTexture(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#2d3136';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 12000; i++) {
      const v = 32 + Math.floor(rng() * 38);
      ctx.fillStyle = `rgb(${v},${v + 1},${v + 3})`;
      ctx.fillRect(rng() * w, rng() * h, 2, 2);
    }
    // Subtle yellow junction box hash lines
    ctx.strokeStyle = 'rgba(229, 169, 16, 0.38)';
    ctx.lineWidth = 6;
    ctx.strokeRect(96, 96, w - 192, h - 192);
    ctx.save();
    ctx.beginPath();
    ctx.rect(96, 96, w - 192, h - 192);
    ctx.clip();
    for (let d = -w; d < w * 2; d += 44) {
      ctx.beginPath();
      ctx.moveTo(d, 0);
      ctx.lineTo(d + h, h);
      ctx.stroke();
    }
    ctx.restore();
  }, true, 4);

  [map, bumpMap, wetRoughnessMap].forEach((t) => {
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
  });
  return { map, bumpMap, wetRoughnessMap, intersectionMap };
}

export function createCurbTexture() {
  const rng = mulberry32(202);
  const tex = makeCanvasTexture(128, 256, (ctx, w, h) => {
    const s = 32;
    for (let y = 0; y < h; y += s) {
      ctx.fillStyle = (y / s) % 2 === 0 ? '#dfb118' : '#1b1e23';
      ctx.fillRect(0, y, w, s);
    }
    // Concrete grime & chips
    for (let i = 0; i < 1200; i++) {
      const a = rng() * 0.28;
      ctx.fillStyle = rng() < 0.5 ? `rgba(60,55,48,${a})` : `rgba(210,200,180,${a * 0.6})`;
      ctx.fillRect(rng() * w, rng() * h, 3, 3);
    }
    const ao = ctx.createLinearGradient(0, h - 30, 0, h);
    ao.addColorStop(0, 'rgba(0,0,0,0)');
    ao.addColorStop(1, 'rgba(0,0,0,0.4)');
    ctx.fillStyle = ao;
    ctx.fillRect(0, h - 30, w, 30);
  }, true, 4);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export function createSidewalkTexture() {
  const rng = mulberry32(303);
  const map = makeCanvasTexture(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#9c9284';
    ctx.fillRect(0, 0, w, h);

    // Interlocking Mumbai paver block pattern (terracotta + buff + grey)
    const pw = 32;
    const ph = 16;
    const palette = ['#a89b8a', '#9c8f7d', '#b49e8b', '#a38979', '#8f8b84'];
    for (let row = 0; row < h / ph; row++) {
      const offset = (row % 2) * (pw / 2);
      for (let col = -1; col < w / pw + 1; col++) {
        ctx.fillStyle = palette[Math.floor(rng() * palette.length)];
        ctx.fillRect(col * pw + offset + 1, row * ph + 1, pw - 2, ph - 2);
        // Subtle paver surface speck
        if (rng() < 0.4) {
          ctx.fillStyle = 'rgba(40,35,30,0.12)';
          ctx.fillRect(col * pw + offset + 2, row * ph + 2, pw - 4, ph - 4);
        }
      }
    }

    // Subtle dust grime patches
    for (let i = 0; i < 40; i++) {
      const gx = rng() * w;
      const gy = rng() * h;
      const gr = 18 + rng() * 44;
      const g = ctx.createRadialGradient(gx, gy, 2, gx, gy, gr);
      g.addColorStop(0, 'rgba(58,52,44,0.22)');
      g.addColorStop(1, 'rgba(58,52,44,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(gx, gy, gr, 0, Math.PI * 2);
      ctx.fill();
    }
  }, true, 4);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  return map;
}

export function createSidewalkBumpTexture() {
  const bump = makeCanvasTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#999999';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#333333';
    ctx.lineWidth = 2;
    const pw = 16;
    const ph = 8;
    for (let row = 0; row < h / ph; row++) {
      const off = (row % 2) * (pw / 2);
      for (let col = -1; col < w / pw + 1; col++) {
        ctx.strokeRect(col * pw + off, row * ph, pw, ph);
      }
    }
  }, false, 2);
  bump.wrapS = THREE.RepeatWrapping;
  bump.wrapT = THREE.RepeatWrapping;
  return bump;
}

// Rich 512x512 Mumbai building facade texture pair (color map + warm night window emissive map!)
export function createBuildingFacadeBundle(baseHex, style = 'residential', seed = 1) {
  const rng = mulberry32(seed * 997 + baseHex.length * 13);
  const w = 512;
  const h = 512;

  const colCanvas = document.createElement('canvas');
  colCanvas.width = w; colCanvas.height = h;
  const ctx = colCanvas.getContext('2d');

  const emCanvas = document.createElement('canvas');
  emCanvas.width = w; emCanvas.height = h;
  const eCtx = emCanvas.getContext('2d');
  eCtx.fillStyle = '#000000';
  eCtx.fillRect(0, 0, w, h);

  // Plaster / glass base coat
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, w, h);

  // Subtle Mumbai monsoon weathering streaks & stucco variation
  for (let i = 0; i < 6500; i++) {
    const a = rng() * 0.08;
    ctx.fillStyle = rng() < 0.5 ? `rgba(30,26,20,${a})` : `rgba(255,250,240,${a})`;
    ctx.fillRect(rng() * w, rng() * h, 3 + rng() * 5, 2 + rng() * 4);
  }
  for (let i = 0; i < 24; i++) {
    const sx = rng() * w;
    const sh = 60 + rng() * 200;
    const sg = ctx.createLinearGradient(sx, 0, sx, sh);
    sg.addColorStop(0, 'rgba(35,30,26,0.14)');
    sg.addColorStop(1, 'rgba(35,30,26,0)');
    ctx.fillStyle = sg;
    ctx.fillRect(sx, 0, 8 + rng() * 14, sh);
  }

  // Heavy ground-level AO gradient
  const aoBot = ctx.createLinearGradient(0, h - 120, 0, h);
  aoBot.addColorStop(0, 'rgba(0,0,0,0)');
  aoBot.addColorStop(1, 'rgba(0,0,0,0.42)');
  ctx.fillStyle = aoBot;
  ctx.fillRect(0, h - 120, w, 120);

  if (style === 'glass') {
    // Modern BKC / Lower Parel glass curtain wall
    const rows = 10;
    const cols = 8;
    const rh = h / rows;
    const cw = w / cols;
    for (let r = 0; r < rows; r++) {
      const y = r * rh;
      // Spandrel metal band
      ctx.fillStyle = 'rgba(15, 23, 36, 0.72)';
      ctx.fillRect(0, y, w, 12);
      // Sky-reflective glass strip
      const gg = ctx.createLinearGradient(0, y + 12, 0, y + rh);
      gg.addColorStop(0, 'rgba(186, 224, 248, 0.42)');
      gg.addColorStop(0.5, 'rgba(62, 108, 148, 0.34)');
      gg.addColorStop(1, 'rgba(18, 36, 56, 0.56)');
      ctx.fillStyle = gg;
      ctx.fillRect(0, y + 12, w, rh - 12);
      for (let c = 0; c < cols; c++) {
        const x = c * cw;
        // Vertical mullion
        ctx.fillStyle = 'rgba(15, 23, 36, 0.6)';
        ctx.fillRect(x, y, 4, rh);
        // Subtle office interior glow (night emissive)
        if (rng() < 0.42) {
          const glowCol = rng() < 0.65 ? '#fde68a' : '#dbeafe';
          eCtx.fillStyle = glowCol;
          eCtx.globalAlpha = 0.5 + rng() * 0.45;
          eCtx.fillRect(x + 7, y + 16, cw - 12, rh - 22);
          eCtx.globalAlpha = 1;
        }
        // Subtle diagonal specular reflection sheen
        if (rng() < 0.35) {
          ctx.fillStyle = 'rgba(255,255,255,0.09)';
          ctx.beginPath();
          ctx.moveTo(x + 6, y + 12);
          ctx.lineTo(x + 24, y + 12);
          ctx.lineTo(x + 6, y + rh);
          ctx.closePath();
          ctx.fill();
        }
      }
    }
  } else {
    // Classic Mumbai Residential Apartment / Commercial Heritage Block
    const floors = style === 'heritage' ? 5 : 7;
    const cols = 4;
    const fh = h / floors;
    const cw = w / cols;

    // Vertical rainwater drain pipes on sides
    [10, w - 16].forEach((px) => {
      ctx.fillStyle = 'rgba(40,42,46,0.65)';
      ctx.fillRect(px, 0, 6, h);
    });

    for (let r = 0; r < floors; r++) {
      const y = r * fh;
      // Floor concrete cornice & shadow band
      ctx.fillStyle = 'rgba(255,250,238,0.34)';
      ctx.fillRect(0, y + fh - 10, w, 4);
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.fillRect(0, y + fh - 6, w, 6);

      // Decorative balcony ledge stripe on residential apartments
      for (let c = 0; c < cols; c++) {
        const x = c * cw + 18;
        const winW = cw - 36;
        const winH = fh * 0.56;
        const wy = y + fh * 0.16;

        // Recessed shadow box / chajja sunshade above window (very Mumbai!)
        ctx.fillStyle = 'rgba(0,0,0,0.38)';
        ctx.fillRect(x - 6, wy - 7, winW + 12, 7);
        ctx.fillStyle = 'rgba(240,232,216,0.68)';
        ctx.fillRect(x - 6, wy - 11, winW + 12, 5);

        // Window glass gradient
        const wg = ctx.createLinearGradient(0, wy, 0, wy + winH);
        const isWarmLit = rng() < 0.34;
        if (isWarmLit) {
          wg.addColorStop(0, '#c8aa74');
          wg.addColorStop(1, '#6f5c3a');
          eCtx.fillStyle = rng() < 0.7 ? '#ffdf91' : '#ffe8b8';
          eCtx.fillRect(x + 3, wy + 3, winW - 6, winH - 6);
        } else {
          wg.addColorStop(0, '#446278');
          wg.addColorStop(0.45, '#263847');
          wg.addColorStop(1, '#141c24');
        }
        ctx.fillStyle = wg;
        ctx.fillRect(x, wy, winW, winH);

        // Window frame + mullions + safety grill lines
        ctx.strokeStyle = style === 'heritage' ? '#4f2c1d' : '#dcd8ce';
        ctx.lineWidth = 4;
        ctx.strokeRect(x, wy, winW, winH);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x + winW / 2, wy);
        ctx.lineTo(x + winW / 2, wy + winH);
        ctx.moveTo(x, wy + winH * 0.45);
        ctx.lineTo(x + winW, wy + winH * 0.45);
        ctx.stroke();

        // Subtle balcony railing on alternate residential columns
        if (style === 'residential' && (c === 1 || c === 2)) {
          ctx.fillStyle = 'rgba(24,26,30,0.45)';
          ctx.fillRect(x - 8, wy + winH - 4, winW + 16, 12);
          ctx.strokeStyle = 'rgba(220,224,230,0.55)';
          ctx.lineWidth = 2;
          for (let gx = x - 6; gx <= x + winW + 6; gx += 10) {
            ctx.beginPath();
            ctx.moveTo(gx, wy + winH - 4);
            ctx.lineTo(gx, wy + winH + 8);
            ctx.stroke();
          }
        }

        // Occasional window AC box unit on side
        if (style !== 'heritage' && rng() < 0.28) {
          ctx.fillStyle = '#d4d4d0';
          ctx.fillRect(x + winW - 22, wy + winH - 18, 20, 14);
          ctx.fillStyle = '#2d3136';
          ctx.fillRect(x + winW - 20, wy + winH - 15, 11, 8);
        }
      }
    }
  }

  const map = new THREE.CanvasTexture(colCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;

  const emissiveMap = new THREE.CanvasTexture(emCanvas);
  emissiveMap.colorSpace = THREE.SRGBColorSpace;
  emissiveMap.anisotropy = 2;

  return { map, emissiveMap };
}

// Ground-floor Mumbai shopfront strip (corrugated shutters, colorful boards & awnings)
export function createShopfrontTexture(variant = 0) {
  const rng = mulberry32(707 + variant * 41);
  const shopPalettes = [
    { bg: '#c2410c', accent: '#fde047', text: 'CHAI & SNACKS' },
    { bg: '#15803d', accent: '#ffffff', text: 'MEDICAL STORE' },
    { bg: '#1d4ed8', accent: '#fef08a', text: 'MOBILE CARE' },
    { bg: '#9f1239', accent: '#fde68a', text: 'SUPER BAKERY' },
    { bg: '#0f766e', accent: '#ffffff', text: 'GENERAL MART' },
    { bg: '#6d28d9', accent: '#fde047', text: 'AUTO SPARES' },
  ];
  return makeCanvasTexture(512, 128, (ctx, w, h) => {
    ctx.fillStyle = '#332e29';
    ctx.fillRect(0, 0, w, h);
    const shops = 4;
    const sw = w / shops;
    for (let i = 0; i < shops; i++) {
      const sx = i * sw;
      const p = shopPalettes[(i + variant * 2) % shopPalettes.length];
      // Colorful signboard fascia
      ctx.fillStyle = p.bg;
      ctx.fillRect(sx + 2, 6, sw - 4, 34);
      ctx.strokeStyle = p.accent;
      ctx.lineWidth = 2;
      ctx.strokeRect(sx + 4, 8, sw - 8, 30);
      ctx.fillStyle = p.accent;
      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(p.text, sx + sw / 2, 23);

      // Shutter or warm lit glass shopfront
      if (rng() < 0.48) {
        // Rolled-down corrugated metal shutter
        ctx.fillStyle = '#64748b';
        ctx.fillRect(sx + 6, 44, sw - 12, h - 46);
        for (let y = 48; y < h; y += 7) {
          ctx.fillStyle = 'rgba(15,23,42,0.45)';
          ctx.fillRect(sx + 6, y, sw - 12, 2);
        }
      } else {
        // Lit shop interior window
        const g = ctx.createLinearGradient(0, 44, 0, h);
        g.addColorStop(0, '#473d2e');
        g.addColorStop(0.5, '#d6a45b');
        g.addColorStop(1, '#29221a');
        ctx.fillStyle = g;
        ctx.fillRect(sx + 8, 44, sw - 16, h - 48);
        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth = 3;
        ctx.strokeRect(sx + 8, 44, sw - 16, h - 48);
      }

      // Vertical pillar separator
      ctx.fillStyle = '#bfb4a2';
      ctx.fillRect(sx, 0, 5, h);
    }
  }, true, 4);
}

// Rooftop Mumbai advertisement hoardings (original stylised brands)
export function createBillboardTexture(variant = 0) {
  const ads = [
    { bg: '#dc2626', accent: '#fde047', title: 'MASALA CHAI', sub: 'MUMBAI MORNINGS' },
    { bg: '#0f766e', accent: '#ffffff', title: 'MONSOON GRIP', sub: 'SAFE TYRES · 24x7' },
    { bg: '#1e3a8a', accent: '#facc15', title: 'METRO EXPRESS', sub: 'FAST · CLEAN · CITY' },
    { bg: '#b45309', accent: '#fff8e7', title: 'BOMBAY BAKERS', sub: 'FRESH PAV & BRUN' },
  ];
  const ad = ads[variant % ads.length];
  return makeCanvasTexture(256, 128, (ctx, w, h) => {
    ctx.fillStyle = ad.bg;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = ad.accent;
    ctx.lineWidth = 8;
    ctx.strokeRect(6, 6, w - 12, h - 12);
    ctx.fillStyle = ad.accent;
    ctx.font = '900 28px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(ad.title, w / 2, 58);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText(ad.sub, w / 2, 92);
  }, true, 4);
}

// Indian road signs (Speed 40, No Parking, Zebra Crossing, One Way)
export function createRoadSignTexture(kind = 'speed') {
  return makeCanvasTexture(128, 128, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    if (kind === 'speed') {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(64, 64, 56, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 14;
      ctx.beginPath(); ctx.arc(64, 64, 48, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#111827';
      ctx.font = '900 46px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('40', 64, 68);
    } else if (kind === 'nopark') {
      ctx.fillStyle = '#1d4ed8';
      ctx.beginPath(); ctx.arc(64, 64, 54, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 14;
      ctx.beginPath(); ctx.arc(64, 64, 48, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(28, 28); ctx.lineTo(100, 100); ctx.stroke();
    } else {
      ctx.fillStyle = '#facc15';
      ctx.beginPath(); ctx.moveTo(64, 10); ctx.lineTo(118, 114); ctx.lineTo(10, 114); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 10; ctx.stroke();
      ctx.fillStyle = '#111827';
      ctx.font = '900 44px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('!', 64, 96);
    }
  }, true, 2);
}

// Soft radial ground contact shadow (eliminates hard black rectangle under auto!)
export function createContactShadowTexture() {
  return makeCanvasTexture(128, 192, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    const g = ctx.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, h * 0.48);
    g.addColorStop(0, 'rgba(0,0,0,0.62)');
    g.addColorStop(0.55, 'rgba(0,0,0,0.34)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.scale(w / h, 1);
    ctx.beginPath();
    ctx.arc(0, 0, h * 0.48, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }, true, 2);
}

export function createTireTreadTexture() {
  const tex = makeCanvasTexture(128, 64, (ctx, w, h) => {
    ctx.fillStyle = '#16181c';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#2d323a';
    for (let x = 0; x < w; x += 10) ctx.fillRect(x, 0, 4, h);
    ctx.fillStyle = '#090a0c';
    ctx.fillRect(0, h * 0.30, w, 4);
    ctx.fillRect(0, h * 0.66, w, 4);
  }, true, 4);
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
  }, true, 2);
}

export function createZebraTexture() {
  return makeCanvasTexture(256, 64, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(244, 244, 238, 0.86)';
    for (let i = 0; i < 8; i++) {
      ctx.fillRect(i * 32 + 5, 6, 20, h - 12);
    }
    // Tire wear scuffs over zebra stripes
    for (let i = 0; i < 40; i++) {
      ctx.fillStyle = 'rgba(42,46,51,0.22)';
      ctx.fillRect((i * 19) % w, (i * 13) % h, 10, 8);
    }
  }, true, 4);
}
