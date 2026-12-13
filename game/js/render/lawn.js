'use strict';
// ===== Zone 2: BACKYARD LAWN renderer =====
// Layers (back to front): sky, clouds, roofline + rotary clothesline, colourbond fence + shrubs,
// back lawn (animated blades), soil cutaway ground with turf, play objects, foreground blades.
// Grass is drawn live: every blade sways with ATM.wind and bends away from the hero as it walks through.
const BG2 = { rows: [] };
function bakeLawnBG() {
  BG2.sky = makeTile(W, H, c => {
    const bands = ['#4ea6ea', '#5cb0ee', '#6cbaf0', '#7cc4f0', '#8ecdf0', '#a2d6ee', '#b6deea', '#cae4e2', '#dce8d8'];
    for (let i = 0; i < bands.length; i++) { R(c, 0, i * 14, W, 14, bands[i]); if (i > 0) for (let x = (i % 2) * 2; x < W; x += 4) P(c, x, i * 14, bands[i - 1]); }
    R(c, 0, bands.length * 14, W, H, '#dce8d8');
  });
  // far: neighbouring rooflines, a gum tree, the Hills Hoist silhouette (parallax ~0.1)
  BG2.far = makeTile(900, 120, (c, w, h) => {
    const r = rng(41);
    for (let i = 0; i < 5; i++) { const x = i * 190 + r() * 40; ell(c, x, 84, 60 + r() * 30, 40, '#94bca2'); ell(c, x + 30, 70, 30, 26, '#a6caae'); }
    // gum tree
    { const x = 610; line(c, x, h, x + 6, 30, '#c8c0b0', 5); line(c, x + 4, 60, x - 26, 34, '#c8c0b0', 3); line(c, x + 5, 50, x + 34, 26, '#c8c0b0', 3);
      for (let k = 0; k < 7; k++) ell(c, x - 40 + k * 14, 22 + (k % 3) * 8, 18, 12, ['#7aa48a', '#86ae94', '#6e9a80'][k % 3]); }
    for (let i = 0; i < 3; i++) {
      const x = i * 300 + 20 + r() * 40, hw = 150, base = 116;
      poly(c, [x - 12, base - 46, x + hw / 2, base - 82, x + hw + 12, base - 46], i % 2 ? '#a07a6a' : '#8a7a90'); // terracotta / colorbond roofs
      for (let k = 0; k < 6; k++) line(c, x - 6 + k * 3, base - 48 - k * 6, x + hw + 6 - k * 3, base - 48 - k * 6, shade(i % 2 ? '#a07a6a' : '#8a7a90', 0.85));
      R(c, x, base - 46, hw, 46, '#c6c0b4'); R(c, x + 20, base - 34, 26, 18, '#9ab4c8'); R(c, x + 100, base - 34, 26, 18, '#9ab4c8');
    }
    // rotary clothesline (Hills Hoist): mast, four arms, sagging lines, a pegged sheet
    const hx = 380; R(c, hx, 20, 3, h - 20, '#8a8e94');
    for (const [dx, dy] of [[-90, 6], [90, 6], [-50, 12], [50, 12]]) line(c, hx + 1, 22, hx + 1 + dx, 22 + dy, '#8a8e94');
    for (let k = 1; k <= 3; k++) { for (let x = -88 + k * 6; x <= 88 - k * 6; x += 2) P(c, hx + 1 + x, 24 + k * 3 + Math.round(Math.abs(x) / 30), '#a8acb2'); }
    poly(c, [hx + 20, 30, hx + 62, 32, hx + 60, 66, hx + 22, 62], '#eef0f4'); poly(c, [hx + 22, 50, hx + 60, 54, hx + 60, 66, hx + 22, 62], '#d6dae2');
  });
  // fence: corrugated colourbond panels with capping and posts + shrubs in front (parallax ~0.32)
  BG2.fence = makeTile(720, 130, (c, w, h) => {
    const r = rng(77);
    R(c, 0, 8, w, h - 8, '#7c8a78');
    for (let x = 0; x < w; x += 6) { R(c, x, 10, 2, h, '#8e9c8a'); R(c, x + 2, 10, 1, h, '#a2b09e'); R(c, x + 4, 10, 1, h, '#66745f'); }
    R(c, 0, 4, w, 7, '#6a7866'); R(c, 0, 4, w, 2, '#94a290');
    for (let x = 0; x < w; x += 240) { R(c, x, 0, 8, h, '#5e6a5a'); R(c, x + 1, 0, 2, h, '#7e8a7a'); }
    for (let i = 0; i < 9; i++) { // shrubs: lilly pilly / agapanthus clumps
      const x = r() * w, y = 70 + r() * 30, s = 0.8 + r() * 0.7;
      for (let k = 0; k < 8; k++) ell(c, x - 30 * s + k * 8 * s, y - (k % 3) * 8 * s, 14 * s, 12 * s, ['#3e7a3a', '#4a8a42', '#367034'][k % 3]);
      for (let k = 0; k < 6; k++) P(c, x - 20 + r() * 40, y - 14 + r() * 16, '#6aa65a');
      if (r() < 0.4) for (let k = 0; k < 4; k++) ell(c, x - 12 + k * 8, y - 24 - r() * 8, 3, 3, '#f0e6f6');
      for (let k = 0; k < 6; k++) ell(c, x - 26 * s + k * 10 * s, y + 14 + (k % 2) * 4, 13 * s, 14 * s, ['#2f5a2c', '#376632'][k % 2]);
    }
  });
}

