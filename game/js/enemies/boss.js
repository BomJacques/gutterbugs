'use strict';
// Shared boss damage rules. A boss lists its hurt parts; the weak spot takes a full hit, the rest of the body takes chip damage,
// so every hero attack does something, and the weak spot (helmet / collar / open tongue) is still the fast way to win.
const BOSS_CHIP = 0.12;     // any hit on the body
const BOSS_OPEN = 0.5;     // melee / high strike on the weak spot while the boss is open (stomps are still a full 1)
function bossCheckAttack(S, B, at) {
  if (at.hits.has(B)) return;
  for (const part of B.hurtParts()) {
    if (!overlap(at, part.box)) continue;
    at.hits.add(B);
    if (part.chip || !B.isOpen()) B.damage(S, (at.kind === 'stink' ? BOSS_CHIP / 2 : BOSS_CHIP) * (at.hi ? 1.5 : 1), false, true);
    else B.damage(S, BOSS_OPEN * (G.power >= 2 ? 2 : 1));
    if (at.proj) at.life = 0;
    return;
  }
}
// ===== Zone 1 boss: RATTICUS, a sewer rat in Baron Squawk's mind-helmet =====
// Scale: rat ~25cm (300px) vs ~1.3cm hero. Only the front half fits the arena.
class Ratticus {
  constructor(S, arena) {
    this.S = S; this.a = arena;
    this.hp = this.maxHp = G.mynaRot ? 7 : 8;   // feather rot / infection leaves its allies weaker
    this.hx = arena.x1 + 120; this.hy = GY; this.headUp = 0;
    this.state = 'enter'; this.st = 150; this.t = 0; this.inv = 0;
    this.cycle = ['lunge', 'slam', 'spit', 'lunge', 'spit', 'slam']; this.ci = 0;
    this.paw = null; this.blobs = []; this.rocks = []; this.sludge = [];
    this.mouth = 0; this.eyeFlash = 0; this.done = false; this.defeated = false;
    this.roachT = 0;
  }
  get angry() { return this.hp <= 4; }
  headBox() { return { x: this.hx - 46, y: this.hy - 34 - this.headUp, w: 72, h: 34 }; }   // snout/face (hurts)
  weakBox() { return { x: this.hx - 22, y: this.hy - 52 - this.headUp, w: 40, h: 20 }; }   // helmet (weak spot)
  update(S) {
    const P_ = S.player, A = this.a;
    this.t++; if (this.inv > 0) this.inv--; if (this.eyeFlash > 0) this.eyeFlash--;
    const sp = this.angry ? 1.35 : 1;
    switch (this.state) {
      case 'enter':
        this.hx = lerp(this.hx, A.x0 + 300, 0.03);
        if (this.st === 120) { sfx('roar'); S.shake = 30; FX.popText(A.x0 + 280, GY - 90, 'SQUEEEK!!', '#ff6060'); if (G.mynaDebuff || G.mynaRot) FX.popText(A.x0 + 280, GY - 110, (G.mynaRot ? 'ROTTING' : '') + (G.mynaRot && G.mynaDebuff ? ' + ' : '') + (G.mynaDebuff ? 'ITCHY' : ''), '#6adca0'); }
        if (--this.st <= 0) this.next(60);
        break;
      case 'idle':
        this.hx = lerp(this.hx, A.x0 + 300, 0.05); this.headUp = lerp(this.headUp, 6 + Math.sin(this.t / 12) * 4, 0.1);
        if (--this.st <= 0) { this.state = this.cycle[this.ci++ % this.cycle.length]; this.st = 0; this.sub = 0; }
        break;
      case 'lunge':
        if (this.sub === 0) { this.hx = lerp(this.hx, A.x0 + 340, 0.1); this.headUp = lerp(this.headUp, 0, 0.2); this.eyeFlash = 2; if (++this.st > 34 / sp) { this.sub = 1; sfx('roar'); } }
        else if (this.sub === 1) { this.hx -= 6.5 * sp; if (this.t % 4 === 0) FX.burst(this.hx + 20, GY, 2, ['#d8d2c4', '#a8a294'], 1.5); if (this.hx < A.x0 + 70) { this.hx = A.x0 + 70; this.sub = 2; this.st = 0; sfx('thud'); S.shake = 12; } }
        else if (this.sub === 2) { this.headUp = 0; if (++this.st > (this.angry ? 80 : 110) + (G.mynaRot ? 30 : 0)) this.sub = 3; }
        else { this.hx += 2.2 * sp; if (this.hx >= A.x0 + 300) this.next(); }
        break;
      case 'slam':
        this.headUp = lerp(this.headUp, 34, 0.1);
        if (!this.paw) { this.paw = { x: P_.x, y: -60, t: 0, n: this.angry ? 3 : 2 }; }
        else {
          const pw = this.paw; pw.t++;
          if (pw.t < 44 / sp) { pw.x = lerp(pw.x, clamp(P_.x, A.x0 + 30, A.x1 - 60), 0.08); pw.y = -60; }
          else if (pw.t < 52 / sp) { pw.y = lerp(pw.y, GY, 0.5); }
          else if (!pw.hit) {
            pw.y = GY; pw.hit = true; sfx('thud'); S.shake = 14;
            FX.burst(pw.x, GY, 14, ['#d8d2c4', '#8a857a', '#6a4a2a'], 2.6);
            this.rocks.push({ x: pw.x - 24, y: GY - 6, vx: -2.4 }, { x: pw.x + 24, y: GY - 6, vx: 2.4 });
          } else if (pw.t > 80 / sp) {
            pw.y -= 8;
            if (pw.y < -60) { if (--pw.n > 0) { pw.t = 0; pw.hit = false; } else { this.paw = null; this.next(); } }
          }
        }
        break;
      case 'spit':
        this.headUp = lerp(this.headUp, 40, 0.12);
        this.st++;
        this.mouth = this.st % 40 > 20 ? 1 : 0;
        if (this.st % (this.angry ? 26 : 36) === 20) {
          const mx = this.hx - 44, my = this.hy - 18 - this.headUp;
          const tx = clamp(P_.x + (Math.random() - 0.5) * 80, A.x0 + 10, A.x1 - 10);
          const T = 54;
          this.blobs.push({ x: mx, y: my, vx: (tx - mx) / T, vy: ((GY - my) - 0.5 * 0.16 * T * T) / T });
          sfx('splash');
        }
        if (this.st > (this.angry ? 110 : 130)) { this.mouth = 0; this.next(); }
        break;
      case 'defeat':
        this.st++;
        if (this.st % 6 === 0 && this.st < 80) { FX.burst(this.hx - 4 + (Math.random() - 0.5) * 30, this.hy - 46 - this.headUp, 8, ['#ffffff', GLOW, '#ffd060', '#8a96a8'], 3); sfx('bosshit'); }
        if (this.st === 80) { FX.popText(this.hx, this.hy - 80, 'squeak?', '#ffffff'); sfx('free'); }
        if (this.st > 120) this.hx += 3;
        if (this.st > 200) { this.done = true; }
        break;
    }
    // angry: summon a roach every so often
    if (this.angry && this.state !== 'defeat' && this.state !== 'enter') {
      if (++this.roachT > 420 && !S.enemies.some(e => e.type === 'roach' && !e.dead)) {
        this.roachT = 0;
        const e = new Enemy({ type: 'roach', x: A.x1 - 20, y: GY }); e.dir = -1; e.active = true; S.enemies.push(e);
      }
    }
    // projectiles
    for (const b of this.blobs) {
      b.vy += 0.16; b.x += b.vx; b.y += b.vy;
      if (b.y >= GY) { b.dead = true; this.sludge.push({ x: b.x, life: 150 }); FX.burst(b.x, GY - 2, 8, ['#6a7a2a', '#8a9a3a', '#4a5a1a'], 1.6); }
      if (overlap({ x: b.x - 4, y: b.y - 4, w: 8, h: 8 }, P_.box())) { P_.hit(S, b.x); b.dead = true; }
    }
    this.blobs = this.blobs.filter(b => !b.dead);
    for (const s of this.sludge) { s.life--; if (P_.grounded && Math.abs(P_.x - s.x) < 13 && s.life > 10) P_.hit(S, s.x); }
    this.sludge = this.sludge.filter(s => s.life > 0);
    for (const r of this.rocks) { r.x += r.vx; if (r.x < A.x0 - 20 || r.x > A.x1 + 20) r.dead = true; if (overlap({ x: r.x - 5, y: r.y - 4, w: 10, h: 10 }, P_.box())) P_.hit(S, r.x); }
    this.rocks = this.rocks.filter(r => !r.dead);
    if (this.paw && this.paw.y > GY - 70 && !this.paw.hit) { if (Math.abs(P_.x - this.paw.x) < 26 && P_.y > this.paw.y - 30) P_.hit(S, this.paw.x); }
    // contact damage (not while dazed on the ground, then the head is safe to stand on)
    if (this.state !== 'defeat' && this.state !== 'enter') {
      const pb = P_.box();
      const dazed = this.state === 'lunge' && this.sub === 2;
      // stomp on the helmet
      if (P_.vy > 0 && !P_.grounded && overlap(pb, this.weakBox())) { this.damage(S, 1, true); P_.vy = -4.2; P_.jumping = false; }
      else if (!dazed && overlap(pb, this.headBox())) P_.hit(S, this.hx);
    }
  }
  next(delay) { this.state = 'idle'; this.st = delay || (this.angry ? 34 : 56); }
  damage(S, n, stomp, chip) {
    if (this.inv > 0 || this.state === 'defeat' || this.state === 'enter') return;
    this.hp -= n; this.inv = chip ? 16 : 32; sfx(chip ? 'stomp' : 'bosshit'); S.shake = chip ? 2 : 6;
    FX.burst(this.hx - 20, this.hy - 30 - this.headUp, chip ? 4 : 10, ['#ffffff', '#ffd060', GLOW], chip ? 1.6 : 2.4);
    G.score += chip ? 20 : 100;
    if (this.hp <= 0) {
      this.hp = 0; this.state = 'defeat'; this.st = 0; this.paw = null; this.blobs = []; this.defeated = true;
      G.score += 5000; FX.popText(this.hx, this.hy - 100, '5000', '#ffe040');
      AU.stop();
      for (const e of S.enemies) if (!e.dead) e.hit(99, S);
    }
  }
  // player attacks: helmet = full hit, snout/head = chip (web hits the head for a full hit, as before)
  hurtParts() { return [{ box: this.weakBox() }, { box: this.headBox(), chip: true }]; }
  isOpen() { return this.state === 'lunge' && this.sub === 2; }   // dazed: the helmet is exposed
  checkAttack(S, at) { bossCheckAttack(S, this, at); }
  draw(c, cam, t) {
    const A = this.a, cx = cam.x, cy = cam.y;
    // council storm-drain mouth in the kerb (the rat's lair)
    const mx = A.x1 - 150 - cx;
    R(c, mx, GY - 96 - cy, 170, 96, '#3a3a3e');
    R(c, mx + 4, GY - 92 - cy, 162, 92, '#0c0c0e');
    R(c, mx, GY - 100 - cy, 170, 6, '#8a8a90');
    for (let i = 0; i < 8; i++) R(c, mx + 8 + i * 20, GY - 92 - cy, 3, 12, '#1a1a1e');
    const flick = this.inv > 0 && (t >> 1) % 2;
    const hx = Math.round(this.hx - cx), hy = Math.round(this.hy - cy - this.headUp);
    // body: huge, stretching back into the drain mouth
    const body = flick ? '#ffffff' : '#6e625a', bodyD = flick ? '#e0e0e0' : '#544a44', bodyL = flick ? '#ffffff' : '#8a7e74';
    ell(c, hx + 120, GY - cy - 46, 104, 52, '#1a1210');
    ell(c, hx + 120, GY - cy - 46, 102, 50, body);
    for (let i = 0; i < 26; i++) line(c, hx + 40 + i * 7, GY - cy - 90 + (i % 3) * 3, hx + 44 + i * 7, GY - cy - 82 + (i % 3) * 3, bodyD);
    ell(c, hx + 110, GY - cy - 74, 70, 12, bodyL);
    // forepaw (pink, giant)
    const pawx = this.paw ? null : hx + 6;
    if (pawx !== null) { ell(c, pawx, GY - cy - 4, 14, 6, '#d88a8a'); for (let i = 0; i < 4; i++) line(c, pawx - 12 + i * 6, GY - cy - 2, pawx - 16 + i * 6, GY - cy + 2, '#f4e0d0', 2); }
    // neck
    ell(c, hx + 34, hy - 26, 34, 26, body);
    // head
    ell(c, hx, hy - 20, 31, 21, '#1a1210');
    ell(c, hx, hy - 20, 30, 20, body);
    poly(c, [hx - 20, hy - 34, hx - 52, hy - 10, hx - 48, hy - 4, hx - 10, hy - 4], body);
    ell(c, hx - 6, hy - 30, 18, 6, bodyL);
    // nose + whiskers
    ell(c, hx - 50, hy - 9, 4, 3, '#e87a8a');
    for (let k = -1; k <= 1; k++) { line(c, hx - 44, hy - 10, hx - 70, hy - 14 + k * 6, '#e8e0d8'); }
    // incisors + mouth
    R(c, hx - 44, hy - 4, 3, 5 + this.mouth * 3, '#f0d040'); R(c, hx - 41, hy - 4, 3, 5 + this.mouth * 3, '#e0c030');
    if (this.mouth) ell(c, hx - 34, hy - 2, 8, 4, '#3a0a10');
    // ear
    ell(c, hx + 16, hy - 40, 12, 12, '#1a1210'); ell(c, hx + 16, hy - 40, 11, 11, body); ell(c, hx + 16, hy - 39, 7, 7, '#e09aa0');
    // eye (hypnotised glow, or normal when freed)
    const eyeCol = this.state === 'defeat' && this.st > 80 ? '#1a0a0a' : (this.eyeFlash > 0 && (t >> 1) % 2 ? '#ff2020' : GLOW);
    ell(c, hx - 16, hy - 24, 5, 5, '#1a0a0a'); ell(c, hx - 16, hy - 24, 4, 4, eyeCol); P(c, hx - 18, hy - 26, '#ffffff');
    // mind-helmet (weak spot)
    if (!(this.state === 'defeat' && this.st > 40)) {
      const hc = flick ? '#ffffff' : '#8a96a8';
      ell(c, hx - 2, hy - 38, 21, 9, '#2a2a34'); ell(c, hx - 2, hy - 38, 20, 8, hc); ell(c, hx - 6, hy - 41, 12, 3, '#c8d0dc');
      R(c, hx - 18, hy - 34, 32, 3, '#5a6070');
      line(c, hx - 6, hy - 46, hx - 14, hy - 62, '#5a6070', 2);
      const bl = (t >> 3) % 2 ? '#e070ff' : '#7a3aa0';
      ell(c, hx - 15, hy - 64, 4, 4, bl); P(c, hx - 16, hy - 65, '#ffffff');
    }
    // dazed stars
    if (this.state === 'lunge' && this.sub === 2) for (let i = 0; i < 3; i++) { const a = t / 10 + i * 2.1; text(c, '*', hx + Math.cos(a) * 22, hy - 64 + Math.sin(a) * 5, '#ffe040', 8, 'c'); }
    // paw slam from above
    if (this.paw) {
      const px = this.paw.x - cx, py = this.paw.y - cy;
      if (!this.paw.hit) { c.globalAlpha = 0.4; ell(c, px, GY - cy + 2, 24, 4, '#000'); c.globalAlpha = 1; }
      R(c, px - 14, py - 200, 28, 180, body); R(c, px - 14, py - 200, 4, 180, bodyL);
      ell(c, px, py - 12, 22, 12, '#d88a8a');
      for (let i = 0; i < 5; i++) line(c, px - 18 + i * 9, py - 4, px - 20 + i * 9, py + 3, '#f4e0d0', 2);
    }
    for (const b of this.blobs) { ell(c, b.x - cx, b.y - cy, 5, 4, '#4a5a1a'); ell(c, b.x - cx - 1, b.y - cy - 1, 3, 2, '#9aaa4a'); }
    for (const s of this.sludge) { c.globalAlpha = Math.min(1, s.life / 30); ell(c, s.x - cx, GY - cy, 13, 3, '#5a6a2a'); ell(c, s.x - cx - 3, GY - cy - 1, 5, 1, '#9aaa4a'); c.globalAlpha = 1; }
    for (const r of this.rocks) { ell(c, r.x - cx, r.y - cy, 5, 4, '#7a756c'); P(c, r.x - cx - 2, r.y - cy - 2, '#c4bfb2'); }
  }
  drawHUD(c) {
    text(c, 'RATTICUS', W / 2, 26, '#ffffff', 8, 'c');
    R(c, W / 2 - 60, 36, 120, 6, '#1a1218');
    R(c, W / 2 - 59, 37, 118 * this.hp / this.maxHp, 4, this.angry ? '#ff4040' : '#d27bff');
  }
}
