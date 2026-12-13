'use strict';
// ===== Level builder + hand-designed chunk library for Zone 1: Gutter Street =====
class LB {
  constructor(seed) {
    this.x = 0; this.gy = GY; this.g = []; this.r = rng(seed);
    this.L = { len: 0, ground: null, solids: [], items: [], spawns: [], drains: [], checks: [], puddles: [], springs: [], hazards: [], decor: [], events: [], grates: [], muds: [], slime: [], sign: null, outlet: null, boss: null, walls: [], packets: [] };
  }
  gAt(x) { const v = this.g[Math.floor(x)]; return v === undefined ? this.gy : v; }
  // ground
  flat(n) { for (let i = 0; i < n; i++) this.g.push(this.gy); this.x += n; return this; }
  slope(n, dy) { const y0 = this.gy; for (let i = 0; i < n; i++) this.g.push(y0 + dy * (i / n)); this.x += n; this.gy = y0 + dy; return this; }
  hill(n, h) { for (let i = 0; i < n; i++) this.g.push(this.gy - h * Math.sin(Math.PI * i / n)); this.x += n; return this; }
  mud(n) { const x0 = this.x; for (let i = 0; i < n; i++) this.g.push(this.gy + 8 - 8 * Math.pow(Math.abs(i / (n - 1) * 2 - 1), 6)); this.x += n; this.L.muds.push({ x0, x1: this.x }); return this; }
  pit(n) { this.L.grates.push({ x0: this.x, x1: this.x + n }); for (let i = 0; i < n; i++) this.g.push(NaN); this.x += n; return this; }
  // objects
  solid(kind, x, w, h) { const y = Math.min(this.gAt(x + 2), this.gAt(x + w / 2), this.gAt(x + w - 2)) - h; this.L.solids.push({ kind, x, y, w, h }); return y; }
  onTop(kind, x, w, h, base) { this.L.solids.push({ kind, x, y: base - h, w, h }); return base - h; }
  plat(kind, x, w, above, opts) { const y = this.gAt(x + w / 2) - above; this.L.solids.push(Object.assign({ kind, x, y, w, h: kind === 'leaf' ? 6 : 5, oneway: true, oy: y }, opts || {})); return y; }
  aphid(x, y) { this.L.items.push({ kind: 'aphid', x, y }); }
  aLine(x, above, n, sp) { sp = sp || 16; for (let i = 0; i < n; i++) this.aphid(x + i * sp, this.gAt(x + i * sp) - above); }
  aLineY(x, y, n, sp) { sp = sp || 16; for (let i = 0; i < n; i++) this.aphid(x + i * sp, y); }
  aArc(x, above, n, width, arcH) { for (let i = 0; i < n; i++) { const t = i / (n - 1), xx = x + t * width; this.aphid(xx, Math.min(this.gAt(x), this.gAt(x + width)) - above - Math.sin(t * Math.PI) * arcH); } }
  lady(x, y) { this.L.items.push({ kind: 'lady', x, y }); }
  enemy(type, x, opts) { this.L.spawns.push(Object.assign({ type, x, y: opts && opts.y !== undefined ? opts.y : this.gAt(x) }, opts || {})); }
  drain(x, style) { this.L.drains.push({ x, y: this.gAt(x), style, seed: (x * 7919) | 0 }); }
  check(x) { this.L.checks.push({ x, y: this.gAt(x), on: false }); }
  spring(x, pow) { this.L.springs.push({ x, y: this.gAt(x), pow: pow || 8, t: 0 }); }
  puddle(x0, x1) { this.L.puddles.push({ x0, x1 }); }
  glass(x, w) { this.L.hazards.push({ kind: 'glass', x, y: this.gAt(x) - 8, w, h: 8 }); }
  decor(kind, x, y, o) { this.L.decor.push(Object.assign({ kind, x, y }, o || {})); }
  event(kind, x, o) { this.L.events.push(Object.assign({ kind, x, done: false }, o || {})); }
  finish() {
    const L = this.L;
    // padding at the end
    this.flat(W);
    L.len = this.g.length;
    L.ground = Float32Array.from(this.g);
    // pair drains: each drain exits at the next drain (or the outlet)
    L.drains.sort((a, b) => a.x - b.x);
    L.drains.forEach((d, i) => { d.exit = L.drains[i + 1] || L.outlet; });
    // scatter decor
    const r = this.r;
    for (let x = 40; x < L.len; x += 30 + r() * 70) {
      const g = L.ground[Math.floor(x)]; if (isNaN(g)) continue;
      const k = r();
      if (k < 0.3) L.decor.push({ kind: 'leafbit', x, y: g + 3 + r() * 8, col: ['#8a6a3a', '#a07a40', '#6a7a38', '#b0903a'][(r() * 4) | 0], layer: 'floor' });
      else if (k < 0.5) L.decor.push({ kind: 'pebble', x, y: g + 4 + r() * 8, s: r() * 2, layer: 'floor' });
      else if (k < 0.6) L.decor.push({ kind: 'twig', x, y: g + 6 + r() * 6, s: 6 + r() * 10, layer: 'floor' });
      else if (k < 0.64) L.decor.push({ kind: 'receipt', x, y: g + 10, layer: 'floor' });
    }
    for (let x = 100; x < L.len; x += 120 + r() * 260) {
      const k = r();
      if (k < 0.4) L.decor.push({ kind: 'moss', x, y: GY - 2, layer: 'kerb' });
      else if (k < 0.7) L.decor.push({ kind: 'stain', x, y: 110 + r() * 40, layer: 'kerb' });
      else if (k < 0.8) L.decor.push({ kind: 'chalk', x, y: 120 + r() * 30, col: ['#f080b0', '#80c0f0', '#f0e070'][(r() * 3) | 0], layer: 'kerb' });
      else L.decor.push({ kind: 'grass', x, y: GY - 1, layer: 'kerb' });
    }
    return L;
  }
}

