'use strict';
// ===== Procedural pixel-art sprites (baked once at boot) =====
const TAU = Math.PI * 2;
function leg(c, ax, ay, fx, fy, up, col, th) {
  const kx = (ax + fx) / 2, ky = Math.min(ay, fy) - up;
  line(c, ax, ay, kx, ky, col, th); line(c, kx, ky, fx, fy, col, th);
}
const GLOW = '#d27bff';

// gait helper: returns foot position for leg with base x
function gait(anim, p, ph, bx, groundY) {
  if (anim === 'run') {
    const a = TAU * (p + ph);
    return [bx - Math.cos(a) * 3.5, groundY - Math.max(0, Math.sin(a)) * 3];
  }
  if (anim === 'jump') return [bx + (bx > 20 ? 3 : -2), groundY - 5];
  if (anim === 'fall') return [bx + (bx > 20 ? 4 : -4), groundY + 1];
  if (anim === 'hurt') return [bx + (bx > 20 ? 5 : -5), groundY - 3 - (bx % 3)];
  return [bx, groundY];
}

const HEROES = [
  { id: 'skitter', name: 'SKITTER', bug: 'PEACOCK JUMPING SPIDER', col: '#2fd3c8',
    desc: ['WEB SHOT: STICKY RANGED', 'ATTACK. HIGHEST JUMP.', 'CLING & CLIMB LITTER WALLS.'],
    stats: [3, 5, 2], top: 3.5, jump: 5.4, h: 13, atk: 'web' },
  { id: 'boomer', name: 'BOOMER', bug: 'BOMBARDIER BEETLE', col: '#f08a24',
    desc: ['BOILING SPRAY: SHORT CONE', 'THAT HITS EVERYTHING.', 'BLAST-JUMP IN MID AIR.'],
    stats: [3, 3, 4], top: 3.4, jump: 4.6, h: 12, atk: 'spray' },
  { id: 'scythe', name: 'SCYTHE', bug: 'PRAYING MANTIS', col: '#74d64e',
    desc: ['SCYTHE SLASH: FAST MELEE.', 'SLASH WHILE RUNNING TO', 'LUNGE. PRECISE HOPS.'],
    stats: [4, 4, 3], top: 3.8, jump: 5.0, h: 20, atk: 'slash' },
  { id: 'whiff', name: 'WHIFF', bug: 'STINK BUG', col: '#e8d060',
    desc: ['STINK CLOUD: LINGERING', 'AREA DAMAGE. DOWN WHILE', 'RUNNING = ROLL. HOLD JUMP=GLIDE'],
    stats: [2, 2, 3], top: 3.2, jump: 4.4, h: 12, atk: 'stink' }
];

