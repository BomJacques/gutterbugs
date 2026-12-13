'use strict';
// ===== Heroes: posed skeleton, dithered shading, Flashback-style clips + transitions =====
// Every hero holds an aggressive stance: rear raised, head low. Bodies are built from
// rotated, per-pixel shaded ellipses so a single "tilt" pose value re-poses the whole bug.

const BAYER4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
// flat rotated ellipse
function rell(c, cx, cy, rx, ry, ang, col) {
  if (rx <= 0 || ry <= 0) return;
  c.fillStyle = col;
  const ca = Math.cos(ang), sa = Math.sin(ang), r = Math.ceil(Math.max(rx, ry)) + 1;
  const x0 = Math.round(cx), y0 = Math.round(cy);
  for (let y = -r; y <= r; y++) {
    let run = -1;
    for (let x = -r; x <= r + 1; x++) {
      const dx = x0 + x - cx, dy = y0 + y - cy;
      const u = dx * ca + dy * sa, v = -dx * sa + dy * ca;
      const inside = x <= r && (u * u) / (rx * rx) + (v * v) / (ry * ry) <= 1;
      if (inside && run < 0) run = x;
      if (!inside && run >= 0) { c.fillRect(x0 + run, y0 + y, x - run, 1); run = -1; }
    }
  }
}
// shaded rotated ellipse: 4 tones, light from upper-left, ordered dithering
function sh(c, cx, cy, rx, ry, ang, base) {
  if (rx < 1.6 || ry < 1.2) { rell(c, cx, cy, rx, ry, ang, base); return; }
  const tones = [shade(base, 0.5), shade(base, 0.74), base, shade(base, 1.38)];
  const ca = Math.cos(ang), sa = Math.sin(ang), r = Math.ceil(Math.max(rx, ry)) + 1;
  const x0 = Math.round(cx), y0 = Math.round(cy);
  for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) {
    const px = x0 + x, py = y0 + y, dx = px - cx, dy = py - cy;
    const u = dx * ca + dy * sa, v = -dx * sa + dy * ca;
    const nu = u / rx, nv = v / ry, d2 = nu * nu + nv * nv;
    if (d2 > 1) continue;
    const wx = nu * ca - nv * sa, wy = nu * sa + nv * ca;
    let val = -(wx * 0.45 + wy * 0.9) * 0.5 + 0.5 + (BAYER4[(py & 3) * 4 + (px & 3)] / 16 - 0.47) * 0.32;
    if (d2 > 0.82 && wy > 0.2) val -= 0.18; // rim of shadow on the underside
    c.fillStyle = tones[val < 0.24 ? 0 : val < 0.48 ? 1 : val < 0.84 ? 2 : 3];
    c.fillRect(px, py, 1, 1);
  }
}
const sell = (c, cx, cy, rx, ry, col) => sh(c, cx, cy, rx, ry, 0, col);

// ---------- gait table (from locomotion research) ----------
// phase offsets per leg (front -> back), duty = fraction of the cycle a foot is planted.
//  spider: alternating tetrapod L1 R2 L3 R4 vs R1 L2 R3 L4, duty .6
//  beetle: tripod L1 R2 L3 vs R1 L2 R3, duty .55 walk / .4 sprint
//  mantis: 4 walking legs, lateral sequence L3 0 L2 .25 R3 .5 R2 .75, duty .78, body rocks like a leaf
//  stink bug: tetrapod L3 R2 0, L2 R1 .33, L1 R3 .67, duty .7
const GAIT = [
  { near: [0, 0.5, 0, 0.5], far: [0.5, 0, 0.5, 0], walk: 0.6, run: 0.5, stride: 1, lift: 1, bob: 1 },
  { near: [0, 0.5, 0], far: [0.5, 0, 0.5], walk: 0.55, run: 0.4, stride: 1.1, lift: 0.8, bob: 1 },
  { near: [0.25, 0], far: [0.75, 0.5], walk: 0.78, run: 0.6, stride: 0.8, lift: 1.2, bob: 0 },
  { near: [0.67, 0.33, 0], far: [0.33, 0, 0.67], walk: 0.7, run: 0.55, stride: 0.8, lift: 0.7, bob: 1 }
];
function useGait(P_, hi) {
  const g = GAIT[hi]; P_.duty = P_.gait === 'run' ? g.run : g.walk; P_.strideK = g.stride; P_.liftK = g.lift;
  if (!g.bob && (P_.gait === 'walk' || P_.gait === 'run')) P_.bob = 0;
  return g;
}

