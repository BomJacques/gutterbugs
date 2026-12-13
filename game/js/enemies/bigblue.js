'use strict';
// ===== Zone 2 boss: BIG BLUE, a blue-tongue lizard wearing Baron Squawk's hypno-collar =====
// Scale: lizard ~450mm vs ~13mm hero - only the head and forelegs fit under the clothesline.
// Real behaviour used: the blue-tongue's threat display (gaping pink mouth, flashing cobalt tongue, hissing),
// a slow heavy lunge, and a thick tail swipe. It's not venomous - it bluffs, then bites.
// Pattern: TONGUE FLASH (jump the lash; while the tongue lies out it's safe and is the weak spot)
//          LUNGE (jump the snout; dazed afterwards -> stomp the hypno-collar)
//          phase 2 (hp <= 4): TAIL SWEEP across the low ground + Baron Squawk dives in
class BigBlue {
  constructor(S, arena) {
    this.S = S; this.a = arena;
    this.hp = this.maxHp = G.mynaRot ? 7 : 8;
    this.hx = arena.x1 + 160; this.hy = GY; this.headUp = 0;
    this.state = 'enter'; this.st = 160; this.sub = 0; this.t = 0; this.inv = 0;
    this.cycle = ['tongue', 'lunge', 'tongue', 'tail', 'lunge', 'tongue']; this.ci = 0;
    this.tongue = 0; this.tongueOut = false; this.mouth = 0; this.tail = null; this.done = false; this.defeated = false; this.mynaT = 0;
  }
  get angry() { return this.hp <= 4; }
  headBox() { return { x: this.hx - 58, y: this.hy - 40 - this.headUp, w: 70, h: 40 }; }
  collarBox() { return { x: this.hx + 4, y: this.hy - 58 - this.headUp, w: 34, h: 18 }; }
  tongueBox() { return { x: this.hx - 58 - this.tongue, y: this.hy - 8, w: this.tongue, h: 8 }; }
  update(S) {
    const P_ = S.player, A = this.a, sp = this.angry ? 1.3 : 1;
    this.t++; if (this.inv > 0) this.inv--;
    const home = A.x0 + 330;
    switch (this.state) {
      case 'enter':
        this.hx = lerp(this.hx, home, 0.025);
        if (this.st === 120) { sfx('roar'); S.shake = 24; FX.popText(A.x0 + 300, GY - 100, 'HSSSSS!!', '#6aa0ff'); if (G.mynaDebuff || G.mynaRot) FX.popText(A.x0 + 300, GY - 120, (G.mynaRot ? 'ROTTING' : '') + (G.mynaRot && G.mynaDebuff ? ' + ' : '') + (G.mynaDebuff ? 'ITCHY' : ''), '#6adca0'); }
        if (--this.st <= 0) this.next(60);
        break;
      case 'idle':
        this.hx = lerp(this.hx, home, 0.05); this.headUp = lerp(this.headUp, 4 + Math.sin(this.t / 14) * 3, 0.1);
        if (--this.st <= 0) { this.state = this.cycle[this.ci++ % this.cycle.length]; if (this.state === 'tail' && !this.angry) this.state = 'lunge'; this.st = 0; this.sub = 0; }
        break;
      case 'tongue': // gape + hiss (telegraph), lash along the ground, then the tongue lies out
        this.st++;
        if (this.sub === 0) { this.mouth = 1; this.headUp = lerp(this.headUp, 0, 0.2); if (this.st % 8 === 0) sfx('spray'); if (this.st > 44 / sp) { this.sub = 1; this.st = 0; } }
        else if (this.sub === 1) { this.tongue = Math.min(240, this.tongue + 16 * sp); this.tongueOut = false; if (this.tongue >= 240) { this.sub = 2; this.st = 0; S.shake = 4; } }
        else if (this.sub === 2) { this.tongueOut = true; if (this.st > (this.angry ? 60 : 90) + (G.mynaRot ? 30 : 0)) { this.sub = 3; this.tongueOut = false; } }
        else { this.tongue = Math.max(0, this.tongue - 10); if (!this.tongue) { this.mouth = 0; this.next(); } }
        break;
      case 'lunge':
        if (this.sub === 0) { this.hx = lerp(this.hx, home + 50, 0.08); this.headUp = lerp(this.headUp, 10, 0.2); if (++this.st > 40 / sp) { this.sub = 1; sfx('roar'); } }
        else if (this.sub === 1) { this.hx -= 6 * sp; if (this.t % 4 === 0) FX.burst(this.hx + 30, GY, 2, ['#7a5636', '#4e9a34'], 1.5); if (this.hx < A.x0 + 90) { this.hx = A.x0 + 90; this.sub = 2; this.st = 0; sfx('thud'); S.shake = 14; } }
        else if (this.sub === 2) { this.headUp = lerp(this.headUp, -6, 0.3); if (++this.st > (this.angry ? 80 : 110) + (G.mynaRot ? 30 : 0)) this.sub = 3; }
        else { this.hx += 2 * sp; if (this.hx >= home) this.next(); }
        break;
      case 'tail': // the tail sweeps in from the left along the lawn
        if (!this.tail) { this.tail = { x: A.x0 - 160, t: 0 }; FX.popText(A.x0 + 40, GY - 60, '!', '#ff4040'); }
        else {
          const tl = this.tail; tl.t++;
          if (tl.t > 30) tl.x += 5.5 * sp;
          if (!P_.dead && P_.y > GY - 16 && P_.x > tl.x && P_.x < tl.x + 160) P_.hit(S, tl.x + 160);
          if (tl.x > A.x1 + 40) { this.tail = null; this.next(); }
        }
        break;
      case 'defeat':
        this.st++;
        if (this.st % 6 === 0 && this.st < 80) { FX.burst(this.hx + 20 + (Math.random() - 0.5) * 30, this.hy - 50 - this.headUp, 8, ['#ffffff', GLOW, '#6aa0ff'], 3); sfx('bosshit'); }
        if (this.st === 80) { FX.popText(this.hx, this.hy - 90, '...blep?', '#ffffff'); sfx('free'); }
        if (this.st > 120) this.hx += 2.5;
        if (this.st > 220) this.done = true;
        break;
    }
    if (this.angry && this.state !== 'defeat' && ++this.mynaT > (G.mynaDebuff ? 900 : 600)) { this.mynaT = 0; S.swoops.push(new MynaSwoop(S, 1)); }
    // the extending tongue hurts; a resting tongue is a target you can stand on
    if (this.state === 'tongue' && this.sub === 1 && !P_.dead && overlap(P_.box(), this.tongueBox())) P_.hit(S, this.hx);
    if (this.state !== 'defeat' && this.state !== 'enter') {
      const pb = P_.box(), dazed = this.state === 'lunge' && this.sub === 2;
      if (dazed && P_.vy > 0 && !P_.grounded && overlap(pb, this.collarBox())) { this.damage(S, 1); P_.vy = -4.4; P_.jumping = false; }
      else if (this.tongueOut && P_.vy > 0 && !P_.grounded && overlap(pb, this.tongueBox())) { this.damage(S, 1); P_.vy = -4; P_.jumping = false; }
      else if (!dazed && overlap(pb, this.headBox())) P_.hit(S, this.hx);
    }
  }
  next(delay) { this.state = 'idle'; this.st = delay || (this.angry ? 34 : 56); this.mouth = 0; }
  damage(S, n, stomp, chip) {
    if (this.inv > 0 || this.state === 'defeat' || this.state === 'enter') return;
    this.hp -= n; this.inv = chip ? 16 : 32; sfx(chip ? 'stomp' : 'bosshit'); S.shake = chip ? 2 : 6; G.score += chip ? 20 : 100;
    FX.burst(this.hx - 20, this.hy - 30 - this.headUp, chip ? 4 : 10, ['#ffffff', '#6aa0ff', GLOW], chip ? 1.6 : 2.4);
    if (this.tongueOut && !chip) { this.sub = 3; this.tongueOut = false; }
    if (this.hp <= 0) {
      this.hp = 0; this.state = 'defeat'; this.st = 0; this.tongue = 0; this.tail = null; this.defeated = true;
      G.score += 5000; FX.popText(this.hx, this.hy - 110, '5000', '#ffe040'); AU.stop();
      for (const e of S.enemies) if (!e.dead) e.hit(99, S);
    }
  }
  hurtParts() {
    const dazed = this.state === 'lunge' && this.sub === 2, parts = [];
    if (dazed) parts.push({ box: this.collarBox() });
    if (this.tongueOut) parts.push({ box: this.tongueBox() });
    parts.push({ box: this.headBox(), chip: true }, { box: { x: this.hx + 30, y: this.hy - 36, w: 130, h: 36 }, chip: true });
    return parts;
  }
  isOpen() { return (this.state === 'lunge' && this.sub === 2) || this.tongueOut; }
  checkAttack(S, at) { bossCheckAttack(S, this, at); }
  draw(c, cam, t) {
    const A = this.a, cx = cam.x, cy = cam.y;
    // Hills Hoist mast + a pegged sheet's shadow drifting over the arena
    const mx = A.x0 + 250 - cx; R(c, mx, -200 - cy, 6, GY + 200, '#8a8e94'); R(c, mx + 1, -200 - cy, 2, GY + 200, '#b0b4ba');
    c.globalAlpha = 0.15; R(c, A.x0 + 120 + Math.sin(t / 90) * 60 - cx, GY - 4 - cy, 180, 6, '#000'); c.globalAlpha = 1;
    const flick = this.inv > 0 && (t >> 1) % 2;
    const hx = Math.round(this.hx - cx), hy = Math.round(this.hy - cy - this.headUp), gy = GY - cy;
    const sk = flick ? '#ffffff' : '#9a8a70', band = flick ? '#e0e0e0' : '#4a3a2a', belly = flick ? '#ffffff' : '#c8b898';
    // body stretching off to the right, dark bands across the back
    ell(c, hx + 150, gy - 34, 130, 36, '#1a140e'); ell(c, hx + 150, gy - 34, 128, 34, sk);
    for (let i = 0; i < 7; i++) { const bx = hx + 60 + i * 30; poly(c, [bx, gy - 66, bx + 14, gy - 66, bx + 18, gy - 8, bx + 4, gy - 8], band); }
    ell(c, hx + 140, gy - 6, 110, 6, belly);
    for (let i = 0; i < 40; i++) { const sx = hx + 30 + (i * 37) % 240, sy = gy - 60 + (i * 13) % 50; P(c, sx, sy, shade(sk, 0.8)); }
    // forelegs (short, stubby - real blue-tongues have tiny legs)
    for (const lx of [hx + 40, hx + 90]) { R(c, lx, gy - 16, 10, 14, sk); for (let k = 0; k < 4; k++) line(c, lx - 2 + k * 4, gy - 2, lx - 4 + k * 4, gy + 1, band); }
    // head: broad triangular
    ell(c, hx, hy - 22, 40, 24, '#1a140e'); ell(c, hx, hy - 22, 39, 23, sk);
    poly(c, [hx - 30, hy - 36, hx - 64, hy - 14, hx - 60, hy - 2, hx - 20, hy - 2], sk);
    ell(c, hx - 8, hy - 36, 22, 6, shade(sk, 1.15));
    line(c, hx - 10, hy - 24, hx + 20, hy - 26, band, 2);                       // dark eye stripe
    // mouth + tongue
    if (this.mouth) { poly(c, [hx - 62, hy - 8, hx - 20, hy - 10, hx - 24, hy + 2, hx - 60, hy - 2], '#e88aa0'); line(c, hx - 60, hy - 4, hx - 24, hy - 4, '#b04a6a'); }
    if (this.tongue > 0) {
      const tx = hx - 58, tl = Math.round(this.tongue), ty = gy - 4;
      for (let k = 0; k < tl; k += 2) { const yy = Math.round(lerp(hy - 6, ty, Math.min(1, k / 30))); R(c, tx - k, yy, 2, 5, '#2a3ac0'); R(c, tx - k, yy, 2, 1, '#5a7aff'); }
      poly(c, [tx - tl, ty, tx - tl - 10, ty - 4, tx - tl - 6, ty + 2], '#2a3ac0'); poly(c, [tx - tl, ty + 3, tx - tl - 10, ty + 6, tx - tl - 6, ty + 2], '#2a3ac0');
      if (this.tongueOut && (t >> 3) % 2) text(c, 'HIT!', tx - tl / 2, ty - 16, '#ffe040', 8, 'c');
    }
    // eye (hypnotised)
    const freed = this.state === 'defeat' && this.st > 80;
    ell(c, hx - 18, hy - 28, 5, 4, '#1a0a0a'); ell(c, hx - 18, hy - 28, 4, 3, freed ? '#2a1a0a' : GLOW); P(c, hx - 20, hy - 30, '#ffffff');
    // hypno-collar (weak spot when dazed)
    if (!(this.state === 'defeat' && this.st > 40)) {
      const cc = flick ? '#ffffff' : '#8a96a8';
      R(c, hx + 6, hy - 46, 30, 36, '#2a2a34'); R(c, hx + 7, hy - 45, 28, 34, cc); R(c, hx + 7, hy - 45, 28, 4, '#c8d0dc');
      const bl = (t >> 3) % 2 ? '#e070ff' : '#7a3aa0'; ell(c, hx + 21, hy - 52, 5, 5, bl); P(c, hx + 19, hy - 54, '#ffffff');
      line(c, hx + 21, hy - 57, hx + 26, hy - 70, '#5a6070', 2);
    }
    if (this.state === 'lunge' && this.sub === 2) for (let i = 0; i < 3; i++) { const a = t / 10 + i * 2.1; text(c, '*', hx + 20 + Math.cos(a) * 24, hy - 76 + Math.sin(a) * 5, '#ffe040', 8, 'c'); }
    // tail sweep
    if (this.tail) {
      const tx = Math.round(this.tail.x - cx);
      if (this.tail.t < 30 && (t >> 2) % 2) { c.globalAlpha = 0.4; R(c, A.x0 - cx, gy - 2, 60, 3, '#ff4040'); c.globalAlpha = 1; }
      for (let k = 0; k < 160; k += 2) { const th = Math.round(14 * (k / 160) + 4); R(c, tx + k, gy - th, 2, th, (k >> 4) % 2 ? sk : band); }
    }
  }
  drawHUD(c) {
    text(c, 'BIG BLUE', W / 2, 26, '#ffffff', 8, 'c');
    R(c, W / 2 - 60, 36, 120, 6, '#1a1218');
    R(c, W / 2 - 59, 37, 118 * this.hp / this.maxHp, 4, this.angry ? '#ff4040' : '#6aa0ff');
  }
}