// ---------- hero side views (40x36, feet y=33, facing right) ----------
const GY_S = 33;
function drawSkitter(c, anim, p, f) {
  const by = anim === 'idle' ? (f % 2) : anim === 'run' ? -Math.round(Math.abs(Math.sin(p * TAU)) * 1) : 0;
  const L = '#3c3448', LF = '#1d1a26';
  const far = [9, 14, 25, 30], near = [11, 16, 27, 32];
  far.forEach((bx, i) => { const [fx, fy] = gait(anim, p, i % 2 ? 0 : 0.5, bx, GY_S); leg(c, 18 + i * 2, 27 + by, fx, fy, 4, LF); });
  // abdomen
  ell(c, 12, 25 + by, 7, 5, '#26212e');
  ell(c, 12, 22 + by, 6, 2, '#2fd3c8');
  R(c, 7, 24 + by, 10, 1, '#ff7f2a'); R(c, 8, 26 + by, 8, 1, '#ff7f2a');
  P(c, 10, 21 + by, '#bff7f2');
  // cephalothorax
  const lean = anim === 'attack' ? 1 : 0;
  ell(c, 22 + lean, 24 + by, 6, 5, '#2c2738');
  ell(c, 21 + lean, 21 + by, 4, 2, '#4a4058');
  // big eye
  ell(c, 27 + lean, 24 + by, 2.4, 2.4, '#0b0a10');
  P(c, 27 + lean, 23 + by, '#ffffff'); P(c, 28 + lean, 23 + by, '#8fe8ff');
  P(c, 24 + lean, 20 + by, '#0b0a10'); P(c, 25 + lean, 20 + by, '#0b0a10');
  // pedipalps (white fuzz)
  R(c, 28 + lean, 27 + by, 2, 2, '#f2efe6');
  near.forEach((bx, i) => {
    let [fx, fy] = gait(anim, p, i % 2 ? 0.5 : 0, bx, GY_S);
    if (anim === 'attack' && i === 3) { fx = 35; fy = 20; }
    if (anim === 'jump' && i >= 2) { fx = bx + 4; fy = 22; }
    leg(c, 18 + i * 2 + lean, 28 + by, fx, fy, 4, L);
  });
}
function drawBoomer(c, anim, p, f) {
  const by = anim === 'idle' ? (f % 2) : anim === 'run' ? -Math.round(Math.abs(Math.sin(p * TAU))) : 0;
  const L = '#a0501c', LF = '#5a2c10';
  [12, 21, 30].forEach((bx, i) => { const [fx, fy] = gait(anim, p, i % 2 ? 0 : 0.5, bx, GY_S); leg(c, 16 + i * 4, 29 + by, fx, fy, 3, LF); });
  // abdomen tip (spray nozzle) visible when attacking
  if (anim === 'attack' || anim === 'blast') ell(c, 6, 28 + by, 3, 2, '#f0a030');
  ell(c, 14, 25 + by, 9, 6, '#1f2c5c');
  ell(c, 13, 22 + by, 6, 2, '#4a68c0');
  P(c, 11, 21 + by, '#c8d8ff');
  ell(c, 10, 26 + by, 2, 1.5, '#f0a030'); ell(c, 17, 27 + by, 2, 1.5, '#f0a030');
  R(c, 6, 25 + by, 16, 1, '#141d40');
  ell(c, 24, 25 + by, 4, 4, '#f08a24');
  P(c, 23, 22 + by, '#ffd090');
  ell(c, 28, 26 + by, 3, 3, '#d06414');
  P(c, 29, 25 + by, '#120c10'); P(c, 30, 25 + by, '#120c10');
  P(c, 31, 28 + by, '#5a2c10');
  const aw = anim === 'run' ? Math.round(Math.sin(p * TAU)) : 0;
  line(c, 29, 23 + by, 34, 17 + by + aw, '#7a3a10'); line(c, 34, 17 + by + aw, 37, 19 + by + aw, '#7a3a10');
  [10, 19, 28].forEach((bx, i) => { const [fx, fy] = gait(anim, p, i % 2 ? 0.5 : 0, bx, GY_S); leg(c, 15 + i * 4, 30 + by, fx, fy, 3, L); });
}
function drawScythe(c, anim, p, f) {
  const by = anim === 'idle' ? (f % 2) : anim === 'run' ? -Math.round(Math.abs(Math.sin(p * TAU))) : 0;
  const G1 = '#74d64e', G2 = '#3f9a2f', G3 = '#b8f07a', L = '#4fae36', LF = '#2a6a1e';
  [7, 13, 22, 28].forEach((bx, i) => { const [fx, fy] = gait(anim, p, i % 2 ? 0 : 0.5, bx, GY_S); leg(c, i < 2 ? 15 : 19, 27 + by, fx, fy, 5, LF); });
  // abdomen + wings
  ell(c, 11, 26 + by, 9, 3.5, G1);
  ell(c, 12, 24 + by, 8, 2, G3);
  R(c, 5, 27 + by, 12, 1, G2);
  // thorax
  line(c, 18, 27 + by, 23, 14 + by, G1, 3);
  line(c, 17, 27 + by, 22, 14 + by, G2, 1);
  // head (triangle) + eye
  poly(c, [21, 10 + by, 30, 11 + by, 26, 17 + by], G1);
  ell(c, 27, 12 + by, 2, 2, '#e6f060'); P(c, 28, 12 + by, '#203010');
  P(c, 23, 10 + by, '#e6f060');
  const aw = anim === 'run' ? Math.round(Math.sin(p * TAU)) : 0;
  line(c, 25, 10 + by, 31, 2 + by + aw, G3); line(c, 24, 10 + by, 27, 1 + by + aw, G2);
  // raptorial forelegs
  if (anim === 'attack' && f === 0) { line(c, 23, 16 + by, 20, 9 + by, G1, 2); line(c, 20, 9 + by, 24, 5 + by, G2, 1); }
  else if (anim === 'attack' && f === 1 || anim === 'lunge') { line(c, 23, 16 + by, 33, 13 + by, G1, 2); line(c, 33, 13 + by, 38, 17 + by, G2, 1); P(c, 36, 15 + by, '#ffffff'); }
  else if (anim === 'attack') { line(c, 23, 16 + by, 31, 22 + by, G1, 2); line(c, 31, 22 + by, 35, 26 + by, G2, 1); }
  else { line(c, 23, 16 + by, 28, 22 + by, G1, 2); line(c, 28, 22 + by, 27, 15 + by, G2, 1); P(c, 28, 18 + by, G3); }
  [9, 15, 24, 30].forEach((bx, i) => { const [fx, fy] = gait(anim, p, i % 2 ? 0.5 : 0, bx, GY_S); leg(c, i < 2 ? 16 : 20, 28 + by, fx, fy, 5, L); });
}
function drawWhiff(c, anim, p, f) {
  const S = '#5aa63c', SH = '#8fd05a', SD = '#386e24', T = '#f0d870', L = '#5a4424';
  if (anim === 'roll') {
    ell(c, 20, 26, 7, 7, S);
    const a = p * TAU;
    for (let k = 0; k < 3; k++) { const b = a + k * TAU / 3; line(c, 20, 26, 20 + Math.cos(b) * 6, 26 + Math.sin(b) * 6, T); }
    ell(c, 18, 23, 3, 2, SH); P(c, 20 + Math.round(Math.cos(a + 1) * 4), 26 + Math.round(Math.sin(a + 1) * 4), '#e04a3a');
    return;
  }
  const by = anim === 'idle' ? (f % 2) : anim === 'run' ? -Math.round(Math.abs(Math.sin(p * TAU))) : 0;
  if (anim === 'glide') {
    const fl = f % 2 ? 2 : 0;
    ell(c, 12, 16 + by + fl, 10, 3, '#d8eef0'); ell(c, 14, 15 + by + fl, 6, 1, '#ffffff');
  }
  [11, 19, 27].forEach((bx, i) => { const [fx, fy] = gait(anim, p, i % 2 ? 0 : 0.5, bx, GY_S); leg(c, 15 + i * 4, 29 + by, fx, fy, 3, '#3a2c18'); });
  ell(c, 17, 25 + by, 11, 6, S);
  R(c, 6, 28 + by, 23, 2, '#c9b77a');
  ell(c, 15, 21 + by, 7, 2, SH);
  poly(c, [9, 21 + by, 19, 20 + by, 13, 27 + by], SD);
  line(c, 7, 27 + by, 28, 27 + by, T);
  P(c, 21, 23 + by, '#e04a3a'); P(c, 24, 24 + by, '#e04a3a');
  ell(c, 29, 27 + by, 3, 2, '#4c8a30');
  P(c, 30, 26 + by, '#200a0a');
  line(c, 30, 25 + by, 34, 20 + by, '#3a2c18'); line(c, 34, 20 + by, 37, 22 + by, '#3a2c18');
  if (anim === 'attack') { ell(c, 4, 25 + by, 2, 2, '#c8d070'); }
  [9, 17, 25].forEach((bx, i) => { const [fx, fy] = gait(anim, p, i % 2 ? 0.5 : 0, bx, GY_S); leg(c, 14 + i * 4, 30 + by, fx, fy, 3, L); });
}
const HERO_DRAW = [drawSkitter, drawBoomer, drawScythe, drawWhiff];