// ---------- pose library ----------
const HG = 37, HW = 48, HH = 40;   // canvas 48x40, feet at y=37
// clip definitions: [name, frames]
const CLIPS = { idle: 8, walk: 12, run: 12, start: 3, skid: 3, turn: 4, duck: 3, unduck: 3, crawl: 8, raise: 3, lower: 3, takeoff: 3, rise: 3, fall: 3, land: 3, attack: 5, hurt: 2, roll: 8, fly: 4, lunge: 2, blast: 2 };
function poseFor(clip, f, n) {
  const p = f / n, s = Math.sin(p * TAU);
  const P_ = { t: 0.3, bob: 0, crouch: 0, p: 0, gait: 'stand', arm: 0.3, flare: 0.6, sq: 1, spray: 0, lean: 0, ant: 0 };
  switch (clip) {
    case 'idle': P_.bob = Math.round(s * 0.7); P_.flare = 0.6 + s * 0.15; P_.ant = Math.sin(p * TAU * 2); P_.arm = 0.3 + s * 0.08; P_.palp = f === 1 || f === 2 || f === 6; break;
    case 'walk': P_.t = 0.26; P_.gait = 'walk'; P_.p = p; P_.bob = -Math.round(Math.abs(Math.sin(p * TAU * 2)) * 0.8); P_.flare = 0.45; P_.ant = s; break;
    case 'run': P_.t = 0.13; P_.gait = 'run'; P_.p = p; P_.bob = -Math.round(Math.abs(Math.sin(p * TAU * 2)) * 1.6); P_.flare = 0.15; P_.arm = 0.05; P_.lean = 1; break;
    case 'start': P_.t = lerp(0.3, 0.16, p + 0.33); P_.gait = 'walk'; P_.p = p * 0.3; P_.lean = 1 + f; P_.crouch = 0.4; break;
    case 'skid': P_.t = -0.06 + f * 0.04; P_.gait = 'brace'; P_.lean = -1; P_.crouch = 0.5; P_.flare = 0.2; break;
    case 'turn': P_.sq = [0.75, 0.3, -0.3, -0.75][f]; P_.t = 0.22; P_.crouch = 0.3; break; // body pivots through
    case 'duck': case 'unduck': {
      const k = clip === 'duck' ? [0.4, 0.75, 1][f] : [0.75, 0.4, 0.1][f];
      P_.crouch = k; P_.sink = k * 5; P_.t = 0.3 - k * 0.22; P_.flare = 0.6 - k * 0.5; P_.gait = 'land'; P_.arm = 0.15; P_.ant = -k; break;
    }
    case 'crawl': P_.crouch = 1; P_.sink = 5; P_.t = 0.1; P_.flare = 0.15; P_.gait = 'walk'; P_.p = p; P_.arm = 0.1; P_.ant = -1; P_.bob = -Math.round(Math.abs(Math.sin(p * TAU * 2)) * 0.6); break;
    case 'raise': case 'lower': {
      const k = clip === 'raise' ? [0.35, 0.7, 1][f] : [0.7, 0.35, 0.1][f];
      P_.t = 0.3 - k * 0.75; P_.arm = 0.3 + k * 0.55; P_.flare = 0.6 + k * 0.4; P_.ant = k * 1.5; P_.lean = -Math.round(k * 2); P_.palp = k > 0.5; break;
    }
    case 'takeoff': P_.t = 0.05; P_.crouch = [0.6, 1, 0][f]; P_.sink = [1, 3, 0][f]; P_.gait = f < 2 ? 'stand' : 'pushback'; P_.flare = 0.3; break;
    case 'rise': P_.t = -0.18; P_.gait = 'tuck'; P_.flare = 0.2; P_.arm = 0.6; break;
    case 'fall': P_.t = 0.2 + f * 0.05; P_.gait = 'spread'; P_.flare = 0.4; P_.arm = 0.4; break;
    case 'land': P_.crouch = [1, 0.6, 0.25][f]; P_.t = 0.36; P_.gait = 'land'; break;
    case 'attack': P_.t = [0.25, 0.42, 0.45, 0.38, 0.32][f]; P_.arm = [-0.6, 1, 1, 0.7, 0.4][f]; P_.spray = f >= 1 && f <= 3 ? 1 : 0; P_.lean = [-1, 2, 2, 1, 0][f]; P_.flare = 0.9; break;
    case 'hurt': P_.t = -0.45; P_.gait = 'spread'; P_.arm = 0.8; P_.flare = 0; break;
    case 'lunge': P_.t = 0.1; P_.gait = 'run'; P_.p = f * 0.5; P_.arm = 1; P_.lean = 3; break;
    case 'blast': P_.t = -0.5; P_.gait = 'tuck'; P_.spray = 1; break;
    case 'fly': P_.t = 0.05; P_.gait = 'tuck'; P_.wing = f; break;
    case 'roll': P_.roll = p; break;
  }
  return P_;
}

