'use strict';
// ===== World: level data, collision queries, Gutter Street renderer =====
const GY = 190;      // nominal gutter floor
const KTOP = 40;     // kerb top edge (world y): 150mm kerb face at 1px = 1mm

function groundAt(L, x) { x = Math.floor(x); if (x < 0 || x >= L.len) return x < 0 ? L.ground[0] : NaN; return L.ground[x]; }

// highest support surface under a foot span within [yTop, yBot]
function floorProbe(L, x, hw, yTop, yBot, ignoreOneWay) {
  let best = null, bs = null;
  for (const sx of [x - hw + 1, x, x + hw - 1]) {
    const g = groundAt(L, sx);
    if (!isNaN(g) && g >= yTop && g <= yBot && (best === null || g < best)) best = g;
  }
  for (const s of L.solids) {
    if (s.gone) continue;
    if (s.oneway && ignoreOneWay) continue;
    if (x + hw - 1 > s.x && x - hw + 1 < s.x + s.w && s.y >= yTop && s.y <= yBot && (best === null || s.y < best)) { best = s.y; bs = s; }
  }
  return best === null ? null : { y: best, s: bs };
}
// is a box blocked horizontally (solid walls or steep ground)?
function wallAt(L, x, y, hw, h, dir) {
  const fx = x + dir * hw;
  const g = groundAt(L, fx);
  if (!isNaN(g) && y > g + 7) return { x: dir > 0 ? Math.floor(fx) : Math.ceil(fx) };
  for (const s of L.solids) {
    if (s.oneway || s.gone) continue;
    if (x - hw < s.x + s.w && x + hw > s.x && y - h < s.y + s.h && y > s.y + 7) return { s };
  }
  if (L.walls) for (const w of L.walls) if (dir > 0 ? (x + hw > w && x < w) : (x - hw < w && x > w)) return { w };
  return null;
}
function ceilAt(L, x, y, hw, h) {
  for (const s of L.solids) {
    if (s.oneway || s.gone) continue;
    if (x - hw + 1 < s.x + s.w && x + hw - 1 > s.x && y - h < s.y + s.h && y - h > s.y + s.h - 10) return s;
  }
  return null;
}

