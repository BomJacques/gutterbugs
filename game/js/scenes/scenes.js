'use strict';
// ===== Scenes: title, story, select, level, tally, zone clear, game over =====
function setScene(s) { G.scene = s; FX.clear(); if (s.enter) s.enter(); }
function addAphids(n) {
  G.aphids += n;
  while (G.aphids >= G.nextLife) {
    G.lives++; G.nextLife += CFG.rules.lifeEvery;
    AU.jingle('oneup', AU.songName);
    FX.popText(W / 2 + (G.scene && G.scene.cam ? G.scene.cam.x : 0), 80 + (G.scene && G.scene.cam ? G.scene.cam.y : 0), '1UP!', '#ffe040');
  }
}
function newGame(hero) { Object.assign(G, { hero, lives: CFG.rules.lives, score: 0, aphids: 0, power: 0, nextLife: CFG.rules.lifeEvery, continues: CFG.rules.continues }); }

function drawHUD(c, t, time) {
  // own identity: icon panel (no Sonic-style labels)
  c.globalAlpha = 0.6; R(c, 4, 4, 92, 54, '#120c18'); c.globalAlpha = 1;
  R(c, 4, 58, 92, 1, '#2a1e34');
  c.drawImage(SPR.aphid[(t >> 4) % 2], 6, 4);
  text(c, String(G.aphids).padStart(3, '0'), 26, 9, G.aphids === 0 && (t >> 4) % 2 ? '#ff5a5a' : '#e8ffc0');
  const s = Math.floor(time / 60);
  ell(c, 13, 29, 4, 4, '#e8e4d8'); ell(c, 13, 29, 3, 3, '#3a3040'); line(c, 13, 29, 13, 26, '#e8e4d8'); line(c, 13, 29, 15, 29, '#e8e4d8');
  text(c, Math.floor(s / 60) + "'" + String(s % 60).padStart(2, '0'), 26, 26, s >= CFG.rules.timeLimit - 60 && (t >> 3) % 2 ? '#ff5a5a' : '#ffffff');
  poly(c, [9, 49, 13, 43, 17, 49, 13, 52], '#a8e65a'); line(c, 13, 44, 13, 51, '#5a9a2a');
  text(c, String(G.score).padStart(7, '0'), 26, 43, '#f0e6c8');
  // lives in a bottle cap
  const cx = 18, cy = H - 15;
  for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; P(c, cx + Math.cos(a) * 13, cy + Math.sin(a) * 13, '#7a1016'); }
  ell(c, cx, cy, 12, 12, '#c8202a'); ell(c, cx, cy, 10, 10, '#e8e4dc'); ell(c, cx - 3, cy - 4, 4, 2, '#ffffff');
  const img = SPR.hero[G.hero].idle[0];
  c.save(); c.beginPath(); c.arc(cx, cy, 10, 0, TAU); c.clip(); c.drawImage(img, cx - img.width / 2, cy - img.height + 12); c.restore();
  text(c, 'x' + G.lives, 34, H - 19, '#ffffff');
  // Myna debuffs earned in the small worlds (mite itch / feather rot)
  if (G.mynaDebuff || G.mynaRot) {
    let y = 24; if (G.mynaDebuff) { text(c, 'MYNA ITCHY', W - 4, y, '#e8a840', 8, 'r'); y += 10; } if (G.mynaRot) text(c, 'MYNA FEATHER ROT', W - 4, y, '#6adca0', 8, 'r');
  }
  // power: ladybeetles
  for (let i = 0; i < 3; i++) {
    if (i < G.power) c.drawImage(SPR.lady[(t >> 4) % 2], W - 50 + i * 15, 6);
    else { c.globalAlpha = 0.3; c.drawImage(SPR.lady[0], W - 50 + i * 15, 6); c.globalAlpha = 1; }
  }
}