// skeleton transform and gait
function rig(P_) {
  const t = P_.t, ct = Math.cos(t), st = Math.sin(t), sq = P_.sq;
  const x0 = 24 + (P_.lean || 0), y0 = 28 + P_.bob + P_.crouch * 3 + (P_.sink || 0);
  const T = (u, v) => [x0 + sq * (u * ct - v * st), y0 + u * st + v * ct];
  const R_y0 = () => y0;
  const foot = (bx, ph, far) => {
    const g = P_.gait;
    const k = far ? 0.85 : 1;
    if (g === 'walk' || g === 'run') {
      // swing forward with the foot lifted, then stance: the planted foot slides back as the body passes
      const d = P_.duty || 0.5, q = ((P_.p - ph) % 1 + 1) % 1, stride = (g === 'run' ? 6 : 3.6) * (P_.strideK || 1);
      let dx, lift = 0;
      if (q < 1 - d) { const u = q / (1 - d); dx = -stride / 2 + stride * u; lift = Math.sin(u * Math.PI) * (g === 'run' ? 4 : 2.6) * (P_.liftK || 1); }
      else { const u = (q - (1 - d)) / d; dx = stride / 2 - stride * u; }
      return [x0 + sq * (bx * k + dx), HG - lift];
    }
    if (g === 'reach') return bx > 0 ? [x0 + sq * (bx * 1.2 + 5), R_y0() - 4 - bx * 0.2] : [x0 + sq * (bx * 1.5 - 4), R_y0() + 3];
    if (g === 'pushback') return [x0 + sq * (bx * 0.8 - (bx < 0 ? 6 : 0)), HG + (bx < 0 ? 0 : -4)];
    if (g === 'catch') return bx > 0 ? [x0 + sq * (bx * 1.3 + 4), HG - 1] : [x0 + sq * bx * 0.6, HG - 6];
    if (g === 'dangle') return [x0 + sq * (bx * 0.5 - 2), R_y0() + 7 + (bx < 0 ? 1 : 0)];
    if (g === 'tuck') return [x0 + sq * bx * 0.55, HG - 7 + (far ? 1 : 0)];
    if (g === 'push') return [x0 + sq * bx * 0.8, HG + 0];
    if (g === 'spread') return [x0 + sq * bx * 1.3, HG - 1 - Math.abs(bx) * 0.15];
    if (g === 'brace') return [x0 + sq * (bx + (bx > 0 ? 5 : 2)), HG];
    if (g === 'land') return [x0 + sq * bx * 1.25, HG];
    return [x0 + sq * bx * 1.1, HG]; // wide aggressive stance
  };
  return { T, foot, x0, y0, t };
}
function limb(c, a, f, up, col, outward) {
  const kx = (a[0] + f[0]) / 2 + (outward || 0), ky = Math.min(a[1], f[1]) - up;
  line(c, a[0], a[1], kx, ky, col, 1);
  line(c, kx, ky, f[0], f[1], shade(col, 0.78), 1);
  P(c, kx, ky, shade(col, 1.35));
}
function legSet(c, R_, attach, bxs, phases, far, col, up) {
  for (let i = 0; i < attach.length; i++) {
    const a = R_.T(attach[i][0], attach[i][1]);
    const f = R_.foot(bxs[i], phases[i], far);
    limb(c, a, f, up, far ? shade(col, 0.55) : col, 0);
  }
}