// ---------- static background art for Gutter Street ----------
const BG = {};
function makeTile(w, h, fn) { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); fn(x, w, h); return c; }
function bakeGutterBG() {
  // sky
  BG.sky = makeTile(W, H, (c) => {
    const bands = ['#5fb4f0', '#6cbcf2', '#7ac4f2', '#88ccf4', '#98d4f4', '#a8dcf4', '#b8e2f2', '#c8e8f0', '#d8ecec'];
    for (let i = 0; i < bands.length; i++) { R(c, 0, i * 14, W, 14, bands[i]); if (i > 0) for (let x = (i % 2) * 2; x < W; x += 4) P(c, x, i * 14, bands[i - 1]); }
    R(c, 0, bands.length * 14, W, H, '#d8ecec');
  });
  // clouds
  BG.clouds = makeTile(800, 70, (c) => {
    const r = rng(7);
    for (let i = 0; i < 9; i++) {
      const x = r() * 760 + 20, y = 14 + r() * 36, s = 0.6 + r() * 0.8;
      ell(c, x, y + 4, 26 * s, 6 * s, '#cfe4f2');
      for (let k = 0; k < 4; k++) ell(c, x - 18 * s + k * 12 * s, y - (k % 2) * 4 * s, 11 * s, 8 * s, '#ffffff');
      ell(c, x, y + 5, 22 * s, 3 * s, '#e2eff8');
    }
  });
  // far suburb: giant houses, trees, power poles (parallax ~0.12)
  BG.far = makeTile(800, 110, (c, w, h) => {
    const r = rng(11);
    const hz = '#9fbad0', hz2 = '#8eaac4', roof = '#8a98b8';
    for (let i = 0; i < 6; i++) { const x = i * 140 + r() * 30; ell(c, x, 70, 50 + r() * 30, 34, '#97c0a8'); ell(c, x - 20, 56, 26, 26, '#a8ccb4'); }
    for (let i = 0; i < 4; i++) {
      const x = i * 200 + r() * 40, hw = 70 + r() * 30, hh = 40 + r() * 10, base = 104;
      R(c, x, base - hh, hw, hh, hz);
      poly(c, [x - 10, base - hh, x + hw / 2, base - hh - 30, x + hw + 10, base - hh], roof);
      for (let k = 0; k < 3; k++) R(c, x + 8 + k * (hw / 3), base - hh + 10, 12, 12, '#c8dcea');
      R(c, x + hw / 2 - 6, base - 24, 12, 24, hz2);
    }
    for (let i = 0; i < 3; i++) { const x = 100 + i * 270; R(c, x, 0, 4, h, '#7a8aa0'); R(c, x - 14, 8, 32, 3, '#7a8aa0'); }
    for (let k = 0; k < 2; k++) for (let x = 0; x < w; x++) P(c, x, 10 + k * 6 + Math.round(Math.sin(x / w * TAU * 3) * 4 + 4), '#6a7890');
  });
  // mid: giant fence palings + letterbox + agapanthus (parallax ~0.35)
  BG.mid = makeTile(640, 120, (c, w, h) => {
    const r = rng(23);
    for (let x = 0; x < w; x += 26) {
      const top = 6 + (x / 26 % 2) * 3;
      poly(c, [x, top + 6, x + 11, top, x + 22, top + 6, x + 22, h, x, h], '#c9b495');
      R(c, x + 2, top + 8, 3, h, '#d8c6a8'); R(c, x + 18, top + 8, 2, h, '#b49e80');
      for (let g = 0; g < 4; g++) { const gx = x + 5 + g * 3.4; for (let y = top + 10; y < h; y++) if ((y + g * 7 + x) % 9 < 6) P(c, gx + Math.sin((y + x) / 11) * 0.8, y, '#b8a284'); }
      for (const ny of [33, 83]) { P(c, x + 6, ny, '#5a5048'); P(c, x + 16, ny, '#5a5048'); P(c, x + 6, ny + 1, '#8a8078'); }
      R(c, x + 21, top + 6, 1, h, '#8a7a62');
    }
    R(c, 0, 30, w, 6, '#a8927a'); R(c, 0, 80, w, 6, '#a8927a');
    for (let i = 0; i < 5; i++) {
      const x = r() * w; for (let k = 0; k < 9; k++) line(c, x, h, x - 30 + k * 7, 40 + r() * 30, '#5c9a4a', 3);
      ell(c, x, 34 + r() * 10, 9, 9, '#6a7ad8'); ell(c, x - 2, 32, 4, 4, '#94a2f0');
    }
    const lx = 400; R(c, lx, 40, 8, h, '#7a5a3a'); R(c, lx - 16, 20, 40, 26, '#c03a2a'); R(c, lx - 12, 28, 32, 3, '#401010'); R(c, lx - 16, 20, 40, 3, '#e05a40');
  });
  // near lawn atop kerb: tall grass blades (parallax ~0.8)
  BG.lawn = makeTile(512, 70, (c, w, h) => {
    const r = rng(5);
    R(c, 0, h - 10, w, 10, '#2f5e20');
    for (let i = 0; i < 160; i++) {
      const x = r() * w, hh = 16 + r() * 52, lean = (r() - 0.5) * 16, wd = 1.5 + r() * 2.5, back = i < 60;
      const col = back ? ['#3a7228', '#447e2e'][(r() * 2) | 0] : ['#4c9a34', '#5aae3c', '#3f8a2c', '#6cc048'][(r() * 4) | 0];
      poly(c, [x - wd, h, x + wd, h, x + lean, h - hh], col);
      poly(c, [x - wd * 0.2, h, x + wd, h, x + lean, h - hh], shade(col, 0.72));            // shaded half of the blade
      line(c, x - wd * 0.4, h - 2, x + lean * 0.8, h - hh * 0.85, shade(col, 1.3));       // midrib highlight
    }
    for (let k = 0; k < 4; k++) { const x = 40 + r() * (w - 80), y = h - 12 - r() * 14; for (let q = 0; q < 3; q++) { const a = q * TAU / 3 - 1.57; sh(c, x + Math.cos(a) * 3, y + Math.sin(a) * 3, 2.6, 2.4, a, '#5aa83a'); } P(c, x, y, '#2a5a1a'); }
    for (let k = 0; k < 2; k++) { const x = 100 + k * 260 + r() * 60; line(c, x, h, x + 3, h - 52, '#4a8a2a'); for (let q = 0; q < 12; q++) { const a = q / 12 * TAU; line(c, x + 3, h - 54, x + 3 + Math.cos(a) * 5, h - 54 + Math.sin(a) * 4, '#ffd23a'); } sh(c, x + 3, h - 54, 2.4, 2.2, 0, '#f0b020'); }
  });
  // kerb face tile (parallax 1): concrete seen at bug scale - aggregate, air pits, cracks, lichen
  BG.kerb = makeTile(320, GY + 8 - (KTOP - 8), (c, w, h) => {
    const r = rng(31);
    // smooth tiling value noise for blotchy cement
    const N = 16, grid = []; for (let k = 0; k < N * N; k++) grid.push(r());
    const vn = (x, y, sc) => { const gx = x / sc, gy = y / sc, x0 = Math.floor(gx), y0 = Math.floor(gy), fx = gx - x0, fy = gy - y0;
      const g = (a, b) => grid[((a % N + N) % N) + ((b % N + N) % N) * N], sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
      return lerp(lerp(g(x0, y0), g(x0 + 1, y0), sx), lerp(g(x0, y0 + 1), g(x0 + 1, y0 + 1), sx), sy); };
    const tones = ['#9c9888', '#aaa698', '#b6b2a6', '#c0bcb0', '#ccc8bd'];
    const sc = w / N * 2;
    for (let y = 15; y < h; y++) for (let x = 0; x < w; x++) {
      const t = (y - 15) / (h - 15);
      let v = 0.55 + (vn(x, y, sc) - 0.5) * 0.5 + (vn(x * 3 % w, y * 3, sc) - 0.5) * 0.22;
      v -= Math.max(0, t - 0.7) * 1.1;                       // darker damp splash zone at the base
      v += (BAYER4[(y & 3) * 4 + (x & 3)] / 16 - 0.47) * 0.18;
      c.fillStyle = tones[clamp(Math.floor(v * 5), 0, 4)]; c.fillRect(x, y, 1, 1);
    }
    // kerb top surface + rounded arris
    dshade(c, 0, 0, w, 15, '#d4d0c4', (u, v) => v < 0.5 ? 0.62 : 0.9 - (v - 0.5) * 0.9);
    R(c, 0, 14, w, 1, '#8e8a7e');
    // embedded aggregate: shaded pebbles part-exposed in the cement
    const stoneCols = ['#aca89a', '#b4aa94', '#a29e92', '#beb6a4', '#9a958a', '#c6bfae'];
    for (let k = 0; k < 120; k++) {
      const x = 4 + r() * (w - 8), y = 20 + r() * (h - 30), rx = 1 + r() * 2.4, ry = rx * (0.6 + r() * 0.4);
      c.globalAlpha = 0.25; ell(c, x + 1, y + ry * 0.7, rx, ry * 0.5, '#6a665a'); c.globalAlpha = 1; // seat shadow
      const sc = stoneCols[(r() * stoneCols.length) | 0];
      ell(c, x, y, rx, ry, shade(sc, 0.86)); ell(c, x - 0.5, y - 0.5, rx - 0.6, ry - 0.6, sc); P(c, x - rx * 0.4, y - ry * 0.4, shade(sc, 1.18));
    }
    // air voids: dark pits lit on their lower lip
    for (let k = 0; k < 70; k++) {
      const x = (r() * w) | 0, y = (18 + r() * (h - 24)) | 0, big = r() < 0.25;
      P(c, x, y, '#86826f'); if (big) { P(c, x + 1, y, '#7a7664'); P(c, x, y - 1, '#94907e'); P(c, x + 1, y + 1, '#e0ddd2'); }
      P(c, x, y + 1, '#d8d5ca');
    }
    // hairline cracks (random walk with a lit edge)
    for (let k = 0; k < 3; k++) {
      let x = r() * w, y = 18 + r() * 30;
      for (let n = 0; n < 60 + r() * 60 && y < h - 4; n++) { P(c, x, y, '#625e52'); P(c, x + 1, y, '#d6d3c8'); y += 1; x += (r() - 0.5) * 2.2; if (x < 1 || x > w - 2) break; }
    }
    // lichen rosettes (pale green-grey and orange)
    for (let k = 0; k < 9; k++) {
      const x = r() * w, y = 20 + r() * (h * 0.55), col = r() < 0.7 ? '#b8c49a' : '#e0a050', n = 4 + r() * 8;
      for (let q = 0; q < n; q++) { const a = r() * TAU, d = r() * 4; ell(c, x + Math.cos(a) * d, y + Math.sin(a) * d * 0.7, 1.4, 1.2, col); }
      P(c, x, y, shade(col, 0.7));
    }
    // rain/grime streaks from the top edge
    for (let i = 0; i < 16; i++) { const x = r() * w, len = 20 + r() * 70, col = r() < 0.5 ? '#8a8474' : '#9a9282'; for (let y = 0; y < len; y++) if (r() < 0.8) P(c, x + Math.sin(y / 6) * 0.8, 16 + y, col); }
    // dirt splash and moss at the base
    for (let i = 0; i < 220; i++) { const x = r() * w, y = h - 2 - Math.pow(r(), 2) * 34; P(c, x, y, ['#6a5a42', '#5a4c38', '#7a6a50'][(r() * 3) | 0]); }
    for (let k = 0; k < 6; k++) { const x = r() * w; for (let q = 0; q < 26; q++) { const xx = x + (r() - 0.5) * 18, yy = h - 1 - r() * 8 * (1 - Math.abs(xx - x) / 9); P(c, xx, yy, ['#4a7a2a', '#5e9434', '#3a6420'][(r() * 3) | 0]); } }
    // expansion joint (sawn cut)
    R(c, 0, 0, 1, h, '#6e6a5e'); R(c, 1, 0, 1, h, '#e4e1d8');
  });
  // foreground silhouettes (parallax 1.4)
  BG.fore = makeTile(900, 60, (c, w, h) => {
    const r = rng(77);
    for (let i = 0; i < 5; i++) {
      const x = 60 + i * 180 + r() * 60;
      if (r() < 0.5) { poly(c, [x - 40, h, x + 30, h - 34 - r() * 10, x + 46, h - 28, x + 10, h], '#3a2a1c'); line(c, x - 30, h - 2, x + 38, h - 30, '#24180e', 2); }
      else for (let k = 0; k < 6; k++) poly(c, [x + k * 6 - 3, h, x + k * 6 + 3, h, x + k * 5 - 10 + r() * 20, h - 28 - r() * 26], '#22381a');
    }
  });
}

