'use strict';
// ===== Size-layer transition =====
// 'in'  : dive toward the marked host. The big world zooms (pixelated) toward the focus point, an amber iris closes in,
//         the world smears, then the small world's first frame settles in with a focus pull.
// 'out' : the same timeline played backwards (small world blooms out, the big world rushes back to normal size).
// A scene pair is (from, to); the whole thing is a scene of its own so neither world updates while it plays.
class ZoomScene {
  constructor(from, to, mode, fx, fy) {
    this.from = from; this.to = to; this.mode = mode; this.fx = fx; this.fy = fy; this.t = 0; this.N = 120;
    this.ca = document.createElement('canvas'); this.cb = document.createElement('canvas');
    this.ca.width = this.cb.width = W; this.ca.height = this.cb.height = H;
  }
  enter() { sfx('spring'); }
  update() {
    this.t++;
    if (this.t === Math.floor(this.N * 0.55)) sfx('confirm');
    if (this.t >= this.N) setScene(this.to);
  }
  // timeline: u 0..1 over scenes (a = outer world at u=0, b = inner world at u=1)
  X(c, a, b, u, fx, fy, tint) {
    const ease = k => k * k * (3 - 2 * k), split = 0.62;
    c.imageSmoothingEnabled = false;
    const A = this.ca.getContext('2d'), B = this.cb.getContext('2d'); A.imageSmoothingEnabled = B.imageSmoothingEnabled = false;
    a.draw(A);
    const sA = u < split ? 1 + 9 * Math.pow(ease(u / split), 1.6) : 10;
    c.fillStyle = '#000'; c.fillRect(0, 0, W, H);
    c.drawImage(this.ca, fx - fx * sA, fy - fy * sA, W * sA, H * sA);
    // outer world smears toward the tint as it magnifies
    c.globalAlpha = Math.min(0.75, u * 1.1); c.fillStyle = tint; c.fillRect(0, 0, W, H); c.globalAlpha = 1;
    if (u > split - 0.1) {
      b.draw(B);
      const k = ease(clamp((u - (split - 0.1)) / (1 - split + 0.1), 0, 1)), sB = 1.35 - 0.35 * k;
      c.globalAlpha = k; c.drawImage(this.cb, W / 2 - W / 2 * sB, H / 2 - H / 2 * sB, W * sB, H * sB); c.globalAlpha = 1;
    }
    // closing iris + scan ripple while magnifying
    const vig = Math.sin(Math.PI * clamp(u, 0, 1)) * 0.85, g = c.createRadialGradient(fx, fy, 14 + (1 - u) * 90, fx, fy, 170);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,' + vig.toFixed(2) + ')');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    if (u > 0.15 && u < 0.7) { c.strokeStyle = tint; c.lineWidth = 1; for (let i = 0; i < 3; i++) { const r = ((u * 400 + i * 60) % 180) + 4; c.globalAlpha = 0.5 * (1 - r / 184); c.beginPath(); c.arc(fx, fy, r, 0, 7); c.stroke(); } c.globalAlpha = 1; }
    // "host time" caption
    if (u > 0.2 && u < 0.85) text(c, this.mode === 'in' ? 'SHRINKING...  HOST TIME 0.25x' : 'GROWING...  TIME CATCHES UP', W / 2, H - 22, '#ffe040', 8, 'c');
  }
  draw(c) {
    const u = this.t / this.N, tint = '#e8a840';
    if (this.mode === 'in') this.X(c, this.from, this.to, u, this.fx, this.fy, tint);
    else this.X(c, this.to, this.from, 1 - u, this.fx, this.fy, tint);
  }
}
function focusOf(scene) { const p = scene.player, cam = scene.cam; return [Math.round(p.x - cam.x), Math.round(p.y - cam.y - 6)]; }