// ---------- live grass ----------
// sway: wind (shared with atmospherics) + per-blade phase; push: bend away from the hero within ~22px
// Blades are cached sprites keyed by (style, height, tip offset, colour). Each is a tapered, shaded blade drawn along a
// curved path: dark root, lit left edge (the key light is upper-left), shaded right edge, bright tip.
//   style 0 = fine hair, 1 = lawn blade, 2 = broad blade, 3 = seed stalk, 4 = dry straw blade
const BLADE_CACHE = new Map(), RAMPS = {};
let BLADE_BUDGET = 40;   // sprites any one frame may build before it borrows a close-enough cached bend instead (reset each frame by the scene)
function grassRamp(col) { return RAMPS[col] || (RAMPS[col] = { dk: shade(col, 0.58), md: col, lt: shade(col, 1.3), tip: shade(col, 1.6) }); }
let _scr = null;
function bladeScratch() { if (!_scr) { const cv = document.createElement('canvas'); cv.width = 96; cv.height = 192; _scr = { cv, g: cv.getContext('2d', { willReadFrequently: true }) }; } return _scr; }
const PACK = {};   // '#rrggbb' -> packed little-endian RGBA word
function packCol(hex) { return PACK[hex] || (PACK[hex] = (() => { const [r, g, b] = hexRGB(hex); return ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0; })()); }
function bladeSprite(h, dx, col, hi, st) {
  const key = st + '|' + h + '|' + dx + '|' + col + '|' + (hi || ''), hit = BLADE_CACHE.get(key); if (hit) return hit;
  const R4 = grassRamp(col), wmax = st === 2 ? 4 : st === 1 ? 3 : 2, pad = wmax + (st === 3 ? 4 : 1);
  const xmin = Math.min(0, dx) - pad, xmax = Math.max(0, dx) + pad, sw = xmax - xmin + 1, sh = h + 4, ox = -xmin, oy = h + 2;
  const al = atlasAlloc(sw, sh), SC = bladeScratch(), img = SC.g.createImageData(sw, sh), buf = new Uint32Array(img.data.buffer);   // pixels go into a buffer, then one copy: no per-pixel canvas calls, and the atlas never takes a readback
  const cxc = 2 * Math.round(dx * 0.45) - dx / 2, steps = Math.max(6, h * 2);
  const pix = (x, y, c) => { if (x >= 0 && y >= 0 && x < sw && y < sh) buf[y * sw + x] = packCol(c); };
  for (let i = 0; i <= steps; i++) {
    const t = i / steps, cx = Math.round(2 * (1 - t) * t * cxc + t * t * dx) + ox, y = Math.round(oy - t * h);
    if (st === 3) { pix(cx, y, t < 0.2 ? R4.dk : t < 0.75 ? R4.md : '#b8a860'); continue; }   // seed stalk: green stem turning straw
    let w = st === 0 ? 1 : st === 2 ? (t < 0.3 ? 4 : t < 0.62 ? 3 : t < 0.86 ? 2 : 1) : (h < 14 ? (t < 0.5 ? 2 : 1) : (t < 0.42 ? 3 : t < 0.8 ? 2 : 1));
    const x0 = cx - (w >> 1);
    for (let k = 0; k < w; k++) {
      let c = t < 0.12 ? R4.dk : w === 1 ? (t > 0.9 ? R4.tip : R4.md) : k === 0 ? R4.lt : k === w - 1 ? R4.dk : R4.md;
      if (st === 2 && w >= 3 && k === 1 && t > 0.18 && t < 0.8) c = R4.lt;                // midrib catches the light
      if (t > 0.94 && !(w > 1 && k === w - 1)) c = R4.tip;
      pix(x0 + k, y, c);
    }
  }
  if (st === 3) { const tx = Math.round(dx) + ox, ty = oy - h; for (const [a, b, c] of [[0, 0, '#e0d490'], [-1, 1, '#c8b868'], [1, 1, '#d8c878'], [0, 2, '#c8b868'], [-1, 3, '#a89848'], [1, 3, '#b8a858'], [0, -1, '#f0e8b0']]) pix(tx + a, ty + b, c); }
  else if (hi) pix(Math.round(dx) + ox, oy - h, hi);
  SC.g.putImageData(img, 0, 0); al.g.drawImage(SC.cv, 0, 0, sw, sh, al.x, al.y, sw, sh);
  // the 1px outline pass of bake() is not used here: blades are drawn without outlines, as before
  const o = { cv: al.cv, sx: al.x, sy: al.y, sw, sh, ox, oy }; BLADE_CACHE.set(key, o); return o;
}
// All blade sprites live in a few shared 1024x1024 atlas pages (shelf-packed) instead of one canvas each: creating a sprite is then
// just some pixels drawn, with no canvas allocation, and the memory is bounded (4 pages = 16MB). When full, everything restarts.
const ATLAS = { pages: [], cur: -1, x: 0, y: 0, rowH: 0 };
function atlasNewPage() {
  if (ATLAS.pages.length >= 8) { ATLAS.cur = 0; for (const p of ATLAS.pages) p.g.clearRect(0, 0, 1024, 1024); BLADE_CACHE.clear(); }
  else { const cv = document.createElement('canvas'); cv.width = cv.height = 1024; ATLAS.pages.push({ cv, g: cv.getContext('2d') }); ATLAS.cur = ATLAS.pages.length - 1; }
  ATLAS.x = ATLAS.y = ATLAS.rowH = 0;
}
function atlasAlloc(w, h) {
  if (ATLAS.cur < 0) atlasNewPage();
  if (ATLAS.x + w > 1024) { ATLAS.x = 0; ATLAS.y += ATLAS.rowH + 1; ATLAS.rowH = 0; }
  if (ATLAS.y + h > 1024) { atlasNewPage(); }
  const pg = ATLAS.pages[ATLAS.cur], r = { cv: pg.cv, g: pg.g, x: ATLAS.x, y: ATLAS.y }; ATLAS.x += w + 1; ATLAS.rowH = Math.max(ATLAS.rowH, h); return r;
}
// tufts: grass grows in clumps, tall in the middle and shorter at the edges, fanning outward, with the odd bare patch
function clump(wx, size) {
  const id = Math.floor(wx / size), pos = (wx - id * size) / size, ch = hash(id * 31 + 7);
  return { hm: (0.62 + ch * 0.7) * (1 - 0.5 * Math.pow(Math.abs(pos * 2 - 1), 1.4)), lb: (pos - 0.5) * 9 + (ch - 0.5) * 6, gap: ch < 0.1 };
}
function blade(c, x, y, h, lean, col, hi, t, wx, push, fine) {
  const w = ATM.windAt(wx, t), sway = Math.sin(t / 37 + wx * 0.11) * (1 + w * 0.08) + w * 0.15, hs = hash(wx * 5 + 1), hd = hash(wx * 9 + 3);
  let st = h < 16 ? 1 : hs < 0.2 ? 0 : hs > 0.8 && h > 22 ? 2 : 1;
  if (h > 30 && hd > 0.975) st = 3; else if (hd > 0.94 && h > 12) { st = 4; col = '#a6a052'; }   // a seed stalk or a dry straw blade
  // quantise so the sprite set stays small: tall blades use coarser heights and bend in 2px steps
  const q = h < 16 ? 2 : h < 32 ? 4 : 8, hh = Math.max(4, (Math.round(h / q) * q) | 0);
  let dx = clamp(Math.round(lean + sway * hh / 18 + push * hh / 14), -14, 14); if (hh > 24 && !fine) dx = (dx >> 1) << 1;   // fine = foreground blades: 1px steps, so nothing visibly pops
  const sty = st === 4 ? 1 : st; let s = BLADE_CACHE.get(sty + '|' + hh + '|' + dx + '|' + col + '|' + (hi || ''));
  if (!s) {                                                    // not built yet: build, unless this frame already built a lot, then borrow a neighbour bend
    if (BLADE_BUDGET > 0) { BLADE_BUDGET--; s = bladeSprite(hh, dx, col, hi, sty); }
    else for (const d of [1, -1, 2, -2, 3, -3]) { s = BLADE_CACHE.get(sty + '|' + hh + '|' + (dx + d) + '|' + col + '|' + (hi || '')); if (s) break; }
    if (!s) s = bladeSprite(hh, dx, col, hi, sty);
  }
  c.drawImage(s.cv, s.sx, s.sy, s.sw, s.sh, Math.round(x) - s.ox, Math.round(y) - s.oy, s.sw, s.sh);
}
// Blades under the hero bend away and spring back: each column keeps its own eased value, so a walking hero never makes a blade
// snap 2px in one frame (that read as jitter in step with the sprite).
const PUSHED = new Map();
function grassPush(S, wx, y) {
  const p = S && S.player, cur = PUSHED.get(wx) || 0; let target = 0;
  if (p && !p.dead) { const d = wx - p.x, dy = Math.abs(y - p.y); if (Math.abs(d) <= 22 && dy <= 30) target = clamp(d / 12, -1, 1) * (1 - Math.abs(d) / 22) * 4.2; }
  const v = cur + (target - cur) * 0.2;
  if (Math.abs(v) < 0.04 && target === 0) { if (cur) PUSHED.delete(wx); return 0; }
  if (PUSHED.size > 600) PUSHED.clear();
  PUSHED.set(wx, v); return v;
}
function drawLawnLevel(c, L, cam, t) {
  const cx = Math.round(cam.x), cy = Math.round(cam.y);
  if (LY.sky) Sky.draw(c, { x: cx, y: cy }, t); else R(c, 0, 0, W, H, '#202028');
  const tile = (img, f, y, fy) => {
    const off = Math.round(((cx * f) % img.width + img.width) % img.width), yy = Math.round(y - cy * (fy === undefined ? f : fy));
    for (let x = -off; x < W; x += img.width) c.drawImage(img, x, yy);
  };
  if (LY.far) { bigTile(c, BG2.far, cx, cy, 0.1, 0.08, 62, 3.2, 1.6); Post.haze(c, 50 - cy * 0.08, 150 - cy * 0.08, 0.34); }
  Light.shafts(c, 'lawn', { x: cx, y: cy }, t);   // sun shafts live in the background, behind the fence and everything nearer
  if (LY.mid) { bigTile(c, BG2.fence, cx, cy, 0.32, 0.25, 150, 2.4, 0.8); Post.haze(c, 96 - cy * 0.25, 170 - cy * 0.25, 0.12); }
  if (!LY.lawn) return;
  // back lawn: soft band + two rows of live blades at parallax 0.6 and 0.8
  const by = Math.round(118 - cy * 0.7);
  R(c, 0, by, W, H, '#5a9a3e');
  // mowing stripes (alternate light/dark passes), shadow along the fence base
  { const off = cx * 0.7; for (let sx = -60 - (off % 60); sx < W + 60; sx += 60) if (((Math.floor((sx + off) / 60)) & 1) === 0) poly(c, [sx, by, sx + 30, by, sx + 44, by + 40, sx + 14, by + 40], '#64a646'); }
  R(c, 0, by, W, 3, '#3e7a2e'); for (let x = 0; x < W; x += 2) if (hash(x + (cx >> 1)) > 0.5) P(c, x, by + 3, '#3e7a2e');
  for (let y = by + 4; y < by + 10; y += 2) for (let x = (y >> 1) % 4; x < W; x += 4) P(c, x, y, '#4e8e38');
  // The three back rows barely move relative to each other, so each is drawn into a wide strip that is re-rendered only every
  // 4th frame (staggered) or when it has scrolled 64px, and otherwise just blitted at the right offset. ~4x cheaper than live blades.
  const ROWS = [[0.6, 8, 3, ['#6aae52', '#78ba5c', '#5ea448']], [0.7, 21, 3, ['#5ca642', '#6cb44c', '#4e9a38']], [0.8, 34, 4, ['#4e9a36', '#5eaa42', '#428a30']]];
  const SW = W + 192, SH = 150, BASE = 130;
  for (let ri = 0; ri < 3; ri++) {
    const [f, ro, n, cols] = ROWS[ri], off = cx * f, org = Math.floor(off / 64) * 64 - 32;
    const st = BG2.rows[ri] || (BG2.rows[ri] = { cv: makeTile(SW, SH, () => {}), org: NaN, t: -9 });
    if (st.org !== org || (((t + ri) & 3) === 0 && st.t !== t)) {
      const sc = st.cv.getContext('2d'); sc.clearRect(0, 0, SW, SH); st.org = org; st.t = t;
      for (let wx = Math.ceil(org / n) * n; wx < org + SW + 4; wx += n) {
        const sx = wx - org, hsh = hash(wx * 3 + f * 100);
        if (hsh > 0.955) { // wildflowers & clover heads on thin stems, nodding in the wind
          const fy = BASE, fh = 10 + hsh * 40 * f, fx = sx + Math.round(Math.sin(t / 37 + wx * 0.11) * 1.5 + ATM.windAt(wx, t) * 0.07 * fh / 20), kind = (hsh * 1000 | 0) % 3;
          line(sc, sx, fy, fx, fy - fh, '#3e7a2e');
          if (kind === 0) { R(sc, fx - 2, fy - fh - 2, 5, 5, '#f4f0e0'); R(sc, fx - 1, fy - fh - 1, 3, 3, '#f0c020'); P(sc, fx, fy - fh - 3, '#fff'); P(sc, fx, fy - fh + 3, '#fff'); }   // daisy
          else if (kind === 1) { R(sc, fx - 2, fy - fh - 2, 5, 4, '#e8e0f8'); R(sc, fx - 1, fy - fh - 3, 3, 1, '#c8b8f0'); P(sc, fx, fy - fh + 2, '#b8a8e0'); }                         // clover head
          else { R(sc, fx - 1, fy - fh - 1, 3, 3, '#f8d820'); P(sc, fx - 2, fy - fh, '#e8b810'); P(sc, fx + 2, fy - fh, '#e8b810'); P(sc, fx, fy - fh - 2, '#e8b810'); P(sc, fx, fy - fh + 2, '#e8b810'); }   // dandelion
        }
        const cl = clump(wx, f > 0.7 ? 26 : 16); if (cl.gap) continue;
        blade(sc, sx, BASE, ((f > 0.7 ? 34 : 22) + hsh * 56 * f) * cl.hm, (hsh - 0.5) * 5 + cl.lb, cols[(hsh * cols.length) | 0], hsh > 0.93 ? '#d8f080' : null, t, wx, 0);
      }
    }
    c.drawImage(st.cv, Math.round(org - off), Math.round(by + ro - cy * (f - 0.6) * 0.6) - BASE);
  }
  { // the darker ground wash starts with a dithered fade, not a hard edge
    const wy = Math.round(by + 34 - cy * 0.12);
    if (!BG2.dith) BG2.dith = makeTile(W, 8, cc => { for (let k = 0; k < 8; k++) { const n = [0, 1, 1, 2, 2, 3, 3, 4][k]; for (let x = 0; x < W; x++) if ((x + k * 2) % 4 < n) P(cc, x, k, '#3f8030'); } });
    c.drawImage(BG2.dith, 0, wy - 8);
    R(c, 0, wy, W, H, '#3f8030');
  }
  // drains (hose nozzles) on the play plane
  for (const d of L.drains) drawNozzle(c, d, cx, cy, t);
  if (L.outlet) drawNozzle(c, L.outlet, cx, cy, t);
}
// ground: turf line with live blades, topsoil with roots/pebbles/worm burrows, mud in the gaps
function drawLawnFloor(c, L, cam, t, S) {
  const cx = Math.round(cam.x), cy = Math.round(cam.y);
  for (let sx = 0; sx < W; sx += 2) {
    const wx = sx + cx, g = groundAt(L, wx);
    if (isNaN(g)) { // sodden mud gap
      const y = GY - cy + 6, wob = Math.round(Math.sin((wx + t * 0.6) / 9) * 1.2);
      R(c, sx, y + wob, 2, H, '#4a3420'); R(c, sx, y + wob, 2, 2, '#6a4c2e');
      if (hash(wx >> 1) > 0.9) R(c, sx, y + 6 + ((hash(wx) * 30) | 0), 2, 2, '#38261a');
      if (((wx + (t >> 3)) % 97) === 0) { ell(c, sx, y + wob - 1, 2, 1.5, '#7a5a38'); P(c, sx - 1, y + wob - 2, '#a08060'); }
      continue;
    }
    const y = Math.round(g - cy), h1 = hash(wx >> 1), h2 = hash((wx >> 1) + 777);
    R(c, sx, y, 2, 3, '#4e9a34'); R(c, sx, y + 3, 2, 2, '#3a7a2a');                 // turf mat
    R(c, sx, y + 5, 2, 10, '#7a5636'); R(c, sx, y + 15, 2, H, '#5e4028');           // topsoil -> subsoil
    if (h1 < 0.2) R(c, sx, y + 7 + ((h1 * 50) | 0), 2, 1, '#9a7450');                // sand grain
    if (h1 > 0.82) R(c, sx, y + 17 + ((h1 * 400) | 0) % 18, 2, 2, h2 > 0.5 ? '#8a8478' : '#6a6458'); // pebble
    if (h2 < 0.12) for (let k = 0; k < 6; k++) P(c, sx + (k % 2), y + 5 + k * 2, '#c8b49a'); // root hair
    if (((wx / 2) | 0) % 140 === 0) { ell(c, sx + 6, y + 24, 6, 2.5, '#3a2618'); }   // worm burrow
  }
  // turf blades along the surface (bend away from the hero)
  for (let sx = -2 - (cx % 3); sx < W + 2; sx += 3) {
    const wx = sx + cx, g = groundAt(L, wx); if (isNaN(g)) continue;
    const hsh = hash(wx * 7), y = Math.round(g - cy) + 1;
    const cl = clump(wx, 15); if (cl.gap && hsh < 0.7) continue;
    blade(c, sx, y, (8 + hsh * 16) * Math.max(0.55, cl.hm), (hsh - 0.5) * 3 + cl.lb * 0.4, hsh > 0.5 ? '#5aa83c' : '#4a9632', hsh > 0.96 ? '#e8f8a0' : null, t, wx, grassPush(S, wx, g));
  }
  // mud gap edges
  for (const d of L.grates) {
    const x0 = d.x0 - cx, x1 = d.x1 - cx, y = GY - cy;
    if (x1 < 0 || x0 > W) continue;
    R(c, x0, y + 4, 3, 8, '#3a2618'); R(c, x1 - 3, y + 4, 3, 8, '#3a2618');
  }
}
// foreground: tall blades and clover in front of the action (parallax 1.35)
function drawLawnFore(c, cam, t) {
  if (!LY.fore) return;
  const f = 1.35, off = cam.x * f, base = Math.round(H + 4 - cam.y * 0.2);
  for (let sx = -10 - (off % 7); sx < W + 10; sx += 7) {
    const wx = Math.round(sx + off), hsh = hash(wx * 13 + 5);
    if (hsh < 0.55) continue;
    const cl = clump(wx, 34); if (cl.gap) continue;
    const h = (18 + hsh * 40) * Math.max(0.6, cl.hm);
    blade(c, sx, base, h, (hsh - 0.7) * 12 + cl.lb * 1.3, hsh > 0.8 ? '#24561c' : '#2e6422', null, t, wx, 0, true);
  }
}
// hose nozzle in place of a kerb drain: green hose coil end + brass fitting, glows when you can enter
function drawNozzle(c, d, cx, cy, t) {
  const x = Math.round(d.x - cx), y = Math.round(d.y - cy);
  if (x < -60 || x > W + 60) return;
  for (let k = 0; k < 40; k += 2) { const yy = y - 9 + Math.round(Math.sin(k / 12) * 2); R(c, x - 60 + k, yy, 2, 18, '#2f8a3a'); R(c, x - 60 + k, yy + 2, 2, 3, '#5ec266'); R(c, x - 60 + k, yy + 14, 2, 3, '#1e5e28'); }
  R(c, x - 20, y - 12, 14, 24, '#c8a040'); R(c, x - 20, y - 12, 14, 3, '#f0d070'); R(c, x - 20, y + 9, 14, 3, '#8a6a20');
  for (let k = 0; k < 3; k++) R(c, x - 18 + k * 5, y - 12, 1, 24, '#a07c2c');
  ell(c, x - 4, y, 7, 12, '#a08030'); ell(c, x - 3, y, 5, 9, '#1a1410'); ell(c, x - 2, y + 1, 3, 6, '#2a3a2e');
  if (d.near) { c.globalAlpha = 0.3 + 0.2 * Math.sin(t / 6); ell(c, x - 3, y, 8, 12, '#ffffa0'); c.globalAlpha = 1; text(c, 'UP', x - 3, y - 28, '#ffe040', 8, 'c'); }
  if (!d.outletOnly && (t >> 4) % 6 === 0) P(c, x + 4, y + 8, '#a8dcff');
}

