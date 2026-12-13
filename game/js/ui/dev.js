'use strict';
// ===== DEV MODE: a small in-game engine panel =====
// Toggle with ` (backquote) or open the page with ?dev
// Jump to any scene, tune physics live, change game/animation speed, freeze and step frames,
// toggle render layers, view hitboxes, fly the camera (noclip), inspect any sprite clip,
// and save/load the whole setup as JSON.
const DEV = {
  on: false, timeScale: 1, paused: false, stepN: 0, anim: 1, stills: false,
  hit: false, god: false, infLives: false, noclip: false, stats: true,
  viewer: { on: false, hero: 0, clip: 'walk', fps: 10, zoom: 4, f: 0, play: true, enemy: '' },
  defaults: null, el: null, fps: 0, _fpsT: 0, _fpsN: 0,

  init() {
    this.defaults = this.snapshot();
    const saved = localStorage.getItem('gb-dev');
    if (saved) try { this.apply(JSON.parse(saved)); } catch (e) { }
    addEventListener('keydown', e => {
      if (e.code === 'Backquote') { this.toggle(); e.preventDefault(); }
      if (!this.on) return;
      if (e.code === 'F6') { this.paused = !this.paused; this.sync(); e.preventDefault(); }
      if (e.code === 'F7') { this.stepN++; e.preventDefault(); }
    });
    if (/[?&]dev/.test(location.search)) this.toggle();
  },
  toggle() { this.on = !this.on; if (!this.el) this.build(); this.el.style.display = this.on ? 'block' : 'none'; },
  // ---- settings snapshot (physics, heroes, toggles) ----
  snapshot() {
    return {
      PH: Object.assign({}, PH),
      heroes: HEROES.map(h => ({ top: h.top, jump: h.jump })),
      layers: Object.assign({}, LY),
      atm: { on: ATM.on, density: ATM.density, SW: Object.assign({}, ATM.SW) },
      dev: { timeScale: this.timeScale, anim: this.anim, hit: this.hit, god: this.god, infLives: this.infLives }
    };
  },
  apply(o) {
    if (o.PH) Object.assign(PH, o.PH);
    if (o.heroes) o.heroes.forEach((h, i) => { if (HEROES[i]) Object.assign(HEROES[i], h); });
    if (o.layers) Object.assign(LY, o.layers);
    if (o.atm) { ATM.on = o.atm.on; if (o.atm.density !== ATM.density) { ATM.density = o.atm.density; ATM.swarms = []; } Object.assign(ATM.SW, o.atm.SW || {}); }
    if (o.dev) Object.assign(this, o.dev);
  },
  save() { localStorage.setItem('gb-dev', JSON.stringify(this.snapshot())); },

  // ---- per-frame hooks (called from main loop) ----
  scaleDt(ms) { return this.on ? ms * this.timeScale : ms; },
  shouldUpdate() {
    if (!this.on || !this.paused) return true;
    if (this.stepN > 0) { this.stepN--; return true; }
    return false;
  },
  afterUpdate() {
    if (!this.on) return;
    if (this.infLives) G.lives = Math.max(G.lives, 3);
  },
  draw(c) {
    const now = performance.now(); this._fpsN++;
    if (now - this._fpsT > 500) { this.fps = Math.round(this._fpsN * 1000 / (now - this._fpsT)); this._fpsN = 0; this._fpsT = now; }
    if (!this.on) return;
    const S = G.scene;
    if (this.hit && S instanceof LevelScene) this.drawHitboxes(c, S);
    if (this.viewer.on) this.drawViewer(c);
    if (this.stats) {
      const p = S.player, lines = [this.fps + 'FPS x' + this.timeScale + (this.paused ? ' PAUSED' : ''), S.constructor.name];
      if (p && p.x !== undefined) lines.push('X' + (p.x | 0) + ' Y' + (p.y | 0), 'VX' + (p.vx || 0).toFixed(1) + ' VY' + (p.vy || 0).toFixed(1), (p.anim || '') + (p.trans ? '>' + p.trans.clip : ''));
      const y0 = H - (this.ed.on ? 12 : 3) - lines.length * 7;
      c.globalAlpha = 0.6; R(c, W - 84, y0 - 2, 82, lines.length * 7 + 3, '#000'); c.globalAlpha = 1;
      lines.forEach((l, i) => tiny(c, l, W - 82, y0 + i * 7, '#9effa0'));
    }
    this.refreshInputs();
  },
  drawHitboxes(c, S) {
    const cam = { x: Math.round(S.cam.x), y: Math.round(S.cam.y) };
    c.lineWidth = 1;
    const box = (x, y, w, h, col) => { c.strokeStyle = col; c.strokeRect(Math.round(x - cam.x) + 0.5, Math.round(y - cam.y) + 0.5, w, h); };
    for (const s of S.L.solids) if (!s.gone) box(s.x, s.y, s.w, s.h, s.oneway ? '#40c0ff' : '#ffffff');
    for (const e of S.enemies) if (!e.dead) { const d = EDEF[e.type] || { w: 12, h: 10 }; box(e.x - d.w / 2, e.y - d.h, d.w, d.h, '#ff4040'); }
    const b = S.player.box(); box(b.x, b.y, b.w, b.h, '#40ff60');
    for (const it of S.items) if (!it.got) box(it.x - 5, it.y - 9, 10, 10, '#ffe040');
    for (const d of S.L.drains) box(d.x - (d.style === 'box' ? 40 : 28), d.y - 30, (d.style === 'box' ? 80 : 56), 30, '#d27bff');
  },
  drawViewer(c) {
    const v = this.viewer;
    let frames;
    if (v.enemy) frames = SPR.en[v.enemy];
    else { const set = SPR.hero[v.hero]; frames = set[v.clip] || set.idle; }
    if (v.play) { v.acc = (v.acc || 0) + v.fps / 60; while (v.acc >= 1) { v.acc--; v.f++; } }
    const n = frames.length, img = frames[((v.f % n) + n) % n];
    const z = v.zoom, w = img.width * z, h = img.height * z;
    c.globalAlpha = 0.85; R(c, 0, 0, W, H, '#1a1622'); c.globalAlpha = 1;
    for (let y = 0; y < H; y += 8) for (let x = (y / 8 % 2) * 8; x < W; x += 16) R(c, x, y, 8, 8, '#221d2c');
    R(c, 0, Math.round(H / 2 + h / 2 - 3 * z), W, 1, '#4a4060');
    c.imageSmoothingEnabled = false; c.drawImage(img, Math.round(W / 2 - w / 2), Math.round(H / 2 - h / 2), w, h);
    text(c, (v.enemy || HEROES[v.hero].name + ' ' + v.clip) + '  ' + ((v.f % n + n) % n + 1) + '/' + n + '  ' + v.fps + 'FPS', 6, 6, '#ffffff', 8, 'l');
    // filmstrip
    const sw = Math.min(40, (W - 8) / n);
    frames.forEach((im, i) => { const s = Math.min(sw / im.width, 1); c.drawImage(im, 4 + i * sw, H - 4 - im.height * s, im.width * s, im.height * s); if (i === (v.f % n + n) % n) R(c, 4 + i * sw, H - 2, sw - 1, 1, '#ffe040'); });
  },

  // ---- scene jumps ----
  go(what, arg) {
    AU.unlock();
    const hero = G.hero === undefined ? 0 : G.hero;
    const fresh = () => { if (G.lives === undefined || G.scene instanceof BootScene || G.scene instanceof TitleScene) newGame(hero); };
    if (what === 'act') { fresh(); const lv = new LevelScene(arg); setScene(lv); lv.card = 0; }
    else if (what === 'boss') { fresh(); const lv = new LevelScene(2); setScene(lv); lv.card = 0; this.warp(lv.L.len - 760); }
    else if (what === 'drain') { fresh(); const lv = G.scene instanceof LevelScene ? G.scene : new LevelScene(0); setScene(new DrainScene(lv, lv.L.drains[arg || 0])); }
    else if (what === 'tally') { fresh(); const lv = G.scene instanceof LevelScene ? G.scene : new LevelScene(0); setScene(new TallyScene(lv)); }
    else if (what === 'clear') { fresh(); const lv = new LevelScene(2); setScene(new ZoneClearScene(lv)); }
    else if (what === 'title') setScene(new TitleScene());
    else if (what === 'select') setScene(new SelectScene());
    else if (what === 'over') setScene(new GameOverScene());
    this.sync();
  },
  warp(x) {
    const S = G.scene; if (!(S instanceof LevelScene)) return;
    const p = S.player, L = S.L; let gx = clamp(x, 20, L.len - 20);
    while (!(groundAt(L, gx) === groundAt(L, gx)) && gx < L.len - 20) gx += 8;
    p.x = gx; p.y = groundAt(L, gx) - 40; p.vx = p.vy = p.gsp = 0; p.grounded = false; p.dead = false;
    S.cam.x = clamp(gx - W / 2, 0, L.len - W);
  },
  setHero(i) {
    G.hero = i; const S = G.scene;
    if (S instanceof LevelScene) { const p = S.player, n = new Player(i, p.x, p.y); n.face = p.face; S.player = n; }
    this.sync();
  },
  noclipStep(p) {
    const sp = Input.held.attack ? 9 : 3;
    if (Input.down('left')) p.x -= sp; if (Input.down('right')) p.x += sp;
    if (Input.down('up')) p.y -= sp; if (Input.down('down')) p.y += sp;
    p.vx = p.vy = p.gsp = 0; p.grounded = false; p.anim = 'air'; p.trans = null;
  },

  // ---- exports (saved to game/exports/ by tools/server.py; falls back to a browser download) ----
  async saveFile(name, data, type) {
    try {
      const r = await fetch('/save?name=' + encodeURIComponent(name), { method: 'POST', body: data });
      if (r.ok) return 'exports/' + name;
    } catch (e) { }
    const a = document.createElement('a');
    a.href = typeof data === 'string' && data.startsWith('data:') ? data : URL.createObjectURL(new Blob([data], { type: type || 'text/plain' }));
    a.download = name; a.click();
    return 'Downloads/' + name;
  },
  diff() {
    const d = this.defaults, n = this.snapshot(), out = [];
    const add = (file, key, was, now) => { if (JSON.stringify(was) !== JSON.stringify(now)) out.push({ file, key, was, now }); };
    for (const k in n.PH) add('js/player/player.js', 'PH.' + k, d.PH[k], n.PH[k]);
    n.heroes.forEach((h, i) => { for (const k in h) add('js/render/sprites.js', 'HEROES[' + i + '].' + k + ' (' + HEROES[i].name + ')', d.heroes[i][k], h[k]); });
    for (const k in n.layers) add('js/core/core.js', 'LY.' + k, d.layers[k], n.layers[k]);
    add('js/render/atmos.js', 'ATM.on', d.atm.on, n.atm.on); add('js/render/atmos.js', 'ATM.density', d.atm.density, n.atm.density);
    for (const k in n.atm.SW) add('js/render/atmos.js', 'ATM.SW.' + k, d.atm.SW[k], n.atm.SW[k]);
    return { changes: out, snap: n };
  },
  async exportForCode() {
    const { changes, snap } = this.diff(), r6 = v => typeof v === 'number' ? +v.toFixed(4) : v;
    const lit = o => '{ ' + Object.entries(o).map(([k, v]) => k + ': ' + JSON.stringify(r6(v))).join(', ') + ' }';
    const md = [
      '# Gutterbugs tuning export', '', 'Exported ' + new Date().toISOString() + ' from dev mode.',
      'To apply: tell Claude "apply game/exports/tuning-patch.md". Each row maps to one value in the source.', '',
      '## Changes to bake into the code', '',
      changes.length ? '| File | Setting | Was | Now |\n|---|---|---|---|\n' + changes.map(c => `| ${c.file} | ${c.key} | ${JSON.stringify(r6(c.was))} | ${JSON.stringify(r6(c.now))} |`).join('\n') : '_No changes from the shipped values._',
      '', '## Replacement code', '', '```js',
      '// js/player/player.js', 'const PH = ' + lit(snap.PH) + ';', '',
      '// js/render/sprites.js (HEROES entries)', ...snap.heroes.map((h, i) => `// ${HEROES[i].name}: top: ${r6(h.top)}, jump: ${r6(h.jump)}`), '',
      '// js/core/core.js', 'const LY = ' + lit(snap.layers) + ';', '',
      '// js/render/atmos.js', `on: ${snap.atm.on}, density: ${r6(snap.atm.density)},`, 'SW: ' + lit(snap.atm.SW) + ',',
      '```', '', '## Dev-only settings (not shipped)', '',
      `game speed ${this.timeScale}, anim speed ${this.anim}, stills ${this.stills}, hitboxes ${this.hit}, god ${this.god}, infinite lives ${this.infLives}`,
      '', '## Raw JSON', '', '```json', JSON.stringify({ changes, snapshot: snap }, null, 1), '```', ''].join('\n');
    this.el.querySelector('[data-json]').value = md;
    const where = await this.saveFile('tuning-patch.md', md, 'text/markdown');
    await this.saveFile('tuning.json', JSON.stringify(snap, null, 1), 'application/json');
    this.note('Saved ' + where + ' (' + changes.length + ' changes)');
  },
  // sprite sheets for drawing apps: one per hero + one for enemies/items.
  // Each: clean transparent PNG at 1x and 4x (nearest-neighbour), a labelled 4x guide, and a JSON frame map.
  async spriteSheets() {
    const CW = 64, CH = 44, Z = 4, LBL = 96;
    const sheets = HEROES.map((h, i) => {
      const set = SPR.hero[i], seen = new Set(), rows = [];
      for (const k in set) { const v = set[k]; if (!Array.isArray(v) || seen.has(v)) continue; seen.add(v); rows.push([k, v]); }
      const rear = SPR.rear[i]; const rs = new Set();
      for (const k in rear) { const v = rear[k]; if (rs.has(v)) continue; rs.add(v); rows.push(['rear-' + k, v]); }
      return { name: h.id, rows };
    });
    const misc = [];
    for (const k in SPR.en) misc.push([k, Array.from(SPR.en[k])]);
    for (const k in SPR.front) misc.push(['drain-' + k, SPR.front[k]]);
    misc.push(['aphid', [].concat(...SPR.aphidL)], ['ladybeetle', SPR.lady]);
    sheets.push({ name: 'enemies-items', rows: misc });
    const saved = [];
    for (const sh of sheets) {
      const cols = Math.max(...sh.rows.map(r => r[1].length)), map = { cell: [CW, CH], clips: {} };
      const mk = (z, guide) => {
        const cv = document.createElement('canvas'); cv.width = (guide ? LBL : 0) + cols * CW * z; cv.height = sh.rows.length * CH * z;
        const c = cv.getContext('2d'); c.imageSmoothingEnabled = false;
        if (guide) { c.fillStyle = '#26212e'; c.fillRect(0, 0, cv.width, cv.height); }
        sh.rows.forEach(([nm, frames], r) => {
          frames.forEach((img, f) => {
            const x = (guide ? LBL : 0) + f * CW * z, y = r * CH * z;
            if (guide) { c.fillStyle = (r + f) % 2 ? '#3a3346' : '#332d3e'; c.fillRect(x, y, CW * z, CH * z); }
            c.drawImage(img, x + Math.floor((CW - img.width) / 2) * z, y + (CH - img.height - 2) * z, img.width * z, img.height * z);
            if (!guide && z === 1) map.clips[nm] = { row: r, frames: frames.length };
          });
          if (guide) { c.fillStyle = '#ffe040'; c.font = '14px monospace'; c.fillText(nm + ' (' + frames.length + ')', 6, r * CH * z + 20); }
        });
        return cv.toDataURL('image/png');
      };
      saved.push(await this.saveFile(`sheet-${sh.name}-1x.png`, mk(1, false)));
      saved.push(await this.saveFile(`sheet-${sh.name}-4x.png`, mk(Z, false)));
      saved.push(await this.saveFile(`sheet-${sh.name}-guide-4x.png`, mk(Z, true)));
      saved.push(await this.saveFile(`sheet-${sh.name}.json`, JSON.stringify(map, null, 1)));
    }
    this.note('Saved ' + saved.length + ' files to ' + saved[0].split('/')[0] + '/');
    return saved;
  },
  note(msg) { const n = this.el && this.el.querySelector('[data-note]'); if (n) n.textContent = msg; },

  // ---- DOM panel ----
  build() {
    const css = `#dev{position:fixed;top:0;right:0;width:300px;max-height:100vh;overflow:auto;background:rgba(14,10,20,.93);color:#d8d4e4;font:11px/1.35 monospace;z-index:9;border-left:2px solid #d27bff;padding:6px 8px;box-sizing:border-box}
#dev h1{font:bold 12px monospace;color:#ffe040;margin:2px 0 6px}#dev summary{cursor:pointer;color:#9effa0;margin:4px 0}
#dev button{background:#2a2238;color:#fff;border:1px solid #5a4a7a;font:11px monospace;margin:1px;padding:2px 5px;cursor:pointer}#dev button:hover{background:#3a2e52}
#dev button.on{background:#5a2e8a;border-color:#d27bff}#dev label{display:flex;align-items:center;gap:4px;margin:1px 0}
#dev .row{display:grid;grid-template-columns:78px 1fr 44px;align-items:center;gap:4px}#dev input[type=range]{width:100%}
#dev .val{color:#ffe040;text-align:right}#dev textarea{width:100%;height:70px;background:#0a0810;color:#9effa0;font:10px monospace}
#dev .keys span{display:inline-block;border:1px solid #5a4a7a;padding:0 4px;margin:1px;border-radius:2px}#dev .keys span.hot{background:#ffe040;color:#000}
#dev select{background:#2a2238;color:#fff;border:1px solid #5a4a7a;font:11px monospace}`;
    const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    const el = this.el = document.createElement('div'); el.id = 'dev'; document.body.appendChild(el);
    const H_ = (t, open, body) => `<details ${open ? 'open' : ''}><summary>${t}</summary>${body}</details>`;
    const B = (id, label) => `<button data-b="${id}">${label}</button>`;
    const sl = (id, label, min, max, step) => `<div class="row"><span>${label}</span><input type=range data-s="${id}" min=${min} max=${max} step=${step}><span class=val data-v="${id}"></span></div>`;
    const ck = (id, label) => `<label><input type=checkbox data-c="${id}">${label}</label>`;
    el.innerHTML = `<h1>GUTTERBUGS DEV  <span style="color:#8a8496">[\`] hide</span></h1>` +
      H_('Scenes', true, ACTS.map((A, i) => B('act:' + i, 'Z' + (A.zone || 1) + ' Act ' + A.act)).join('') + B('boss', 'Boss') + B('drain:0', 'Drain') + B('tally', 'Tally') + B('clear', 'Zone clear') + B('title', 'Title') + B('select', 'Select') + B('over', 'Game over') +
        `<div>Hero: ${HEROES.map((h, i) => B('hero:' + i, h.name)).join('')}</div>` + `<div class="row"><span>Warp X</span><input type=range data-s="warp" min=0 max=10000 step=10><span class=val data-v="warp"></span></div>`) +
      H_('Time', true, sl('timeScale', 'Game speed', 0.1, 3, 0.05) + sl('anim', 'Anim speed', 0, 3, 0.05) + B('pause', 'Pause [F6]') + B('step', 'Step [F7]') + B('step10', '+10') + ck('stills', 'Stills (freeze anims)')) +
      this.editorHTML() + this.tuneHTML() +
      H_('Graphics', false, Object.keys(LY).map(k => ck('LY.' + k, k)).join('') + ck('hit', 'Hitboxes') + ck('stats', 'Stats overlay') +
        sl('atm.density', 'Atmos amt', 0, 3, 0.25) + sl('SW.sig', 'Gnat jitter', 0, 900, 10) + sl('SW.kx', 'Gnat spring', 1, 40, 0.5) + sl('SW.vmax', 'Gnat speed', 10, 250, 5)) +
      H_('Cheats', false, ck('god', 'Invincible') + ck('infLives', 'Infinite lives') + ck('noclip', 'Noclip fly (hold attack = fast)') + B('aph', '+50 aphids') + B('pow', 'Power +1') + B('kill', 'Kill enemies')) +
      H_('Sprite viewer', false, ck('viewer.on', 'Show viewer') + `<div>Hero <select data-sel="vhero">${HEROES.map((h, i) => `<option value=${i}>${h.name}</option>`).join('')}</select> Clip <select data-sel="vclip"></select></div>` +
        `<div>Enemy <select data-sel="venemy"><option value="">(hero)</option>${Object.keys(EDEF).map(k => `<option>${k}</option>`).join('')}</select></div>` +
        sl('viewer.fps', 'Frame rate', 0, 30, 1) + sl('viewer.zoom', 'Zoom', 1, 8, 1) + B('vprev', '< frame') + B('vplay', 'Play/stop') + B('vnext', 'frame >')) +
      H_('Controls', true, `<div class=keys data-keys></div><div style="color:#8a8496">Move: arrows/WASD · Jump: Z/Space/K · Attack: X/J/C · Drain: Up · Roll: Down · Pause: Enter</div>`) +
      H_('Save / export', true, B('code', 'Export for code') + B('sheets', 'Sprite sheets') + `<div data-note style="color:#ffe040"></div>` + B('save', 'Save') + B('export', 'Export JSON') + B('import', 'Import JSON') + B('reset', 'Reset all') + `<textarea data-json></textarea>`);
    el.addEventListener('keydown', e => e.stopPropagation());
    el.addEventListener('click', e => { const b = e.target.dataset.b; if (b) this.button(b); });
    el.addEventListener('input', e => this.input(e.target));
    el.addEventListener('change', e => this.input(e.target));
    this.sync();
  },
  get(path) {
    if (path === 'warp') { const S = G.scene; return S instanceof LevelScene ? Math.round(S.player.x) : 0; }
    const [a, b] = path.split('.');
    if (a === 'PH') return PH[b]; if (a === 'LY') return LY[b]; if (a === 'SW') return ATM.SW[b];
    if (a === 'atm') return ATM[b]; if (a === 'viewer') return this.viewer[b];
    if (/^H\d$/.test(a)) return HEROES[+a[1]][b];
    return this[a];
  },
  set(path, v) {
    if (path === 'warp') { this.warp(v); return; }
    const [a, b] = path.split('.');
    if (a === 'PH') PH[b] = v; else if (a === 'LY') LY[b] = v; else if (a === 'SW') ATM.SW[b] = v;
    else if (a === 'atm') { ATM[b] = v; if (b === 'density') ATM.swarms = []; }
    else if (a === 'viewer') this.viewer[b] = v;
    else if (/^H\d$/.test(a)) HEROES[+a[1]][b] = v;
    else this[a] = v;
  },
  input(t) {
    if (t.dataset.s) { this.set(t.dataset.s, +t.value); this.syncVals(); }
    else if (t.dataset.c) this.set(t.dataset.c, t.checked);
    else if (t.dataset.sel === 'vhero') { this.viewer.hero = +t.value; this.viewer.enemy = ''; this.syncClips(); }
    else if (t.dataset.sel === 'vclip') this.viewer.clip = t.value;
    else if (t.dataset.sel === 'venemy') this.viewer.enemy = t.value;
    if (t.dataset.c === 'viewer.on' || t.dataset.sel) this.viewer.f = 0;
  },
  button(b) {
    const [k, a] = b.split(':'), S = G.scene, v = this.viewer;
    if (['act', 'boss', 'drain', 'tally', 'clear', 'title', 'select', 'over'].includes(k)) this.go(k, a === undefined ? undefined : +a);
    else if (k === 'hero') this.setHero(+a);
    else if (k === 'pause') this.paused = !this.paused;
    else if (k === 'step') { this.paused = true; this.stepN++; }
    else if (k === 'step10') { this.paused = true; this.stepN += 10; }
    else if (k === 'aph') addAphids(50);
    else if (k === 'pow') G.power = Math.min(3, (G.power || 0) + 1);
    else if (k === 'kill' && S.enemies) S.enemies.forEach(e => { if (!e.dead) e.hit(99, S); });
    else if (k === 'vprev') { v.play = false; v.f--; } else if (k === 'vnext') { v.play = false; v.f++; } else if (k === 'vplay') v.play = !v.play;
    else if (k === 'code') this.exportForCode();
    else if (k === 'sheets') { this.note('Building sheets...'); this.spriteSheets(); }
    else if (k === 'save') this.save();
    else if (k === 'export') this.el.querySelector('[data-json]').value = JSON.stringify(this.snapshot(), null, 1);
    else if (k === 'import') { try { this.apply(JSON.parse(this.el.querySelector('[data-json]').value)); } catch (e) { alert('Bad JSON'); } }
    else if (k === 'reset') { localStorage.removeItem('gb-dev'); this.apply(JSON.parse(JSON.stringify(this.defaults))); }
    this.sync();
  },
  syncClips() {
    const sel = this.el.querySelector('[data-sel=vclip]'), set = SPR.hero[this.viewer.hero];
    sel.innerHTML = Object.keys(set).filter(k => Array.isArray(set[k])).map(k => `<option ${k === this.viewer.clip ? 'selected' : ''}>${k}</option>`).join('');
  },
  syncVals() {
    for (const s of this.el.querySelectorAll('[data-s]')) { const v = this.get(s.dataset.s); if (document.activeElement !== s) s.value = v; const o = this.el.querySelector(`[data-v="${s.dataset.s}"]`); if (o) o.textContent = (+v).toFixed(Math.abs(v) >= 10 ? 0 : Math.abs(v) < 1 ? 3 : 2); }
    const S = G.scene, w = this.el.querySelector('[data-s=warp]'); if (w && S instanceof LevelScene) w.max = S.L.len;
  },
  sync() {
    if (!this.el) return;
    for (const c of this.el.querySelectorAll('[data-c]')) c.checked = !!this.get(c.dataset.c);
    for (const b of this.el.querySelectorAll('[data-b]')) {
      const id = b.dataset.b; b.classList.toggle('on', (id === 'pause' && this.paused) || (id === 'hero:' + G.hero));
    }
    this.syncClips(); this.syncVals();
  },
  refreshInputs() {
    if (!this.el || (this._ri = (this._ri || 0) + 1) % 6) return;
    const box = this.el.querySelector('[data-keys]'); if (!box) return;
    const acts = ['left', 'right', 'up', 'down', 'jump', 'attack', 'start'];
    box.innerHTML = acts.map(a => `<span class="${Input.held[a] ? 'hot' : ''}">${a}</span>`).join('');
    if ((this._ri % 30) === 0) this.syncVals();
  }
};
