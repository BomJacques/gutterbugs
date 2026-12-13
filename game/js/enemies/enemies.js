'use strict';
// ===== Enemies: hypnotised bugs (freed when beaten), hazards, the Myna swoop =====
const EDEF = {
  ant: { w: 22, h: 12, hp: 1, spd: 0.6, score: 100, stomp: true, frames: 4 },
  termite: { w: 14, h: 9, hp: 2, spd: 0.35, score: 100, stomp: true, frames: 4 },
  fly: { w: 14, h: 10, hp: 1, spd: 0.8, score: 100, stomp: true, frames: 2, flying: true },
  roach: { w: 46, h: 16, hp: 3, spd: 0.4, score: 300, stomp: true, frames: 4 },
  tick: { w: 10, h: 8, hp: 1, spd: 0, score: 100, stomp: true, frames: 2 },
  wasp: { w: 16, h: 12, hp: 2, spd: 1, score: 200, stomp: true, frames: 2, flying: true }
};

class Enemy {
  constructor(sp) {
    const d = EDEF[sp.type];
    this.type = sp.type; this.d = d;
    this.x = sp.x; this.y = sp.y; this.y0 = sp.y; this.x0 = sp.x;
    this.w = d.w; this.h = d.h; this.hp = d.hp;
    this.vx = 0; this.vy = 0; this.dir = -1; this.t = (sp.x * 13) % 100;
    this.flash = 0; this.stun = 0; this.state = 'walk'; this.st = 0; this.dead = false; this.grounded = true;
    this.active = false;
  }
  box() { return { x: this.x - this.w / 2, y: this.y - this.h, w: this.w, h: this.h }; }
  update(S) {
    const P_ = S.player, L = S.L;
    this.t++; if (this.flash > 0) this.flash--;
    if (this.stun > 0) { this.stun--; if (!this.d.flying) this.fall(L); return; }
    const dx = P_.x - this.x, adx = Math.abs(dx);
    switch (this.type) {
      case 'ant': case 'termite': {
        let spd = this.d.spd;
        if (this.type === 'termite') {
          if (this.state === 'walk' && adx < 34 && sign(dx) === this.dir && Math.abs(P_.y - this.y) < 16) { this.state = 'snap'; this.st = 14; }
          if (this.state === 'snap') { spd = 2.2; if (--this.st <= 0) { this.state = 'rest'; this.st = 40; } }
          if (this.state === 'rest') { spd = 0; if (--this.st <= 0) this.state = 'walk'; }
        }
        this.walk(L, spd);
        break;
      }
      case 'roach': {
        if (this.state === 'walk') {
          this.walk(L, this.d.spd);
          if (adx < 170 && Math.abs(P_.y - this.y) < 40) { this.state = 'rear'; this.st = 26; this.dir = sign(dx) || -1; }
        } else if (this.state === 'rear') { if (--this.st <= 0) { this.state = 'charge'; this.st = 120; } }
        else if (this.state === 'charge') {
          const hitWall = this.walk(L, 3.2);
          if (this.t % 6 === 0) FX.add({ x: this.x - this.dir * 20, y: this.y - 2, vx: -this.dir * 0.5, vy: -0.4, g: 0, col: '#d8d2c4', size: 2, life: 14 });
          if (hitWall || --this.st <= 0) { this.state = 'walk'; this.dir = -this.dir; }
        }
        break;
      }
      case 'fly': case 'wasp': {
        if (this.state === 'walk') {
          this.x = this.x0 + Math.sin(this.t / 50) * 40;
          this.y = this.y0 + Math.sin(this.t / 13) * 6;
          this.dir = Math.cos(this.t / 50) > 0 ? 1 : -1;
          if (adx < 70 && P_.y > this.y + 20 && this.t % 90 === 0) { this.state = 'dive'; const a = Math.atan2(P_.y - 8 - this.y, dx); this.vx = Math.cos(a) * 2.6; this.vy = Math.sin(a) * 2.6; this.st = 50; this.dir = sign(dx); }
        } else if (this.state === 'dive') {
          this.x += this.vx; this.y += this.vy; this.vy -= 0.06;
          if (--this.st <= 0 || this.y > GY - 6) { this.state = 'ret'; }
        } else { // return to post
          this.x = lerp(this.x, this.x0 + Math.sin(this.t / 50) * 40, 0.04); this.y = lerp(this.y, this.y0, 0.04);
          if (Math.abs(this.y - this.y0) < 2) this.state = 'walk';
        }
        break;
      }
      default: if (ENEMY_AI[this.type]) ENEMY_AI[this.type](this, S, dx, adx); break;
      case 'tick': {
        this.fall(L);
        if (this.grounded && adx < 110 && this.t % 50 === 0) { this.dir = sign(dx) || 1; this.vy = -2.6; this.vx = this.dir * 1.3; this.grounded = false; }
        if (!this.grounded) this.x += this.vx;
        break;
      }
    }
  }
  walk(L, spd) {
    const nx = this.x + this.dir * spd;
    const ahead = groundAt(L, nx + this.dir * this.w / 2);
    const blocked = wallAt(L, nx, this.y, this.w / 2, this.h, this.dir);
    const fp = floorProbe(L, nx, this.w / 2 - 2, this.y - 8, this.y + 8);
    const edge = !floorProbe(L, nx + this.dir * (this.w / 2), 1, this.y - 8, this.y + 8) && isNaN(ahead) || !fp;
    if (blocked || edge) { this.dir = -this.dir; return true; }
    this.x = nx; if (fp) this.y = fp.y;
    return false;
  }
  fall(L) {
    this.vy += 0.18; let ny = this.y + this.vy;
    const f = this.vy >= 0 ? floorProbe(L, this.x, this.w / 2 - 1, this.y - 1, ny) : null;
    if (f) { ny = f.y; this.vy = 0; this.grounded = true; this.vx = 0; } else this.grounded = false;
    this.y = ny;
    if (this.y > GY + 100) this.dead = true;
  }
  hit(dmg, S, kind) {
    if (this.dead) return;
    if (ENEMY_AI[this.type] && !lawnGuard(this, S, kind)) { if (!this.hidden) { sfx('stomp'); FX.burst(this.x, this.y - this.h, 4, ['#ffffff', '#c8c8c8'], 1.4); this.flash = 3; } return; }
    this.hp -= dmg; this.flash = 8;
    if (ENEMY_AI[this.type]) lawnOnHit(this, S);
    if (kind === 'web') this.stun = 70;
    if (this.hp <= 0) {
      this.dead = true;
      S.chain = (S.chain || 0) + 1;
      const pts = this.d.score * Math.min(8, S.chain);
      G.score += pts; FX.popText(this.x, this.y - this.h - 6, String(pts), '#ffffff');
      const fr = SPR.en[this.type]; FX.shatter(fr[0], this.x, this.y + (this.d.flying ? 4 : 3), this.dir < 0, 2.8);
      FX.burst(this.x, this.y - this.h / 2, 8, [GLOW, '#ffffff', '#ffd0ff'], 2.6, 0.05, 18);
      S.hitstop = Math.max(S.hitstop || 0, 4); S.shake = Math.max(S.shake || 0, 4);
      S.freed.push({ type: this.type, x: this.x, y: this.y, dir: sign(this.x - S.player.x) || 1, t: 0, vy: -2 });
      sfx('pop'); setTimeout(() => sfx('free'), 120);
    } else sfx('stomp');
  }
  draw(c, cam, t) {
    const frames = SPR.en[this.type];
    let f = 0;
    if (this.hidden) { if (this.state === 'dust' && (t >> 2) % 2) { ell(c, this.x - cam.x, this.y - cam.y, 8, 2, '#7a5636'); } return; }
    if (LAWN_FRAME[this.type]) f = this.stun ? 0 : LAWN_FRAME[this.type](this, t);
    else if (this.type === 'fly' || this.type === 'wasp') f = [0, 2, 1, 2][(t >> 1) % 4]; // aliased wingbeat shimmer
    else if (this.type === 'tick') f = this.grounded ? 0 : 1;
    else if (!this.stun && this.state !== 'rest' && this.state !== 'rear') f = Math.floor(this.t / (this.state === 'charge' || this.state === 'snap' ? 3 : 7)) % frames.length;
    const img = this.flash > 0 && (t >> 1) % 2 ? frames.flash : frames[f];
    const x = this.x - cam.x, y = this.y - cam.y + (this.d.flying ? 4 : 3);
    const ry = this.state === 'rear' ? -Math.PI / 12 * this.dir : 0;
    spr(c, img, x, y, this.dir < 0, 1, ry || undefined);
    if (this.stun > 0) { for (let i = 0; i < 4; i++) line(c, x - 8 + i * 5, y - this.h - 2, x - 6 + i * 4, y, '#f4f4ff'); }
    if (this.state === 'rear') text(c, '!', x, y - this.h - 14, '#ff4040', 8, 'c');
  }
}