// ---------- zone 2 play objects ----------
function drawLawnSolid(c, s, x, y, t, cy, L) {
  const w = s.w, h = s.h;
  if (s.z2 === 'clover') { // trifoliate clover pad on a stem; dips when stood on
    const sag = Math.round(s.sag || 0), g0 = L ? groundAt(L, s.x + w / 2) : GY, gy = (g0 === g0 ? g0 : GY + 8) - cy;
    line(c, x + w / 2, y + 3 + sag, x + w / 2 + Math.sin(t / 40 + s.x) * 1.5 + ATM.windAt(s.x, t) * 0.05, gy, '#4a8a2c', 2);
    for (let k = 0; k < 3; k++) {
      const lx = x + w * (0.2 + k * 0.3), ly = y + 2 + sag + (k === 1 ? -1 : 1);
      sh(c, lx, ly, w * 0.19, 3.4, (k - 1) * 0.25, '#4caa3a');
      line(c, lx - w * 0.08, ly - 1, lx + w * 0.08, ly - 1, '#c8ecb0');      // pale chevron mark
      P(c, Math.round(lx), ly + 1, '#2e7a24');
    }
    if (s.dew) { const q = s.squash > 0 ? s.squash : 0; ell(c, x + w / 2, y - 3 + sag + q / 3, 5 + q / 3, 4 - q / 3, '#9fd4f4'); ell(c, x + w / 2, y - 3 + sag + q / 3, 3.5 + q / 3, 2.6 - q / 4, '#c8ecff'); P(c, x + w / 2 - 2, y - 5 + sag, '#ffffff'); }
    return true;
  }
  if (s.z2 === 'turf') { // floating lawn shelf: grassy top, soil body, hanging roots (hub lanes)
    const th = 12 + (s.deep || 0);
    R(c, x, y + 1, w, th, '#6a4a2e'); R(c, x, y + 1, w, 2, '#4e9a34'); R(c, x, y - 1, w, 2, '#5aae3e');
    for (let k = 0; k < w; k += 2) {
      const hh = hash(s.x + k);
      if (hh > 0.62) P(c, x + k, y + 4 + ((hh * 50) | 0) % (th - 4), hh > 0.85 ? '#8a6a44' : '#54381f');
      if (hh < 0.12) R(c, x + k, y + th + 1, 1, 2 + ((hh * 90) | 0) % 5, '#7a5a38');       // dangling root
      if (hh > 0.3 && hh < 0.4) P(c, x + k, y + th, '#4a3018');
    }
    for (let k = 0; k < w; k += 3) { const hh = hash(s.x * 3 + k); blade(c, x + k, y + 1, 5 + hh * 9, (hh - 0.5) * 3, hh > 0.5 ? '#5aa83c' : '#4a9632', hh > 0.94 ? '#f4f0a0' : null, t, s.x + k, grassPush(null, s.x + k, 0)); }
    return true;
  }
  if (s.z2 === 'hose') { // 18mm green garden hose lying on the lawn
    const gy = y + 18;
    for (let k = 0; k < w; k += 2) { const yy = y + Math.round(Math.sin((s.x + k) / 60) * 1.5); R(c, x + k, yy, 2, gy - yy, '#2f8a3a'); R(c, x + k, yy + 1, 2, 3, '#62c46a'); R(c, x + k, gy - 4, 2, 3, '#1e5e28'); if ((s.x + k) % 40 < 2) R(c, x + k, yy, 2, gy - yy, '#287a32'); }
    return true;
  }
  if (s.z2 === 'paver') { // concrete stepping stone set into the lawn
    R(c, x, y, w, h + 6, '#a8a49a'); R(c, x, y, w, 2, '#d0ccc2'); R(c, x, y + h + 2, w, 4, '#6a665c');
    for (let k = 0; k < w; k += 3) { const hh = hash(s.x + k); if (hh > 0.7) P(c, x + k, y + 3 + ((hh * 40) | 0) % (h), '#8a867c'); if (hh < 0.1) P(c, x + k, y + 4, '#c0bcb2'); }
    for (let k = 4; k < w; k += 14) blade(c, x + k - 2, y + 1, 3, -1, '#5aa83c', null, t, s.x + k, 0);
    return true;
  }
  if (s.z2 === 'bowl') { // stainless dog bowl, water inside
    R(c, x, y + 4, w, h - 4, '#a8b0b8'); R(c, x + 4, y + 8, w - 8, h - 14, '#c8d0d8'); R(c, x, y, w, 5, '#e0e6ec'); R(c, x, y + 4, w, 1, '#7a828a');
    for (let k = 10; k < w - 10; k += 24) R(c, x + k, y + 10, 6, h - 18, '#dde4ea');
    R(c, x + 8, y + 2, w - 16, 3, '#6aa8d8'); if ((t >> 4) % 2) R(c, x + 30 + ((t >> 3) % 60), y + 2, 6, 1, '#d8f0ff');
    return true;
  }
  if (s.z2 === 'kibble') { // dog biscuits
    for (let k = 0; k < Math.ceil(h / 12); k++) for (let q = 0; q < Math.ceil(w / 14); q++) { const kx = x + q * 13 + (k % 2) * 5, ky = y + h - 12 - k * 11; sh(c, kx + 7, ky + 6, 7, 6, 0.3, '#9a5a2a'); P(c, kx + 4, ky + 3, '#c88a50'); P(c, kx + 9, ky + 8, '#6a3a1a'); }
    return true;
  }
  if (s.z2 === 'gnome') { // garden gnome piece: boot / belly / shoulders+beard / hat brim
    const p = s.part;
    if (p === 'boot') { R(c, x, y + 4, w, h - 4, '#3a2a1e'); R(c, x, y + 4, w, 3, '#5a4030'); R(c, x + w - 18, y, 18, 6, '#3a2a1e'); }
    else if (p === 'belly') { R(c, x, y, w, h, '#2a5ab8'); R(c, x, y, w, 4, '#4a7ad8'); R(c, x, y + h / 2 - 2, w, 5, '#5a3a1a'); R(c, x + w / 2 - 3, y + h / 2 - 3, 6, 7, '#f0c040'); }
    else { R(c, x, y, w, h, '#d03a2a'); R(c, x + 10, y + 6, w - 20, h - 6, '#f0f0ea'); for (let k = 0; k < w - 20; k += 4) R(c, x + 12 + k, y + 10, 1, h - 12, '#d0d0c8'); ell(c, x + w / 2, y + 8, 6, 5, '#f0b090'); }
    R(c, x, y, w, 1, '#ffffff'); c.globalAlpha = 0.25; R(c, x + w - 4, y, 4, h, '#000'); c.globalAlpha = 1;
    return true;
  }
  return false;
}

