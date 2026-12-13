'use strict';
// ===== MITE LAYER (proof of concept): "Nose Job" =====
// You are a feather mite riding on Baron Squawk. Mite scale: warm macro-photo palette, everything big, the host
// is slow (host time 0.25x). Scuttle across the armour of the bird, cling to bristles, squeeze under barbule combs,
// dodge the preening bill by hiding in the slots between plates, stomp predatory mites, reach the nostril.
// Reward: the Myna is "irritated" - G.mynaDebuff makes its swoops come about 1.6x less often.
const MITE = { W: 2500, FLOOR: 170, SLOT: 26, SLOTY: 198, BILLBOT: 180 };

function bakeMite() {
  if (SPR.mite) return;
  const body = (c, f, col, hi, pred) => {
    const ph = f / 4 * Math.PI * 2;
    for (let i = 0; i < 4; i++) {            // 4 leg pairs, alternating gait groups
      const x = 6 + i * 3, s = Math.sin(ph + (i % 2) * Math.PI), lift = Math.max(0, s) * 2;
      line(c, x, 9, x - 3 + s * 2, 15 - lift, '#5a3418'); line(c, x, 9, x + 2 + s * 2, 15 - lift, '#7a4a22');
    }
    ell(c, 11, 8, pred ? 8 : 6.5, pred ? 4.6 : 4, col); ell(c, 10, 6.6, pred ? 6 : 4.6, 2, hi);
    ell(c, pred ? 20 : 18, 8, 3, 2.6, col); P(c, pred ? 21 : 19, 7, '#fff'); P(c, pred ? 22 : 20, 7, '#100');
    line(c, pred ? 22 : 20, 9, pred ? 25 : 22, 11, pred ? '#e8d8b0' : '#8a5a2a'); line(c, pred ? 22 : 20, 7, pred ? 26 : 22, 6, pred ? '#e8d8b0' : '#8a5a2a');
    if (pred) { line(c, 25, 5, 28, 3, '#d8c8a0'); line(c, 25, 11, 28, 13, '#d8c8a0'); }
  };
  SPR.mite = { me: [], pred: [], flat: [] };
  for (let f = 0; f < 4; f++) {
    SPR.mite.me.push(bake(24, 17, c => body(c, f, '#e8a840', '#f8d878', false)));
    SPR.mite.pred.push(bake(30, 17, c => body(c, f, '#b03a22', '#e0703a', true)));
  }
  SPR.mite.flat = [0, 1, 2, 3].map(f => bake(24, 10, c => { c.save(); c.translate(0, -4); body(c, f, '#e8a840', '#f8d878', false); c.restore(); }));
}

