'use strict';
// Santa's night: load the sleigh in the workshop, then nine houses. Tiptoe near anyone asleep. If they wake up: hide!
// Rooms are 12 wide (x) and 6.4 deep (z). The back wall is at z = -3.2.

const RX = 5.75, ZB = -2.75, ZF = 3.05, SR = 0.34, WALK = 2.75, TIP = 1.3;
const SIZE = { couch: [1.3, 0.5], chair: [0.5, 0.48], table: [0.52, 0.52], shelf: [0.95, 0.3], clock: [0.42, 0.3], plant: [0.28, 0.28], lamp: [0.2, 0.2], tree: [0.62, 0.5], fire: [1.1, 0.35], cat: [0.45, 0.4], dog: [0.62, 0.48], parrot: [0.24, 0.24], kid: [0.42, 0.95], bench: [1.0, 0.5], crate: [0.45, 0.45] };
const LOOKS = [
  { wall: '#46708c', wall2: '#e8d9b8', floor: '#a9713f', rug: '#b8433a', rug2: '#f0d9a8', cur: '#b8433a' }, { wall: '#7d8f5a', wall2: '#f3e6c4', floor: '#8f5f38', rug: '#2f6f86', rug2: '#f3e6c4', cur: '#d99a3a' },
  { wall: '#a8584a', wall2: '#f7dfb8', floor: '#9b6a42', rug: '#3a5f8a', rug2: '#f7dfb8', cur: '#2f6f5a' }, { wall: '#5a5f96', wall2: '#e6dcf5', floor: '#a9713f', rug: '#8a4f8f', rug2: '#f5e2c0', cur: '#8a4f8f' },
];
// what: kind, x, z, extra. need: where presents go. zone: how far away they can hear you walk
const HOUSES9 = [
  { who: 'The Parkers', tip: 'Go slowly inside the circle. The cat is asleep!', look: 0, fire: -4.1, tree: 4.6, near: [['cat', 0.5, -1.2, 1.9]], put: [['couch', -2.2, 1.9], ['shelf', 1.9, -2.85], ['plant', -5.4, 2.7], ['lamp', 5.4, 1.6]], treat: [2.9, 1.8], need: ['tree'], rug: [0.3, 0.7] },
  { who: 'The Chens', tip: 'Do not step on the toys. They squeak!', look: 1, fire: 4.0, tree: -4.7, near: [['dog', -0.5, 0.1, 2.1]], put: [['couch', 2.7, 2.0], ['plant', 5.4, 0.2], ['shelf', 1.3, -2.85]], toys: [['duck', 1.9, -1.0], ['duck', -2.6, 1.7], ['bells', -2.9, -0.6]], treat: [-4.4, 2.0], need: ['tree', ['stocking', -1.6]], rug: [-0.5, 0.2] },
  { who: 'The Okafors', tip: 'Loose floor boards creak. Walk around them!', look: 2, fire: -4.2, tree: 4.7, near: [['cat', 2.2, -0.9, 1.9], ['cat', -1.6, 1.3, 1.7]], put: [['chair', -4.6, 1.9], ['lamp', -5.4, 2.8], ['shelf', -1.6, -2.85]], boards: [[0.1, -1.6], [0.3, -0.7], [0.5, 0.4], [-2.9, 0.2]], treat: [4.5, 2.2], need: ['tree', ['stocking', 0.8]], rug: [1.6, 1.2] },
  { who: 'The Rossis', tip: 'Leo wanted to stay up to see you. Be extra quiet!', look: 3, fire: -4.2, tree: 4.8, near: [['kid', 2.2, -0.6, 2.2, { skin: SKIN[0], hairKind: 'mop', hair: '#6b3a20', bag: '#2f7fe0', top: '#d7263d' }], ['cat', -1.3, -1.5, 1.6]], put: [['couch', -3.0, 1.9], ['plant', 5.4, 2.6], ['lamp', 0.2, -2.7]], boards: [[-0.2, 0.7], [0.0, 1.9], [3.9, 0.6]], toys: [['blocks', 1.1, 1.9]], treat: [4.6, 1.9], need: ['tree', ['bed', 2.2, 1.0]], rug: [-0.4, 0.4] },
  { who: 'The Singhs', tip: 'When the clock goes DONG, nobody can hear you!', look: 0, fire: 4.2, tree: -4.7, near: [['dog', 1.6, -0.3, 2.1], ['kid', -2.6, 0.2, 2.2, { skin: SKIN[1], hairKind: 'long', hair: '#1d1412', bag: '#8a58d6', top: '#ffc930' }]], put: [['clock', -0.3, -2.8], ['chair', 4.9, 1.9], ['plant', -5.4, 2.7]], boards: [[-0.5, -1.7], [-0.5, -0.8], [-0.5, 0.1], [-0.5, 1.0], [-0.5, 1.9], [-0.5, 2.7]], treat: [-4.5, 1.6], need: ['tree', ['stocking', 1.7], ['bed', -2.6, 1.8]], rug: [1.4, 1.2], chime: 1 },
  { who: 'The Tremblays', tip: 'Watch out for the little robot. It beeps if it bumps you!', look: 1, fire: -4.2, tree: 4.8, near: [['parrot', 0.4, -1.8, 2.0], ['kid', 2.7, 0.0, 2.1, { skin: SKIN[5], hairKind: 'bunches', hair: '#c9632a', bag: '#36ad5c', top: '#59b7ff' }]], put: [['couch', -2.7, 0.6], ['lamp', 5.4, 2.8], ['plant', -5.4, 2.6]], vac: [[-3.8, 2.2], [3.6, 2.2]], boards: [[-1.0, -1.2], [1.4, -0.9], [3.9, -0.9]], treat: [5.0, 1.2], need: ['tree', ['stocking', 1.9], ['bed', 2.7, 1.6]], rug: [-0.2, 1.6] },
  { who: 'The Kims', tip: 'Uh oh. Nobody tidied up the toys!', look: 2, fire: 4.2, tree: -4.7, near: [['dog', 0.8, -0.5, 2.2], ['cat', -2.6, -1.2, 1.9]], put: [['couch', -1.6, 2.4], ['shelf', 2.0, -2.85], ['lamp', 5.4, 0.4]], toys: [['duck', 2.8, 0.2], ['blocks', 2.5, 1.7], ['bells', 0.8, 1.2], ['duck', -0.8, 0.5], ['duck', -2.2, 0.6], ['bells', -0.8, -1.7], ['blocks', -3.8, 0.4], ['duck', -4.0, 1.9]], treat: [-5.0, 2.5], need: ['tree', ['stocking', -1.9], ['stocking', -0.4]], rug: [0.6, 0.3] },
  { who: 'The Garcias', tip: 'Two kids, one parrot, one robot. You can do it!', look: 3, fire: -4.3, tree: 4.8, near: [['kid', -0.9, -0.8, 2.0, { skin: SKIN[3], hairKind: 'curls', hair: '#2a1a14', bag: '#ff7fb0', top: '#8a58d6' }], ['kid', 2.2, 0.05, 2.0, { skin: SKIN[3], hairKind: 'long', hair: '#2a1a14', bag: '#ffc930', top: '#36ad5c' }], ['parrot', 0.9, -2.2, 1.7]], put: [['clock', 2.9, -2.8], ['chair', -4.8, 2.0]], vac: [[-2.6, 2.7], [3.2, 2.7]], boards: [[-2.5, -0.2], [0.7, 0.4]], toys: [['duck', -2.4, 1.5], ['bells', -3.4, 0.3]], treat: [5.1, 1.5], need: ['tree', ['bed', -0.9, 0.9], ['bed', 2.2, 1.6]], rug: [0.6, 1.3], chime: 1 },
  { who: 'The last house', tip: 'The last house is YOUR house! Shhh...', look: 0, fire: 4.2, tree: -4.8, near: [['kid', -1.7, -0.4, 2.2, { skin: SKIN[1], hairKind: 'long', hair: '#1d1412', bag: '#d7263d', top: '#2a8f5d', pat: 'dot', ps: 9 }], ['dog', 1.6, 0.4, 2.0], ['cat', 1.1, -1.7, 1.6]], put: [['clock', 0.1, -2.8], ['couch', -4.0, 2.3], ['plant', 5.4, 2.7]], vac: [[-0.4, 2.75], [4.4, 2.75]], boards: [[-0.2, -1.1], [-0.2, 0.1], [-3.4, -0.6]], toys: [['duck', 3.3, 1.2], ['blocks', -0.1, 1.5], ['bells', -3.3, 0.7]], treat: [-5.1, 0.6], need: ['tree', ['stocking', -1.7], ['stocking', 2.4], ['bed', -1.7, 1.25]], rug: [0.4, 0.6], chime: 1 },
];
const FACE = { cat: ['meow', 'Meow?'], dog: ['bark', 'Woof?'], parrot: ['squawk', 'Who is it?'], kid: ['huh', 'Santa?'] };