// ---------- hero rear views for drains (32x30, feet y=28) ----------
function drawRear(c, hi, anim, f) {
  const p = f / 4, bob = anim === 'run' ? (f % 2) : 0;
  const pal = [
    { b: '#26212e', a: '#2fd3c8', s: '#ff7f2a', l: '#3c3448' },
    { b: '#1f2c5c', a: '#4a68c0', s: '#f0a030', l: '#a0501c' },
    { b: '#74d64e', a: '#b8f07a', s: '#3f9a2f', l: '#4fae36' },
    { b: '#5aa63c', a: '#8fd05a', s: '#f0d870', l: '#5a4424' }][hi];
  const n = hi === 0 ? 4 : 3;
  for (let i = 0; i < n; i++) {
    const lift = anim === 'run' ? Math.max(0, Math.sin((p + i * 0.5) * TAU)) * 3 : anim === 'jump' ? 3 : 0;
    const lift2 = anim === 'run' ? Math.max(0, Math.sin((p + i * 0.5 + 0.5) * TAU)) * 3 : anim === 'jump' ? 3 : 0;
    const spread = 6 + i * 3;
    leg(c, 13, 18 + bob - i, 16 - spread - 3, 28 - lift, 4, pal.l);
    leg(c, 19, 18 + bob - i, 16 + spread + 3, 28 - lift2, 4, pal.l);
  }
  if (hi === 0) { // spider
    ell(c, 16, 17 + bob, 8, 7, pal.b); ell(c, 16, 14 + bob, 6, 3, pal.a); R(c, 10, 18 + bob, 12, 1, pal.s); R(c, 11, 20 + bob, 10, 1, pal.s);
    ell(c, 16, 9 + bob, 5, 3, '#2c2738'); P(c, 13, 8 + bob, '#0b0a10'); P(c, 19, 8 + bob, '#0b0a10');
  } else if (hi === 1) { // beetle
    ell(c, 16, 9 + bob, 5, 3, '#f08a24'); line(c, 13, 7 + bob, 9, 2 + bob, '#7a3a10'); line(c, 19, 7 + bob, 23, 2 + bob, '#7a3a10');
    ell(c, 16, 18 + bob, 9, 8, pal.b); ell(c, 13, 14 + bob, 3, 3, pal.a); ell(c, 19, 14 + bob, 3, 3, pal.a);
    line(c, 16, 11 + bob, 16, 26 + bob, '#141d40'); ell(c, 12, 20 + bob, 2, 1.5, pal.s); ell(c, 20, 20 + bob, 2, 1.5, pal.s);
  } else if (hi === 2) { // mantis
    ell(c, 16, 4 + bob, 5, 3, pal.b); ell(c, 12, 4 + bob, 2, 2, '#e6f060'); ell(c, 20, 4 + bob, 2, 2, '#e6f060');
    line(c, 16, 7 + bob, 16, 16 + bob, pal.b, 3);
    const up = anim === 'attack' ? -6 : 0;
    line(c, 15, 9 + bob, 8, 10 + bob + up, pal.b, 2); line(c, 17, 9 + bob, 24, 10 + bob + up, pal.b, 2);
    line(c, 8, 10 + bob + up, 9, 4 + bob + up, pal.s); line(c, 24, 10 + bob + up, 23, 4 + bob + up, pal.s);
    ell(c, 16, 20 + bob, 5, 7, pal.b); ell(c, 16, 19 + bob, 4, 5, pal.a); line(c, 16, 14 + bob, 16, 26 + bob, pal.s);
  } else { // stink bug
    ell(c, 16, 10 + bob, 3, 2, '#4c8a30'); line(c, 14, 9 + bob, 10, 3 + bob, '#3a2c18'); line(c, 18, 9 + bob, 22, 3 + bob, '#3a2c18');
    poly(c, [5, 13 + bob, 27, 13 + bob, 24, 22 + bob, 16, 27 + bob, 8, 22 + bob], pal.b);
    poly(c, [10, 14 + bob, 22, 14 + bob, 16, 23 + bob], '#386e24');
    line(c, 5, 13 + bob, 27, 13 + bob, pal.s); ell(c, 16, 15 + bob, 6, 1, pal.a);
  }
}

