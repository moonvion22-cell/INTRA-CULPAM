import * as THREE from 'three';

const cache = new Map();

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function toTexture(canvas, repeatX = 1, repeatY = 1, srgb = true) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function getWoodFloorTexture(dark = false) {
  const key = `wood_${dark}`;
  if (cache.has(key)) return cache.get(key);
  const c = makeCanvas(512, 512);
  const ctx = c.getContext('2d');
  ctx.fillStyle = dark ? '#2a201a' : '#3d2d22';
  ctx.fillRect(0, 0, 512, 512);

  const plankH = 64;
  for (let y = 0; y < 512; y += plankH) {
    const shade = (Math.sin(y * 1.7) * 10) | 0;
    const baseR = (dark ? 48 : 68) + shade;
    const baseG = (dark ? 35 : 50) + shade;
    const baseB = (dark ? 27 : 38) + shade;
    ctx.fillStyle = `rgb(${baseR},${baseG},${baseB})`;
    ctx.fillRect(0, y + 1, 512, plankH - 2);

    for (let i = 0; i < 45; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(0,0,0,0.16)' : 'rgba(155,112,80,0.09)';
      const gy = y + 3 + Math.random() * (plankH - 6);
      ctx.fillRect(0, gy, 512, 1 + Math.random() * 1.5);
    }

    const jointX = ((y * 3 + 110) % 420) + 40;
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(jointX, y, 2, plankH);
    ctx.fillRect(0, y, 512, 2);
  }
  const tex = toTexture(c, 4, 2);
  cache.set(key, tex);
  return tex;
}

export function getWallpaperTexture(tone = 'bedroom') {
  const key = `wall_${tone}`;
  if (cache.has(key)) return cache.get(key);
  const c = makeCanvas(512, 512);
  const ctx = c.getContext('2d');

  // Lighter, clearer atmospheric wallpaper tones so rooms are easy to read
  const palettes = {
    bedroom: ['#3b4452', '#2d3542', '#222833'],
    hallway: ['#362c2e', '#282022', '#1d1719'],
    kitchen: ['#3b423a', '#2e342d', '#232822'],
    living: ['#3d3630', '#2e2924', '#221e1a'],
  };
  const [c1, c2, c3] = palettes[tone] || palettes.bedroom;

  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, c2);
  grad.addColorStop(0.55, c1);
  grad.addColorStop(1, c3);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  for (let x = 0; x < 512; x += 32) {
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    ctx.fillRect(x, 0, 12, 512);
  }

  for (let i = 0; i < 36; i++) {
    const rx = Math.random() * 512;
    const ry = Math.random() * 512;
    const rad = 18 + Math.random() * 55;
    const g = ctx.createRadialGradient(rx, ry, 2, rx, ry, rad);
    g.addColorStop(0, 'rgba(8,9,10,0.22)');
    g.addColorStop(1, 'rgba(8,9,10,0)');
    ctx.fillStyle = g;
    ctx.fillRect(rx - rad, ry - rad, rad * 2, rad * 2);
  }

  ctx.strokeStyle = 'rgba(10, 11, 14, 0.45)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 9; i++) {
    let cx = Math.random() * 512;
    let cy = Math.random() * 512;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    for (let s = 0; s < 6; s++) {
      cx += (Math.random() - 0.5) * 45;
      cy += Math.random() * 35;
      ctx.lineTo(cx, cy);
    }
    ctx.stroke();
  }

  const tex = toTexture(c, 3, 1);
  cache.set(key, tex);
  return tex;
}

