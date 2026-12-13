'use strict';
// ===== Atmospherics: midges, pollen, dandelion seeds, leaf scraps in parallax depth bands =====
// Midges follow the measured swarm model: each insect is pulled to the swarm centre by a
// spring (stiffer horizontally), pushed by a smoothly-wandering random force
// (Ornstein-Uhlenbeck), lightly damped and speed-clamped. Result: short straight runs,
// sharp jinks, overshoot-and-return. Units below are px/s with dt = 1/60.
const ATM = {
  on: true, density: 1, wind: 0, windT: 0, gust: 0,
  // depth bands: parallax factor, size, colour shift toward haze
  BANDS: { far: { par: 0.7, size: 1, haze: 0.45 }, mid: { par: 1.1, size: 1, haze: 0 }, near: { par: 1.45, size: 2, haze: -0.4 } },
  SW: { kx: 10, ky: 8, damp: 1.5, sig: 350, tau: 0.08, vmax: 80, dart: 150 },
  swarms: [], motes: [], seeds: [], leaves: [], span: W + 80,
  // one wind for everything: the global swell plus gust waves that roll across the world, so a gust visibly
  // travels through the grass instead of bending every blade at once. wx = world x, t = frame count.
  windAt(wx, t) { return this.wind * (1 + 0.42 * Math.sin(wx / 110 - t / 38) + 0.2 * Math.sin(wx / 47 - t / 17)); },
  gauss() { let u = 0, v = 0; while (!u) u = Math.random(); while (!v) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * v); },
  reset() {
    this.swarms = []; this.motes = []; this.seeds = []; this.leaves = [];
    const d = this.density;
    const mk = (band, n, cx, cy, r) => {
      const s = { band, cx, cy, r, m: [] };
      for (let i = 0; i < n; i++) s.m.push({ x: cx + (Math.random() - 0.5) * r * 2, y: cy + (Math.random() - 0.5) * r, vx: 0, vy: 0, ax: 0, ay: 0, dart: 0, ph: Math.random() * 9 });
      this.swarms.push(s);
    };
    mk('far', Math.round(16 * d), 120, 70, 16);
    mk('mid', Math.round(12 * d), 330, 110, 14);
    mk('near', Math.round(5 * d), 60, 150, 18);
    for (let i = 0; i < 46 * d; i++) {
      const band = i % 9 === 0 ? 'near' : i % 3 === 0 ? 'mid' : 'far';
      this.motes.push({ band, x: Math.random() * this.span, y: Math.random() * H, nx: 0, ny: 0, tw: Math.random() * 99 });
    }
    for (let i = 0; i < 3 * d; i++) this.seeds.push({ band: i === 0 ? 'near' : 'mid', x: Math.random() * this.span, y: Math.random() * H, vx: 0, vy: 0, ph: Math.random() * 9 });
    for (let i = 0; i < 2 * d; i++) this.leaves.push({ band: i ? 'near' : 'mid', x: Math.random() * this.span, y: Math.random() * H * 0.5, ph: Math.random() * 6, tumble: Math.random() < 0.2, ang: 0, col: ['#c8a040', '#a8b048', '#d08a3a'][i % 3] });
  },
  update(t) {
    if (!this.on) return;
    if (!this.swarms.length) this.reset();
    const dt = 1 / 60, S = this.SW;
    // wind: slow swell with occasional gusts
    if (--this.windT <= 0) { this.windT = 200 + Math.random() * 400; this.gust = Math.random() < 0.35 ? 30 + Math.random() * 40 : 0; }
    this.wind = lerp(this.wind, 8 + Math.sin(t / 500) * 10 + this.gust, 0.01);
    FX.wind = this.wind;
    const k = Math.sqrt(2 * dt / S.tau) * S.sig;
    for (const s of this.swarms) {
      s.cx += Math.sin(t / 300 + s.r) * 0.05;
      for (const m of s.m) {
        m.ax += -m.ax / S.tau * dt + k * this.gauss();
        m.ay += -m.ay / S.tau * dt + k * this.gauss();
        if (m.dart > 0) m.dart--; else if (Math.random() < 0.1 * dt) m.dart = 9;
        const boost = m.dart > 0 ? 3 : 1;
        const fx = m.ax * boost - S.kx * (m.x - s.cx) - S.damp * m.vx;
        const fy = m.ay * boost * 0.7 - S.ky * (m.y - s.cy) - S.damp * m.vy;
        m.vx += fx * dt; m.vy += fy * dt;
        const sp = Math.hypot(m.vx, m.vy), cap = m.dart > 0 ? S.dart : S.vmax;
        if (sp > cap) { m.vx *= cap / sp; m.vy *= cap / sp; }
        m.x += m.vx * dt; m.y += m.vy * dt;
      }
    }
    for (const p of this.motes) {
      p.nx += -p.nx / 0.7 * dt + 6 * Math.sqrt(2 * dt / 0.7) * this.gauss();
      p.ny += -p.ny / 0.7 * dt + 6 * Math.sqrt(2 * dt / 0.7) * this.gauss();
      p.x += (this.wind * 0.6 + p.nx) * dt; p.y += (2 + p.ny) * dt;
      if (p.y > H + 4) p.y = -4; if (p.y < -6) p.y = H;
    }
    for (const s of this.seeds) {
      const tx = this.wind * 1.4, ty = 26 - (this.gust ? 22 : 0) + Math.sin(t / 90 + s.ph) * 8;
      s.vx += (tx - s.vx) * 0.4; s.vy += (ty - s.vy) * 0.4;
      s.x += s.vx * dt; s.y += s.vy * dt;
      if (s.y > H + 10) { s.y = -10; s.x = Math.random() * this.span; }
      if (s.y < -14) s.y = H;
    }
    for (const l of this.leaves) {
      l.ph += TAU * 1.2 * dt;
      let vx, vy;
      if (l.tumble) { l.ang += 6 * dt; vx = 15 + this.wind; vy = 20; }
      else { vx = 30 * Math.cos(l.ph) + this.wind; vy = 25 * Math.abs(Math.sin(l.ph)) - 6; l.ang = Math.sin(l.ph) * 0.9; }
      l.x += vx * dt; l.y += vy * dt;
      if (l.y > H + 10) { l.y = -10; l.x = Math.random() * this.span; l.tumble = Math.random() < 0.2; }
    }
  },
  sx(x, band, cam) { const s = this.span, v = ((x - cam.x * this.BANDS[band].par) % s + s) % s; return v - 40; },
  col(base, band) { const h = this.BANDS[band].haze; return h > 0 ? mix(base, '#c8d8e0', h) : h < 0 ? shade(base, 1 + h) : base; },
  draw(c, cam, t, front) {
    if (!this.on || !LY.atmos) return;
    const want = b => front ? b !== 'far' : b === 'far';
    for (const s of this.swarms) if (want(s.band)) {
      const B = this.BANDS[s.band], body = this.col('#2a2018', s.band);
      for (const m of s.m) {
        const x = Math.round(this.sx(m.x, s.band, cam)), y = Math.round(m.y - cam.y * (B.par - 1) * 0.3);
        if (B.size > 1) { R(c, x, y, 2, 1, body); if ((t + m.ph * 7 | 0) % 2) { P(c, x - 1, y - 1, '#e8f0f4'); P(c, x + 2, y - 1, '#e8f0f4'); } }
        else { P(c, x, y, body); if (((t >> 1) + (m.ph * 3 | 0)) % 3 === 0) P(c, x, y - 1, this.col('#dfe8ec', s.band)); }
      }
    }
    for (const p of this.motes) if (want(p.band)) {
      const B = this.BANDS[p.band], tw = Math.sin(t / 14 + p.tw);
      if (tw < -0.6) continue;
      const x = Math.round(this.sx(p.x, p.band, cam)), y = Math.round(p.y), col = this.col(tw > 0.7 ? '#fff6c0' : '#e8d878', p.band);
      if (B.size > 1) { R(c, x, y, 2, 2, col); P(c, x, y, '#fffbe0'); } else P(c, x, y, col);
    }
    for (const s of this.seeds) if (want(s.band)) {
      const x = Math.round(this.sx(s.x, s.band, cam)), y = Math.round(s.y), big = s.band === 'near';
      const tilt = Math.round(Math.sin(t / 13.6 + s.ph) * (big ? 2 : 1)), col = this.col('#f4f4ee', s.band);
      const n = big ? 6 : 4, r = big ? 5 : 3;
      for (let i = 0; i < n; i++) { const a = Math.PI + (i + 0.5) / n * Math.PI; line(c, x, y, x + Math.round(Math.cos(a) * r) + tilt, y + Math.round(Math.sin(a) * r * 0.8), col); }
      line(c, x, y, x - tilt, y + (big ? 6 : 4), this.col('#c8c0a8', s.band));
      P(c, x - tilt, y + (big ? 7 : 5), this.col('#7a5a30', s.band));
    }
    for (const l of this.leaves) if (want(l.band)) {
      const x = this.sx(l.x, l.band, cam), y = l.y, big = l.band === 'near';
      rell(c, x, y, big ? 5 : 3, big ? 2 : 1.2, l.ang, this.col(l.col, l.band));
      rell(c, x, y - 0.5, big ? 3.5 : 2, 0.6, l.ang, this.col(shade(l.col, 1.3), l.band));
    }
  }
};