// ---------------- LEVEL ----------------
class LevelScene {
  constructor(act, check) {
    this.actI = act; this.check = check || null;
    ATM.swarms = [];
    G.act = act;
    this.L = buildAct(act);
    const L = this.L;
    this.enemies = L.spawns.map(sp => new Enemy(sp));
    this.items = L.items.map(i => Object.assign({}, i));
    const sx = check ? check.x : 60;
    this.player = new Player(G.hero, sx, groundAt(L, sx));
    this.player.grounded = true;
    if (check) L.checks.forEach(c => { if (c.x <= check.x) c.on = true; });
    this.cam = { x: clamp(sx - W / 2, 0, L.len - W), y: 0, look: 0 };
    this.time = check ? check.time : 0;
    this.attacks = []; this.loose = []; this.freed = []; this.nuts = []; this.swoops = []; this.timers = [];
    this.lock = null; this.boss = null; this.finished = false; this.t = 0; this.shake = 0;
    this.card = check ? 0 : 170; this.paused = false; this.entering = null; this.endT = 0;
    G.aphids = 0; G.nextLife = CFG.rules.lifeEvery;
    this.music = 'gutter';
  }
  enter() { AU.play(this.boss && !this.boss.defeated ? 'boss' : this.music); }
  update() {
    if (this.hitstop > 0) { this.hitstop--; FX.update(); if (this.player && Input.hit('jump')) this.player.jbuf = FEEL.buffer; return; } // impact freeze; a jump pressed meanwhile is kept
    ATM.update(this.t);
    if (Input.hit('start') && !this.player.dead) { this.paused = !this.paused; sfx('select'); }
    if (this.paused) return;
    const P_ = this.player, L = this.L;
    if (L.zone === 2 && this.t < 150 && this.t % 3 === 1) warmGrass(this);   // pre-build grass sprites during the title card so scrolling never hitches
    this.t++; G.frame++;
    if (this.card > 0) { this.card--; P_.frozen = this.card > 70; }
    else P_.frozen = !!this.entering;
    if (!this.finished && !P_.dead && this.card < 70) { this.time++; if (this.time >= CFG.rules.timeLimit * 60) P_.die(this); }
    if (this.shake > 0) this.shake--;
    this.chain = P_.grounded ? 0 : this.chain;

    // entering a drain
    if (this.entering) {
      const e = this.entering; e.t++;
      P_.x = lerp(P_.x, e.d.x, 0.2);
      if (e.t === 1) sfx('drain');
      if (e.t > 34) { e.d.used = true; this.entering = null; P_.frozen = false; setScene(new DrainScene(this, e.d)); }
      return;
    }

    P_.update(this);
    // drains
    for (const d of L.drains) {
      d.near = !d.used && !P_.dead && P_.grounded && Math.abs(P_.x - d.x) < (d.style === 'box' ? 40 : 28) && !this.finished;
      if (d.near && Input.hit('up')) { this.entering = { d, t: 0 }; P_.gsp = P_.vx = 0; }
    }
    // springs
    for (const s of L.springs) {
      if (s.t > 0) s.t--;
      if (s.kind === 'sprinkler') { // water column lifts you while it runs
        if (!P_.dead && sprinklerOn(s, this.t) && Math.abs(P_.x - s.x) < 10 && P_.y <= s.y + 2 && P_.y > s.y - s.jet - 6) {
          if (P_.grounded) sfx('spring');
          P_.vy = Math.max(P_.vy - 0.6, -s.pow); P_.grounded = false; P_.jumping = false; P_.springing = true; P_.support = null; P_.rolling = false;
          if (this.t % 4 === 0) FX.burst(P_.x, P_.y, 2, ['#d8f0ff', '#8ab8e0'], 1, 0.1, 12);
        }
        continue;
      }
      if (!P_.dead && P_.vy >= 0 && Math.abs(P_.x - s.x) < 10 && P_.y >= s.y - 14 && P_.y <= s.y + 2) {
        P_.vy = -s.pow; P_.grounded = false; P_.jumping = false; P_.springing = true; P_.support = null; P_.rolling = false;
        s.t = 14; sfx('spring');
      }
    }
    // clover pads dip under the hero, dew drops squash back
    if (L.zone === 2) for (const s of L.solids) if (s.z2 === 'clover') { s.sag = lerp(s.sag || 0, P_.support === s ? 3 : 0, 0.25); if (s.squash > 0) s.squash--; }
    // checkpoints (firefly lanterns)
    for (const c of L.checks) if (!c.on && P_.x > c.x) { c.on = true; this.check = { x: c.x, time: this.time }; sfx('check'); FX.burst(c.x, c.y - 26, 14, ['#ffff80', '#ffe040', '#ffffff'], 1.8, 0.02); }
    // events
    for (const ev of L.events) {
      if (ev.done || P_.x < ev.x) continue;
      ev.done = true;
      if (ev.kind === 'myna') this.swoops.push(new MynaSwoop(this, ev.n));
      if (ev.kind === 'gumnuts') for (let i = 0; i < ev.n; i++) this.timers.push({ t: 20 + i * 70, fn: () => this.nuts.push(new Gumnut(ev.from, groundAt(L, ev.from))) });
    }
    for (const tm of this.timers) if (--tm.t === 0) tm.fn();
    this.timers = this.timers.filter(tm => tm.t > 0);
    // falling leaves
    for (const s of L.solids) {
      if (!s.fall) continue;
      if (s.gone) { if (--s.rt <= 0) { s.gone = false; s.y = s.oy; s.fallT = 0; s.sag = 0; } continue; }
      if (s.fallT > 0) {
        s.fallT++;
        s.sag = Math.min(3, s.fallT / 8);
        if (s.fallT > 36) { s.y += Math.min(4, (s.fallT - 36) * 0.12); if (P_.support === s && P_.grounded) P_.y = s.y; }
        if (s.y > GY + 80) { s.gone = true; s.rt = 200; if (P_.support === s) { P_.grounded = false; P_.support = null; } }
      }
    }
    // enemies
    const cx0 = this.cam.x - 90, cx1 = this.cam.x + W + 90;
    const pb = P_.box();
    for (const e of this.enemies) {
      if (e.dead) continue;
      if (!e.active && e.x > cx0 && e.x < cx1) e.active = true;
      if (!e.active) continue;
      if (e.latched) { if (!P_.latch || P_.latch.e !== e) e.latched = false; else { e.x = P_.x; e.y = P_.y - 4; continue; } }
      e.update(this);
      if (P_.dead || P_.hidden || e.hidden) continue;
      if (!overlap(pb, e.box())) continue;
      const fromAbove = P_.vy > 0 && !P_.grounded && (P_.y - P_.vy) <= e.y - e.h + 6;
      if (fromAbove && e.d.stomp) { e.hit(2 * P_.pmul(), this); P_.vy = Input.down('jump') ? -4.8 : -3.6; P_.jumping = false; sfx('stomp'); }
      else if (P_.rolling || P_.lungeT > 0) e.hit(2 * P_.pmul(), this);
      else if (P_.airAtk && !P_.grounded) { e.hit(2 * P_.pmul(), this); P_.vy = Math.min(P_.vy, -3.2); P_.vx = -P_.vx * 0.3 + sign(P_.x - e.x) * 1.2; sfx('stomp'); }
      else if (e.type === 'tick' && !P_.latch && P_.inv <= 0) { P_.latch = { e, t: 0, shake: 0 }; e.latched = true; sfx('latch'); }
      else if (e.type !== 'tick') P_.hit(this, e.x);
    }
    this.enemies = this.enemies.filter(e => !e.dead || e.latched);
    updateFreed(this);
    // attacks
    for (const at of this.attacks) {
      at.life--;
      if (at.follow) { at.x = P_.x + at.ox; at.y = P_.y + at.oy; }
      if (at.proj) { at.x += at.vx; at.y += at.vy || 0; if (wallAt(L, at.x, at.y + at.h, 3, at.h, sign(at.vx))) at.life = 0; }
      if (at.kind === 'stink' && this.t % at.tick === 0) at.hits.clear();
      for (const e of this.enemies) {
        if (e.dead || at.hits.has(e) || e.latched || e.hidden) continue;
        if (overlap(at, e.box())) { e.hit(at.dmg, this, at.kind); at.hits.add(e); this.hitstop = Math.max(this.hitstop || 0, 3); if (!e.dead && !e.d.flying) e.x += sign(e.x - P_.x) * 6; if (at.proj) { at.life = 0; break; } }
      }
      if (P_.latch && (at.kind === 'stink' || at.kind === 'spray' || at.kind === 'blast')) { const tk = P_.latch.e; P_.latch = null; tk.hit(9, this); }
      for (const n of this.nuts) if (!n.dead && overlap(at, n.box())) n.hit(1, this);
      if (this.boss) this.boss.checkAttack(this, at);
    }
    this.attacks = this.attacks.filter(a => a.life > 0);
    // items
    for (const it of this.items) {
      if (it.got) continue;
      if (Math.abs(it.x - P_.x) > 14 || P_.dead) continue;
      if (overlap(pb, { x: it.x - 5, y: it.y - 9, w: 10, h: 10 })) {
        it.got = true;
        if (it.kind === 'aphid') { addAphids(1); sfx('aphid'); FX.add({ x: it.x, y: it.y - 4, vx: 0, vy: 0, g: 0, ring: 8, col: '#e8ffc0', life: 12 }); }
        else { G.power = Math.min(CFG.rules.maxPower, G.power + 1); G.score += CFG.rules.ladyScore; sfx('power'); FX.popText(it.x, it.y - 16, G.power >= CFG.rules.maxPower ? 'MAX POWER!' : 'POWER UP!', '#ff6060'); }
      }
    }
    updateLoose(this);
    if (!P_.dead && P_.inv < 90) for (const a of this.loose) if (a.delay <= 0 && overlap(pb, { x: a.x - 5, y: a.y - 9, w: 10, h: 10 })) { a.life = 0; addAphids(1); sfx('aphid'); }
    // hazards
    for (const hz of L.hazards) if (!P_.dead && overlap(pb, hz)) P_.hit(this, hz.x + hz.w / 2);
    for (const n of this.nuts) { n.update(this); if (!n.dead && !P_.dead && overlap(pb, n.box())) { if (P_.rolling || P_.lungeT > 0) n.hit(1, this); else P_.hit(this, n.x); } }
    this.nuts = this.nuts.filter(n => !n.dead);
    for (const s of this.swoops) s.update(this);
    this.swoops = this.swoops.filter(s => !s.dead);
    // end sign
    const sg = L.sign;
    if (sg && !this.finished && P_.x > sg.x) {
      this.finished = true; sg.spin = 1;
      this.lock = { x0: sg.x - W / 2, x1: sg.x + W / 2 };
    }
    if (sg && sg.spin > 0) {
      sg.spin++;
      if (sg.spin === 2) { FX.burst(sg.x, sg.y - 60, 26, ['#e070ff', '#ffffff', '#ffd060'], 3); FX.add({ x: sg.x, y: sg.y - 60, vx: 0, vy: 0, g: 0, ring: 120, col: '#d27bff', life: 40 }); sfx('bosshit'); this.shake = 10; FX.popText(sg.x, sg.y - 84, 'RELAY DOWN!', '#ffe040'); }
      if (sg.spin === 60) AU.play('clear', true);
      if (sg.spin > 250 && P_.grounded) setScene(new TallyScene(this));
    }
    // boss
    if (L.boss && !this.boss && P_.x > L.boss.x0 + 60) {
      this.lock = { x0: L.boss.x0, x1: L.boss.x1 };
      this.boss = L.boss.kind === "bigblue" ? new BigBlue(this, L.boss) : new Ratticus(this, L.boss);
      AU.play('boss');
      FX.popText(L.boss.x0 + 200, GY - 150, 'BOSS BATTLE!', '#ff6060');
      FX.popText(L.boss.x0 + 200, GY - 134, touchUI() ? 'D-PAD UP + ATK: HIGH STRIKE' : 'UP + ATTACK: HIGH STRIKE', '#ffe040');
    }
    if (this.boss) {
      this.boss.update(this);
      if (this.boss.done && !this.finished) { this.finished = true; this.endT = 0; AU.play('victory'); }
      if (this.finished && this.boss.done) { this.endT++; if (this.endT > 30) P_.auto = 1; if (this.endT > 120) setScene(new ZoneClearScene(this)); }
    }
    // death
    if (P_.dead && P_.deadT > 110) this.loseLife();
    FX.update();
    this.updateCam();
  }
  loseLife() {
    G.lives--; G.power = 0;
    if (G.lives <= 0) setScene(new GameOverScene(this.actI));
    else setScene(new LevelScene(this.actI, this.check));
  }
  updateCam() {
    const P_ = this.player, cam = this.cam, L = this.L;
    if (P_.dead) return;
    const lookT = clamp(P_.face * 28 + P_.vx * 10, -70, 70);
    cam.look = lerp(cam.look, lookT, CFG.cam.ease);
    let tx = P_.x - W / 2 + cam.look;
    let x0 = 0, x1 = L.len - W;
    if (this.lock) { x0 = this.lock.x0; x1 = this.lock.x1 - W; }
    tx = clamp(tx, x0, Math.max(x0, x1));
    cam.x += clamp(tx - cam.x, -10, 10) * (this.lock ? 0.12 : 0.5);
    cam.x = clamp(cam.x, 0, L.len - W);
    const look = P_.poseT > CFG.cam.lookDelay ? (P_.anim === 'raise' ? -CFG.cam.lookUp : P_.anim === 'duck' ? CFG.cam.lookDown : 0) : 0; // Up/Down held: look around
    // vertical: a deadzone so small hops don't bob the view, a drop-ahead while falling fast so you can see where you land,
    // a quick catch-up when the hero is about to leave the frame, and a small dip on a hard landing
    const fall = P_.grounded ? 0 : clamp((P_.vy - 3) * 9, 0, 40);
    const ty = clamp(P_.y - 150 + look + fall, -230, 0);
    const off = P_.y - cam.y;                                    // hero's screen y
    if (P_.grounded) { cam.air = 0; cam.y = lerp(cam.y, ty, 0.12); }
    else {
      cam.air = (cam.air || 0) + 1;
      const dz = Math.abs(ty - cam.y) > 26 || cam.air > 18;       // ignore short hops; follow once the jump is big or long
      const edge = off < 52 || off > 190;                         // hero near the top or bottom edge: follow hard
      if (dz || edge) cam.y = lerp(cam.y, ty, edge ? 0.2 : P_.vy > 4 ? 0.1 : 0.06);
    }
    if (P_.grounded && cam.wasAir && cam.lastVy > 7) cam.dip = Math.min(5, (cam.lastVy - 5) * 0.8);
    cam.wasAir = !P_.grounded; cam.lastVy = P_.vy;
    cam.dip = (cam.dip || 0) * 0.82; if (cam.dip < 0.1) cam.dip = 0;
  }
  exitDrain(d, ds) {
    const P_ = this.player, ex = d.exit || d;
    P_.x = ex.x + 6; P_.y = groundAt(this.L, ex.x + 6); P_.grounded = true; P_.vx = P_.gsp = 3.2; P_.face = 1; P_.vy = 0;
    P_.inv = 60; P_.hidden = false; P_.pop = 20; P_.latch = null;
    this.cam.x = clamp(P_.x - W / 2, 0, this.L.len - W);
    this.cam.y = clamp(P_.y - 150, -230, 0);
    FX.clear();
    setScene(this);
    FX.burst(ex.x, ex.y - 20, 20, ['#ffffff', '#a8e65a', '#e8262a'], 2.5);
    if (ds.got + ds.ladies > 0) FX.popText(P_.x, P_.y - 40, 'DRAIN: +' + ds.got + ' APHIDS', '#ffe040');
  }
  drainDeath() { this.loseLife(); }
  draw(c) {
    const t = this.t, L = this.L;
    BLADE_BUDGET = 40;
    Sky.setAct(this instanceof HubScene ? Object.keys(G.cleared || {}).filter(k => G.cleared[k]).length : this.actI);   // the hub's day advances as you clear acts
    // trauma-style shake: strong at first, fading smoothly (amplitude falls with the square of what's left)
    const sk = Math.min(1, this.shake / 24), amp = this.shake > 0 ? sk * sk * 5 + 0.5 : 0;
    const sh = amp ? { x: Math.sin(t * 2.7 + 1.3) * amp, y: Math.cos(t * 3.3) * amp * 0.8 } : { x: 0, y: 0 };
    const cam = { x: Math.round(this.cam.x + sh.x), y: Math.round(this.cam.y + sh.y - (this.cam.dip || 0)) };
    const lawn = L.zone === 2;
    if (lawn) drawLawnLevel(c, L, cam, t); else drawGutterLevel(c, L, cam, t);
    ATM.draw(c, cam, t, false);
    if (this.boss) drawBossLair(c, this.boss, cam, t);
    if (lawn) { drawLawnFloor(c, L, cam, t, this); drawLawnStrips(c, L, cam, t); } else drawGutterFloor(c, L, cam, t);
    drawPackets(c, L, cam);
    for (const d of L.decor) if (d.layer === 'floor') drawDecor(c, d, cam.x, cam.y, t);
    for (const s of L.solids) if (!s.gone) drawSolid(c, s, cam.x, cam.y, t, L);
    for (const s of L.springs) if (s.kind === 'sprinkler') drawSprinkler(c, s, cam, t); else drawSpring(c, s, cam, t);
    for (const k of L.checks) drawLantern(c, k, cam, t);
    if (L.sign) drawSign(c, L.sign, cam, t);
    for (const hz of L.hazards) drawGlass(c, hz, cam);
    for (const it of this.items) {
      if (it.got) continue;
      const x = it.x - cam.x, y = it.y - cam.y;
      if (x < -20 || x > W + 20) continue;
      if (it.kind === 'aphid') spr(c, aphidImg(t, it.x), x, y + 3 + Math.round(Math.sin((t + it.x) / 12) * 1.5), false);
      else { spr(c, SPR.lady[(t >> 3) % 2], x, y + Math.round(Math.sin(t / 10) * 2)); if ((t >> 2) % 3 === 0) P(c, x + 6, y - 12, '#ffffff'); }
    }
    for (const a of this.loose) if (a.life > 60 || (t >> 2) % 2) spr(c, aphidImg(t * 2, a.x), a.x - cam.x, a.y - cam.y + 3);
    drawShadows(c, this, cam);
    for (const e of this.enemies) if (!e.latched && e.x > cam.x - 60 && e.x < cam.x + W + 60) e.draw(c, cam, t);
    drawFreed(c, this, cam, t);
    for (const n of this.nuts) n.draw(c, cam);
    if (this.boss) this.boss.draw(c, cam, t);
    if (this.entering) { const k = this.entering.t / 34; c.globalAlpha = 1 - k; this.player.draw(c, cam, t); c.globalAlpha = 1; }
    else this.player.draw(c, cam, t);
    for (const e of this.enemies) if (e.latched) { spr(c, SPR.en.tick[(t >> 2) % 2], this.player.x - cam.x + 2, this.player.y - cam.y - 6); }
    for (const at of this.attacks) drawAttack(c, at, cam, t);
    drawPuddles(c, L, cam, t);
    FX.draw(c, cam.x, cam.y);
    for (const s of this.swoops) s.draw(c, cam, t);
    ATM.draw(c, cam, t, true);
    // foreground parallax
    if (lawn) drawLawnFore(c, { x: this.cam.x + sh.x, y: cam.y }, t);   // unrounded camera x, so the fast foreground layer scrolls in even steps
    else if (LY.fore) {
      const img = BG.fore, f = 1.35, off = Math.round(((cam.x * f) % img.width + img.width) % img.width);
      const yy = Math.round(H - 50 - cam.y * 0.2);
      for (let x = -off; x < W; x += img.width) c.drawImage(img, x, yy);
    }
    Light.post(c, lawn ? 'lawn' : 'gutter', cam, t);
    Post.bloom(c); Post.hurt(c, this.player);
    if (G.noHUD) return;
    drawHUD(c, t, this.time);
    if (this.boss && !this.boss.done) this.boss.drawHUD(c);
    if (this.card > 0) drawTitleCard(c, L, this.card);
    if (this.paused) { c.globalAlpha = 0.5; R(c, 0, 0, W, H, '#000'); c.globalAlpha = 1; text(c, 'PAUSED', W / 2, 100, '#ffffff', 16, 'c'); }
  }
}