export function getKitchenTileTexture() {
  if (cache.has('ktile')) return cache.get('ktile');
  const c = makeCanvas(512, 512);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#363b38';
  ctx.fillRect(0, 0, 512, 512);
  const step = 64;
  for (let y = 0; y < 512; y += step) {
    for (let x = 0; x < 512; x += step) {
      const even = ((x / step) + (y / step)) % 2 === 0;
      ctx.fillStyle = even ? '#434945' : '#2d322f';
      ctx.fillRect(x + 2, y + 2, step - 4, step - 4);
      if (Math.random() < 0.3) {
        ctx.fillStyle = 'rgba(15,12,10,0.25)';
        ctx.beginPath();
        ctx.arc(x + 20 + Math.random() * 24, y + 20 + Math.random() * 24, 12, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  const tex = toTexture(c, 5, 2);
  cache.set('ktile', tex);
  return tex;
}

export function getGroundEarthTexture() {
  if (cache.has('earth')) return cache.get('earth');
  const c = makeCanvas(512, 512);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#252920';
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 1600; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const r = 1 + Math.random() * 4;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(48, 62, 38, 0.45)' : i % 3 === 1 ? 'rgba(56, 44, 34, 0.42)' : 'rgba(15, 17, 13, 0.4)';
    ctx.fillRect(x, y, r, r);
  }
  const tex = toTexture(c, 5, 3);
  cache.set('earth', tex);
  return tex;
}

export function getPlaidShirtTexture() {
  if (cache.has('plaid')) return cache.get('plaid');
  const c = makeCanvas(512, 512);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#28476e';
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 512; i += 48) {
    ctx.fillStyle = 'rgba(14, 24, 40, 0.62)';
    ctx.fillRect(i, 0, 18, 512);
    ctx.fillRect(0, i, 512, 18);

    ctx.fillStyle = 'rgba(72, 118, 172, 0.35)';
    ctx.fillRect(i + 24, 0, 6, 512);
    ctx.fillRect(0, i + 24, 512, 6);

    ctx.fillStyle = 'rgba(130, 172, 220, 0.16)';
    ctx.fillRect(i + 36, 0, 3, 512);
    ctx.fillRect(0, i + 36, 512, 3);
  }

  // Subtle fabric weave
  for (let y = 0; y < 512; y += 4) {
    ctx.fillStyle = 'rgba(255,255,255,0.03)';
    ctx.fillRect(0, y, 512, 1);
  }
  const tex = toTexture(c, 1, 1);
  cache.set('plaid', tex);
  return tex;
}

/**
 * High-res UV-mapped spherical face texture for Younes's sculpted head.
 * u = 0.5 (x = 256) sits squarely on +X before -PI/2 rotation to +Z front.
 */
export function getYounesFaceTexture() {
  if (cache.has('younes_face')) return cache.get('younes_face');
  const c = makeCanvas(512, 512);
  const ctx = c.getContext('2d');

  // Warm tan skin base
  ctx.fillStyle = '#cf9e79';
  ctx.fillRect(0, 0, 512, 512);

  // Soft facial shading around front center (x = 256, y = 260)
  const cheekGlow = ctx.createRadialGradient(256, 265, 20, 256, 265, 165);
  cheekGlow.addColorStop(0, 'rgba(232, 188, 152, 0.38)');
  cheekGlow.addColorStop(1, 'rgba(145, 96, 66, 0.25)');
  ctx.fillStyle = cheekGlow;
  ctx.fillRect(0, 0, 512, 512);

  // Hairline shadow on back & sides
  ctx.fillStyle = '#1b1512';
  ctx.fillRect(0, 0, 130, 512);
  ctx.fillRect(382, 0, 130, 512);
  ctx.fillRect(0, 0, 512, 135);

  // Thick expressive dark eyebrows
  ctx.fillStyle = '#18120e';
  ctx.beginPath();
  ctx.roundRect(184, 198, 56, 15, 7);
  ctx.roundRect(272, 198, 56, 15, 7);
  ctx.fill();

  // Almond eyes with warm brown iris + soft lid crease
  for (const [ex, dir] of [[212, -1], [300, 1]]) {
    ctx.strokeStyle = 'rgba(110, 68, 46, 0.55)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(ex, 232, 22, Math.PI * 1.12, Math.PI * 1.88);
    ctx.stroke();

    ctx.fillStyle = '#efebe6';
    ctx.beginPath();
    ctx.ellipse(ex, 236, 20, 12, dir * -0.05, 0, Math.PI * 2);
    ctx.fill();

    // Brown iris
    ctx.fillStyle = '#4e2f1c';
    ctx.beginPath();
    ctx.arc(ex, 236, 10.5, 0, Math.PI * 2);
    ctx.fill();

    // Pupil + catchlight
    ctx.fillStyle = '#110906';
    ctx.beginPath();
    ctx.arc(ex, 236, 5.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(ex - 3.5, 232.5, 2.5, 0, Math.PI * 2);
    ctx.fill();

    // Upper lash line
    ctx.strokeStyle = '#18120e';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.ellipse(ex, 235, 20, 12, dir * -0.05, Math.PI * 1.05, Math.PI * 1.95);
    ctx.stroke();
  }

  // Soft nose bridge & nostrils shadow
  const noseShade = ctx.createRadialGradient(256, 280, 2, 256, 280, 20);
  noseShade.addColorStop(0, 'rgba(155, 100, 72, 0.48)');
  noseShade.addColorStop(1, 'rgba(155, 100, 72, 0)');
  ctx.fillStyle = noseShade;
  ctx.fillRect(230, 258, 52, 42);

  // Subtle calm lips
  ctx.fillStyle = '#a66d5b';
  ctx.beginPath();
  ctx.ellipse(256, 326, 22, 6.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#734436';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(235, 325);
  ctx.quadraticCurveTo(256, 328, 277, 325);
  ctx.stroke();

  // Signature mole on left cheek (viewer's right)
  ctx.fillStyle = '#382016';
  ctx.beginPath();
  ctx.arc(312, 286, 3.2, 0, Math.PI * 2);
  ctx.fill();

  const tex = toTexture(c, 1, 1);
  cache.set('younes_face', tex);
  return tex;
}

export function getDollFaceTexture() {
  if (cache.has('doll_face')) return cache.get('doll_face');
  const c = makeCanvas(512, 512);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#dfd4c2';
  ctx.fillRect(0, 0, 512, 512);

  // Woven linen grain
  for (let i = 0; i < 512; i += 3) {
    ctx.fillStyle = i % 6 === 0 ? 'rgba(90,78,62,0.09)' : 'rgba(255,250,240,0.06)';
    ctx.fillRect(i, 0, 1, 512);
    ctx.fillRect(0, i, 512, 1);
  }
  const grime = ctx.createRadialGradient(256, 280, 40, 256, 260, 220);
  grime.addColorStop(0, 'rgba(0,0,0,0)');
  grime.addColorStop(1, 'rgba(65,52,38,0.32)');
  ctx.fillStyle = grime;
  ctx.fillRect(0, 0, 512, 512);

  // Soft pink blush cheeks
  for (const bx of [190, 322]) {
    const blush = ctx.createRadialGradient(bx, 294, 4, bx, 294, 34);
    blush.addColorStop(0, 'rgba(195, 118, 114, 0.5)');
    blush.addColorStop(1, 'rgba(195, 118, 114, 0)');
    ctx.fillStyle = blush;
    ctx.fillRect(bx - 36, 258, 72, 72);
  }

  // Widely spaced tiny black bead eyes (NO mouth)
  for (const ex of [200, 312]) {
    ctx.fillStyle = '#0d0d0f';
    ctx.beginPath();
    ctx.arc(ex, 268, 8.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.72)';
    ctx.beginPath();
    ctx.arc(ex - 2.5, 265, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = toTexture(c, 1, 1);
  cache.set('doll_face', tex);
  return tex;
}

export function getLinenDressTexture() {
  if (cache.has('doll_linen')) return cache.get('doll_linen');
  const c = makeCanvas(256, 256);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#8e8071';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 256; i += 2) {
    ctx.fillStyle = i % 4 === 0 ? 'rgba(30,24,18,0.12)' : 'rgba(235,225,210,0.07)';
    ctx.fillRect(i, 0, 1, 256);
    ctx.fillRect(0, i, 256, 1);
  }
  const tex = toTexture(c, 2, 2);
  cache.set('doll_linen', tex);
  return tex;
}

export function getPigSkinTexture() {
  if (cache.has('pig_skin')) return cache.get('pig_skin');
  const c = makeCanvas(512, 512);
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 512, 512);
  g.addColorStop(0, '#a83619');
  g.addColorStop(0.5, '#852210');
  g.addColorStop(1, '#bf4924');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 420; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    ctx.fillStyle =
      i % 5 === 0
        ? 'rgba(20, 7, 4, 0.72)'
        : i % 3 === 0
          ? 'rgba(245, 150, 95, 0.28)'
          : 'rgba(65, 38, 18, 0.35)';
    ctx.beginPath();
    ctx.arc(x, y, 1.2 + Math.random() * 6, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = toTexture(c, 1, 1);
  cache.set('pig_skin', tex);
  return tex;
}

export function getMirrorClueTexture() {
  if (cache.has('mirror_123')) return cache.get('mirror_123');
  const c = makeCanvas(256, 384);
  const ctx = c.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 256, 384);
  grad.addColorStop(0, '#465466');
  grad.addColorStop(0.5, '#2b3544');
  grad.addColorStop(1, '#1a212b');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 384);

  ctx.fillStyle = 'rgba(210, 230, 250, 0.12)';
  ctx.beginPath();
  ctx.moveTo(0, 90);
  ctx.lineTo(180, 0);
  ctx.lineTo(240, 0);
  ctx.lineTo(0, 170);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = 'rgba(230, 240, 252, 0.62)';
  ctx.font = 'bold 48px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('1 - 2 - 3', 128, 200);

  const tex = toTexture(c, 1, 1);
  cache.set('mirror_123', tex);
  return tex;
}

export function getColorCluePaintingTexture(num, label, colorHex) {
  const key = `painting_${num}_${label}`;
  if (cache.has(key)) return cache.get(key);
  const c = makeCanvas(256, 320);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#181412';
  ctx.fillRect(0, 0, 256, 320);

  const rad = ctx.createRadialGradient(128, 145, 10, 128, 145, 125);
  rad.addColorStop(0, colorHex);
  rad.addColorStop(0.75, 'rgba(18, 16, 18, 0.68)');
  rad.addColorStop(1, '#0e0d0e');
  ctx.fillStyle = rad;
  ctx.fillRect(16, 16, 224, 288);

  ctx.strokeStyle = 'rgba(220, 205, 180, 0.32)';
  ctx.lineWidth = 3;
  ctx.strokeRect(20, 20, 216, 280);

  ctx.fillStyle = '#f2ede4';
  ctx.font = 'bold 62px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${num}`, 128, 130);

  ctx.fillStyle = '#f7f3eb';
  ctx.font = 'bold 32px Georgia, serif';
  ctx.fillText(label, 128, 225);

  const tex = toTexture(c, 1, 1);
  cache.set(key, tex);
  return tex;
}

export function getRegularPaintingTexture(seed = 1) {
  const key = `reg_paint_${seed}`;
  if (cache.has(key)) return cache.get(key);
  const c = makeCanvas(256, 320);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#1a1816';
  ctx.fillRect(0, 0, 256, 320);
  ctx.fillStyle = seed % 2 === 0 ? '#2b3036' : '#342924';
  ctx.fillRect(16, 16, 224, 288);
  ctx.fillStyle = 'rgba(7,7,10,0.72)';
  ctx.beginPath();
  ctx.arc(128, 118, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(92, 152, 72, 130);
  const tex = toTexture(c, 1, 1);
  cache.set(key, tex);
  return tex;
}

export function getShadowWispyTexture() {
  if (cache.has('shadow_wisp')) return cache.get('shadow_wisp');
  const c = makeCanvas(256, 512);
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 256, 512);

  const drawBlob = (x, y, rx, ry, alpha = 0.85) => {
    const g = ctx.createRadialGradient(x, y, 2, x, y, Math.max(rx, ry));
    g.addColorStop(0, `rgba(2, 2, 4, ${alpha})`);
    g.addColorStop(0.55, `rgba(4, 4, 7, ${alpha * 0.65})`);
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = g;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(rx / Math.max(rx, ry), ry / Math.max(rx, ry));
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(rx, ry), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  drawBlob(128, 66, 28, 40, 0.92);
  drawBlob(128, 168, 36, 86, 0.92);
  drawBlob(106, 345, 18, 125, 0.88);
  drawBlob(150, 345, 18, 125, 0.88);
  drawBlob(72, 200, 16, 98, 0.82);
  drawBlob(184, 200, 16, 98, 0.82);

  const tex = toTexture(c, 1, 1);
  cache.set('shadow_wisp', tex);
  return tex;
}