// ---------- walking around things ----------
function walls(p, rects, r = SR) {
  p.x = clamp(p.x, -RX + r, RX - r); p.z = clamp(p.z, ZB + r, ZF - r * 0.4);
  for (let k = 0; k < 2; k++) for (const q of rects) { const nx = clamp(p.x, q.x - q.w, q.x + q.w), nz = clamp(p.z, q.z - q.d, q.z + q.d), dx = p.x - nx, dz = p.z - nz, d = Math.hypot(dx, dz); if (d < r) { if (d > 1e-4) { p.x = nx + dx / d * r; p.z = nz + dz / d * r; } else { const a = [p.x - (q.x - q.w), q.x + q.w - p.x, p.z - (q.z - q.d), q.z + q.d - p.z], m = a.indexOf(Math.min(...a)); if (m === 0) p.x = q.x - q.w - r; if (m === 1) p.x = q.x + q.w + r; if (m === 2) p.z = q.z - q.d - r; if (m === 3) p.z = q.z + q.d + r; } } }
}
function walk(p, dt, speed, rects) { // moves p from the keys or a finger; returns how fast it really goes
  const i = moveInput(), v = i.mag ? speed : 0; p.vx = lerp(p.vx || 0, i.x * v, Math.min(1, dt * 14)); p.vz = lerp(p.vz || 0, i.y * v, Math.min(1, dt * 14)); const ox = p.x, oz = p.z; p.x += p.vx * dt; p.z += p.vz * dt; walls(p, rects);
  const s = Math.hypot(p.x - ox, p.z - oz) / Math.max(dt, 1e-4); if (i.mag && s > 0.05) { const want = Math.atan2(i.x, i.y); let d = want - p.dir; d = Math.atan2(Math.sin(d), Math.cos(d)); p.dir += d * Math.min(1, dt * 12); }
  p.amp = lerp(p.amp || 0, s > 0.15 ? 1 : 0, Math.min(1, dt * 10)); p.ph = (p.ph || 0) + s * dt * 4.6; return s;
}
function roomCam(p, w = 6.1) { const as = G.W / G.H, half = Math.tan(0.265) * 12.2 * as, room = Math.max(0, w + 0.35 - half), x = clamp(p.x * 0.8, -room, room); return { eye: [x * 0.86, 8.7, 9.7], at: [x, 0.42, -0.42], fov: 0.53, far: 80 }; }
function floorRing(c, x, z, r, col, a, lw, fill) { c.beginPath(); for (let i = 0; i <= 44; i++) { const t = i / 44 * TAU, q = R.project(x + Math.sin(t) * r, 0.02, z + Math.cos(t) * r); c[i ? 'lineTo' : 'moveTo'](q[0], q[1]); } c.globalAlpha = a; if (fill) { c.fillStyle = col; c.fill(); } if (lw) { c.strokeStyle = col; c.lineWidth = lw; c.stroke(); } c.globalAlpha = 1; }
function shell(L, warm) { // floor, three walls, snow on top
  block(mt(L.floor, 'matte', { p: 'plank', s: 1 }), 0, -0.1, 0, 12.2, 0.2, 6.7, 0.02); const W = mt(L.wall, 'matte', { p: 'paper', s: 1, c2: L.wall2 }), S = mt(L.wall2, 'cloth');
  block(W, 0, 1.75, -3.35, 12.4, 3.5, 0.3, 0.02); for (const s of [-1, 1]) { block(W, s * 6.2, 1.45, 0, 0.3, 2.9, 6.9, 0.02); block(S, s * 6.03, 0.24, 0, 0.06, 0.48, 6.6, 0.01); block(SNOW, s * 6.22, 2.98, 0, 0.5, 0.24, 7.1, 0.11); }
  block(S, 0, 0.24, -3.18, 12.1, 0.48, 0.08, 0.01); block(S, 0, 0.92, -3.18, 12.1, 0.06, 0.07, 0.01); block(WOODD, 0, -0.32, 3.42, 12.8, 0.5, 0.2, 0.04);
}
function bubble(c, x, y, s, px = 26, col = C.ink) { c.font = font(px); const w = c.measureText(s).width + 32; const bx = clamp(x - w / 2, 10, G.W - w - 10); box(c, bx, y - 44, w, 46, 18, '#ffffff'); poly(c, [x - 9, y, x + 9, y, x, y + 13], '#ffffff'); txt(c, s, bx + w / 2, y - 20, px, col); }
const waitDir = (p, x, z, dt) => { const d = Math.atan2(Math.sin(Math.atan2(x, z) - p.dir), Math.cos(Math.atan2(x, z) - p.dir)); p.dir += d * Math.min(1, dt * 8); };

