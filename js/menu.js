'use strict';
// The start: three presents on a snowy hill. Pick a box and you are that character.

const NIGHT = { dir: [-0.55, 0.85, 0.7], key: '#a9c2ff', keyK: 0.95, sky: '#5a78c8', skyK: 0.62, gnd: '#4a4a86', gndK: 0.5, top: '#0a1538', mid: '#3c62ab', low: '#7fa3da', fog: '#3d5f9f', rim: '#b9d2ff', rimK: 1.0, stars: 1, vig: 0.5 };
const hillY = (x, z) => Math.sin(x * 0.32 + 1) * 0.16 + Math.cos(z * 0.4) * 0.12 + (z < -3 ? (z + 3) * (z + 3) * -0.012 : 0);
const CREW = [
  { id: 'santa', name: 'Santa', say: 'Sneak in. Shhh!', go: 'map', paper: 0, col: '#d7263d' },
  { id: 'reindeer', name: 'Reindeer', say: 'Fly the sleigh!', go: 'flights', paper: 1, col: '#c9862a' },
  { id: 'elf', name: 'Elf', say: 'Make the toys!', go: 'days', paper: 2, col: '#1f8a55' },
];
function openBox(i, lift) { // a present with the lid off
  const [a, b] = GIFTS[i], A = mt(a, 'plain', { p: ['dot', 'stars', 'stripe'][i % 3], s: 2.1, c2: mixHex(a, '#ffffff', 0.42), g: 0.3 }), B = mt(b, 'shine', { g: 0.45 }), IN = mt(mixHex(a, '#000000', 0.35), 'cloth'), w = 1.9, h = 1.12, d = 1.5;
  block(A, 0, h / 2, d / 2, w, h, 0.08, 0.03); block(IN, 0, h / 2, -d / 2, w, h, 0.08, 0.03); for (const s of [-1, 1]) block(A, s * w / 2, h / 2, 0, 0.08, h, d, 0.03); block(IN, 0, 0.05, 0, w, 0.06, d, 0.02);
  block(B, 0, h / 2, d / 2 + 0.03, 0.3, h + 0.02, 0.06, 0.02); for (const s of [-1, 1]) block(B, s * (w / 2 + 0.03), h / 2, 0, 0.06, h + 0.02, 0.28, 0.02);
  P.push(); P.move(0.0, 0.62 + lift * 0.1, -d / 2 - 0.42); P.rx(1.15 - lift * 0.1); block(A, 0, 0, 0, w + 0.2, 0.26, d + 0.2, 0.05); block(B, 0, 0.01, 0, 0.3, 0.28, d + 0.22, 0.04); block(B, 0, 0.01, 0, w + 0.22, 0.28, 0.28, 0.04); P.pop();
}
let _title = null, _titleK = 0;
function titleArt() {
  const k = G.k * G.dpr; if (_title && _titleK === k) return _title; _titleK = k;
  return (_title = layer(1040, 190, (c) => {
    const word = 'Christmas Eve Crew', px = 108; c.font = font(px); let w = 0; for (const ch of word) w += c.measureText(ch).width; let x = 520 - w / 2; const L = [...word].map((ch, i) => { const cw = c.measureText(ch).width, q = (x + cw / 2 - 520) / 520, o = { ch, x: x + cw / 2, y: 104 + q * q * 26 - (i % 2) * 4, r: q * 0.1 }; x += cw; return o; });
    const each = (f) => L.forEach((l) => { c.save(); c.translate(l.x, l.y); c.rotate(l.r); c.textAlign = 'center'; c.textBaseline = 'middle'; f(l.ch); c.restore(); });
    c.lineJoin = 'round'; each((h) => { c.strokeStyle = 'rgba(8,16,46,.55)'; c.lineWidth = 30; c.strokeText(h, 0, 9); }); each((h) => { c.strokeStyle = '#7d1022'; c.lineWidth = 20; c.strokeText(h, 0, 5); }); each((h) => { c.strokeStyle = '#d7263d'; c.lineWidth = 18; c.strokeText(h, 0, 0); });
    each((h) => { const g = c.createLinearGradient(0, -50, 0, 50); g.addColorStop(0, '#ffffff'); g.addColorStop(0.55, '#fff4dc'); g.addColorStop(1, '#ffd98f'); c.fillStyle = g; c.fillText(h, 0, 0); });
  }));
}
G.scenes.menu = {
  enter() { Music.play('menu'); this.t = 0; this.up = [0, 0, 0]; this.over = -1; this.pickd = -1; if (!this.bk) this.bk = [0, 1, 2, 3, 4, 5].map((i) => R.bake(() => house(i, { w: 2.6 + (i % 3) * 0.4 }))).concat([0, 1, 2].map((i) => R.bake(() => pine(2.6 + i * 0.7, 1, i)))); },
  update(dt) { this.t += dt; for (let i = 0; i < 3; i++) { const want = this.pickd === i ? 1.5 : this.over === i ? 1 : 0; this.up[i] += (want - this.up[i]) * Math.min(1, dt * 9); } },
  draw(c, dt) {
    const d = 10.4, fov = 0.52, half = Math.tan(fov / 2) * d * G.W / G.H, gap = Math.min(3.25, half * 0.63), s = gap / 3.1, sway = Math.sin(this.t * 0.25) * 0.22;
    R.begin({ eye: [sway, 2.7, d], at: [0, 1.95, 0], fov, far: 120 });
    put(Geo.land('menu', 90, 60, 70, 50, (x, z) => hillY(x, z)), SNOW, 0, 0, -12);
    // the village behind
    const V0 = [[-13, -17, 0, 0.5], [-8.2, -14, 1, 0.3], [-3.6, -18, 2, 0.1], [1.4, -15.5, 3, -0.1], [6.3, -18, 4, -0.2], [10.4, -14, 5, -0.4], [15.5, -18, 0, -0.5], [-18, -21, 3, 0.4], [20, -23, 1, -0.4]];
    for (const [x, z, k, r] of V0) { P.push(); P.move(x, -1.15 + (z + 14) * 0.12, z); P.ry(r); P.size(1.25); R.stamp(this.bk[k]); P.pop(); }
    [[-6.6, -4, 6], [-7.9, -5.6, 8], [6.9, -4.2, 7], [8.2, -5.6, 6], [-11.4, -9, 7], [12, -9, 8], [-5.4, -11, 7], [4.1, -11, 6], [0, -12.4, 8]].forEach(([x, z, k], i) => { P.push(); P.move(x, hillY(x, z) - 0.05, z); P.ry(i); R.stamp(this.bk[k]); P.pop(); });
    smoke(-7.2, 3.1, -14, 1.3); smoke(2.4, 2.8, -15.5, 1.3); smoke(11.2, 3.1, -14, 1.3);
    for (const q of [-1, 1]) { lampPost(q * gap * 0.5, -1.35, 2.5); R.light(q * gap * 0.5, 2.6, -0.6, 6.5, '#ffb765', 1.5); }
    R.light(0, 1.6, 4.4, 9, '#ffc58a', 0.95);
    CREW.forEach((q, i) => {
      const x = (i - 1) * gap, u = this.up[i], wob = Math.sin(this.t * 2 + i * 2) * 0.03; P.push(); P.move(x, hillY(x, 0) - 0.02, 0); P.size(s); P.ry((1 - i) * 0.1); openBox(q.paper, u);
      P.push(); P.move(0, 0, 0.05);
      if (i === 0) { P.move(0, 0.12 + u * 0.55 + wob, 0); P.size(1.08); santa({ wave: u > 0.4, nolegs: 1, mood: u > 0.4 ? 'open' : '', turn: Math.sin(this.t * 0.7) * 0.18, hands: u > 0.4 ? 0 : [[-0.5, 0.72, 0.6], [0.5, 0.72, 0.6]] }); }
      if (i === 1) { P.move(0, -0.2 + u * 0.5 + wob, -0.6); P.size(1.1); deer({ bust: 1, scarf: '#1f7d52', mood: u > 0.4 ? 'open' : 'smile', turn: Math.sin(this.t * 0.8 + 1) * 0.2, tip: Math.sin(this.t * 1.1) * 0.06, glow: 0.25 + u * 0.3 }); }
      if (i === 2) { P.move(0, 0.42 + u * 0.55 + wob, 0.05); elf({ id: 2, hair: '#b5532a', scale: 1.42, nolegs: 1, wave: u > 0.4, mood: u > 0.4 ? 'open' : 'smile', turn: Math.sin(this.t * 0.9 + 2) * 0.2, hands: u > 0.4 ? 0 : [[-0.26, 0.24, 0.36], [0.26, 0.24, 0.36]] }); }
      P.pop(); P.pop(); R.glow(x, 1.3 * s, 0.1, 1.6 * s, '#ffc36a', 0.10 + u * 0.16);
    });
    R.end(Object.assign({}, NIGHT, { at: [0, 0.6, 0], r: 8.5, aurora: 0.9, moon: [0.62, 0.42, -1], fogD: 0.016 }));
    Snow.draw(c, dt, { wind: 0.01 }); Bits.draw(c);
    const tw = Math.min(1040, G.W - 150), y0 = 14 + Math.sin(this.t * 1.3) * 3; c.drawImage(titleArt(), (G.W - tw) / 2, y0, tw, tw * 190 / 1040);
    // the three boxes as buttons, with their names
    let over = -1; const go1 = [];
    CREW.forEach((q, i) => {
      const x = (i - 1) * gap, a = R.project(x - 1.2 * s, 2.75 * s, 0.4), b = R.project(x + 1.2 * s, -0.05, 0.9), z = zone('crew' + i, a[0], a[1], b[0] - a[0], Math.min(G.H - 20, b[1] + 84) - a[1], { key: ['Digit' + (i + 1), 'Numpad' + (i + 1)] }); if (z) over = i; if (z === 2) go1.push(i);
      const p = R.project(x, 0, 0.9), w = Math.min(290, (b[0] - a[0]) * 1.02), hy = Math.min(G.H - 112, p[1] + 10), lift = this.up[i] * 6;
      box(c, p[0] - w / 2, hy + 7 - lift, w, 94, 22, mixHex(q.col, '#000000', 0.42)); box(c, p[0] - w / 2, hy - lift, w, 94, 22, q.col); if (this.over === i) { c.strokeStyle = C.gold; c.lineWidth = 5; rrPath(c, p[0] - w / 2, hy - lift, w, 94, 22); c.stroke(); }
      txt(c, q.name, p[0], hy + 32 - lift, 44, C.white, { max: w - 24 }); const n = starSum(q.id); if (n) { star(c, p[0] - 24, hy + 70 - lift, 13, C.gold); txt(c, String(n), p[0] + 12, hy + 71 - lift, 27, C.cream); } else txt(c, q.say, p[0], hy + 70 - lift, 25, '#fff1d6', { max: w - 24 });
    });
    txt(c, 'Who do you want to be?', G.W / 2, y0 + tw * 190 / 1040 + 14, 40, C.snow, { o: 'rgba(11,22,54,.6)', ow: 9 });
    if (over !== this.over && over >= 0 && this.pickd < 0) Snd.play('pop'); if (this.pickd < 0) this.over = over;
    if (go1.length && this.pickd < 0 && !G.tr) { const i = go1[0]; this.pickd = i; const p = R.project((i - 1) * gap, 1.6 * s, 0.4); Bits.burst(p[0], p[1], 46, { v: 420, up: 180, cols: PARTY, each: { k: 'strip' } }); Snd.play('put'); go(CREW[i].go, {}, [p[0], p[1]]); }
    corner(c, false);
  },
};