class MiteScene {
  constructor(o) {
    bakeMite(); this.t = 0; this.cam = { x: 0 }; this.done = 0; this.fade = o && o.noFade ? 0 : 1; this.msg = ''; this.score = 0;
    this.seed = G.runSeed ? 1 + Math.floor(hash(G.runSeed * 7 + 3) * 1e6) : 9091;   // classic layout when no run seed
    const r = rng(this.seed), S = this.S = [];
    let x = 0, n = 0;
    while (x < MITE.W - 300) {                                   // armour plates separated by slots (healing slots)
      const w = n === 0 ? 220 : 130 + Math.floor(r() * 130), kind = n > 0 && r() < 0.18 ? 'skin' : n > 1 && r() < 0.2 ? 'slick' : 'plate';
      S.push({ x, y: MITE.FLOOR, w, h: 40, kind });
      if (n > 0 && kind === 'plate' && r() < 0.55) S.push({ x: x + w * 0.5, y: MITE.FLOOR - 78, w: 6, h: 78, kind: 'bristle' });   // clingable bristle
      if (n > 1 && r() < 0.35) S.push({ x: x + 20, y: 128, w: 70, h: 5, kind: 'barb', oneway: true });
      if (n > 2 && r() < 0.3) S.push({ x: x + 30, y: 158, w: 70, h: 5, kind: 'comb' });                                         // barbule comb: squeeze flat under it
      x += w; S.push({ x, y: MITE.SLOTY, w: MITE.SLOT, h: 20, kind: 'slot' }); x += MITE.SLOT; n++;
    }
    S.push({ x, y: MITE.FLOOR, w: MITE.W - x, h: 40, kind: 'plate' });
    this.lastPlate = { x, w: MITE.W - x };
    this.slots = S.filter(s => s.kind === 'slot').map(s => s.x);
    this.preds = [];
    S.filter(s => s.kind === 'plate' && s.x > 400 && s.w > 150).forEach((s, i) => { if (i % 2 === 0) this.preds.push({ x: s.x + s.w / 2, y: MITE.FLOOR, home: s.x + s.w / 2, dir: 1, st: 'patrol', t: 0, dead: false, x0: s.x, x1: s.x + s.w }); });
    this.p = { x: 60, y: MITE.FLOOR, vx: 0, vy: 0, g: true, face: 1, w: 16, h: 9, stam: 90, cling: 0, flat: false, inv: 0, dead: 0 };
    this.cp = { x: 60, y: MITE.FLOOR };
    this.bill = { st: 'wait', t: 260, x: 0 };
    this.noseX = this.lastPlate.x + Math.min(this.lastPlate.w * 0.55, 120);   // always on solid plate, with room behind it
    const pl = S.find(s => s.kind === 'plate' && s.x > 900 && s.w > 150); this.pip = { x: pl.x + pl.w / 2 + 40, y: MITE.FLOOR }; this.pipDone = !!G.cleared.bacteria;
    this.motes = Array.from({ length: 26 }, (_, i) => ({ x: r() * 900, y: r() * 200, s: 6 + r() * 14, sp: 0.1 + r() * 0.3 }));
  }
  enter() { AU.play('title'); }
  solidsNear(b) { return this.S.filter(s => s.x < b.x + b.w + 4 && s.x + s.w > b.x - 4 && s.y < b.y + b.h + 4 && s.y + s.h > b.y - 4); }
  kill() { const p = this.p; if (p.dead) return; p.dead = 50; sfx('die'); FX.shatter(SPR.mite.me[0], p.x, p.y, p.face < 0, 3); }
  update() {
    this.t++; FX.update();
    if (this.fade > 0 && !this.done) this.fade = Math.max(0, this.fade - 0.04);
    const p = this.p, up = Input.down('up'), dn = Input.down('down'), L = Input.down('left'), R = Input.down('right');
    if (this.done) { // nostril reached: iris out then back to the hub with the debuff
      this.done++; this.fade = 0;
      if (this.done === 90) { G.mynaDebuff = true; G.cleared.mite = true; saveProg(); const hub = new HubScene('mite'), f = focusOf(hub); setScene(new ZoomScene(this, hub, 'out', f[0], f[1])); }
      return;
    }
    if (p.dead) { if (--p.dead <= 0) { Object.assign(p, { x: this.cp.x, y: this.cp.y, vx: 0, vy: 0, g: true, stam: 90, dead: 0, inv: 90 }); this.fade = 0.6; } this.cam.x = lerp(this.cam.x, p.x - W / 2, 0.1); return; }
    if (p.inv > 0) p.inv--;
    // ---- movement ----
    const wasClinging = p.cling;
    p.flat = dn && p.g;
    const slick = this.under(p, 'slick'), top = p.flat ? 1.1 : 2.7, acc = slick ? 0.06 : 0.35, fr = slick ? 0.985 : 0.72;
    if (!p.cling) {
      if (L) { p.vx -= acc; p.face = -1; } else if (R) { p.vx += acc; p.face = 1; } else p.vx *= fr;
      p.vx = clamp(p.vx, -top, top);
      p.vy = Math.min(p.vy + 0.22, 6);
      if (Input.hit('jump') && p.g) { p.vy = -4.7; p.g = false; sfx('jump'); }
    }
    // cling: hold ATTACK next to a wall or under a ceiling
    const wall = this.wallSide(p);
    if (Input.down('attack') && wall && p.stam > 0 && !p.dead) {
      p.cling = wall; p.vx = 0; p.vy = (up ? -1.2 : dn ? 1.2 : 0); p.face = wall; p.g = false; p.stam -= (up || dn) ? 0.9 : 0.35;
      const ws = this.wallSolid(p, wall);   // reached the top while climbing: mantle up onto it
      if (up && ws && p.y - 5 <= ws.y) { p.y = ws.y; p.x = ws.x + ws.w / 2; p.vy = 0; p.vx = 0; p.g = true; p.cling = 0; sfx('select'); }
      else if (Input.hit('jump')) { p.cling = 0; p.vx = -wall * 2.8; p.vy = -4.2; p.face = -wall; sfx('jump'); }
    } else p.cling = 0;
    if (p.g) p.stam = Math.min(90, p.stam + 1.5);
    this.move(p); p.x = clamp(p.x, 10, MITE.W - 14);   // the bird's neck: no walking off the end
    // ---- plates: bounce / hazards ----
    const on = this.under(p, 'skin'); if (on && p.g && p.vy >= 0) { /* skin handled in move */ }
    for (const e of this.preds) {
      if (e.dead) continue;
      const dx = p.x - e.x, near = Math.abs(dx) < 110 && Math.abs(p.y - e.y) < 14;
      if (e.st === 'patrol') { e.x += e.dir * 0.5; if (e.x < e.x0 + 20 || e.x > e.x1 - 20) e.dir *= -1; if (near && !p.dead) { e.st = 'wind'; e.t = 26; e.dir = sign(dx); } }
      else if (e.st === 'wind') { if (--e.t <= 0) { e.st = 'dash'; e.t = 36; } }
      else if (e.st === 'dash') { e.x += e.dir * 3.8; if (--e.t <= 0 || e.x < e.x0 + 6 || e.x > e.x1 - 6) { e.st = 'cool'; e.t = 50; } }
      else if (e.st === 'cool') { if (--e.t <= 0) e.st = 'patrol'; }
      const hit = Math.abs(p.x - e.x) < 14 && p.y > e.y - 14 && p.y - p.h < e.y;
      if (hit) {
        if (p.vy > 0.5 && p.y - 6 < e.y - 8) { e.dead = true; p.vy = -3.6; this.score += 100; sfx('stomp'); FX.shatter(SPR.mite.pred[0], e.x, e.y, e.dir < 0, 3); }
        else if (!p.inv) this.kill();
      }
    }
    // ---- preening bill ----
    const b = this.bill;
    if (b.st === 'wait') { if (--b.t <= 0) { b.st = 'warn'; b.t = 100; b.x = this.cam.x - 90; } }
    else if (b.st === 'warn') { if (--b.t <= 0) { b.st = 'sweep'; b.t = 70; sfx('thud'); } }
    else if (b.st === 'sweep') {
      b.x += (W + 200) / 70; if (!p.dead && !p.inv && p.x > b.x - 30 && p.x < b.x + 30 && p.y - p.h < MITE.BILLBOT && p.y > 30) this.kill();
      if (--b.t <= 0) { b.st = 'wait'; b.t = 280 + Math.floor(Math.random() * 120); }
    }
    // checkpoints: sitting in a slot saves it
    for (const sx of this.slots) if (p.g && p.y > MITE.FLOOR + 10 && Math.abs(p.x - (sx + MITE.SLOT / 2)) < 12) { if (this.cp.x !== sx + MITE.SLOT / 2) FX.popText(p.x, p.y - 20, 'SAFE SLOT', '#a8e65a'); this.cp = { x: sx + MITE.SLOT / 2, y: MITE.SLOTY }; }
    // bacterial colony on your back: UP at the glowing patch shrinks you again
    if (!this.pipDone && p.g && Math.abs(p.x - this.pip.x) < 16 && up && !this.done) { const f = [Math.round(p.x - this.cam.x), Math.round(p.y - 5)]; setScene(new ZoomScene(this, new BacteriaScene(this), 'in', f[0], f[1])); return; }
    // goal
    if (Math.abs(p.x - this.noseX) < 22 && up && p.g) { this.done = 1; sfx('confirm'); this.msg = 'NOSE JOB COMPLETE'; }
    if (p.y > 260) this.kill();
    this.cam.x = clamp(lerp(this.cam.x, p.x - W / 2 + p.face * 40, 0.12), 0, MITE.W - W);
    this.hostT = (this.hostT || 0) + 0.25;
  }
  under(p, kind) { return this.S.some(s => s.kind === kind && p.g && p.x > s.x && p.x < s.x + s.w && Math.abs(p.y - s.y) < 2); }
  wallSolid(p, d) {
    const b = { x: p.x + d * (p.w / 2 + 2) - 1, y: p.y - p.h + 1, w: 2, h: p.h - 2 };
    return this.S.find(s => !s.oneway && s.kind !== 'slot' && s.kind !== 'comb' && b.x < s.x + s.w && b.x + b.w > s.x && b.y < s.y + s.h && b.y + b.h > s.y && s.h > 12);
  }
  wallSide(p) {
    for (const d of [p.face, -p.face]) {
      const b = { x: p.x + d * (p.w / 2 + 2) - 1, y: p.y - p.h + 1, w: 2, h: p.h - 2 };
      if (this.S.some(s => !s.oneway && s.kind !== 'slot' && s.kind !== 'comb' && b.x < s.x + s.w && b.x + b.w > s.x && b.y < s.y + s.h && b.y + b.h > s.y && s.h > 12)) return d;
    }
    return 0;
  }
  move(p) {
    const ph = p.flat ? 5 : p.h; let hit;
    // x
    p.x += p.vx;
    for (const s of this.S) {
      if (s.oneway || p.x + p.w / 2 <= s.x || p.x - p.w / 2 >= s.x + s.w || p.y - ph >= s.y + s.h || p.y <= s.y + 0.01) continue;
      if (p.vx > 0 || (p.cling === 1)) p.x = s.x - p.w / 2; else p.x = s.x + s.w + p.w / 2; p.vx = 0;
    }
    // y
    p.y += p.vy; p.g = false;
    for (const s of this.S) {
      if (p.x + p.w / 2 <= s.x || p.x - p.w / 2 >= s.x + s.w) continue;
      const oy = p.y - p.vy;
      if (p.vy >= 0 && oy <= s.y + 0.5 && p.y >= s.y) { p.y = s.y; if (s.kind === 'skin') { p.vy = -6.4; sfx('spring'); } else { p.vy = 0; p.g = true; } }
      else if (p.vy < 0 && !s.oneway && p.y - ph <= s.y + s.h && oy - ph >= s.y + s.h - 0.5) { p.y = s.y + s.h + ph; p.vy = 0; }
    }
    if (p.cling) { p.g = false; }
  }
  draw(c) {
    const t = this.t, cx = Math.round(this.cam.x), p = this.p;
    // warm macro-photo backdrop: out-of-focus bokeh + giant slow feather shadows
    const bands = ['#2a1608', '#3a1e0c', '#4e2a10', '#68381a', '#84501e', '#a06a2c']; for (let i = 0; i < 6; i++) R(c, 0, i * 38, W, 38, bands[i]);
    for (const m of this.motes) { const x = ((m.x - cx * m.sp - t * 0.05 * m.sp) % (W + 80) + W + 80) % (W + 80) - 40; c.globalAlpha = 0.12 + m.sp * 0.2; ell(c, x, m.y, m.s, m.s, '#f8d890'); } c.globalAlpha = 1;
    for (let k = 0; k < 4; k++) { const bx = ((k * 260 - cx * 0.3 - t * 0.1) % 1040 + 1040) % 1040 - 120; c.globalAlpha = 0.25; poly(c, [bx, 0, bx + 60, 0, bx + 220, 230, bx + 150, 230], '#1a0a04'); c.globalAlpha = 1; }
    // far bristle forest (parallax)
    for (let k = -1; k < 12; k++) { const bx = Math.round(k * 80 - (cx * 0.5) % 80), h = 90 + hash(k + Math.floor(cx * 0.5 / 80)) * 60; line(c, bx, 175, bx + Math.sin(t / 60 + k) * 3, 175 - h, '#6a3a18', 3); line(c, bx + 1, 175, bx + 1, 175 - h + 4, '#8a5a2a'); }
    // preen warning
    const b = this.bill;
    if (b.st === 'warn') { const a = (t >> 2) % 2 ? 0.35 : 0.18; c.globalAlpha = a; R(c, 0, 0, W, 8, '#000'); R(c, 0, 0, W, MITE.BILLBOT, '#000'); c.globalAlpha = 1; text(c, 'PREENING! HIDE IN A SLOT', W / 2, 20, '#ffe040', 8, 'c'); }
    // solids
    for (const s of this.S) {
      const x = s.x - cx, y = s.y; if (x > W + 10 || x + s.w < -10) continue;
      if (s.kind === 'plate' || s.kind === 'skin' || s.kind === 'slick') {
        const top = s.kind === 'skin' ? '#e8708a' : s.kind === 'slick' ? '#d8b040' : '#b87a34', body = s.kind === 'skin' ? '#a8405a' : s.kind === 'slick' ? '#a07820' : '#7a4a1e';
        R(c, x, y, s.w, s.h, body); R(c, x, y, s.w, 3, top); R(c, x, y + 3, s.w, 1, '#e8c070');
        for (let k = 0; k < s.w; k += 2) { const h = hash(s.x + k); if (h > 0.8) P(c, x + k, y + 5 + ((h * 90) | 0) % 30, '#5a3414'); if (h < 0.05) R(c, x + k, y + 6, 2, 2, '#3a200c'); }   // pores
        for (let k = 14; k < s.w; k += 26) { line(c, x + k, y + 4, x + k - 6, y + 30, '#946028'); }                                                            // chitin ridges
        if (s.kind === 'slick') for (let k = 0; k < s.w; k += 5) P(c, x + k, y, (t + k) % 20 < 3 ? '#fff0b0' : '#f0d060');
      } else if (s.kind === 'slot') { R(c, x, y - 28, s.w, 48, '#1a0804'); R(c, x + 2, y + 6, s.w - 4, 14, '#3a1208'); P(c, x + 4, y + 4, '#e08a4a'); P(c, x + s.w - 5, y + 3, '#e08a4a'); }
      else if (s.kind === 'bristle') { const sw = Math.round(Math.sin(t / 50 + s.x) * 1.5); for (let k = 0; k < s.h; k += 2) { const o = Math.round(sw * (1 - k / s.h)); R(c, x + o + (s.h - k) * 0, y + k, s.w, 2, k % 8 < 4 ? '#8a5a2a' : '#6a4018'); } for (let k = 6; k < s.h; k += 12) { line(c, x + 3, y + k, x + 11, y + k - 4, '#a87a44'); line(c, x + 3, y + k, x - 6, y + k - 4, '#a87a44'); } }
      else if (s.kind === 'barb') { R(c, x, y, s.w, 5, '#a8783a'); R(c, x, y, s.w, 1, '#e0b068'); for (let k = 2; k < s.w; k += 4) line(c, x + k, y + 5, x + k - 2, y + 9, '#8a5a2a'); }
      else if (s.kind === 'comb') { R(c, x, y, s.w, 3, '#8a5a2a'); for (let k = 1; k < s.w; k += 3) R(c, x + k, y + 3, 1, 5, '#c89a58'); }
    }
    // bacterial colony patch (shrink again)
    { const bx = this.pip.x - cx, by = this.pip.y; for (let k = 0; k < 7; k++) { const a = k * 0.9 + t / 40; ell(c, bx + Math.cos(a) * 7, by - 2 + Math.sin(a) * 2, 3, 2.4, this.pipDone ? '#4a6a5a' : '#48d8a0'); } if (!this.pipDone) { c.globalAlpha = 0.4 + 0.3 * Math.sin(t / 10); c.strokeStyle = '#a8ffd0'; c.beginPath(); c.arc(bx, by - 2, 14 + (t % 30) / 3, 0, 7); c.stroke(); c.globalAlpha = 1; text(c, 'UP: SHRINK', bx, by - 34, '#a8ffd0', 8, 'c'); } else text(c, 'ROTTING', bx, by - 26, '#8aa898', 8, 'c'); }
    // nostril goal
    const nx = this.noseX - cx; ell(c, nx, 160, 16, 24, '#3a1410'); ell(c, nx, 160, 12, 20, '#12060a'); for (let k = -8; k < 9; k += 4) line(c, nx + k, 140, nx + k * 1.4, 128, '#8a5a2a'); text(c, 'NOSTRIL', nx, 116, '#ffe040', 8, 'c'); text(c, 'UP', nx, 124, '#fff', 8, 'c');
    // predators
    for (const e of this.preds) { if (e.dead) continue; const f = Math.floor(t / (e.st === 'dash' ? 2 : 6)) % 4; const flip = e.dir < 0; spr(c, SPR.mite.pred[f], e.x - cx + (e.st === 'wind' ? (t % 2) * 2 - 1 : 0), e.y + 3, flip); if (e.st === 'wind') text(c, '!', e.x - cx, e.y - 26, '#ff4040', 8, 'c'); }
    // the mite
    if (!p.dead) { if (!p.inv || (t >> 2) % 2) { const moving = Math.abs(p.vx) > 0.1 || p.cling && (Input.down('up') || Input.down('down')); const f = Math.floor(t / 4) % 4; spr(c, p.flat ? SPR.mite.flat[moving ? f : 0] : SPR.mite.me[moving ? f : 0], p.x - cx, p.y + 3, p.face < 0, 1, p.cling ? -Math.PI / 2 * p.cling * -1 : 0); } }
    FX.draw(c, cx, 0);
    // preen bill sweeping across
    if (b.st === 'sweep') { const bx = b.x - cx; poly(c, [bx - 40, 0, bx + 10, 0, bx + 34, MITE.BILLBOT, bx - 30, MITE.BILLBOT], '#e8a028'); poly(c, [bx - 40, 0, bx - 20, 0, bx - 10, MITE.BILLBOT, bx - 30, MITE.BILLBOT], '#f8c850'); R(c, bx + 30, MITE.BILLBOT - 4, 6, 4, '#5a3410'); }
    Light.post(c, 'mite', { x: cx }, this.t);
    // HUD
    c.globalAlpha = 0.6; R(c, 4, 4, 128, 40, '#120c18'); c.globalAlpha = 1;
    text(c, 'MITE SCALE', 8, 8, '#ffe040'); text(c, 'HOST TIME 0.25x', 8, 20, '#c8c0d8');
    R(c, 8, 34, 100, 4, '#3a2a4a'); R(c, 8, 34, Math.max(0, p.stam / 90 * 100), 4, p.stam < 25 ? '#ff5a5a' : '#a8e65a');
    text(c, touchUI() ? 'PAD MOVE  JUMP  HOLD CLING  DOWN FLAT' : 'ARROWS MOVE  Z JUMP  HOLD X CLING  DOWN FLAT', W / 2, H - 10, '#c8c0d8', 8, 'c');
    if (this.msg) text(c, this.msg, W / 2, 80, '#ffe040', 16, 'c');
    if (this.fade > 0) { c.globalAlpha = this.fade; R(c, 0, 0, W, H, this.done ? '#000' : '#2a1608'); c.globalAlpha = 1; }
  }
}