// ---------- the houses ----------
G.scenes.house = {
  canPause: true, back: 'map',
  enter(d) { this.n = d.n || 0; this.hearts = d.hearts || 3; Music.play('hush'); this.setup(); },
  restart() { enter('house', { n: this.n }); },
  setup() {
    const H = this.H = HOUSES9[this.n], L = this.L = LOOKS[H.look]; this.t = 0; this.over = null; this.woke = 0; this.ate = false; this.phase = 'in'; this.pt = 0; this.rings = []; this.fly = []; this.say = null; this.mask = 0; this.chimeT = 9; this.lastTap = 0; this.hint = 0;
    this.home = { x: H.fire, z: -1.85 }; this.p = { x: H.fire, z: -1.85, dir: 0, vx: 0, vz: 0, ph: 0, amp: 0 };
    this.sl = H.near.map(([k, x, z, r, o], i) => ({ k, x, z, r, o: Object.assign({ id: i + 3 }, o), wake: 0, up: 0, stir: 0 }));
    this.rects = [['fire', H.fire, -2.95], ['tree', H.tree, -2.25], ...H.put, ['table', ...H.treat], ...H.near].map(([k, x, z]) => ({ k, x, z: z + (k === 'kid' ? 0.2 : 0), w: SIZE[k][0], d: SIZE[k][1] }));
    this.toys = (H.toys || []).map(([k, x, z]) => ({ k, x, z, cool: 0, hop: 0, r: rnd(TAU) })); this.boards = (H.boards || []).map(([x, z]) => ({ x, z, on: false, dip: 0 }));
    this.vac = H.vac ? { a: H.vac[0], b: H.vac[1], t: 0.5, d: 1, x: 0, z: 0, stop: 0, dir: 0 } : null; if (this.vac) this.moveVac(0);
    this.need = H.need.map((q, i) => q === 'tree' ? { k: 'tree', x: H.tree - Math.sign(H.tree) * 0.55, z: -1.35, gx: H.tree - Math.sign(H.tree) * 0.8, gz: -1.78, gy: 0, i, on: 0, done: false } : q[0] === 'stocking' ? { k: 'stocking', x: q[1], z: -2.15, gx: q[1], gz: -3.0, gy: 1.2, i, on: 0, done: false } : { k: 'bed', x: q[1], z: q[2] + 0.25, gx: q[1] + 0.25, gz: q[2] - 0.12, gy: 0, i, on: 0, done: false });
    // hiding places: beside the tree, behind anything big
    this.hides = [{ x: H.tree - Math.sign(H.tree) * 0.62, z: -2.35, dir: 0, gx: H.tree - Math.sign(H.tree) * 0.9, gz: -1.75 }]; for (const [k, x, z] of H.put) if (k === 'couch') this.hides.push({ x: x - 0.3, z: z + 0.86 > 2.95 ? z - 0.86 : z + 0.86, dir: z + 0.86 > 2.95 ? Math.PI : 0, gx: x - 0.3, gz: z + 0.86 > 2.95 ? z - 0.95 : z + 0.95 }); else if (k === 'chair') this.hides.push({ x, z: z - 0.85, dir: 0, gx: x, gz: z - 0.95 }); else if (k === 'clock') this.hides.push({ x: x + 0.78, z: -2.55, dir: 0, gx: x + 0.78, gz: -2.2 }); else if (k === 'shelf') this.hides.push({ x: x + 1.28, z: -2.6, dir: 0, gx: x + 1.28, gz: -2.2 });
    this.hides.push({ x: H.fire, z: -2.35, dir: 0, gx: H.fire, gz: -1.95, fire: true }); this.hid = null; this.alarm = null;
    const busy = [H.fire, H.tree, ...H.put.filter((q) => q[2] < -2).map((q) => q[1]), ...this.need.filter((q) => q.k === 'stocking').map((q) => q.x)]; this.deco = [-5, -3.6, -2.2, -0.7, 0.8, 2.3, 3.7, 5].filter((x) => busy.every((b) => Math.abs(b - x) > 1.55));
    this.room = R.bake(() => { shell(L); P.push(); P.move(H.rug[0], 0.012, H.rug[1]); put(Geo.cyl(1), mt(L.rug, 'cloth', { p: 'rug', s: 1.35, c2: L.rug2 }), 0, 0, 0, 1.75, 0.02, 1.15); P.pop(); this.deco.forEach((x, i) => { P.push(); if (i % 2 === 0) { P.move(x, 1.92, -3.14); Props.window(); Props.curtain(L.cur); } else { P.move(x, 1.9, -3.16); Props.frame(L.rug, i); P.move(0.5, 0.4, 0); P.size(0.7); Props.frame(L.cur, i + 1); } P.pop(); }); });
  },
  moveVac(dt) { const v = this.vac; if (v.stop > 0) { v.stop -= dt; return; } const len = dist(v.a[0], v.a[1], v.b[0], v.b[1]); v.t += v.d * dt * 0.95 / len; if (v.t > 1) { v.t = 1; v.d = -1; } if (v.t < 0) { v.t = 0; v.d = 1; } const ox = v.x, oz = v.z; v.x = lerp(v.a[0], v.b[0], v.t); v.z = lerp(v.a[1], v.b[1], v.t); if (dt) v.dir = Math.atan2(v.x - ox, v.z - oz); },
  noise(x, z, r, amt) { this.rings.push({ x, z, r, t: 0 }); if (this.mask > 0) return; for (const s of this.sl) if (dist(x, z, s.x, s.z) < r + s.r * 0.45) this.wake(s, amt); },
  wake(s, amt) { if (this.alarm || this.phase !== 'go' || this.mask > 0) return; s.wake = Math.min(100, s.wake + amt); s.hush = 0.9; if (s.wake >= 100) { this.alarm = { s, t: this.n < 3 ? 4.6 : this.n < 6 ? 4.0 : 3.5, look: 0, tick: 9 }; this.woke++; s.up = 1; this.hid = null; Snd.play(FACE[s.k][0]); Snd.play('alarm'); G.shake = 6; } },
  update(dt) {
    this.t += dt; const p = this.p; for (const r of this.rings) r.t += dt; this.rings = this.rings.filter((r) => r.t < 0.8); for (const t of this.toys) { t.cool = Math.max(0, t.cool - dt); t.hop = Math.max(0, t.hop - dt * 2.4); }
    for (const f of this.fly) f.t += dt * 1.9; this.fly = this.fly.filter((f) => { if (f.t >= 1) { f.n.shown = true; Snd.play('put'); const q = R.project(f.n.gx, f.n.gy + 0.4, f.n.gz); Bits.burst(q[0], q[1], 18, { v: 200, each: { k: 'star' }, cols: ['#ffc94d', '#ffffff', '#ff9ee0'] }); return false; } return true; });
    if (this.phase === 'in') { this.pt += dt; if (this.pt > 0.95) { this.phase = 'go'; Snd.play('thump'); } return; }
    if (this.phase === 'out') { this.pt += dt; if (this.pt > 1.25 && !this.over) this.finish(); return; }
    if (this.over) return;
    if (this.vac) this.moveVac(dt);
    // the grandfather clock covers every sound
    if (this.H.chime && !this.alarm) { this.mask = Math.max(0, this.mask - dt); this.chimeT -= dt; if (this.chimeT <= 0) { this.mask = 5.2; this.chimeT = 13; this.dong = 0; } if (this.mask > 0) { this.dong -= dt; if (this.dong <= 0) { Snd.play('dong'); this.dong = 0.86; } } }
    if (this.alarm) return this.scare(dt);
    const tip = this.tip = key('Space', 'ShiftLeft', 'ShiftRight') || this.tipBtn, stick = [...G.ptr.values()].some((q) => q.stick && !q.ui), soft = stick && moveInput().mag < 0.62, sneaky = tip || soft; this.sneaky = sneaky;
    const s = walk(p, dt, sneaky ? TIP : WALK, this.rects); p.sn = lerp(p.sn || 0, sneaky ? 1 : 0, Math.min(1, dt * 10));
    if (s > 0.2) { this.lastTap += s * dt; if (this.lastTap > (sneaky ? 0.42 : 0.62)) { this.lastTap = 0; Snd.play(sneaky ? 'tip' : 'step'); if (!sneaky) this.rings.push({ x: p.x, z: p.z, r: 0.75, t: 0, soft: 1 }); } }
    for (const q of this.sl) { const d = dist(p.x, p.z, q.x, q.z), inside = d < q.r; q.inside = inside; if (inside && s > 0.4 && this.mask <= 0) { if (!sneaky) this.wake(q, dt * (52 + 60 * (1 - d / q.r))); else if (d < 0.95) this.wake(q, dt * 7); } q.hush = Math.max(0, (q.hush || 0) - dt); if (!q.hush && !q.up) q.wake = Math.max(0, q.wake - dt * 14); if (this.alarm) return; }
    for (const t of this.toys) if (!t.cool && dist(p.x, p.z, t.x, t.z) < 0.46) { t.cool = 1.6; t.hop = 1; const a = Math.atan2(t.x - p.x, t.z - p.z), q = { x: t.x + Math.sin(a) * 0.55, z: t.z + Math.cos(a) * 0.55 }; walls(q, this.rects, 0.2); t.x = q.x; t.z = q.z; Snd.play(t.k === 'duck' ? 'duck' : t.k === 'bells' ? 'ding' : 'clack'); this.noise(t.x, t.z, 2.7, 46); }
    for (const b of this.boards) { const on = Math.abs(p.x - b.x) < 0.56 && Math.abs(p.z - b.z) < 0.34; if (on && !b.on) { Snd.play('creak'); this.noise(b.x, b.z, sneaky ? 1.7 : 2.8, sneaky ? 26 : 46); b.dip = 1; } b.on = on; b.dip = Math.max(0, b.dip - dt * 3); }
    if (this.vac && this.vac.stop <= 0 && dist(p.x, p.z, this.vac.x, this.vac.z) < 0.62) { this.vac.stop = 1.6; this.vac.d *= -1; Snd.play('beep'); this.noise(this.vac.x, this.vac.z, 3.0, 50); }
    if (!this.ate && dist(p.x, p.z, this.H.treat[0], this.H.treat[1]) < 1.08) { this.ate = true; Snd.play('munch'); const q = R.project(this.H.treat[0], 0.9, this.H.treat[1]); Bits.burst(q[0], q[1], 22, { v: 170, cols: ['#c98a4a', '#fff4dc', '#ffc94d'] }); }
    let near = null; for (const n of this.need) if (!n.done && dist(p.x, p.z, n.x, n.z) < 0.78) near = n; for (const n of this.need) if (!n.done) { n.on = n === near ? n.on + dt / 0.75 : Math.max(0, n.on - dt * 2); if (n.on >= 1) { n.done = true; this.fly.push({ n, t: 0, x: p.x, z: p.z }); Snd.play('grab'); } }
    if (this.need.every((n) => n.done) && !this.fly.length && dist(p.x, p.z, this.home.x, this.home.z) < 0.85) { this.phase = 'out'; this.pt = 0; Snd.play('whoosh'); Snd.play('bells'); }
  },
  scare(dt) { // someone woke up: run and hide, then stay still while they look
    const A = this.alarm, p = this.p;
    if (!this.hid && A.t > 0) { walk(p, dt, WALK * 1.12, this.rects); p.sn = lerp(p.sn || 0, 0, dt * 8); for (const h of this.hides) if (dist(p.x, p.z, h.gx, h.gz) < 0.66) { this.hid = h; Snd.play('phew'); p.amp = 0; } }
    if (this.hid) { const h = this.hid, k = Math.min(1, dt * 12); p.x = lerp(p.x, h.x, k); p.z = lerp(p.z, h.z, k); p.cr = lerp(p.cr || 0, 1, k); let d = h.dir - p.dir; p.dir += Math.atan2(Math.sin(d), Math.cos(d)) * k; p.amp = 0; p.vx = p.vz = 0; if (A.t > 0.55) A.t = Math.max(0.55, A.t - dt * 5); }
    if (A.t > 0) { A.t -= dt; const n = Math.ceil(A.t); if (n !== A.tick) { A.tick = n; Snd.play('count'); } if (A.t <= 0) { A.look = this.hid ? 2.6 : 0.01; if (!this.hid) this.caught(); } return; }
    if (this.hid) { A.look -= dt; if (A.look <= 0) { A.s.up = 0; A.s.wake = 20; this.alarm = null; this.hid = null; p.cr = 0; walls(p, this.rects); p.x += 0; Snd.play('phew'); this.say = { s: 'Phew!', t: 1.4 }; } return; }
    A.look -= dt; if (A.look <= -1.9) { A.s.up = 0; for (const q of this.sl) q.wake = 0; this.alarm = null; p.cr = 0; p.x = this.home.x; p.z = this.home.z; p.dir = 0; if (this.hearts <= 0) { this.over = { win: false }; Snd.play('aww'); } else { this.phase = 'in'; this.pt = 0; } }
  },
  caught() { this.hearts--; Snd.play('caught'); G.shake = 10; const q = R.project(this.p.x, 1, this.p.z); this.poof = 1; Bits.burst(q[0], q[1], 40, { v: 320, cols: ['#ffffff', '#ffc94d', '#c4d6f0'] }); },
  finish() { const st = 1 + (this.ate ? 1 : 0) + (this.woke ? 0 : 1); this.over = { win: true, st }; setStars('santa', this.n, st); Snd.play('win'); confetti(); },
  draw(c, dt) {
    const H = this.H, p = this.p, L = this.L, A = this.alarm; R.begin(roomCam(p)); R.stamp(this.room);
    at(H.fire, 0, -2.95, () => { Props.fire(); R.light(0, 0.7, 0.9, 6.2, '#ff8f3f', 2.3 + Math.sin(G.t * 9) * 0.16); }); at(H.tree, 0, -2.25, () => { xmasTree(2.55, 1); R.light(-Math.sign(H.tree) * 0.5, 1.7, 1.2, 5.4, '#ffc27a', 1.7); });
    for (const [k, x, z] of H.put) at(x, 0, z, () => { if (k === 'couch') Props.couch(['#4f7f94', '#b5633f', '#6f7f4a', '#8a5a7a'][this.n % 4]); else if (k === 'chair') Props.chair(); else if (k === 'clock') Props.clock(this.mask > 0); else if (k === 'lamp') { Props.lamp(); R.light(0, 1.6, 0.3, 4.6, '#ffbd6a', 1.35); } else Props[k](); });
    at(H.treat[0], 0, H.treat[1], () => { Props.table(); P.move(-0.1, 0.6, 0.05); Props.treat(this.ate); });
    for (const b of this.boards) at(b.x, -0.012 * b.dip, b.z, () => { P.rz(Math.sin(b.dip * 9) * 0.03 * b.dip); Props.board(); });
    for (const t of this.toys) at(t.x, Math.sin(t.hop * Math.PI) * 0.3, t.z, () => { P.ry(t.r + t.hop * 5); P.size(1.15); Props[t.k](); });
    if (this.vac) at(this.vac.x, 0, this.vac.z, () => { P.ry(this.vac.dir); Props.vac(this.vac.stop <= 0); });
    for (const s of this.sl) { const aw = s.up, st = !aw && s.wake > 45, sc = A && A.s === s && A.t <= 0 ? 1 : 0; at(s.x, 0, s.z, () => { if (s.k === 'cat') { Props.basket(); P.size(1.12); cat({ wake: aw, stir: st, scan: sc, mood: aw ? 'o' : 'smile', c: s.x > 0 ? '#e08a3c' : '#8a8f9c', c2: s.x > 0 ? '#b9622a' : '#5f6573' }); } else if (s.k === 'dog') { Props.dogbed(); P.size(1.08); dog({ wake: aw, stir: st, scan: sc, mood: aw ? 'o' : 'smile' }); } else if (s.k === 'parrot') { P.size(1.1); parrot({ wake: aw, stir: st, scan: sc }); } else { P.size(1.12); sleepingKid(Object.assign({ wake: aw, stir: st, scan: sc, pat: 'stripe', ps: 9 }, s.o)); if (aw) { const a = Math.sin(G.t * 1.6) * 0.75 * (sc || 0.3); for (let i = 1; i < 8; i++) R.glow(-0.1 + Math.sin(a) * i * 0.42, 0.5, -0.05 + Math.cos(a) * i * 0.42, 0.14 + i * 0.1, '#ffe9a8', 0.2 - i * 0.016); R.light(Math.sin(a) * 2.2, 0.7, Math.cos(a) * 2.2, 2.6, '#ffe9a8', 1.6); } } }); }
    for (const n of this.need) { if (n.k === 'stocking') at(n.x, 1.05, -3.05, () => Props.stocking(n.i % 2 ? '#c9202f' : '#1f7d52', n.shown)); else if (n.shown) at(n.gx, 0, n.gz, () => { P.ry(0.3); gift({ i: n.i + this.n, s: 0.46 }); P.move(0.5, 0, 0.12); gift({ i: n.i + this.n + 3, s: 0.32, h: 1.2 }); }); }
    for (const f of this.fly) { const t = ease.io(f.t); at(lerp(f.x, f.n.gx, t), lerp(1, f.n.gy + 0.1, t) + Math.sin(t * Math.PI) * 1.1, lerp(f.z, f.n.gz, t), () => { P.ry(f.t * 6); gift({ i: f.n.i + this.n, s: 0.42 }); }); }
    // Santa
    let sy = 0, show = true; if (this.phase === 'in') { sy = Math.pow(1 - Math.min(1, this.pt / 0.6), 2) * 3.2; } if (this.phase === 'out') { sy = Math.pow(Math.max(0, this.pt - 0.35), 2) * 6; if (sy > 3.6) show = false; } if (A && A.t <= 0 && !this.hid && A.look < -0.5) show = false; if (this.over) show = !this.over.win && true;
    if (show) at(p.x, sy, p.z, () => { P.ry(p.dir); P.size(0.82); const sq = this.phase === 'in' ? Math.sin(Math.min(1, Math.max(0, this.pt - 0.6) / 0.3) * Math.PI) * 0.14 : 0; P.size(1 + sq, 1 - sq, 1 + sq); santa({ ph: p.ph, amp: p.amp, sneak: A ? 0 : p.sn, sack: 1, crouch: p.cr || 0, mood: A ? 'o' : '', lift: A ? 1 : 0, cheer: this.phase === 'out', shush: !p.amp && !A && this.phase === 'go' }); });
    R.light(p.x, 1.9, p.z + 1.2, 3.6, '#ffe2bd', 0.62); R.light(H.fire > 0 ? -2.6 : 2.6, 3.6, 3.0, 7.5, '#8fb0ff', 0.6);
    R.end({ dir: [-0.42, 1, 0.62], key: '#b9ccff', keyK: 0.72, sky: '#6a7fc0', skyK: 0.42, gnd: '#6a5a6a', gndK: 0.36, top: '#070f28', mid: '#0c1838', low: '#0c1838', fog: '#0c1838', rim: '#aac4ff', rimK: 0.6, at: [0, 0, 0], r: 7.6, stars: 0.6, vig: 0.62, tint: A ? [1.05, 0.96, 0.96] : [1, 1, 1] });
    this.hud(c, dt);
  },
  hud(c, dt) {
    const H = this.H, p = this.p, A = this.alarm, go1 = this.phase === 'go' && !this.over;
    // hearing circles
    if (go1 && !A) for (const s of this.sl) { const q = s.wake / 100, col = s.wake > 60 ? '#ff5a4d' : s.wake > 5 ? '#ffc94d' : '#9cc4ff'; if (this.mask > 0) continue; floorRing(c, s.x, s.z, s.r, col, s.inside ? 0.20 : 0.10, 0, true); c.setLineDash([12, 10]); c.lineDashOffset = -G.t * 14; floorRing(c, s.x, s.z, s.r, col, s.inside ? 0.95 : 0.5, 3.5); c.setLineDash([]); }
    for (const r of this.rings) floorRing(c, r.x, r.z, r.r * ease.out(r.t / 0.6), r.soft ? '#ffffff' : '#ffd76a', (r.soft ? 0.28 : 0.85) * (1 - r.t / 0.8), r.soft ? 2.5 : 6);
    // where to go
    if (go1 && !A) { for (const n of this.need) if (!n.done) this.mark(c, n.x, n.z, '#7dffb0', n.on, n.k === 'tree' ? 'Tree' : n.k === 'stocking' ? 'Stocking' : 'Bed'); if (!this.ate) this.mark(c, H.treat[0], H.treat[1] , '#ffd76a', 0, 'Cookies', 0.95); if (this.need.every((n) => n.done)) this.mark(c, this.home.x, this.home.z, '#ffc94d', 0, 'Up the chimney!'); }
    for (const s of this.sl) { const y = s.k === 'parrot' ? 1.9 : 0.75, q = R.project(s.x, y, s.z - (s.k === 'kid' ? 0.6 : 0)); if (!s.up) { if (s.wake > 4) { const w = 88; box(c, q[0] - w / 2 - 4, q[1] - 34, w + 8, 20, 10, 'rgba(8,16,44,.8)'); box(c, q[0] - w / 2, q[1] - 30, Math.max(12, w * s.wake / 100), 12, 6, s.wake > 60 ? '#ff5a4d' : '#ffc94d'); if (s.wake > 45) txt(c, '?', q[0] + w / 2 + 20, q[1] - 24, 40, '#fff', { o: C.ink }); } else for (let i = 0; i < 3; i++) { const t = (G.t * 0.45 + i / 3 + s.x) % 1; c.globalAlpha = Math.sin(t * Math.PI) * 0.95; txt(c, 'z', q[0] + 16 + t * 24 + Math.sin(t * 7) * 6, q[1] - 6 - t * 46, 20 + t * 18, '#dcebff', { o: 'rgba(11,22,54,.7)', ow: 5 }); c.globalAlpha = 1; } } else if (A && A.s === s) { bubble(c, q[0], q[1] - 26, this.hid && A.t <= 0 ? (A.look < 1.1 ? 'Hm. Nobody there.' : FACE[s.k][1]) : A.t <= 0 ? (s.k === 'kid' ? 'SANTA!' : s.k === 'dog' ? 'WOOF WOOF!' : s.k === 'cat' ? 'MEOW!' : 'HO HO HO!') : FACE[s.k][1], 28); } }
    if (A && A.t > 0 && !this.hid) { for (const h of this.hides) { const b = 0.75 + Math.sin(G.t * 9) * 0.25; floorRing(c, h.gx, h.gz, 0.55, '#7dffb0', 0.5 * b, 0, true); floorRing(c, h.gx, h.gz, 0.62, '#7dffb0', b, 5); const q = R.project(h.gx, 0.9, h.gz); Icon.arrow(0, 1)(c, q[0], q[1] - 14 + Math.sin(G.t * 9) * 8, 62); } const k = 1 + Math.max(0, 0.3 - (A.t % 1)) * 0.5; txt(c, 'Quick, HIDE!', G.W / 2, 132, 76 * k, '#fff', { o: C.redD, ow: 18 }); txt(c, String(Math.max(1, Math.ceil(A.t))), G.W / 2, 214, 74, C.gold, { o: C.ink, ow: 14 }); }
    if (this.hid) txt(c, 'Shhh... stay still', G.W / 2, 132, 58, '#dcebff', { o: C.ink, ow: 14 });
    if (this.say) { this.say.t -= dt; const q = R.project(p.x, 1.75, p.z); bubble(c, q[0], q[1], this.say.s); if (this.say.t <= 0) this.say = null; }
    if (this.mask > 0 && !A && go1) { txt(c, 'DONG! Nobody can hear you!', G.W / 2, 122, 46, C.gold, { o: C.ink, ow: 12 }); box(c, G.W / 2 - 130, 152, 260, 14, 7, 'rgba(8,16,44,.7)'); box(c, G.W / 2 - 130, 152, 260 * this.mask / 5.2, 14, 7, C.gold); }
    Bits.draw(c); drawStick(c);
    // top row
    const left = this.need.filter((n) => !n.done).length; box(c, 86, 16, 176, 48, 14, 'rgba(8,16,44,.62)'); for (let i = 0; i < 3; i++) Icon.heart(c, 122 + i * 52, 40, 18, i < this.hearts ? '#ff5d73' : 'rgba(200,214,240,.28)');
    box(c, G.W / 2 - 190, 14, 380, 52, 16, 'rgba(8,16,44,.62)'); txt(c, (this.n + 1) + '. ' + H.who, G.W / 2 - 24, 41, 30, C.snow, { max: 250 }); txt(c, left ? 'x' + left : 'Go!', G.W / 2 + 156, 41, 28, C.gold); miniGift(c, G.W / 2 + 122, 40, 13);
    corner(c, this.over ? false : 'pause');
    if (go1) { this.tipBtn = holdBtn(c, 'tip', G.W - 96, G.H - 96, 68, { col: '#2f6fc4', label: 'Tiptoe', px: 32 }); if (G.mode === 'keys') txt(c, 'or Space', G.W - 96, G.H - 14, 20, C.snow, { o: 'rgba(8,16,44,.7)', ow: 5 }); if (this.t < 9 && !A && !(this.mask > 0)) { const s = H.tip; c.font = font(30); const w = Math.min(G.W - 260, c.measureText(s).width + 56), y = G.H - 62; c.globalAlpha = clamp(9 - this.t, 0, 1); box(c, (G.W - w) / 2, y - 26, w, 54, 18, C.cream); txt(c, s, G.W / 2, y + 2, 30, C.redD, { max: w - 36 }); if (this.n === 0) txt(c, G.mode === 'touch' ? 'Slide your finger to walk' : 'Arrow keys to walk', G.W / 2, y - 48, 25, C.snow, { o: 'rgba(8,16,44,.7)', ow: 6 }); c.globalAlpha = 1; } }
    if (this.over) this.result(c);
  },
  mark(c, x, z, col, on, label, rr = 0.6) { const b = Math.sin(G.t * 4) * 0.05; floorRing(c, x, z, rr + b, col, 0.85, 4.5); if (on > 0) floorRing(c, x, z, rr * Math.min(1, on), col, 0.6, 0, true); const q = R.project(x, 0.0, z + rr + 0.22); txt(c, label, q[0], q[1] + 8, 22, '#fff', { o: 'rgba(8,16,44,.75)', ow: 6 }); },
  result(c) {
    const o = this.over, w = 520, x = (G.W - w) / 2, y = 128; c.fillStyle = 'rgba(8,16,44,.45)'; c.fillRect(0, 0, G.W, G.H); card(c, x, y, w, 460); Bits.draw(c);
    if (o.win) {
      txt(c, this.woke ? 'Presents delivered!' : 'Not a sound!', G.W / 2, y + 74, 50, C.redD); starRow(c, G.W / 2, y + 148, o.st, 3, 34);
      [['Presents under the tree', true], ['Ate the cookies', this.ate], ['Nobody woke up', !this.woke]].forEach(([s, ok], i) => { star(c, x + 92, y + 222 + i * 40, 14, ok ? C.goldD : '#d8c9a8'); txt(c, s, x + 122, y + 224 + i * 40, 28, ok ? C.ink : '#a8987a', { a: 'left' }); });
      const last = this.n === 8; if (button(c, 'next', x + 50, y + 356, 270, 66, last ? 'Finish!' : 'Next house', { col: C.green, key: 'Enter' })) { if (last) go('santaend'); else go('map', { from: this.n, to: this.n + 1, hearts: this.hearts }); } if (button(c, 'again', x + 338, y + 356, 132, 66, 'Again', { col: '#3a5fa8', px: 27 })) enter('house', { n: this.n });
    } else {
      txt(c, 'They saw you!', G.W / 2, y + 80, 54, C.redD); para(c, 'Santa needs a hot cocoa. Then he can try this house again.', G.W / 2, y + 150, 31, C.ink, w - 110); txt(c, 'Go slowly inside the circles.', G.W / 2, y + 262, 27, '#7a6a4a');
      if (button(c, 'again', x + 80, y + 316, w - 160, 72, 'Try again', { col: C.green, key: 'Enter' })) enter('house', { n: this.n });
    }
  },
};
function miniGift(c, x, y, r, a = '#d7263d', b = '#ffc94d') { box(c, x - r, y - r * 0.5, r * 2, r * 1.6, 3, a); box(c, x - r * 1.15, y - r * 0.85, r * 2.3, r * 0.6, 3, a); c.fillStyle = b; c.fillRect(x - r * 0.2, y - r * 0.85, r * 0.4, r * 1.95); c.beginPath(); c.lineWidth = r * 0.28; c.strokeStyle = b; c.ellipse(x - r * 0.45, y - r * 1.2, r * 0.42, r * 0.28, 0.4, 0, TAU); c.moveTo(x + r * 0.85, y - r * 1.1); c.ellipse(x + r * 0.45, y - r * 1.2, r * 0.42, r * 0.28, -0.4, 0, TAU); c.stroke(); }

