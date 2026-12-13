'use strict';
// ===== HUB: a vertical slice with three lanes, climbed by walls (proof of concept) =====
//   lane 0 (y 190)  gutter floor      - Gutter Street gates (Z1 acts 1-3)
//   lane 1 (y  40)  lawn edge         - Backyard Lawn gates (Z2 acts 1-3)   climb the 150mm wall
//   lane 2 (y-110)  high canopy       - the size-layer portal (mite) - locked for now   climb again
// Walk into a gate and press UP to enter. Finishing an act returns here. G.cleared[i] unlocks the next act.
// ---- saved progress: cleared acts + the two Myna debuffs earned in the small worlds ----
const PROG_KEY = 'gb-prog';
function saveProg() { try { localStorage.setItem(PROG_KEY, JSON.stringify({ cleared: G.cleared, itch: !!G.mynaDebuff, rot: !!G.mynaRot })); } catch (e) {} }
function loadProg() { try { const d = JSON.parse(localStorage.getItem(PROG_KEY) || 'null'); if (d) { G.cleared = d.cleared || {}; G.mynaDebuff = !!d.itch; G.mynaRot = !!d.rot; return true; } } catch (e) {} G.cleared = {}; G.mynaDebuff = G.mynaRot = false; return false; }
function resetProg() { try { localStorage.removeItem(PROG_KEY); } catch (e) {} G.cleared = {}; G.mynaDebuff = G.mynaRot = false; }
function progSummary() { const n = Object.keys(G.cleared).filter(k => k !== 'mite' && k !== 'bacteria').length; return n + ' ACTS' + (G.mynaDebuff ? '  ITCH' : '') + (G.mynaRot ? '  ROT' : ''); }
loadProg();
G.hubMode = true;

function buildHub() {
  // OPEN WORLD: lane 0 (the gutter floor) has nothing tall standing on it, so you can run its whole length.
  // Ways up: the climbable wall at the far left, or floating stepping-sticks. Ways down: walk off an end, or DOWN+JUMP through a ledge.
  const b = new LB(77); b.flat(3400);
  const S = b.L.solids, Y1 = 40, Y2 = -110;
  const wall = (x, y, h) => S.push({ kind: 'can', x, y, w: 30, h });
  const stick = (x, y, w) => S.push({ kind: 'stick', x, y, w: w || 64, h: 5, oneway: true });
  const ledge = (x0, x1, y, deep) => { for (let x = x0; x < x1; x += 400) S.push({ kind: 'stick', z2: 'turf', deep, x, y, w: Math.min(400, x1 - x), h: 5, oneway: true }); };
  wall(30, Y1, 150); ledge(30, 3240, Y1, 6);                          // lane 1 (lawn edge) + its climb wall at the far left
  [[1540, 150], [1640, 112], [1740, 76]].forEach(([x, y]) => stick(x, y, 110));    // floating stair up to lane 1 (jumpable by every hero)
  ledge(1900, 3300, Y2, 2); wall(3200, Y2, 150);                       // lane 2 (canopy) + climb wall at its east end
  [[2020, 0], [2120, -36], [2220, -72]].forEach(([x, y]) => stick(x, y, 110));      // floating stair from lane 1 up to the canopy
  b.aLineY(160, 168, 8, 24); b.aLineY(1500, 150, 3, 22);               // aphid trails along the ground
  for (let i = 0; i < 5; i++) b.aphid(45, 150 - i * 28);                // up the first wall
  b.aLineY(300, Y1 - 14, 8, 28); b.aLineY(1200, Y1 - 14, 6, 28);
  b.aLineY(2300, Y2 - 14, 6, 28);
  b.lady(2760, Y2 - 40);
  const L = b.finish();
  L.chunks = []; L.name = 'HUB'; L.act = 0; L.d = 1; L.zone = 1; L.hub = true;
  L.gates = [
    { x: 700, y: 190, act: 0, label: 'GUTTER 1' }, { x: 1400, y: 190, act: 1, label: 'GUTTER 2' }, { x: 2100, y: 190, act: 2, label: 'GUTTER 3' },
    { x: 700, y: Y1, act: 3, label: 'LAWN 1' }, { x: 1400, y: Y1, act: 4, label: 'LAWN 2' }, { x: 2100, y: Y1, act: 5, label: 'LAWN 3' },
    { x: 2600, y: Y2, act: -1, kind: 'mite', label: 'MITE' }
  ];
  return L;
}
function gateOpen(g) { return g.act === 0 || g.act === 3 ? (g.act === 0 || !!G.cleared[2]) : g.act > 0 && !!G.cleared[g.act - 1]; }