// ---------- level object drawing ----------
// ---- litter art: baked once per size, dithered 4-tone shading, 1px outline ----
const SOLID_CACHE = {};
// shade a rect with a brightness profile v(u, w) in 0..1, Bayer-dithered between tones
function dshade(c, x0, y0, w, h, base, prof, mask) {
  const tones = [shade(base, 0.45), shade(base, 0.7), base, shade(base, 1.3), shade(base, 1.7)];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (mask && !mask(x, y)) continue;
    const v = prof(x / w, y / h) + (BAYER4[((y0 + y) & 3) * 4 + ((x0 + x) & 3)] / 16 - 0.47) * 0.22;
    c.fillStyle = tones[clamp(Math.floor(v * 5), 0, 4)];
    c.fillRect(x0 + x, y0 + y, 1, 1);
  }
}
const CYL = (u, v) => 0.25 + 0.75 * Math.pow(Math.sin(clamp(v * 1.08, 0, 1) * Math.PI * 0.92 + 0.2), 1.4) - (v > 0.82 ? 0.25 : 0);
const SOLID_ART = {
  can(c, w, h) { // 375ml can lying on its side
    dshade(c, 8, 0, w - 16, h, '#c41e28', CYL);
    // swoosh label band
    for (let x = 10; x < w - 12; x++) { const yy = Math.round(h * 0.52 + Math.sin(x / 11) * h * 0.1); for (let k = 0; k < 4; k++) { c.fillStyle = k === 0 || k === 3 ? '#e8e0d8' : '#ffffff'; c.fillRect(x, yy + k, 1, 1); } }
    text(c, 'FIZZ', w / 2, h * 0.22, '#ffe8c0', 8, 'c', '#6a0a10');
    // silver necks at both ends
    dshade(c, 4, 2, 6, h - 4, '#b8bcc4', CYL); dshade(c, w - 10, 2, 6, h - 4, '#b8bcc4', CYL);
    // bottom (left): concave dome seen edge-on; top (right): lid with rim + ring-pull
    ell(c, 4, h / 2, 4, h / 2 - 2, '#8a8e96'); ell(c, 4, h / 2, 2, h / 2 - 8, '#5a5e66');
    ell(c, w - 4, h / 2, 4, h / 2 - 3, '#d8dce2'); ell(c, w - 3, h / 2, 2, h / 2 - 7, '#9aa0a8');
    R(c, w - 3, h * 0.3, 3, 6, '#c8ccd2');
    // dent + scuffs
    for (let k = 0; k < 6; k++) P(c, w * 0.62 + k, h * 0.2 + (k % 2), '#7a1016');
    for (let k = 0; k < 30; k++) P(c, 10 + hash(k * 13) * (w - 20), h * 0.15 + hash(k * 7) * h * 0.7, '#ff7a80');
    c.globalAlpha = 0.5; R(c, 8, h - 5, w - 16, 5, '#3a2a1a'); c.globalAlpha = 1; // grime line where it sits
  },
  butt(c, w, h) {
    const fw = Math.round(w * 0.62);
    dshade(c, 0, 0, fw, h, '#d8954e', CYL);
    for (let k = 0; k < 18; k++) P(c, hash(k * 5) * fw, hash(k * 11) * h, '#8a5420');
    R(c, fw - 3, 0, 2, h, '#e8d8b8');           // tipping band
    dshade(c, fw, 0, w - fw - 4, h, '#eeeae0', CYL);
    // crushed, ashy end
    dshade(c, w - 4, 1, 4, h - 2, '#5a5652', CYL); P(c, w - 2, 2, '#2a2826'); P(c, w - 1, h - 3, '#2a2826');
    line(c, fw + 5, 1, fw + 8, h - 2, '#c8c2b4');   // kink
  },
  cap(c, w, h) {
    dshade(c, 0, 3, w, h - 3, '#2f5fc0', (u, v) => 0.85 - v * 0.55 + (Math.floor(u * w) % 3 === 0 ? -0.18 : 0.04));
    dshade(c, 1, 0, w - 2, 4, '#6a96f0', u => 0.7 - Math.abs(u - 0.35) * 0.6);
    R(c, 0, h - 2, w, 2, '#1a305a');
  },
  matchbox(c, w, h) { // standing on its long edge: label face, striker on top
    dshade(c, 0, 4, w - 4, h - 4, '#e8c838', (u, v) => 0.72 - v * 0.25 - u * 0.1);
    dshade(c, w - 4, 4, 4, h - 4, '#a88a20', v => 0.4);             // shaded end face
    dshade(c, 0, 0, w - 4, 4, '#7a4a2a', u => 0.55 + hash(Math.floor(u * 40)) * 0.3); // striker
    for (let k = 0; k < 12; k++) P(c, 2 + k * 4, 1 + (k % 2), '#4a2a18');
    R(c, 4, 9, w - 12, h - 16, '#c82424'); R(c, 4, 9, w - 12, 1, '#f05050');
    // match icon + text
    R(c, 6, 11, w - 16, 1, '#ffe8c0'); R(c, 6, h - 9, w - 16, 1, '#ffe8c0');
    R(c, 12, 20, 20, 2, '#f0e0b0'); R(c, 12, 22, 20, 1, '#b8a070'); ell(c, 33, 20, 3, 2, '#3a3030'); P(c, 32, 19, '#7a6a6a');
    ell(c, 37, 15, 2, 3, '#ff9020'); P(c, 37, 13, '#ffe060'); P(c, 38, 15, '#ffe060');
    for (let k = 0; k < 8; k++) P(c, hash(k * 17) * w, h - 3 - hash(k) * 4, '#9a8020'); // scuffs
  },
  rock(c, w, h) { sh(c, w / 2, h / 2 + 0.5, w / 2 - 0.5, h / 2 - 0.5, 0, '#8e887c'); for (let k = 0; k < 10; k++) P(c, w * 0.2 + hash(k * 3) * w * 0.6, h * 0.25 + hash(k * 9) * h * 0.5, k % 2 ? '#6a655c' : '#b8b2a4'); },
  stick(c, w, h) {
    dshade(c, 0, 0, w, h, '#7a5230', CYL);
    for (let i = 7; i < w - 4; i += 13 + (i % 5)) { P(c, i, 1, '#4a2e18'); P(c, i + 1, h - 2, '#4a2e18'); P(c, i + 3, 2, '#a87a4a'); }
    R(c, 0, 0, 2, h, '#c09a6a'); R(c, w - 2, 0, 2, h, '#c09a6a'); P(c, 0, 0, '#e0c090');
  },
  lolly(c, w, h) {
    dshade(c, 1, 0, w - 2, h, '#e0c494', CYL, (x, y) => !((x < 1 || x > w - 4) && (y === 0 || y === h - 1)));
    for (let i = 6; i < w - 6; i += 9) P(c, i, 2, '#c4a878');
    c.globalAlpha = 0.4; R(c, w * 0.7, 1, 12, h - 2, '#c84040'); c.globalAlpha = 1; // old icy-pole stain
  },
};
function drawSolid(c, s, cx, cy, t, L) {
  const x = Math.round(s.x - cx), y = Math.round(s.y - cy), w = s.w, h = s.h;
  if (x > W + 10 || x + w < -10) return;
  // cast shadows: contact shadow for things on the ground, drop shadow for raised platforms
  if (!LY.shadows) { } else if (s.oneway && L) {
    const gy = groundAt(L, s.x + w / 2);
    if (gy === gy) { const d = gy - s.y; c.globalAlpha = clamp(0.4 - d / 400, 0.12, 0.35); ell(c, x + w / 2 + d * 0.15, gy - cy - 1, w / 2 - d * 0.04, 2, '#100c08'); c.globalAlpha = 1; }
  } else if (!s.oneway) {
    c.globalAlpha = 0.35; ell(c, x + w / 2 + 3, y + h - 1, w / 2 + 3, 3, '#100c08'); c.globalAlpha = 1;
  }
  if (s.z2 && drawLawnSolid(c, s, x, y, t, cy, L)) return;
  const art = SOLID_ART[s.kind];
  if (art) {
    const key = s.kind + w + 'x' + h;
    const img = SOLID_CACHE[key] || (SOLID_CACHE[key] = bake(w + 2, h + 2, cc => { cc.translate(1, 1); art(cc, w, h); }));
    c.drawImage(img, x - 1, y - 1);
    return;
  }
  if (s.kind === 'leaf') {
    const sag = s.sag || 0, yy = y, col = s.fallT > 0 && (t >> 2) % 2 ? '#a89848' : '#86964a';
    poly(c, [x, yy + 3, x + w * 0.3, yy - 1 + sag, x + w * 0.7, yy - 1 + sag, x + w, yy + 4, x + w * 0.7, yy + 7 + sag, x + w * 0.3, yy + 7 + sag], '#3e4a1e');
    poly(c, [x, yy + 2, x + w * 0.3, yy - 2 + sag, x + w * 0.7, yy - 2 + sag, x + w, yy + 3, x + w * 0.7, yy + 6 + sag, x + w * 0.3, yy + 6 + sag], col);
    poly(c, [x + 2, yy + 2, x + w * 0.3, yy - 1 + sag, x + w * 0.7, yy - 1 + sag, x + w - 3, yy + 2], shade(col, 1.25));
    line(c, x + 2, yy + 3, x + w - 2, yy + 3 + sag / 2, '#d8d080');
    for (let i = 1; i < 6; i++) { line(c, x + w * i / 6, yy + 3, x + w * i / 6 + 6, yy + sag, shade(col, 0.75)); line(c, x + w * i / 6, yy + 3, x + w * i / 6 + 5, yy + 5 + sag, shade(col, 0.7)); }
    for (let k = 0; k < 4; k++) P(c, x + hash(s.x + k) * w, yy + 1 + sag / 2 + (k % 3), '#7a5a2a');
    line(c, x + w, yy + 3, x + w + 8, yy + 6, '#6a4a2a');
    return;
  }
  R(c, x, y, w, h, '#888');
}