// ---------- enemies (side) ----------
function drawAnt(c, f, glow) {
  const p = f / 4, L = '#2a1a14';
  [6, 14, 22].forEach((bx, i) => { const a = TAU * (p + i * 0.5); leg(c, 12 + i * 2, 12, bx - Math.cos(a) * 3, 18 - Math.max(0, Math.sin(a)) * 2, 3, '#140c0c'); });
  ell(c, 7, 11, 6, 4, '#22181a'); ell(c, 6, 9, 3, 1, '#4a3a3a');
  ell(c, 15, 11, 4, 3, '#c0391e'); P(c, 14, 9, '#f07050');
  ell(c, 23, 10, 4, 4, '#d8502a'); P(c, 22, 8, '#f8a070');
  line(c, 26, 12, 31, 14, '#f0c040'); line(c, 26, 13, 30, 16, '#c09020');
  P(c, 24, 8, glow ? GLOW : '#111'); P(c, 25, 8, glow ? '#ffffff' : '#111');
  line(c, 24, 6, 28, 2, '#2a1a14'); line(c, 28, 2, 31, 4, '#2a1a14');
  [8, 16, 24].forEach((bx, i) => { const a = TAU * (p + i * 0.5 + 0.5); leg(c, 13 + i * 2, 13, bx - Math.cos(a) * 3, 18 - Math.max(0, Math.sin(a)) * 2, 3, L); });
}
function drawTermite(c, f, glow) {
  const p = f / 4;
  [4, 9, 14].forEach((bx, i) => { const a = TAU * (p + i * 0.5); leg(c, 10, 9, bx - Math.cos(a) * 2, 12 - Math.max(0, Math.sin(a)) * 1.5, 2, '#a08060'); });
  ell(c, 6, 8, 5, 3, '#efe2c0'); R(c, 3, 8, 6, 1, '#d6c49a');
  ell(c, 11, 8, 2, 2, '#e6d3a6');
  ell(c, 15, 7, 3, 3, '#c27a2c'); P(c, 14, 5, '#e8a860');
  line(c, 18, 7, 21, 9, '#5a2a10'); line(c, 18, 8, 20, 10, '#5a2a10');
  P(c, 16, 6, glow ? GLOW : '#2a1408');
  line(c, 16, 4, 19, 1, '#a08060');
}
function drawFly(c, f, glow) {
  const wf = f % 2;
  line(c, 10, 15, 9, 19, '#1a1a1a'); line(c, 13, 15, 13, 19, '#1a1a1a'); line(c, 16, 15, 17, 19, '#1a1a1a');
  ell(c, 8, 12, 5, 3.5, '#1f5a6a');
  ell(c, 12, 12, 5, 4, '#2b6e6a'); ell(c, 11, 10, 4, 1, '#5fc8b0');
  ell(c, 18, 12, 3, 3, '#3a2a2a');
  ell(c, 19, 11, 2, 2, glow ? GLOW : '#b02020'); P(c, 19, 10, '#ffffff');
}

