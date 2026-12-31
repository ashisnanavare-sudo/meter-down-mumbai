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
    // Clean, sunlit medium-slate asphalt (matches reference brightness!)
    ctx.fillStyle = '#40454b';
    ctx.fillRect(0, 0, w, h);

    // Subtle soft tonal variation across asphalt
    for (let i = 0; i < 34; i++) {
      const px = rng() * w;
      const py = rng() * h;
      const pw = 42 + rng() * 110;
      const ph = 54 + rng() * 150;
      const shade = 56 + Math.floor(rng() * 18);
      ctx.fillStyle = `rgba(${shade},${shade + 2},${shade + 5},0.26)`;
      ctx.fillRect(px, py, pw, ph);
    }

    // Fine asphalt aggregate grain
    for (let i = 0; i < 20000; i++) {
      const x = rng() * w;
      const y = rng() * h;
      const v = 46 + Math.floor(rng() * 46);
      const s = rng() < 0.85 ? 1.5 : 2.2;
      ctx.fillStyle = `rgba(${v},${v + 2},${v + 4},0.52)`;
      ctx.fillRect(x, y, s, s);
    }

    // Subtle organic tire wear polish bands along 4 lanes
    for (let l = 0; l < 4; l++) {
      const cx = (l + 0.5) * (w / 4);
      const gradL = ctx.createLinearGradient(cx - 28, 0, cx + 28, 0);
      gradL.addColorStop(0, 'rgba(30,33,38,0)');
      gradL.addColorStop(0.3, 'rgba(26,29,34,0.22)');
      gradL.addColorStop(0.7, 'rgba(26,29,34,0.22)');
      gradL.addColorStop(1, 'rgba(30,33,38,0)');
      ctx.fillStyle = gradL;
      ctx.fillRect(cx - 28, 0, 56, h);
    }

    // Authentic subtle dark branching hairline cracks (like reference!)
    ctx.strokeStyle = 'rgba(20, 22, 26, 0.58)';
    for (let i = 0; i < 20; i++) {
      let cx = 24 + rng() * (w - 48);
      let cy = rng() * h;
      ctx.lineWidth = 1.0 + rng() * 1.1;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      for (let s = 0; s < 6; s++) {
        cx += (rng() - 0.5) * 30;
        cy += (rng() - 0.5) * 40;
        ctx.lineTo(cx, cy);
      }
      ctx.stroke();
    }

    // Crisp bright yellow edge stripes right beside black-and-white curbs!
    ctx.fillStyle = '#f2b705';
    ctx.fillRect(10, 0, 10, h);
    ctx.fillRect(w - 20, 0, 10, h);

    // Subtle dashed white lane dividers
    ctx.fillStyle = 'rgba(248, 248, 242, 0.88)';
    [w * 0.25, w * 0.75].forEach((lx) => {
      for (let y = 24; y < h; y += 128) {
        ctx.fillRect(lx - 3.5, y, 7, 58);
      }
    });

    // Double crisp white/yellow center line (clean city avenue look)
    ctx.fillStyle = '#f4f4ee';
    for (let y = 16; y < h; y += 116) {
      ctx.fillRect(w / 2 - 4, y, 8, 62);
    }
  }, true, 8);

  const bumpMap = makeCanvasTexture(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 18000; i++) {
      const v = 78 + Math.floor(rng() * 100);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(rng() * w, rng() * h, 2, 2);
    }
    ctx.strokeStyle = '#2d2d2d';
    for (let i = 0; i < 14; i++) {
      let cx = rng() * w;
      let cy = rng() * h;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      for (let s = 0; s < 5; s++) {
        cx += (rng() - 0.5) * 32;
        cy += (rng() - 0.5) * 44;
        ctx.lineTo(cx, cy);
      }
      ctx.stroke();
    }
  }, false, 4);

  const wetRoughnessMap = makeCanvasTexture(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#8c8c8c';
    ctx.fillRect(0, 0, w, h);
    for (let l = 0; l < 4; l++) {
      const cx = (l + 0.5) * (w / 4);
      ctx.fillStyle = 'rgba(42,42,42,0.55)';
      ctx.fillRect(cx - 24, 0, 14, h);
      ctx.fillRect(cx + 10, 0, 14, h);
    }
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
    ctx.fillStyle = '#40454b';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 12000; i++) {
      const v = 50 + Math.floor(rng() * 36);
      ctx.fillStyle = `rgb(${v},${v + 2},${v + 4})`;
      ctx.fillRect(rng() * w, rng() * h, 2, 2);
    }
    // Subtle yellow junction box marking
    ctx.strokeStyle = 'rgba(242, 183, 5, 0.34)';
    ctx.lineWidth = 5;
    ctx.strokeRect(96, 96, w - 192, h - 192);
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
    // Crisp high-contrast alternating BLACK & WHITE curb blocks (reference signature!)
    for (let y = 0; y < h; y += s) {
      ctx.fillStyle = (y / s) % 2 === 0 ? '#f4f3ee' : '#1b1f25';
      ctx.fillRect(0, y, w, s);
    }
    // Subtle weathered concrete grain
    for (let i = 0; i < 650; i++) {
      const a = rng() * 0.14;
      ctx.fillStyle = rng() < 0.5 ? `rgba(60,55,48,${a})` : `rgba(220,215,205,${a * 0.6})`;
      ctx.fillRect(rng() * w, rng() * h, 3, 3);
    }
    const ao = ctx.createLinearGradient(0, h - 24, 0, h);
    ao.addColorStop(0, 'rgba(0,0,0,0)');
    ao.addColorStop(1, 'rgba(0,0,0,0.32)');
    ctx.fillStyle = ao;
    ctx.fillRect(0, h - 24, w, 24);
  }, true, 4);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export function createSidewalkTexture() {
  const rng = mulberry32(303);
  const map = makeCanvasTexture(512, 512, (ctx, w, h) => {
    // Clean warm light-grey concrete sidewalk slabs (matches sunlit streetscape!)
    ctx.fillStyle = '#bab4a8';
    ctx.fillRect(0, 0, w, h);

    const pw = 64;
    const ph = 64;
    const palette = ['#c3bdb1', '#b9b3a6', '#c8c2b7', '#b2aba0'];
    for (let row = 0; row < h / ph; row++) {
      for (let col = 0; col < w / pw; col++) {
        ctx.fillStyle = palette[Math.floor(rng() * palette.length)];
        ctx.fillRect(col * pw + 2, row * ph + 2, pw - 4, ph - 4);
      }
    }
    ctx.strokeStyle = 'rgba(92,86,76,0.28)';
    ctx.lineWidth = 2;
    for (let i = 0; i <= w; i += pw) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, h); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(w, i); ctx.stroke();
    }
    for (let i = 0; i < 30; i++) {
      const gx = rng() * w;
      const gy = rng() * h;
      const gr = 20 + rng() * 48;
      const g = ctx.createRadialGradient(gx, gy, 2, gx, gy, gr);
      g.addColorStop(0, 'rgba(84,78,68,0.14)');
      g.addColorStop(1, 'rgba(84,78,68,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(gx, gy, gr, 0, Math.PI * 2); ctx.fill();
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
    for (let i = 0; i < 40; i++) {
      ctx.fillStyle = 'rgba(42,46,51,0.22)';
      ctx.fillRect((i * 19) % w, (i * 13) % h, 10, 8);
    }
  }, true, 4);
}