function drawDrain(c, d, cx, cy, t) {
  const x = Math.round(d.x - cx), y = Math.round(d.y - cy);
  if (x < -90 || x > W + 90) return;
  // ground shadow where the outlet meets the gutter
  c.globalAlpha = 0.3; R(c, x - 80, y - 3, 160, 3, '#000'); c.globalAlpha = 1;
  if (d.style === 'box') {
    // steel RHS kerb adaptor, 150 x 100 mm, 5 mm wall, set flush into the kerb
    const L = x - 75, T = y - 100;
    R(c, L - 4, T - 4, 158, 104, '#8e8a80');                 // mortar surround
    for (let k = 0; k < 14; k++) P(c, L - 4 + ((k * 37) % 158), T - 4 + ((k * 11) % 4), '#6e6a62');
    R(c, L, T, 150, 100, '#5c646a');                          // steel face
    R(c, L, T, 150, 2, '#a8b2b8'); R(c, L, T, 2, 100, '#8a949a'); R(c, L + 148, T, 2, 100, '#3a4046');
    // interior: tunnel narrowing into the dark, top face lit, floor with silt
    const steps = [[5, '#3a3e40'], [14, '#26292a'], [24, '#18191a'], [34, '#0e0e0f'], [42, '#070708']];
    for (const [k, col] of steps) R(c, L + k, T + k * 0.7, 150 - k * 2, 100 - k * 1.4, col);
    poly(c, [L + 5, T + 5, L + 145, T + 5, L + 108, T + 29, L + 42, T + 29], '#4a5054');   // ceiling
    poly(c, [L + 5, T + 95, L + 145, T + 95, L + 108, T + 71, L + 42, T + 71], '#2a2620'); // floor
    for (let k = 0; k < 18; k++) P(c, L + 30 + ((k * 53) % 90), T + 78 + ((k * 7) % 16), k % 3 ? '#4a4030' : '#6a5a40');
    R(c, L + 50, T + 88, 46, 3, '#38464c'); R(c, L + 56, T + 88, 20, 1, '#6a8a98');    // trickle
    // rust and grime streaks running down the face
    for (let k = 0; k < 7; k++) { const sx = L + 8 + k * 21; for (let q = 0; q < 10 + (k * 7) % 14; q++) P(c, sx + (q % 3 === 0 ? 1 : 0), T + 2 + q, k % 2 ? '#8a5a2a' : '#6a4a2a'); }
    R(c, L + 2, T + 96, 146, 4, '#3a3026');
    // stained concrete tongue in the gutter below the lip
    c.globalAlpha = 0.35; R(c, L + 20, y, 110, 2, '#2a2a20'); c.globalAlpha = 1;
  } else {
    // 100 mm PVC stormwater pipe (110 OD) through broken kerb
    const cy2 = y - 58;
    poly(c, [x - 66, y, x - 70, cy2 - 30, x - 48, cy2 - 62, x - 6, cy2 - 70, x + 44, cy2 - 60, x + 70, cy2 - 26, x + 66, y], '#6a6052');
    for (let k = 0; k < 30; k++) P(c, x - 60 + ((k * 41) % 120), cy2 - 50 + ((k * 23) % 100), k % 2 ? '#857a68' : '#4e463a');
    ell(c, x + 3, cy2 + 3, 56, 56, '#3a342c');          // shadow ring
    ell(c, x, cy2, 55, 55, '#bcb8ac');                   // pipe rim (outer)
    ell(c, x - 2, cy2 - 2, 53, 53, '#e6e2d6');
    ell(c, x, cy2, 51, 51, '#a8a498');                    // 4mm wall
    ell(c, x, cy2, 49, 49, '#2a2620');
    ell(c, x + 4, cy2 + 3, 40, 40, '#141210');
    ell(c, x + 8, cy2 + 6, 26, 26, '#080706');
    R(c, x - 44, cy2 + 30, 88, 10, '#3a2e1e');              // silt
    for (let k = 0; k < 16; k++) P(c, x - 40 + ((k * 29) % 80), cy2 + 28 + (k % 4), '#6a5232');
    for (let i = 0; i < 6; i++) line(c, x - 40 + i * 14, y, x - 30 + i * 12, y - 12 - (i % 3) * 6, '#8a6a3a');
    line(c, x + 30, cy2 - 46, x + 46, cy2 - 30, '#f8f6ee');   // highlight
  }
  if (d.used) { // cobweb seal
    for (let k = -3; k <= 3; k++) line(c, x - 44, y - 52 + k * 12, x + 44, y - 52 - k * 12, '#e8e8f0'); line(c, x - 50, y - 52, x + 50, y - 52, '#e8e8f0');
  } else if (d.near) {
    const b = Math.round(Math.sin(t / 6) * 2);
    poly(c, [x - 5, y - 122 + b, x + 5, y - 122 + b, x, y - 116 + b], '#ffe040');
    text(c, 'UP', x, y - 134 + b, '#ffe040', 8, 'c');
  }
}

