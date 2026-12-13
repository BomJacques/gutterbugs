'use strict';
// ===== Procedural act generator =====
// G.runSeed === 0  -> the hand-authored "classic" layouts in ACTS.
// G.runSeed  >  0  -> each act's chunk sequence is generated from the run seed + act index (deterministic: same seed = same run).
// Rules keep every generated act fair: gap chunks never touch, a checkpoint every few chunks, every act has
// a vertical route, a crawl-under, an exit-drain/hose, difficulty ramps, and at most two Myna ambushes.
const GEN = {
  1: {
    start: 'start', end: 'end', boss: 'boss',
    flat: ['litter', 'gumnuts', 'mound', 'chipHill'],
    foes: ['roach', 'ticks', 'litter', 'gumnuts'],
    gaps: ['grateGap', 'puddle', 'leafBridge'],
    vert: ['tower', 'highRoute', 'stairs'],
    crawl: ['crawlSpace'],
    drain: ['drain:box', 'drain:pvc'],
    myna: 'myna', minD: { roach: 2, ticks: 2, myna: 2, chipHill: 1 }
  },
  2: {
    start: 'z2start', end: 'end', boss: 'hoistArena',
    flat: ['wormCasts', 'cloverCanopy', 'dogBowl'],
    foes: ['wormCasts', 'snailTrail', 'cloverCanopy'],
    gaps: ['stepStones', 'dewDrops', 'sprinklerRow'],
    vert: ['cloverTower', 'gnomeClimb'],
    crawl: ['twigCrawl'],
    drain: ['hoseRun', 'drain:pvc'],
    myna: 'mynaLawn', minD: { dogBowl: 3, gnomeClimb: 2, snailTrail: 1, mynaLawn: 2 }
  }
};
const GEN_HARD = new Set(['grateGap', 'puddle', 'stepStones', 'dewDrops', 'leafBridge']);

function genSeq(zone, act, d, seed) {
  const P = GEN[zone], r = rng(seed * 2654435761 + zone * 97 + act * 7919);
  const pick = (a) => a[Math.floor(r() * a.length)];
  const ok = (n) => !(P.minD[n] > d);
  const seq = [P.start];
  const need = { vert: 1 + (d > 1 ? 1 : 0), crawl: 1, drain: 1 };
  const total = 9 + d * 2 + Math.floor(r() * 3);
  let sinceCp = 0, mynas = 0, last = '', prevHard = false;
  for (let i = 0; i < total; i++) {
    const left = total - i;
    if (sinceCp >= 3) { seq.push('checkpoint'); sinceCp = 0; last = 'checkpoint'; prevHard = false; continue; }
    let n, cat;
    if (need.vert > 0 && (left <= need.vert + need.crawl + need.drain + 1 || r() < 0.22)) { cat = 'vert'; }
    else if (need.crawl > 0 && (left <= need.crawl + need.drain + 1 || r() < 0.18)) { cat = 'crawl'; }
    else if (need.drain > 0 && (left <= need.drain + 1 || r() < 0.12)) { cat = 'drain'; }
    else {
      const x = r();
      cat = x < 0.32 ? 'gaps' : x < 0.62 ? 'foes' : x < 0.9 ? 'flat' : 'myna';
      if (cat === 'myna' && (mynas >= 2 || d < 2)) cat = 'foes';
      if (cat === 'gaps' && prevHard) cat = 'foes';
    }
    const pool = cat === 'myna' ? [P.myna] : P[cat].filter(ok);
    for (let t = 0; t < 6; t++) { n = pick(pool.length ? pool : P.flat); if (n !== last) break; }
    if (cat === 'myna') mynas++;
    if (need[cat] > 0) need[cat]--;
    seq.push(n); last = n; prevHard = GEN_HARD.has(n); sinceCp++;
  }
  if (!seq.includes('checkpoint') || sinceCp >= 2) seq.push('checkpoint');
  seq.push(act === 3 ? P.boss : P.end);
  return seq;
}

// Replace the classic act with a generated one when a run seed is active.
const _buildActClassic = buildAct;
buildAct = function (i) {
  if (!G.runSeed) return _buildActClassic(i);
  const A = ACTS[i], zone = A.zone || 1;
  const gen = { seq: genSeq(zone, A.act, A.d, G.runSeed), seed: Math.floor(hash(G.runSeed * 31 + i) * 1e6) };
  const save = ACTS[i], saveEdits = LEVEL_EDITS[i];
  ACTS[i] = Object.assign({}, A, gen); delete LEVEL_EDITS[i];
  try { var L = _buildActClassic(i); } finally { ACTS[i] = save; if (saveEdits) LEVEL_EDITS[i] = saveEdits; }
  L.runSeed = G.runSeed; return L;
};
function newRunSeed() { return 1 + Math.floor(Math.random() * 99998); }
(function () { const m = /[?&]seed=(\d+)/.exec(location.search); G.runSeed = m ? Math.max(0, parseInt(m[1], 10)) : 0; })();