function drawRoach(c, f, glow) {
  const p = f / 4;
  [16, 30, 44].forEach((bx, i) => { const a = TAU * (p + i * 0.5); leg(c, 24 + i * 6, 17, bx - Math.cos(a) * 5, 22 - Math.max(0, Math.sin(a)) * 2, 3, '#3a1a08', 1); });
  ell(c, 28, 14, 20, 6, '#6b3414');
  ell(c, 26, 11, 14, 2, '#a05a2a');
  line(c, 12, 13, 42, 13, '#4a220a');
  line(c, 9, 14, 3, 12, '#4a220a'); line(c, 9, 15, 4, 16, '#4a220a');
  ell(c, 46, 14, 6, 5, '#8a4a20'); ell(c, 46, 12, 4, 2, '#d8a060');
  ell(c, 52, 17, 3, 3, '#4a2410');
  P(c, 53, 16, glow ? GLOW : '#100'); P(c, 54, 16, glow ? '#fff' : '#100');
  const aw = Math.round(Math.sin(p * TAU) * 2);
  line(c, 54, 15, 59, 5 + aw, '#3a1a08'); line(c, 53, 15, 57, 3 - aw, '#3a1a08');
  [18, 32, 46].forEach((bx, i) => { const a = TAU * (p + i * 0.5 + 0.5); leg(c, 26 + i * 6, 18, bx - Math.cos(a) * 5, 22 - Math.max(0, Math.sin(a)) * 2, 3, '#5a2a0e', 1); });
}
function drawTick(c, f, glow) {
  for (let i = 0; i < 4; i++) { const o = (f % 2) && i % 2 ? 1 : 0; line(c, 4 + i * 2, 9, 2 + i * 3, 11 + o, '#3a2014'); }
  ell(c, 6, 7, 5, 4, '#6a3a2a'); ell(c, 5, 5, 3, 1, '#a06a50');
  ell(c, 11, 8, 2, 2, '#3a2014');
  P(c, 11, 7, glow ? GLOW : '#100');
}
function drawWasp(c, f, glow) {
  const wf = f % 2;
  ell(c, 8, 12, 6, 4, '#f0c020'); R(c, 4, 11, 2, 4, '#1a1a1a'); R(c, 8, 10, 2, 5, '#1a1a1a');
  line(c, 2, 13, 0, 15, '#1a1a1a');
  ell(c, 16, 11, 3, 3, '#1a1a1a'); ell(c, 21, 11, 3, 3, '#f0c020');
  P(c, 22, 10, glow ? GLOW : '#100');
  line(c, 14, 14, 12, 18, '#1a1a1a'); line(c, 17, 14, 18, 18, '#1a1a1a');
}