// ---------- the four heroes ----------
function heroSkitter(c, P_) {
  const G_ = useGait(P_, 0);
  const R_ = rig(P_), T = R_.T, t = R_.t;
  const att = [[7, 3], [5, 3.5], [3, 3.5], [1, 3]];
  legSet(c, R_, att, [14, 6, -4, -11], G_.far, true, '#3c3448', 5);
  // abdomen: raised in threat display (flare)
  const fl = P_.flare;
  const ab = T(-6.5, -1.5 - fl * 3.5), aa = t - fl * 0.55;
  sh(c, ab[0], ab[1], 7.5, 5.8, aa, '#2c2634');
  const ab2 = T(-6.5, -4 - fl * 3.5); rell(c, ab2[0], ab2[1], 5.6, 1.6, aa, '#2fd3c8');
  const ab3 = T(-6.8, -2 - fl * 3.5); rell(c, ab3[0], ab3[1], 5.8, 0.9, aa, '#ff7f2a');
  const ab4 = T(-7, -0.2 - fl * 3.5); rell(c, ab4[0], ab4[1], 4.8, 0.8, aa, '#3a6ad8');
  const sp = T(-9, -5 - fl * 4); P(c, sp[0], sp[1], '#c8fff8');
  // cephalothorax
  const ce = T(4, 0); sh(c, ce[0], ce[1], 6.5, 5, t, '#3d3550');
  const hr = T(3, -4.5); rell(c, hr[0], hr[1], 3.5, 1, t, '#5a5070');
  // big front eyes (principal pair) + lateral eye
  const e = T(9.6, 0.6); ell(c, e[0], e[1], 2.6, 2.6, '#0b0a10'); P(c, e[0] - 1, e[1] - 1, '#ffffff'); P(c, e[0], e[1] - 1, '#8fe8ff');
  const e2 = T(6.5, -3.8); P(c, e2[0], e2[1], '#0b0a10'); P(c, e2[0] + 1, e2[1], '#0b0a10');
  const pp = T(11, 3.6 - (P_.palp ? 1.5 : 0)); R(c, pp[0], pp[1], 2, 2, '#f2efe6'); P(c, pp[0], pp[1] + 2, '#c8c4b8');
  // near legs (front pair rises in the threat pose / attack)
  const near = [14, 6, -4, -11];
  for (let i = 0; i < 4; i++) {
    const a = T(att[i][0], att[i][1] + 0.5);
    let f = R_.foot(near[i] + 2, G_.near[i], false);
    if (i === 0 && (P_.wave || (P_.arm > 0.5 && P_.gait !== 'run' && P_.gait !== 'walk'))) { const a = P_.wave ? 0.9 : P_.arm; f = T(14 + a * 3, -5 * a); }
    limb(c, a, f, 5, '#4c4260');
  }
}
function heroBoomer(c, P_) {
  const G_ = useGait(P_, 1);
  const R_ = rig(P_), T = R_.T, t = R_.t;
  const att = [[6, 4], [2, 4.5], [-3, 4]];
  legSet(c, R_, att, [12, 3, -8], G_.far, true, '#a8541c', 3);
  if (P_.spray) { const tip = T(-13, 2.5); sh(c, tip[0], tip[1], 3, 2.4, t - 0.6, '#f0a030'); }
  const el = T(-3, -0.5), E = P_.elytra || 0;
  if (E > 0) {
    sh(c, el[0], el[1] + 1, 9.5, 5, t, '#3a2e26');                                   // soft abdomen under the shell
    for (let k = 0; k < 4; k++) { const q = T(-9 + k * 3.5, 3); P(c, q[0], q[1], '#5a4a3a'); }
    const h = T(4, -4), a = t + E * 0.95;                                              // elytra swing up on a front hinge
    P_.post = [{ x: h[0] - 2, y: h[1] + 1, len: 16, a0: t - Math.PI * 0.97, a1: t - Math.PI * 0.55 }];
    sh(c, h[0] - Math.cos(a) * 9, h[1] - Math.sin(a) * 9, 9.5, 3.2, a, '#22306a');
    const sp = [h[0] - Math.cos(a) * 7, h[1] - Math.sin(a) * 7]; rell(c, sp[0], sp[1], 2, 1.2, a, '#f0a030');
  } else sh(c, el[0], el[1], 10.5, 6.2, t, '#22306a');
  if (!E) {
  const s1 = T(-6.5, 0.2); rell(c, s1[0], s1[1], 2.4, 1.7, t, '#f0a030');
  const s2 = T(0.5, 1.4); rell(c, s2[0], s2[1], 2.1, 1.5, t, '#f0a030');
  const s3 = T(-9, -3.4); rell(c, s3[0], s3[1], 1.6, 1, t, '#f0a030');
  const sut = T(-3, -6); const sut2 = T(6, -4); line(c, sut[0], sut[1], sut2[0], sut2[1], '#5a78d8');
  }
  const pr = T(8, 0.2); sh(c, pr[0], pr[1], 4.6, 4.2, t, '#f08a24');
  const hd = T(12.6, 1.8); sh(c, hd[0], hd[1], 3.3, 3, t, '#d8701a');
  const ey = T(13.6, 0.6); P(c, ey[0], ey[1], '#120c10'); P(c, ey[0] + 1, ey[1], '#120c10');
  const m1 = T(15.2, 3); const m2 = T(17.4, 4.4); line(c, m1[0], m1[1], m2[0], m2[1], '#4a200a');
  const an0 = T(13.5, -1.2), aw = (P_.ant || 0) * 1.2, an1 = T(18, -6 + aw), an2 = T(21.5, -4.5 + aw);
  line(c, an0[0], an0[1], an1[0], an1[1], '#7a3a10'); line(c, an1[0], an1[1], an2[0], an2[1], '#9a5020');
  P(c, an1[0], an1[1], '#f0a030');
  const near = [14, 5, -6];
  for (let i = 0; i < 3; i++) limb(c, T(att[i][0], att[i][1] + 0.8), R_.foot(near[i], G_.near[i], false), 3, '#b8601e');
}
function heroScythe(c, P_) {
  const G_ = useGait(P_, 2);
  if (P_.gait === 'walk' || P_.gait === 'stand') P_.lean = (P_.lean || 0) + Math.round(Math.sin((P_.p || 0) * TAU * 2 + (P_.ant || 0)) * 1.2);
  const R_ = rig(P_), T = R_.T, t = R_.t;
  const att = [[1, 2], [-1.5, 2]];
  legSet(c, R_, att, [10, -7], G_.far, true, '#4fae36', 7);
  // abdomen curls UP behind like a scorpion: rear raised, attitude
  const fl = P_.flare;
  const aa = t + 0.35 + fl * 0.4, ca = Math.cos(aa), sa = Math.sin(aa);
  const wa = T(-1, 0.2); // waist
  const along = (d, off) => [wa[0] - ca * d + sa * off, wa[1] - sa * d - ca * off];
  const ab = along(8.5, 0); sh(c, ab[0], ab[1], 9, 3.1, aa, '#6cc848');
  for (let k = 0; k < 5; k++) { const q = along(3 + k * 2.8, -2.6 + k * 0.1); P(c, q[0], q[1], '#3f8a2a'); }
  const wg = along(7.5, 1.8); rell(c, wg[0], wg[1], 7.5, 1.4, aa, '#b4ec78');
  const wl = along(7.5, 2.4); rell(c, wl[0], wl[1], 6.5, 0.6, aa, '#e0ffb0');
  // pronotum (low, forward: head near the ground)
  const pn = T(5, 0.6); sh(c, pn[0], pn[1], 5.2, 1.7, t + 0.08, '#78d850');
  const hd = T(12, 2); sh(c, hd[0], hd[1], 3.2, 2.6, t + 0.15, '#82e05a');
  const ey = T(13.4, 0); ell(c, ey[0], ey[1], 1.7, 1.7, '#e6f060'); P(c, ey[0] + 1, ey[1], '#203010');
  const mo = T(14.2, 4); P(c, mo[0], mo[1], '#3f8a2a');
  const aw = (P_.ant || 0) * 1.5, an0 = T(12, -0.5);
  const an1 = T(19, -8 + aw), an2 = T(17, -10 - aw);
  line(c, an0[0], an0[1], an1[0], an1[1], '#a8e070'); line(c, an0[0], an0[1], an2[0], an2[1], '#6cc848');
  // raptorial forelegs: ready (folded forward/low), windup, strike
  const cx = T(8.5, 2.2);
  let fem, tib;
  if (P_.arm < 0) { fem = T(8, -6); tib = T(12, -9); }
  else if (P_.arm > 0.9) { fem = T(17, 1); tib = T(23, 4.5); }
  else { const a = P_.arm; fem = T(13 + a * 2, 6 - a * 4); tib = T(12 + a * 4, 0 - a * 2); }
  line(c, cx[0], cx[1], fem[0], fem[1], '#82e05a', 2); line(c, fem[0], fem[1], tib[0], tib[1], '#5cb840', 1);
  P(c, fem[0], fem[1], '#d8ffa0');
  if (P_.arm > 0.9) P(c, tib[0], tib[1], '#ffffff');
  legSet(c, R_, att.map(a => [a[0], a[1] + 0.6]), [12, -5], G_.near, false, '#5cbe40', 7);
}
function heroWhiff(c, P_) {
  const G_ = useGait(P_, 3);
  const R_ = rig(P_), T = R_.T, t = R_.t;
  if (P_.roll !== undefined) {
    const x = 24, y = HG - 7, a = P_.roll * TAU;
    sh(c, x, y, 7.2, 7.2, 0, '#5aa63c');
    for (let k = 0; k < 3; k++) { const b = a + k * TAU / 3; line(c, x, y, x + Math.cos(b) * 6.5, y + Math.sin(b) * 6.5, '#f0d870'); }
    P(c, x + Math.round(Math.cos(a + 1) * 4), y + Math.round(Math.sin(a + 1) * 4), '#e04a3a');
    return;
  }
  const att = [[5, 4], [1, 4.5], [-4, 4]];
  const HE = P_.elytra || (P_.wing !== undefined ? 1 : 0);
  legSet(c, R_, att, [10, 1, -8], G_.far, true, '#5a4424', 3);
  const un = T(0, 3); rell(c, un[0], un[1], 10, 2, t, '#c9b77a');
  const dm = T(0, -0.8); sh(c, dm[0], dm[1], 10.8, 5.6, t, '#5aa63c');
  if (HE > 0) { // leathery hemelytra lift out, membrane hindwings buzz (blur overlay)
    const h = T(5, -4), a = t + HE * 0.8;
    P_.post = [{ x: h[0] - 2, y: h[1], len: 15, a0: t - Math.PI * 0.97, a1: t - Math.PI * 0.6 }];
    sh(c, h[0] - Math.cos(a) * 7, h[1] - Math.sin(a) * 7, 8, 2.4, a, '#8a7a3a');
    rell(c, h[0] - Math.cos(a) * 13, h[1] - Math.sin(a) * 13, 3, 1.6, a, '#c8c0a0');
  }
  const sc = T(-3, -3); rell(c, sc[0], sc[1], 4.6, 2.2, t, '#3e7e2a');
  const tr0 = T(-10, 2.6), tr1 = T(10, 2.6); line(c, tr0[0], tr0[1], tr1[0], tr1[1], '#f0d870');
  const r1 = T(3, -2.5), r2 = T(6.5, -1.2); P(c, r1[0], r1[1], '#e04a3a'); P(c, r2[0], r2[1], '#e04a3a');
  if (P_.spray) { const tip = T(-11, 1); for (let k = 0; k < 3; k++) rell(c, tip[0] - 2 - k * 3, tip[1] - k, 1.6 + k * 0.4, 1.4, 0, '#c8d070'); }
  const hd = T(11.6, 2.2); sh(c, hd[0], hd[1], 3, 2.2, t, '#4c8a30');
  const ey = T(12.6, 1.2); P(c, ey[0], ey[1], '#200a0a');
  const aw = (P_.ant || 0) * 1.2;
  const a0 = T(13, 1), a1 = T(16, -3 + aw), a2 = T(19, -1 + aw);
  line(c, a0[0], a0[1], a1[0], a1[1], '#3a2c18'); line(c, a1[0], a1[1], a2[0], a2[1], '#5a4424'); P(c, a1[0], a1[1], '#f0d870');
  const near = [12, 3, -6];
  for (let i = 0; i < 3; i++) limb(c, T(att[i][0], att[i][1] + 0.6), R_.foot(near[i], G_.near[i], false), 3, '#6a5430');
}
const HERO_FN = [heroSkitter, heroBoomer, heroScythe, heroWhiff];

