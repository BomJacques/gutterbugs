'use strict';
// ===== BACTERIA LAYER (proof of concept): "Feather Rot" =====
// You are a feather-rotting bacterium on the back of the mite, swimming through a crevice in a flight feather.
// Microscope palette. Syrup physics: you stop the instant you stop pushing, with a little Brownian jitter.
// Eat nutrients, DIVIDE (Z) to build a colony, SLIME SHIELD (X) against toxins/phages. With 4+ cells touching the
// hooklet zipper at the end you dissolve it. Reward: the Myna's feather rots, so its dives land less accurately.
const BAC = { W: 2640, H: 340, ZIP: 2060, NEED: 4, PILUS: 190 };
const bTop = x => 46 + 18 * Math.sin(x / 170 + (BAC.p1 || 0)) + 12 * Math.sin(x / 61 + 1 + (BAC.p2 || 0)) + 38 * Math.max(0, Math.sin((x - 950) / 120)) * (x > 950 && x < 1190 ? 1 : 0);
const bBot = x => 292 - 20 * Math.sin(x / 210 + 2 + (BAC.p3 || 0)) - 10 * Math.sin(x / 73 + (BAC.p4 || 0)) - 38 * Math.max(0, Math.sin((x - 950) / 120)) * (x > 950 && x < 1190 ? 1 : 0);