// freed (de-hypnotised) critters scurry home
function updateFreed(S) {
  // quick "freed" hop: pops up and away, gone in ~0.5s so defeat reads instantly
  for (const f of S.freed) { f.t++; f.x += f.dir * 2.4; f.vy += 0.25; f.y += f.vy; }
  S.freed = S.freed.filter(f => f.t < 30);
}
function drawFreed(c, S, cam, t) {
  for (const f of S.freed) {
    if (f.t > 12 && (t >> 1) % 2) continue; // blink out
    // the hypnosis shell shattered (see FX.shatter); the freed bug's heart floats up
    if (f.t < 26) { const hx = f.x - cam.x - f.dir * f.t * 1.6, hy = f.y - cam.y - 20 - f.t * 0.6; ell(c, hx - 2, hy, 2, 2, '#ff6a8a'); ell(c, hx + 2, hy, 2, 2, '#ff6a8a'); poly(c, [hx - 4, hy + 1, hx + 5, hy + 1, hx, hy + 6], '#ff6a8a'); }
  }
}

// ---------- hazards ----------
class Gumnut {
  constructor(x, y) { this.x = x; this.y = y; this.vx = -1.7; this.vy = 0; this.r = 6; this.rot = 0; this.dead = false; }
  update(S) {
    const L = S.L;
    this.vy += 0.2; this.x += this.vx; let ny = this.y + this.vy;
    const f = floorProbe(L, this.x, 3, this.y - 6, ny);
    if (f && this.vy > 0) { ny = f.y; this.vy = this.vy > 1.5 ? -this.vy * 0.4 : 0; }
    this.y = ny; this.rot += this.vx * 0.15;
    if (this.y > GY + 100 || this.x < S.cam.x - 60) this.dead = true;
  }
  box() { return { x: this.x - 5, y: this.y - 11, w: 10, h: 11 }; }
  hit(d, S) { this.dead = true; FX.burst(this.x, this.y - 6, 8, ['#6a4a2a', '#9a7a4a'], 2); G.score += 50; FX.popText(this.x, this.y - 16, '50'); sfx('pop'); }
  draw(c, cam) {
    const x = this.x - cam.x, y = this.y - cam.y - 6;
    ell(c, x, y, 6, 6, '#2a1a0c'); ell(c, x, y, 5, 5, '#6a4a2a');
    const a = this.rot; for (let k = 0; k < 4; k++) P(c, x + Math.cos(a + k * 1.57) * 3, y + Math.sin(a + k * 1.57) * 3, '#3a2410');
    ell(c, x - 2, y - 2, 1, 1, '#9a7a4a');
  }
}