// ---- chunk library (d = difficulty 1..3) ----
const CHUNKS = {
  start(b) { const o = b.x; b.flat(380); b.aLine(o + 170, 12, 5); },
  litter(b, d) { // teach: step up butt -> matchbox -> can
    const o = b.x; b.flat(600);
    b.solid('butt', o + 70, 35, 8);
    b.aLine(o + 78, 24, 3, 12);
    b.solid('matchbox', o + 150, 50, 36);
    const top = b.solid('can', o + 198, 130, 66);
    b.aLineY(o + 230, top - 14, 7, 18);
    if (d > 1) b.enemy('ant', o + 300, { y: top });
    b.enemy('ant', o + 460);
    if (d > 2) b.enemy('ant', o + 540);
    b.solid('rock', o + 520, 24, 14);
  },
  mound(b, d) {
    const o = b.x; b.flat(40); b.hill(340, 26); b.flat(40);
    b.aArc(o + 110, 34, 7, 200, 26);
    b.enemy('fly', o + 240, { y: GY - 80 });
    if (d > 1) b.enemy('ant', o + 330);
  },
  grateGap(b, d) {
    const o = b.x; b.flat(150); b.pit(d > 1 ? 84 : 64); b.flat(170);
    b.aArc(o + 120, 22, 5, d > 1 ? 140 : 110, 40);
    if (d > 1) b.enemy('termite', o + 320);
    if (d > 2) b.enemy('fly', o + 190, { y: GY - 70 });
  },
  drain(b, d, style) { const o = b.x; b.flat(380); b.drain(o + 200, style || 'box'); b.aLine(o + 50, 12, 4); b.decor('moss', o + 120, GY - 2, { layer: 'kerb' }); },
  checkpoint(b) { const o = b.x; b.flat(220); b.check(o + 110); },
  puddle(b, d) {
    const o = b.x; b.flat(440);
    b.puddle(o + 50, o + 390);
    b.enemy('termite', o + 180); b.enemy('termite', o + 270);
    const y = b.plat('leaf', o + 120, 96, 48);
    b.aLineY(o + 128, y - 12, 6, 16);
    if (d > 1) b.enemy('fly', o + 330, { y: GY - 64 });
  },
  stairs(b, d) {
    const o = b.x; b.flat(600);
    b.solid('cap', o + 60, 30, 14);
    const m = b.solid('matchbox', o + 100, 50, 36);
    const c = b.solid('can', o + 148, 130, 66);
    b.aLineY(o + 180, c - 14, 5, 22);
    b.plat('lolly', o + 330, 114, 106);
    b.aLineY(o + 340, b.gAt(o + 330) - 120, 5, 20);
    b.lady(o + 420, b.gAt(o + 420) - 130);
    b.enemy('roach', o + 560);
    if (d < 2) b.L.spawns.pop();
  },
  highRoute(b, d) { // Sonic-style split route: sticks up top, grates + enemies below
    const o = b.x;
    b.flat(260); b.pit(70); b.flat(240); b.pit(70); b.flat(300);
    b.spring(o + 70, 8.4);
    const H = 118;
    const ys = [[130, 132], [300, 132], [470, 132], [640, 132], [800, 120]];
    ys.forEach(([x, w], i) => { const kind = i % 2 ? 'stick' : 'lolly'; const y = GY - H - (i % 2) * 14; b.L.solids.push({ kind, x: o + x, y, w, h: 5, oneway: true }); b.aLineY(o + x + 14, y - 12, 5, 22); });
    b.lady(o + 690, GY - H - 40);
    b.enemy('fly', o + 560, { y: GY - H - 30 });
    b.enemy('ant', o + 180); b.enemy('termite', o + 420); b.enemy('ant', o + 760);
    if (d > 1) b.enemy('roach', o + 840);
    b.aLine(o + 230, 30, 3);
  },
  roach(b, d) {
    const o = b.x; b.flat(480);
    b.solid('rock', o + 80, 26, 16);
    b.enemy('roach', o + 380);
    b.aArc(o + 70, 26, 5, 60, 30);
    b.aLine(o + 200, 12, 5);
    if (d > 2) b.enemy('ant', o + 300);
  },
  ticks(b, d) {
    const o = b.x; b.flat(400);
    b.enemy('tick', o + 160); b.enemy('tick', o + 300);
    b.glass(o + 220, 28);
    b.aArc(o + 196, 26, 5, 76, 34);
    if (d > 1) b.enemy('tick', o + 360);
  },
  leafBridge(b, d) {
    const o = b.x; b.flat(90); b.pit(300); b.flat(90);
    [[92, 84, 16], [196, 84, 22], [300, 84, 16]].forEach(([x, w, a]) => { const y = b.gAt(o + 80) - a; b.L.solids.push({ kind: 'leaf', x: o + x, y, w, h: 6, oneway: true, oy: y, fall: true }); b.aLineY(o + x + 12, y - 14, 3, 18); });
    if (d > 1) b.enemy('fly', o + 240, { y: GY - 86 });
  },
  myna(b, d) { const o = b.x; b.flat(560); b.event('myna', o + 40, { n: d > 2 ? 2 : 1 }); b.aLine(o + 120, 12, 8, 30); },
  gumnuts(b, d) {
    const o = b.x; b.flat(60); b.slope(200, -30); b.flat(220); b.slope(200, 30); b.flat(60);
    b.event('gumnuts', o + 40, { from: o + 420, n: d > 1 ? 5 : 3 });
    b.aLine(o + 270, 12, 8, 20);
    b.solid('butt', o + 300, 35, 8);
  },
  chipHill(b, d) {
    const o = b.x; b.flat(30); b.hill(440, 48); b.flat(30);
    b.L.packets.push({ x0: o + 30, x1: o + 470, h: 48 });
    b.aArc(o + 120, 30, 9, 260, 30);
    b.enemy('ant', o + 200); b.enemy('ant', o + 360);
    if (d > 1) b.enemy('fly', o + 260, { y: GY - 110 });
  },
  tower(b, d) { // litter tower: cap -> matchbox -> can -> matchbox, then a high ice-block-stick run (up to 175mm)
    const o = b.x; b.flat(760);
    b.solid('cap', o + 60, 30, 14);
    const m = b.solid('matchbox', o + 96, 50, 36);
    const c = b.solid('can', o + 148, 130, 66);
    const m2 = b.onTop('matchbox', o + 200, 50, 36, c);
    b.aLineY(o + 160, c - 14, 2, 20); b.aLineY(o + 210, m2 - 14, 3, 14);
    [[300, 140], [420, 172], [545, 140], [660, 100]].forEach(([x, a], i) => { const y = GY - a; b.L.solids.push({ kind: i % 2 ? 'stick' : 'lolly', x: o + x, y, w: 92, h: 5, oneway: true }); b.aLineY(o + x + 12, y - 12, 4, 20); });
    b.lady(o + 466, GY - 210);
    b.enemy('fly', o + 480, { y: GY - 120 }); b.enemy('ant', o + 400); if (d > 1) b.enemy('termite', o + 600);
  },
  crawlSpace(b, d) { // a fallen ice-block stick 11mm off the ground: crawl under it (hold DOWN) for the aphids, or hop over
    const o = b.x; b.flat(420);
    const g = b.gAt(o + 150); b.L.solids.push({ kind: 'lolly', x: o + 140, y: g - 17, w: 130, h: 6 });
    b.aLineY(o + 152, g - 5, 7, 16); b.aLineY(o + 160, g - 30, 4, 22);
    if (d > 1) b.enemy('ant', o + 340);
  },
  end(b) { const o = b.x; b.flat(560); b.L.outlet = { x: o + 60, y: b.gAt(o + 60), style: 'pvc', outletOnly: true }; b.L.sign = { x: o + 240, y: b.gAt(o + 240), spin: 0, done: false }; },
  boss(b) {
    const o = b.x; b.flat(240); b.L.outlet = { x: o + 80, y: b.gAt(o + 80), style: 'pvc', outletOnly: true }; b.check(o + 180);
    b.flat(420); b.flat(160);
    b.L.boss = { x0: o + 240, x1: o + 640 };
  }
};

