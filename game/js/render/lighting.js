'use strict';
// ===== LIGHTING: one light spec per zone, and one pass every scene calls after drawing its world (before the HUD) =====
// Pixel-art friendly: the colour grade is a soft overlay, the sun shafts are hard-edged stepped bands, and the
// edge / floor falloff is a Bayer-dithered mask baked once per zone, so nothing is a smooth gradient.
const LIGHT = {
  // the key light is up and to the left: rim light on top-left edges (see bake()), cast shadows fall to the right
  dir: { x: -0.55, y: -0.83 },
  zone: {
    gutter:   { amb: '#6f86c0', ambA: 0.27, key: '#fff0c0', shafts: 3, shaftA: 0.12, vig: 0.34, ao: 0.30, shadow: '#14102a' },
    lawn:     { amb: '#ffc860', ambA: 0.19, key: '#fff0a8', shafts: 3, shaftA: 0.11, vig: 0.26, ao: 0.18, shadow: '#0c2a10' },
    mite:     { amb: '#e0a060', ambA: 0.15, key: '#ffd890', shafts: 2, shaftA: 0.10, vig: 0.36, ao: 0.30, shadow: '#2a1008' },
    bacteria: { amb: '#40a0d0', ambA: 0.13, key: '#a8ffd0', shafts: 0, shaftA: 0, vig: 0, ao: 0, shadow: '#021018' },
  },
};
const Light = {
  _mask: {},
  spec(name) { return LIGHT.zone[name] || LIGHT.zone.gutter; },
  // dithered edge darkening plus floor falloff, quantised into steps so it stays pixel-art
  mask(name) {
    if (this._mask[name]) return this._mask[name];
    const z = this.spec(name), cv2 = document.createElement('canvas'); cv2.width = W; cv2.height = H;
    const x2 = cv2.getContext('2d'), im = x2.createImageData(W, H), d = im.data, col = hexRGB(z.shadow);
    const B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], STEP = 0.06;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const nx = (x / W - 0.5) * 2, ny = (y / H - 0.5) * 2, r = Math.sqrt(nx * nx * 0.8 + ny * ny);
      let a = z.vig * clamp((r - 0.55) / 0.7, 0, 1);
      a = Math.max(a, z.ao * clamp((y - H * 0.62) / (H * 0.38), 0, 1));
      const lvl = Math.floor(a / STEP + (B4[(y & 3) * 4 + (x & 3)] + 0.5) / 16), i = (y * W + x) * 4;
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = Math.min(255, Math.round(lvl * STEP * 255));
    }
    x2.putImageData(im, 0, 0); return (this._mask[name] = cv2);
  },
  // Background sun shafts: drawn by the level right after the sky and far layers, so every nearer layer, platform and hero sits in front of them.
  shafts(c, name, cam, t) {
    let z = this.spec(name); if (typeof Sky !== 'undefined') { const p = Sky.ph(); z = Object.assign({}, z, { key: p.key, shaftA: z.shaftA * p.shaft }); }
    c.save(); this.shaftsInto(c, z, cam, t, 1, 0.1); c.restore();
  },
  shaftsInto(c, z, cam, t, k, par) {
    if (!(z.shafts > 0)) return;
    c.save();
    // sun shafts: stepped parallelogram bands that slant along the light direction and drift slowly with the camera
    if (z.shafts > 0) {
      const slope = -LIGHT.dir.x / -LIGHT.dir.y, len = H * 0.85; c.globalCompositeOperation = 'lighter'; c.fillStyle = z.key;
      for (let i = 0; i < z.shafts; i++) {
        const w0 = 16 + ((i * 13) % 14), span = W + 260, bx = (((i * 197 + 60) - (cam ? cam.x : 0) * par + Math.sin(t / 230 + i * 1.9) * 10) % span + span) % span - 130;
        for (let j = 0; j < 3; j++) {                                       // three bands that fade as the beam descends
          const y0 = len * j / 3, y1 = len * (j + 1) / 3, xa = bx + slope * y0, xb = bx + slope * y1;
          c.globalAlpha = z.shaftA * k * (1 - j * 0.3) * (0.8 + 0.2 * Math.sin(t / 60 + i));
          c.beginPath(); c.moveTo(xa, y0); c.lineTo(xa + w0, y0); c.lineTo(xb + w0, y1); c.lineTo(xb, y1); c.closePath(); c.fill();
          c.globalAlpha *= 0.9; const q = w0 * 0.28;                       // brighter core
          c.beginPath(); c.moveTo(xa + w0 * 0.36, y0); c.lineTo(xa + w0 * 0.36 + q, y0); c.lineTo(xb + w0 * 0.36 + q, y1); c.lineTo(xb + w0 * 0.36, y1); c.closePath(); c.fill();
        }
      }
    }
    c.restore();
  },
  // call after the world is drawn, before the HUD. k scales the whole effect (for fades).
  post(c, name, cam, t, k) {
    let z = this.spec(name); k = k === undefined ? 1 : k; if (k <= 0) return;
    if ((name === 'gutter' || name === 'lawn') && typeof Sky !== 'undefined') { const p = Sky.ph(); z = Object.assign({}, z, { amb: p.amb, ambA: (z.ambA + p.ambA) * 0.55, key: p.key, shaftA: z.shaftA * p.shaft }); }
    c.save();
    // ambient colour grade: warm over the lawn, cool in the gutter, hot amber in the mite world
    if (z.ambA > 0) { c.globalCompositeOperation = 'soft-light'; c.globalAlpha = Math.min(1, z.ambA * 3 * k); R(c, 0, 0, W, H, z.amb); }
    // sun shafts: for the outdoor zones they are a BACKGROUND element (see Light.shafts, drawn behind the playfield layers)
    if (name !== 'gutter' && name !== 'lawn') this.shaftsInto(c, z, cam, t, k, 0.22);
    c.globalCompositeOperation = 'source-over'; c.globalAlpha = k;
    if (z.vig > 0 || z.ao > 0) c.drawImage(this.mask(name), 0, 0);
    c.restore();
  },
  // contact shadow under an actor: offset away from the light, tinted by the zone
  shadow(c, name, x, y, r, a) {
    const z = this.spec(name), ox = Math.round(-LIGHT.dir.x * r * 0.35);
    c.globalAlpha = a; ell(c, x + ox, y, Math.max(2, r), Math.max(1.5, r * 0.22), z.shadow); c.globalAlpha = 1;
  },
};
