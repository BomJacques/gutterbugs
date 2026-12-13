'use strict';
// ===== DEV MODE part 2: every tunable value + a level editor =====
// Tuning: every numeric value in PH, HEROES, EDEF (enemies), CFG (rules, attacks, Myna, camera, drain, audio)
// and the gnat swarm gets a slider + exact number box, grouped by table. All of it saves, resets and exports.
// Level editor: freeze the act, pan the camera, click to select, drag to move, add from a palette,
// delete, edit properties, change the act's chunk sequence / seed / difficulty, undo, export a full map PNG.

// ---------- tunable tables ----------
DEV.tables = function () {
  const T = [{ id: 'PH', label: 'Physics', file: 'js/player/player.js', decl: 'const PH', obj: PH }];
  HEROES.forEach((h, i) => T.push({ id: 'H' + i, label: 'Hero: ' + h.name, file: 'js/render/sprites.js', decl: 'HEROES[' + i + ']', obj: h, keys: ['top', 'jump', 'h'] }));
  for (const k in EDEF) T.push({ id: 'E_' + k, label: 'Enemy: ' + k, file: 'js/enemies/enemies.js', decl: 'EDEF.' + k, obj: EDEF[k] });
  for (const k in CFG) T.push({ id: 'C_' + k, label: 'Game: ' + k, file: 'js/core/core.js', decl: 'CFG.' + k, obj: CFG[k] });
  T.push({ id: 'SW', label: 'Gnat swarm', file: 'js/render/atmos.js', decl: 'ATM.SW', obj: ATM.SW });
  T.forEach(t => { t.keys = (t.keys || Object.keys(t.obj)).filter(k => typeof t.obj[k] === 'number'); });
  return T;
};
DEV.table = function (id) { return (this._tables || (this._tables = this.tables())).find(t => t.id === id); };
DEV.range = function (v) { // slider range guessed from the shipped value
  if (v < 0) return [Math.floor(v * 3), 0, 0.01];
  const big = Math.max(1, Math.abs(v) * 3), int = Number.isInteger(v) && Math.abs(v) >= 2;
  return [0, int ? Math.ceil(big) : +big.toFixed(2), int ? 1 : (big > 20 ? 0.1 : big > 2 ? 0.01 : 0.001)];
};
DEV.tuneHTML = function () {
  const d = this.defaults ? this.defaults.tune : null;
  return `<details><summary>Tuning (every value)</summary><div style="color:#8a8496">Slider or type an exact value. Changed values glow.</div>` +
    (this._tables = this.tables()).map(t => `<details><summary>${t.label}</summary>` + t.keys.map(k => {
      const v = d && d[t.id] ? d[t.id][k] : t.obj[k], [mn, mx, st] = this.range(v), id = 'T:' + t.id + '.' + k;
      return `<div class="row"><span title="${t.decl}.${k}">${k}</span><input type=range data-s="${id}" min=${mn} max=${mx} step=${st}><input class=num type=number data-n="${id}" step=${st}></div>`;
    }).join('') + B_(`treset:${t.id}`, 'reset table') + `</details>`).join('') + `</details>`;
};
function B_(id, label) { return `<button data-b="${id}">${label}</button>`; }

