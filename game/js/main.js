'use strict';
// ===== Title, story, hero select, boot + main loop =====
function bigText(c, str, x, y, scale, col, col2) {
  const a = textImg(str, 16, col), b = textImg(str, 16, col2), sh = textImg(str, 16, '#2a1a40');
  const w = a.width * scale, h = a.height * scale, dx = Math.round(x - w / 2);
  c.imageSmoothingEnabled = false;
  c.drawImage(sh, dx + scale * 2, y + scale * 2, w, h);
  c.drawImage(a, dx, y, w, h);
  c.save(); c.beginPath(); c.rect(dx, y + h * 0.55, w, h); c.clip(); c.drawImage(b, dx, y, w, h); c.restore();
}

class TitleScene {
  constructor() { this.t = 0; this.L = buildAct(0); this.seen = TitleScene.seen; }
  enter() { AU.play('title'); }
  update() {
    this.t++;
    if (Input.hitKey('KeyN')) { resetProg(); sfx('confirm'); }
    if (Input.hitKey('KeyH')) { G.hubMode = !G.hubMode; sfx('select'); }
    { const kr = Input.hitKey('KeyR'), kc = Input.hitKey('KeyC'); if (this.t > 10 && (kr || kc)) { G.runSeed = kr ? newRunSeed() : 0; sfx('confirm'); this.L = buildAct(0); } }
    if (this.t > 30 && (Input.hit('start') || Input.hit('jump') || Input.hit('attack'))) {
      sfx('confirm');
      if (!TitleScene.seen) { TitleScene.seen = true; setScene(new StoryScene()); }
      else setScene(new SelectScene());
    }
  }
  draw(c) {
    const t = this.t, L = this.L;
    const cam = { x: (t * 0.6) % (L.len - W - 400), y: -20 };
    drawGutterLevel(c, L, cam, t); drawGutterFloor(c, L, cam, t);
    for (const d of L.decor) if (d.layer === 'floor') drawDecor(c, d, cam.x, cam.y, t);
    for (const s of L.solids) drawSolid(c, s, cam.x, cam.y, t);
    // the four heroes running in formation
    for (let i = 0; i < 4; i++) {
      const x = ((t * 1.4 + i * 46) % (W + 200)) - 100;
      spr(c, SPR.hero[i].run[Math.floor(t / 3 + i) % 12], x, GY - cam.y + 3);
    }
    c.globalAlpha = 0.55; R(c, 0, 18, W, 92, '#120c1c'); c.globalAlpha = 1;
    bigText(c, 'GUTTERBUGS', W / 2, 26, 2, '#ffe040', '#f08a24');
    text(c, "A BUG'S-EYE ADVENTURE", W / 2, 76, '#a8e65a', 8, 'c');
    text(c, 'THE BARON IS WATCHING...', W / 2, 92, '#d27bff', 8, 'c');
    if ((t >> 5) % 2 === 0) text(c, 'PRESS START', W / 2, 140, '#ffffff', 8, 'c');
    text(c, 'SAVED: ' + progSummary() + '   N: NEW GAME', W / 2, 182, '#8a8496', 8, 'c');
    text(c, G.hubMode ? 'HUB WORLD   H: LINEAR ACTS' : 'LINEAR ACTS   H: HUB WORLD', W / 2, 170, '#c8c0d8', 8, 'c');
    text(c, G.runSeed ? 'SEED ' + G.runSeed + '   R REROLL   C CLASSIC' : 'CLASSIC LAYOUT   R NEW SEED', W / 2, 158, G.runSeed ? '#a8e65a' : '#8a8496', 8, 'c');
    text(c, 'ORIGINAL GAME  DEMO SLICE  2026', W / 2, H - 12, '#8a8496', 8, 'c');
  }
}

