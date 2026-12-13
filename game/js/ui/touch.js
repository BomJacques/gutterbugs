'use strict';
// ===== on-screen touch controls (iPad / phones) =====
// Shown automatically on touch devices. Force on with ?touch=1, force off with ?touch=0.
// Feeds the same Input.keys the keyboard uses, so every scene works unchanged.
(function () {
  const qs = new URLSearchParams(location.search), force = qs.get('touch');
  const isTouch = force === '1' || (force !== '0' && navigator.maxTouchPoints > 0 && matchMedia('(pointer: coarse)').matches);
  if (!isTouch) return;

  document.documentElement.classList.add('touch');
  const css = document.createElement('style');
  css.textContent = `
    html.touch, html.touch body, html.touch canvas { touch-action: none; -webkit-user-select: none; user-select: none; -webkit-touch-callout: none; -webkit-tap-highlight-color: transparent; overscroll-behavior: none; }
    html.touch #hint { display: none; }
    @media (orientation: portrait) { html.touch body { align-items: flex-start; } }
    #tc { position: fixed; inset: 0; pointer-events: none; z-index: 20; --u: clamp(60px, 11vmin, 104px);
          font-family: "Press Start 2P", monospace; color: #fff; }
    #tc .c { position: absolute; pointer-events: auto; touch-action: none; box-sizing: border-box;
             background: rgba(20,16,32,.55); border: 2px solid rgba(255,255,255,.45); border-radius: 50%;
             display: flex; align-items: center; justify-content: center; font-size: calc(var(--u) * .26);
             text-shadow: 0 2px 0 #000; transition: background .05s; }
    #tc .c.on { background: rgba(255,208,64,.7); border-color: #fff; }
    #tc .sq { border-radius: 14px; font-size: calc(var(--u) * .18); }
    #tc #pad { left: max(14px, env(safe-area-inset-left)); bottom: max(18px, env(safe-area-inset-bottom)); width: calc(var(--u) * 2.9); height: calc(var(--u) * 2.9); border-radius: 50%; }
    #tc #pad i { position: absolute; font-style: normal; font-size: calc(var(--u) * .4); opacity: .55; text-shadow: 0 2px 0 #000; }
    #tc #pad i.on { opacity: 1; color: #ffd040; }
    #tc #pad .u { left: 50%; top: 7%; transform: translateX(-50%); } #tc #pad .d { left: 50%; bottom: 7%; transform: translateX(-50%); }
    #tc #pad .l { top: 50%; left: 9%; transform: translateY(-50%); } #tc #pad .r { top: 50%; right: 9%; transform: translateY(-50%); }
    #tc #bj { right: max(18px, env(safe-area-inset-right)); bottom: max(18px, env(safe-area-inset-bottom)); width: calc(var(--u) * 1.45); height: calc(var(--u) * 1.45); }
    #tc #ba { right: calc(max(18px, env(safe-area-inset-right)) + var(--u) * 1.6); bottom: calc(max(18px, env(safe-area-inset-bottom)) + var(--u) * .5); width: calc(var(--u) * 1.25); height: calc(var(--u) * 1.25); }
    #tc #bp { display: none; right: calc(max(18px, env(safe-area-inset-right)) + var(--u) * .1); bottom: calc(max(18px, env(safe-area-inset-bottom)) + var(--u) * 1.6); width: calc(var(--u) * 1.15); height: calc(var(--u) * 1.15); }
    #tc.bac #bp { display: flex; }
    #tc #bs { right: max(12px, env(safe-area-inset-right)); top: max(10px, env(safe-area-inset-top)); width: calc(var(--u) * .85); height: calc(var(--u) * .62); }
    #tc #menu { position: absolute; left: max(10px, env(safe-area-inset-left)); top: max(10px, env(safe-area-inset-top)); display: none; gap: 8px; pointer-events: none; }
    #tc #menu .c { position: static; width: auto; min-width: calc(var(--u) * 1.15); padding: 0 10px; height: calc(var(--u) * .62); }
    #tc.title #menu { display: flex; }
    @media (orientation: portrait) {
      #tc #bs { top: auto; right: auto; left: 50%; transform: translateX(-50%); bottom: max(18px, env(safe-area-inset-bottom)); }
      #tc #menu { top: auto; left: 50%; transform: translateX(-50%); bottom: calc(var(--u) * 3.4); }
    }
  `;
  document.head.appendChild(css);

  const root = document.createElement('div'); root.id = 'tc';
  root.innerHTML =
    '<div id="pad" class="c"><i class="u">▲</i><i class="d">▼</i><i class="l">◀</i><i class="r">▶</i></div>' +
    '<div id="ba" class="c" data-k="KeyX">ATK</div><div id="bj" class="c" data-k="KeyZ">JUMP</div><div id="bp" class="c" data-k="KeyV">PILUS</div>' +
    '<div id="bs" class="c sq" data-k="Enter">PAUSE</div>' +
    '<div id="menu"><div class="c sq" data-k="KeyN" data-t="1">NEW</div><div class="c sq" data-k="KeyH" data-t="1">HUB</div>' +
    '<div class="c sq" data-k="KeyR" data-t="1">SEED</div><div class="c sq" data-k="KeyC" data-t="1">CLASSIC</div></div>';
  document.body.appendChild(root);

  const unlock = () => { if (window.AU) AU.unlock(); };
  // a tap can start and end between two game frames, so every release is held for at least 70ms
  const downAt = {}, tok = {};
  const press = code => { tok[code] = (tok[code] || 0) + 1; if (!Input.keys[code]) { Input.tapped[code] = true; downAt[code] = Date.now(); } Input.keys[code] = true; };
  const release = code => {
    if (!Input.keys[code]) return;
    const my = tok[code] = (tok[code] || 0) + 1, wait = 70 - (Date.now() - (downAt[code] || 0));
    if (wait > 0) setTimeout(() => { if (tok[code] === my) Input.keys[code] = false; }, wait); else Input.keys[code] = false;
  };
  const setKey = (code, on) => on ? press(code) : release(code);

  // ---- action buttons (multi-touch safe: each pointer owns its button) ----
  root.querySelectorAll('[data-k]').forEach(el => {
    const code = el.dataset.k;
    const down = e => { e.preventDefault(); unlock(); try { el.setPointerCapture(e.pointerId); } catch (_) { } el.classList.add('on'); setKey(code, true); };
    const up = e => { e.preventDefault(); unlock(); el.classList.remove('on'); setKey(code, false); };
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('lostpointercapture', () => { el.classList.remove('on'); setKey(code, false); });
  });

  // ---- d-pad: one touch, slide between directions, diagonals allowed ----
  const pad = root.querySelector('#pad'), arrows = { left: pad.querySelector('.l'), right: pad.querySelector('.r'), up: pad.querySelector('.u'), down: pad.querySelector('.d') };
  const DIR = { left: 'ArrowLeft', right: 'ArrowRight', up: 'ArrowUp', down: 'ArrowDown' };
  let padPtr = null;
  const padSet = (e) => {
    const r = pad.getBoundingClientRect(), half = r.width / 2;
    const dx = (e.clientX - (r.left + half)) / half, dy = (e.clientY - (r.top + half)) / half;
    const on = { left: dx < -0.28, right: dx > 0.28, up: dy < -0.32, down: dy > 0.32 };
    for (const d in DIR) { setKey(DIR[d], on[d]); arrows[d].classList.toggle('on', on[d]); }
  };
  const padClear = () => { padPtr = null; pad.classList.remove('on'); for (const d in DIR) { setKey(DIR[d], false); arrows[d].classList.remove('on'); } };
  pad.addEventListener('pointerdown', e => { e.preventDefault(); unlock(); if (padPtr !== null) return; padPtr = e.pointerId; try { pad.setPointerCapture(e.pointerId); } catch (_) { } pad.classList.add('on'); padSet(e); });
  pad.addEventListener('pointermove', e => { if (e.pointerId === padPtr) { e.preventDefault(); padSet(e); } });
  pad.addEventListener('pointerup', e => { if (e.pointerId === padPtr) { unlock(); padClear(); } });
  pad.addEventListener('pointercancel', e => { if (e.pointerId === padPtr) padClear(); });
  pad.addEventListener('lostpointercapture', e => { if (e.pointerId === padPtr) padClear(); });

  // ---- stop the page scrolling, zooming or showing menus ----
  addEventListener('contextmenu', e => e.preventDefault());
  ['gesturestart', 'gesturechange', 'gestureend'].forEach(t => addEventListener(t, e => e.preventDefault()));
  document.addEventListener('touchmove', e => e.preventDefault(), { passive: false });
  // iOS Safari ignores user-scalable=no, so kill double-tap zoom and pinch by hand
  let lastEnd = 0;
  document.addEventListener('touchend', e => { const n = Date.now(); if (n - lastEnd < 350) e.preventDefault(); lastEnd = n; }, { passive: false });
  document.addEventListener('touchstart', e => { if (e.touches.length > 1) e.preventDefault(); }, { passive: false });
  document.addEventListener('dblclick', e => e.preventDefault());
  addEventListener('blur', padClear);

  // ---- tap anywhere on the opening / title / story screens (so a zoomed page can never trap you there) ----
  const TAPSCREENS = ['BootScene', 'TitleScene', 'StoryScene', 'ZoneClearScene', 'GameOverScene'];
  document.addEventListener('pointerdown', e => {
    if (e.target.closest && e.target.closest('#tc .c')) return;
    if (typeof G !== 'undefined' && G.scene && TAPSCREENS.indexOf(G.scene.constructor.name) >= 0) { unlock(); setKey('KeyZ', true); setTimeout(() => setKey('KeyZ', false), 90); }
  });

  // ---- if the page does get pinch-zoomed: keep the controls inside the visible area and try to snap back to 1x ----
  const vv = window.visualViewport, meta = document.querySelector('meta[name=viewport]');
  if (vv && meta) {
    const base = meta.content; let tmr = 0, fingers = 0;
    document.addEventListener('touchstart', e => { fingers = e.touches.length; }, true);
    document.addEventListener('touchend', e => { fingers = e.touches.length; }, true);
    const snapBack = () => {
      if (vv.scale <= 1.02 || fingers > 0) return;
      meta.content = 'width=device-width, initial-scale=1, minimum-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover';
      setTimeout(() => { meta.content = base; }, 300);
    };
    const fitVV = () => {
      if (vv.scale > 1.02) {
        root.style.inset = 'auto'; root.style.left = vv.offsetLeft + 'px'; root.style.top = vv.offsetTop + 'px';
        root.style.width = vv.width + 'px'; root.style.height = vv.height + 'px';
        clearTimeout(tmr); tmr = setTimeout(snapBack, 500);
      } else { root.style.inset = ''; root.style.left = root.style.top = root.style.width = root.style.height = ''; }
    };
    vv.addEventListener('resize', fitVV); vv.addEventListener('scroll', fitVV); fitVV();
  }

  // ---- title-screen extras (new game, hub mode, seed, classic) only on the title ----
  // buttons say what they do in the current scene
  const LABELS = { BacteriaScene: ['SHIELD', 'DIVIDE'], MiteScene: ['CLING', 'JUMP'] }, elA = root.querySelector('#ba'), elJ = root.querySelector('#bj');
  setInterval(() => {
    const n = (typeof G !== 'undefined' && G.scene) ? G.scene.constructor.name : '', lb = LABELS[n] || ['ATK', 'JUMP'];
    if (elA.textContent !== lb[0]) elA.textContent = lb[0]; if (elJ.textContent !== lb[1]) elJ.textContent = lb[1];
    root.classList.toggle('bac', n === 'BacteriaScene');
  }, 150);
  setInterval(() => { root.classList.toggle('title', (typeof G !== 'undefined' && G.scene instanceof TitleScene)); }, 150);
})();