class BacteriaScene {
  constructor(parent) {
    this.parent = parent; this.t = 0; this.cam = { x: 0, y: 0 }; this.done = 0; this.fade = 0; this.msg = '';
    const v = G.runSeed > 0, seed = v ? 1 + Math.floor(hash(G.runSeed * 11 + 5) * 1e6) : 5150, r = rng(seed), q = rng(seed + 1);
    const jit = (a) => v ? (q() - 0.5) * a : 0;          // seeded layouts jitter positions; the classic layout stays exactly as designed
    BAC.p1 = v ? q() * 6.28 : 0; BAC.p2 = v ? q() * 6.28 : 0; BAC.p3 = v ? q() * 6.28 : 0; BAC.p4 = v ? q() * 6.28 : 0;
    this.p = { x: 40, y: 170, vx: 0, vy: 0, a: 0, shield: 0, cd: 0, bio: 0, inv: 0, pcd: 0, pwhiff: 0, pil: null, dash: 0, dcd: 0 };
    this.cells = [{ x: 40, y: 170 }];                 // colony: cells[0] is you, the rest are clones in tow
    this.hist = [];
    this.food = []; for (let i = 0; i < 46; i++) { const x = 120 + i * 42 + r() * 20, y = bTop(x) + 14 + r() * (bBot(x) - bTop(x) - 28); this.food.push({ x, y, got: false, ph: r() * 6 }); }
    this.rocks = [400, 790, 1230, 1580, 1830].map((b, i) => { const x = b + jit(120), up = (i % 2 === 0) !== (v && q() < 0.4), rr = 14 + r() * 8; return { x, y: up ? bTop(x) + rr * 0.55 : bBot(x) - rr * 0.55, r: rr }; });
    this.phages = [560, 900, 1350, 1650, 1900, 700].map((b, i) => ({ x: b + jit(140), y: 120 + r() * 120, vx: 0.3 * (i % 2 ? 1 : -1), vy: 0.2 * (r() < 0.5 ? 1 : -1), ph: r() * 6, dead: false }));
    this.turrets = [{ x: 700, up: true }, { x: 1420, up: false }, { x: 1750, up: true }].map(o => ({ x: (o.x += jit(120)), y: o.up ? bTop(o.x) + 2 : bBot(o.x) - 2, up: o.up, t: Math.floor(r() * 100), ring: -1 }));
    this.hunters = [1100, 1550].map(b => ({ x: b + jit(160), y: 170, vx: 0, vy: 0, st: 'circle', t: 0, ang: 0, dead: false }));
    const c1 = 300 + jit(80), c2 = 1250 + jit(80); this.cur = [{ x0: c1, x1: c1 + 220, fx: 0.18, fy: 0 }, { x0: c2, x1: c2 + 250, fx: -0.2, fy: 0.05 }];
    // RAPIDS: a headwind stronger than your swimming. Fire the PILUS (V) at a waving DNA strand and reel across.
    const ra = 200 + jit(30);
    this.cur.push({ x0: ra, x1: ra + 120, fx: -0.6, fy: 0, rapid: 1 }, { x0: 960, x1: 1200, fx: -0.6, fy: 0, rapid: 1 });
    this.strands = [];
    for (const [x, up] of [[ra + 25, false], [ra + 95, true], [ra + 135, false], [1000, true], [1085, false], [1170, true], [1235, false]]) { const by = up ? bTop(x) : bBot(x); this.strands.push({ x, y: by + (up ? 50 : -50), bx: x, by, up, ph: x * 0.37 }); }
    this.zip = 1; this.cp = { x: 40, y: 170 }; this.boss = null; this.nets = []; this.bossDead = false;
    this.motes = Array.from({ length: 24 }, () => ({ x: r() * 900, y: r() * 340, s: 5 + r() * 18, sp: 0.05 + r() * 0.25 }));
  }
  enter() { AU.play(this.boss && !this.bossDead ? 'neutro' : 'bacteria'); }
  lose(reason) {  // colony loses a clone; a lone cell restarts at the checkpoint
    if (this.p.inv > 0) return;
    if (this.cells.length > 1) { const c = this.cells.pop(); FX.burst(c.x, c.y, 10, ['#a8ffd0', '#fff', '#60d0a0'], 1.6, 0.02, 20); this.p.inv = reason === 'toxin' ? 85 : 40; sfx('stomp'); }
    else if (reason === 'toxin' || reason === 'gulp') { this.p.bio = 0; this.p.inv = 85; this.p.vx -= 2.5; sfx('stomp'); FX.burst(this.p.x, this.p.y, 10, ['#ffb050', '#fff'], 1.6, 0.02, 18); }   // a lone cell is poisoned and loses its food, not the level
    else { FX.burst(this.p.x, this.p.y, 18, ['#a8ffd0', '#fff', '#60d0a0'], 2.4, 0.02, 26); sfx('die'); this.p.pil = null; this.p.x = this.cp.x; this.p.y = this.cp.y; this.p.vx = this.p.vy = 0; this.p.inv = 90; this.cells[0].x = this.p.x; this.cells[0].y = this.p.y; this.hist = []; this.fade = 0.5; }
  }
  update() {
    this.t++; FX.update(); const p = this.p;
    if (this.fade > 0) this.fade = Math.max(0, this.fade - 0.03);
    if (this.done) { this.done++; if (this.done === 80) { G.mynaRot = true; G.cleared.bacteria = true; saveProg(); if (this.parent) { this.parent.pipDone = true; const ms = this.parent, f = [Math.round(ms.p.x - ms.cam.x), Math.round(ms.p.y - 5)]; setScene(new ZoomScene(this, ms, 'out', f[0], f[1])); } else setScene(new TitleScene()); } return; }
    if (p.inv > 0) p.inv--; if (p.cd > 0) p.cd--; if (p.shield > 0) p.shield--;
    // syrup swimming: thrust only while held, strong drag, brownian jitter
    if (p.stuck > 0) { p.stuck--; for (const k of ['left', 'right', 'up', 'down']) if (Input.hit(k)) p.stuck -= 9; p.vx = p.vy = 0; }
    const ix = p.stuck > 0 ? 0 : (Input.down('right') ? 1 : 0) - (Input.down('left') ? 1 : 0), iy = p.stuck > 0 ? 0 : (Input.down('down') ? 1 : 0) - (Input.down('up') ? 1 : 0), n = Math.hypot(ix, iy) || 1;
    p.vx = p.vx * 0.78 + ix / n * 0.42 + (Math.random() - 0.5) * 0.12; p.vy = p.vy * 0.78 + iy / n * 0.42 + (Math.random() - 0.5) * 0.12;
    for (const c of this.cur) if (p.x > c.x0 && p.x < c.x1) { p.vx += c.fx; p.vy += c.fy; }
    // PILUS grapple: shoot a hair-like pilus at a DNA strand, then reel in with jerky pulls (press again to let go)
    if (p.pcd > 0) p.pcd--; if (p.pwhiff > 0) p.pwhiff--;
    if (Input.hit('pilus')) {
      if (p.pil) { p.pil = null; p.pcd = 20; }
      else if (p.pcd <= 0 && !(p.stuck > 0)) {
        let best = null, bs = 1e9;
        for (const st of this.strands) { const d = Math.hypot(st.x - p.x, st.y - p.y); if (d > BAC.PILUS || d < 12) continue; const sc = d - ((ix || iy) ? 50 * ((st.x - p.x) * ix + (st.y - p.y) * iy) / (d * n) : 0); if (sc < bs) { bs = sc; best = st; } }
        if (best) { p.pil = { s: best, tip: 0, t: 0 }; sfx('spray'); }
        else if (this.cells.length >= 3 && p.dcd <= 0) {   // COLONY DASH: the whole colony surges, untouchable for a moment
          const a = (ix || iy) ? Math.atan2(iy, ix) : p.a; p.dash = 16; p.dcd = 100; p.da = a; p.inv = Math.max(p.inv, 18); sfx('spring'); FX.add({ x: p.x, y: p.y, vx: 0, vy: 0, g: 0, ring: 22, col: '#a8ffd0', life: 16 }); }
        else { p.pcd = 25; p.pwhiff = 10; sfx('select'); }
      }
    }
    if (p.pil) {
      const st = p.pil.s, d = Math.hypot(st.x - p.x, st.y - p.y); p.pil.t++; p.pil.tip = Math.min(1, p.pil.tip + 0.22);
      if (p.stuck > 0 || p.pil.t > 90) { p.pil = null; p.pcd = 30; }
      else if (p.pil.tip >= 1) {
        if (d < 9) { p.pil = null; p.pcd = 6; p.vx *= 0.3; p.vy *= 0.3; FX.burst(st.x, st.y, 5, ['#ffd0f0', '#fff'], 1.2, 0, 12); }
        else { const k = (p.pil.t % 9 < 5) ? 3.6 : 0.8; p.vx = (st.x - p.x) / d * k; p.vy = (st.y - p.y) / d * k; }
      }
    }
    if (p.dcd > 0) p.dcd--;
    if (p.dash > 0) { p.dash--; p.vx = Math.cos(p.da) * 4.6; p.vy = Math.sin(p.da) * 4.6; if (this.t % 2 === 0) FX.add({ x: p.x, y: p.y, vx: 0, vy: 0, g: 0, ring: 6, col: '#d8fff0', life: 8 }); }
    p.x += p.vx; p.y += p.vy; if (ix || iy) p.a = Math.atan2(p.vy, p.vx);
    p.x = clamp(p.x, 6, BAC.W - 6); p.y = clamp(p.y, bTop(p.x) + 6, bBot(p.x) - 6);
    for (const r of this.rocks) { const d = Math.hypot(p.x - r.x, p.y - r.y); if (d < r.r + 5) { const k = (r.r + 5 - d) / (d || 1); p.x += (p.x - r.x) * k; p.y += (p.y - r.y) * k; } }
    // clones trail the leader on a path history
    this.hist.unshift({ x: p.x, y: p.y }); if (this.hist.length > 160) this.hist.pop();
    this.cells[0].x = p.x; this.cells[0].y = p.y;
    const nC = this.cells.length;
    if (p.shield > 0 && nC > 1) for (let i = 1; i < nC; i++) {   // BIOFILM RING: the colony wraps around you and spins
      const c = this.cells[i], a = this.t / 9 + (i - 1) * 6.283 / (nC - 1), rr = 15 + (nC > 4 ? 3 : 0); c.x = lerp(c.x, p.x + Math.cos(a) * rr, 0.35); c.y = lerp(c.y, p.y + Math.sin(a) * rr, 0.35);
    }
    else for (let i = 1; i < this.cells.length; i++) { const h = this.hist[Math.min(this.hist.length - 1, i * (p.dash > 0 ? 3 : 9))] || p, c = this.cells[i]; c.x = lerp(c.x, h.x + Math.sin(this.t / 20 + i * 2) * 3, 0.2); c.y = lerp(c.y, h.y + Math.cos(this.t / 17 + i) * 3, 0.2); }
    // eat
    for (const f of this.food) if (!f.got && this.cells.some(c => Math.hypot(c.x - f.x, c.y - f.y) < 8)) { f.got = true; p.bio++; sfx('select'); FX.burst(f.x, f.y, 4, ['#fff4a0', '#fff'], 1, 0, 12); }
    // divide
    if (Input.hit('jump') && p.bio >= 3 && this.cells.length < 6) { p.bio -= 3; const l = this.cells[this.cells.length - 1]; this.cells.push({ x: l.x, y: l.y }); sfx('spring'); FX.add({ x: p.x, y: p.y, vx: 0, vy: 0, g: 0, ring: 18, col: '#a8ffd0', life: 14 }); }
    // slime shield
    if (Input.hit('attack') && p.cd <= 0) { p.shield = 70; p.cd = 150; sfx('spray'); }
    // phages: drift, pop on shield, otherwise latch and cost a clone
    for (const ph of this.phages) {
      if (ph.dead) continue;
      ph.x += ph.vx + Math.sin(this.t / 40 + ph.ph) * 0.2; ph.y += ph.vy; if (ph.y < bTop(ph.x) + 16 || ph.y > bBot(ph.x) - 16) ph.vy *= -1; if (ph.x < 80 || ph.x > BAC.ZIP - 40) ph.vx *= -1;
      const hit = this.cells.some(c => Math.hypot(c.x - ph.x, c.y - ph.y) < 10);
      if (hit) { if (p.shield > 0) { ph.dead = true; FX.shatter && FX.burst(ph.x, ph.y, 12, ['#ff70e0', '#fff'], 2, 0.04, 22); sfx('stomp'); } else { ph.dead = true; FX.burst(ph.x, ph.y, 10, ['#ff70e0', '#fff'], 1.6, 0.04, 18); this.lose('phage'); } }
    }
    // toxin turrets: swell, then pulse an expanding ring
    for (const tu of this.turrets) {
      tu.t++; if (tu.t % 190 === 0) { tu.ring = 0; sfx('thud'); }
      if (tu.ring >= 0) { tu.ring += 1.6; if (tu.ring > 120) tu.ring = -1; else if (p.shield <= 0) for (const c of this.cells) { const d = Math.hypot(c.x - tu.x, c.y - tu.y); if (Math.abs(d - tu.ring) < 3.2) { this.lose('toxin'); break; } } }
    }
    // hunter bacteria: circle, lunge at you, shield or colony beat them off
    for (const h of this.hunters) {
      if (h.dead) continue; const d = Math.hypot(p.x - h.x, p.y - h.y);
      if (h.st === 'circle') { h.ang += 0.04; h.x += Math.cos(h.ang) * 0.8; h.y += Math.sin(h.ang) * 0.5; h.y = clamp(h.y, bTop(h.x) + 10, bBot(h.x) - 10); if (d < 120) { h.st = 'wind'; h.t = 30; } }
      else if (h.st === 'wind') { if (--h.t <= 0) { const a = Math.atan2(p.y - h.y, p.x - h.x); h.vx = Math.cos(a) * 4.4; h.vy = Math.sin(a) * 4.4; h.st = 'lunge'; h.t = 28; } }
      else if (h.st === 'lunge') { h.x += h.vx; h.y += h.vy; h.y = clamp(h.y, bTop(h.x) + 8, bBot(h.x) - 8); if (--h.t <= 0) { h.st = 'rest'; h.t = 70; } }
      else if (--h.t <= 0) h.st = 'circle';
      if (this.cells.some(c => Math.hypot(c.x - h.x, c.y - h.y) < 9)) { if (p.shield > 0 || this.cells.length >= 3) { h.dead = true; FX.burst(h.x, h.y, 12, ['#ff9a50', '#fff'], 2, 0.04, 20); sfx('stomp'); } else { h.st = 'rest'; h.t = 70; this.lose('hunter'); } }
    }
    // ---- NEUTROPHIL: an immune cell that follows your chemical trail, nets you in sticky DNA, and swallows what it catches ----
    if (!this.boss && this.zip <= 0 && p.x > BAC.ZIP + 40) { this.boss = { x: BAC.W - 90, y: (bTop(BAC.W - 90) + bBot(BAC.W - 90)) / 2, hp: 6, max: 6, st: 'enter', t: 90, vx: 0, vy: 0, netT: 120, gt: 0, flash: 0, ang: 0 }; sfx('boss'); AU.play('neutro'); FX.popText(p.x, p.y - 20, 'NEUTROPHIL!', '#ff80c0'); }
    const B = this.boss;
    if (B && !this.bossDead) {
      p.x = Math.max(p.x, BAC.ZIP + 14);                                     // the zipper closes behind you
      if (B.flash > 0) B.flash--; const ph2 = B.hp <= 3, spd = ph2 ? 1.25 : 0.9;
      const trail = this.hist[Math.min(this.hist.length - 1, 60)] || p;     // it smells where you were a second ago
      if (B.st === 'enter') { B.x = lerp(B.x, BAC.W - 200, 0.03); if (--B.t <= 0) { B.st = 'chase'; B.t = 0; } }
      else if (B.st === 'chase') {
        const a = Math.atan2(trail.y - B.y, trail.x - B.x); B.x += Math.cos(a) * spd; B.y += Math.sin(a) * spd; B.ang = a;
        if (--B.netT <= 0) { B.st = 'aim'; B.t = 34; }
        else if (++B.gt > (ph2 ? 120 : 170) && Math.hypot(p.x - B.x, p.y - B.y) < 190) { B.st = 'wind'; B.t = 40; B.gt = 0; }
      }
      else if (B.st === 'aim') { if (--B.t === 0) { const n = ph2 ? 2 : 1; for (let k = 0; k < n; k++) { const a = Math.atan2(p.y - B.y, p.x - B.x) + (k - (n - 1) / 2) * 0.35; this.nets.push({ x: B.x, y: B.y, vx: Math.cos(a) * 1.8, vy: Math.sin(a) * 1.8, life: 170 }); } sfx('spray'); B.st = 'chase'; B.t = 0; B.netT = ph2 ? 110 : 160; } }
      else if (B.st === 'wind') { if (--B.t <= 0) { const a = Math.atan2(p.y - B.y, p.x - B.x); B.vx = Math.cos(a) * 3.8; B.vy = Math.sin(a) * 3.8; B.st = 'gulp'; B.t = 32; } }
      else if (B.st === 'gulp') {
        B.x += B.vx; B.y += B.vy; B.y = clamp(B.y, bTop(B.x) + 26, bBot(B.x) - 26); B.x = clamp(B.x, BAC.ZIP + 40, BAC.W - 30);
        const near = this.cells.filter(c => Math.hypot(c.x - B.x, c.y - B.y) < 24);
        if (near.length) { if (p.shield > 0) { B.st = 'dazed'; B.t = 200; sfx('bosshit'); FX.burst(B.x, B.y, 14, ['#fff', '#d8c8ff'], 2.4, 0.03, 24); FX.popText(B.x, B.y - 30, 'BLOCKED!', '#a8ffd0'); } else { this.lose('gulp'); B.st = 'dazed'; B.t = 90; } }
        else if (--B.t <= 0) { B.st = 'dazed'; B.t = 130; }
      }
      else if (B.st === 'dazed') {
        B.x += Math.sin(this.t / 6) * 0.3;
        // a colony of 3+ rams the open cell: swarm damage, scaled by colony size
        const touching = this.cells.filter(c => Math.hypot(c.x - B.x, c.y - B.y) < 30).length;
        if (touching >= 2 && this.t % 12 === 0) { B.hp -= touching * (p.dash > 0 ? 0.14 : 0.06); B.flash = 6; sfx('bosshit'); FX.burst(B.x + (Math.random() - 0.5) * 30, B.y + (Math.random() - 0.5) * 30, 4, ['#fff', '#ffb0e0'], 1.6, 0.02, 14); if (B.hp <= 0) { this.bossDead = true; B.st = 'pop'; B.t = 0; AU.stop && AU.stop(); } }
        if (--B.t <= 0 && !this.bossDead) { B.st = 'chase'; B.t = 0; B.netT = 60; }
      }
      // nets: slow DNA blobs that stick to the first cell they touch
      for (const n of this.nets) {
        n.x += n.vx; n.y += n.vy; n.life--;
        if (p.shield > 0 && Math.hypot(n.x - p.x, n.y - p.y) < 20) { n.life = 0; FX.burst(n.x, n.y, 6, ['#fff', '#ffb0e0'], 1.2, 0.02, 12); }
        else if (this.cells.some(c => Math.hypot(c.x - n.x, c.y - n.y) < 8) && p.inv <= 0) { n.life = 0; p.stuck = 80; p.inv = 30; sfx('stomp'); FX.popText(p.x, p.y - 16, 'MASH ARROWS!', '#ff80c0'); }
        if (n.y < bTop(n.x) || n.y > bBot(n.x)) n.life = 0;
      }
      this.nets = this.nets.filter(n => n.life > 0);
    }
    if (B && this.bossDead) { B.t++; if (B.t % 5 === 0 && B.t < 70) { FX.burst(B.x + (Math.random() - 0.5) * 40, B.y + (Math.random() - 0.5) * 40, 10, ['#fff', '#d8a0ff', '#ffb0e0'], 3, 0.02, 26); sfx('bosshit'); } if (B.t === 90 && !this.done) { this.done = 1; sfx('confirm'); } this.nets = []; }
    // checkpoints each 520 px
    const cpx = Math.floor(p.x / 520) * 520 + 40; if (cpx > this.cp.x) { this.cp = { x: cpx, y: (bTop(cpx) + bBot(cpx)) / 2 }; FX.popText(p.x, p.y - 14, 'CHECKPOINT', '#a8ffd0'); }
    // zipper: dissolves while >= NEED cells touch it
    this.near = this.cells.filter(c => Math.abs(c.x - BAC.ZIP) < 22).length;
    if (this.zip > 0) { if (p.x > BAC.ZIP - 8 && this.near < BAC.NEED) p.x = BAC.ZIP - 8; if (this.near >= BAC.NEED) { this.zip = Math.max(0, this.zip - 0.007); if (this.t % 6 === 0) FX.burst(BAC.ZIP, 60 + Math.random() * 220, 2, ['#ffb0e0', '#fff'], 1, 0, 14); } }
    this.msg = this.zip > 0 && p.x > BAC.ZIP - 90 ? (this.near >= BAC.NEED ? 'DISSOLVING THE HOOKLETS...' : 'NEED ' + BAC.NEED + ' CELLS AT THE ZIPPER (' + this.cells.length + ')') : '';
    if (!this.msg && this.cur.some(cu => cu.rapid && p.x > cu.x0 - 70 && p.x < cu.x1) && this.strands.some(st => Math.hypot(st.x - p.x, st.y - p.y) < BAC.PILUS)) this.msg = p.pil ? '' : (touchUI() ? 'HEADWIND! TAP PILUS TO GRAB A STRAND' : 'HEADWIND! PRESS V TO GRAB A STRAND');
    this.cam.x = clamp(lerp(this.cam.x, p.x - W / 2 + p.vx * 20, 0.1), 0, BAC.W - W); this.cam.y = clamp(lerp(this.cam.y, p.y - H / 2, 0.08), 0, BAC.H - H);
  }
  cell(c, x, y, a, t, big, col) { // a rod-shaped bacterium: capsule body, nucleoid, corkscrew flagellum
    const cs = Math.cos(a), sn = Math.sin(a);
    for (let k = 0; k < 10; k++) { const s = k / 10, fx = x - cs * (5 + k * 1.4) - sn * Math.sin(t / 5 + k * 0.9) * 2.2, fy = y - sn * (5 + k * 1.4) + cs * Math.sin(t / 5 + k * 0.9) * 2.2; P(c, fx, fy, k < 5 ? '#c8fff0' : '#80d8c0'); }
    for (let k = -1; k <= 1; k++) ell(c, x + cs * k * 2, y + sn * k * 2, 3.8, 3.2, col || '#40c898');
    ell(c, x + cs, y + sn, 3, 2.4, '#80f0c0'); P(c, x - cs * 1, y - sn * 1, '#e0fff0'); P(c, x + cs * 2, y + sn * 2, '#1a5a48');
  }
  draw(c) {
    const t = this.t, cx = Math.round(this.cam.x), cy = Math.round(this.cam.y), p = this.p;
    const bg = ['#04101a', '#06192a', '#08243a', '#0a2c46', '#0c3552']; for (let i = 0; i < 5; i++) R(c, 0, i * 46, W, 46, bg[i]);
    for (const m of this.motes) { const x = ((m.x - cx * m.sp * 3 + t * m.sp * 0.4) % (W + 60) + W + 60) % (W + 60) - 30, y = ((m.y - cy * m.sp * 2 + Math.sin(t / 70 + m.s) * 8) % 260 + 260) % 260 - 20; c.globalAlpha = 0.07 + m.sp * 0.25; ell(c, x, y, m.s, m.s, '#68d8f0'); ell(c, x, y, m.s * 0.7, m.s * 0.7, '#2a7aa0'); } c.globalAlpha = 1;
    // currents
    for (const cu of this.cur) { const x0 = cu.x0 - cx, x1 = cu.x1 - cx; if (x1 < 0 || x0 > W) continue; c.globalAlpha = 0.25; for (let k = 0; k < 14; k++) { const px = x0 + ((k * 31 + t * cu.fx * 6) % (x1 - x0) + (x1 - x0)) % (x1 - x0), py = bTop(px + cx) + 20 + ((k * 53) % (bBot(px + cx) - bTop(px + cx) - 30)) - cy; line(c, px, py, px + Math.sign(cu.fx) * 8, py, '#a8f0ff'); } c.globalAlpha = 1; }
    // keratin walls: stained violet strips with bumpy lit edge
    for (let sx = 0; sx < W; sx += 2) {
      const wx = sx + cx, tp = Math.round(bTop(wx)) - cy, bt = Math.round(bBot(wx)) - cy, h = hash(wx >> 1);
      R(c, sx, 0, 2, Math.max(0, tp), '#5a2a5a'); R(c, sx, tp - 2, 2, 2, '#d890c8'); R(c, sx, tp - 5, 2, 3, '#9a4a8a');
      R(c, sx, bt, 2, H, '#5a2a5a'); R(c, sx, bt, 2, 2, '#d890c8'); R(c, sx, bt + 2, 2, 3, '#9a4a8a');
      if (h > 0.9) { P(c, sx, tp - 9 - ((h * 90) | 0) % 14, '#7a3a72'); P(c, sx, bt + 9 + ((h * 90) | 0) % 14, '#7a3a72'); }
      if (h < 0.06) { R(c, sx, tp - 12, 2, 6, '#7a3a72'); R(c, sx, bt + 6, 2, 6, '#7a3a72'); }
    }
    for (const r of this.rocks) { ell(c, r.x - cx, r.y - cy, r.r, r.r, '#4a2050'); ell(c, r.x - cx, r.y - cy, r.r - 2, r.r - 2, '#7a3a72'); ell(c, r.x - cx - 3, r.y - cy - 3, r.r * 0.4, r.r * 0.3, '#c870b8'); }
    // zipper of hooklets
    if (this.zip > 0) for (let y = 0; y < BAC.H; y += 5) { const yy = y - cy, a = this.zip, tp = bTop(BAC.ZIP), bt = bBot(BAC.ZIP); if (y < tp || y > bt) continue; const o = Math.round((1 - a) * 6 * ((y * 7) % 3 - 1)); c.globalAlpha = 0.35 + 0.65 * a; R(c, BAC.ZIP - cx - 3 + o, yy, 3, 2, '#ff9ad8'); R(c, BAC.ZIP - cx + o, yy + 2, 3, 2, '#c85aa8'); c.globalAlpha = 1; }
    // food
    for (const f of this.food) if (!f.got) { const fx = f.x - cx, fy = f.y - cy + Math.sin(t / 15 + f.ph) * 1.5; if (fx < -6 || fx > W + 6) continue; ell(c, fx, fy, 2.4, 2.4, '#fff4a0'); P(c, fx - 1, fy - 1, '#fff'); if ((t + f.ph * 10 | 0) % 40 < 3) { P(c, fx, fy - 4, '#fff'); P(c, fx, fy + 4, '#fff'); P(c, fx - 4, fy, '#fff'); P(c, fx + 4, fy, '#fff'); } }
    // turrets (toxin-producing friendly bacteria) and their rings
    for (const tu of this.turrets) {
      const x = tu.x - cx, y = tu.y - cy, sw = tu.ring >= 0 ? 0 : (tu.t % 190) / 190 * 3;
      ell(c, x, y + (tu.up ? 4 : -4), 8 + sw, 6 + sw, '#c86a20'); ell(c, x, y + (tu.up ? 5 : -5), 6 + sw, 4 + sw, '#f0a040'); P(c, x - 2, y + (tu.up ? 3 : -3), '#ffe0a0');
      if (tu.ring >= 0) { c.strokeStyle = '#ffb050'; c.lineWidth = 2; c.globalAlpha = 0.9 - tu.ring / 160; c.beginPath(); c.arc(x, y, tu.ring, 0, 7); c.stroke(); c.globalAlpha = 1; }
    }
    // phages: icosahedral head on spidery legs
    for (const ph of this.phages) if (!ph.dead) { const x = ph.x - cx, y = ph.y - cy + Math.sin(t / 12 + ph.ph) * 1.5; poly(c, [x - 4, y - 5, x + 4, y - 5, x + 6, y, x + 4, y + 4, x - 4, y + 4, x - 6, y], '#d050c0'); poly(c, [x - 2, y - 4, x + 2, y - 4, x + 3, y, x - 3, y], '#ff90e8'); R(c, x - 1, y + 4, 2, 4, '#9a3a90'); for (let k = -1; k <= 1; k += 2) { line(c, x + k, y + 8, x + k * 6, y + 12 + Math.sin(t / 8 + k) * 1.5, '#b848a8'); line(c, x, y + 8, x + k * 3, y + 13, '#b848a8'); } }
    // hunters
    for (const h of this.hunters) if (!h.dead) { const x = h.x - cx, y = h.y - cy, a = h.st === 'lunge' ? Math.atan2(h.vy, h.vx) : h.ang + Math.PI / 2; this.cell(c, x, y, a, t * 2, 0, h.st === 'wind' ? '#ff5030' : '#e08030'); if (h.st === 'wind') text(c, '!', x, y - 14, '#ff4040', 8, 'c'); }
    // DNA strands: waving double helices hanging off the walls; they glow when the pilus can reach them
    for (const st of this.strands) {
      const bx = st.bx - cx, by = st.by - cy, tx = st.x - cx, ty = st.y - cy; if (tx < -20 || tx > W + 20) continue;
      for (let i = 0; i < 9; i++) { const f = i / 8, w = Math.sin(t / 12 + st.ph + i * 0.9) * 3.2 * f, x = lerp(bx, tx, f) + w, y = lerp(by, ty, f), x2 = lerp(bx, tx, f) - w;
        P(c, x, y, '#ff9ad0'); P(c, x2, y, '#ffd0f0'); if (i % 2 === 0) line(c, x, y, x2, y, '#b060a0'); }
      const near = Math.hypot(st.x - p.x, st.y - p.y) < BAC.PILUS && !p.pil && !(p.pcd > 0);
      c.globalAlpha = near ? 0.45 + 0.3 * Math.sin(t / 5) : 0.25; ell(c, tx, ty, near ? 6 : 4, near ? 6 : 4, '#ffe040'); c.globalAlpha = 1; P(c, tx, ty, '#fff');
    }
    // colony (followers behind, you in front, shield bubble)
    for (let i = this.cells.length - 1; i >= 0; i--) { const q = this.cells[i]; if (i === 0 && p.inv > 0 && (t >> 2) % 2) continue; this.cell(c, q.x - cx, q.y - cy, i ? Math.atan2((this.hist[Math.min(this.hist.length - 1, i * 9 - 3)] || p).y - q.y, (this.hist[Math.min(this.hist.length - 1, i * 9 - 3)] || p).x - q.x) : p.a, t, 0, i ? '#38a882' : '#48d8a0'); }
    if (p.pil) { const st = p.pil.s, k = p.pil.tip, x0 = p.x - cx, y0 = p.y - cy, x1 = lerp(p.x, st.x, k) - cx, y1 = lerp(p.y, st.y, k) - cy; line(c, x0, y0, x1, y1, '#e8fff4'); P(c, x1, y1, '#ffffff'); P(c, x1 + 1, y1, '#ffd0f0'); }
    else if (p.pwhiff > 0) { const a = p.a || 0; line(c, p.x - cx, p.y - cy, p.x - cx + Math.cos(a) * 20, p.y - cy + Math.sin(a) * 20, '#8ac8e0'); }
    if (p.shield > 0) { const r = 16 + Math.sin(t / 3) * 1; c.globalAlpha = 0.35; ell(c, p.x - cx, p.y - cy, r, r, '#a8ffd0'); c.globalAlpha = 0.9; c.strokeStyle = '#d8fff0'; c.lineWidth = 1; c.beginPath(); c.arc(p.x - cx, p.y - cy, r, 0, 7); c.stroke(); c.globalAlpha = 1; }
    FX.draw(c, cx, cy);
    // the neutrophil: pale lobed blob, granules, a nucleus that shows through, a mouth that opens to swallow
    const B = this.boss;
    if (B) {
      const bx = B.x - cx, by = B.y - cy, wob = i => 1 + Math.sin(t / 9 + i * 1.7) * 0.07 + Math.sin(t / 5 + i * 2.9) * 0.04, R0 = 25, hit = B.flash > 0 && (t >> 1) % 2;
      if (B.st === 'pop') { c.globalAlpha = Math.max(0, 1 - B.t / 80); }
      const pts = []; for (let i = 0; i < 22; i++) { const a = i / 22 * TAU, r = R0 * wob(i) * (B.st === 'wind' ? 0.92 : 1) * (B.st === 'gulp' ? 0.9 : 1); pts.push(bx + Math.cos(a) * r * (B.st === 'gulp' ? 1.15 : 1), by + Math.sin(a) * r); }
      poly(c, pts, hit ? '#ffffff' : '#9a80c8'); poly(c, pts.map((v, i) => i % 2 ? v - 2 : v - 2), hit ? '#fff' : '#c8b0f0');
      for (let k = 0; k < 3; k++) ell(c, bx - 6 + k * 7, by - 2 + (k % 2) * 4, 6, 5, hit ? '#fff' : '#5a2a98');       // lobed nucleus
      for (let k = 0; k < 18; k++) P(c, bx + Math.cos(k * 2.4) * (8 + (k % 5) * 3), by + Math.sin(k * 2.4) * (6 + (k % 4) * 3), '#ff9ad0');   // granules
      if (B.st === 'wind' || B.st === 'gulp') { ell(c, bx + Math.cos(B.ang) * 16, by + Math.sin(B.ang) * 16, 8, 6, '#1a0a2a'); if (B.st === 'wind' && (t >> 2) % 2) text(c, '!', bx, by - 34, '#ff4040', 8, 'c'); }
      if (B.st === 'aim') { text(c, 'NET', bx, by - 34, '#ff80c0', 8, 'c'); line(c, bx, by, bx + (p.x - B.x) * 0.3, by + (p.y - B.y) * 0.3, '#ff80c0'); }
      if (B.st === 'dazed') for (let i = 0; i < 3; i++) { const a = t / 10 + i * 2.1; text(c, '*', bx + Math.cos(a) * 22, by - 30 + Math.sin(a) * 4, '#ffe040', 8, 'c'); }
      c.globalAlpha = 1;
    }
    for (const n of this.nets) { const x = n.x - cx, y = n.y - cy, r = 5 + Math.sin(t / 4) * 1; for (let k = 0; k < 6; k++) { const a = k * 1.05 + t / 20; line(c, x, y, x + Math.cos(a) * r, y + Math.sin(a) * r, '#ffd0f0'); } c.strokeStyle = '#ffd0f0'; c.beginPath(); c.arc(x, y, r * 0.6, 0, 7); c.stroke(); }
    if (p.stuck > 0) { c.globalAlpha = 0.7; c.strokeStyle = '#ffd0f0'; for (let k = 0; k < 6; k++) { const a = k * 1.05; line(c, p.x - cx, p.y - cy, p.x - cx + Math.cos(a) * 14, p.y - cy + Math.sin(a) * 14, '#ffd0f0'); } c.globalAlpha = 1; text(c, 'MASH ARROWS!', p.x - cx, p.y - cy - 20, '#ff80c0', 8, 'c'); }
    Light.post(c, 'bacteria', this.cam, t);
    // vignette like a microscope eyepiece
    const g = c.createRadialGradient(W / 2, H / 2, 70, W / 2, H / 2, 230); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,10,20,0.6)'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    // HUD
    c.globalAlpha = 0.6; R(c, 4, 4, 132, 50, '#02080e'); c.globalAlpha = 1;
    text(c, 'BACTERIA SCALE', 8, 8, '#a8ffd0'); text(c, 'HOST TIME 0.05x', 8, 20, '#8ac8e0');
    text(c, 'COLONY', 8, 32, '#c8fff0'); for (let i = 0; i < 6; i++) R(c, 56 + i * 10, 33, 8, 6, i < this.cells.length ? '#48d8a0' : '#1a3a4a');
    text(c, 'FOOD', 8, 44, '#fff4a0'); for (let i = 0; i < 3; i++) R(c, 56 + i * 10, 45, 8, 4, i < p.bio % 3 + (p.bio >= 3 ? 3 : 0) ? '#fff4a0' : '#1a3a4a');
    text(c, touchUI() ? 'PAD SWIM  DIVIDE (3 FOOD)  SHIELD  PILUS' : 'ARROWS SWIM  Z DIVIDE (3 FOOD)  X SHIELD  V PILUS', W / 2, H - 10, '#8ac8e0', 8, 'c');
    if (this.boss && !this.bossDead || (this.boss && this.bossDead && this.boss.t < 70)) { text(c, 'NEUTROPHIL', W / 2, 8, '#ffffff', 8, 'c'); R(c, W / 2 - 60, 18, 120, 6, '#02080e'); R(c, W / 2 - 59, 19, Math.max(0, 118 * this.boss.hp / this.boss.max), 4, this.boss.hp <= 3 ? '#ff4040' : '#d8a0ff'); }
    if (this.msg) text(c, this.msg, W / 2, 40, '#ffe040', 8, 'c');
    if (this.done) { text(c, 'FEATHER ROT SET IN', W / 2, 80, '#ffe040', 16, 'c'); }
    if (this.fade > 0) { c.globalAlpha = this.fade; R(c, 0, 0, W, H, '#a8ffd0'); c.globalAlpha = 1; }
  }
}