// ---------- jumping & flight per species (research) ----------
// spider: crouch, legs 3-4 push, nose-up flight with legs 1-2 reaching, front legs land first (+ dragline in player.js)
// mantis: rock back + abdomen curl, launch, forelegs swing up while abdomen counter-rotates, trunk stays level, grasp-land
// bombardier beetle: can't jump -> short flight hop: elytra up in a V, hindwing blur, legs dangle, fold on landing
// stink bug: buzzy, wobbly flight: hemelytra out, blur wings, legs dangle, 1px wobble
function airPose(hi, clip, f, P_) {
  if (hi === 0) {
    if (clip === 'rise') { P_.t = -0.32 + f * 0.08; P_.gait = 'reach'; P_.arm = 0.2; P_.flare = 0.3; }
    if (clip === 'fall') { P_.t = -0.14 + f * 0.03; P_.gait = 'catch'; P_.flare = 0.4; }
  } else if (hi === 2) {
    if (clip === 'takeoff') { P_.lean = [-1, -2, 1][f]; P_.flare = [1, 1.2, 0.8][f]; }
    if (clip === 'rise') { P_.t = 0.05; P_.arm = -0.6; P_.flare = 1.4 - f * 0.35; P_.gait = f === 0 ? 'pushback' : 'tuck'; }
    if (clip === 'fall') { P_.t = 0.1; P_.arm = 0.35 + f * 0.1; P_.flare = 0.5; P_.gait = 'catch'; }
  } else {
    const beetle = hi === 1;
    if (clip === 'takeoff') { P_.elytra = [0, 0.5, 1][f]; if (f === 2) P_.gait = 'dangle'; if (!beetle) P_.t = [0.4, 0.3, 0][f]; }
    if (clip === 'rise' || clip === 'fall' || clip === 'fly' || clip === 'blast') {
      P_.elytra = 1; P_.gait = 'dangle'; P_.wingV = f % 3; P_.arm = 0.2;
      P_.t = beetle ? (clip === 'rise' ? -0.55 : -0.35) : (clip === 'rise' ? -0.22 : -0.08);
      if (!beetle) P_.bob = [0, 1, -1, 0][f % 4];
    }
    if (clip === 'land') P_.elytra = [0.6, 0.25, 0][f];
  }
  return P_;
}
// translucent blur fan for fast wingbeats; drawn after the outline pass so it stays soft
function wingFan(c, w, v) {
  const sh_ = [0, 0.12, -0.1][v % 3];
  const a0 = w.a0 + sh_, a1 = w.a1 + sh_, n = 7;
  c.save(); c.globalAlpha = [0.32, 0.24, 0.38][v % 3]; c.fillStyle = '#e8f4ff';
  c.beginPath(); c.moveTo(w.x, w.y);
  for (let i = 0; i <= n; i++) { const a = lerp(a0, a1, i / n); c.lineTo(w.x + Math.cos(a) * w.len, w.y + Math.sin(a) * w.len); }
  c.closePath(); c.fill();
  c.globalAlpha = 0.75; c.strokeStyle = '#ffffff'; c.lineWidth = 1;
  const ea = v % 2 ? a0 : a1; c.beginPath(); c.moveTo(w.x + 0.5, w.y + 0.5); c.lineTo(w.x + Math.cos(ea) * w.len + 0.5, w.y + Math.sin(ea) * w.len + 0.5); c.stroke();
  c.restore();
}