class HubScene extends LevelScene {
  constructor(from) {
    super(0, { x: 60, time: 0 });
    const L = this.L = buildHub(); this.enemies = []; this.items = L.items.map(i => Object.assign({}, i));
    const g = from !== undefined && L.gates.find(g => g.act === from || g.kind === from), sx = g ? g.x - 40 : 110, sy = g ? g.y : groundAt(L, sx);
    this.player = new Player(G.hero, sx, sy); this.player.grounded = true;
    this.cam = { x: clamp(sx - W / 2, 0, L.len - W), y: clamp(sy - 150, -230, 0), look: 0 };
    this.card = 0; this.music = 'gutter'; this.msg = '';
  }
  update() {
    this.L.zone = this.fade() > 0.5 ? 2 : 1;
    super.update();
    const P_ = this.player; this.msg = '';
    if (P_.dead) return;
    for (const g of this.L.gates) {
      if (Math.abs(P_.x - g.x) > 16 || Math.abs(P_.y - g.y) > 8) continue;
      const open = g.kind === 'mite' || (g.act >= 0 && gateOpen(g));
      this.msg = open ? (g.kind === 'mite' ? 'UP: SHRINK - RIDE THE MYNA' : 'UP: ' + g.label) : 'CLEAR THE ACT BEFORE FIRST';
      if (open && Input.hit('up')) { sfx('confirm'); if (g.kind === 'mite') { const f = focusOf(this); setScene(new ZoomScene(this, new MiteScene({ noFade: true }), 'in', f[0], f[1])); } else setScene(new LevelScene(g.act)); return; }
    }
  }
  fade() { return clamp((-this.cam.y - 25) / 60, 0, 1); }   // 0 = gutter backdrop, 1 = backyard lawn, blended while climbing
  draw(c) {
    const f = this.fade(), L = this.L;
    if (f <= 0 || f >= 1) { L.zone = f >= 1 ? 2 : 1; super.draw(c); }
    else {
      L.zone = 1; super.draw(c);
      if (!this.off) { this.off = document.createElement('canvas'); this.off.width = c.canvas.width; this.off.height = c.canvas.height; }
      const o = this.off.getContext('2d'); o.imageSmoothingEnabled = false;
      L.zone = 2; super.draw(o);
      c.globalAlpha = f; c.drawImage(this.off, 0, 0); c.globalAlpha = 1;
    }
    const cx = this.cam.x, cy = this.cam.y, t = this.t;
    for (const g of this.L.gates) {
      const x = Math.round(g.x - cx), y = Math.round(g.y - cy);
      if (x < -30 || x > W + 30) continue;
      const open = g.kind === 'mite' || (g.act >= 0 && gateOpen(g)), done = g.kind === 'mite' ? G.cleared.mite : g.act >= 0 && G.cleared[g.act], col = g.kind === 'mite' ? '#e8a840' : open ? '#e8c030' : '#6a6a78';
      R(c, x - 14, y - 36, 28, 36, '#1a1224'); R(c, x - 12, y - 34, 24, 34, open ? '#2a1a3a' : '#16121c');
      R(c, x - 15, y - 38, 30, 3, col); R(c, x - 15, y - 38, 3, 38, col); R(c, x + 12, y - 38, 3, 38, col);
      if (open) { for (let k = 0; k < 6; k++) P(c, x - 8 + ((k * 5 + (t >> 2)) % 17), y - 30 + ((k * 7 + (t >> 3)) % 26), '#e070ff'); }
      else { R(c, x - 5, y - 20, 10, 8, '#8a8a98'); R(c, x - 3, y - 26, 6, 6, '#8a8a98'); R(c, x - 1, y - 24, 2, 4, '#16121c'); }
      text(c, g.label, x, y - 50, done ? '#a8e65a' : open ? '#ffffff' : '#8a8496', 8, 'c');
      if (done) text(c, 'OK', x, y - 62, '#a8e65a', 8, 'c');
    }
    const lane = this.player.y > 100 ? 'GUTTER FLOOR' : this.player.y > -40 ? 'LAWN EDGE' : 'HIGH CANOPY';
    text(c, 'HUB  ' + lane, W / 2, 6, '#c8c0d8', 8, 'c');
    if (this.msg) text(c, this.msg, W / 2, 40, '#ffe040', 8, 'c');
    if (this.t < 240 && !this.msg) text(c, 'EXPLORE: HOLD UP AT WALLS TO CLIMB', W / 2, 52, '#ffffff', 8, 'c');
  }
}