// === SUNNY NEIGHBORHOOD HOMES, EATERIES & FOLIAGE TEXTURES ===
export function createRoofTileTexture(baseHex = '#8d3e28') {
  const rng = mulberry32(411 + baseHex.length * 17);
  const tex = makeCanvasTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, w, h);
    const rows = 12;
    const cols = 10;
    const rh = h / rows;
    const cw = w / cols;
    for (let r = 0; r < rows; r++) {
      const y = r * rh;
      // Soft overlapping tile row shadow
      ctx.fillStyle = 'rgba(20,8,4,0.34)';
      ctx.fillRect(0, y + rh - 5, w, 5);
      for (let c = 0; c < cols; c++) {
        const x = c * cw + (r % 2) * (cw * 0.5);
        const shade = (rng() - 0.5) * 28;
        ctx.fillStyle = shade > 0 ? `rgba(255,210,160,${shade / 255})` : `rgba(25,10,6,${-shade / 180})`;
        ctx.fillRect(x, y, cw - 2, rh - 3);
        ctx.strokeStyle = 'rgba(30,12,8,0.28)';
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + rh); ctx.stroke();
      }
    }
  }, true, 4);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export function createBarkTexture(isPalm = false) {
  const rng = mulberry32(isPalm ? 512 : 511);
  const tex = makeCanvasTexture(128, 256, (ctx, w, h) => {
    if (isPalm) {
      ctx.fillStyle = '#9c5c38';
      ctx.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 16) {
        ctx.fillStyle = 'rgba(65,30,14,0.42)';
        ctx.fillRect(0, y, w, 5);
        ctx.fillStyle = 'rgba(210,148,96,0.28)';
        ctx.fillRect(0, y + 6, w, 4);
      }
    } else {
      ctx.fillStyle = '#6f665a';
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 160; i++) {
        const x = rng() * w;
        const y = rng() * h;
        ctx.fillStyle = rng() < 0.5 ? 'rgba(42,36,30,0.42)' : 'rgba(138,128,112,0.34)';
        ctx.fillRect(x, y, 3 + rng() * 5, 16 + rng() * 34);
      }
    }
  }, true, 2);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export function createLeafCanopyTexture() {
  const rng = mulberry32(611);
  return makeCanvasTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#4e7d2a';
    ctx.fillRect(0, 0, w, h);
    const cols = ['#386622', '#4f822b', '#6da136', '#84b83d', '#98c44c', '#2e551b'];
    for (let i = 0; i < 650; i++) {
      ctx.fillStyle = cols[Math.floor(rng() * cols.length)];
      const x = rng() * w;
      const y = rng() * h;
      ctx.beginPath();
      ctx.ellipse(x, y, 6 + rng() * 10, 4 + rng() * 6, rng() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
  }, true, 2);
}