// Baron Squawk swoops down from above: shadow telegraph, then a giant beak strike
class MynaSwoop {
  constructor(S, n) { this.n = n; this.phase = 'wait'; this.t = CFG.myna.firstWait; this.tx = 0; this.dead = false; this.S = S; }
  update(S) {
    const P_ = S.player;
    this.t--;
    if (this.phase === 'wait' && this.t <= 0) {
      this.phase = 'shadow'; this.t = CFG.myna.shadow;
      this.tx = clamp(P_.x + P_.vx * 34, S.cam.x + 30, S.cam.x + W - 30);
      sfx('squawk'); FX.popText(P_.x, P_.y - 40, 'SQUAWK!', '#ffe040');
    } else if (this.phase === 'shadow') {
      if (this.t > CFG.myna.lockAt) this.tx = lerp(this.tx, clamp(P_.x + P_.vx * 20, S.cam.x + 30, S.cam.x + W - 30), CFG.myna.track * (G.mynaDebuff ? 0.6 : 1)); // locks on early: easier to dodge
      if (this.t <= 0) { this.phase = 'strike'; this.t = CFG.myna.strike; sfx('thud'); S.shake = 10; FX.burst(this.tx, GY, 16, ['#d8d2c4', '#a8a294', '#6a4a2a'], 2.5); }
    } else if (this.phase === 'strike') {
      if (this.t > CFG.myna.strike - CFG.myna.hitWindow && Math.abs(P_.x - this.tx) < CFG.myna.hitR * (G.mynaRot ? 0.65 : 1) && P_.y > GY - 70) P_.hit(S, this.tx);
      if (this.t <= 0) { this.phase = 'rise'; this.t = 30; }
    } else if (this.phase === 'rise' && this.t <= 0) {
      if (--this.n > 0) { this.phase = 'wait'; this.t = CFG.myna.gap * (G.mynaDebuff ? 1.6 : 1); } else this.dead = true;
    }
  }
  draw(c, cam, t) {
    const x = this.tx - cam.x;
    if (this.phase === 'shadow') {
      const k = 1 - this.t / CFG.myna.shadow;
      c.globalAlpha = 0.25 + k * 0.35; ell(c, x, GY - cam.y + 2, 10 + k * 26, 2 + k * 4, '#000000'); c.globalAlpha = 1;
      if ((t >> 2) % 2) text(c, '!', x, 30, '#ff4040', 16, 'c');
    }
    if (this.phase === 'strike' || this.phase === 'rise') {
      const k = this.phase === 'strike' ? Math.min(1, (26 - this.t) / 5) : this.t / 30;
      const by = lerp(-140, GY - cam.y - 8, k);
      // giant beak + head plunging down (Myna is ~20x our hero's size)
      c.save(); c.translate(Math.round(x), Math.round(by));
      poly(c, [-16, -70, 16, -70, 3, 0, -3, 0], '#f2c418');
      poly(c, [-16, -70, 0, -70, 0, -2, -3, 0], '#c89a10');
      ell(c, 0, -110, 46, 44, '#140c0c'); ell(c, 0, -110, 44, 42, '#1a1414');
      ell(c, -24, -92, 12, 10, '#f6d02a'); ell(c, 24, -92, 12, 10, '#f6d02a');
      ell(c, -24, -92, 5, 5, '#3a1a08'); ell(c, 24, -92, 5, 5, '#3a1a08');
      P(c, -26, -95, '#fff'); P(c, 22, -95, '#fff');
      c.restore();
    }
  }
}
