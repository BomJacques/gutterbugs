'use strict';
// ===== Zone 2 enemies (hypnotised lawn critters) =====
// earwig  : forceps are on its REAR - when you come up behind it, it arches them over and snaps backwards. Hit it head-on.
// cranefly: slow, bobbing drifter with long dangling legs; floats into your jump arcs.
// slug    : slow; leaves a slick of slime when it's hit.
// snail   : shell blocks hits from the front; stomp the shell or hit it from behind.
// curlgrub: lawn grub (scarab larva) that tunnels under you - dust telegraph, bursts up, then burrows again.
Object.assign(EDEF, {
  earwig: { w: 24, h: 10, hp: 2, spd: 0.55, score: 200, stomp: true, frames: 5 },
  cranefly: { w: 18, h: 14, hp: 1, spd: 0.35, score: 100, stomp: true, frames: 3, flying: true },
  slug: { w: 26, h: 9, hp: 2, spd: 0.18, score: 100, stomp: true, frames: 4 },
  snail: { w: 28, h: 22, hp: 3, spd: 0.22, score: 300, stomp: true, frames: 5 },
  curlgrub: { w: 20, h: 12, hp: 1, spd: 0.7, score: 200, stomp: true, frames: 4 }
});

// ---------- sprites (facing right, like the Zone 1 bugs) ----------
function drawEarwig(c, f, glow) {
  const threat = f === 4, p = (f % 4) / 4;
  [10, 17, 24].forEach((bx, i) => { const a = TAU * (p + i * 0.5); leg(c, 13 + i * 4, 11, bx - Math.cos(a) * 3, 15 - Math.max(0, Math.sin(a)) * 2, 2, '#2a140a'); });
  // abdomen segments + forceps (cerci) at the rear
  for (let k = 0; k < 5; k++) ell(c, 6 + k * 3, 10 - (threat ? k * 0.6 : 0), 3.4, 3, k % 2 ? '#4a2410' : '#5a2c14');
  if (threat) { line(c, 4, 7, 2, 0, '#c0a060'); line(c, 2, 0, 6, -1, '#c0a060'); line(c, 5, 8, 4, 1, '#8a6a30'); line(c, 4, 1, 8, 1, '#8a6a30'); }
  else { line(c, 4, 10, -1 + 2, 7, '#c0a060'); line(c, 2, 7, 1, 11, '#c0a060'); line(c, 4, 11, 1, 13, '#8a6a30'); }
  ell(c, 19, 9, 4, 3, '#8a4a1e'); ell(c, 18, 8, 3, 1, '#c07a3a');          // short elytra
  ell(c, 24, 9, 3, 2.6, '#a05a24');                                        // pronotum
  ell(c, 28, 9, 3, 2.6, '#6a3014'); P(c, 29, 8, glow ? GLOW : '#100'); P(c, 30, 8, glow ? '#fff' : '#100');
  line(c, 30, 8, 33, 4, '#4a2410'); line(c, 30, 9, 34, 7, '#4a2410');
  [12, 19, 26].forEach((bx, i) => { const a = TAU * (p + i * 0.5 + 0.5); leg(c, 14 + i * 4, 12, bx - Math.cos(a) * 3, 15 - Math.max(0, Math.sin(a)) * 2, 2, '#3a1c0c'); });
}
function drawCranefly(c, f, glow) {
  const sw = [0, 1, -1][f];
  for (let i = 0; i < 6; i++) { const ax = 10 + (i % 3) * 2, a = 0.5 + i * 0.35 + sw * 0.08; line(c, ax, 13, ax - 6 + i * 3, 13 + 8, '#5a4a3a'); line(c, ax - 6 + i * 3, 21, ax - 8 + i * 3 + sw, 26, '#5a4a3a'); }
  ell(c, 8, 12, 7, 1.6, '#8a6a4a'); for (let k = 0; k < 5; k++) P(c, 3 + k * 2, 12, '#6a4a2a');
  ell(c, 16, 11, 3, 2.6, '#a0805a'); ell(c, 20, 10, 2, 2, '#7a5a3a');
  P(c, 21, 9, glow ? GLOW : '#100');
  line(c, 14, 9, 13, 6, '#d8c8a0'); P(c, 13, 5, '#f0e0b0');               // halteres
}
function drawSlug(c, f, glow) {
  const s = [0, 1, 2, 1][f];
  ell(c, 14, 9, 13 - s, 3.5, '#5a5048'); ell(c, 14, 8, 12 - s, 2, '#7a6e62');
  for (let k = 0; k < 7; k++) P(c, 5 + k * 3 + (k % 2), 7 + (k % 3), '#3a322c');
  ell(c, 18, 7, 6, 2.6, '#6a5e52');                                        // mantle
  line(c, 24 - s, 7, 27 - s, 2, '#5a5048'); line(c, 23 - s, 7, 25 - s, 3, '#5a5048');
  P(c, 27 - s, 2, glow ? GLOW : '#1a1410'); P(c, 25 - s, 3, glow ? GLOW : '#1a1410');
  R(c, 2, 11, 24 - s, 1, '#a8b4bc');
}
function drawSnail(c, f, glow) {
  const hide = f === 4, s = [0, 1, 2, 1, 0][f];
  if (!hide) {
    ell(c, 16 + s, 19, 14, 3, '#9a8a74'); ell(c, 16 + s, 18, 13, 1.5, '#b8a890');
    line(c, 28 + s, 17, 31 + s, 9, '#8a7a64'); line(c, 27 + s, 17, 28 + s, 11, '#8a7a64');
    P(c, 31 + s, 8, glow ? GLOW : '#1a1410'); P(c, 28 + s, 10, glow ? GLOW : '#1a1410');
  } else ell(c, 16, 20, 10, 2, '#7a6a54');
  // spiral shell
  ell(c, 14, 11, 11, 9, '#7a4a22'); ell(c, 14, 11, 9, 7.5, '#a06a34');
  ell(c, 15, 12, 6, 5, '#7a4a22'); ell(c, 15, 12, 4.5, 3.6, '#c08a4a'); ell(c, 16, 13, 2, 1.6, '#6a3a1a');
  for (let k = 0; k < 4; k++) line(c, 6 + k * 4, 5 + (k % 2), 7 + k * 4, 17 - (k % 2), '#5a3414');
  P(c, 10, 5, '#e0b070'); P(c, 11, 4, '#f0d090');
}
function drawCurlgrub(c, f, glow) {
  const k = [0, 1, 2, 1][f];
  for (let i = 0; i < 7; i++) { const a = Math.PI * (0.15 + i * 0.12) + k * 0.05; ell(c, 11 + Math.cos(a) * 7, 10 - Math.sin(a) * 5 + 2, 3.4, 3.2, i % 2 ? '#ece4d2' : '#f8f2e4'); }
  ell(c, 5, 8, 2.6, 2.4, '#b8aca0');                                       // dark tail end
  ell(c, 18, 9, 3.4, 3, '#c8782a'); P(c, 19, 8, glow ? GLOW : '#3a1a08'); P(c, 20, 10, '#5a2a0a');
  for (let i = 0; i < 3; i++) line(c, 13 + i * 2, 12, 14 + i * 2 + k, 15, '#c8782a');
}
function bakeLawnFoes() {
  const T = { earwig: [36, 16, drawEarwig, 5], cranefly: [30, 28, drawCranefly, 3], slug: [30, 13, drawSlug, 4], snail: [34, 24, drawSnail, 5], curlgrub: [24, 17, drawCurlgrub, 4] };
  for (const k in T) {
    const [w, h, fn, n] = T[k];
    SPR.en[k] = []; SPR.enFree[k] = [];
    for (let f = 0; f < n; f++) { const a = bake(w, h, c => fn(c, f, true)), b = bake(w, h, c => fn(c, f, false)); if (k === 'cranefly') { const wg = { x: 15, y: 9, len: 12, a0: -Math.PI * 0.98, a1: -Math.PI * 0.62 }; wingFan(a.getContext('2d'), wg, f); wingFan(b.getContext('2d'), wg, f); } SPR.en[k].push(a); SPR.enFree[k].push(b); }
    SPR.en[k].flash = flash(SPR.en[k][0]);
  }
}

