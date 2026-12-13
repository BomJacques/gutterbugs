'use strict';
// ===== Level edits made in the dev-mode level editor =====
// Applied on top of the generated act in buildAct(). Export from dev mode ("Export for code")
// writes a new copy of this file to game/exports/leveledits.js.
// Per act index: act: overrides for ACTS[i] (seq, seed, d, name), objs: moved/changed/deleted
// generated objects keyed "list:index" (ox/oy guard against stale edits), add: new objects.
const LEVEL_EDITS = {};

const EDIT_LISTS = ['spawns', 'items', 'springs', 'checks', 'solids', 'hazards', 'drains'];
function applyLevelEdits(L, i) {
  const E = LEVEL_EDITS[i];
  for (const k of EDIT_LISTS) L[k].forEach((o, j) => { o._ek = k + ':' + j; });
  if (!E) return L;
  const gone = new Set();
  for (const key in E.objs || {}) {
    const [k, j] = key.split(':'), o = L[k] && L[k][+j], ch = E.objs[key];
    if (!o || Math.abs(o.x - ch.ox) > 1 || Math.abs(o.y - ch.oy) > 1) continue; // stale: the act was rebuilt differently
    if (ch.del) gone.add(o); else for (const p in ch) if (p !== 'ox' && p !== 'oy') o[p] = ch[p];
  }
  for (const k of EDIT_LISTS) L[k] = L[k].filter(o => !gone.has(o));
  (E.add || []).forEach((a, j) => { if (!a) return; const o = JSON.parse(JSON.stringify(a.obj)); o._ek = 'add:' + j; L[a.list].push(o); });
  L.drains.sort((a, b) => a.x - b.x);
  L.drains.forEach((d, n) => { d.exit = L.drains[n + 1] || L.outlet; });
  return L;
}