export function createBougainvilleaTexture() {
  const rng = mulberry32(622);
  return makeCanvasTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#2f6b2c';
    ctx.fillRect(0, 0, w, h);
    const greens = ['#235421', '#387a32', '#4f963d'];
    const pinks = ['#ec4899', '#db2777', '#f472b6', '#be185d', '#f9a8d4'];
    for (let i = 0; i < 420; i++) {
      ctx.fillStyle = greens[Math.floor(rng() * greens.length)];
      ctx.beginPath();
      ctx.ellipse(rng() * w, rng() * h, 8 + rng() * 10, 5 + rng() * 6, rng() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let i = 0; i < 320; i++) {
      ctx.fillStyle = pinks[Math.floor(rng() * pinks.length)];
      ctx.beginPath();
      ctx.arc(rng() * w, rng() * h, 4 + rng() * 7, 0, Math.PI * 2);
      ctx.fill();
    }
  }, true, 2);
}

export function createStripedAwningTexture(c1 = '#166534', c2 = '#facc15') {
  return makeCanvasTexture(256, 64, (ctx, w, h) => {
    for (let x = 0; x < w; x += 32) {
      ctx.fillStyle = (x / 32) % 2 === 0 ? c1 : c2;
      ctx.fillRect(x, 0, 32, h);
    }
    const sh = ctx.createLinearGradient(0, h - 18, 0, h);
    sh.addColorStop(0, 'rgba(0,0,0,0)');
    sh.addColorStop(1, 'rgba(0,0,0,0.28)');
    ctx.fillStyle = sh;
    ctx.fillRect(0, h - 18, w, 18);
  }, true, 4);
}

