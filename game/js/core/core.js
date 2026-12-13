'use strict';
// ===== GUTTERBUGS core: canvas, input, pixel primitives, text =====
const W = 400, H = 225;
const cv = document.getElementById('game');
const ctx = cv.getContext('2d');
cv.width = W; cv.height = H;
ctx.imageSmoothingEnabled = false;

function fitCanvas() {
  const s = Math.min(innerWidth / W, (innerHeight - 18) / H);
  const si = s >= 2 ? Math.floor(s) : s;
  cv.style.width = Math.round(W * si) + 'px';
  cv.style.height = Math.round(H * si) + 'px';
}
addEventListener('resize', fitCanvas); fitCanvas();

// ---------- tunable game settings (edited live in dev mode, exported back here) ----------
const CFG = {
  rules: { lives: 3, continues: 2, lifeEvery: 100, timeLimit: 600, invFrames: 120, maxScatter: 32, maxPower: 3, powerMul: 0.5, ladyScore: 500 },
  web: { cd: 14, speed: 6, life: 34, stun: 90, dmg: 2, size: 10 },
  spray: { cd: 22, len: 52, perPower: 10, dmg: 3 },
  slash: { cd: 12, w: 36, perPower: 4, dmg: 3, lungeMin: 2.2, lungeBoost: 3 },
  stink: { cd: 36, r: 26, perPower: 6, life: 100, dmg: 2, tick: 16 },
  myna: { firstWait: 30, shadow: 90, lockAt: 50, track: 0.03, strike: 26, hitWindow: 8, hitR: 18, gap: 160 },
  cam: { lookUp: 60, lookDown: 40, lookDelay: 40, ease: 0.04 },
  drain: { length: 96, enemyWindup: 30, stun: 24, knockback: 0.35 },
  audio: { master: 0.8, music: 0.9, sfx: 1 }
};