// ---------- the workshop: carry presents to the sleigh ----------
const SHOPLOOK = { wall: '#9a5b3c', wall2: '#f2ddb0', floor: '#a9713f' };
G.scenes.shop = {
  canPause: true, back: 'map', goal: 12,
  enter() {
    Music.play('shop'); this.t = 0; this.over = null; this.p = { x: -1, z: 1.2, dir: 0, vx: 0, vz: 0, ph: 0, amp: 0 }; this.hold = []; this.in = 0; this.drop = []; this.oops = 0; this.leave = 0;
    this.benches = [[-3.7, -0.4], [-0.4, -0.3], [-3.6, 2.35]]; this.sl = { x: 4.0, z: 1.05 };
    this.rects = this.benches.map(([x, z]) => ({ x, z, w: 1.0, d: 0.42 })).concat([{ x: 4.35, z: 1.05, w: 1.2, d: 0.72 }, { x: 0, z: -2.62, w: 5.6, d: 0.42 }]);
    const S = [[-5.1, 0.9], [-5.2, -1.4], [-2.0, 0.6], [-1.6, 2.5], [0.9, 2.6], [1.2, 0.8], [-5.0, 2.7]]; this.gifts = S.map(([x, z], i) => ({ x, z, i, y: 0 })); this.belt = []; this.beltT = 0; this.made = S.length;
    this.elves = [{ x: -2.1, z: -1.5, a: [-5.0, -1.45], b: [2.0, -1.45], d: 1, ph: 0, id: 3, hair: '#3a2415', skin: SKIN[1], c: 2 }, { x: 1.9, z: 1.7, a: [1.9, -1.2], b: [1.9, 2.8], d: 1, ph: 0, id: 4, hair: '#e0a040', skin: SKIN[0], c: 5 }];
    this.room = R.bake(() => { shell(SHOPLOOK); for (const [x, i] of [[-4.6, 0], [-1.5, 1], [4.6, 0]]) at(x, 1.95, -3.14, () => { Props.window(); Props.curtain('#1f7d52'); }); block(WOODD, 1.6, 1.9, -3.0, 2.4, 0.09, 0.5, 0.03); block(WOODD, 1.6, 1.35, -3.0, 2.4, 0.09, 0.5, 0.03); for (let i = 0; i < 4; i++) { at(0.75 + i * 0.58, 1.95, -2.98, () => { P.size(0.5); toy({ kind: TOYS[i], color: Object.keys(PAINT)[i] }); }); }
      block(mt('#3a4358', 'metal'), 0, 0.42, -2.62, 11.4, 0.12, 0.72, 0.05); for (let i = 0; i < 9; i++) for (const z of [-2.9, -2.35]) limb(mt('#3a4358', 'metal'), [-5.2 + i * 1.3, 0.4, z], [-5.2 + i * 1.3, 0, z], 0.045); block(GOLD, 0, 0.47, -2.27, 11.4, 0.06, 0.05, 0.02); P.push(); P.move(-0.2, 0.012, 1.0); put(Geo.cyl(1), mt('#1f7d52', 'cloth', { p: 'rug', s: 1.2, c2: '#f2ddb0' }), 0, 0, 0, 1.5, 0.02, 1.0); P.pop(); });
  },
  restart() { enter('shop'); },
  update(dt) {
    this.t += dt; const p = this.p; if (this.over) { this.leave += dt; return; }
    const s = walk(p, dt, WALK * 1.12, this.rects); if (s > 0.2) { this.st = (this.st || 0) + s * dt; if (this.st > 0.62) { this.st = 0; Snd.play('step'); } } this.oops = Math.max(0, this.oops - dt);
    this.beltT -= dt; if (this.beltT <= 0 && this.made < this.goal + 4) { this.belt.push({ x: -5.6, i: this.made % 8 }); this.made++; this.beltT = 3.4; } for (const b of this.belt) if (b.x < 5.0) { b.x += dt * 0.75; } else if (!b.off) { b.off = true; this.gifts.push({ x: rnd(4.0, 5.3), z: rnd(-1.6, -0.8), i: b.i, y: 0.5 }); Snd.play('thump'); } this.belt = this.belt.filter((b) => !b.off);
    for (const g of this.gifts) if (g.y > 0) g.y = Math.max(0, g.y - dt * 2);
    if (this.hold.length < 3) { const g = this.gifts.find((q) => q.y <= 0 && !(q.cool > this.t) && dist(p.x, p.z, q.x, q.z) < 0.66); if (g) { this.gifts.splice(this.gifts.indexOf(g), 1); this.hold.push(g.i); Snd.play('grab'); } }
    if (this.hold.length && dist(p.x, p.z, this.sl.x - 1.25, this.sl.z) < 0.95) { this.dropT = (this.dropT || 0) - dt; if (this.dropT <= 0) { const i = this.hold.pop(); this.drop.push({ i, t: 0, x: p.x, z: p.z }); this.dropT = 0.2; } }
    for (const d of this.drop) d.t += dt * 2.3; this.drop = this.drop.filter((d) => { if (d.t < 1) return true; this.in++; Snd.play('put'); const q = R.project(4.2, 1.2, 1); Bits.burst(q[0], q[1], 14, { v: 190, each: { k: 'star' } }); return false; });
    for (const e of this.elves) { const g = e.d > 0 ? e.b : e.a, dd = dist(e.x, e.z, g[0], g[1]); if (e.stop > 0) { e.stop -= dt; continue; } if (dd < 0.1) e.d *= -1; else { e.dir = Math.atan2(g[0] - e.x, g[1] - e.z); e.x += (g[0] - e.x) / dd * dt * 1.25; e.z += (g[1] - e.z) / dd * dt * 1.25; e.ph += dt * 9; } if (dist(p.x, p.z, e.x, e.z) < 0.66 && this.oops <= 0) { this.oops = 1.6; e.stop = 1.1; Snd.play('boing'); if (this.hold.length) { const i = this.hold.pop(), a = Math.atan2(p.x - e.x, p.z - e.z), q = { x: p.x + Math.sin(a) * 0.9, z: p.z + Math.cos(a) * 0.9 }; walls(q, this.rects, 0.25); this.gifts.push({ x: q.x, z: q.z, i, y: 0.6, cool: this.t + 0.9 }); } } }
    if (this.in >= this.goal && !this.drop.length) { this.over = 1; this.leave = 0; G.save.loaded = true; store(); Snd.play('win'); Snd.play('bells'); confetti(); }
  },
  draw(c, dt) {
    const p = this.p; R.begin(roomCam(this.over ? { x: 4 } : p)); R.stamp(this.room);
    this.benches.forEach(([x, z], i) => at(x, 0, z, () => { block(WOOD, 0, 0.6, 0, 2.0, 0.12, 0.84, 0.04); for (const a of [-1, 1]) for (const b of [-1, 1]) limb(WOODD, [a * 0.86, 0.58, b * 0.3], [a * 0.9, 0, b * 0.32], 0.06, 0.05); at(-0.45, 0.66, 0.05, () => { P.size(0.56); toy({ kind: TOYS[(i * 2 + 1) % 6], color: i === 1 ? 0 : Object.keys(PAINT)[i + 1] }); }); at(0.5, 0.66, 0, () => gift({ i: i + 4, s: 0.36 })); at(0.05, 0, -0.72, () => { elf({ id: i + 6, hair: ['#5a3520', '#1d1412', '#c9632a'][i], skin: SKIN[[4, 3, 5][i]], hat: ['#2f6fc4', '#c9202f', '#1f7d52'][i], top: ['#c9202f', '#2a8f5d', '#8a58d6'][i], scale: 1.05, hands: [[-0.2, 0.42 + Math.abs(Math.sin(G.t * 6 + i)) * 0.12, 0.3], [0.2, 0.34, 0.3]] }); }); }));
    for (const b of this.belt) at(b.x, 0.5, -2.62, () => gift({ i: b.i, s: 0.44 })); for (let i = 0; i < 16; i++) block(mt('#566079', 'metal'), -5.6 + ((i * 0.72 + G.t * 0.75) % 11.3), 0.485, -2.62, 0.07, 0.03, 0.6, 0.012);
    for (const g of this.gifts) at(g.x, g.y + Math.abs(Math.sin(G.t * 3 + g.i)) * 0.05, g.z, () => { P.ry(g.i); gift({ i: g.i, s: 0.44 }); });
    for (const e of this.elves) at(e.x, 0, e.z, () => { P.ry(e.dir || 0); elf({ id: e.id, hair: e.hair, skin: e.skin, ph: e.ph, amp: e.stop > 0 ? 0 : 1, carry: e.c, scale: 1.05, mood: e.stop > 0 ? 'o' : 'smile' }); });
    const lift = this.over ? Math.pow(Math.max(0, this.leave - 1.0), 2) * 1.4 : 0; at(this.sl.x + 0.35, lift, this.sl.z, () => { P.ry(-Math.PI / 2 + 0.0); P.rx(-lift * 0.08); sleigh({ sack: this.in / this.goal }); if (this.over) at(0, 0.32, -0.08, () => { P.size(0.8); santa({ cheer: 1, nolegs: 1, mood: 'open' }); }); });
    for (const d of this.drop) { const t = ease.io(d.t); at(lerp(d.x, 4.7, t), 1 + Math.sin(t * Math.PI) * 1.2, lerp(d.z, 1.05, t), () => { P.ry(d.t * 7); gift({ i: d.i, s: 0.36 }); }); }
    if (!this.over) at(p.x, 0, p.z, () => { P.ry(p.dir); P.size(0.82); santa({ ph: p.ph, amp: p.amp, carry: this.hold.length, gifts: this.hold, mood: this.oops > 0.8 ? 'o' : '' }); });
    R.light(-3.6, 2.6, 0.6, 6, '#ffb765', 1.7); R.light(0.6, 2.7, 0.2, 6, '#ffc27a', 1.6); R.light(4.2, 2.6, 1.6, 5.5, '#ffb765', 1.6); for (const x of [-3.6, 0.6, 4.2]) R.glow(x, 3.0, 0, 0.7, '#ffcf8a', 0.25);
    R.end({ dir: [-0.4, 1, 0.6], key: '#ffe2bd', keyK: 1.15, sky: '#b0a0c0', skyK: 0.5, gnd: '#7a5a4a', gndK: 0.45, top: '#070f28', mid: '#0c1838', low: '#0c1838', rim: '#ffe0b8', rimK: 0.6, at: [0, 0, 0], r: 7.6, vig: 0.5 });
    Bits.draw(c); drawStick(c); for (const e of this.elves) if (e.stop > 0) { const q = R.project(e.x, 1.4, e.z); bubble(c, q[0], q[1], 'Oops! Sorry, Santa!'); }
    if (!this.over) { const a = this.hold.length ? [this.sl.x - 1.25, this.sl.z] : null; if (a) { floorRing(c, a[0], a[1], 0.7 + Math.sin(G.t * 5) * 0.05, '#7dffb0', 0.9, 5); const q = R.project(a[0], 1.5, a[1]); Icon.arrow(0, 1)(c, q[0], q[1] + Math.sin(G.t * 7) * 7, 54); } if (this.hold.length === 3) { const q = R.project(p.x, 2.35, p.z); txt(c, 'Full!', q[0], q[1], 30, C.gold, { o: C.ink }); } }
    box(c, G.W / 2 - 190, 14, 380, 52, 16, 'rgba(8,16,44,.62)'); txt(c, 'Fill the sleigh', G.W / 2 - 46, 41, 30, C.snow); miniGift(c, G.W / 2 + 76, 41, 13); txt(c, Math.min(this.in, this.goal) + ' / ' + this.goal, G.W / 2 + 136, 42, 28, C.gold); corner(c, this.over ? false : 'pause');
    if (this.t < 7 && !this.over) { c.globalAlpha = clamp(7 - this.t, 0, 1); const s = 'Pick up the presents and put them in the sleigh!'; c.font = font(30); const w = c.measureText(s).width + 56; box(c, (G.W - w) / 2, G.H - 88, w, 54, 18, C.cream); txt(c, s, G.W / 2, G.H - 60, 30, C.redD); txt(c, G.mode === 'touch' ? 'Slide your finger to walk' : 'Arrow keys to walk', G.W / 2, G.H - 112, 25, C.snow, { o: 'rgba(8,16,44,.7)', ow: 6 }); c.globalAlpha = 1; }
    if (this.over) { txt(c, 'Up, up and away!', G.W / 2, 150, 72, '#fff', { o: C.redD, ow: 18 }); if (this.leave > 3 && !G.tr) go('map', { to: 0, from: -1 }); }
  },
};