// front views for drain enemies (26x22, feet 20)
function drawFront(c, type, f, glow) {
  const cols = { termite: ['#c27a2c', '#efe2c0', '#5a2a10'], ant: ['#d8502a', '#c0391e', '#f0c040'], fly: ['#2b6e6a', '#5fc8b0', '#d8ecf4'], tick: ['#6a3a2a', '#a06a50', '#3a2014'], roach: ['#8a4a20', '#d8a060', '#3a1a08'] }[type];
  const bob = f % 2;
  if (type === 'fly') {
    ell(c, 5, 8 + bob, 5, 3, cols[2]); ell(c, 21, 8 + bob, 5, 3, cols[2]);
    ell(c, 13, 12, 6, 6, cols[0]); ell(c, 9, 10, 3, 3, glow ? GLOW : '#b02020'); ell(c, 17, 10, 3, 3, glow ? GLOW : '#b02020');
    P(c, 9, 9, '#fff'); P(c, 17, 9, '#fff');
    return;
  }
  for (let i = 0; i < 3; i++) { const lf = (i + f) % 2 ? 2 : 0; line(c, 10, 14, 1 + i * 2, 20 - lf, cols[2]); line(c, 16, 14, 25 - i * 2, 20 - (2 - lf), cols[2]); }
  ell(c, 13, 13, 7, 6, cols[1]);
  ell(c, 13, 10, 6, 5, cols[0]); ell(c, 12, 8, 3, 1, shade(cols[0], 1.4));
  P(c, 9, 10, glow ? GLOW : '#111'); P(c, 17, 10, glow ? GLOW : '#111');
  P(c, 9, 9, glow ? '#fff' : '#111'); P(c, 17, 9, glow ? '#fff' : '#111');
  line(c, 11, 15, 9, 19, '#f0c040'); line(c, 15, 15, 17, 19, '#f0c040');
  line(c, 10, 6, 6, 1, cols[2]); line(c, 16, 6, 20, 1, cols[2]);
}