const STORY = [
  { lines: ['HIGH ABOVE GUM STREET, A SCHEMING INDIAN', 'MYNA CALLED BARON SQUAWK WIRED A BROKEN', 'TV ANTENNA INTO A MACHINE: THE MIND-PERCH.'], art: 'baron' },
  { lines: ['ITS SIGNAL HYPNOTISES THE BUGS OF THE', 'SUBURB. THEIR EYES GLOW PURPLE, AND THEY', 'MARCH TO THE BARON\'S ORDERS.'], art: 'march' },
  { lines: ['HIS PLAN: RAISE A BUG ARMY, MUTATE THE RATS', 'AND POSSUMS INTO GENERALS, AND DRIVE THE', 'HUMANS OUT. THE BIRDS WILL RULE THE STREET.'], art: 'mutant' },
  { lines: ['BUT DOWN IN THE GUTTER, BELOW THE KERB,', 'FOUR BUGS ARE OUT OF THE SIGNAL\'S REACH...', ''], art: 'heroes' },
  { lines: ['FREE THE BUGS. BEAT THE MUTANTS.', 'CLIMB THE POWER POLE. TOPPLE THE BARON.', ''], art: 'go' }
];
class StoryScene {
  constructor() { this.i = 0; this.t = 0; this.chars = 0; }
  enter() { AU.play('title'); }
  update() {
    this.t++;
    const total = STORY[this.i].lines.join('').length;
    this.chars = Math.min(total, this.chars + 0.6);
    if (Input.hit('start')) { setScene(new SelectScene()); return; }
    if (Input.hit('jump') || Input.hit('attack')) {
      if (this.chars < total) this.chars = total;
      else { this.i++; this.t = 0; this.chars = 0; sfx('select'); if (this.i >= STORY.length) setScene(new SelectScene()); }
    }
  }
  draw(c) {
    const s = STORY[Math.min(this.i, STORY.length - 1)], t = this.t;
    R(c, 0, 0, W, H, '#0a0610');
    // art window
    c.save(); c.beginPath(); c.rect(20, 8, W - 40, 112); c.clip(); c.translate(0, -16);
    storyArt(c, s.art, t);
    c.restore();
    R(c, 20, 8, W - 40, 2, '#d27bff'); R(c, 20, 118, W - 40, 2, '#d27bff');
    let left = Math.floor(this.chars);
    s.lines.forEach((ln, k) => { const part = ln.slice(0, Math.max(0, left)); left -= ln.length; if (part) text(c, part, 24, 132 + k * 19, '#ffffff', 8); });
    if ((t >> 4) % 2) text(c, 'JUMP: NEXT   START: SKIP', W / 2, H - 12, '#8a8496', 8, 'c');
  }
}
function storyArt(c, art, t) {
  const sky = (a, b) => { for (let y = 12; y < 144; y += 4) R(c, 20, y, W - 40, 4, mix(a, b, (y - 12) / 132)); };
  const rings = (x, y) => { c.strokeStyle = '#d27bff'; c.lineWidth = 1; for (let k = 0; k < 4; k++) { const r = ((t + k * 20) % 80); c.globalAlpha = 1 - r / 80; c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke(); } c.globalAlpha = 1; };
  if (art === 'baron') {
    sky('#2a1a4a', '#f08a5a');
    for (let i = 0; i < 8; i++) R(c, 30 + i * 46, 110 - (i % 3) * 8, 40, 40, '#1a1230');
    R(c, 250, 40, 8, 110, '#1a1424'); R(c, 214, 50, 80, 5, '#1a1424');
    for (let x = 20; x < W - 20; x++) P(c, x, 56 + Math.round(Math.sin(x / 60) * 6), '#1a1424');
    rings(266, 52);
    drawMyna(c, 262, 50, 1.3, t, 'perch');
  } else if (art === 'march') {
    sky('#1a1a3a', '#3a2a5a');
    rings(W / 2, 20);
    R(c, 20, 120, W - 40, 24, '#4a4a50'); R(c, 20, 118, W - 40, 2, '#8a8a90');
    for (let i = 0; i < 9; i++) { const x = ((t * 0.6 + i * 44) % 400); spr(c, SPR.en[i % 3 === 0 ? 'termite' : 'ant'][Math.floor(t / 6 + i) % 4], x, 122, false, 2); }
  } else if (art === 'mutant') {
    sky('#0a0a1a', '#3a1a2a');
    rings(200, 30);
    ell(c, 180, 130, 90, 40, '#1a1014'); ell(c, 120, 106, 40, 28, '#1a1014'); poly(c, [100, 90, 50, 116, 100, 126], '#1a1014');
    ell(c, 104, 100, 5, 5, (t >> 3) % 2 ? '#d27bff' : '#9a4adf'); ell(c, 118, 82, 22, 8, '#5a6070');
    line(c, 112, 76, 104, 58, '#5a6070', 2); ell(c, 103, 56, 4, 4, '#e070ff');
    ell(c, 320, 120, 40, 30, '#1a1014'); ell(c, 300, 92, 20, 18, '#1a1014'); ell(c, 292, 90, 4, 4, '#d27bff'); line(c, 340, 140, 380, 100, '#1a1014', 6);
  } else if (art === 'heroes') {
    sky('#88ccf4', '#d8ecec');
    R(c, 20, 40, W - 40, 80, '#bdb9ae'); R(c, 20, 40, W - 40, 6, '#ece9e0');
    R(c, 20, 120, W - 40, 24, '#c6c1b4');
    for (let i = 0; i < 4; i++) spr(c, SPR.hero[i].idle[Math.floor(t / 10 + i * 2) % 8], 90 + i * 74, 128, false, 2);
  } else {
    sky('#ffb060', '#ffe0a0');
    R(c, 20, 120, W - 40, 24, '#c6c1b4');
    for (let i = 0; i < 4; i++) spr(c, SPR.hero[i].run[Math.floor(t / 3 + i) % 12], ((t * 2 + i * 60) % 460) - 30, 128, false, 2);
    drawMyna(c, 330, 60, 0.8, t, 'perch', true);
  }
}