// ---------- rear views (third-person drain walking): 8-frame walk ----------
function heroRear(c, hi, clip, f) {
  const p = f / 8, bob = clip === 'walk' ? Math.round(Math.abs(Math.sin(p * TAU)) * 1) : 0;
  const pal = [
    { b: '#2c2634', a: '#2fd3c8', s: '#ff7f2a', l: '#4c4260', h: '#3d3550' },
    { b: '#22306a', a: '#5a78d8', s: '#f0a030', l: '#b8601e', h: '#f08a24' },
    { b: '#6cc848', a: '#b4ec78', s: '#3f8a2a', l: '#5cbe40', h: '#82e05a' },
    { b: '#5aa63c', a: '#8fd05a', s: '#f0d870', l: '#6a5430', h: '#4c8a30' }][hi];
  const n = hi === 0 ? 4 : hi === 2 ? 2 : 3;
  const cx = 18, by = 20 + bob;
  for (let i = 0; i < n; i++) {
    const ph = clip === 'walk' ? Math.max(0, Math.sin((p + i * 0.5) * TAU)) * 3 : clip === 'jump' ? 4 : 0;
    const ph2 = clip === 'walk' ? Math.max(0, Math.sin((p + i * 0.5 + 0.5) * TAU)) * 3 : clip === 'jump' ? 4 : 0;
    const spread = 7 + i * 3.2;
    limb(c, [cx - 3, by - i], [cx - spread - 4, 33 - ph], 5, pal.l, -2);
    limb(c, [cx + 3, by - i], [cx + spread + 4, 33 - ph2], 5, pal.l, 2);
  }
  // head low at the front (we see it peeking under the raised rear)
  sh(c, cx, by + 4, 5, 3, 0, pal.h);
  if (hi === 0) { sh(c, cx, by - 5, 8.5, 8, 0, pal.b); rell(c, cx, by - 9, 6, 2, 0, pal.a); rell(c, cx, by - 6, 6.5, 1, 0, pal.s); rell(c, cx, by - 3, 5.5, 0.9, 0, '#3a6ad8'); }
  else if (hi === 1) { sh(c, cx, by - 3, 9.5, 8.5, 0, pal.b); line(c, cx, by - 11, cx, by + 5, '#121a40'); rell(c, cx - 4, by - 2, 2.2, 1.6, 0, pal.s); rell(c, cx + 4, by - 2, 2.2, 1.6, 0, pal.s); if (clip === 'attack') sh(c, cx, by - 11, 3, 2.5, 0, '#f0a030'); }
  else if (hi === 2) {
    const up = clip === 'attack' ? -8 : -2;
    line(c, cx - 4, by + 2, cx - 11, by - 3 + up, pal.h, 2); line(c, cx + 4, by + 2, cx + 11, by - 3 + up, pal.h, 2);
    line(c, cx - 11, by - 3 + up, cx - 9, by - 9 + up, pal.s); line(c, cx + 11, by - 3 + up, cx + 9, by - 9 + up, pal.s);
    sh(c, cx, by - 7, 5, 9, 0, pal.b); rell(c, cx, by - 8, 3.6, 7, 0, pal.a); line(c, cx, by - 15, cx, by + 1, pal.s);
  } else { sh(c, cx, by - 3, 10.5, 7.5, 0, pal.b); rell(c, cx, by - 4, 5, 3.5, 0, '#3e7e2a'); line(c, cx - 10, by, cx + 10, by, pal.s); if (clip === 'attack') for (let k = 0; k < 3; k++) rell(c, cx - 3 + k * 3, by - 14 - k * 2, 2, 2, 0, '#c8d070'); }
}