// ---------- math ----------
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const sign = v => v < 0 ? -1 : v > 0 ? 1 : 0;
function rng(seed) { // mulberry32
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function hash(n) { n = (n ^ 61) ^ (n >>> 16); n = n + (n << 3); n = n ^ (n >>> 4); n = Math.imul(n, 0x27d4eb2d); n = n ^ (n >>> 15); return (n >>> 0) / 4294967296; }
const overlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

// ---------- input ----------
const touchUI = () => document.documentElement.classList.contains('touch');
const Input = {
  map: {
    ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
    ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down',
    KeyZ: 'jump', Space: 'jump', KeyK: 'jump',
    KeyX: 'attack', KeyJ: 'attack', KeyC: 'attack',
    KeyV: 'pilus', ShiftLeft: 'pilus', ShiftRight: 'pilus',
    Enter: 'start', KeyP: 'start', Escape: 'start'
  },
  keys: {}, held: {}, prev: {}, any: false, anyPrev: false,
  update() {
    const h = {};
    for (const code in this.keys) if (this.keys[code] && this.map[code]) h[this.map[code]] = true;
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    for (const p of pads) {
      if (!p) continue;
      const b = i => p.buttons[i] && p.buttons[i].pressed;
      if (b(0) || b(3)) h.jump = true;
      if (b(1) || b(2)) h.attack = true;
      if (b(9) || b(8)) h.start = true;
      if (b(4) || b(5) || b(6) || b(7)) h.pilus = true;
      if (b(14) || p.axes[0] < -0.4) h.left = true;
      if (b(15) || p.axes[0] > 0.4) h.right = true;
      if (b(12) || p.axes[1] < -0.5) h.up = true;
      if (b(13) || p.axes[1] > 0.5) h.down = true;
    }
    this.prev = this.held; this.held = h;
    this.anyPrev = this.any;
    this.any = Object.keys(h).length > 0 || Object.values(this.keys).some(v => v);
  },
  down(a) { return !!this.held[a]; },
  hit(a) { return !!this.held[a] && !this.prev[a]; },
  anyHit() { return this.any && !this.anyPrev; },
  tapped: {},
  hitKey(code) { const v = !!this.tapped[code]; this.tapped[code] = false; return v; }
};
addEventListener('keydown', e => {
  Input.keys[e.code] = true; if (!e.repeat) Input.tapped[e.code] = true;
  if (Input.map[e.code]) e.preventDefault();
  if (window.AU) AU.unlock();
});
addEventListener('keyup', e => { Input.keys[e.code] = false; });
addEventListener('mousedown', () => { if (window.AU) AU.unlock(); Input.keys.__mouse = true; });
addEventListener('mouseup', () => { Input.keys.__mouse = false; });
addEventListener('blur', () => { Input.keys = {}; });

// ---------- pixel primitives (no anti-aliasing) ----------
function R(c, x, y, w, h, col) { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
function P(c, x, y, col) { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), 1, 1); }
function ell(c, cx, cy, rx, ry, col) {
  c.fillStyle = col;
  const iry = Math.max(0, Math.round(ry));
  for (let y = -iry; y <= iry; y++) {
    const t = y / (iry + 0.5);
    const hw = Math.round(rx * Math.sqrt(Math.max(0, 1 - t * t)));
    c.fillRect(Math.round(cx - hw), Math.round(cy + y), hw * 2 + 1, 1);
  }
}
function line(c, x0, y0, x1, y1, col, th) {
  c.fillStyle = col;
  x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
  const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
  let err = dx + dy, n = 0;
  const t = th || 1;
  while (n++ < 2000) {
    c.fillRect(x0 - (t >> 1), y0 - (t >> 1), t, t);
    if (x0 === x1 && y0 === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) { err += dy; x0 += sx; }
    if (e2 <= dx) { err += dx; y0 += sy; }
  }
}
function poly(c, pts, col) { // scanline fill, pts=[x,y,x,y...]
  c.fillStyle = col;
  let minY = Infinity, maxY = -Infinity;
  for (let i = 1; i < pts.length; i += 2) { minY = Math.min(minY, pts[i]); maxY = Math.max(maxY, pts[i]); }
  minY = Math.round(minY); maxY = Math.round(maxY);
  const n = pts.length / 2;
  for (let y = minY; y <= maxY; y++) {
    const yc = y + 0.5, xs = [];
    for (let i = 0; i < n; i++) {
      const ax = pts[i * 2], ay = pts[i * 2 + 1], bx = pts[((i + 1) % n) * 2], by = pts[((i + 1) % n) * 2 + 1];
      if ((ay <= yc && by > yc) || (by <= yc && ay > yc)) xs.push(ax + (yc - ay) / (by - ay) * (bx - ax));
    }
    xs.sort((a, b) => a - b);
    for (let k = 0; k + 1 < xs.length; k += 2) {
      const x0 = Math.round(xs[k]), x1 = Math.round(xs[k + 1]);
      if (x1 > x0) c.fillRect(x0, y, x1 - x0, 1);
    }
  }
}
function hexRGB(h) { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
function shade(h, f) { const [r, g, b] = hexRGB(h); const m = v => clamp(Math.round(f < 1 ? v * f : v + (255 - v) * (f - 1)), 0, 255); return '#' + ((1 << 24) | (m(r) << 16) | (m(g) << 8) | m(b)).toString(16).slice(1); }
function mix(a, b, t) { const A = hexRGB(a), B = hexRGB(b); return '#' + ((1 << 24) | (Math.round(lerp(A[0], B[0], t)) << 16) | (Math.round(lerp(A[1], B[1], t)) << 8) | Math.round(lerp(A[2], B[2], t))).toString(16).slice(1); }

// Bake a sprite: draw with fn, crisp alpha, add 1px outline.
let BAKE_SHADE = true;
function bake(w, h, fn, outline) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d'); x.imageSmoothingEnabled = false;
  fn(x);
  if (outline !== null) {
    const oc = hexRGB(outline || '#1a1224');
    const d = x.getImageData(0, 0, w, h), a = d.data, src = new Uint8ClampedArray(a);
    const SH = BAKE_SHADE && w * h >= 90;
    const solid = (px, py) => px >= 0 && py >= 0 && px < w && py < h && src[(py * w + px) * 4 + 3] >= 128;
    for (let i = 0; i < w * h; i++) {
      const al = src[i * 4 + 3];
      if (al >= 128) {
        a[i * 4 + 3] = 255;
        if (SH) { // pixel-art shading pass: lit top rim, shadowed underside with dither, speckle texture
          const px = i % w, py = (i / w) | 0; let k = 1;
          if (!solid(px, py - 1)) k = 1.2;                                   // rim light
          else if (!solid(px, py + 1)) k = 0.74;                             // underside shadow
          else if (!solid(px, py + 2) && (px + py) % 2 === 0) k = 0.88;      // dithered falloff
          else if (!solid(px - 1, py) && solid(px + 1, py)) k = 1.08;        // lit leading edge
          else if (!solid(px + 1, py) && solid(px - 1, py)) k = 0.9;         // turned-away edge
          else if (((px * 7 + py * 13) & 15) === 0) k = 1.1;                 // fine speckle
          if (k !== 1) for (let q = 0; q < 3; q++) a[i * 4 + q] = Math.max(0, Math.min(255, a[i * 4 + q] * k + (k > 1 ? 6 : 0)));
        }
        continue;
      }
      const px = i % w, py = (i / w) | 0;
      const n = (px > 0 && src[(i - 1) * 4 + 3] >= 128) || (px < w - 1 && src[(i + 1) * 4 + 3] >= 128) ||
        (py > 0 && src[(i - w) * 4 + 3] >= 128) || (py < h - 1 && src[(i + w) * 4 + 3] >= 128);
      if (n) { a[i * 4] = oc[0]; a[i * 4 + 1] = oc[1]; a[i * 4 + 2] = oc[2]; a[i * 4 + 3] = 255; }
      else a[i * 4 + 3] = 0;
    }
    x.putImageData(d, 0, 0);
  }
  return c;
}
function flash(img) { // white silhouette copy
  const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
  const x = c.getContext('2d'); x.drawImage(img, 0, 0);
  x.globalCompositeOperation = 'source-in'; x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
  return c;
}
// draw sprite anchored at bottom-center (ax,ay), optional flip, scale
function spr(c, img, ax, ay, flip, s, rot) {
  if (!img) return;
  s = s || 1;
  const w = img.width * s, h = img.height * s;
  if (!flip && !rot) { c.drawImage(img, Math.round(ax - w / 2), Math.round(ay - h), Math.round(w), Math.round(h)); return; }
  c.save();
  c.translate(Math.round(ax), Math.round(ay - h / 2));
  if (rot) c.rotate(rot);
  if (flip) c.scale(-1, 1);
  c.drawImage(img, Math.round(-w / 2), Math.round(-h / 2), Math.round(w), Math.round(h));
  c.restore();
}