function drawGutterLevel(c, L, cam, t) {
  const cx = Math.round(cam.x), cy = Math.round(cam.y);
  if (LY.sky) Sky.draw(c, { x: cx, y: cy }, t); else R(c, 0, 0, W, H, '#202028');
  const tile = (img, f, y, fy) => {
    const off = Math.round(((cx * f) % img.width + img.width) % img.width), yy = Math.round(y - cy * (fy === undefined ? f : fy));
    for (let x = -off; x < W; x += img.width) c.drawImage(img, x, yy);
  };
  // far suburb + the Baron's power pole looming
  if (LY.far) { bigTile(c, BG.far, cx, cy, 0.1, 0.08, 70, 3.2, 1.6); Post.haze(c, 60 - cy * 0.08, 160 - cy * 0.08, 0.3); }
  Light.shafts(c, 'gutter', { x: cx, y: cy }, t);   // background only: they must not cross the nearer layers
  if (LY.far) {
    const px = Math.round(L.len * 0.1 - cx * 0.1 + 260), py = Math.round(-40 - cy * 0.08);
    if (px > -60 && px < W + 60) {
      c.save(); c.translate(px, py + 110); c.scale(3, 3); c.translate(-px, -(py + 110)); c.filter = 'blur(0.6px)';
      R(c, px, py - 60, 6, 170, '#6a6a78'); R(c, px - 24, py - 50, 54, 4, '#6a6a78');
      ell(c, px + 3, py - 64, 14, 6, '#6a4a2a'); ell(c, px + 3, py - 66, 10, 3, '#8a6a3a');
      if ((t >> 5) % 2) P(c, px + 2, py - 74, '#e070ff');
      drawMyna(c, px + 4, py - 66, 0.22, t, 'perch'); c.restore();
    }
  }
  if (LY.mid) bigTile(c, BG.mid, cx, cy, 0.32, 0.25, 82, 2.2, 0.8);
  if (LY.lawn) tile(BG.lawn, 0.8, KTOP - 66, 0.8);
  { const lb = Math.round(KTOP - 66 + 70 - cy * 0.8), kt = KTOP - 8 - cy; if (kt > lb) R(c, 0, lb, W, kt - lb, '#3f7a2a'); }
  // kerb face (play-plane parallax)
  const ky = KTOP - 8 - cy;
  const koff = ((cx % 320) + 320) % 320;
  if (LY.kerb) for (let x = -koff; x < W; x += 320) c.drawImage(BG.kerb, x, ky);
  // kerb decals: moss, stains, chalk
  for (const d of L.decor) if (d.layer === 'kerb') drawDecor(c, d, cx, cy, t);
  // drains
  for (const d of L.drains) drawDrain(c, d, cx, cy, t);
  if (L.outlet) drawDrain(c, L.outlet, cx, cy, t);
}

