'use strict';
// ===== SKY: a day arc across the acts (dawn -> morning -> noon -> afternoon -> golden hour -> dusk) =====
// Each phase has its own sky gradient, sun position, cloud tint and light grade. Skies and cloud tiles are baked once per
// phase and cached; per frame the sky is one drawImage, the sun glow another, and the cloud layers a few more.
const SKY_PHASES = [
  { name: 'dawn',      top: '#5c6cb8', hz: '#f8c49c', sun: '#fff2c0', glow: '#ffb070', sunY: 112, cloud: ['#ffe8e0', '#f4b8a8', '#b890a8'], amb: '#ff9c78', ambA: 0.22, key: '#ffc890', shaft: 1.5, stars: 0.0 },
  { name: 'morning',   top: '#58aef0', hz: '#e4f2ea', sun: '#fffbe0', glow: '#fff0b0', sunY: 62,  cloud: ['#ffffff', '#e0eef8', '#b0c8e0'], amb: '#ffe0a0', ambA: 0.17, key: '#fff0b8', shaft: 1.1, stars: 0.0 },
  { name: 'noon',      top: '#4ca4ea', hz: '#dce8d8', sun: '#ffffff', glow: '#fffbd0', sunY: 22,  cloud: ['#ffffff', '#e2eef8', '#b8cce0'], amb: '#fff4c0', ambA: 0.12, key: '#fffad0', shaft: 0.8, stars: 0.0 },
  { name: 'afternoon', top: '#58a2e0', hz: '#f2ead0', sun: '#fff8d0', glow: '#ffe8a0', sunY: 46,  cloud: ['#fffaf0', '#ecdcc8', '#b8b0c0'], amb: '#ffd078', ambA: 0.19, key: '#ffe8a0', shaft: 1.1, stars: 0.0 },
  { name: 'golden',    top: '#5878c4', hz: '#ffd496', sun: '#fff0b0', glow: '#ffa850', sunY: 92,  cloud: ['#ffe4b8', '#f0a878', '#a07890'], amb: '#ff9a50', ambA: 0.26, key: '#ffc070', shaft: 1.7, stars: 0.0 },
  { name: 'dusk',      top: '#2c2c78', hz: '#f08c78', sun: '#ffd0a0', glow: '#e86848', sunY: 118, cloud: ['#f8b8a0', '#c87888', '#5c4878'], amb: '#8868c0', ambA: 0.30, key: '#ffa088', shaft: 1.3, stars: 1.0 },
];
const Sky = {
  idx: 2, _sky: {}, _cl: {},
  setAct(i) { this.idx = clamp((i | 0) % 6, 0, 5); },
  ph() { return SKY_PHASES[this.idx]; },
  sky() {
    const k = this.idx; if (this._sky[k]) return this._sky[k];
    const p = SKY_PHASES[k];
    return (this._sky[k] = makeTile(W, H, c => {
      const n = 9, cols = []; for (let i = 0; i < n; i++) cols.push(mix(p.top, p.hz, Math.pow(i / (n - 1), 0.9)));
      for (let i = 0; i < n; i++) { R(c, 0, i * 14, W, 14, cols[i]); if (i > 0) for (let x = (i % 2) * 2; x < W; x += 4) P(c, x, i * 14, cols[i - 1]); }
      R(c, 0, n * 14, W, H, p.hz);
    }));
  },
  // three cloud tiles per phase: high wisps, mid puffs, big low cumulus. Light from the upper left: bright top-left, shaded underside.
  clouds(layer) {
    const k = this.idx * 3 + layer; if (this._cl[k]) return this._cl[k];
    const p = SKY_PHASES[this.idx], [hi, md, lo] = p.cloud;
    return (this._cl[k] = makeTile(800, layer === 2 ? 74 : 50, c => {
      const r = rng(31 + layer * 17), n = [8, 6, 4][layer];
      for (let i = 0; i < n; i++) {
        const s = [0.5, 0.8, 1.25][layer] * (0.8 + r() * 0.5), x = (i + r() * 0.8) * (800 / n), y = (layer === 2 ? 30 : 18) + r() * (layer === 2 ? 28 : 16);
        const puffs = 3 + (r() * 3 | 0), w = 11 * s;
        ell(c, x + w * puffs * 0.45, y + 6 * s, w * puffs * 0.62, 4 * s, lo);                       // flat shaded underside
        for (let q = 0; q < puffs; q++) ell(c, x + q * w * 0.9, y - (q % 2) * 3 * s - (q === 1 ? 3 * s : 0), w * 0.8, 7 * s, md);
        for (let q = 0; q < puffs; q++) ell(c, x + q * w * 0.9 - w * 0.12, y - (q % 2) * 3 * s - (q === 1 ? 3 * s : 0) - 1.5 * s, w * 0.62, 5 * s, hi);   // lit top-left
        if (layer === 0) { c.globalAlpha = 0.5; R(c, x - 6, y + 2, w * puffs * 1.4, 1, hi); c.globalAlpha = 1; }   // wisps
      }
    }));
  },
  // sun disc with a stepped halo, sitting where the key light comes from (upper left) and rising/setting with the phase
  sun(c, cam) {
    const p = this.ph(), x = 70 + this.idx * 34 - (cam ? cam.x * 0.01 : 0), y = p.sunY - (cam ? cam.y * 0.02 : 0);
    c.save(); c.globalAlpha = 0.10; for (let i = 4; i >= 1; i--) ell(c, x, y, 12 + i * 12, 10 + i * 9, p.glow);
    c.globalAlpha = 1; ell(c, x, y, 10, 10, p.glow); ell(c, x, y, 7, 7, p.sun); ell(c, x - 1, y - 1, 4, 4, '#ffffff'); c.restore();
  },
  draw(c, cam, t) {
    const p = this.ph(), cx = cam.x, cy = cam.y;
    c.drawImage(this.sky(), 0, 0);
    if (p.stars) { c.globalAlpha = 0.9; for (let i = 0; i < 26; i++) { const sx = (i * 97 + 13) % W, sy = (i * 53 + 7) % 90; if ((t / 20 + i * 3) % 11 > 1) P(c, sx, sy, i % 4 ? '#e8e8ff' : '#ffe8b0'); } c.globalAlpha = 1; }
    this.sun(c, cam);
    const layer = (n, f, y, fy, drift) => {
      const img = this.clouds(n), off = Math.round((((cx * f + t * drift) % img.width) + img.width) % img.width), yy = Math.round(y - cy * fy);
      c.globalAlpha = n === 0 ? 0.8 : 1; for (let x = -off; x < W; x += img.width) c.drawImage(img, x, yy); c.globalAlpha = 1;
    };
    layer(0, 0.015, 4, 0.01, 0.012); layer(1, 0.04, 20, 0.03, 0.03); layer(2, 0.08, 34, 0.05, 0.06);
  },
};
