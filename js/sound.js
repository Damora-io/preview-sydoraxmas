'use strict';
// Every sound is made by the browser, no files. The songs are old carols that belong to everybody.

const Snd = {
  ctx: null, out: null, mus: null, quiet: false, nz: null, last: {},
  unlock() {
    if (G.test && !window.__sound) return;
    if (!this.ctx) {
      const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
      try { this.ctx = new A(); } catch (e) { return; }
      const c = this.ctx; this.master = c.createGain(); this.master.gain.value = G.save.mute ? 0 : 0.9;
      const lim = c.createDynamicsCompressor(); lim.threshold.value = -14; lim.ratio.value = 6; this.master.connect(lim); lim.connect(c.destination);
      this.out = c.createGain(); this.out.gain.value = 0.8; this.out.connect(this.master);
      this.mus = c.createGain(); this.mus.gain.value = 0.34; this.mus.connect(this.master);
      const n = c.createBuffer(1, c.sampleRate, c.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; this.nz = n;
      Music.start();
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
  },
  setMute(m) { if (this.master) this.master.gain.setTargetAtTime(m ? 0 : 0.9, this.ctx.currentTime, 0.03); },
  hush(h) { if (!this.ctx) return; if (h) this.ctx.suspend(); else this.ctx.resume(); },
  tone(f, dur, o = {}) {
    const c = this.ctx, t = c.currentTime + (o.at || 0), g = c.createGain(), s = c.createOscillator(); s.type = o.type || 'sine';
    s.frequency.setValueAtTime(f, t); if (o.to) s.frequency.exponentialRampToValueAtTime(o.to, t + dur * (o.bend || 1)); if (o.mid) { s.frequency.setValueAtTime(f, t); s.frequency.linearRampToValueAtTime(o.mid, t + dur * 0.4); s.frequency.linearRampToValueAtTime(o.to || f, t + dur); }
    const v = o.vol || 0.2; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + (o.atk || 0.006)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    let end = g; if (o.lp) { const l = c.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = o.lp; g.connect(l); end = l; }
    s.connect(g); end.connect(o.bus || this.out); s.start(t); s.stop(t + dur + 0.05);
  },
  hiss(dur, o = {}) {
    const c = this.ctx, t = c.currentTime + (o.at || 0), s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.nz; s.loop = true;
    f.type = o.type || 'bandpass'; f.frequency.setValueAtTime(o.f || 1000, t); if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, t + dur); f.Q.value = o.q || 1;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(o.vol || 0.2, t + (o.atk || 0.01)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(this.out); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.05);
  },
  play(n, gap) {
    if (!this.ctx || this.ctx.state !== 'running' || !SFX[n]) return;
    const now = this.ctx.currentTime; if (this.last[n] && now - this.last[n] < (gap || 0.04)) return; this.last[n] = now;
    SFX[n](this);
  },
};
const chime = (S, notes, step, o = {}) => notes.forEach((m, i) => S.tone(440 * Math.pow(2, (m - 69) / 12), o.dur || 0.5, { type: o.type || 'triangle', vol: o.vol || 0.18, at: i * step }));
const SFX = {
  click: (S) => { S.tone(620, 0.09, { type: 'triangle', to: 880, vol: 0.2 }); },
  tick: (S) => S.tone(900, 0.05, { type: 'triangle', vol: 0.1 }),
  pop: (S) => { S.tone(300, 0.13, { to: 760, vol: 0.26 }); S.hiss(0.05, { f: 2500, vol: 0.08 }); },
  step: (S) => { S.tone(120, 0.09, { to: 60, vol: 0.2 }); S.hiss(0.05, { f: 420, vol: 0.07 }); },
  tip: (S) => S.hiss(0.05, { f: 900, vol: 0.025 }),
  duck: (S) => { S.tone(700, 0.13, { type: 'square', to: 1250, vol: 0.13, lp: 3200 }); S.tone(1200, 0.16, { type: 'square', to: 640, vol: 0.13, at: 0.13, lp: 3200 }); },
  ding: (S) => { [2093, 2637, 3136].forEach((f, i) => S.tone(f, 0.45, { vol: 0.09, at: i * 0.03 })); },
  clack: (S) => { for (let i = 0; i < 4; i++) S.hiss(0.05, { f: 1500 + i * 220, q: 5, vol: 0.32, at: i * 0.055 }); },
  creak: (S) => { S.tone(150, 0.42, { type: 'sawtooth', to: 260, vol: 0.12, lp: 900 }); S.tone(310, 0.32, { type: 'sawtooth', to: 210, vol: 0.05, lp: 1400, at: 0.08 }); },
  meow: (S) => { S.tone(520, 0.55, { type: 'sawtooth', mid: 880, to: 430, vol: 0.13, lp: 1900 }); },
  bark: (S) => { [0, 0.22].forEach((a) => { S.tone(330, 0.13, { type: 'sawtooth', to: 150, vol: 0.24, lp: 1300, at: a }); S.hiss(0.09, { f: 800, vol: 0.13, at: a }); }); },
  squawk: (S) => { [0, 0.2].forEach((a) => S.tone(1100, 0.17, { type: 'square', to: 620, vol: 0.12, lp: 3800, at: a })); },
  huh: (S) => { S.tone(300, 0.3, { type: 'triangle', to: 480, vol: 0.24 }); },
  alarm: (S) => { S.tone(740, 0.14, { type: 'triangle', vol: 0.2 }); S.tone(988, 0.22, { type: 'triangle', vol: 0.22, at: 0.13 }); },
  count: (S) => S.tone(520, 0.09, { type: 'triangle', vol: 0.18 }),
  phew: (S) => { S.hiss(0.55, { f: 1800, to: 500, vol: 0.12, atk: 0.08 }); chime(S, [72, 76], 0.1, { vol: 0.1 }); },
  caught: (S) => { S.tone(420, 0.24, { type: 'triangle', to: 330, vol: 0.24 }); S.tone(330, 0.42, { type: 'triangle', to: 196, vol: 0.24, at: 0.22 }); },
  put: (S) => chime(S, [67, 72, 76, 79], 0.06, { vol: 0.14 }),
  grab: (S) => { S.tone(420, 0.11, { type: 'triangle', to: 700, vol: 0.2 }); },
  munch: (S) => { for (let i = 0; i < 3; i++) S.hiss(0.08, { f: 1300, q: 2, vol: 0.24, at: i * 0.13 }); chime(S, [79], 0, { vol: 0.12 }); },
  star: (S) => chime(S, [84, 91], 0.06, { vol: 0.11, type: 'sine' }),
  bigstar: (S) => chime(S, [76, 83, 88], 0.07, { vol: 0.16 }),
  carrot: (S) => { S.hiss(0.07, { f: 2400, q: 3, vol: 0.28 }); chime(S, [72, 79], 0.07, { vol: 0.13 }); },
  whoosh: (S) => S.hiss(0.5, { f: 320, to: 1700, vol: 0.14, atk: 0.16, q: 0.8 }),
  boost: (S) => { S.hiss(0.9, { f: 500, to: 3200, vol: 0.2, atk: 0.1, q: 0.7 }); chime(S, [72, 76, 79, 84, 88], 0.05, { vol: 0.08 }); },
  bump: (S) => { S.tone(150, 0.26, { to: 48, vol: 0.4 }); S.hiss(0.22, { f: 500, vol: 0.2 }); },
  hoof: (S) => { S.tone(210, 0.05, { to: 110, vol: 0.14 }); S.hiss(0.03, { f: 1800, q: 3, vol: 0.09 }); },
  bells: (S) => { for (let i = 0; i < 3; i++) S.hiss(0.09, { f: 6800, q: 7, vol: 0.09, at: i * 0.1, type: 'bandpass' }); },
  honk: (S) => { [0, 0.18].forEach((a) => S.tone(390, 0.15, { type: 'sawtooth', to: 330, vol: 0.11, lp: 1500, at: a })); },
  thump: (S) => { S.tone(95, 0.34, { to: 38, vol: 0.5 }); S.hiss(0.4, { f: 900, to: 260, vol: 0.18 }); },
  dong: (S) => { S.tone(196, 1.6, { vol: 0.2 }); S.tone(392, 1.1, { vol: 0.09 }); S.tone(521, 0.8, { vol: 0.05 }); },
  beep: (S) => { [0, 0.13, 0.26].forEach((a) => S.tone(1180, 0.08, { type: 'square', vol: 0.09, at: a, lp: 4000 })); },
  splat: (S) => { S.hiss(0.22, { f: 700, to: 260, vol: 0.34, q: 1.4 }); S.tone(260, 0.14, { to: 90, vol: 0.2 }); },
  brush: (S) => S.hiss(0.16, { f: rnd(1300, 2100), to: 900, vol: 0.11, q: 0.8, atk: 0.04 }),
  hammer: (S) => { [0, 0.12, 0.24].forEach((a) => { S.tone(900, 0.05, { type: 'square', to: 300, vol: 0.09, at: a, lp: 2500 }); S.hiss(0.04, { f: 2600, q: 4, vol: 0.18, at: a }); }); },
  boing: (S) => S.tone(180, 0.3, { type: 'triangle', mid: 520, to: 330, vol: 0.24 }),
  wrong: (S) => { S.tone(260, 0.16, { type: 'triangle', vol: 0.22 }); S.tone(208, 0.28, { type: 'triangle', vol: 0.22, at: 0.15 }); },
  paper: (S) => S.hiss(0.24, { f: 3600, to: 2000, vol: 0.12, q: 0.6 }),
  win: (S) => { chime(S, [72, 76, 79, 84], 0.12, { dur: 0.5, vol: 0.2 }); chime(S, [60, 67], 0.24, { dur: 0.9, vol: 0.12 }); S.tone(1046, 1.1, { type: 'triangle', vol: 0.16, at: 0.5 }); },
  aww: (S) => { chime(S, [67, 64, 60], 0.2, { dur: 0.5, vol: 0.18 }); },
};

// ---------- music: note, beats. Chords: root, kind, beats ----------
const NOTE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const midi = (s) => { const m = /^([A-G])(#|b)?(\d)$/.exec(s); return NOTE[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (+m[3] + 1) * 12; };
const tune = (str) => { const a = str.trim().split(/\s+/), out = []; for (let i = 0; i < a.length; i += 2) out.push([a[i] === '-' ? 0 : midi(a[i]), +a[i + 1]]); return out; };
const SONGS = {
  // We Wish You a Merry Christmas
  menu: { bpm: 152, per: 3, sound: 'box', vol: 1,
    mel: tune(`- 2 D4 1  G4 1 G4 .5 A4 .5 G4 .5 F#4 .5  E4 1 E4 1 E4 1  A4 1 A4 .5 B4 .5 A4 .5 G4 .5  F#4 1 D4 1 D4 1  B4 1 B4 .5 C5 .5 B4 .5 A4 .5  G4 1 E4 1 D4 .5 D4 .5  E4 1 A4 1 F#4 1  G4 2 D4 1
      G4 1 G4 1 G4 1  F#4 2 F#4 1  G4 1 F#4 1 E4 1  D4 2 A4 1  B4 1 A4 1 G4 1  D5 1 D4 1 D4 .5 D4 .5  E4 1 A4 1 F#4 1  G4 3`),
    ch: 'G C A D B7 E C/D G G D A D G D C/D G G'.split(' ') },
  // Silent Night
  hush: { bpm: 92, per: 3, sound: 'box', vol: 0.75,
    mel: tune(`G4 1.5 A4 .5 G4 1 E4 3  G4 1.5 A4 .5 G4 1 E4 3  D5 2 D5 1 B4 3  C5 2 C5 1 G4 3  A4 2 A4 1 C5 1.5 B4 .5 A4 1  G4 1.5 A4 .5 G4 1 E4 3  A4 2 A4 1 C5 1.5 B4 .5 A4 1  G4 1.5 A4 .5 G4 1 E4 3
      D5 2 D5 1 F5 1.5 D5 .5 B4 1  C5 3 E5 3  C5 1.5 G4 .5 E4 1 G4 1.5 F4 .5 D4 1  C4 6`),
    ch: 'C C C C G G C C F F C C F F C C G G C C C G C C'.split(' ') },
  // Jingle Bells
  fly: { bpm: 196, per: 4, sound: 'bright', vol: 0.9,
    mel: tune(`G4 1 E5 1 D5 1 C5 1  G4 4  G4 1 E5 1 D5 1 C5 1  A4 4  A4 1 F5 1 E5 1 D5 1  B4 4  G5 1 G5 1 F5 1 D5 1  E5 4
      G4 1 E5 1 D5 1 C5 1  G4 4  G4 1 E5 1 D5 1 C5 1  A4 3 A4 1  A4 1 F5 1 E5 1 D5 1  G5 1 G5 1 G5 1 G5 1  A5 1 G5 1 F5 1 D5 1  C5 2 G5 2
      E5 1 E5 1 E5 2  E5 1 E5 1 E5 2  E5 1 G5 1 C5 1.5 D5 .5  E5 4  F5 1 F5 1 F5 1.5 F5 .5  F5 1 E5 1 E5 1 E5 .5 E5 .5  E5 1 D5 1 D5 1 E5 1  D5 2 G5 2
      E5 1 E5 1 E5 2  E5 1 E5 1 E5 2  E5 1 G5 1 C5 1.5 D5 .5  E5 4  F5 1 F5 1 F5 1.5 F5 .5  F5 1 E5 1 E5 1 E5 .5 E5 .5  G5 1 G5 1 F5 1 D5 1  C5 4`),
    ch: 'C C C F F G G C C C C F F G G C C C C C F C D G C C C C F C G C'.split(' ') },
  // Deck the Halls
  shop: { bpm: 144, per: 4, sound: 'wood', vol: 0.85,
    mel: tune(`G5 1.5 F5 .5 E5 1 D5 1  C5 1 D5 1 E5 1 C5 1  D5 .5 E5 .5 F5 .5 D5 .5 E5 1.5 D5 .5  C5 1 B4 1 C5 2
      G5 1.5 F5 .5 E5 1 D5 1  C5 1 D5 1 E5 1 C5 1  D5 .5 E5 .5 F5 .5 D5 .5 E5 1.5 D5 .5  C5 1 B4 1 C5 2
      D5 1.5 E5 .5 F5 1 D5 1  E5 1.5 F5 .5 G5 1 D5 1  E5 .5 F#5 .5 G5 1 A5 .5 B5 .5 C6 1  B5 1 A5 1 G5 2
      G5 1.5 F5 .5 E5 1 D5 1  C5 1 D5 1 E5 1 C5 1  A5 .5 A5 .5 A5 .5 A5 .5 G5 1.5 F5 .5  E5 1 D5 1 C5 2`),
    ch: 'C C G C C C G C G C G G C C F C'.split(' ') },
};
const TRIAD = { C: [48, 64, 67], D: [50, 66, 69], E: [52, 64, 67], F: [53, 65, 69], G: [43, 62, 67], A: [45, 64, 69], B7: [47, 63, 69], 'C/D': [48, 64, 66] };
const Music = {
  want: '', cur: '', i: 0, next: 0, bar: 0, barAt: 0, timer: 0,
  play(n) { this.want = n; },
  start() { clearInterval(this.timer); this.timer = setInterval(() => this.pump(), 90); },
  note(m, at, len, snd, v) {
    const f = 440 * Math.pow(2, (m - 69) / 12), o = (x) => Object.assign({ at, bus: Snd.mus }, x);
    if (snd === 'box') { Snd.tone(f * 2, Math.max(1.1, len * 1.4), o({ vol: 0.2 * v })); Snd.tone(f * 6.02, 0.16, o({ vol: 0.045 * v })); }
    else if (snd === 'bright') { Snd.tone(f, Math.max(0.4, len), o({ type: 'triangle', vol: 0.3 * v })); Snd.tone(f * 3, 0.24, o({ vol: 0.08 * v })); }
    else { Snd.tone(f, 0.34, o({ type: 'triangle', vol: 0.34 * v })); Snd.tone(f * 4, 0.07, o({ vol: 0.12 * v })); }
  },
  pump() {
    const S = Snd; if (!S.ctx || S.ctx.state !== 'running') return; const now = S.ctx.currentTime;
    if (this.want !== this.cur) { this.cur = this.want; this.i = 0; this.bar = 0; this.next = this.barAt = now + 0.25; }
    const s = SONGS[this.cur]; if (!s) return; const b = 60 / s.bpm;
    if (this.next < now - 1) { this.i = 0; this.bar = 0; this.next = this.barAt = now + 0.1; }
    while (this.next < now + 0.35 && this.i < s.mel.length) { const [m, d] = s.mel[this.i++]; if (m) this.note(m, Math.max(0, this.next - now), d * b, s.sound, s.vol); this.next += d * b; }
    while (this.barAt < now + 0.35 && this.bar < s.ch.length) {
      const t = TRIAD[s.ch[this.bar++]], a = Math.max(0, this.barAt - now), v = 0.13 * s.vol;
      S.tone(440 * Math.pow(2, (t[0] - 69) / 12), b * 1.6, { at: a, bus: S.mus, type: 'triangle', vol: v * 1.7 });
      for (let q = 1; q < s.per; q++) if (s.per === 3 || q % 2 === 0 || s.sound === 'bright') for (const m of [t[1], t[2]]) S.tone(440 * Math.pow(2, (m - 69) / 12), b * 0.8, { at: a + q * b, bus: S.mus, vol: v * 0.7 });
      this.barAt += b * s.per;
    }
    if (this.i >= s.mel.length && this.bar >= s.ch.length) { const e = Math.max(this.next, this.barAt) + (s.sound === 'box' && s.per === 3 && s.bpm < 100 ? b * 3 : 0); if (now > e - 0.3) { this.i = 0; this.bar = 0; this.next = this.barAt = e; } }
  },
};