function drawPackets(c, L, cam) {
  for (const p of L.packets) {
    if (p.x1 - cam.x < 0 || p.x0 - cam.x > W) continue;
    for (let x = p.x0; x < p.x1; x += 2) {
      const g = groundAt(L, x), sx = x - cam.x, y = g - cam.y;
      const k = (x - p.x0) / (p.x1 - p.x0);
      let col = '#2a5ac8';
      if (k > 0.35 && k < 0.65) col = '#f0c020';
      if (k > 0.42 && k < 0.58 && (x >> 3) % 2) col = '#e03020';
      R(c, sx, y, 2, GY - g + 12, col);
      if ((x * 7) % 31 < 3) R(c, sx, y + 2, 2, GY - g + 6, '#dce4f0');
      R(c, sx, y, 2, 1, '#9ab8f8');
      R(c, sx, GY - cam.y + 10, 2, 2, '#1a3a8a');
    }
  }
}
function drawSpring(c, s, cam, t) {
  const x = s.x - cam.x, y = s.y - cam.y, comp = s.t > 7 ? 6 : 0;
  const hh = 14 - comp + (s.t > 0 && s.t <= 7 ? 3 : 0);
  for (let i = 0; i < 5; i++) { const yy = y - i * hh / 5; line(c, x - 6, yy, x + 6, yy - hh / 10, '#c8ccd4'); line(c, x - 6, yy - 1, x + 6, yy - hh / 10 - 1, '#7a808a'); }
  R(c, x - 8, y - hh - 3, 16, 3, '#e0303a'); R(c, x - 8, y - hh - 3, 16, 1, '#ff8088');
}
function drawLantern(c, k, cam, t) {
  const x = k.x - cam.x, y = k.y - cam.y;
  if (x < -20 || x > W + 20) return;
  R(c, x - 1, y - 30, 3, 30, '#6a4a2a'); R(c, x - 1, y - 30, 1, 30, '#8a6a3a');
  line(c, x, y - 30, x + 8, y - 34, '#6a4a2a');
  const glow = k.on ? ((t >> 3) % 2 ? '#ffff80' : '#ffe040') : '#6a6a50';
  if (k.on) { c.globalAlpha = 0.25; ell(c, x + 9, y - 32, 10, 10, '#ffff80'); c.globalAlpha = 1; }
  ell(c, x + 9, y - 33, 3, 2, '#2a2014'); ell(c, x + 7, y - 33, 2, 2, glow); P(c, x + 11, y - 35, '#c8d8e0');
}
function drawSign(c, sg, cam, t) {
  // the Baron's signal relay: an antenna jammed in a bottle cap. Reach it to smash it.
  const x = Math.round(sg.x - cam.x), y = Math.round(sg.y - cam.y);
  if (x < -60 || x > W + 60) return;
  c.globalAlpha = 0.35; ell(c, x + 3, y + 1, 22, 3, '#000000'); c.globalAlpha = 1;
  R(c, x - 18, y - 9, 36, 9, '#28488a'); R(c, x - 18, y - 9, 36, 2, '#7aa2f0');
  for (let i = 0; i < 36; i += 4) R(c, x - 18 + i, y - 3, 2, 3, '#1a2e5a');
  if (!sg.spin) {
    R(c, x - 2, y - 60, 3, 51, '#8a96a8'); R(c, x - 2, y - 60, 1, 51, '#d0d8e4');
    for (let k = 0; k < 4; k++) R(c, x - 8 + k, y - 40 - k * 6, 16 - k * 2, 2, '#6a7488');
    ell(c, x, y - 64, 5, 5, '#2a1a3a');
    ell(c, x, y - 64, 4, 4, (t >> 3) % 2 ? '#e070ff' : '#8a3ac0'); P(c, x - 1, y - 66, '#ffffff');
    if ((t % 40) < 20) { c.strokeStyle = '#d27bff'; c.globalAlpha = 1 - (t % 40) / 20; c.beginPath(); c.arc(x, y - 64, 6 + (t % 40), 0, TAU); c.stroke(); c.globalAlpha = 1; }
  } else {
    line(c, x, y - 9, x + 24, y - 30, '#6a7488', 3); line(c, x + 24, y - 30, x + 40, y - 8, '#6a7488', 2);
    ell(c, x + 41, y - 6, 4, 3, '#2a2a30');
    if ((t >> 2) % 3 === 0 && sg.spin < 200) FX.add({ x: sg.x + 24 + Math.random() * 8, y: sg.y - 30, vx: 0.2, vy: -0.6, g: -0.01, col: '#8a8a90', size: 3, life: 30 });
  }
}
function drawGlass(c, hz, cam) {
  const x = hz.x - cam.x, y = hz.y - cam.y;
  if (x < -40 || x > W + 40) return;
  for (let i = 0; i < hz.w; i += 7) poly(c, [x + i, y + hz.h, x + i + 3, y - 2 - (i % 3) * 2, x + i + 7, y + hz.h], i % 2 ? '#bfe8e0' : '#8fd0c8');
  for (let i = 0; i < hz.w; i += 7) P(c, x + i + 3, y + (i % 3), '#ffffff');
}
function drawAttack(c, at, cam, t) {
  const x = at.x - cam.x, y = at.y - cam.y;
  if (at.kind === 'web') {
    ell(c, x + at.w / 2, y + at.h / 2, at.w / 2, at.h / 2, '#f4f4ff');
    line(c, x + at.w / 2, y + at.h / 2, x + at.w / 2 - at.vx * 4, y + at.h / 2, '#d8d8f0');
    P(c, x + 2, y + 1, '#ffffff');
  } else if (at.kind === 'slash') {
    c.strokeStyle = at.life > 4 ? '#ffffff' : '#c8f0a0'; c.lineWidth = 2;
    const cx = at.face > 0 ? x : x + at.w;
    c.beginPath(); c.arc(cx, y + at.h, at.w, at.face > 0 ? -Math.PI / 2 : Math.PI, at.face > 0 ? 0 : -Math.PI / 2); c.stroke();
    c.strokeStyle = '#8af060'; c.lineWidth = 1; c.beginPath(); c.arc(cx, y + at.h, at.w - 4, at.face > 0 ? -Math.PI / 2 : Math.PI, at.face > 0 ? 0 : -Math.PI / 2); c.stroke();
  } else if (at.kind === 'uppercut') {
    const k = at.life / 12; c.strokeStyle = k > 0.4 ? '#ffffff' : '#c8f0a0'; c.lineWidth = 2;
    const bx = at.face > 0 ? x : x + at.w;
    c.beginPath(); c.arc(bx, y + at.h, at.h * 0.9, at.face > 0 ? -Math.PI * 0.95 : -Math.PI * 0.05, at.face > 0 ? -Math.PI * 0.5 : -Math.PI * 0.5, at.face < 0); c.stroke();
    c.strokeStyle = '#8af060'; c.lineWidth = 1; c.beginPath(); c.arc(bx, y + at.h, at.h * 0.9 - 4, at.face > 0 ? -Math.PI * 0.9 : -Math.PI * 0.1, -Math.PI * 0.5, at.face < 0); c.stroke();
  } else if (at.kind === 'stink') {
    const k = at.life / 100;
    for (let i = 0; i < 7; i++) {
      const a = i * 0.9 + t / 20;
      c.globalAlpha = 0.35 + 0.3 * k;
      ell(c, at.cx - cam.x + Math.cos(a) * at.r * 0.55, at.cy - cam.y + Math.sin(a) * at.r * 0.4, at.r * 0.45, at.r * 0.35, i % 2 ? '#a8c050' : '#d0e080');
    }
    c.globalAlpha = 1;
    if ((t >> 3) % 2) text(c, '~', at.cx - cam.x, at.cy - cam.y - at.r, '#c8e070', 8, 'c');
  } else if (at.kind === 'blast') {
    c.globalAlpha = at.life / 10; ell(c, x + at.w / 2, y + 6, at.w / 2, 8, '#fff6c0'); c.globalAlpha = 1;
  }
}
function drawBossLair(c, boss, cam, t) { /* lair is drawn in boss.draw */ }

