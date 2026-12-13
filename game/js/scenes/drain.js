'use strict';
// ===== Drain: third-person section. Camera sits behind the bug; you walk it
// into the pipe at your own pace and fight what comes at you. =====
const D3 = { FOC: 140, VY: 92, CAMY: 0.16, PZ: 1.2 };
const LANES = [-0.9, -0.6, -0.3, 0, 0.3, 0.6, 0.9];

class DrainScene {
  constructor(level, drain) {
    this.level = level; this.drain = drain;
    this.hose = !!(level && level.L && level.L.zone === 2);   // lawn drains are the inside of the garden hose
    this.r = rng(drain.seed + 17);
    this.len = CFG.drain.length; this.z = 0; this.vz = 0; this.walkP = 0;
    this.th = 0; this.thv = 0; this.h = 0; this.hv = 0;
    this.t = 0; this.inv = 0; this.ladies = 0; this.got = 0;
    this.atkT = 0; this.atkCD = 0; this.shots = []; this.clouds = [];
    this.state = 'in'; this.st = 40; this.dead = false; this.rot = 0; this.hurtFlash = 0;
    this.objs = this.generate();
    AU.play('drain');
  }
  generate() {
    const r = this.r, o = [];
    const lane = () => LANES[(r() * LANES.length) | 0];
    let z = 9;
    let ladyLeft = 5;
    while (z < this.len - 10) {
      const k = r();
      if (Math.abs(z - this.len * 0.55) < 3) { // ambush squad: battle through
        LANES.forEach((l, i) => { if (i % 2 === 0) o.push({ k: 'en', type: i === 3 ? 'ant' : 'termite', th: l, z: z + (i % 3) * 0.5, h: 0, hp: 2, vz: -0.015 }); });
        o.push({ k: 'lady', th: LANES[(r() * 7) | 0], z: z + 3, h: 0.25 }); ladyLeft--;
        z += 7; continue;
      }
      if (k < 0.24) { const l = lane(); for (let i = 0; i < 5; i++) o.push({ k: 'aphid', th: l, z: z + i * 0.7, h: 0.06 }); z += 4.5; }
      else if (k < 0.36) { for (let i = 0; i < 7; i++) o.push({ k: 'aphid', th: -0.9 + i * 0.3, z: z + Math.abs(i - 3) * 0.35, h: 0.06 }); z += 4; }
      else if (k < 0.52) { const type = r() < 0.5 ? 'termite' : 'ant'; o.push({ k: 'en', type, th: lane(), z, h: 0, hp: type === 'ant' ? 1 : 2, vz: -0.02 }); z += 3; }
      else if (k < 0.62) { o.push({ k: 'en', type: 'fly', th: lane(), z, h: 0.32, hp: 1, vz: 0, wob: r() * 6 }); z += 3; }
      else if (k < 0.72) { const a = lane(); o.push({ k: 'root', th0: a - 0.45, th1: a + 0.45, z, h: 0.2 }); for (let i = 0; i < 3; i++) o.push({ k: 'aphid', th: a, z: z - 0.3 + i * 0.3, h: 0.36 - Math.abs(i - 1) * 0.08 }); z += 4; }
      else if (k < 0.82) { const a = lane(); o.push({ k: 'rock', th: a, z, h: 0, w: 0.28 }); o.push({ k: 'aphid', th: clamp(a + 0.6, -0.9, 0.9), z, h: 0.06 }); z += 3.2; }
      else if (k < 0.9) { o.push({ k: 'en', type: 'tick', th: lane(), z, h: 0.9, hp: 1, vz: 0, ceiling: true }); z += 3; }
      else { if (ladyLeft > 0) { o.push({ k: 'lady', th: r() < 0.5 ? -1.0 : 1.0, z, h: 0.12 }); ladyLeft--; } z += 3; }
    }
    // reward run to the exit
    for (let i = 0; i < 8; i++) o.push({ k: 'aphid', th: Math.sin(i / 2) * 0.6, z: this.len - 9 + i * 0.6, h: 0.06 });
    return o;
  }
  proj(th, z, h) {
    const dz = z - (this.z - D3.PZ) ;
    if (dz < 0.2) return null;
    const s = D3.FOC / dz, a = th - this.rot, rr = 1 - h;
    return { x: W / 2 + Math.sin(a) * rr * s, y: D3.VY + (Math.cos(a) * rr - D3.CAMY) * s, s: s / (D3.FOC / D3.PZ), dz };
  }
  update() {
    this.t++;
    if (this.state === 'in') { if (--this.st <= 0) this.state = 'run'; }
    if (this.state === 'out') { if (--this.st <= 0) this.level.exitDrain(this.drain, this); return; }
    if (this.dead) { this.st--; if (this.st <= 0) this.level.drainDeath(this); return; }
    if (this.inv > 0) this.inv--; if (this.hurtFlash > 0) this.hurtFlash--;
    if (this.atkCD > 0) this.atkCD--; if (this.atkT > 0) this.atkT--;
    // steering
    if (Input.down('left')) this.thv = Math.max(this.thv - 0.007, -0.055);
    else if (Input.down('right')) this.thv = Math.min(this.thv + 0.007, 0.055);
    else this.thv *= 0.82;
    this.th = clamp(this.th + this.thv, -1.2, 1.2);
    if (Math.abs(this.th) >= 1.2) this.thv = 0;
    this.rot = lerp(this.rot, this.th * 0.6, 0.15);
    // walk: up = forward, down = back off, left/right = circle the pipe wall
    const top = 0.042 + HEROES[G.hero].top * 0.002;
    const want = this.state !== 'run' ? 0 : Input.down('up') ? top : Input.down('down') ? -0.024 : 0;
    this.vz = lerp(this.vz, want, 0.12);
    if (this.vz > 0) { const blk = this.blocker(); if (blk) { this.vz = 0; } }
    this.z = Math.max(0, this.z + this.vz);
    this.walkP += Math.abs(this.vz) * 4.2 + Math.abs(this.thv) * 3;
    // jump
    if (Input.hit('jump') && this.h <= 0) { this.hv = 0.07 + HEROES[G.hero].jump * 0.0016; sfx('jump'); }
    this.hv -= 0.0045; this.h += this.hv; if (this.h < 0) { this.h = 0; this.hv = 0; }
    // attack
    if (Input.hit('attack') && this.atkCD <= 0) this.attack();
    const pm = 1 + 0.5 * G.power;
    for (const s of this.shots) {
      s.z += s.vz; s.life--;
      for (const o of this.objs) if (o.k === 'en' && !o.dead && Math.abs(o.z - s.z) < 0.5 && Math.abs(o.th - s.th) < 0.22) { this.kill(o, s.dmg); s.life = 0; break; }
    }
    this.shots = this.shots.filter(s => s.life > 0);
    for (const c of this.clouds) {
      c.life--; c.z += 0.01;
      if (this.t % 10 === 0) for (const o of this.objs) if (o.k === 'en' && !o.dead && Math.abs(o.z - c.z) < 0.9 && Math.abs(o.th - c.th) < 0.55) this.kill(o, 1 * pm);
    }
    this.clouds = this.clouds.filter(c => c.life > 0);
    // objects
    const pz = this.z;
    for (const o of this.objs) {
      if (o.dead || o.got) continue;
      if (o.k === 'en') {
        const dz = o.z - pz;
        if (o.fz === undefined) o.fz = o.z;
        if (o.stun > 0) o.stun--;
        else if (dz < 9 && dz > -1) {
          // close in, line up, then rear back and strike
          if (o.type !== 'tick') o.th += clamp(this.th - o.th, -0.008, 0.008);
          if (o.atk > 0) { o.atk--; if (o.atk === 12) o.lunge = 1; if (o.atk < 12) o.z -= 0.02; if (o.atk === 0) { o.lunge = 0; o.z += 0.24; } }
          else if (dz > 0.55) o.z -= o.type === 'fly' ? 0.02 : o.type === 'ant' ? 0.016 : 0.011;
          else if (Math.abs(o.th - this.th) < 0.3 && this.t % 50 === (o.z * 97 | 0) % 50) o.atk = CFG.drain.enemyWindup;
        }
        if (o.type === 'fly') { o.h = 0.32 + Math.sin(this.t / 14 + (o.wob || 0)) * 0.06; }
        if (o.ceiling && dz < 4.5) { o.h = Math.max(0, o.h - 0.05); }
      }
      const dz = o.z - pz;
      if (dz < -0.6) continue;
      if (Math.abs(dz) < (o.k === 'en' ? 0.6 : 0.28)) this.collide(o);
    }
    if (this.z >= this.len - 2 && this.state === 'run') { this.state = 'out'; this.st = 40; sfx('drain'); }
  }
  blocker() {
    for (const o of this.objs) {
      if (o.dead || o.got) continue;
      const dz = o.z - this.z; if (dz < 0 || dz > 0.5) continue;
      if (o.k === 'en' && Math.abs(o.th - this.th) < 0.22 && Math.abs(o.h - this.h) < 0.2) return o;
      if (o.k === 'rock' && Math.abs(o.th - this.th) < o.w && this.h < 0.28) return o;
      if (o.k === 'root' && this.th > o.th0 && this.th < o.th1 && this.h < o.h) return o;
    }
    return null;
  }
  attack() {
    const id = HEROES[G.hero].atk, pm = 1 + 0.5 * G.power;
    this.atkT = 12;
    if (id === 'web') { this.atkCD = 14; this.shots.push({ th: this.th, z: this.z + 0.2, h: this.h + 0.12, vz: 0.28, life: 40, dmg: pm }); sfx('web'); }
    else if (id === 'spray') { this.atkCD = 26; this.hitZone(2.4 + G.power * 0.4, 0.48, 2 * pm); sfx('spray'); this.sprayT = 14; }
    else if (id === 'slash') { this.atkCD = 12; this.hitZone(1.5 + G.power * 0.3, 0.32, 2 * pm); sfx('slash'); this.slashT = 8; }
    else { this.atkCD = 40; this.clouds.push({ th: this.th, z: this.z + 1.2, life: 80 }); sfx('stink'); }
  }
  hitZone(range, wth, dmg) {
    for (const o of this.objs) if (o.k === 'en' && !o.dead) { const dz = o.z - this.z; if (dz > -0.3 && dz < range && Math.abs(o.th - this.th) < wth) this.kill(o, dmg); }
  }
  kill(o, dmg) {
    o.hp -= dmg; o.flash = 6; o.stun = CFG.drain.stun; o.atk = 0; o.lunge = 0; o.z += CFG.drain.knockback;
    if (o.hp <= 0) { o.dead = true; G.score += 100; sfx('pop'); const p = this.proj(o.th, o.z, o.h); if (p) { FX.burst(p.x, p.y - 8 * p.s, 10, [GLOW, '#fff'], 2.5 * p.s, 0.05, 18); FX.popText(p.x, p.y - 20 * p.s, '100'); } }
    else sfx('stomp');
  }
  collide(o) {
    const dth = Math.abs(o.th - this.th);
    if (o.k === 'aphid') {
      if (dth < 0.17 && Math.abs(o.h - this.h) < 0.28) { o.got = true; this.got++; addAphids(1); sfx('aphid'); }
    } else if (o.k === 'lady') {
      if (dth < 0.2 && Math.abs(o.h - this.h) < 0.3) { o.got = true; this.ladies++; G.power = Math.min(3, G.power + 1); G.score += 500; sfx('power'); FX.popText(W / 2, 120, G.power >= 3 ? 'MAX POWER!' : 'POWER UP!', '#ff6060'); }
    } else if (o.k === 'en') {
      if (o.dead || dth > 0.17) return;
      if (this.h > o.h + 0.12 && this.hv < 0) { this.kill(o, 2); this.hv = 0.06; return; }
      if (o.lunge && Math.abs(this.h - o.h) < 0.22) { this.hurt(); this.z = Math.max(0, this.z - 0.6); }
    }
  }
  hurt() {
    if (this.inv > 0 || this.dead) return;
    if (G.aphids > 0) {
      const n = Math.min(G.aphids, 32);
      for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI; FX.add({ x: W / 2, y: 180, vx: Math.cos(a) * 3, vy: -Math.sin(a) * 4, g: 0.2, col: '#a8e65a', size: 3, life: 40 }); }
      G.aphids = 0; G.power = Math.max(0, G.power - 1);
      this.inv = 90; this.hurtFlash = 8; sfx('hurt'); sfx('scatter');
    } else { this.dead = true; this.st = 90; AU.stop(); sfx('die'); }
  }
  draw(c) {
    const t = this.t, hose = this.hose, DK = hose ? '#031008' : '#050506';
    R(c, 0, 0, W, H, hose ? '#2a7a3e' : '#6e685d'); // pipe colour behind the rings: no grey-on-black edge to flicker
    const cz = this.z - D3.PZ, base = Math.floor(cz);
    const rings = [];
    for (let k = 16; k >= 0; k--) {
      const z = base + k + 1, dz = z - cz;
      if (dz < 0.3) continue;
      const s = D3.FOC / dz;
      rings.push({ z, dz, s, cx: W / 2, cy: D3.VY - D3.CAMY * s });
    }
    rings.reverse(); // near -> far
    const fog = dz => clamp(dz / 15, 0, 1);
    // near-to-far filled discs paint the pipe segments
    for (let i = 0; i < rings.length; i++) {
      const g = rings[i];
      const seg = g.z % 2 === 0;
      const base = hose ? (seg ? '#2f8d48' : '#287a3c') : (seg ? '#736d62' : '#6e685d');
      c.fillStyle = mix(base, DK, fog(g.dz));
      c.beginPath(); c.arc(g.cx, g.cy, g.s, 0, TAU); c.fill();
      c.strokeStyle = mix(hose ? '#62d88a' : '#5e5950', DK, fog(g.dz)); c.lineWidth = Math.max(1, g.s * (hose ? 0.03 : 0.015));
      c.stroke();
    }
    // end: daylight or darkness
    const endDz = this.len - cz;
    if (endDz < 17) {
      const s = D3.FOC / Math.max(0.3, endDz);
      c.fillStyle = '#fff6d0'; c.beginPath(); c.arc(W / 2, D3.VY - D3.CAMY * s, s, 0, TAU); c.fill();
      c.fillStyle = '#8fd0ff'; c.beginPath(); c.arc(W / 2, D3.VY - D3.CAMY * s - s * 0.2, s * 0.7, Math.PI, TAU); c.fill();
    } else { c.fillStyle = DK; c.beginPath(); c.arc(W / 2, D3.VY - D3.CAMY * 9, 10, 0, TAU); c.fill(); }
    // water trickle + longitudinal seams
    for (let i = 0; !hose && i + 1 < rings.length; i++) {
      const a = rings[i], b = rings[i + 1];
      const pt = (g, th) => [g.cx + Math.sin(th - this.rot) * g.s, g.cy + Math.cos(th - this.rot) * g.s];
      const [x0, y0] = pt(a, -0.16), [x1, y1] = pt(a, 0.16), [x2, y2] = pt(b, 0.16), [x3, y3] = pt(b, -0.16);
      c.fillStyle = mix('#4a5c62', DK, fog(a.dz));
      c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.lineTo(x2, y2); c.lineTo(x3, y3); c.fill();
      c.strokeStyle = mix('#7c766a', DK, fog(a.dz)); c.lineWidth = 1;
      for (const th of [-1.4, 1.4, Math.PI]) { const [p0, q0] = pt(a, th), [p1, q1] = pt(b, th); c.beginPath(); c.moveTo(p0, q0); c.lineTo(p1, q1); c.stroke(); }
      if ((a.z * 37) % 11 < 2) { const [rx, ry] = pt(a, 2.2); c.fillStyle = mix('#3a5a2a', DK, fog(a.dz)); c.beginPath(); c.arc(rx, ry, a.s * 0.08, 0, TAU); c.fill(); }
    }
    // HOSE INTERIOR: braided green rubber lit by sun through the wall, a pool of water along the floor
    if (hose) for (let i = 0; i + 1 < rings.length; i++) {
      const a = rings[i], b = rings[i + 1], f = fog(a.dz);
      const pt = (g, th) => [g.cx + Math.sin(th - this.rot) * g.s, g.cy + Math.cos(th - this.rot) * g.s];
      const quad = (th0, th1, col) => { const [x0, y0] = pt(a, th0), [x1, y1] = pt(a, th1), [x2, y2] = pt(b, th1), [x3, y3] = pt(b, th0); c.fillStyle = mix(col, DK, f); c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.lineTo(x2, y2); c.lineTo(x3, y3); c.fill(); };
      quad(Math.PI - 0.8, Math.PI + 0.8, '#47b862');            // sunlit top wall
      quad(Math.PI - 0.35, Math.PI + 0.35, '#8fe8a0');
      quad(-0.55, 0.55, '#2c6f9e'); quad(-0.32, 0.32, '#4aa0d2'); // water along the floor
      if ((a.z + Math.floor(t / 5)) % 4 === 0) quad(-0.12, 0.12, '#c4f2ff');   // moving glint
      c.strokeStyle = mix('#46b064', DK, f); c.lineWidth = 1;     // braid of the reinforcing thread
      for (let k = 0; k < 12; k++) { const th = k * TAU / 12, [p0, q0] = pt(a, th), [p1, q1] = pt(b, th + 0.26); c.beginPath(); c.moveTo(p0, q0); c.lineTo(p1, q1); c.stroke(); }
      if ((a.z * 53) % 7 < 1.3) { const [bx, by] = pt(a, ((a.z * 13) % 10) / 12 - 0.4); c.fillStyle = mix('#e0f6ff', DK, f); c.beginPath(); c.arc(bx, by - a.s * 0.05, Math.max(1, a.s * 0.035), 0, TAU); c.fill(); }   // bubble
      if ((a.z * 29) % 9 < 1) { const [dx, dy] = pt(a, Math.PI + ((a.z * 7) % 5 - 2) * 0.2); c.fillStyle = mix('#bfeaff', DK, f); c.fillRect(Math.round(dx), Math.round(dy + ((t + a.z * 9) % 24) * a.s * 0.012), 1, 2); }   // condensation drip
    }
    // objects far -> near
    const list = [];
    for (const o of this.objs) { if (o.dead || o.got) continue; const dz = o.z - cz; if (dz > 0.4 && dz < 15) list.push(o); }
    for (const s of this.shots) list.push(Object.assign({ k: 'shot' }, s));
    for (const cl of this.clouds) list.push(Object.assign({ k: 'cloud', h: 0.2 }, cl));
    list.push({ k: 'player', z: this.z, th: this.th, h: this.h });
    list.sort((a, b) => b.z - a.z);
    c.imageSmoothingEnabled = false;
    for (const o of list) this.drawObj(c, o, t);
    // HUD
    R(c, 120, 7, 160, 3, '#202028'); R(c, 120, 7, 160 * clamp(this.z / this.len, 0, 1), 3, '#6ac0e0'); R(c, 118 + 160 * clamp(this.z / this.len, 0, 1), 5, 4, 7, '#ffffff');
    c.drawImage(SPR.aphid[(t >> 4) % 2], 8, 5); text(c, String(G.aphids).padStart(3, '0'), 24, 6, G.aphids === 0 && (t >> 3) % 2 ? '#ff4040' : '#ffffff');
    for (let i = 0; i < 3; i++) c.drawImage(i < G.power ? SPR.lady[0] : SPR.lady[1], W - 52 + i * 15, 4), i >= G.power && (c.globalAlpha = 1);
    for (let i = G.power; i < 3; i++) { c.globalAlpha = 0.6; R(c, W - 52 + i * 15, 4, 14, 11, '#101014'); c.globalAlpha = 1; }
    if (this.t < 400) text(c, 'UP WALK  DOWN BACK  L/R CIRCLE', W / 2, H - 12, '#8a8476', 8, 'c');
    if (this.hurtFlash > 0) { c.globalAlpha = 0.3; R(c, 0, 0, W, H, '#ff2020'); c.globalAlpha = 1; }
    if (this.state === 'in') { const k = this.st / 40; c.fillStyle = '#000'; c.globalAlpha = k; R(c, 0, 0, W, H, '#000'); c.globalAlpha = 1; if (this.st > 10) text(c, 'INTO THE DRAIN!', W / 2, 100, '#ffe040', 16, 'c'); }
    if (this.state === 'out') { c.globalAlpha = 1 - this.st / 40; R(c, 0, 0, W, H, '#ffffff'); c.globalAlpha = 1; }
  }
  drawObj(c, o, t) {
    if (o.k === 'root') {
      const steps = 8; c.strokeStyle = '#5a3a1e';
      const p0 = this.proj((o.th0 + o.th1) / 2, o.z, 0); if (!p0) return;
      c.lineWidth = Math.max(2, p0.s * 10); c.lineCap = 'round'; c.beginPath();
      for (let i = 0; i <= steps; i++) { const th = lerp(o.th0, o.th1, i / steps); const p = this.proj(th, o.z, Math.sin(i / steps * Math.PI) * o.h); if (!p) return; i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y); }
      c.stroke(); c.strokeStyle = '#8a6a3a'; c.lineWidth = Math.max(1, p0.s * 3); c.stroke();
      return;
    }
    const p = this.proj(o.th, o.z, o.h); if (!p) return;
    const fade = clamp(1 - (p.dz - 9) / 6, 0, 1);
    c.globalAlpha = fade;
    const sh = this.proj(o.th, o.z, 0);
    if (sh && o.k !== 'cloud' && o.k !== 'shot') { c.globalAlpha = fade * 0.35; c.fillStyle = '#000'; c.beginPath(); c.ellipse(sh.x, sh.y, 10 * p.s, 3 * p.s, -(o.th - this.rot) * 0.9, 0, TAU); c.fill(); c.globalAlpha = fade; }
    const rotA = -(o.th - this.rot) * 0.9;
    if (o.k === 'aphid') spr(c, aphidImg(t, o.z * 97), p.x, p.y, false, p.s * 1.3, rotA);
    else if (o.k === 'lady') { spr(c, SPR.lady[(t >> 3) % 2], p.x, p.y, false, p.s * 1.6, rotA); if ((t >> 2) % 2) P(c, p.x + 8 * p.s, p.y - 16 * p.s, '#ffffff'); }
    else if (o.k === 'rock') { c.fillStyle = '#4a463e'; c.beginPath(); c.ellipse(p.x, p.y - 12 * p.s, 22 * p.s, 16 * p.s, rotA, 0, TAU); c.fill(); c.fillStyle = '#6a665c'; c.beginPath(); c.ellipse(p.x - 4 * p.s, p.y - 16 * p.s, 12 * p.s, 8 * p.s, rotA, 0, TAU); c.fill(); }
    else if (o.k === 'en') {
      const fr = SPR.front[o.type]; const img = fr[(t >> 3) % 2];
      if (o.ceiling && o.h > 0.05) line(c, p.x, p.y - 20 * p.s, p.x, p.y - 200 * p.s, '#d8d8e0');
      const rear = o.atk > 12 ? -Math.min(6, (CFG.drain.enemyWindup - o.atk)) * p.s : 0; // rears up before it strikes
      spr(c, o.flash > 0 && (t % 2) ? flash(img) : img, p.x + (o.atk > 12 ? ((t >> 1) % 2 ? 1 : -1) : 0), p.y + rear, false, p.s * (o.lunge ? 1.75 : 1.5), rotA);
      if (o.atk > 12 && (t >> 2) % 2) text(c, '!', p.x, p.y - 30 * p.s + rear, '#ff5050', 8, 'c');
      if (o.flash > 0) o.flash--;
    }
    else if (o.k === 'shot') { c.fillStyle = '#f4f4ff'; c.beginPath(); c.arc(p.x, p.y - 6 * p.s, 5 * p.s + 1, 0, TAU); c.fill(); }
    else if (o.k === 'cloud') { for (let i = 0; i < 5; i++) { c.fillStyle = i % 2 ? '#b8d060' : '#d0e080'; c.globalAlpha = fade * 0.6; c.beginPath(); c.arc(p.x + Math.sin(t / 8 + i) * 18 * p.s, p.y - (10 + i * 5) * p.s, 14 * p.s, 0, TAU); c.fill(); } }
    else if (o.k === 'player') {
      c.globalAlpha = 1;
      if (this.inv > 0 && (t >> 2) % 2) return;
      if (this.dead) { spr(c, SPR.rear[G.hero].jump[0], p.x, p.y - (90 - this.st) * 2, false, 1, (90 - this.st) * 0.2); return; }
      const set = SPR.rear[G.hero];
      const moving = Math.abs(this.vz) > 0.004 || Math.abs(this.thv) > 0.01;
      const img = this.atkT > 0 ? set.attack[0] : this.h > 0 ? set.jump[0] : moving ? set.walk[Math.floor(this.walkP) % set.walk.length] : set.idle[0];
      spr(c, img, p.x, p.y + 4, false, 1.6, rotA);
      if (this.sprayT > 0) { this.sprayT--; for (let i = 0; i < 3; i++) FX.add({ x: p.x, y: p.y - 14, vx: (Math.random() - 0.5) * 3, vy: -2 - Math.random() * 2, g: 0.05, col: ['#fff', '#fff0b0', '#ffd060'][i], size: 3, life: 16 }); }
      if (this.slashT > 0) { this.slashT--; c.strokeStyle = '#eaffd0'; c.lineWidth = 2; c.beginPath(); c.arc(p.x, p.y - 30, 26, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); }
    }
    c.globalAlpha = 1;
  }
}