function drawGutterFloor(c, L, cam, t) {
  const cx = Math.round(cam.x), cy = Math.round(cam.y);
  for (let sx = 0; sx < W; sx += 2) {
    const wx = sx + cx;
    const g = groundAt(L, wx);
    if (isNaN(g)) { // storm grate pit
      const gy = GY - cy;
      R(c, sx, gy, 2, H - gy, '#0a0a0c');
      if ((wx >> 1) % 4 === 0) R(c, sx, gy + 4, 2, H - gy, '#3a3a40');
      continue;
    }
    const y = Math.round(g - cy);
    const h1 = hash(wx >> 1), seg = Math.floor(wx / 520), hs = hash(seg * 7 + 3), sx0 = wx - seg * 520;
    // each pour of concrete weathered differently: fresh patch / grey / stained
    const tint = hs < 0.25 ? ['#ecebe4', '#d6d4cc', '#aeaca2'] : hs < 0.6 ? ['#e2ded2', '#c6c1b4', '#9e998c'] : ['#d8d0bc', '#b8ae96', '#948a72'];
    const chip = hash((wx >> 3) + seg * 31) < 0.14 ? 2 : 0;                    // broken lip
    R(c, sx, y + chip, 2, 2, chip ? tint[1] : tint[0]);
    R(c, sx, y + 2, 2, 14, tint[1]);
    if (chip) R(c, sx, y + 2, 2, 1, tint[2]);
    if (sx0 < 3) { R(c, sx, y, 2, 19, '#5a564c'); R(c, sx + 1, y, 1, 19, '#f0ece2'); }  // expansion joint
    if (hs > 0.5 && sx0 > 60 && sx0 < 300) { const k = (sx0 - 60) / 4 | 0, cy2 = y + 3 + ((hash(k + seg) * 9) | 0); R(c, sx, cy2, 2, 1, '#6e6a60'); } // long crack
    const silt = Math.max(0, Math.sin((wx + seg * 97) / 70) * 3 - 1.4) | 0;     // sand/silt drifts left by runoff
    if (silt && hs < 0.8) { R(c, sx, y - silt + 1, 2, silt, '#bfa77c'); if (h1 > 0.5) P(c, sx, y - silt + 1, '#d8c49a'); }
    if (hs > 0.7 && sx0 > 380 && sx0 < 470) { R(c, sx, y, 2, 2, '#4e7a2e'); if (h1 > 0.4) R(c, sx, y - 1 - ((h1 * 3) | 0), 1, 2 + ((h1 * 3) | 0), '#6a9a3a'); } // moss mat
    if (h1 > 0.985) { tuft(c, sx, y, wx, t, 12 + (h1 * 997 % 1) * 10, 5, ['#5a8a2a', '#6a9a32', '#4a7a22']); } // weed tuft in the joint
    R(c, sx, y + 16, 2, 3, '#9e998c');
    R(c, sx, y + 19, 2, H, '#4a4a50');
    if (h1 < 0.18) R(c, sx, y + 4 + ((h1 * 100) | 0) % 10, 2, 1, '#a8a294');
    if (h1 > 0.9) R(c, sx, y + 21 + ((h1 * 1000) | 0) % 10, 1, 1, '#6a6a70');
    if (h1 > 0.6 && h1 < 0.63) R(c, sx, y + 25, 2, 1, '#2e2e34');
    if (h1 > 0.93 && h1 < 0.96) { P(c, sx, y - 1, '#8a6a3a'); P(c, sx + 1, y - 1, '#a88a4a'); P(c, sx, y - 2, '#6a4a22'); }        // dried leaf crumb
    if (h1 > 0.5 && h1 < 0.53) { P(c, sx, y - 1, '#9a948a'); P(c, sx + 1, y - 1, '#b8b2a6'); }                                         // grit
    // grime streak where water runs
    if (((wx / 2) | 0) % 9 < 5) R(c, sx, y + 9, 2, 1, '#b2ad9e');
  }
  for (const d of L.grates) {
    const x0 = d.x0 - cx, x1 = d.x1 - cx, y = GY - cy;
    if (x1 < 0 || x0 > W) continue;
    for (let x = x0; x <= x1; x += 8) R(c, x, y - 1, 3, 30, '#5a5e66');
    R(c, x0, y - 2, x1 - x0, 3, '#70747c');
  }
}