function drawTitleCard(c, L, card) {
  if (L.runSeed) text(c, 'SEED ' + L.runSeed, W / 2, H - 24, '#a8e65a', 8, 'c');
  // Aussie street-name blade on a pole drops in, then lifts away
  const k = card > 140 ? (170 - card) / 30 : card < 40 ? card / 40 : 1;
  const e = 1 - Math.pow(1 - clamp(k, 0, 1), 3);
  const y = lerp(-120, 40, e), x = W / 2;
  R(c, x - 3, y - 200, 6, 236, '#8a929a'); R(c, x - 3, y - 200, 2, 236, '#c8ced4');
  R(c, x - 112, y - 2, 224, 40, '#f4f4f0'); R(c, x - 110, y, 220, 36, '#0e6a3c');
  R(c, x - 106, y + 3, 212, 1, '#f4f4f0'); R(c, x - 106, y + 32, 212, 1, '#f4f4f0');
  const nm = L.name.replace('STREET', 'ST');
  text(c, nm, x, y + 10, '#ffffff', 16, 'c', '#06381e');
  R(c, x + 54, y + 44, 60, 20, '#1a1a1a'); R(c, x + 56, y + 46, 56, 16, '#f2c418');
  text(c, 'ACT ' + L.act, x + 84, y + 50, '#1a1a1a', 8, 'c', null);
  R(c, x - 2, y - 6, 4, 4, '#5a626a'); R(c, x - 2, y + 38, 4, 4, '#5a626a');
}