class SelectScene {
  constructor() { this.sel = G.hero || 0; this.t = 0; this.chosen = -1; }
  enter() { AU.play('title'); }
  update() {
    this.t++;
    if (this.chosen >= 0) { if (++this.ct > 50) { newGame(this.chosen); setScene(G.hubMode ? new HubScene() : new LevelScene(0)); } return; }
    if (Input.hit('left')) { this.sel = (this.sel + 3) % 4; sfx('select'); }
    if (Input.hit('right')) { this.sel = (this.sel + 1) % 4; sfx('select'); }
    if (Input.hit('jump') || Input.hit('start') || Input.hit('attack')) { this.chosen = this.sel; this.ct = 0; sfx('confirm'); }
  }
  draw(c) {
    const t = this.t;
    R(c, 0, 0, W, H, '#140c20');
    for (let y = 0; y < H; y += 8) for (let x = ((y / 8) % 2) * 8; x < W; x += 16) R(c, x, y, 8, 8, '#1a1028');
    text(c, 'CHOOSE YOUR BUG', W / 2, 8, '#ffe040', 16, 'c');
    for (let i = 0; i < 4; i++) {
      const x = 14 + i * 94, y = 30, on = i === this.sel;
      R(c, x, y, 88, 84, on ? HEROES[i].col : '#3a2a4a');
      R(c, x + 2, y + 2, 84, 80, on ? '#2a1a3a' : '#1e1430');
      R(c, x + 2, y + 62, 84, 20, '#bdb9ae'); R(c, x + 2, y + 62, 84, 2, '#ece9e0');
      const set = SPR.hero[i];
      const img = on ? (this.chosen === i ? set.attack[Math.min(4, (this.ct >> 2))] : set.walk[(t >> 2) % 12]) : set.idle[(t >> 3) % 8];
      spr(c, img, x + 44, y + 66, false, 2);
      text(c, HEROES[i].name, x + 44, y + 72, on ? '#ffffff' : '#8a8496', 8, 'c');
    }
    const h = HEROES[this.sel];
    text(c, h.bug, W / 2, 122, h.col, 8, 'c');
    h.desc.forEach((d, k) => text(c, d, W / 2, 140 + k * 15, '#ffffff', 8, 'c'));
    ['SPD', 'JMP', 'POW'].forEach((s, k) => {
      const x = 30 + k * 120, y = 190;
      text(c, s, x, y, '#ffe040');
      for (let j = 0; j < 5; j++) R(c, x + 30 + j * 13, y, 10, 7, j < h.stats[k] ? h.col : '#3a2a4a');
    });
    if ((t >> 4) % 2) text(c, '< >  CHOOSE    JUMP  GO!', W / 2, H - 13, '#8a8496', 8, 'c');
  }
}