// Puddles mirror the sky of the current day phase: a reflected gradient that wobbles sideways, a bright rim, drips that
// make rings, rings behind a wading hero, and glints of the sun colour.
function drawPuddles(c, L, cam, t) {
  const cx = cam.x, cy = cam.y, ph = Sky.ph(), pl = G.scene && G.scene.player;
  const top = mix(ph.top, '#3a6a98', 0.45), mid = mix(ph.hz, '#4a7aa8', 0.5), rim = mix(ph.hz, '#ffffff', 0.55);
  for (let pi = 0; pi < L.puddles.length; pi++) {
    const p = L.puddles[pi]; if (p.x1 - cx < 0 || p.x0 - cx > W) continue;
    c.globalAlpha = 0.72;
    for (let x = p.x0; x < p.x1; x += 2) {
      const g = groundAt(L, x); if (isNaN(g)) continue;
      const e = Math.min(x - p.x0, p.x1 - x), d = Math.min(5, e / 4), sx = x - cx, y0 = g - cy - d + 1, hh = d + 6;
      R(c, sx, y0, 2, hh, top); R(c, sx, y0 + (hh >> 1), 2, hh - (hh >> 1), mid);
      const wob = Math.sin(t / 14 + x * 0.35) > 0.35 ? 1 : 0;                       // reflection ripples sideways
      if (wob) R(c, sx, y0 + 2, 2, 1, mid);
      if (e > 3) R(c, sx, y0, 2, 1, rim);                                             // lit rim along the surface
      if ((x * 7 + (t >> 2) + pi * 11) % 29 < 2) R(c, sx, y0 + 1, 2, 1, ph.sun);       // sun glint
    }
    c.globalAlpha = 1;
    // rings: a drip every ~80 frames, plus one under a wading hero
    const ring = (rx, age, big) => { const r = 2 + age * 0.45, a = 1 - age / 18; if (a <= 0) return; const gy = groundAt(L, rx); if (isNaN(gy)) return; c.globalAlpha = 0.7 * a; ell(c, rx - cx, gy - cy + 2, r * big, r * 0.32 * big, 'rgba(0,0,0,0)'); c.strokeStyle = rim; c.lineWidth = 1; c.beginPath(); c.ellipse(rx - cx, gy - cy + 2, r * big, Math.max(0.8, r * 0.3 * big), 0, 0, 6.3); c.stroke(); c.globalAlpha = 1; };
    const age = (t + pi * 31) % 80; if (age < 18) ring(p.x0 + 6 + hash(pi * 13 + ((t + pi * 31) / 80 | 0)) * Math.max(1, p.x1 - p.x0 - 12), age, 1);
    if (pl && pl.x > p.x0 && pl.x < p.x1 && Math.abs(pl.vx || 0) > 0.4) { const a2 = (t >> 1) % 14; ring(pl.x - Math.sign(pl.vx) * 5, a2, 1.4); }
  }
}

