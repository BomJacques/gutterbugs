'use strict';
// ===== Chiptune synth + sequencer + SFX (WebAudio) =====
const NOTE_I = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 };
function nf(n) { const m = /^([A-G]#?)(\d)$/.exec(n); if (!m) return 0; return 440 * Math.pow(2, (NOTE_I[m[1]] + (+m[2] + 1) * 12 - 69) / 12); }

// helper to repeat pattern strings
const rep = (s, n) => Array(n).fill(s).join(' ');
function arp(chords, bars, step) { // chords: ['C4 E4 G4', ...] one per bar, 16ths
  return chords.map(ch => { const ns = ch.split(' '); const out = []; for (let i = 0; i < 16 / (step || 1); i++) out.push(ns[i % ns.length] + ':' + (step || 1)); return out.join(' '); }).join(' ');
}

const SONGS = {
  title: {
    bpm: 118, ch: [
      { w: 'square', v: 0.05, s: 'C5:2 E5:2 G5:4 A5:2 G5:2 E5:4 F5:2 A5:2 C6:4 B5:2 A5:2 G5:4 E5:2 G5:2 C6:3 D6:1 E6:4 D6:2 C6:2 B5:2 A5:2 G5:2 F5:2 E5:2 D5:2 C5:4' },
      { w: 'triangle', v: 0.12, s: 'C3:4 G2:4 C3:4 G2:4 F2:4 C3:4 F2:4 C3:4 A2:4 E2:4 A2:4 E2:4 G2:4 D3:4 G2:4 B2:4' },
      { w: 'square', v: 0.018, s: arp(['C4 E4 G4', 'F4 A4 C5', 'A3 C4 E4', 'G3 B3 D4']) },
      { w: 'drum', v: 0.5, s: rep('k:4 h:2 h:2 s:4 h:2 h:2', 4) }
    ]
  },
  gutter: {
    bpm: 140, ch: [
      { w: 'square', v: 0.045, s: 'E5:2 G5:2 C6:2 G5:2 E5:2 D5:2 C5:4 D5:2 E5:2 G5:4 E5:2 D5:2 C5:4 C5:2 E5:2 A5:2 E5:2 C5:2 B4:2 A4:4 B4:2 C5:2 E5:4 D5:2 C5:2 B4:4 A4:2 C5:2 F5:2 C5:2 A5:4 G5:2 F5:2 E5:2 F5:2 A5:4 C6:4 A5:4 B5:2 A5:2 G5:2 F5:2 E5:2 D5:2 B4:2 D5:2 G5:6 -:2 D5:2 E5:2 F5:2 G5:2' },
      { w: 'triangle', v: 0.14, s: 'C2:2 C2:2 C3:2 C2:2 G2:2 C2:2 C3:2 G2:2 C2:2 C2:2 C3:2 C2:2 G2:2 C2:2 C3:2 G2:2 A1:2 A1:2 A2:2 A1:2 E2:2 A1:2 A2:2 E2:2 A1:2 A1:2 A2:2 A1:2 E2:2 A1:2 A2:2 E2:2 F1:2 F1:2 F2:2 F1:2 C2:2 F1:2 F2:2 C2:2 F1:2 F1:2 F2:2 F1:2 C2:2 F1:2 F2:2 C2:2 G1:2 G1:2 G2:2 G1:2 D2:2 G1:2 G2:2 D2:2 G1:2 G1:2 G2:2 G1:2 D2:2 G1:2 G2:2 B1:2' },
      { w: 'square', v: 0.016, s: arp(['C4 E4 G4 C5', 'C4 E4 G4 C5', 'A3 C4 E4 A4', 'A3 C4 E4 A4', 'F3 A3 C4 F4', 'F3 A3 C4 F4', 'G3 B3 D4 G4', 'G3 B3 D4 F4']) },
      { w: 'drum', v: 0.5, s: rep('k:2 h:2 s:2 h:2 k:2 k:2 s:2 h:2', 8) }
    ]
  },
  drain: {
    bpm: 164, ch: [
      { w: 'square', v: 0.04, s: 'A4:2 C5:2 E5:2 A5:2 G5:2 E5:2 D5:2 E5:2 A4:2 C5:2 E5:2 G5:4 F5:2 E5:2 D5:2 F4:2 A4:2 C5:2 F5:2 E5:2 C5:2 A4:2 C5:2 G4:2 B4:2 D5:2 G5:4 F5:2 E5:2 D5:2 A4:2 C5:2 E5:2 A5:2 C6:2 B5:2 A5:2 E5:2 F5:2 E5:2 D5:2 C5:2 B4:2 G4:2 A4:4 F5:4 E5:4 C5:4 A4:4 G5:4 F5:4 E5:4 D5:4' },
      { w: 'triangle', v: 0.15, s: rep('A1:2 A2:2', 8) + ' ' + rep('F1:2 F2:2', 4) + ' ' + rep('G1:2 G2:2', 4) + ' ' + rep('A1:2 A2:2', 8) + ' ' + rep('F1:2 F2:2', 4) + ' ' + rep('E1:2 E2:2', 4) },
      { w: 'drum', v: 0.55, s: rep('k:2 h:1 h:1 s:2 h:2 k:1 k:1 h:2 s:2 h:1 s:1', 8) }
    ]
  },
  boss: {
    bpm: 152, ch: [
      { w: 'square', v: 0.045, s: 'E5:2 -:2 E5:2 F5:2 E5:2 -:2 D#5:2 E5:2 G5:2 -:2 F5:2 E5:2 D#5:4 B4:4 E5:2 -:2 E5:2 F5:2 E5:2 -:2 D#5:2 E5:2 B5:4 A5:4 G5:4 F#5:4' },
      { w: 'triangle', v: 0.16, s: rep('E2:2 E2:2 E3:2 E2:2 F2:2 E2:2 D#2:2 E2:2', 2) + ' ' + rep('C2:2 C2:2 C3:2 C2:2 B1:2 B1:2 B2:2 B1:2', 2) },
      { w: 'square', v: 0.015, s: rep('B3:1 E4:1', 32) },
      { w: 'drum', v: 0.55, s: rep('k:2 s:2 k:1 k:1 s:2', 8) }
    ]
  },
  // the bacteria world: slow and watery
  bacteria: { bpm: 92, ch: [
    { w: 'sine', v: 0.06, s: 'A3:16 G3:16 F3:16 E3:16' },
    { w: 'square', v: 0.03, s: 'A4:4 C5:4 E5:4 D5:2 C5:2 B4:4 D5:4 F5:4 E5:2 D5:2 C5:4 E5:4 G5:4 F5:2 E5:2 E5:8 D5:4 B4:4' },
    { w: 'triangle', v: 0.13, s: 'A2:8 E2:8 G2:8 D2:8 F2:8 C2:8 E2:8 E2:4 B1:4' },
    { w: 'drum', v: 0.3, s: rep('k:6 h:2 s:6 h:2', 4) }] },
  // Neutrophil: fast, galloping, minor
  neutro: { bpm: 172, ch: [
    { w: 'square', v: 0.045, s: 'D5:2 D5:1 D5:1 F5:2 A5:2 G5:2 F5:2 E5:4 D5:2 D5:1 D5:1 F5:2 A5:2 C6:2 A#5:2 A5:4 D5:2 D5:1 D5:1 F5:2 A5:2 G5:2 F5:2 E5:4 A5:2 G5:2 F5:2 E5:2 D5:2 E5:2 F5:2 C#5:2' },
    { w: 'triangle', v: 0.16, s: rep('D2:2 D2:1 D2:1 D3:2 D2:2', 2) + ' ' + rep('A#1:2 A#1:1 A#1:1 A#2:2 A#1:2', 2) + ' ' + rep('D2:2 D2:1 D2:1 D3:2 D2:2', 2) + ' ' + rep('A1:2 A1:1 A1:1 A2:2 A1:2', 2) },
    { w: 'square', v: 0.016, s: rep('D4:1 F4:1 A4:1 F4:1', 4) + ' ' + rep('A#3:1 D4:1 F4:1 D4:1', 4) + ' ' + rep('D4:1 F4:1 A4:1 F4:1', 4) + ' ' + rep('A3:1 C#4:1 E4:1 C#4:1', 4) },
    { w: 'drum', v: 0.55, s: rep('k:2 h:2 s:2 h:1 h:1', 8) }] },
  clear: { bpm: 150, loop: false, ch: [
    { w: 'square', v: 0.05, s: 'G4:2 C5:2 E5:2 G5:2 C6:4 G5:2 C6:8' },
    { w: 'triangle', v: 0.14, s: 'C3:2 E3:2 G3:2 C3:2 E3:4 G3:2 C3:8' },
    { w: 'square', v: 0.03, s: 'E4:2 G4:2 C5:2 E5:2 G5:4 E5:2 E5:8' }] },
  oneup: { bpm: 180, loop: false, ch: [
    { w: 'square', v: 0.05, s: 'E5:2 G5:2 E6:2 C6:2 D6:2 G6:6' },
    { w: 'triangle', v: 0.12, s: 'C4:2 E4:2 C5:2 A4:2 B4:2 G5:6' }] },
  over: { bpm: 100, loop: false, ch: [
    { w: 'square', v: 0.05, s: 'G4:2 F#4:2 F4:2 E4:6 C4:2 D4:2 B3:2 C4:8' },
    { w: 'triangle', v: 0.14, s: 'C3:6 B2:6 A2:4 G2:8 C2:8' }] },
  victory: { bpm: 132, ch: [
    { w: 'square', v: 0.045, s: 'C5:2 D5:2 E5:2 G5:4 E5:2 G5:4 A5:2 G5:2 E5:2 C5:2 D5:4 E5:4 F5:2 A5:2 C6:4 B5:2 A5:2 G5:4 E5:2 D5:2 C5:12' },
    { w: 'triangle', v: 0.13, s: 'C3:4 G2:4 C3:4 G2:4 A2:4 E2:4 F2:4 G2:4 F2:4 C3:4 G2:4 D3:4 C3:16' },
    { w: 'drum', v: 0.45, s: rep('k:4 h:2 s:2 h:4 s:4', 4) }] }
};

const AU = {
  ctx: null, master: null, mus: null, sfx: null, noiseBuf: null,
  song: null, songName: null, timer: null, muted: false,
  applyVol() { if (!this.ctx) return; this.master.gain.value = CFG.audio.master; this.mus.gain.value = CFG.audio.music; this.sfx.gain.value = CFG.audio.sfx; },
  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    } catch (e) { return; }
    const c = this.ctx;
    this.master = c.createGain(); this.master.gain.value = CFG.audio.master; this.master.connect(c.destination);
    this.mus = c.createGain(); this.mus.gain.value = CFG.audio.music; this.mus.connect(this.master);
    this.sfx = c.createGain(); this.sfx.gain.value = CFG.audio.sfx; this.sfx.connect(this.master);
    const len = c.sampleRate; this.noiseBuf = c.createBuffer(1, len, c.sampleRate);
    const d = this.noiseBuf.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.timer = setInterval(() => this.tick(), 25);
    if (this.pending) { const p = this.pending; this.pending = null; this.play(p); }
  },
  osc(type, f0, f1, dur, vol, t, dest) {
    const c = this.ctx; if (!c) return;
    t = t || c.currentTime;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t);
    if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0005, t + dur);
    o.connect(g); g.connect(dest || this.sfx);
    o.start(t); o.stop(t + dur + 0.02);
  },
  noise(dur, vol, t, freq, type, dest) {
    const c = this.ctx; if (!c) return;
    t = t || c.currentTime;
    const s = c.createBufferSource(); s.buffer = this.noiseBuf;
    const f = c.createBiquadFilter(); f.type = type || 'lowpass'; f.frequency.value = freq || 3000;
    const g = c.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0005, t + dur);
    s.connect(f); f.connect(g); g.connect(dest || this.sfx);
    s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
  },
  // ---- music ----
  play(name, force) {
    if (!this.ctx) { this.pending = name; return; }
    if (this.songName === name && !force && this.song) return;
    const def = SONGS[name]; if (!def) return;
    this.songName = name;
    const step = 60 / def.bpm / 4;
    const now = this.ctx.currentTime + 0.06;
    this.song = {
      def, step, loop: def.loop !== false,
      chans: def.ch.map(ch => ({
        w: ch.w, v: ch.v,
        ev: ch.s.trim().split(/\s+/).map(tok => { const [n, d] = tok.split(':'); return { n, d: +(d || 2) }; }),
        i: 0, t: now
      }))
    };
    this.mus.gain.cancelScheduledValues(this.ctx.currentTime);
    this.mus.gain.setValueAtTime(0.9, this.ctx.currentTime);
  },
  stop() { this.song = null; this.songName = null; },
  jingle(name, resume) { // play non-looping then resume
    this.play(name, true);
    this.resumeAfter = resume || null;
  },
  tick() {
    const s = this.song; if (!s || !this.ctx) return;
    const ahead = this.ctx.currentTime + 0.12;
    let allDone = true;
    for (const ch of s.chans) {
      while (ch.t < ahead) {
        if (ch.i >= ch.ev.length) { if (s.loop) ch.i = 0; else break; }
        const e = ch.ev[ch.i++];
        const dur = e.d * s.step;
        if (e.n !== '-') this.voice(ch, e.n, dur, ch.t);
        ch.t += dur;
      }
      if (ch.i < ch.ev.length || s.loop) allDone = false;
      else if (ch.t > this.ctx.currentTime) allDone = false;
    }
    if (allDone) {
      this.song = null; this.songName = null;
      if (this.resumeAfter) { const r = this.resumeAfter; this.resumeAfter = null; this.play(r); }
    }
  },
  voice(ch, n, dur, t) {
    if (this.muted) return;
    if (ch.w === 'drum') {
      if (n === 'k') { this.osc('sine', 150, 40, 0.14, ch.v * 1.4, t, this.mus); }
      else if (n === 's') { this.noise(0.12, ch.v * 0.5, t, 2500, 'bandpass', this.mus); this.osc('triangle', 220, 120, 0.06, ch.v * 0.3, t, this.mus); }
      else if (n === 'h') { this.noise(0.03, ch.v * 0.22, t, 7000, 'highpass', this.mus); }
      return;
    }
    const c = this.ctx, f = nf(n); if (!f) return;
    const o = c.createOscillator(), g = c.createGain();
    o.type = ch.w; o.frequency.setValueAtTime(f, t);
    const len = Math.max(0.04, dur * 0.92);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(ch.v, t + 0.006);
    g.gain.setValueAtTime(ch.v, t + len * 0.6);
    g.gain.linearRampToValueAtTime(0, t + len);
    o.connect(g); g.connect(this.mus); o.start(t); o.stop(t + len + 0.02);
  },
  // ---- sfx ----
  sfxPlay(name) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    switch (name) {
      case 'jump': this.osc('square', 260, 620, 0.13, 0.05); break;
      case 'aphid': this.osc('square', 1320, 1320, 0.05, 0.035); this.osc('square', 1760, 1760, 0.16, 0.035, t + 0.05); break;
      case 'hurt': this.noise(0.25, 0.25, t, 1500); this.osc('square', 500, 90, 0.35, 0.06); break;
      case 'scatter': for (let i = 0; i < 5; i++) this.osc('square', 1500 - i * 120, 1500 - i * 120, 0.05, 0.03, t + i * 0.045); break;
      case 'web': this.osc('triangle', 1200, 300, 0.14, 0.12); this.noise(0.08, 0.06, t, 6000, 'highpass'); break;
      case 'spray': this.noise(0.28, 0.22, t, 1800, 'bandpass'); this.osc('sawtooth', 300, 120, 0.2, 0.04); break;
      case 'slash': this.noise(0.09, 0.18, t, 5000, 'highpass'); this.osc('square', 900, 200, 0.08, 0.04); break;
      case 'stink': this.noise(0.45, 0.2, t, 500); this.osc('sawtooth', 90, 60, 0.4, 0.05); break;
      case 'pop': this.osc('square', 600, 80, 0.16, 0.06); this.noise(0.12, 0.12, t, 2000); break;
      case 'free': this.osc('triangle', 800, 1600, 0.12, 0.08, t + 0.05); break;
      case 'spring': this.osc('square', 180, 1100, 0.22, 0.06); break;
      case 'power': [523, 659, 784, 1047, 1319].forEach((f, i) => this.osc('square', f, f, 0.08, 0.04, t + i * 0.06)); break;
      case 'check': this.osc('square', 988, 988, 0.08, 0.04); this.osc('square', 1319, 1319, 0.25, 0.04, t + 0.09); break;
      case 'bosshit': this.noise(0.2, 0.3, t, 1200); this.osc('square', 180, 60, 0.25, 0.08); break;
      case 'roar': this.noise(0.8, 0.25, t, 700); this.osc('sawtooth', 120, 50, 0.8, 0.07); break;
      case 'drain': this.osc('triangle', 900, 60, 0.6, 0.12); this.noise(0.6, 0.08, t, 800); break;
      case 'sign': for (let i = 0; i < 10; i++) this.osc('square', 700 + (i % 2) * 300, 700, 0.03, 0.025, t + i * 0.07); break;
      case 'select': this.osc('square', 660, 660, 0.06, 0.04); break;
      case 'confirm': this.osc('square', 660, 660, 0.06, 0.04); this.osc('square', 990, 990, 0.12, 0.04, t + 0.07); break;
      case 'tally': this.osc('square', 1400, 1400, 0.03, 0.02); break;
      case 'squawk': this.osc('sawtooth', 1400, 700, 0.18, 0.07); this.osc('sawtooth', 1600, 800, 0.2, 0.06, t + 0.2); this.noise(0.3, 0.08, t, 3000, 'bandpass'); break;
      case 'splash': this.noise(0.15, 0.08, t, 2500, 'bandpass'); break;
      case 'stomp': this.osc('square', 300, 900, 0.1, 0.05); break;
      case 'thud': this.osc('sine', 120, 30, 0.3, 0.3); this.noise(0.2, 0.15, t, 400); break;
      case 'latch': this.osc('square', 200, 300, 0.1, 0.05); break;
      case 'die': this.osc('square', 800, 100, 0.7, 0.07); break;
      case 'blast': this.noise(0.25, 0.3, t, 1500); this.osc('square', 150, 500, 0.15, 0.05); break;
      case 'roll': this.osc('square', 300, 700, 0.12, 0.04); break;
    }
  }
};
window.AU = AU;
const sfx = n => AU.sfxPlay(n);
