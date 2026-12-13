'use strict';
// per-hero climb speed (px/frame): spider fastest (silk + claws), mantis claws, beetles slower
const CLIMB = { skitter: { spd: 1.7 }, scythe: { spd: 1.3 }, boomer: { spd: 0.95 }, whiff: { spd: 0.85 } };
// ===== Player (Sonic-style momentum, scaled to ~16px heroes) =====
const FEEL = { coyote: 5, buffer: 6 };   // frames of grace: jump just after leaving a ledge, or just before landing
const PH = { ACC: 0.08, DEC: 0.45, FRC: 0.045, AIR: 0.09, GRAV: 0.19, MAXFALL: 6.5, CUT: -2.4, SLOPE: 0.11, ROLLDOWN: 0.24, ROLLUP: 0.06, ROLLFRC: 0.02 };

// animation rate from dev mode (0 = stills)
function DEVA() { return window.DEV && DEV.on ? (DEV.stills ? 0 : DEV.anim) : 1; }

class Player {
  constructor(hi, x, y) {
    this.hi = hi; this.def = HEROES[hi];
    this.x = x; this.y = y; this.vx = 0; this.vy = 0; this.gsp = 0;
    this.hw = 6; this.h = this.def.h;
    this.face = 1; this.grounded = false; this.jumping = false;
    this.inv = 0; this.hurt = false; this.dead = false; this.deadT = 0;
    this.atkT = 0; this.atkCD = 0; this.lungeT = 0;
    this.rolling = false; this.gliding = false; this.blastUsed = false;
    this.climb = null; this.support = null; this.inWater = false;
    this.anim = 'idle'; this.animT = 0; this.latch = null; this.shake = 0;
    this.frozen = false; this.auto = 0; this.hidden = false; this.pop = 0;
  }
  get bodyH() { return this.crawling ? Math.round(this.h * 0.55) : this.h; }
  roofAbove(L) { const ch = Math.round(this.h * 0.55); return L.solids.some(s => !s.oneway && !s.gone && this.x - this.hw + 1 < s.x + s.w && this.x + this.hw - 1 > s.x && s.y + s.h > this.y - this.h && s.y + s.h <= this.y - ch + 1); }
  box() { const h = this.anim === 'duck' || this.crawling ? Math.round(this.h * 0.55) : this.h; return { x: this.x - this.hw, y: this.y - h, w: this.hw * 2, h }; }
  get top() { return this.def.top; }

