'use strict';
// ===== Zone 2: BACKYARD LAWN - level sections =====
// Real lawn scale (1px = 1mm). Design notes: design/zone2-backyard-lawn.md.
// Reach: Skitter ~77px, Scythe ~66px, Boomer ~56px, Whiff ~51px -> required steps stay <= 48px.
const Z2 = {
  clover(b, x, above, w, gref, o) { const g = b.gAt(x + (w || 40) / 2), y = (g === g ? g : (gref || GY)) - above; b.L.solids.push(Object.assign({ kind: 'leaf', x, y, w: w || 40, h: 6, oneway: true, oy: y, z2: 'clover' }, o || {})); return y; },
  paver(b, x, w) { const y = b.solid('rock', x, w || 160, 14); b.L.solids[b.L.solids.length - 1].z2 = 'paver'; return y; }, // stepping stone set into the lawn
  hose(b, x, w) { const y = b.gAt(x) - 18; b.L.solids.push({ kind: 'stick', x, y, w, h: 5, oneway: true, z2: 'hose' }); return y; },       // 18mm OD garden hose
  sprinkler(b, x, phase) { b.L.springs.push({ kind: 'sprinkler', x, y: b.gAt(x), pow: 4.4, jet: 118, period: 220, on: 96, phase: phase || 0, t: 0 }); },
  tag(b, o) { Object.assign(b.L.solids[b.L.solids.length - 1], o); }
};
Object.assign(CHUNKS, {
  z2start(b) { const o = b.x; b.flat(380); b.aLine(o + 170, 12, 5); },
  wormCasts(b, d) { // three worm-cast mounds (30-50mm): rolling ground, ants dig out between them
    const o = b.x; b.flat(40);
    [30, 44, 36].forEach(h => { b.hill(130, h); b.flat(50); });
    b.aArc(o + 50, 34, 5, 120, 20); b.aArc(o + 410, 40, 5, 120, 24);
    b.enemy('ant', o + 210); if (d > 1) b.enemy('curlgrub', o + 400);
    b.enemy('earwig', o + 520);
  },
  cloverCanopy(b, d) { // clover pads on stems: 40 / 80 / 120mm - a climb to a ladybeetle
    const o = b.x; b.flat(640);
    const a = Z2.clover(b, o + 90, 40, 44), c = Z2.clover(b, o + 170, 80, 44), e = Z2.clover(b, o + 250, 120, 48);
    Z2.clover(b, o + 340, 90, 40); Z2.clover(b, o + 420, 50, 40);
    b.aLineY(o + 100, a - 12, 2, 16); b.aLineY(o + 180, c - 12, 2, 16); b.aLineY(o + 258, e - 12, 3, 14);
    b.lady(o + 272, e - 40);
    b.enemy('cranefly', o + 360, { y: GY - 140 });
    b.enemy('ant', o + 520);
  },
  sprinklerRow(b, d) { // pop-up sprinklers carry you up their jets to a high clover route; wet lawn below
    const o = b.x; b.flat(760);
    b.puddle(o + 200, o + 560);
    [90, 330, 570].forEach((x, i) => Z2.sprinkler(b, o + x, i * 60));
    [[150, 150], [390, 150], [620, 140]].forEach(([x, a]) => { const y = Z2.clover(b, o + x, a, 64); b.aLineY(o + x + 8, y - 12, 4, 16); });
    b.enemy('earwig', o + 260); b.enemy('slug', o + 470);
    if (d > 1) b.enemy('cranefly', o + 500, { y: GY - 90 });
  },
  stepStones(b, d) { // pavers across sodden lawn: the gaps are mud (slow, weak jumps)
    const o = b.x; b.flat(180);
    const n = d > 1 ? 3 : 2;
    for (let i = 0; i < n; i++) { b.mud(d > 2 ? 64 : 56); const p = b.x; b.flat(160); const y = Z2.paver(b, p, 160); b.aLineY(p + 30, y - 14, 5, 22); }
    b.flat(80);
    if (d > 1) b.enemy('slug', o + 180 + 56 + 120);
  },
  dewDrops(b, d) { // dew drops on clover over a waterlogged dip: land on a drop and it bounces you on
    const o = b.x; b.flat(100); b.slope(30, 12); b.flat(260); b.slope(30, -12); b.flat(100); b.puddle(o + 110, o + 410);
    [[140, 36], [250, 48], [360, 36]].forEach(([x, a]) => { const y = Z2.clover(b, o + x, a, 36, b.gAt(o + 50), { dew: true }); b.aLineY(o + x + 6, y - 40, 2, 16); });
    if (d > 1) b.enemy('cranefly', o + 260, { y: GY - 140 });
  },
  hoseRun(b, d) { // walk the garden hose (18mm) - its nozzle is the way into the hose interior
    const o = b.x; b.flat(560);
    const y = Z2.hose(b, o + 40, 380);
    b.aLineY(o + 60, y - 12, 10, 34);
    b.drain(o + 480, 'pvc');
    b.enemy('ant', o + 200); if (d > 1) b.enemy('earwig', o + 300);
  },
  snailTrail(b, d) { // a snail's slime trail: fast but slippery; the snail itself is armoured from the front
    const o = b.x; b.flat(560);
    b.L.slime.push({ x0: o + 60, x1: o + 460 });
    b.enemy('snail', o + 330);
    b.aLine(o + 80, 12, 10, 34);
  },
  mynaLawn(b, d) { // mynas forage on lawns: one swoop pass, with a clover hide halfway
    const o = b.x; b.flat(600); b.event('myna', o + 40, { n: 1 });
    Z2.clover(b, o + 260, 28, 70); b.aLine(o + 120, 12, 8, 34);
    if (d > 1) b.enemy('curlgrub', o + 420);
  },
  gnomeClimb(b, d) { // garden gnome (300mm) climbed via its boot, belly and shoulders, then the hat brim
    const o = b.x; b.flat(620);
    const s1 = b.solid('rock', o + 80, 70, 40); Z2.tag(b, { z2: 'gnome', part: 'boot' });
    const s2 = b.onTop('matchbox', o + 130, 90, 40, s1); Z2.tag(b, { z2: 'gnome', part: 'belly' });
    const s3 = b.onTop('can', o + 190, 110, 44, s2); Z2.tag(b, { z2: 'gnome', part: 'shoulders' });
    const hb = Z2.clover(b, o + 320, b.gAt(o + 355) - s3 + 40, 70); b.aLineY(o + 330, hb - 12, 3, 18);
    b.aLineY(o + 96, s1 - 12, 2, 18); b.aLineY(o + 150, s2 - 12, 3, 18); b.aLineY(o + 210, s3 - 12, 4, 18);
    b.lady(o + 240, s3 - 50);
    b.enemy('earwig', o + 500);
  },
  dogBowl(b, d) { // dog bowl (200 dia x 70): climb the kibble, cross the rim, wasps come to drink
    const o = b.x; b.flat(560);
    b.solid('cap', o + 100, 30, 24); Z2.tag(b, { z2: 'kibble' });
    b.solid('matchbox', o + 130, 40, 44); Z2.tag(b, { z2: 'kibble' });
    const t = b.solid('can', o + 170, 200, 70); Z2.tag(b, { z2: 'bowl' });
    b.aLineY(o + 190, t - 14, 8, 22);
    b.enemy('wasp', o + 270, { y: t - 60 });
  },
  cloverTower(b, d) { // tall clover stems climbing to 200mm, a sprinkler shortcut at the base
    const o = b.x; b.flat(720);
    Z2.sprinkler(b, o + 60, 0);
    [[110, 40], [170, 80], [110, 120], [180, 160], [260, 200], [360, 160], [440, 120], [520, 80], [590, 40]].forEach(([x, a], i) => { const y = Z2.clover(b, o + x, a, 46); b.aLineY(o + x + 8, y - 12, 2, 16); });
    b.lady(o + 282, GY - 236);
    b.enemy('cranefly', o + 300, { y: GY - 170 }); b.enemy('earwig', o + 450);
  },
  twigCrawl(b, d) { // a fallen twig 11mm above the turf: crawl under (hold DOWN) or hop over
    const o = b.x; b.flat(420);
    const g = b.gAt(o + 150); b.L.solids.push({ kind: 'stick', x: o + 140, y: g - 17, w: 140, h: 6 });
    b.aLineY(o + 152, g - 5, 8, 16);
    if (d > 1) b.enemy('slug', o + 340);
  },
  hoistArena(b) { // BOSS: Big Blue (hypnotised blue-tongue lizard) under the rotary clothesline
    const o = b.x; b.flat(240); b.L.outlet = { x: o + 80, y: b.gAt(o + 80), style: 'pvc', outletOnly: true }; b.check(o + 180);
    b.flat(500); b.flat(160);
    b.L.boss = { x0: o + 240, x1: o + 740, kind: 'bigblue' };
  }
});
ACTS.push(
  { zone: 2, name: 'BACKYARD LAWN', act: 1, seed: 411, d: 1, seq: ['z2start', 'wormCasts', 'cloverCanopy', 'drain:pvc', 'checkpoint', 'twigCrawl', 'sprinklerRow', 'cloverTower', 'wormCasts', 'dewDrops', 'checkpoint', 'cloverCanopy', 'hoseRun', 'end'] },
  { zone: 2, name: 'BACKYARD LAWN', act: 2, seed: 422, d: 2, seq: ['z2start', 'sprinklerRow', 'stepStones', 'mynaLawn', 'checkpoint', 'snailTrail', 'dewDrops', 'cloverTower', 'hoseRun', 'checkpoint', 'twigCrawl', 'cloverCanopy', 'stepStones', 'gnomeClimb', 'end'] },
  { zone: 2, name: 'BACKYARD LAWN', act: 3, seed: 433, d: 3, seq: ['z2start', 'dogBowl', 'stepStones', 'mynaLawn', 'checkpoint', 'gnomeClimb', 'cloverTower', 'twigCrawl', 'sprinklerRow', 'wormCasts', 'checkpoint', 'hoistArena'] }
);
