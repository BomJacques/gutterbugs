'use strict';
// ===== BOSS ART: Ratticus and Big Blue as baked, shaded sprites =====
// Each part is drawn once with bake() (1px outline plus the rim-light / underside-shadow pass), then drawn with drawImage.
// Light comes from the upper left, matching the world. Parts: head (mouth closed / open), body, paws, helmet, collar.
// Sprites are drawn around an anchor so the boss code can keep placing them by its hx / hy.
const BossArt = {
  _c: {},
  get(key, ax, ay, w, h, outline, fn) {
    if (this._c[key]) return this._c[key];
    const cv = bake(w, h, c => { c.translate(ax, ay); fn(c); }, outline);
    return (this._c[key] = { cv, ax, ay });
  },
  fl(img) { return img._fl || (img._fl = flash(img)); },
  // fur: short strokes scattered inside an ellipse, in a few tones, leaning with the light
  fur(c, cx, cy, rx, ry, n, seed, cols, len) {
    const r = rng(seed);
    for (let i = 0; i < n; i++) {
      const a = r() * 6.283, d = Math.sqrt(r()), x = cx + Math.cos(a) * rx * d, y = cy + Math.sin(a) * ry * d;
      line(c, x, y, x + 2 + r() * len * 0.5, y - 1 - r() * len * 0.6, cols[(r() * cols.length) | 0]);
    }
  },
  // scales: a diamond dither, lighter on top-left
  // smooth skin: sparse light and dark flecks, no pattern
  fleck(c, x0, y0, w, h, n, seed, lt, dk) { const r = rng(seed); for (let i = 0; i < n; i++) P(c, x0 + ((r() * w) | 0), y0 + ((r() * h) | 0), r() < 0.5 ? lt : dk); },
  scales(c, x0, y0, w, h, col, lt, dk, step) {
    for (let y = 0; y < h; y += step) for (let x = ((y / step) & 1) * (step >> 1); x < w; x += step) { P(c, x0 + x, y0 + y, (x + y) % (step * 3) === 0 ? lt : col === dk ? dk : dk); P(c, x0 + x + 1, y0 + y + 1, dk); }
  },

  // ---------------- RATTICUS ----------------
  ratHead(open) {
    return this.get('rh' + open, 78, 66, 150, 84, '#1a1210', c => {
      const F = '#6e625a', D = '#4a3f39', L = '#8e8278', LL = '#a89c90';
      ell(c, 34, -26, 34, 26, D); ell(c, 33, -28, 32, 25, F);                               // neck
      BossArt.fur(c, 36, -26, 30, 22, 60, 3, [D, L, F], 6);
      ell(c, 16, -43, 13, 13, D); ell(c, 15, -44, 11, 11, F); ell(c, 15, -43, 8, 8, '#e09aa0'); ell(c, 16, -42, 5, 5, '#b8626e');   // ear
      ell(c, 0, -20, 30, 20, F);                                                           // skull
      poly(c, [-20, -37, -55, -12, -51, -2, -8, -2, 12, -9, 15, -30], F);                  // snout
      for (const [x, y] of [[24, -30], [28, -22], [22, -14], [26, -8]]) poly(c, [x - 6, y - 3, x + 8, y, x - 6, y + 4], D);        // cheek tufts
      ell(c, -8, -33, 18, 5, L); ell(c, -14, -34, 9, 2.5, LL);                              // lit forehead
      BossArt.fur(c, 0, -18, 28, 16, 46, 7, [D, D, L], 5);
      line(c, -28, -33, -8, -27, '#241a16', 3);                                            // angry brow
      ell(c, -16, -24, 7, 6, '#241812');                                                   // eye socket (glow is drawn live)
      ell(c, -53, -9, 4.5, 3.5, '#e87a8a'); P(c, -55, -10, '#ffc8d0'); P(c, -52, -8, '#b04a5a');                                  // nose
      if (!open) {
        line(c, -50, -2, -12, -2, '#241410'); R(c, -49, -2, 3, 6, '#f0d040'); R(c, -46, -2, 3, 6, '#dcb82c'); R(c, -49, 2, 6, 1, '#b8941c');
        poly(c, [-46, -1, -14, -1, -18, 5, -42, 5], D);                                    // jaw
      } else {
        poly(c, [-50, -2, -12, -2, -16, 4, -46, 5], '#3a0a10');                             // gape
        poly(c, [-46, 1, -10, 1, -14, 15, -40, 15], F); BossArt.fur(c, -26, 8, 12, 5, 8, 11, [D, L], 4);   // dropped jaw
        ell(c, -28, 5, 10, 3.5, '#d05a6a');                                                // tongue
        R(c, -49, -2, 3, 7, '#f0d040'); R(c, -46, -2, 3, 7, '#dcb82c'); R(c, -47, 9, 3, 6, '#e8d048');
      }
    });
  },
  ratBody() {
    return this.get('rb', 131, 60, 262, 112, '#1a1210', c => {
      const F = '#6e625a', D = '#4a3f39', L = '#8e8278';
      ell(c, 0, 0, 104, 52, F); ell(c, -8, -18, 80, 22, L); ell(c, 0, 26, 92, 20, D);       // mass, lit back, shaded belly
      BossArt.fur(c, 0, 0, 100, 48, 220, 5, [D, L, F, D], 8);
      for (let i = 0; i < 34; i++) { const x = -96 + i * 5.7, ey = -52 * Math.sqrt(Math.max(0, 1 - (x / 104) * (x / 104))); poly(c, [x, ey + 3, x + 2.5, ey - 5 - (i % 3), x + 5.5, ey + 3], i % 2 ? L : F); }   // bristly spine
      BossArt.fur(c, -10, 8, 90, 36, 90, 17, ['#3a302b', '#a09488'], 9);                     // longer, higher-contrast guard hairs
    });
  },
  ratPaw() { return this.get('rp', 20, 16, 40, 22, '#1a1210', c => { ell(c, 0, 0, 15, 7, '#d88a8a'); ell(c, -2, -2, 9, 3, '#f0b4b0'); for (let i = 0; i < 4; i++) { line(c, -12 + i * 7, 3, -15 + i * 7, 8, '#f4e8d8', 2); P(c, -12 + i * 7, 0, '#b06a6a'); } }); },
  ratSlamPaw() { return this.get('rs', 28, 16, 56, 34, '#1a1210', c => { ell(c, 0, 0, 23, 13, '#d88a8a'); ell(c, -3, -4, 14, 5, '#f0b4b0'); ell(c, 0, 4, 11, 5, '#b86a72'); for (let i = 0; i < 5; i++) { line(c, -19 + i * 9.5, 6, -22 + i * 9.5, 14, '#f4e8d8', 2); } }); },
  ratHelmet() {
    return this.get('rm', 28, 20, 56, 38, '#1a1a24', c => {
      ell(c, 0, 4, 21, 10, '#6a7488'); ell(c, 0, 0, 20, 10, '#8a96a8'); ell(c, -5, -4, 12, 4, '#c8d0dc'); ell(c, -9, -5, 5, 1.5, '#ffffff');
      R(c, -19, 6, 38, 4, '#5a6070'); R(c, -19, 6, 38, 1, '#7a8498');
      for (const x of [-14, -5, 5, 14]) P(c, x, 8, '#c8d0dc');                                   // rivets
      poly(c, [-3, 4, 3, 4, 2, 12, -2, 12], '#3a4050');                                         // visor strap
    });
  },

  // ---------------- BIG BLUE ----------------
  blueHead(open) {
    return this.get('bh' + open, 74, 62, 132, 76, '#1a140e', c => {
      const S = '#9a8a70', D = '#6e6048', L = '#bcae90', B = '#4a3a2a';
      ell(c, 0, -22, 40, 24, S);                                                           // skull
      poly(c, [-30, -37, -66, -14, -62, 0, -20, 0, 12, -6, 16, -34], S);                    // wedge snout
      ell(c, -8, -37, 24, 6, L); ell(c, -14, -38, 12, 2.5, '#d8ccb0');
      BossArt.fleck(c, -50, -34, 76, 30, 46, 21, L, D);
      line(c, -10, -24, 22, -26, B, 3); line(c, -12, -23, -34, -20, B, 2);                   // dark eye stripe
      ell(c, -18, -29, 6, 5, '#1a0e08');                                                   // eye socket
      P(c, -52, -8, '#3a2a1a');                                                            // nostril
      if (!open) { line(c, -60, -2, -18, -3, '#2a1a10', 2); poly(c, [-58, -2, -18, -3, -22, 3, -52, 3], D); }
      else {
        poly(c, [-64, -9, -20, -11, -26, 5, -60, 0], '#e88aa0'); poly(c, [-62, -7, -22, -9, -26, 0, -58, -2], '#c8587a'); ell(c, -40, -3, 14, 2.5, '#f0a8b8');
        poly(c, [-56, 0, -22, 2, -28, 14, -52, 12], S); BossArt.fleck(c, -52, 3, 26, 10, 8, 23, L, D);
        for (let i = 0; i < 5; i++) P(c, -58 + i * 6, -9 + (i & 1), '#f4ecd8');
      }
    });
  },
  blueBody() {
    return this.get('bb', 20, 76, 290, 82, '#1a140e', c => {
      const S = '#9a8a70', D = '#6e6048', L = '#bcae90', B = '#4a3a2a', BL = '#c8b898';
      ell(c, 150, -34, 130, 36, S); ell(c, 142, -52, 110, 14, L); ell(c, 150, -6, 112, 7, BL);   // trunk, lit back, pale belly
      BossArt.fleck(c, 28, -68, 250, 60, 160, 29, L, D);
      for (let i = 0; i < 7; i++) { const bx = 60 + i * 30; poly(c, [bx, -66, bx + 14, -66, bx + 18, -8, bx + 4, -8], B); poly(c, [bx + 2, -66, bx + 5, -66, bx + 8, -8, bx + 4, -8], '#6a5238'); }
      for (const lx of [40, 90]) { R(c, lx, -16, 11, 15, S); R(c, lx, -16, 3, 15, L); R(c, lx + 8, -16, 3, 15, D); for (let k = 0; k < 4; k++) line(c, lx - 2 + k * 4, -2, lx - 4 + k * 4, 1, B, 1); }
    });
  },
  blueCollar() {
    return this.get('bc', 4, 8, 38, 54, '#16161e', c => {
      R(c, 0, 0, 30, 36, '#5a6270'); R(c, 1, 1, 28, 34, '#8a96a8'); R(c, 1, 1, 28, 4, '#d0d8e4'); R(c, 1, 1, 4, 34, '#b0bccc'); R(c, 25, 1, 4, 34, '#6a7486');
      for (let k = 0; k < 3; k++) R(c, 4, 10 + k * 9, 22, 2, '#5a6070');
      for (const [x, y] of [[4, 4], [24, 4], [4, 30], [24, 30]]) P(c, x, y, '#e8eef6');
      ell(c, 15, 18, 6, 6, '#3a3048'); ell(c, 15, 18, 3.5, 3.5, '#7a3aa0');                  // hypno disc
    });
  },
};