// ---------- snapshot / apply / diff over everything ----------
DEV.snapshot = function () {
  const tune = {};
  for (const t of (this._tables || (this._tables = this.tables()))) { tune[t.id] = {}; for (const k of t.keys) tune[t.id][k] = t.obj[k]; }
  return {
    tune, layers: Object.assign({}, LY), atm: { on: ATM.on, density: ATM.density },
    levels: JSON.parse(JSON.stringify(LEVEL_EDITS)),
    dev: { timeScale: this.timeScale, anim: this.anim, hit: this.hit, god: this.god, infLives: this.infLives }
  };
};
DEV.apply = function (o) {
  if (o.PH) Object.assign(PH, o.PH); // older saves
  if (o.heroes) o.heroes.forEach((h, i) => { if (HEROES[i]) Object.assign(HEROES[i], h); });
  if (o.tune) for (const id in o.tune) { const t = this.table(id); if (t) for (const k in o.tune[id]) if (t.keys.includes(k)) t.obj[k] = o.tune[id][k]; }
  if (o.layers) Object.assign(LY, o.layers);
  if (o.atm) { ATM.on = o.atm.on; if (o.atm.density !== ATM.density) { ATM.density = o.atm.density; ATM.swarms = []; } if (o.atm.SW) Object.assign(ATM.SW, o.atm.SW); }
  if (o.levels) { for (const k in LEVEL_EDITS) delete LEVEL_EDITS[k]; Object.assign(LEVEL_EDITS, JSON.parse(JSON.stringify(o.levels))); }
  if (o.dev) Object.assign(this, o.dev);
  AU.applyVol();
};
DEV.diff = function () {
  const d = this.defaults, n = this.snapshot(), out = [];
  const add = (file, key, was, now) => { if (JSON.stringify(was) !== JSON.stringify(now)) out.push({ file, key, was, now }); };
  for (const t of this._tables) for (const k of t.keys) add(t.file, t.decl + '.' + k, d.tune[t.id][k], n.tune[t.id][k]);
  for (const k in n.layers) add('js/core/core.js', 'LY.' + k, d.layers[k], n.layers[k]);
  add('js/render/atmos.js', 'ATM.on', d.atm.on, n.atm.on); add('js/render/atmos.js', 'ATM.density', d.atm.density, n.atm.density);
  for (const a in n.levels) add('js/world/leveledits.js', 'LEVEL_EDITS[' + a + '] (' + this.actLabel(+a) + ')', d.levels[a] ? 'edited' : 'none',
    this.editSummary(n.levels[a]));
  return { changes: out, snap: n };
};
DEV.editSummary = function (E) {
  const objs = Object.values(E.objs || {}), add = (E.add || []).filter(Boolean).length;
  return `${objs.filter(o => !o.del).length} moved/changed, ${objs.filter(o => o.del).length} deleted, ${add} added` + (E.act ? ', act settings changed' : '');
};
DEV.actLabel = function (i) { const A = ACTS[i]; return A ? 'Zone ' + (A.zone || 1) + ' Act ' + A.act + ' ' + A.name : '?'; };
const _lit = (o, ind) => { // readable JS literal
  ind = ind || '';
  if (Array.isArray(o)) return '[' + o.map(v => _lit(v, ind)).join(', ') + ']';
  if (o && typeof o === 'object') return '{ ' + Object.entries(o).map(([k, v]) => (/^[a-zA-Z_]\w*$/.test(k) ? k : JSON.stringify(k)) + ': ' + _lit(v, ind)).join(', ') + ' }';
  return typeof o === 'number' ? String(+o.toFixed(4)) : JSON.stringify(o);
};
DEV.exportForCode = async function () {
  const { changes, snap } = this.diff();
  const tbl = id => snap.tune[id];
  const edits = 'const LEVEL_EDITS = ' + JSON.stringify(snap.levels, null, 1) + ';';
  const md = [
    '# Gutterbugs tuning export', '', 'Exported ' + new Date().toISOString() + ' from dev mode.',
    'To apply: tell Claude "apply game/exports/tuning-patch.md". Each row maps to one value in the source.',
    'Level edits are also written as a ready-to-use file: game/exports/leveledits.js (replaces game/js/world/leveledits.js\'s LEVEL_EDITS).', '',
    '## Changes to bake into the code', '',
    changes.length ? '| File | Setting | Was | Now |\n|---|---|---|---|\n' + changes.map(c => `| ${c.file} | ${c.key} | ${_lit(c.was)} | ${_lit(c.now)} |`).join('\n') : '_No changes from the shipped values._',
    '', '## Replacement code', '', '```js',
    '// js/player/player.js', 'const PH = ' + _lit(tbl('PH')) + ';', '',
    '// js/core/core.js', 'const CFG = {', Object.keys(CFG).map(k => '  ' + k + ': ' + _lit(tbl('C_' + k))).join(',\n'), '};',
    'const LY = ' + _lit(snap.layers) + ';', '',
    '// js/enemies/enemies.js (numeric fields of EDEF)', ...Object.keys(EDEF).map(k => '// ' + k + ': ' + _lit(tbl('E_' + k))), '',
    '// js/render/sprites.js (HEROES entries)', ...HEROES.map((h, i) => '// ' + h.name + ': ' + _lit(tbl('H' + i))), '',
    '// js/render/atmos.js', `on: ${snap.atm.on}, density: ${snap.atm.density},`, 'SW: ' + _lit(tbl('SW')) + ',', '',
    '// js/world/leveledits.js', edits, '```', '', '## Dev-only settings (not shipped)', '',
    `game speed ${this.timeScale}, anim speed ${this.anim}, stills ${this.stills}, hitboxes ${this.hit}, god ${this.god}, infinite lives ${this.infLives}`,
    '', '## Raw JSON', '', '```json', JSON.stringify({ changes, snapshot: snap }, null, 1), '```', ''].join('\n');
  this.el.querySelector('[data-json]').value = md;
  const where = await this.saveFile('tuning-patch.md', md, 'text/markdown');
  await this.saveFile('tuning.json', JSON.stringify(snap, null, 1), 'application/json');
  await this.saveFile('leveledits.js', "'use strict';\n// exported from dev mode " + new Date().toISOString() + '\n' + edits + '\n', 'text/javascript');
  this.note('Saved ' + where + ' (' + changes.length + ' changes) + leveledits.js');
};