// mud (sunken, sodden) and snail slime strips on the floor
function drawLawnStrips(c, L, cam, t) {
  const cx = Math.round(cam.x), cy = Math.round(cam.y);
  for (const m of L.muds || []) {
    if (m.x1 - cx < 0 || m.x0 - cx > W) continue;
    for (let x = m.x0; x < m.x1; x += 2) {
      const g = groundAt(L, x); if (isNaN(g)) continue;
      const sx = x - cx, y = Math.round(g - cy), wob = Math.round(Math.sin((x + t * 0.5) / 11));
      R(c, sx, y - 2 + wob, 2, 20, '#5a3e24'); R(c, sx, y - 2 + wob, 2, 1, '#7e5a36');
      if (hash(x) > 0.93) R(c, sx, y + 2 + ((hash(x * 3) * 8) | 0), 2, 1, '#3e2a18');
      if (((x + (t >> 2)) % 131) === 0) { ell(c, sx, y - 3 + wob, 2.5, 2, '#7a5634'); P(c, sx - 1, y - 4 + wob, '#b08a60'); }
    }
  }
  for (const m of L.slime || []) {
    if (m.x1 - cx < 0 || m.x0 - cx > W) continue;
    for (let x = m.x0; x < m.x1; x += 2) {
      const g = groundAt(L, x); if (isNaN(g)) continue;
      const sx = x - cx, y = Math.round(g - cy);
      c.globalAlpha = 0.75; R(c, sx, y - 1, 2, 2, '#d8e4ec'); c.globalAlpha = 1;
      const k = (x * 3 + (t >> 1)) % 60;
      if (k < 2) P(c, sx, y - 1, ['#ff9ad8', '#9adcff', '#ffffff'][(x >> 3) % 3]);
    }
  }
}
// pop-up sprinkler: head flush with lawn, warning burble, then a water column that carries you up
function sprinklerOn(s, t) { return ((t + s.phase) % s.period) < s.on; }
function drawSprinkler(c, s, cam, t) {
  const x = Math.round(s.x - cam.x), y = Math.round(s.y - cam.y);
  if (x < -30 || x > W + 30) return;
  const ph = (t + s.phase) % s.period, on = ph < s.on, warn = ph > s.period - 40;
  const up = on ? 6 : 0;
  R(c, x - 6, y - 3 - up, 12, 4 + up, '#2a2a30'); R(c, x - 6, y - 3 - up, 12, 1, '#5a5a66'); R(c, x - 2, y - 5 - up, 4, 2, '#8a8a96');
  if (warn && (t >> 2) % 2) { P(c, x - 2, y - 7, '#c8ecff'); P(c, x + 2, y - 8, '#ffffff'); }
  if (on) {
    const k = Math.min(1, ph / 10), top = y - 6 - s.jet * k;
    const lean = ATM.windAt(s.x, t) * 0.1, jh = y - 6 - top, shiftAt = f => Math.round(lean * f * f);   // the jet leans downwind, more at the top
    for (let k = 0; k < 3; k++) { const y0 = y - 6 - jh * (k + 1) / 3, sh = shiftAt((k + 1) / 3);
      c.globalAlpha = 0.45; R(c, x - 4 + sh, Math.round(y0), 8, Math.ceil(jh / 3) + 1, '#8ccaf4'); c.globalAlpha = 0.8; R(c, x - 1 + sh, Math.round(y0), 2, Math.ceil(jh / 3) + 1, '#e8f8ff'); c.globalAlpha = 1; }
    for (let i = 0; i < 6; i++) { const yy = top + ((t * 3 + i * 23) % Math.max(1, jh)); P(c, x - 3 + (i % 3) * 3 + shiftAt(1 - (yy - top) / Math.max(1, jh)), Math.round(yy), '#ffffff'); }
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI + Math.sin(t / 7 + i) * 0.2; P(c, Math.round(x + shiftAt(1) + Math.cos(a) * 9 * (1 + (t + i * 5) % 9 / 9) + lean * 0.4 * ((t + i * 5) % 9) / 9), Math.round(top - Math.sin(a) * 6 + ((t + i * 5) % 9)), '#c8ecff'); }
  }
}

// Draws the lawn layers off-screen at a series of camera positions ahead of the hero, with an unlimited sprite budget, so the blade
// sprites already exist when the camera gets there. Called a few dozen times in a level's first 150 frames.
let _warm = null;
function warmGrass(S) {
  if (!_warm) { const cv = document.createElement('canvas'); cv.width = W; cv.height = H; _warm = cv.getContext('2d'); }
  const step = (S.t / 3) | 0, cx = clamp(S.cam.x + step * 70 - 140, 0, Math.max(0, S.L.len - W)), cam = { x: cx, y: S.cam.y };
  const old = BLADE_BUDGET; BLADE_BUDGET = 1e9;
  for (const ph of [0, 11, 23]) { drawLawnLevel(_warm, S.L, cam, S.t + ph); drawLawnFloor(_warm, S.L, cam, S.t + ph, S); drawLawnFore(_warm, cam, S.t + ph); }
  BLADE_BUDGET = old;
}