// ---------- the village map ----------
const SPOTS = [[-3.5, 1.9], [-0.7, 2.3], [2.3, 2.0], [5.0, 1.1], [3.0, -0.6], [0.2, -0.4], [-2.7, -0.7], [-1.2, -2.9], [2.0, -3.1]];
G.scenes.map = {
  enter(d) { if (!G.save.loaded && !d.force) { this.first = true; } else this.first = false; Music.play('menu'); this.t = 0; this.hearts = d.hearts; const open = G.save.santa.filter((q) => q > 0).length; this.open = Math.min(8, open); this.cur = d.to !== undefined ? clamp(d.to, 0, 8) : this.open; this.x = this.z = null; this.from = d.from; const a = d.from === undefined ? SPOTS[this.cur] : d.from < 0 ? [-6.2, 1.6] : SPOTS[d.from]; this.x = a[0]; this.z = a[1]; this.bk = this.bk || SPOTS.map((_, i) => R.bake(() => house(i === 8 ? 7 : i, { w: 2.5 + (i % 3) * 0.35, d: 2.4 }))).concat([R.bake(() => pine(2.6, 1, 1)), R.bake(() => pine(3.3, 1, 2))]); this.trees = this.trees || (() => { const r = seeded(11), o = []; while (o.length < 34) { const x = (r() - 0.5) * 17, z = -5 + r() * 9; if (SPOTS.every((s) => dist(x, z, s[0], s[1]) > 1.2) && dist(x, z, -6.2, 1.8) > 1.6) o.push([x, z, r(), r() > 0.5 ? 9 : 10]); } return o; })(); },
  update(dt) { this.t += dt; const g = SPOTS[this.cur], k = Math.min(1, dt * 2.4); this.x = lerp(this.x, g[0], k); this.z = lerp(this.z, g[1], k); },
  draw(c, dt) {
    const as = G.W / G.H, d = as < 1.6 ? 1.18 : 1; R.begin({ eye: [0, 10.4 * d, 11 * d], at: [0, 0, -0.35], fov: 0.5, far: 90 }); put(Geo.land('map', 60, 44, 60, 44, (x, z) => Math.sin(x * 0.5) * 0.08 + Math.cos(z * 0.6 + x * 0.2) * 0.08 + Math.max(0, -z - 4.5) * 0.5), SNOW, 0, -0.05, -4);
    SPOTS.forEach(([x, z], i) => { const on = i <= this.open; P.push(); P.move(x, 0, z); P.ry(-x * 0.04); P.size(0.4); R.stamp(this.bk[i]); P.pop(); if (on) { R.glow(x, 0.7, z + 0.8, 1.1, '#ffb347', 0.22); R.light(x, 0.8, z + 1.2, 2, '#ffb347', 1); } });
    for (const [x, z, s, k] of this.trees) { P.push(); P.move(x, 0, z); P.ry(s * 6); P.size(0.38 + s * 0.16); R.stamp(this.bk[k]); P.pop(); }
    for (let i = 0; i < 8; i++) { const a = SPOTS[i], b = SPOTS[i + 1]; for (let k = 1; k < 9; k++) { const t = k / 9, x = lerp(a[0], b[0], t), z = lerp(a[1], b[1], t) + 0.72 + Math.sin(t * Math.PI) * 0.12; blob(mt(i < this.open ? '#ffc94d' : '#9fb6dc', i < this.open ? 'lamp' : 'cloth'), x, 0.05, z, 0.055, 0.035, 0.055); } }
    at(-6.2, 0, 1.4, () => { P.size(0.62); block(mt('#8a4a2f', 'wood'), 0, 0.9, 0, 3.2, 1.8, 2.2, 0.06); block(mt('#ffb347', 'lamp'), -0.8, 0.95, 1.12, 0.6, 0.6, 0.04, 0.02); block(mt('#ffb347', 'lamp'), 0.9, 0.95, 1.12, 0.6, 0.6, 0.04, 0.02); block(mt('#1f7d52', 'wood'), 0.05, 0.62, 1.12, 0.62, 1.2, 0.06, 0.02); for (const s of [-1, 1]) { P.push(); P.move(0, 2.55, 0); P.rz(-s * 0.55); block(SNOW, s * 1.0, 0, 0, 2.2, 0.24, 2.7, 0.11); P.pop(); } limb(CANE, [-1.5, 0, 1.4], [-1.5, 1.7, 1.4], 0.08); limb(CANE, [1.6, 0, 1.4], [1.6, 1.7, 1.4], 0.08); });
    const mv = SPOTS[this.cur][0] - this.x; at(this.x + 1.35, 1.15 + Math.sin(this.t * 2) * 0.08, this.z + 0.35, () => { P.ry(-Math.PI / 2 - 0.25 + clamp(mv, -1, 1) * -0.2); P.size(0.36); sleigh({ sack: 1 }); at(0, 0.32, -0.08, () => { P.size(0.8); santa({ nolegs: 1, wave: 1 }); }); at(0, -0.25, 2.5, () => deer({ run: G.t * 8, amp: 0.7, glow: 0.7 })); });
    R.light(-6.2, 1.2, 3, 4, '#ffb347', 1.2); R.light(this.x + 0.5, 2.2, this.z + 1.6, 3.6, '#ffd9a0', 1.2); R.end(Object.assign({}, NIGHT, { at: [0, 0, 0], r: 9.5, keyK: 1.1, stars: 0, vig: 0.6 })); Snow.draw(c, dt, { n: 80 });
    for (let i = 0; i < 9; i++) { const [x, z] = SPOTS[i], q = R.project(x, 1.6, z), on = i <= this.open, st = G.save.santa[i] || 0, sel = i === this.cur; const g = R.project(x, 0.5, z), zz = zone('h' + i, g[0] - 58, g[1] - 78, 116, 122, { off: !on || this.first }); if (zz === 1 && G.mode !== 'touch') this.hov = i; if (zz === 2) { if (this.cur === i || G.mode !== 'touch') { this.cur = i; go('house', { n: i, hearts: undefined }, [g[0], g[1]]); } else { this.cur = i; Snd.play('pop'); } } c.fillStyle = 'rgba(8,16,44,.35)'; ball(c, q[0], q[1] + 4, sel ? 29 : 24); c.fillStyle = on ? (sel ? C.red : '#2f6fc4') : '#6f80a6'; ball(c, q[0], q[1], sel ? 29 : 24); c.lineWidth = 4; c.strokeStyle = zz ? C.gold : '#fff'; c.beginPath(); c.arc(q[0], q[1], sel ? 29 : 24, 0, TAU); c.stroke(); txt(c, String(i + 1), q[0], q[1] + 2, sel ? 34 : 28, '#fff'); if (st) starRow(c, q[0], q[1] + 40, st, 3, 9); }
    corner(c, true);
    const H = HOUSES9[this.cur], w = 560, x = (G.W - w) / 2, y = G.H - 112; if (this.first) { card(c, x, G.H - 190, w, 172); txt(c, 'The sleigh is empty!', G.W / 2, G.H - 146, 36, C.redD); if (button(c, 'load', G.W / 2 - 190, G.H - 114, 380, 68, 'Go to the workshop', { col: C.green, key: 'Enter' })) go('shop'); } else { box(c, x, y, w, 94, 24, C.cream); txt(c, H.who, x + 28, y + 34, 34, C.redD, { a: 'left', max: 270 }); txt(c, this.cur < 3 ? 'Easy' : this.cur < 6 ? 'Harder' : 'Hardest', x + 28, y + 68, 24, '#7a6a4a', { a: 'left' }); if (button(c, 'go', x + w - 232, y + 13, 212, 62, 'Down we go!', { col: C.green, key: 'Enter', px: 28 })) go('house', { n: this.cur, hearts: this.hearts }); if (button(c, 'shop', 18, G.H - 84, 190, 56, 'Workshop', { col: '#8a4a2f', px: 26 })) go('shop'); }
  },
};