// ---------- text (Press Start 2P baked crisp) ----------
const FONT = '"Press Start 2P", monospace';
let fontReady = false;
const textCache = new Map();
if (document.fonts && document.fonts.load) {
  document.fonts.load('8px "Press Start 2P"').then(() => { fontReady = true; textCache.clear(); }).catch(() => { fontReady = true; });
  setTimeout(() => { if (!fontReady) { fontReady = true; textCache.clear(); } }, 3000);
} else fontReady = true;
function textImg(str, size, col, out) {
  const key = str + '|' + size + '|' + col + '|' + out;
  let img = textCache.get(key);
  if (img) return img;
  const m = document.createElement('canvas').getContext('2d');
  m.font = size + 'px ' + FONT;
  const w = Math.ceil(m.measureText(str).width) + 4, h = size + 4;
  // hard-edged glyphs (alpha thresholded) + a 1px drop shadow down-right only,
  // so the shadow never fills the counters inside letters
  const shadow = out === undefined ? '#120c18' : out;
  const g = document.createElement('canvas'); g.width = w; g.height = h;
  const gx = g.getContext('2d'); gx.font = size + 'px ' + FONT; gx.textBaseline = 'top'; gx.fillStyle = col; gx.fillText(str, 1, 1);
  const d = gx.getImageData(0, 0, w, h), a = d.data;
  for (let i = 3; i < a.length; i += 4) a[i] = a[i] >= 110 ? 255 : 0;
  gx.putImageData(d, 0, 0);
  img = document.createElement('canvas'); img.width = w + 1; img.height = h + 1;
  const ix = img.getContext('2d');
  if (shadow) {
    const sd = gx.getImageData(0, 0, w, h), sa = sd.data, [r, gg, b] = hexRGB(shadow);
    for (let i = 0; i < sa.length; i += 4) if (sa[i + 3]) { sa[i] = r; sa[i + 1] = gg; sa[i + 2] = b; }
    const sc = document.createElement('canvas'); sc.width = w; sc.height = h; sc.getContext('2d').putImageData(sd, 0, 0);
    ix.drawImage(sc, 2, 2); ix.drawImage(sc, 1, 2); ix.drawImage(sc, 2, 1);
  }
  ix.drawImage(g, 1, 1);
  if (fontReady) textCache.set(key, img);
  return img;
}
// align: 'l' | 'c' | 'r'
function text(c, str, x, y, col, size, align, out) {
  str = String(str);
  const img = textImg(str, size || 8, col || '#fff', out);
  let dx = x - 2;
  if (align === 'c') dx = x - img.width / 2;
  else if (align === 'r') dx = x - img.width + 2;
  c.drawImage(img, Math.round(dx), Math.round(y - 2));
  return img.width - 4;
}