// ---------- pickups ----------
// toony collectible aphid: plump pear body, big eye whites, single-dot pupils
// look: -1 left, 0 centre, 1 right, 2 = blink
function drawAphid(c, f, look) {
  look = look || 0;
  const by = f % 2 ? 1 : 0, cx = 7, cy = 8 + by;
  // little legs paddling
  line(c, 3, cy + 3, 2, 13 - (f % 2), '#3e7a1e'); line(c, 6, cy + 4, 6, 14, '#3e7a1e'); line(c, 9, cy + 4, 10, 13 - ((f + 1) % 2), '#3e7a1e'); line(c, 11, cy + 3, 12, 13, '#3e7a1e');
  // body with dithered shading
  if (typeof sh === 'function') sh(c, cx, cy, 6.2, 5.2, 0, '#9ee05a'); else ell(c, cx, cy, 6, 5, '#9ee05a');
  P(c, cx - 3, cy - 3, '#f0ffd0'); P(c, cx - 2, cy - 4, '#f0ffd0'); P(c, cx - 4, cy - 2, '#d8ffa0');
  // cornicles (the aphid's little back "exhaust pipes")
  P(c, cx - 5, cy - 3, '#5a9a2a'); P(c, cx - 6, cy - 4, '#5a9a2a'); P(c, cx + 5, cy - 3, '#5a9a2a'); P(c, cx + 6, cy - 4, '#5a9a2a');
  // antennae bob
  line(c, cx - 2, cy - 5, cx - 4, cy - 8 + by, '#5a9a2a'); line(c, cx + 2, cy - 5, cx + 4, cy - 8 + by, '#5a9a2a');
  // eyes
  const ex = [cx - 2.5, cx + 2.5], ey = cy - 1;
  for (const x of ex) {
    if (look === 2) { R(c, Math.round(x) - 2, ey, 4, 1, '#1a2a10'); continue; }
    ell(c, x, ey, 2.4, 2.6, '#ffffff'); P(c, Math.round(x) - 1, ey - 2, '#ffffff');
    P(c, Math.round(x + look * 1.2), ey, '#101410');
  }
  P(c, cx, cy + 3, '#4a8a20'); // tiny smile
}
function drawLady(c, f) {
  line(c, 3, 8, 2, 9 + (f % 2), '#111'); line(c, 6, 8, 6, 9, '#111'); line(c, 9, 8, 10, 9 + ((f + 1) % 2), '#111');
  ell(c, 6, 5, 5, 4, '#e8262a'); ell(c, 5, 3, 3, 1, '#ff8a80');
  ell(c, 11, 6, 2, 2, '#111'); P(c, 12, 5, '#fff');
  line(c, 6, 1, 6, 8, '#6a0a0a');
  P(c, 3, 5, '#111'); P(c, 4, 7, '#111'); P(c, 8, 4, '#111'); P(c, 9, 6, '#111');
}

// ---------- bake all ----------
const SPR = { hero: [], rear: [], en: {}, front: {}, enFree: {}, aphid: [], lady: [] };
function bakeAll() {
  bakeHeroes();
  HEROES.forEach((h, i) => { SPR.hero[i].flash = flash(SPR.hero[i].idle[0]); });
  const en = { ant: [32, 20, drawAnt, 4], termite: [22, 14, drawTermite, 4], fly: [24, 21, drawFly, 3], roach: [62, 25, drawRoach, 4], tick: [15, 13, drawTick, 2], wasp: [26, 20, drawWasp, 3] };
  const ENWING = { fly: { x: 11, y: 9, len: 9, a0: -Math.PI * 0.95, a1: -Math.PI * 0.45 }, wasp: { x: 14, y: 9, len: 10, a0: -Math.PI * 0.95, a1: -Math.PI * 0.45 } };
  for (const k in en) {
    const [w, h, fn, n] = en[k];
    SPR.en[k] = []; SPR.enFree[k] = [];
    for (let f = 0; f < n; f++) { const a = bake(w, h, c => fn(c, f, true)), b = bake(w, h, c => fn(c, f, false)); if (ENWING[k]) { wingFan(a.getContext('2d'), ENWING[k], f); wingFan(b.getContext('2d'), ENWING[k], f); } SPR.en[k].push(a); SPR.enFree[k].push(b); }
    SPR.en[k].flash = flash(SPR.en[k][0]);
  }
  for (const k of ['termite', 'ant', 'fly', 'tick', 'roach']) SPR.front[k] = [0, 1].map(f => bake(26, 22, c => drawFront(c, k, f, true)));
  SPR.aphidL = [-1, 0, 1, 2].map(lk => [0, 1].map(f => bake(15, 16, c => drawAphid(c, f, lk))));
  SPR.aphid.push(SPR.aphidL[1][0], SPR.aphidL[1][1]);
  for (let f = 0; f < 2; f++) SPR.lady.push(bake(14, 11, c => drawLady(c, f)));
}