// ---------------- TALLY ----------------
class TallyScene {
  constructor(level) {
    this.level = level; this.t = 0;
    const s = Math.floor(level.time / 60);
    this.timeB = s < 30 ? 50000 : s < 45 ? 10000 : s < 60 ? 5000 : s < 90 ? 4000 : s < 120 ? 3000 : s < 180 ? 2000 : s < 240 ? 1000 : s < 300 ? 500 : 0;
    this.aphB = G.aphids * 100;
    const all = level.items.filter(i => i.kind === 'aphid').length, got = level.items.filter(i => i.kind === 'aphid' && i.got).length;
    this.perfect = got === all ? 50000 : 0;
  }
  update() {
    this.t++;
    if (this.t > 90 && (this.timeB > 0 || this.aphB > 0 || this.perfect > 0)) {
      const step = n => Math.min(n, 100);
      let d = step(this.timeB); this.timeB -= d; G.score += d;
      d = step(this.aphB); this.aphB -= d; G.score += d;
      d = step(this.perfect); this.perfect -= d; G.score += d;
      if (this.t % 4 === 0) sfx('tally');
      if (Input.hit('jump') || Input.hit('start')) { G.score += this.timeB + this.aphB + this.perfect; this.timeB = this.aphB = this.perfect = 0; }
      this.doneT = this.t;
    } else if (this.t > 90 && this.doneT && this.t - this.doneT > 100) {
      const nx = this.level.actI + 1, zn = A => A && (A.zone || 1);
      if (G.hubMode) { G.cleared[this.level.actI] = true; saveProg(); setScene(new HubScene(this.level.actI)); return; }
      setScene(zn(ACTS[nx]) === zn(ACTS[this.level.actI]) ? new LevelScene(nx) : new ZoneClearScene(this.level));
    } else if (this.t > 90 && !this.doneT) this.doneT = this.t;
  }
  draw(c) {
    // a corner-store docket prints out
    this.level.draw(c);
    c.globalAlpha = 0.4; R(c, 0, 0, W, H, '#000'); c.globalAlpha = 1;
    const rows = [
      ['GUM ST CORNER STORE', ''], ['- - - - - - - - - -', ''],
      [HEROES[G.hero].name, 'ACT ' + this.level.L.act],
      ['TIME ' + Math.floor(this.level.time / 3600) + "'" + String(Math.floor(this.level.time / 60) % 60).padStart(2, '0'), ''],
      ['TIME BONUS', String(this.timeB)], ['APHIDS x100', String(this.aphB)]];
    if (this.perfect || this.wasPerfect) { this.wasPerfect = true; rows.push(['ALL APHIDS!', String(this.perfect)]); }
    rows.push(['- - - - - - - - - -', ''], ['TOTAL', String(G.score)], ['', ''], ['THANKS, COME AGAIN', '']);
    const full = 22 + rows.length * 14, hh = Math.min(full, this.t * 2.2);
    const x = W / 2 - 90, y = 14;
    c.globalAlpha = 0.4; R(c, x + 4, y + 4, 180, hh, '#000'); c.globalAlpha = 1;
    R(c, x, y, 180, hh, '#f6f2e6');
    for (let i = 0; i < 180; i += 6) poly(c, [x + i, y + hh, x + i + 3, y + hh + 4, x + i + 6, y + hh], '#f6f2e6');
    rows.forEach((r, n) => { const yy = y + 10 + n * 14; if (yy + 8 > y + hh) return; text(c, r[0], x + 8, yy, '#2a2420', 8, 'l', null); if (r[1]) text(c, r[1], x + 172, yy, '#2a2420', 8, 'r', null); });
    R(c, x, y, 180, 3, '#d8d2c0');
  }
}