// ---------- bake ----------
function bakeHeroes() {
  HEROES.forEach((h, i) => {
    const set = {};
    for (const clip in CLIPS) {
      if (clip === 'roll' && i !== 3) continue;
      if (clip === 'fly' && i !== 3) continue;
      if (clip === 'blast' && i !== 1) continue;
      set[clip] = [];
      for (let f = 0; f < CLIPS[clip]; f++) {
        const P_ = airPose(i, clip, f, poseFor(clip, f, CLIPS[clip]));
        const img = bake(HW, HH, c => HERO_FN[i](c, P_));
        if (P_.post) { const c = img.getContext('2d'); for (const w of P_.post) wingFan(c, w, P_.wingV || f); }
        set[clip].push(img);
      }
    }
    set.jump = set.rise; set.glide = set.fly || set.fall;
    SPR.hero[i] = set;
    const rear = { walk: [], idle: [], jump: [], attack: [] };
    for (let f = 0; f < 8; f++) rear.walk.push(bake(36, 36, c => heroRear(c, i, 'walk', f)));
    rear.idle.push(bake(36, 36, c => heroRear(c, i, 'idle', 0)));
    rear.jump.push(bake(36, 36, c => heroRear(c, i, 'jump', 0)));
    rear.attack.push(bake(36, 36, c => heroRear(c, i, 'attack', 0)));
    rear.run = rear.walk;
    SPR.rear[i] = rear;
  });
}