// ---------- Baron Squawk (Indian Myna) drawn live ----------
// x,y = feet/center-bottom; s = scale (1 => ~60px tall); mode 'perch' | 'fly' | 'head'
function drawMyna(c, x, y, s, f, mode, flip) {
  c.save();
  c.translate(Math.round(x), Math.round(y));
  if (flip) c.scale(-1, 1);
  const E = (cx, cy, rx, ry, col) => ell(c, cx * s, cy * s, rx * s, ry * s, col);
  const L = (a, b, cc, d, col, t) => line(c, a * s, b * s, cc * s, d * s, col, Math.max(1, Math.round((t || 1) * s)));
  const O = '#140c0c';
  if (mode === 'fly') {
    const fl = Math.sin(f * 0.3);
    // back wing
    c.save(); poly(c, [-6 * s, -34 * s, -30 * s, (-50 + fl * 18) * s, -22 * s, (-30 + fl * 8) * s], '#5a3418'); c.restore();
  }
  // tail
  poly(c, [-16 * s, -26 * s, -34 * s, -16 * s, -32 * s, -12 * s, -14 * s, -20 * s], '#2a1a14');
  // legs
  if (mode !== 'fly') { L(-2, -12, -3, 0, '#f2c418', 2); L(6, -12, 7, 0, '#f2c418', 2); L(-6, 0, 2, 0, '#f2c418', 1.5); L(3, 0, 11, 0, '#f2c418', 1.5); }
  // body
  E(0, -24, 17, 13, O); E(0, -24, 16, 12, '#7a4a2a'); E(-2, -28, 11, 5, '#946040');
  // wing with white patch
  E(-4, -24, 10, 7, '#4a2c18'); E(-10, -22, 3, 2, '#f4f0e8');
  if (mode === 'fly') { const fl = Math.sin(f * 0.3); poly(c, [-2 * s, -28 * s, 26 * s, (-52 - fl * 18) * s, 14 * s, (-26 - fl * 6) * s], '#4a2c18'); E(10, -34 - fl * 6, 3, 2, '#f4f0e8'); }
  // head
  E(13, -38, 10, 9, O); E(13, -38, 9, 8, '#1a1414');
  E(16, -39, 4, 3.5, '#f6d02a'); E(17, -39, 1.6, 1.6, '#3a1a08'); E(17.6, -39.8, 0.6, 0.6, '#ffffff');
  poly(c, [20 * s, -37 * s, 33 * s, -34 * s, 20 * s, -31 * s], '#f2c418');
  L(20, -34, 32, -34, '#c89a10', 1);
  // Mind-Perch helmet: metal cap + antenna dish
  E(11, -46, 8, 3, '#8a96a8'); E(10, -47, 5, 1.2, '#c8d0dc');
  L(9, -48, 6, -58, '#5a6070', 1.5);
  const blink = (f >> 4) % 2 ? '#e070ff' : '#7a3aa0';
  E(6, -59, 3, 3, blink); E(5.5, -60, 1, 1, '#ffffff');
  c.restore();
}

// aphid frame with roaming eyes: each aphid glances left/right on its own rhythm and blinks
function aphidImg(t, seed) {
  seed = seed | 0;
  const f = ((t + seed) >> 4) % 2;
  if ((t + seed * 13) % 260 < 6) return SPR.aphidL[3][f];
  const s = Math.sin((t + seed * 3) / 50);
  return SPR.aphidL[s < -0.4 ? 0 : s > 0.4 ? 2 : 1][f];
}