// ---------- particles ----------
// render layer switches (dev mode)
// true-scale backdrop: a tile drawn s times larger (we're 13mm tall - houses and fences tower out of frame),
// bottom edge at baseY, softened with depth-of-field blur
function bigTile(c, img, cx, cy, f, fy, baseY, s, blur) {
  const w = img.width * s, h = img.height * s, off = ((cx * f) % w + w) % w, yy = Math.round(baseY - h - cy * fy);
  c.save(); c.imageSmoothingEnabled = false; if (blur) c.filter = 'blur(' + blur + 'px)';
  for (let x = -off; x < W; x += w) c.drawImage(img, Math.round(x), yy, Math.round(w), Math.round(h));
  c.restore();
}
const LY = { sky: true, clouds: true, far: true, mid: true, lawn: true, kerb: true, fore: true, shadows: true, fx: true, atmos: true };
const FX = {
  list: [],
  add(p) { p.life = p.life || 30; p.max = p.life; p.g = p.g === undefined ? 0.15 : p.g; this.list.push(p); return p; },
  burst(x, y, n, cols, spd, g, life) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, s = (0.4 + Math.random()) * (spd || 2);
      this.add({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 1, col: cols[i % cols.length], size: 1 + (Math.random() < 0.4 ? 1 : 0), g: g === undefined ? 0.12 : g, life: (life || 26) + Math.random() * 14 });
    }
  },
  // destruction: break a sprite into 3x3 chunks that fly apart, spin and fade (anchor = bottom-centre like spr)
  shatter(img, ax, ay, flip, pow, cx, cy) {
    if (!img) return;
    const w = img.width, h = img.height, a = img._alpha || (img._alpha = img.getContext ? img.getContext('2d').getImageData(0, 0, w, h).data : null);
    const ox = ax - w / 2, oy = ay - h, mx = cx !== undefined ? cx : ax, my = cy !== undefined ? cy : ay - h / 2;
    pow = pow || 2.6;
    for (let y = 0; y < h; y += 3) for (let x = 0; x < w; x += 3) {
      if (a) { let any = false; for (let q = 0; q < 9 && !any; q++) { const px = x + (q % 3), py = y + ((q / 3) | 0); if (px < w && py < h && a[(py * w + px) * 4 + 3] > 0) any = true; } if (!any) continue; }
      const wx = flip ? ox + (w - x - 3) : ox + x, wy = oy + y, dx = wx - mx, dy = wy - my, d = Math.hypot(dx, dy) || 1;
      const s = pow * (0.5 + Math.random() * 0.8);
      this.add({ shard: img, sx: x, sy: y, flip, x: wx, y: wy, vx: dx / d * s + (Math.random() - 0.5), vy: dy / d * s - 1.6 - Math.random() * 1.5, g: 0.16, drag: 0.98, spin: (Math.random() - 0.5) * 0.5, rot: 0, life: 34 + Math.random() * 20 });
    }
    this.add({ x: mx, y: my, vx: 0, vy: 0, g: 0, ring: 26, col: '#ffffff', life: 14 });
  },
  popText(x, y, str, col) { this.add({ x, y, vx: 0, vy: -0.6, g: 0, txt: str, col: col || '#fff', life: 50 }); },
  update() {
    const wd = this.wind || 0;
    for (const p of this.list) { p.x += p.vx; p.y += p.vy; p.vy += p.g; p.life--; if (p.drag) { p.vx *= p.drag; p.vy *= p.drag; } if (wd && p.g < 0.07 && !p.shard && !p.txt && !p.ring) p.x += wd * 0.012; }
    this.list = this.list.filter(p => p.life > 0);
  },
  draw(c, cx, cy) {
    if (!LY.fx) return;
    for (const p of this.list) {
      if (p.txt) { text(c, p.txt, p.x - cx, p.y - cy, p.col, 8, 'c'); continue; }
      if (p.shard) {
        p.rot += p.spin; c.save(); c.globalAlpha = Math.min(1, p.life / 16); c.translate(Math.round(p.x - cx) + 1.5, Math.round(p.y - cy) + 1.5); c.rotate(Math.round(p.rot * 4) / 4);
        if (p.flip) c.scale(-1, 1); c.drawImage(p.shard, p.sx, p.sy, 3, 3, -1.5, -1.5, 3, 3); c.restore(); continue;
      }
      if (p.ring) { c.strokeStyle = p.col; c.lineWidth = 1; c.beginPath(); c.arc(p.x - cx, p.y - cy, (1 - p.life / p.max) * p.ring, 0, 7); c.stroke(); continue; }
      const s = p.size || 1;
      R(c, p.x - cx - s / 2, p.y - cy - s / 2, s, s, p.col);
    }
  },
  clear() { this.list = []; this.wind = 0; }
};

const G = { frame: 0, scene: null, hero: 0, lives: 3, score: 0, aphids: 0, power: 0, nextLife: 100, continues: 2, zone: 0, act: 0 };