// ---------- behaviour ----------
const ENEMY_AI = {
  earwig(e, S, dx, adx) {
    const P_ = S.player, behind = sign(dx) === -e.dir;
    if (e.state === 'walk') { e.walk(S.L, e.d.spd); if (behind && adx < 48 && Math.abs(P_.y - e.y) < 20) { e.state = 'threat'; e.st = 26; } }
    else if (e.state === 'threat') { if (--e.st <= 0) { e.state = 'snap'; e.st = 10; sfx('stomp'); } }
    else if (e.state === 'snap') { // forceps lash backwards
      const bx = e.x - e.dir * (e.w / 2 + 8);
      if (!P_.dead && Math.abs(P_.x - bx) < 12 && Math.abs(P_.y - e.y) < 14) P_.hit(S, e.x);
      if (--e.st <= 0) { e.state = 'rest'; e.st = 30; }
    } else if (e.state === 'rest') { if (--e.st <= 0) { e.state = 'walk'; if (adx < 60) e.dir = sign(dx) || e.dir; } }
  },
  cranefly(e, S, dx) {
    e.x = e.x0 + Math.sin(e.t / 90) * 70 + clamp(dx, -40, 40) * 0.0; // wide, lazy drift
    e.x0 += clamp(dx, -1, 1) * e.d.spd * 0.25;
    e.y = e.y0 + Math.sin(e.t / 23) * 10 + Math.sin(e.t / 7) * 1.5;
    e.dir = Math.cos(e.t / 90) > 0 ? 1 : -1;
  },
  slug(e, S) { e.walk(S.L, e.d.spd); },
  snail(e, S, dx, adx) {
    if (e.state === 'walk') { e.walk(S.L, e.d.spd); if (adx < 50 && sign(dx) === e.dir) { e.state = 'hide'; e.st = 90; } }
    else if (e.state === 'hide') { if (--e.st <= 0) e.state = 'walk'; }
  },
  curlgrub(e, S, dx, adx) {
    const P_ = S.player;
    if (e.state === 'walk') e.state = 'under';
    if (e.state === 'under') { // tunnel toward the hero's feet
      e.hidden = true;
      if (adx < 140) { e.x += clamp(dx, -e.d.spd, e.d.spd); const g = groundAt(S.L, e.x); if (g === g) e.y = g; }
      if (adx < 10 && P_.grounded && e.t % 20 === 0) { e.state = 'dust'; e.st = 40; }
    } else if (e.state === 'dust') {
      if (e.t % 4 === 0) FX.burst(e.x, e.y - 1, 2, ['#7a5636', '#9a7450', '#5a9a3e'], 1, 0.12, 12);
      if (--e.st <= 0) { e.state = 'up'; e.st = 110; e.hidden = false; e.vy = -3; e.grounded = false; sfx('thud'); FX.burst(e.x, e.y, 10, ['#7a5636', '#9a7450', '#4e9a34'], 2.2); }
    } else if (e.state === 'up') { e.fall(S.L); if (--e.st <= 0 && e.grounded) { e.state = 'under'; e.hidden = true; FX.burst(e.x, e.y, 6, ['#7a5636', '#9a7450'], 1.4); } }
  }
};
const LAWN_FRAME = {
  earwig: (e, t) => e.state === 'threat' || e.state === 'snap' ? 4 : e.state === 'rest' ? 0 : Math.floor(e.t / 6) % 4,
  cranefly: (e, t) => [0, 2, 1, 2][(t >> 1) % 4],
  slug: e => Math.floor(e.t / 14) % 4,
  snail: e => e.state === 'hide' ? 4 : Math.floor(e.t / 16) % 4,
  curlgrub: e => Math.floor(e.t / 5) % 4
};
// can this hit land? (false = blocked: clank)
function lawnGuard(e, S, kind) {
  const P_ = S.player, stomp = P_.vy > 0 && !P_.grounded && P_.y < e.y - e.h + 8;
  if (e.hidden) return false;
  if (e.type === 'snail' && !stomp && sign(P_.x - e.x) === e.dir) return false;     // shell faces you
  if (e.type === 'earwig' && e.state === 'threat' && !stomp && sign(P_.x - e.x) === -e.dir) return false; // forceps guard the rear
  return true;
}
function lawnOnHit(e, S) {
  if (e.type === 'slug') { const L = S.L; L.slime = L.slime || []; L.slime.push({ x0: e.x - 26, x1: e.x + 26 }); }
  if (e.type === 'snail' && !e.dead) { e.state = 'hide'; e.st = 60; }
}