function drawDecor(c, d, cx, cy, t) {
  const x = Math.round(d.x - cx), y = Math.round(d.y - cy);
  if (x < -80 || x > W + 80) return;
  switch (d.kind) {
    case 'moss': for (let i = 0; i < 7; i++) ell(c, x + i * 4 - 12, y - (i % 3), 4, 3, i % 2 ? '#5a8a34' : '#3e6e26'); break;
    case 'stain': for (let i = 0; i < 30; i++) P(c, x + Math.sin(i * 1.7) * 12, y + i % 14 * 2, '#9a9282'); break;
    case 'chalk': { const col = d.col; line(c, x, y, x + 10, y - 12, col); line(c, x + 10, y - 12, x + 20, y, col); line(c, x + 4, y - 5, x + 16, y - 5, col); ell(c, x + 34, y - 8, 7, 7, col); ell(c, x + 34, y - 8, 5, 5, '#bdb9ae'); break; }
    case 'leafbit': poly(c, [x - 8, y, x, y - 3, x + 8, y, x, y + 1], d.col); break;
    case 'pebble': ell(c, x, y - 2, 3 + d.s, 2 + d.s * 0.6, '#8a857a'); P(c, x - 1, y - 3, '#c8c2b4'); break;
    case 'twig': line(c, x - d.s, y, x + d.s, y - 2, '#6a4a2a', 2); break;
    case 'grass': tuft(c, x + 6, y, x, t, 12, 5, ['#4e8a32', '#5a9a3a', '#6aaa44']); break;
    case 'receipt': poly(c, [x - 14, y, x + 12, y - 2, x + 14, y - 8, x - 12, y - 6], '#f4f2ea'); for (let i = 0; i < 4; i++) R(c, x - 8 + i * 5, y - 5, 3, 1, '#a0a0a0'); break;
  }
}

// A fan of shaded blades (same sprites as the lawn) swaying with the shared wind: weeds in joints, grass decor.
function tuft(c, x, y, wx, t, h, n, cols) {
  for (let i = 0; i < n; i++) {
    const f = i / (n - 1) - 0.5, bh = h * (1 - Math.abs(f) * 0.7) * (0.85 + hash(wx + i * 7) * 0.3);
    blade(c, Math.round(x + f * 7), y, bh, f * 12, cols[i % cols.length], null, t, wx + i * 13, 0);
  }
}