export function createHomeFrontTexture(wallHex = '#e6d8be', trimHex = '#5d3420', accentHex = '#1e5c4a') {
  const rng = mulberry32(733 + wallHex.length * 19);
  return makeCanvasTexture(512, 256, (ctx, w, h) => {
    ctx.fillStyle = wallHex;
    ctx.fillRect(0, 0, w, h);
    // Lower stone/tile dado wainscoting
    ctx.fillStyle = accentHex;
    ctx.fillRect(0, h - 62, w, 62);
    ctx.fillStyle = 'rgba(255,255,255,0.2)';
    ctx.fillRect(0, h - 64, w, 4);
    // Soft plaster texture
    for (let i = 0; i < 2400; i++) {
      ctx.fillStyle = rng() < 0.5 ? 'rgba(40,30,20,0.06)' : 'rgba(255,250,240,0.08)';
      ctx.fillRect(rng() * w, rng() * h, 4, 4);
    }
    // Central carved wooden double doorway
    const dx = w / 2 - 44;
    ctx.fillStyle = trimHex;
    ctx.fillRect(dx - 8, 86, 104, h - 86);
    ctx.fillStyle = '#7c4528';
    ctx.fillRect(dx, 94, 42, h - 96);
    ctx.fillRect(dx + 46, 94, 42, h - 96);
    ctx.fillStyle = '#d4af37';
    ctx.fillRect(dx + 34, 174, 5, 16);
    ctx.fillRect(dx + 49, 174, 5, 16);
    // Ornate transom grille above door
    ctx.fillStyle = '#24353d';
    ctx.fillRect(dx, 64, 88, 22);
    ctx.strokeStyle = '#e7d5b5';
    ctx.lineWidth = 2;
    ctx.strokeRect(dx, 64, 88, 22);

    // Side framed windows with wood shutters
    [54, w - 154].forEach((wx) => {
      ctx.fillStyle = trimHex;
      ctx.fillRect(wx - 6, 78, 112, 92);
      const wg = ctx.createLinearGradient(0, 84, 0, 164);
      wg.addColorStop(0, '#62849e');
      wg.addColorStop(1, '#223240');
      ctx.fillStyle = wg;
      ctx.fillRect(wx, 84, 100, 80);
      ctx.strokeStyle = '#e8dfc9';
      ctx.lineWidth = 3;
      ctx.strokeRect(wx, 84, 100, 80);
      ctx.beginPath(); ctx.moveTo(wx + 50, 84); ctx.lineTo(wx + 50, 164); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(wx, 124); ctx.lineTo(wx + 100, 124); ctx.stroke();
      // Decorative green shutters flanking window
      ctx.fillStyle = '#1f5a44';
      ctx.fillRect(wx - 20, 80, 14, 88);
      ctx.fillRect(wx + 106, 80, 14, 88);
    });
  }, true, 4);
}

export function createSignBoardTexture(text = 'UDUPI HOTEL', bg = '#c2410c', fg = '#fff8e7') {
  return makeCanvasTexture(512, 96, (ctx, w, h) => {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = fg;
    ctx.lineWidth = 5;
    ctx.strokeRect(5, 5, w - 10, h - 10);
    ctx.fillStyle = fg;
    ctx.font = '900 44px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, w / 2, h / 2 + 2);
  }, true, 4);
}

export function createWorkshopFrontTexture(name = 'AUTO WORKSHOP') {
  const rng = mulberry32(812);
  return makeCanvasTexture(512, 256, (ctx, w, h) => {
    // Weathered blue-grey Mumbai workshop wall
    ctx.fillStyle = '#556e7d';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 4000; i++) {
      ctx.fillStyle = rng() < 0.5 ? 'rgba(28,36,44,0.12)' : 'rgba(215,210,198,0.09)';
      ctx.fillRect(rng() * w, rng() * h, 4, 5);
    }
    // Sign fascia
    ctx.fillStyle = '#1e3a5f';
    ctx.fillRect(36, 18, w - 72, 48);
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 4;
    ctx.strokeRect(38, 20, w - 76, 44);
    ctx.fillStyle = '#fef08a';
    ctx.font = '900 30px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(name, w / 2, 43);

    // Wide open dark workshop bay + half-rolled shutter
    ctx.fillStyle = '#181c22';
    ctx.fillRect(58, 80, w - 116, h - 80);
    ctx.fillStyle = '#6e7680';
    ctx.fillRect(58, 80, w - 116, 44);
    for (let y = 86; y < 124; y += 7) {
      ctx.fillStyle = 'rgba(18,22,26,0.45)';
      ctx.fillRect(58, y, w - 116, 2);
    }
    // Subtle stacked tires inside left edge
    ctx.fillStyle = '#0f1115';
    for (let i = 0; i < 4; i++) {
      ctx.fillRect(72, h - 22 - i * 18, 38, 14);
    }
  }, true, 4);
}