  update(S) {
    if (window.DEV && DEV.on && DEV.noclip) { DEV.noclipStep(this); return; }
    const L = S.L;
    this.animT++;
    if (this.inv > 0) this.inv--;
    if (this.atkCD > 0) this.atkCD--;
    if (this.atkT > 0) this.atkT--;
    if (this.pop > 0) this.pop--;
    if (this.dead) { this.vy += 0.2; this.y += this.vy; this.deadT++; return; }
    if (this.hidden) return;
    const ctl = !this.hurt && !this.frozen;
    let L_ = ctl && Input.down('left'), R_ = ctl && Input.down('right');
    if (this.auto) { L_ = false; R_ = this.auto > 0; }
    const jumpHit = ctl && Input.hit('jump'), jumpHeld = ctl && Input.down('jump');
    this.jbuf = jumpHit ? FEEL.buffer : Math.max(0, (this.jbuf || 0) - 1);     // a press is remembered for a few frames
    if (this.grounded) this.coyote = FEEL.coyote; else if (this.coyote > 0) this.coyote--;
    if (this.sq && this.sq.t > 0) this.sq.t--;

    // tick latched on: mash to shake off
    if (this.latch) {
      this.latch.t++;
      if (ctl && (Input.hit('jump') || Input.hit('attack'))) this.latch.shake++;
      if (this.latch.t % 24 === 0) {
        if (G.aphids > 0) { G.aphids--; sfx('latch'); FX.popText(this.x, this.y - 24, '-1', '#ff6060'); }
        else if (this.latch.t > 120) { const tk = this.latch.e; this.latch = null; tk.hit(9, S); this.hit(S, this.x + 10); return; }
      }
      if (this.latch.shake >= 4) { const tk = this.latch.e; this.latch = null; tk.hit(9, S); FX.popText(this.x, this.y - 24, 'SHOOK OFF!', '#fff'); return; }
    }

    // ----- attack -----
    if (ctl && Input.hit('attack') && this.atkCD <= 0 && !this.climb) this.attack(S);
    if (this.lungeT > 0) { this.lungeT--; }

    // ----- spider wall climb -----
    if (this.climb) { this.updateClimb(S, jumpHit); this.setAnim(); return; }

    // crawl: hold down on the ground; stays low while something is overhead
    this.crawling = this.grounded && !this.rolling && ((ctl && Input.down('down') && Math.abs(this.gsp) < 1.2) || (this.crawling && this.roofAbove(L)));
    if (this.grounded) {
      const slope = this.slopeAt(L);
      if (this.rolling) {
        if (L_ && this.gsp > 0) this.gsp -= 0.12; else if (R_ && this.gsp < 0) this.gsp += 0.12;
        this.gsp -= Math.min(Math.abs(this.gsp), PH.ROLLFRC) * sign(this.gsp);
        this.gsp += slope * (sign(slope) === sign(this.gsp) ? PH.ROLLDOWN : PH.ROLLUP);
        this.gsp = clamp(this.gsp, -7, 7);
        if (Math.abs(this.gsp) < 0.4) this.rolling = false;
      } else {
        const top = this.crawling ? 0.85 : this.inMud ? this.top * 0.45 : this.inWater ? this.top * 0.6 : this.onSlime ? this.top * 1.3 : this.top;
        const fr = this.onSlime ? 0.15 : 1;
        if (L_) { if (this.gsp > 0) this.gsp -= PH.DEC * fr; else if (this.gsp > -top) this.gsp = Math.max(this.gsp - PH.ACC, -top); this.face = -1; }
        else if (R_) { if (this.gsp < 0) this.gsp += PH.DEC * fr; else if (this.gsp < top) this.gsp = Math.min(this.gsp + PH.ACC, top); this.face = 1; }
        else this.gsp -= Math.min(Math.abs(this.gsp), PH.FRC * fr) * sign(this.gsp);
        if (Math.abs(this.gsp) > 0.2 || L_ || R_) this.gsp += slope * PH.SLOPE;
        if (this.lungeT <= 0 && Math.abs(this.gsp) > top + 0.1) this.gsp -= sign(this.gsp) * 0.06;
        if (this.def.id === 'whiff' && ctl && Input.down('down') && Math.abs(this.gsp) > 1.0) { this.rolling = true; sfx('roll'); }
      }
      if (this.inWater && Math.abs(this.gsp) > 1 && this.animT % 10 === 0) { FX.burst(this.x, this.y - 1, 3, ['#d8f0ff', '#8ab8e0'], 1.2, 0.15, 14); }
      this.vx = this.gsp;
      if (jumpHit && this.support && this.support.oneway && Input.down('down') && !this.rolling) {   // DOWN + JUMP: drop through a thin ledge
        this.dropT = 14; this.grounded = false; this.support = null; this.vy = 1.2; this.y += 2; this.crawling = false;
      } else if (this.jbuf > 0 && !(this.crawling && this.roofAbove(L))) {
        this.jbuf = 0; this.coyote = 0; this.sq = { k: 0.2, t: 6, d: 6 };
        this.crawling = false; this.airAtk = true;
        this.vy = -this.def.jump * (this.inMud ? 0.72 : this.inWater ? 0.9 : 1);
        this.grounded = false; this.jumping = true; this.support = null;
        sfx('jump');
      }
    } else {
      if (L_) { this.vx = Math.max(this.vx - PH.AIR, Math.min(this.vx, -this.top)); this.face = -1; }
      if (R_) { this.vx = Math.min(this.vx + PH.AIR, Math.max(this.vx, this.top)); this.face = 1; }
      if (this.vy < 0 && this.vy > -2.6) this.vx -= this.vx / 40;
      if (this.jumping && !jumpHeld && this.vy < PH.CUT && !this.springing) this.vy = PH.CUT;
      // coyote time: a jump pressed just after running off a ledge still works
      let cj = false;
      if (this.jbuf > 0 && this.coyote > 0 && !this.jumping && !this.hurt && !this.springing && this.vy >= 0) {
        this.jbuf = 0; this.coyote = 0; this.sq = { k: 0.2, t: 6, d: 6 };
        this.vy = -this.def.jump * (this.inMud ? 0.72 : this.inWater ? 0.9 : 1); this.jumping = true; this.airAtk = true; sfx('jump'); cj = true;
      }
      // hero air abilities
      if (this.def.id === 'boomer' && jumpHit && !cj && !this.blastUsed && !this.hurt) {
        this.blastUsed = true; this.vy = -4.2; this.jumping = true;
        S.attacks.push({ kind: 'blast', x: this.x - 14, y: this.y - 2, w: 28, h: 22, life: 10, dmg: 2 * this.pmul(), hits: new Set() });
        FX.burst(this.x, this.y, 14, ['#fff6c0', '#ffd060', '#ffffff', '#f08a24'], 2.2, 0.05, 18);
        sfx('blast');
      }
      const grav = this.hurt ? 0.17 : PH.GRAV;
      this.vy += grav;
      this.gliding = false;
      if (this.def.id === 'whiff' && jumpHeld && this.vy > 0.6 && !this.hurt && !this.rolling) { this.vy = 0.6; this.gliding = true; }
      if (this.vy > PH.MAXFALL) this.vy = PH.MAXFALL;
    }

    // ----- move X -----
    if (this.vx !== 0) {
      const dir = sign(this.vx);
      const nx = this.x + this.vx;
      const w = wallAt(L, nx, this.y, this.hw, this.bodyH, dir);
      if (w) {
        if (w.s) this.x = dir > 0 ? w.s.x - this.hw : w.s.x + w.s.w + this.hw;
        else if (w.w !== undefined) this.x = w.w - dir * this.hw;
        if (this.rolling) { this.gsp = -this.gsp * 0.3; this.vx = this.gsp; }
        else { this.gsp = 0; this.vx = 0; }
        // spider: grab wall
        // every hero can climb: spider auto-grabs in the air; the others grab by holding UP into the wall (ground or air)
        const cs = CLIMB[this.def.id] || CLIMB.skitter, wantG = Input.down('up') || (this.def.id === 'skitter' && !this.grounded);
        if (w.s && w.s.h >= 20 && !this.hurt && !this.rolling && wantG && ((dir > 0 && R_) || (dir < 0 && L_))) {
          this.climb = { s: w.s, dir }; this.vx = this.vy = 0; this.face = dir; this.grounded = false; this.support = null;
          this.setAnim(); return;
        }
      } else this.x = nx;
    }
    this.x = clamp(this.x, this.hw, L.len - this.hw);
    if (S.lock) this.x = clamp(this.x, S.lock.x0 + this.hw, S.lock.x1 - this.hw);

    // ----- move Y -----
    if (this.grounded) {
      const f = floorProbe(L, this.x, this.hw, this.y - 8, this.y + 10);
      if (f) { this.y = f.y; this.support = f.s; this.vy = 0; }
      else { this.grounded = false; this.vy = 0; this.support = null; }
    } else {
      let ny = this.y + this.vy;
      if (this.vy < 0) {
        const s = ceilAt(L, this.x, ny, this.hw, this.bodyH);
        if (s) { ny = s.y + s.h + this.h; this.vy = 0; }
      } else {
        if (this.dropT > 0) this.dropT--;
        const f = floorProbe(L, this.x, this.hw, this.y - 1, ny + 0.01, this.dropT > 0);
        if (f) { ny = f.y; this.land(f.s); }
      }
      this.y = ny;
    }
    if (this.support && this.support.fall && !this.support.fallT) this.support.fallT = 1;

    // water
    this.inWater = false;
    for (const p of L.puddles) if (this.x > p.x0 && this.x < p.x1) { this.inWater = true; break; }
    this.inMud = false; this.onSlime = false;
    if (this.grounded && !this.support) {
      for (const m of L.muds || []) if (this.x > m.x0 && this.x < m.x1) { this.inMud = true; break; }
      for (const m of L.slime || []) if (this.x > m.x0 && this.x < m.x1) { this.onSlime = true; break; }
    }
    if (this.inMud && Math.abs(this.gsp) > 0.3 && this.animT % 12 === 0) FX.burst(this.x, this.y - 1, 2, ['#6a4c2e', '#8a6a44'], 0.9, 0.15, 12);
    if (this.inWater && this.grounded && !this.wasInWater) sfx('splash');
    this.wasInWater = this.inWater && this.grounded;

    if (this.y > GY + 90) this.die(S);
    this.setAnim();
  }
  land(s) {
    const iv = this.vy;
    if (iv > 1.5 && !this.hurt) this.sq = { k: -Math.min(0.22, 0.08 + iv * 0.025), t: 6, d: 6 };   // squash on impact, harder from a longer fall
    this.grounded = true; this.vy = 0; this.gsp = this.vx; this.jumping = false; this.springing = false;
    this.blastUsed = false; this.gliding = false; this.support = s; this.airAtk = false;
    if (s && s.dew && !this.hurt) { this.vy = -5.4; this.grounded = false; this.springing = true; this.support = null; s.squash = 8; sfx('spring'); }
    if (this.hurt) { this.hurt = false; this.gsp = 0; this.vx = 0; }
  }
  slopeAt(L) {
    const a = groundAt(L, this.x - 4), b = groundAt(L, this.x + 4);
    if (isNaN(a) || isNaN(b) || this.support) return 0;
    return clamp((b - a) / 8, -1, 1);
  }
  updateClimb(S, jumpHit) {
    const c = this.climb, s = c.s;
    this.grounded = false;
    this.x = c.dir > 0 ? s.x - this.hw : s.x + s.w + this.hw;
    const toward = c.dir > 0 ? Input.down('right') : Input.down('left');
    const sp = (CLIMB[this.def.id] || CLIMB.skitter).spd;
    if (Input.down('up') || toward) this.y -= sp; else if (Input.down('down')) this.y += sp;
    if (this.y - 2 < s.y) { // reached the top: pop up onto it
      this.climb = null; this.y = s.y; this.x += c.dir * (this.hw * 2 + 2); this.land(s); return;
    }
    const g = floorProbe(S.L, this.x, this.hw, this.y - 1, this.y + 1);
    if (g && Input.down('down')) { this.climb = null; this.y = g.y; this.land(g.s); return; }
    if (jumpHit) { this.climb = null; this.grounded = false; this.vx = -c.dir * 2.6; this.vy = -4.2; this.face = -c.dir; this.jumping = true; sfx('jump'); return; }
    if ((c.dir > 0 && Input.down('left')) || (c.dir < 0 && Input.down('right'))) { this.climb = null; this.vx = -c.dir; }
  }
  pmul() { return 1 + CFG.rules.powerMul * G.power; }
  attack(S) {
    const f = this.face, pm = this.pmul(), id = this.def.atk;
    this.atkT = 14;
    // BOSS MOVES: while a boss fight is live, UP + ATTACK throws a high strike that reaches the boss's weak spot from the ground
    const hi = !!(S.boss && !S.boss.defeated && Input.down('up'));
    if (hi) {
      const hp = 1.5 * pm; this.atkCD = 26;
      if (id === 'web') {            // a lobbed web that arcs up and forward
        const A = CFG.web;
        S.attacks.push({ kind: 'web', hi: true, x: this.x + f * 8, y: this.y - 14, w: A.size + 4, h: A.size + 2, vx: f * A.speed * 0.8, vy: -A.speed * 0.75, life: A.life + 6, dmg: A.dmg * hp, stun: A.stun, hits: new Set(), proj: true });
        sfx('web');
      } else if (id === 'spray') {   // a tall jet of boiling spray
        S.attacks.push({ kind: 'spray', hi: true, x: this.x + f * 6 - 15, y: this.y - 92, w: 30, h: 90, life: 16, dmg: CFG.spray.dmg * hp, hits: new Set(), face: f, follow: true, ox: f * 6 - 15, oy: -92 });
        for (let i = 0; i < 18; i++) FX.add({ x: this.x + f * 6, y: this.y - 10, vx: (Math.random() - 0.5) * 1.2, vy: -2 - Math.random() * 3, g: 0.02, drag: 0.96, col: ['#ffffff', '#fff0b0', '#ffd060'][i % 3], size: 2, life: 22 });
        sfx('spray');
      } else if (id === 'slash') {   // a leaping uppercut
        if (this.grounded) { this.vy = -4.6; this.grounded = false; this.jumping = false; }
        S.attacks.push({ kind: 'uppercut', hi: true, x: f > 0 ? this.x : this.x - 36, y: this.y - 78, w: 36, h: 70, life: 12, dmg: CFG.slash.dmg * hp, hits: new Set(), face: f, follow: true, ox: f > 0 ? 0 : -36, oy: -78 });
        sfx('slash');
      } else {                       // a stink cloud lobbed up and over
        const r = CFG.stink.r + G.power * CFG.stink.perPower + 6;
        S.attacks.push({ kind: 'stink', hi: true, x: this.x + f * 22 - r, y: this.y - 52 - r, w: r * 2, h: r * 2, r, life: CFG.stink.life, dmg: CFG.stink.dmg * hp, tick: CFG.stink.tick, hits: new Set(), cx: this.x + f * 22, cy: this.y - 52 });
        sfx('stink');
      }
      return;
    }
    if (id === 'web') {
      const A = CFG.web; this.atkCD = A.cd;
      S.attacks.push({ kind: 'web', x: this.x + f * 10, y: this.y - 9, w: A.size + G.power * 2, h: A.size - 2 + G.power * 2, vx: f * A.speed + this.vx * 0.5, life: A.life, dmg: A.dmg * pm, stun: A.stun, hits: new Set(), proj: true });
      sfx('web');
    } else if (id === 'spray') {
      const A = CFG.spray; this.atkCD = A.cd;
      const len = A.len + G.power * A.perPower;
      S.attacks.push({ kind: 'spray', x: f > 0 ? this.x + 4 : this.x - 4 - len, y: this.y - 20, w: len, h: 22, life: 14, dmg: A.dmg * pm, hits: new Set(), face: f, follow: true, ox: f > 0 ? 4 : -4 - len, oy: -20 });
      for (let i = 0; i < 16; i++) FX.add({ x: this.x + f * 6, y: this.y - 8, vx: f * (2 + Math.random() * 3), vy: -0.6 + Math.random() * 1.2, g: -0.02, drag: 0.92, col: ['#ffffff', '#fff0b0', '#ffd060', '#f0f0f0'][i % 4], size: 2, life: 18 + Math.random() * 10 });
      sfx('spray');
    } else if (id === 'slash') {
      const A = CFG.slash; this.atkCD = A.cd;
      const lunge = Math.abs(this.gsp) > A.lungeMin && this.grounded;
      if (lunge) { this.gsp = f * Math.min(6, Math.abs(this.gsp) + A.lungeBoost); this.lungeT = 16; }
      const w = A.w + G.power * A.perPower;
      S.attacks.push({ kind: 'slash', x: f > 0 ? this.x : this.x - w, y: this.y - 24, w, h: 26, life: lunge ? 16 : 8, dmg: A.dmg * pm, hits: new Set(), face: f, follow: true, ox: f > 0 ? 0 : -w, oy: -24 });
      sfx('slash');
    } else if (id === 'stink') {
      const A = CFG.stink; this.atkCD = A.cd;
      const r = A.r + G.power * A.perPower;
      S.attacks.push({ kind: 'stink', x: this.x + f * 10 - r, y: this.y - 10 - r, w: r * 2, h: r * 2, r, life: A.life, dmg: A.dmg * pm, tick: A.tick, hits: new Set(), cx: this.x + f * 10, cy: this.y - 10 });
      sfx('stink');
    }
  }
  hit(S, srcX) {
    if (this.inv > 0 || this.dead || this.lungeT > 0) return;
    if (window.DEV && DEV.on && DEV.god) return;
    if (this.latch && srcX === undefined) return;
    if (G.aphids > 0) {
      scatterAphids(S, this.x, this.y - 8, Math.min(G.aphids, CFG.rules.maxScatter));
      G.aphids = 0;
      G.power = Math.max(0, G.power - 1);
      this.hurt = true; this.grounded = false; this.rolling = false; this.climb = null; this.support = null;
      this.vy = -3.6; this.vx = (this.x < (srcX === undefined ? this.x + this.face : srcX) ? -1 : 1) * 1.8;
      this.inv = CFG.rules.invFrames;
      S.hitstop = Math.max(S.hitstop || 0, 7); S.shake = Math.max(S.shake || 0, 10);
      if (S.boss && S.boss.onPlayerHit) S.boss.onPlayerHit(S);
      sfx('hurt'); sfx('scatter');
    } else this.die(S);
  }
  die(S) {
    if (this.dead) return;
    S.hitstop = Math.max(S.hitstop || 0, 8);
    this.dead = true; this.vy = -5; this.deadT = 0; this.climb = null; this.latch = null;
    AU.stop(); sfx('die');
  }
  // Flashback-style animation: looping clips joined by short transition clips
  // (start, turn, skid, takeoff, land) so the hero never snaps between poses.
  setAnim() {
    const sp = Math.abs(this.gsp), was = this.anim;
    let a = 'idle';
    if (this.dead || this.hurt) a = 'hurt';
    else if (this.climb) a = 'walk';
    else if (this.rolling) a = 'roll';
    else if (this.lungeT > 0) a = 'lunge';
    else if (this.atkT > 8 && this.def.id !== 'whiff') a = 'attack';
    else if (!this.grounded) a = this.gliding ? 'glide' : 'air';
    else if (this.crawling) a = sp > 0.1 ? 'crawl' : 'duck';
    else if (sp > (was === 'run' ? 2.0 : 2.4)) a = 'run';
    else if (sp > 0.15) a = 'walk';
    else if (Input.down('down') && !this.rolling && this.atkT <= 0) a = 'duck';
    else if (Input.down('up') && this.atkT <= 0) a = 'raise';
    else if (this.atkT > 0) a = 'attack';
    if (this.def.id === 'whiff' && !this.grounded && this.jumping && !this.gliding && this.vy < 0) a = 'roll';
    this.poseT = a === was ? (this.poseT || 0) + DEVA() : 0;
    if ((was === 'duck' || was === 'crawl') && a !== 'duck' && a !== 'crawl' && a !== 'hurt') this.setTrans('unduck', 3);
    if (was === 'raise' && a !== 'raise' && a !== 'hurt') this.setTrans('lower', 3);
    const free = a === 'idle' || a === 'walk' || a === 'run' || a === 'air' || a === 'duck' || a === 'raise' || a === 'crawl';
    if (!free) this.trans = null;
    else {
      const air = !this.grounded, wasAir = this.prevAir;
      if (air && !wasAir && this.vy < 0) { this.setTrans('takeoff', 3, this.hi === 1 || this.hi === 3 ? 1 : 2); if (this.hi === 0) this.silk = { x: this.x, y: this.y, t: 0 }; }
      else if (!air && wasAir) this.setTrans('land', sp > 2 ? 2 : 4, sp > 2 ? 1 : 0);
      else if (!air && this.prevFace !== undefined && this.face !== this.prevFace) {
        if (sp > 1.2) this.setTrans('skid', 6); else this.setTrans('turn', 2);
        this.turnFrom = this.prevFace;
      } else if (!air && (a === 'walk' || a === 'run') && was === 'idle' && !this.trans) this.setTrans('start', 3);
      if (!air && sp > 1 && Math.sign(this.gsp) !== this.face) { this.trans = { clip: 'skid', f: 0, per: 99, t: 0, hold: true }; }
      else if (this.trans && this.trans.hold) this.trans = null;
    }
    this.prevAir = !this.grounded; this.prevFace = this.face;
    this.anim = a;
  }
  setTrans(clip, per, f0) { this.trans = { clip, per, t: 0, f: f0 || 0 }; }
  draw(c, cam, t) {
    if (this.hidden) return;
    if (this.inv > 0 && !this.dead && (t >> 2) % 2) return;
    const set = SPR.hero[this.hi];
    if (this.dead) { // the hero bursts apart
      if (!this.shattered) { this.shattered = true; const im = (set.hurt || set.idle)[0]; FX.shatter(im, this.x, this.y + 2, this.face < 0, 3.2); FX.burst(this.x, this.y - 10, 14, [this.def.col || '#ffffff', '#ffffff', '#ffe040'], 3, 0.08, 30); }
      return;
    }
    let frames = set[this.anim] || set.idle, f = 0, face = this.face;
    const tr = this.trans;
    if (tr) {
      const n = set[tr.clip].length;
      frames = set[tr.clip];
      if (tr.hold) f = Math.min(n - 1, (t >> 3) % n);
      else {
        f = tr.f;
        if ((tr.t += DEVA()) >= tr.per) { tr.t = 0; tr.f++; }
        if (tr.f >= n) this.trans = null;
        if (tr.clip === 'turn') face = this.turnFrom; // the sprite itself pivots through the turn
      }
      if (tr.clip === 'skid' && t % 4 === 0) FX.add({ x: this.x - this.face * 6, y: this.y - 1, vx: -this.face * 0.6, vy: -0.4, g: 0.02, col: '#b8ac94', size: 2, life: 14 });
      if (tr.clip === 'land' && tr.t === 1 && tr.f === 0) FX.burst(this.x, this.y - 1, 4, ['#b8ac94', '#9a907c'], 0.9, 0.05, 12);
    } else if (this.anim === 'crawl') {
      this.runPhase = (this.runPhase || 0) + Math.abs(this.gsp) * 0.5 * DEVA(); f = Math.floor(this.runPhase) % frames.length;
    } else if (this.anim === 'walk' || this.anim === 'run') {
      const moving = this.climb ? (Input.down('up') || Input.down('down') || Input.down('left') || Input.down('right') ? (CLIMB[this.def.id] || CLIMB.skitter).spd : 0) : Math.abs(this.gsp);
      // stride-matched: feet plant at the speed the ground moves
      this.runPhase = (this.runPhase || 0) + moving * (this.anim === 'run' ? 0.26 : 0.38) * DEVA();
      f = Math.floor(this.runPhase) % frames.length;
    } else if (this.anim === 'air') {
      const up = this.vy < -0.6; frames = up ? set.rise : set.fall;
      if (this.hi === 1 || this.hi === 3) f = [0, 2, 1, 2][(t >> 1) % 4] % frames.length; // aliased wingbeat loop
      else f = up ? (this.vy < -3 ? 0 : this.vy < -1.8 ? 1 : 2) : (this.vy < 1.2 ? 0 : this.vy < 3 ? 1 : 2);
    } else if (this.anim === 'roll') { this.runPhase = (this.runPhase || 0) + Math.max(0.3, Math.abs(this.vx) * 0.2); f = Math.floor(this.runPhase) % frames.length; }
    else if (this.anim === 'idle') { this.idleP = (this.idleP || 0) + DEVA() / 9; f = Math.floor(this.idleP) % frames.length; }
    else if (this.anim === 'duck' || this.anim === 'raise') f = Math.min(frames.length - 1, Math.floor(this.poseT / 3));
    else if (this.anim === 'attack') f = Math.min(frames.length - 1, Math.floor((14 - this.atkT) / 3));
    else if (this.anim === 'glide') f = (t >> 2) % frames.length;
    else if (this.anim === 'hurt' || this.anim === 'lunge') f = (t >> 3) % frames.length;
    const img = frames[f];
    // jump attack: a spinning slash ring around the bug while it's airborne from a jump (one-button attack)
    if (this.airAtk && !this.grounded && !this.hurt) {
      const cx = this.x - cam.x, cy = this.y - cam.y - this.h * 0.55, r = Math.max(10, this.h * 0.75), a0 = t * 0.45;
      c.strokeStyle = '#ffffff'; c.lineWidth = 1;
      for (let k = 0; k < 3; k++) { c.globalAlpha = 0.65 - k * 0.2; c.beginPath(); c.arc(Math.round(cx), Math.round(cy), r - k, a0 - k * 0.5, a0 - k * 0.5 + 1.6); c.stroke(); c.beginPath(); c.arc(Math.round(cx), Math.round(cy), r - k, a0 + Math.PI - k * 0.5, a0 + Math.PI - k * 0.5 + 1.6); c.stroke(); }
      c.globalAlpha = 1;
    }
    // jumping-spider safety dragline: anchored at take-off, trails while airborne, fades after landing
    if (this.silk) {
      const s = this.silk; s.t++;
      if (this.grounded && !s.land) s.land = s.t;
      const fade = s.land ? 1 - (s.t - s.land) / 20 : 1;
      if (fade <= 0 || s.t > 240) this.silk = null;
      else { c.globalAlpha = 0.55 * fade; line(c, s.x - cam.x, s.y - cam.y, this.x - this.face * 7 - cam.x, this.y - 6 - cam.y, '#eef4f8'); c.globalAlpha = 1; P(c, s.x - cam.x, s.y - cam.y, '#ffffff'); }
    }
    const x = this.x - cam.x, y = this.y - cam.y + 3;
    if (this.climb) {
      spr(c, img, x - this.climb.dir * 4, y - 6, this.climb.dir < 0, 1, -Math.PI / 2 * this.climb.dir);   // head up the wall, feet on it, on either side
    } else if (this.dead) {
      spr(c, img, x, y, this.face < 0, 1, Math.PI);
    } else if (this.sq && this.sq.t > 0 && img) {   // squash and stretch about the feet, in whole pixels
      const k = this.sq.k * (this.sq.t / this.sq.d), w = Math.max(1, Math.round(img.width * (1 - k * 0.8))), h = Math.max(1, Math.round(img.height * (1 + k)));
      c.save(); c.translate(Math.round(x), Math.round(y)); if (face < 0) c.scale(-1, 1); c.drawImage(img, -Math.round(w / 2), -h, w, h); c.restore();
    } else {
      spr(c, img, x, y, face < 0);
    }
    if (G.power > 0 && !this.dead && (t >> 3) % 2) {
      const cols = ['', '#ffb0b0', '#ff7070', '#ff3030'];
      P(c, x - 8 + ((t >> 1) % 16), y - 22 - (t % 7), cols[G.power]);
    }
    if (this.latch) text(c, 'MASH!', x, y - 34, (t >> 3) % 2 ? '#ff6060' : '#fff', 8, 'c');
  }
}

// Sonic ring-loss pattern: pairs mirrored, 101.25deg start, 22.5deg steps, two circles.
function scatterAphids(S, x, y, n) {
  let ang = 101.25, spd = 2.6, flip = false;
  for (let i = 0; i < n; i++) {
    if (i === 16) { ang = 101.25; spd = 1.3; }
    const a = ang * Math.PI / 180;
    let vx = Math.cos(a) * spd, vy = -Math.sin(a) * spd;
    if (flip) { vx = -vx; ang += 22.5; }
    flip = !flip;
    S.loose.push({ x, y, vx, vy, life: 256, delay: 40 });
  }
}
function updateLoose(S) {
  const L = S.L;
  for (const a of S.loose) {
    a.vy += 0.08; a.x += a.vx; a.y += a.vy; a.life--; if (a.delay > 0) a.delay--;
    if (a.vy > 0) { const g = floorProbe(L, a.x, 2, a.y - a.vy - 1, a.y); if (g) { a.y = g.y; a.vy *= -0.75; if (Math.abs(a.vy) < 0.4) a.vy = 0; } }
  }
  S.loose = S.loose.filter(a => a.life > 0 && a.y < GY + 120);
}