const ACTS = [
  { name: 'GUTTER STREET', act: 1, seed: 101, seq: ['start', 'litter', 'mound', 'drain:box', 'grateGap', 'checkpoint', 'puddle', 'crawlSpace', 'stairs', 'drain:pvc', 'mound', 'tower', 'highRoute', 'checkpoint', 'ticks', 'leafBridge', 'drain:box', 'litter', 'end'], d: 1 },
  { name: 'GUTTER STREET', act: 2, seed: 202, seq: ['start', 'roach', 'gumnuts', 'drain:pvc', 'grateGap', 'highRoute', 'checkpoint', 'myna', 'leafBridge', 'tower', 'chipHill', 'drain:box', 'ticks', 'crawlSpace', 'roach', 'checkpoint', 'stairs', 'mound', 'puddle', 'drain:pvc', 'grateGap', 'end'], d: 2 },
  { name: 'GUTTER STREET', act: 3, seed: 303, seq: ['start', 'litter', 'myna', 'drain:box', 'roach', 'checkpoint', 'tower', 'crawlSpace', 'chipHill', 'ticks', 'drain:pvc', 'gumnuts', 'checkpoint', 'boss'], d: 3 }
];

function buildAct(i) {
  const A = Object.assign({}, ACTS[i], LEVEL_EDITS[i] && LEVEL_EDITS[i].act);
  const b = new LB(A.seed);
  const marks = [];
  for (const s of A.seq) {
    const [name, arg] = s.split(':');
    marks.push({ name: s, x: b.x });
    if (CHUNKS[name]) CHUNKS[name](b, A.d, arg);
  }
  const L = b.finish();
  L.chunks = marks;
  L.name = A.name; L.act = A.act; L.d = A.d; L.zone = A.zone || 1;
  return applyLevelEdits(L, i);
}