// ---------- the end of Santa's night ----------
G.scenes.santaend = {
  enter() { Music.play('menu'); this.t = 0; confetti(120); },
  update(dt) { this.t += dt; if (Math.random() < dt * 5) Bits.add({ x: rnd(G.W), y: -10, vy: rnd(90, 160), g: 20, r: rnd(5, 8), life: 5, col: pick(PARTY), k: 'strip' }); },
  draw(c, dt) {
    const s = Math.sin(this.t * 0.3) * 0.5; R.begin({ eye: [s, 2.4, 8.4], at: [0, 1.25, 0], fov: 0.52 }); put(Geo.land('menu', 90, 60, 70, 50, (x, z) => hillY(x, z)), SNOW, 0, 0, -12);
    at(-2.4, 0, -1.6, () => xmasTree(3.2)); at(0.1, 0, 0.3, () => santa({ cheer: 1, mood: 'open' })); at(-1.55, 0, 0.9, () => kid({ id: 1, cheer: 1, mood: 'open', skin: SKIN[1], hairKind: 'long', hair: '#1d1412', top: '#2a8f5d', pat: 'dot', hop: Math.abs(Math.sin(this.t * 5)) * 0.14 })); at(1.45, 0, 0.9, () => elf({ id: 2, cheer: 1, mood: 'open', hair: '#b5532a', hop: Math.abs(Math.sin(this.t * 5 + 1)) * 0.14 })); at(2.9, 0, -0.5, () => { P.ry(-0.4); deer({ scarf: '#1f7d52', mood: 'open', glow: 0.5 }); }); at(-3.0, 0, 0.7, () => { P.ry(0.4); dog({ wake: 1, mood: 'open' }); }); for (let i = 0; i < 7; i++) at(-3.5 + i * 0.42, 0, -0.7 + (i % 2) * 0.35, () => { P.ry(i); gift({ i, s: 0.4 }); });
    R.light(-2, 2, 0.6, 6, '#ffb765', 1.8); R.light(1.5, 2.5, 3, 7, '#ffd0a0', 1.3); R.end(Object.assign({}, NIGHT, { at: [0, 0.8, 0], r: 7, aurora: 1, fogD: 0.016 })); Snow.draw(c, dt); Bits.draw(c);
    txt(c, 'You did it!', G.W / 2, 84, 92, '#fff', { o: C.redD, ow: 22 }); txt(c, 'Every house has presents. Merry Christmas!', G.W / 2, 158, 36, C.snow, { o: 'rgba(11,22,54,.7)', ow: 9 }); star(c, G.W / 2 - 54, 212, 24, C.gold); txt(c, starSum('santa') + ' / 27', G.W / 2 + 34, 214, 40, C.gold, { o: C.ink });
    if (button(c, 'm', G.W / 2 - 250, G.H - 100, 240, 68, 'The village', { col: '#3a5fa8' })) go('map'); if (button(c, 'h', G.W / 2 + 10, G.H - 100, 240, 68, 'Pick a new box', { col: C.green, key: 'Enter', px: 28 })) go('menu'); corner(c, true);
  },
};