// ---------------- ZONE CLEAR (after boss) ----------------
class ZoneClearScene {
  constructor(level) { this.level = level; this.t = 0; this.page = 0; }
  enter() { AU.play('victory'); }
  update() {
    this.t++;
    if (this.t > 60 && (Input.hit('jump') || Input.hit('start'))) {
      this.page++; this.t = 40; sfx('confirm');
      if (this.page >= 3) setScene(new TitleScene());
    }
  }
  draw(c) {
    const L = this.level.L, t = this.t;
    const cam = { x: L.boss.x0, y: 0 }; Sky.setAct(this.level.actI);
    if (L.zone === 2) { drawLawnLevel(c, L, cam, t); drawLawnFloor(c, L, cam, t); } else { drawGutterLevel(c, L, cam, t); drawGutterFloor(c, L, cam, t); }
    // Baron Squawk flies over, furious
    const mx = lerp(-80, W + 120, clamp((t - 10) / 260, 0, 1));
    drawMyna(c, mx, 70 + Math.sin(t / 10) * 6, 1.4, t, 'fly');
    if (this.page === 0) {
      speech(c, 'BARON SQUAWK', ['BAH! YOU FREED MY RAT, YOU GUTTER GRUBS!', 'NO MATTER. MY LAWN LEGION AWAITS...', 'AND MY MIND-PERCH GROWS STRONGER!']);
    } else if (this.page === 1) {
      R(c, 40, 50, W - 80, 120, '#120c1c'); R(c, 42, 52, W - 84, 116, '#2a1a40');
      text(c, 'ZONE ' + (this.level && this.level.L && this.level.L.zone || 1) + ' CLEAR!', W / 2, 64, '#ffe040', 16, 'c');
      text(c, 'SCORE  ' + G.score, W / 2, 94, '#ffffff', 8, 'c');
      text(c, 'LIVES  ' + G.lives + '   POWER ' + G.power, W / 2, 114, '#ffffff', 8, 'c');
      spr(c, SPR.hero[G.hero].run[(t >> 2) % 12], W / 2, 160);
    } else {
      R(c, 30, 50, W - 60, 120, '#120c1c'); R(c, 32, 52, W - 64, 116, '#1a2a1a');
      text(c, 'NEXT: BACKYARD LAWN ZONE', W / 2, 66, '#a8e65a', 8, 'c');
      text(c, 'GRASS-BLADE FORESTS, SPRINKLERS,', W / 2, 88, '#ffffff', 8, 'c');
      text(c, 'A LAWNMOWER CHASE AND THE GARDEN', W / 2, 106, '#ffffff', 8, 'c');
      text(c, 'THE HOSE DRAIN LEADS DOWN THERE...', W / 2, 124, '#ffffff', 8, 'c');
      text(c, 'GOOD LUCK, BUGS!', W / 2, 152, '#ffe040', 8, 'c');
    }
    if ((t >> 4) % 2 && t > 60) text(c, 'PRESS JUMP', W / 2, H - 16, '#ffffff', 8, 'c');
  }
}
function speech(c, who, lines) {
  R(c, 10, H - 82, W - 20, 76, '#140c0c'); R(c, 12, H - 80, W - 24, 72, '#f6efe0');
  text(c, who, 20, H - 74, '#a03a10', 8);
  lines.forEach((l, i) => text(c, l, 20, H - 56 + i * 16, '#1a1414', 8, 'l', null));
}