// ---------- level editor ----------
function tiny(c, str, x, y, col) { // small dev label (the game font is 8px minimum)
  c.font = '6px monospace'; c.textBaseline = 'top';
  c.fillStyle = '#000'; c.fillText(str, x + 1, y + 1); c.fillStyle = col; c.fillText(str, x, y);
}
const ED_COL = { spawns: '#ff5a5a', items: '#ffe040', springs: '#60d0ff', checks: '#9effa0', solids: '#d27bff', hazards: '#ff9a3a', drains: '#ffffff' };
const ED_SIZE = { can: [130, 66], matchbox: [50, 36], butt: [35, 8], cap: [30, 14], rock: [26, 16], stick: [90, 5, 40], lolly: [114, 5, 106], leaf: [96, 6, 48] };
DEV.ed = { on: false, sel: null, drag: null, add: '', snap: true, undo: [], mouse: [0, 0] };
DEV.edScene = function () { const S = G.scene; return S instanceof LevelScene ? S : null; };
DEV.edBox = function (k, o) {
  if (k === 'spawns') { const d = EDEF[o.type] || { w: 12, h: 12 }; return { x: o.x - d.w / 2, y: o.y - d.h, w: d.w, h: d.h }; }
  if (k === 'items') return { x: o.x - 6, y: o.y - 6, w: 12, h: 12 };
  if (k === 'springs') return { x: o.x - 9, y: o.y - 10, w: 18, h: 10 };
  if (k === 'checks') return { x: o.x - 6, y: o.y - 44, w: 12, h: 44 };
  if (k === 'drains') return { x: o.x - 75, y: o.y - 104, w: 150, h: 100 };
  return { x: o.x, y: o.y, w: o.w, h: o.h };
};
DEV.edAll = function (L) {
  const out = [];
  for (const k of EDIT_LISTS) for (const o of L[k]) out.push({ k, o, b: this.edBox(k, o) });
  return out.sort((a, b) => a.b.w * a.b.h - b.b.w * b.b.h);
};
DEV.edFind = function (L, key) { for (const k of EDIT_LISTS) for (const o of L[k]) if (o._ek === key) return { k, o }; return null; };
DEV.edE = function (i) { return LEVEL_EDITS[i] || (LEVEL_EDITS[i] = { objs: {}, add: [] }); };
DEV.edPush = function (i) { this.ed.undo.push([i, JSON.stringify(LEVEL_EDITS[i] || null)]); if (this.ed.undo.length > 60) this.ed.undo.shift(); };
DEV.edRecord = function (S, k, o, props) { // store a change to object o (already in the built level)
  const E = this.edE(S.actI); this.edPush(S.actI);
  if (o._ek.startsWith('add:')) { const a = E.add[+o._ek.slice(4)]; if (props.del) E.add[+o._ek.slice(4)] = null; else Object.assign(a.obj, props); }
  else {
    const prev = E.objs[o._ek];
    E.objs[o._ek] = Object.assign(prev || { ox: o._ox !== undefined ? o._ox : o.x, oy: o._oy !== undefined ? o._oy : o.y }, props);
  }
  this.edRebuild();
};
DEV.edSnapY = function (L, k, o, x, y, free) {
  if (free || !this.ed.snap) return y;
  const g = groundAt(L, x + (k === 'solids' || k === 'hazards' ? o.w / 2 : 0));
  if (!(g === g)) return y;
  if (k === 'spawns') return EDEF[o.type] && EDEF[o.type].flying ? y : g;
  if (k === 'springs' || k === 'checks' || k === 'drains') return g;
  if (k === 'hazards') return g - o.h;
  if (k === 'solids' && !o.oneway) return Math.min(groundAt(L, x + 2), g, groundAt(L, x + o.w - 2)) - o.h;
  return y;
};
DEV.edRebuild = function () {
  const S = this.edScene(); if (!S) return;
  const px = S.player.x, cam = Object.assign({}, S.cam), sel = this.ed.sel;
  const n = new LevelScene(S.actI); n.card = 0; n.cam = cam;
  n.player.x = px; const g = groundAt(n.L, px); if (g === g) n.player.y = g;
  setScene(n); this.ed.sel = sel; this.edPanel(); this.save();
};
DEV.edTemplate = function (kind, x, y, L) {
  if (EDEF[kind]) return { list: 'spawns', obj: { type: kind, x, y } };
  if (kind === 'aphid' || kind === 'lady') return { list: 'items', obj: { kind, x, y } };
  if (kind === 'spring') return { list: 'springs', obj: { x, y, pow: 8, t: 0 } };
  if (kind === 'check') return { list: 'checks', obj: { x, y, on: false } };
  if (kind === 'glass') return { list: 'hazards', obj: { kind: 'glass', x, y, w: 40, h: 8 } };
  if (kind === 'drain-box' || kind === 'drain-pvc') return { list: 'drains', obj: { x, y, style: kind.slice(6), seed: (x * 7919) | 0 } };
  const ex = L.solids.find(s => s.kind === kind);
  if (ex) { const o = JSON.parse(JSON.stringify(ex)); delete o._ek; o.x = x; o.y = y; if (o.oy !== undefined) o.oy = y; return { list: 'solids', obj: o }; }
  const [w, h, above] = ED_SIZE[kind] || [30, 20];
  return { list: 'solids', obj: above ? { kind, x, y, w, h, oneway: true, oy: y } : { kind, x, y, w, h } };
};
DEV.edMouse = function (e) {
  const S = this.edScene(), r = cv.getBoundingClientRect();
  const sx = (e.clientX - r.left) / r.width * W, sy = (e.clientY - r.top) / r.height * H;
  return S ? [Math.round(sx + S.cam.x), Math.round(sy + S.cam.y)] : [sx, sy];
};
DEV.edInit = function () {
  cv.addEventListener('mousedown', e => {
    const S = this.edScene(); if (!this.on || !this.ed.on || !S) return;
    e.preventDefault();
    const [mx, my] = this.edMouse(e);
    if (e.button === 2 || e.button === 1) { this.ed.pan = [e.clientX, S.cam.x, e.clientY, S.cam.y]; return; }
    if (this.ed.add) {
      const kind = this.ed.add, t = this.edTemplate(kind, mx, my, S.L);
      t.obj.y = this.edSnapY(S.L, t.list, t.obj, t.obj.x - (t.list === 'solids' || t.list === 'hazards' ? (t.obj.w / 2) | 0 : 0), my, e.shiftKey);
      if (t.list === 'solids' || t.list === 'hazards') t.obj.x = mx - ((t.obj.w / 2) | 0);
      if (t.obj.oy !== undefined) t.obj.oy = t.obj.y;
      const E = this.edE(S.actI); this.edPush(S.actI); E.add.push(t); this.ed.sel = 'add:' + (E.add.length - 1);
      if (!e.ctrlKey) this.ed.add = '';
      this.edRebuild(); return;
    }
    const hit = this.edAll(S.L).find(h => mx >= h.b.x - 2 && mx <= h.b.x + h.b.w + 2 && my >= h.b.y - 2 && my <= h.b.y + h.b.h + 2);
    this.ed.sel = hit ? hit.o._ek : null;
    if (hit) { hit.o._ox = hit.o.x; hit.o._oy = hit.o.y; this.ed.drag = { k: hit.k, o: hit.o, dx: mx - hit.o.x, dy: my - hit.o.y, moved: false }; }
    this.edPanel();
  });
  addEventListener('mousemove', e => {
    if (!this.on || !this.ed.on) return;
    const S = this.edScene(); if (!S) return;
    const [mx, my] = this.ed.mouse = this.edMouse(e);
    if (this.ed.pan) { const p = this.ed.pan, r = cv.getBoundingClientRect(); S.cam.x = clamp(p[1] - (e.clientX - p[0]) / r.width * W, 0, S.L.len - W); S.cam.y = clamp(p[3] - (e.clientY - p[2]) / r.height * H, -400, 0); return; }
    const d = this.ed.drag; if (!d) return;
    const x = Math.round(mx - d.dx);
    d.o.x = x; d.o.y = Math.round(this.edSnapY(S.L, d.k, d.o, x, my - d.dy, e.shiftKey)); d.moved = true;
  });
  addEventListener('mouseup', e => {
    this.ed.pan = null;
    const d = this.ed.drag; this.ed.drag = null;
    const S = this.edScene();
    if (d && d.moved && S) { const p = { x: d.o.x, y: d.o.y }; if (d.o.oy !== undefined) p.oy = d.o.y; d.o.x = d.o._ox; d.o.y = d.o._oy; this.edRecord(S, d.k, d.o, p); }
  });
  cv.addEventListener('contextmenu', e => { if (this.on && this.ed.on) e.preventDefault(); });
  cv.addEventListener('wheel', e => {
    const S = this.edScene(); if (!this.on || !this.ed.on || !S) return; e.preventDefault();
    if (e.shiftKey) S.cam.y = clamp(S.cam.y + e.deltaY * 0.3, -400, 0);
    else S.cam.x = clamp(S.cam.x + (e.deltaY + e.deltaX) * 0.8, 0, S.L.len - W);
  }, { passive: false });
  addEventListener('keydown', e => {
    if (!this.on || !this.ed.on || e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return;
    const S = this.edScene(); if (!S) return;
    const pan = e.shiftKey ? 200 : 40;
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') S.cam.x = clamp(S.cam.x - pan, 0, S.L.len - W);
    else if (e.code === 'ArrowRight' || e.code === 'KeyD') S.cam.x = clamp(S.cam.x + pan, 0, S.L.len - W);
    else if (e.code === 'ArrowUp' || e.code === 'KeyW') S.cam.y = clamp(S.cam.y - 30, -400, 0);
    else if (e.code === 'ArrowDown' || e.code === 'KeyS') S.cam.y = clamp(S.cam.y + 30, -400, 0);
    else if (e.code === 'Delete' || e.code === 'Backspace') this.edDelete();
    else if (e.code === 'Escape') { this.ed.sel = null; this.ed.add = ''; this.edPanel(); }
    else if (e.code === 'KeyZ' && e.ctrlKey) this.edUndo();
    else if (e.code === 'KeyP') this.edPlayHere();
    else return;
    e.preventDefault(); e.stopImmediatePropagation();
  }, true);
};
DEV.edDelete = function () {
  const S = this.edScene(); if (!S || !this.ed.sel) return;
  const f = this.edFind(S.L, this.ed.sel); if (!f) return;
  this.ed.sel = null; this.edRecord(S, f.k, f.o, { del: true });
};
DEV.edUndo = function () {
  const u = this.ed.undo.pop(); if (!u) return;
  const v = JSON.parse(u[1]); if (v) LEVEL_EDITS[u[0]] = v; else delete LEVEL_EDITS[u[0]];
  this.edRebuild();
};
DEV.edPlayHere = function () { // drop the hero at the camera centre and unfreeze
  const S = this.edScene(); if (!S) return;
  const x = S.cam.x + W / 2, g = groundAt(S.L, x);
  S.player.x = x; S.player.y = g === g ? g - 30 : S.cam.y + 60; S.player.vx = S.player.vy = 0; S.player.gsp = 0; S.player.grounded = false;
  this.ed.on = false; this.sync();
};
DEV.edDraw = function (c, noBar) {
  const S = this.edScene(); if (!S) return;
  const cam = S.cam, L = S.L;
  // chunk boundaries
  for (const m of L.chunks || []) { const x = m.x - cam.x; if (x < -60 || x > W) continue; c.globalAlpha = 0.35; R(c, x, 0, 1, H, '#ffffff'); c.globalAlpha = 1; tiny(c, m.name, x + 2, 2, '#ffffff'); }
  for (const h of this.edAll(L)) {
    const b = h.b, x = Math.round(b.x - cam.x), y = Math.round(b.y - cam.y);
    if (x + b.w < 0 || x > W) continue;
    const sel = h.o._ek === this.ed.sel, col = sel ? '#ffffff' : ED_COL[h.k];
    c.strokeStyle = col; c.lineWidth = 1; c.globalAlpha = sel ? 1 : 0.8; c.strokeRect(x + 0.5, y + 0.5, b.w, b.h);
    if (h.o._ek.startsWith('add:')) { c.fillStyle = col; c.globalAlpha = 0.18; c.fillRect(x, y, b.w, b.h); }
    c.globalAlpha = 1;
    if (sel || b.w > 20) tiny(c, h.o.type || h.o.kind || h.k.replace(/s$/, ''), x + 1, y - 7, col);
  }
  if (noBar) return;
  const [mx, my] = this.ed.mouse;
  c.globalAlpha = 0.75; R(c, 0, H - 9, W, 9, '#000'); c.globalAlpha = 1;
  tiny(c, `EDIT ${this.actLabel(S.actI)}  X${mx} Y${my}` + (this.ed.add ? '  CLICK TO ADD ' + this.ed.add.toUpperCase() : '') + '  [P] PLAY HERE', 3, H - 8, '#ffe040');
};
DEV.edPanel = function () { // inspector for the selected object
  const box = this.el && this.el.querySelector('[data-insp]'); if (!box) return;
  const S = this.edScene(), f = S && this.ed.sel ? this.edFind(S.L, this.ed.sel) : null;
  if (!f) { box.innerHTML = '<span style="color:#8a8496">Nothing selected. Click an object.</span>'; }
  else {
    const o = f.o, keys = Object.keys(o).filter(k => !k.startsWith('_') && k !== 'exit' && (typeof o[k] === 'number' || typeof o[k] === 'boolean' || k === 'type' || k === 'kind' || k === 'style'));
    box.innerHTML = `<div style="color:${ED_COL[f.k]}">${f.k} ${o._ek}</div>` + keys.map(k => {
      const v = o[k];
      if (k === 'type') return `<div class=row><span>type</span><select data-ep="type">${Object.keys(EDEF).map(t => `<option ${t === v ? 'selected' : ''}>${t}</option>`).join('')}</select><span></span></div>`;
      if (typeof v === 'boolean') return `<label><input type=checkbox data-ep="${k}" ${v ? 'checked' : ''}>${k}</label>`;
      if (typeof v === 'string') return `<div class=row><span>${k}</span><input data-ep="${k}" value="${v}"><span></span></div>`;
      return `<div class=row><span>${k}</span><input class=num type=number data-ep="${k}" value="${Math.round(v * 100) / 100}"><span></span></div>`;
    }).join('') + B_('edel', 'Delete [Del]');
  }
  this.edSeq();
};
DEV.edSeq = function () { // chunk list for the current act
  const box = this.el && this.el.querySelector('[data-seq]'); if (!box) return;
  const S = this.edScene(); if (!S) { box.innerHTML = '<span style="color:#8a8496">Open an act to edit it.</span>'; return; }
  const A = Object.assign({}, ACTS[S.actI], LEVEL_EDITS[S.actI] && LEVEL_EDITS[S.actI].act);
  box.innerHTML = `<div class=row><span>name</span><input data-ea="name" value="${A.name}"><span></span></div>` +
    `<div class=row><span>seed</span><input class=num type=number data-ea="seed" value="${A.seed}"><span></span></div>` +
    `<div class=row><span>difficulty</span><input class=num type=number min=1 max=4 data-ea="d" value="${A.d}"><span></span></div>` +
    A.seq.map((s, i) => `<div class=seq><span>${i + 1}. ${s}</span>${B_('sq:up:' + i, '↑')}${B_('sq:dn:' + i, '↓')}${B_('sq:rm:' + i, '✕')}${B_('sq:go:' + i, 'go')}</div>`).join('') +
    `<div><select data-sel="chunk">${this.chunkNames().map(n => `<option>${n}</option>`).join('')}</select>${B_('sq:add', 'Insert before end')}</div>` +
    B_('sq:reset', 'Reset this act') + `<div style="color:#8a8496">Changing chunks or seed regenerates the act; object edits that no longer match are dropped.</div>`;
};
DEV.chunkNames = function () {
  const n = []; for (const k in CHUNKS) { if (k === 'drain') n.push('drain:box', 'drain:pvc'); else n.push(k); } return n;
};
DEV.edActSet = function (patch) {
  const S = this.edScene(); if (!S) return;
  const E = this.edE(S.actI); this.edPush(S.actI);
  const A = Object.assign({ seq: ACTS[S.actI].seq.slice(), seed: ACTS[S.actI].seed, d: ACTS[S.actI].d, name: ACTS[S.actI].name }, E.act);
  E.act = Object.assign(A, patch);
  this.edRebuild();
};
// Full act as one long PNG (with or without editor markers) - for planning on paper / Procreate
DEV.mapPNG = async function (withMarks) {
  const S = this.edScene(); if (!S) { this.note('Open an act first'); return; }
  const L = S.L, cam0 = Object.assign({}, S.cam), top = 0, hh = H;
  const out = document.createElement('canvas'); out.width = L.len; out.height = hh;
  const oc = out.getContext('2d'); oc.imageSmoothingEnabled = false;
  const tile = document.createElement('canvas'); tile.width = W; tile.height = H; const tc = tile.getContext('2d'); tc.imageSmoothingEnabled = false;
  const hid = { player: S.player.x }; S.player.x = -9999; G.noHUD = true; const atm = ATM.on; ATM.on = false;
  for (let ty = top; ty < hh + top; ty += H) for (let x = 0; x < L.len; x += W) {
    S.cam.x = Math.min(x, L.len - W); S.cam.y = Math.min(ty, 0); S.draw(tc);
    if (withMarks) { const ed = this.ed.on; this.ed.on = true; this.edDraw(tc, true); this.ed.on = ed; }
    oc.drawImage(tile, S.cam.x, S.cam.y - top);
  }
  S.player.x = hid.player; G.noHUD = false; ATM.on = atm; S.cam = cam0;
  const name = `map-z${L.zone}-act${L.act}${withMarks ? '-marked' : ''}.png`;
  const where = await this.saveFile(name, out.toDataURL('image/png'));
  this.note('Saved ' + where + ' (' + L.len + 'x' + hh + ')');
  return where;
};

// ---------- panel wiring ----------
DEV.editorHTML = function () {
  const kinds = Object.keys(EDEF).concat(['aphid', 'lady', 'spring', 'check', 'glass', 'drain-box', 'drain-pvc'], Object.keys(ED_SIZE));
  return `<details open><summary>Level editor</summary>` + `<label><input type=checkbox data-c="ed.on">Edit mode (freezes the act)</label>` +
    `<label><input type=checkbox data-c="ed.snap">Snap to ground (hold Shift to place freely)</label>` +
    `<div>Add <select data-sel="eadd"><option value="">(pick, then click the level)</option>${kinds.map(k => `<option>${k}</option>`).join('')}</select></div>` +
    B_('eundo', 'Undo [Ctrl+Z]') + B_('eplay', 'Play from here [P]') + B_('map', 'Export map PNG') + B_('mapm', 'Map + markers') +
    `<div style="color:#8a8496">Click select · drag move · right-drag / wheel / arrows pan · Del delete · Ctrl+click keeps adding</div>` +
    `<details open><summary>Selected</summary><div data-insp></div></details><details><summary>Act layout (chunks)</summary><div data-seq></div></details></details>`;
};
(function wire() {
  const get0 = DEV.get, set0 = DEV.set, input0 = DEV.input, button0 = DEV.button, draw0 = DEV.draw, should0 = DEV.shouldUpdate, build0 = DEV.build, sync0 = DEV.syncVals, init0 = DEV.init;
  DEV.get = function (p) {
    if (p.startsWith('T:')) { const [id, k] = p.slice(2).split('.'); return this.table(id).obj[k]; }
    if (p.startsWith('ed.')) return this.ed[p.slice(3)];
    return get0.call(this, p);
  };
  DEV.set = function (p, v) {
    if (p.startsWith('T:')) { const [id, k] = p.slice(2).split('.'); this.table(id).obj[k] = v; if (id === 'C_audio') AU.applyVol(); return; }
    if (p.startsWith('ed.')) { this.ed[p.slice(3)] = v; if (p === 'ed.on') { this.ed.add = ''; this.edPanel(); } return; }
    set0.call(this, p, v);
  };
  DEV.input = function (t) {
    const S = this.edScene();
    if (t.dataset.n) { if (t.value !== '' && isFinite(+t.value)) { this.set(t.dataset.n, +t.value); this.syncVals(); } return; }
    if (t.dataset.sel === 'eadd') { this.ed.add = t.value; return; }
    if (t.dataset.sel === 'chunk') return;
    if (t.dataset.ep || t.dataset.ea) { // inspector + act fields commit on change only
      if (!S || !window.event || window.event.type !== 'change') return;
      const v = t.type === 'checkbox' ? t.checked : t.type === 'number' ? +t.value : t.value;
      if (t.dataset.ea) { this.edActSet({ [t.dataset.ea]: v }); return; }
      const f = this.edFind(S.L, this.ed.sel); if (f) this.edRecord(S, f.k, f.o, { [t.dataset.ep]: v });
      return;
    }
    input0.call(this, t);
  };
  DEV.button = function (b) {
    const S = this.edScene(), p = b.split(':');
    if (p[0] === 'treset') { const t = this.table(p[1]); Object.assign(t.obj, this.defaults.tune[t.id]); AU.applyVol(); }
    else if (b === 'edel') this.edDelete();
    else if (b === 'eundo') this.edUndo();
    else if (b === 'eplay') this.edPlayHere();
    else if (b === 'map') this.mapPNG(false);
    else if (b === 'mapm') this.mapPNG(true);
    else if (p[0] === 'sq' && S) {
      const A = Object.assign({}, ACTS[S.actI], LEVEL_EDITS[S.actI] && LEVEL_EDITS[S.actI].act), seq = A.seq.slice(), i = +p[2];
      if (p[1] === 'up' && i > 0) [seq[i - 1], seq[i]] = [seq[i], seq[i - 1]];
      else if (p[1] === 'dn' && i < seq.length - 1) [seq[i + 1], seq[i]] = [seq[i], seq[i + 1]];
      else if (p[1] === 'rm') seq.splice(i, 1);
      else if (p[1] === 'add') seq.splice(Math.max(1, seq.length - 1), 0, this.el.querySelector('[data-sel=chunk]').value);
      else if (p[1] === 'go') { const m = S.L.chunks[i]; if (m) S.cam.x = clamp(m.x - 20, 0, S.L.len - W); return; }
      else if (p[1] === 'reset') { this.edPush(S.actI); delete LEVEL_EDITS[S.actI]; this.edRebuild(); return; }
      if (p[1] !== 'go') this.edActSet({ seq });
      return;
    }
    else { button0.call(this, b); if (p[0] === 'act' || p[0] === 'boss') this.edPanel(); return; }
    this.sync();
  };
  DEV.shouldUpdate = function () { if (this.on && this.ed.on && this.edScene()) return false; return should0.call(this); };
  DEV.draw = function (c) { draw0.call(this, c); if (this.on && this.ed.on) this.edDraw(c); };
  DEV.syncVals = function () {
    sync0.call(this);
    const d = this.defaults && this.defaults.tune;
    for (const n of this.el.querySelectorAll('[data-n]')) {
      const v = this.get(n.dataset.n); if (document.activeElement !== n) n.value = Math.round(v * 10000) / 10000;
      const [id, k] = n.dataset.n.slice(2).split('.'); n.classList.toggle('chg', !!d && d[id] && d[id][k] !== v);
    }
  };
  DEV.build = function () {
    build0.call(this);
    const st = document.createElement('style');
    st.textContent = `#dev .num{width:52px;background:#0a0810;color:#ffe040;border:1px solid #5a4a7a;font:10px monospace}#dev .num.chg{background:#5a2e8a}#dev .row input:not([type=range]):not(.num){width:100%;background:#0a0810;color:#fff;border:1px solid #5a4a7a;font:10px monospace}#dev .seq{display:flex;align-items:center;gap:2px}#dev .seq span{flex:1}#dev .seq button{padding:0 4px}#dev details details{margin-left:8px}`;
    document.head.appendChild(st);
    this.edPanel();
  };
  DEV.init = function () { this.edInit(); init0.call(this); };
})();