// ---------- boot ----------
bakeAll();
bakeGutterBG(); bakeLawnBG(); bakeLawnFoes();
class BootScene {
  constructor() { this.t = 0; }
  update() { this.t++; if (Input.anyHit() && this.t > 10) { AU.unlock(); setScene(new TitleScene()); } }
  draw(c) {
    R(c, 0, 0, W, H, '#0a0610');
    text(c, 'GUTTERBUGS', W / 2, 80, '#ffe040', 16, 'c');
    if ((this.t >> 5) % 2 === 0) text(c, document.documentElement.classList.contains('touch') ? 'TAP JUMP TO START' : 'PRESS ANY KEY', W / 2, 120, '#ffffff', 8, 'c');
    text(c, document.documentElement.classList.contains('touch') ? 'TOUCH CONTROLS ON' : 'KEYBOARD OR GAMEPAD', W / 2, 150, '#8a8496', 8, 'c');
  }
}
G.scene = new BootScene();
let last = performance.now(), acc = 0;
const STEP = 1000 / 60;
// Fixed 60 Hz simulation. On screens faster than ~75 Hz the hero, enemies and camera are drawn part-way between their last two
// simulated positions, so motion is smooth at 144 Hz instead of repeating each frame 2-3 times.
let rafEma = 16.7;
function snapshot(S) {
  if (!S || !S.player) return;
  const p = S.player; p._px = p.x; p._py = p.y;
  if (S.cam) { S.cam._px = S.cam.x; S.cam._py = S.cam.y; }
  if (S.enemies) for (const e of S.enemies) { e._px = e.x; e._py = e.y; }
}
function drawBlended(S, a) {
  const saved = [], set = o => { if (!o || o._px === undefined) return; const dx = o.x - o._px, dy = o.y - o._py; if (Math.abs(dx) > 40 || Math.abs(dy) > 40) return; saved.push(o, o.x, o.y); o.x = o._px + dx * a; o.y = o._py + dy * a; };
  set(S.player); set(S.cam); if (S.enemies) for (const e of S.enemies) set(e);
  try { S.draw(ctx); } finally { for (let i = 0; i < saved.length; i += 3) { saved[i].x = saved[i + 1]; saved[i].y = saved[i + 2]; } }
}
function frame(now) {
  rafEma += (Math.min(100, now - last) - rafEma) * 0.05;
  acc += DEV.scaleDt(Math.min(100, now - last)); last = now;
  let n = 0;
  while (acc >= STEP && n < 4) {
    Input.update();
    snapshot(G.scene);
    if (DEV.shouldUpdate()) try { G.scene.update(); DEV.afterUpdate(); } catch (e) { console.error(e); }
    acc -= STEP; n++;
  }
  if (n === 4) acc = 0;
  if (Input.hitKey('KeyQ')) { Post.q = (Post.q + 2) % 3; Post.slow = 0; FX.popText && G.scene && G.scene.cam && FX.popText(G.scene.cam.x + W / 2, G.scene.cam.y + 40, 'FX ' + ['OFF', 'LOW', 'HIGH'][Post.q], '#ffffff'); }
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.imageSmoothingEnabled = false;
  try { if (rafEma < 13.5 && G.scene.player && G.scene.cam && !G.scene.paused) drawBlended(G.scene, acc / STEP); else G.scene.draw(ctx); DEV.draw(ctx); } catch (e) { console.error(e); }
  Post.watch(now - (frame.prev || now)); frame.prev = now;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
window.GAME = G;
DEV.init();