// ---------------- GAME OVER ----------------
class GameOverScene {
  constructor(act) { this.act = act; this.t = 0; this.count = 10; }
  enter() { AU.play('over', true); }
  update() {
    this.t++;
    if (G.continues > 0 && this.t > 80) {
      if (this.t % 60 === 0) { this.count--; sfx('select'); }
      if (Input.hit('start') || Input.hit('jump')) { G.continues--; G.lives = 3; G.power = 0; sfx('confirm'); setScene(new LevelScene(this.act)); return; }
      if (this.count < 0) setScene(new TitleScene());
    } else if (G.continues <= 0 && this.t > 240) setScene(new TitleScene());
  }
  draw(c) {
    R(c, 0, 0, W, H, '#0a0610');
    const k = Math.min(1, this.t / 40);
    text(c, 'GAME', lerp(-60, W / 2 - 40, k), 80, '#ffffff', 16, 'c');
    text(c, 'OVER', lerp(W + 60, W / 2 + 40, k), 80, '#ffffff', 16, 'c');
    if (G.continues > 0 && this.t > 80) {
      text(c, 'CONTINUE?', W / 2, 120, '#ffe040', 8, 'c');
      text(c, String(Math.max(0, this.count)), W / 2, 136, '#ffffff', 16, 'c');
      text(c, 'CONTINUES LEFT: ' + G.continues, W / 2, 168, '#8a8496', 8, 'c');
    }
  }
}

// soft ground shadows under creatures: shrink and fade with height above the floor
function drawShadows(c, S, cam) {
  if (!LY.shadows) return;
  const one = (x, y, r) => {
    let gy = groundAt(S.L, x);
    for (const s of S.L.solids) if (!s.gone && x >= s.x && x <= s.x + s.w && s.y >= y - 2 && s.y < (gy === gy ? gy : 1e9)) gy = s.y;
    if (gy !== gy) return;
    const d = gy - y; if (d > 120) return;
    Light.shadow(c, S.L.zone === 2 ? 'lawn' : 'gutter', x - cam.x, gy - cam.y - 1, Math.max(2, r * (1 - d / 200)), 0.38 * (1 - d / 140));
  };
  const p = S.player; if (!p.dead && !p.hidden && !p.climb) one(p.x, p.y, 11);
  for (const e of S.enemies) if (!e.dead && e.x > cam.x - 40 && e.x < cam.x + W + 40) one(e.x, e.y, e.type === 'roach' ? 26 : 9);
}
