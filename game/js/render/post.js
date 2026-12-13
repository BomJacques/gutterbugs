'use strict';
// ===== POST: final-image polish, all cheap and all optional =====
//  bloom  : a 1/4-res copy of the frame, squared so only the bright parts survive, added back softly (sun, glints, sparks)
//  haze   : stepped atmospheric perspective over the far backgrounds, in the current sky's horizon colour
//  hurt   : a red edge pulse for a few frames after the hero is hit
// Post.q is the quality level: 2 = everything, 1 = no bloom, 0 = nothing. It drops by itself if frames run slow (Post.watch),
// never rises again in a session, and Q cycles it by hand.
const Post = {
  q: 2, ema: 16.7, slow: 0, _b: null,
  watch(dt) {                                   // called once per drawn frame with the real frame time
    this.ema += (Math.min(dt, 80) - this.ema) * 0.05;
    if (this.q > 0 && this.ema > 21) { if (++this.slow > 120) { this.q--; this.slow = 0; this.ema = 16.7; } } else this.slow = 0;
  },
  bloom(c) {
    if (this.q < 2) return;
    if (!this._b) { const a = document.createElement('canvas'); a.width = W >> 2; a.height = H >> 2; this._b = { cv: a, g: a.getContext('2d') }; }
    const b = this._b, g = b.g, p = typeof Sky !== 'undefined' ? Sky.ph() : null;
    g.globalCompositeOperation = 'copy'; g.imageSmoothingEnabled = true; g.drawImage(c.canvas, 0, 0, b.cv.width, b.cv.height);
    g.globalCompositeOperation = 'multiply'; g.drawImage(b.cv, 0, 0);                       // square it: mids sink, brights stay
    g.globalCompositeOperation = 'multiply'; g.drawImage(b.cv, 0, 0);
    g.globalCompositeOperation = 'multiply'; g.drawImage(b.cv, 0, 0);
    c.save(); c.globalCompositeOperation = 'lighter'; c.imageSmoothingEnabled = true; c.globalAlpha = p && p.stars ? 0.5 : 0.3;
    c.drawImage(b.cv, 0, 0, W, H); c.restore(); c.imageSmoothingEnabled = false;
  },
  // stepped haze: four bands, thicker toward the horizon. y0..y1 is the span of the far layer on screen.
  haze(c, y0, y1, a) {
    if (this.q < 1 || typeof Sky === 'undefined') return;
    const col = Sky.ph().hz, n = 4, h = (y1 - y0) / n; c.save();
    for (let i = 0; i < n; i++) { c.globalAlpha = a * (i + 1) / n; R(c, 0, Math.round(y0 + i * h), W, Math.ceil(h) + 1, col); }
    c.restore();
  },
  hurt(c, p) {
    if (!p || this.q < 1) return;
    const age = (CFG.rules.invFrames || 90) - p.inv; if (!p.hurt && !(p.inv > 0 && age < 14)) return;
    const a = p.hurt ? 0.38 : 0.38 * (1 - age / 14); c.save(); c.globalAlpha = a;
    const e = 14; R(c, 0, 0, W, e, '#a01018'); R(c, 0, H - e, W, e, '#a01018'); R(c, 0, 0, e, H, '#a01018'); R(c, W - e, 0, e, H, '#a01018');
    c.globalAlpha = a * 0.6; R(c, e, e, W - 2 * e, 6, '#d02830'); R(c, e, H - e - 6, W - 2 * e, 6, '#d02830'); c.restore();
  },
};
