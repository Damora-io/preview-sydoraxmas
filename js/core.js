'use strict';
// Christmas Eve Crew: the base every scene uses. Stage, loop, input, buttons, text, save, scene changes.

const TAU = Math.PI * 2;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);
const rnd = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
const pick = (list) => list[Math.floor(Math.random() * list.length)];
const ease = {
  out: (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 3),
  io: (t) => { t = clamp(t, 0, 1); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; },
  back: (t) => { t = clamp(t, 0, 1); const k = 1.70158; return 1 + (k + 1) * Math.pow(t - 1, 3) + k * Math.pow(t - 1, 2); },
};
function seeded(a) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// colours: one night palette for the whole game
const C = {
  ink: '#0b1636', night: '#142550', dusk: '#27488a', sky: '#3f6cb3', snow: '#eef5ff', shade: '#c4d6f0',
  red: '#d7263d', redD: '#a3172c', green: '#1f8a55', greenD: '#12603a', gold: '#ffc94d', goldD: '#d9962a',
  cream: '#fff4dc', wood: '#9a6238', woodD: '#6b3f22', woodL: '#c08a56', ice: '#8fd0ff', pink: '#ff9db0', white: '#ffffff',
};
const _hex = {};
function rgb(h) { return _hex[h] || (_hex[h] = [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]); }
function mix(a, b, t) { const p = rgb(a), q = rgb(b); t = clamp(t, 0, 1); return 'rgb(' + ((p[0] + (q[0] - p[0]) * t) | 0) + ',' + ((p[1] + (q[1] - p[1]) * t) | 0) + ',' + ((p[2] + (q[2] - p[2]) * t) | 0) + ')'; }
function rgba(h, a) { const p = rgb(h); return 'rgba(' + p[0] + ',' + p[1] + ',' + p[2] + ',' + a + ')'; }

const G = {
  W: 1280, H: 720, k: 1, dpr: 1, t: 0, dt: 0, cv: null, c: null, d3: null, upright: false,
  scene: null, name: '', tr: null, paused: false, shake: 0,
  keys: new Set(), hit: new Set(), ptr: new Map(), taps: [], btns: [], btnsLast: [], focus: -1, mode: 'mouse',
  save: null, test: /[?&]test=1/.test(location.search), fast: false, scenes: {},
};

// ---------- save (stars), safe when storage is blocked ----------
const SAVE_KEY = 'christmas-eve-crew-1';
function blankSave() { return { santa: [], loaded: false, reindeer: [], elf: [], mute: false }; }
function loadSave() {
  let s = blankSave();
  try { const j = JSON.parse(localStorage.getItem(SAVE_KEY) || '{}'); for (const k in s) if (j && typeof j[k] === typeof s[k] && Array.isArray(j[k]) === Array.isArray(s[k])) s[k] = j[k]; } catch (e) { /* private mode: play without saving */ }
  G.save = s;
}
function store() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(G.save)); } catch (e) { /* same */ } }
function setStars(who, i, n) { if (!(G.save[who][i] >= n)) { G.save[who][i] = n; store(); } }
const starSum = (who) => G.save[who].reduce((a, b) => a + (b || 0), 0);

// ---------- stage ----------
function resize() {
  const w = Math.max(1, innerWidth), h = Math.max(1, innerHeight), a = w / h;
  G.upright = a < 0.95;
  G.H = 720; G.W = Math.round(clamp(720 * a, 960, 1680));
  G.k = Math.min(w / G.W, h / G.H);
  G.dpr = Math.min(window.devicePixelRatio || 1, 2);
  // big screens: cap the pixel count so the game stays smooth on an older computer
  const cw = Math.round(G.W * G.k), ch = Math.round(G.H * G.k);
  G.cv.style.width = cw + 'px'; G.cv.style.height = ch + 'px';
  G.cv.style.left = Math.round((w - cw) / 2) + 'px'; G.cv.style.top = Math.round((h - ch) / 2) + 'px';
  G.cv.width = Math.round(cw * G.dpr); G.cv.height = Math.round(ch * G.dpr);
  for (const k of ['width', 'height', 'left', 'top']) G.d3.style[k] = G.cv.style[k];
  size3D();
  if (G.scene && G.scene.resize) G.scene.resize();
}
// the 3D picture sits under the words and buttons. Its sharpness follows the speed of the computer (see frame()).
function size3D() { const cw = G.W * G.k, ch = G.H * G.k; let d = G.dpr; const px = cw * ch * d * d; if (px > 2.6e6) d *= Math.sqrt(2.6e6 / px); R.resize(cw * d, ch * d); }
// an off-screen drawing at the right sharpness: w x h in stage units
function layer(w, h, draw, scale) {
  const s = scale || G.k * G.dpr, cv = document.createElement('canvas');
  cv.width = Math.max(1, Math.ceil(w * s)); cv.height = Math.max(1, Math.ceil(h * s));
  const c = cv.getContext('2d'); c.scale(s, s); if (draw) draw(c);
  cv.w = w; cv.h = h; cv.s = s; return cv;
}

// ---------- input ----------
const NOSCROLL = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab']);
function stageXY(e) { const r = G.cv.getBoundingClientRect(); return [(e.clientX - r.left) / G.k, (e.clientY - r.top) / G.k]; }
function bindInput() {
  addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (NOSCROLL.has(e.code)) e.preventDefault();
    if (!e.repeat) G.hit.add(e.code);
    G.keys.add(e.code); G.mode = 'keys'; Snd.unlock();
  });
  addEventListener('keyup', (e) => G.keys.delete(e.code));
  addEventListener('blur', () => { G.keys.clear(); G.ptr.clear(); });
  const cv = G.cv;
  cv.addEventListener('pointerdown', (e) => {
    e.preventDefault(); const [x, y] = stageXY(e); G.mode = e.pointerType === 'touch' ? 'touch' : 'mouse';
    try { cv.setPointerCapture(e.pointerId); } catch (_) { /* a made-up event in a test */ }
    const ui = G.btnsLast.some((b) => inBtn(b, x, y));
    G.ptr.set(e.pointerId, { x, y, sx: x, sy: y, ui, t: G.t }); G.focus = -1; Snd.unlock();
  });
  cv.addEventListener('pointermove', (e) => { const [x, y] = stageXY(e), p = G.ptr.get(e.pointerId); if (p) { p.x = x; p.y = y; } G.mx = x; G.my = y; if (e.pointerType === 'mouse' && G.mode === 'keys' && (Math.abs(e.movementX) + Math.abs(e.movementY)) > 2) G.mode = 'mouse'; });
  const up = (e) => { const p = G.ptr.get(e.pointerId); if (!p) return; const [x, y] = stageXY(e); G.taps.push({ x, y, sx: p.sx, sy: p.sy }); G.ptr.delete(e.pointerId); Snd.unlock(); };
  cv.addEventListener('pointerup', up);
  cv.addEventListener('pointercancel', (e) => G.ptr.delete(e.pointerId));
  cv.addEventListener('contextmenu', (e) => e.preventDefault());
  document.addEventListener('gesturestart', (e) => e.preventDefault());
  document.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { if (G.scene && G.scene.canPause && !G.tr) G.paused = true; Snd.hush(true); } else Snd.hush(false); });
}
const inBtn = (b, x, y) => (b.r ? dist(x, y, b.x, b.y) <= b.r : x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h);
const key = (...codes) => codes.some((k) => G.keys.has(k));
const pressed = (...codes) => codes.some((k) => G.hit.has(k));

// arrows / WASD or a finger anywhere on the screen, as one direction. mag 0..1
function moveInput() {
  let x = (key('ArrowRight', 'KeyD') ? 1 : 0) - (key('ArrowLeft', 'KeyA') ? 1 : 0), y = (key('ArrowDown', 'KeyS') ? 1 : 0) - (key('ArrowUp', 'KeyW') ? 1 : 0);
  if (x || y) { const m = Math.hypot(x, y); return { x: x / m, y: y / m, mag: 1 }; }
  for (const p of G.ptr.values()) {
    if (p.ui) continue;
    const dx = p.x - p.sx, dy = p.y - p.sy, d = Math.hypot(dx, dy);
    p.stick = true;
    if (d > 80) { p.sx = p.x - dx / d * 80; p.sy = p.y - dy / d * 80; }
    if (d < 10) return { x: 0, y: 0, mag: 0 };
    return { x: dx / d, y: dy / d, mag: clamp(d / 70, 0, 1) };
  }
  return { x: 0, y: 0, mag: 0 };
}
function drawStick(c) {
  for (const p of G.ptr.values()) {
    if (p.ui || !p.stick) continue;
    c.save(); c.globalAlpha = 0.35; c.fillStyle = C.snow; ball(c, p.sx, p.sy, 62); c.globalAlpha = 0.85; c.fillStyle = C.snow; ball(c, p.x, p.y, 28); c.restore();
  }
}

// ---------- drawing helpers ----------
function ball(c, x, y, r) { c.beginPath(); c.arc(x, y, Math.max(0, r), 0, TAU); c.fill(); }
function oval(c, x, y, rx, ry, rot = 0) { c.beginPath(); c.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), rot, 0, TAU); c.fill(); }
function rrPath(c, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function box(c, x, y, w, h, r, fill) { rrPath(c, x, y, w, h, r); if (fill) c.fillStyle = fill; c.fill(); }
function line(c, pts, w, col) { c.beginPath(); c.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); c.lineWidth = w; c.strokeStyle = col; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke(); }
function poly(c, pts, fill) { c.beginPath(); c.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); c.closePath(); c.fillStyle = fill; c.fill(); }
function glow(c, x, y, r, col, a) { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, rgba(col, a)); g.addColorStop(1, rgba(col, 0)); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); }
const font = (px) => px + 'px Salsa, "Arial Rounded MT Bold", "Trebuchet MS", sans-serif';
function txt(c, s, x, y, px, col, o = {}) {
  c.font = font(px); c.textAlign = o.a || 'center'; c.textBaseline = o.b || 'middle';
  if (o.max) { const w = c.measureText(s).width; if (w > o.max) c.font = font(px * o.max / w); }
  if (o.o) { c.lineJoin = 'round'; c.lineWidth = o.ow || px * 0.22; c.strokeStyle = o.o; c.strokeText(s, x, y); }
  c.fillStyle = col; c.fillText(s, x, y);
}
function wrap(c, s, px, max) { c.font = font(px); const out = []; for (const para of String(s).split('\n')) { let l = ''; for (const w of para.split(' ')) { const t = l ? l + ' ' + w : w; if (l && c.measureText(t).width > max) { out.push(l); l = w; } else l = t; } out.push(l); } return out; }
function para(c, s, x, y, px, col, max, o = {}) { const L = wrap(c, s, px, max), lh = px * (o.lh || 1.28); let yy = o.mid ? y - (L.length - 1) * lh / 2 : y; for (const l of L) { txt(c, l, x, yy, px, col, o); yy += lh; } return L.length * lh; }
function star(c, x, y, r, fill, rot = 0) { c.beginPath(); for (let i = 0; i < 10; i++) { const a = rot - Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * 0.48 : r; c[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); c.lineJoin = 'round'; c.fillStyle = fill; c.fill(); }
function starRow(c, x, y, n, of, r, gap) { gap = gap || r * 2.3; for (let i = 0; i < of; i++) { const sx = x + (i - (of - 1) / 2) * gap; star(c, sx, y + r * 0.1, r * 1.16, i < n ? C.goldD : 'rgba(11,22,54,.45)'); star(c, sx, y, r, i < n ? C.gold : 'rgba(180,200,235,.35)'); } }

// a paper card with a candy cane edge
const _cane = {};
function card(c, x, y, w, h) {
  c.save(); c.shadowColor = 'rgba(5,10,30,.5)'; c.shadowBlur = 30 * G.k; c.shadowOffsetY = 10 * G.k; box(c, x, y, w, h, 26, C.white); c.restore();
  c.save(); rrPath(c, x, y, w, h, 26); c.clip(); c.fillStyle = '#fff'; c.fillRect(x, y, w, h);
  c.strokeStyle = C.red; c.lineWidth = 13; c.beginPath(); for (let i = -h; i < w + h; i += 36) { c.moveTo(x + i, y + h); c.lineTo(x + i + h, y); } c.stroke();
  c.restore(); box(c, x + 13, y + 13, w - 26, h - 26, 16, C.cream);
}

// buttons are drawn and read in one call. Returns true on the frame it was pressed.
function button(c, id, x, y, w, h, label, o = {}) {
  const b = { id, x, y, w, h, nofocus: o.nofocus }; G.btns.push(b);
  const n = o.nofocus ? -2 : G.btns.filter((q) => !q.nofocus).length - 1;
  const live = !G.tr && !o.off && (!G.paused || o.top);
  let held = false; if (live) for (const p of G.ptr.values()) if (inBtn(b, p.sx, p.sy) && inBtn(b, p.x, p.y)) held = true;
  const foc = G.focus === n && G.mode === 'keys', over = live && G.mode === 'mouse' && inBtn(b, G.mx, G.my);
  const base = o.col || C.red, lip = o.lip || mixHex(base, '#000000', 0.32), d = held ? 5 : 0;
  c.save(); if (o.off) c.globalAlpha = 0.45;
  if (foc) { box(c, x - 7, y - 7, w + 14, h + 21, (o.r || 20) + 7, C.gold); }
  box(c, x, y + 8, w, h, o.r || 20, lip); box(c, x, y + d, w, h, o.r || 20, over ? mixHex(base, '#ffffff', 0.14) : base);
  c.globalAlpha *= 0.22; box(c, x + 8, y + 6 + d, w - 16, h * 0.34, 12, '#ffffff'); c.globalAlpha /= 0.22;
  if (o.icon) o.icon(c, x + (label ? 38 : w / 2), y + h / 2 + d);
  if (label) txt(c, label, x + w / 2 + (o.icon ? 18 : 0), y + h / 2 + d + 2, o.px || h * 0.44, o.ink || C.white, { max: w - 28 - (o.icon ? 40 : 0) });
  c.restore();
  if (!live) return false;
  let go = false;
  G.taps = G.taps.filter((t) => { if (!go && inBtn(b, t.sx, t.sy) && inBtn(b, t.x, t.y)) { go = true; return false; } return true; });
  if ((foc && pressed('Enter', 'Space')) || (o.key && pressed(...[].concat(o.key)))) { go = true; G.hit.clear(); }
  if (go && !o.quiet) Snd.play('click');
  return go;
}
// an invisible button over something in the 3D picture. Returns 0, 1 (pointed at) or 2 (pressed)
function zone(id, x, y, w, h, o = {}) {
  const b = { id, x, y, w, h, nofocus: o.nofocus }; G.btns.push(b); const n = o.nofocus ? -2 : G.btns.filter((q) => !q.nofocus).length - 1;
  if (G.tr || o.off || G.paused) return 0; let on = (G.focus === n && G.mode === 'keys') || (G.mode === 'mouse' && inBtn(b, G.mx, G.my)); for (const p of G.ptr.values()) if (inBtn(b, p.sx, p.sy)) on = true;
  let go = false; G.taps = G.taps.filter((t) => { if (!go && inBtn(b, t.sx, t.sy) && inBtn(b, t.x, t.y)) { go = true; return false; } return true; });
  if ((G.focus === n && G.mode === 'keys' && pressed('Enter', 'Space')) || (o.key && pressed(...[].concat(o.key)))) { go = true; G.hit.clear(); }
  return go ? 2 : on ? 1 : 0;
}
// a round button you hold down (flying, tiptoe). Returns true while it is held.
function holdBtn(c, id, x, y, r, o = {}) {
  G.btns.push({ id, x, y, r, nofocus: true });
  let held = !!(o.keys && key(...o.keys));
  if (!G.paused && !G.tr) for (const p of G.ptr.values()) if (p.ui && dist(p.x, p.y, x, y) < r * 1.25) held = true;
  const base = o.col || C.red, d = held ? 5 : 0;
  c.fillStyle = mixHex(base, '#000000', 0.38); ball(c, x, y + 8, r); c.fillStyle = held ? mixHex(base, '#ffffff', 0.25) : base; ball(c, x, y + d, r);
  c.save(); c.globalAlpha = 0.22; c.fillStyle = '#fff'; oval(c, x, y - r * 0.42 + d, r * 0.66, r * 0.36); c.restore();
  if (o.icon) o.icon(c, x, y + d, r);
  if (o.label) txt(c, o.label, x, y + d + (o.icon ? r * 0.52 : 1), o.px || r * 0.42, o.ink || C.white, { max: r * 1.7 });
  return held && !G.paused;
}
function mixHex(a, b, t) { const p = rgb(a), q = rgb(b); return '#' + [0, 1, 2].map((i) => Math.round(p[i] + (q[i] - p[i]) * t).toString(16).padStart(2, '0')).join(''); }

// ---------- small picture icons ----------
const Icon = {
  home: (c, x, y) => { poly(c, [x - 15, y, x, y - 14, x + 15, y], '#fff'); box(c, x - 10, y - 2, 20, 15, 2, '#fff'); box(c, x - 3, y + 4, 6, 9, 1, C.red); },
  pause: (c, x, y) => { box(c, x - 9, y - 11, 6, 22, 2, '#fff'); box(c, x + 3, y - 11, 6, 22, 2, '#fff'); },
  sound: (on) => (c, x, y) => { poly(c, [x - 13, y - 5, x - 6, y - 5, x + 2, y - 12, x + 2, y + 12, x - 6, y + 5, x - 13, y + 5], '#fff'); c.strokeStyle = '#fff'; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); if (on) { c.arc(x + 2, y, 8, -0.9, 0.9); c.moveTo(x + 2 + 13 * Math.cos(-0.9), y + 13 * Math.sin(-0.9)); c.arc(x + 2, y, 13, -0.9, 0.9); } else { c.moveTo(x + 7, y - 5); c.lineTo(x + 15, y + 5); c.moveTo(x + 15, y - 5); c.lineTo(x + 7, y + 5); } c.stroke(); },
  arrow: (dx, dy) => (c, x, y, r = 40) => { c.save(); c.translate(x, y); c.rotate(Math.atan2(dy, dx)); const q = r * 0.42; poly(c, [q, 0, -q * 0.7, -q, -q * 0.7, q], '#fff'); c.restore(); },
  heart: (c, x, y, r, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(x, y + r * 0.9); c.bezierCurveTo(x - r * 1.6, y - r * 0.2, x - r * 0.8, y - r * 1.3, x, y - r * 0.4); c.bezierCurveTo(x + r * 0.8, y - r * 1.3, x + r * 1.6, y - r * 0.2, x, y + r * 0.9); c.fill(); },
};

// ---------- little bits that fly: sparkles, snow puffs, confetti ----------
const Bits = {
  list: [],
  add(o) { if (this.list.length < 260) this.list.push(Object.assign({ x: 0, y: 0, vx: 0, vy: 0, g: 0, r: 4, life: 0.8, age: 0, col: C.gold, k: 'dot', rot: rnd(TAU), vr: rnd(-6, 6) }, o)); },
  burst(x, y, n, o = {}) { for (let i = 0; i < n; i++) { const a = rnd(TAU), v = rnd(o.v0 || 40, o.v || 190); this.add(Object.assign({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (o.up || 0), g: 240, r: rnd(2.5, 6), life: rnd(0.45, 1), col: o.cols ? pick(o.cols) : C.gold }, o.each || {})); } },
  step(dt) { for (const b of this.list) { b.age += dt; b.vy += b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.rot += b.vr * dt; } this.list = this.list.filter((b) => b.age < b.life); },
  draw(c) { for (const b of this.list) { const q = 1 - b.age / b.life; c.globalAlpha = Math.min(1, q * 1.8); if (b.k === 'star') star(c, b.x, b.y, b.r * 1.5, b.col, b.rot); else if (b.k === 'strip') { c.save(); c.translate(b.x, b.y); c.rotate(b.rot); c.fillStyle = b.col; c.fillRect(-b.r, -b.r * 0.45, b.r * 2, b.r * 0.9 * Math.abs(Math.cos(b.rot * 1.7)) + 1); c.restore(); } else { c.fillStyle = b.col; ball(c, b.x, b.y, b.r * (0.4 + q * 0.6)); } } c.globalAlpha = 1; },
};
const PARTY = ['#ff5d73', '#ffc94d', '#58d68d', '#6cc3ff', '#ffffff', '#ff9ee0'];
function confetti(n = 90) { for (let i = 0; i < n; i++) Bits.add({ x: rnd(G.W), y: rnd(-260, -10), vx: rnd(-30, 30), vy: rnd(120, 240), g: 50, r: rnd(5, 9), life: rnd(2.4, 4), col: pick(PARTY), k: 'strip' }); }

const Snow = {
  f: null,
  draw(c, dt, o = {}) {
    if (!this.f) this.f = Array.from({ length: 130 }, () => ({ x: Math.random(), y: Math.random(), z: rnd(0.35, 1), p: rnd(TAU) }));
    const n = o.n || 130, h = o.h || G.H, wind = o.wind || 0; c.fillStyle = '#fff';
    for (let i = 0; i < n; i++) { const s = this.f[i]; s.y += dt * (0.045 + s.z * 0.09) * (o.v || 1); s.x += dt * (wind * s.z + Math.sin(G.t * 0.8 + s.p) * 0.012); if (s.y > 1.02) { s.y = -0.02; s.x = Math.random(); } if (s.x > 1.02) s.x -= 1.04; if (s.x < -0.02) s.x += 1.04; c.globalAlpha = (0.25 + s.z * 0.6) * (o.a || 1); ball(c, s.x * G.W, s.y * h, 1 + s.z * 2.8); }
    c.globalAlpha = 1;
  },
};

// ---------- scenes ----------
function go(name, data, at) { if (G.tr) return; G.tr = { name, data, p: 0, x: at ? at[0] : G.W / 2, y: at ? at[1] : G.H / 2, half: false }; Snd.play('whoosh'); }
function enter(name, data) { if (G.scene && G.scene.exit) G.scene.exit(); G.scene = G.scenes[name]; G.name = name; G.paused = false; G.focus = -1; G.shake = 0; Bits.list = []; G.keys.clear(); G.hit.clear(); G.taps = []; if (G.scene.enter) G.scene.enter(data || {}); }

// top corner buttons and the pause card, the same in every scene
function corner(c, home) {
  if (home === 'pause') { if (button(c, 'pause', 18, 16, 54, 48, '', { icon: Icon.pause, col: '#3a5fa8', r: 14, key: ['Escape', 'KeyP'], nofocus: true })) G.paused = true; }
  else if (home) { if (button(c, 'home', 18, 16, 54, 48, '', { icon: Icon.home, col: C.red, r: 14, key: 'Escape', nofocus: true })) go(home === true ? 'menu' : home); }
  if (button(c, 'mute', G.W - 72, 16, 54, 48, '', { icon: Icon.sound(!G.save.mute), col: '#3a5fa8', r: 14, key: 'KeyM', nofocus: true, quiet: true })) { G.save.mute = !G.save.mute; store(); Snd.setMute(G.save.mute); Snd.play('click'); }
}
function pauseCard(c) {
  c.fillStyle = 'rgba(8,16,44,.66)'; c.fillRect(0, 0, G.W, G.H);
  const w = 420, x = (G.W - w) / 2, y = 150; card(c, x, y, w, 410); txt(c, 'Cocoa break', G.W / 2, y + 76, 50, C.redD);
  const s = G.scene;
  if (button(c, 'p1', x + 55, y + 128, w - 110, 66, 'Keep playing', { col: C.green, top: true, key: 'Escape' })) G.paused = false;
  if (button(c, 'p2', x + 55, y + 214, w - 110, 66, 'Start over', { col: '#3a5fa8', top: true })) { G.paused = false; if (s.restart) s.restart(); }
  if (button(c, 'p3', x + 55, y + 300, w - 110, 66, 'Leave', { col: C.red, top: true })) { G.paused = false; go(s.back || 'menu'); }
}

// ---------- the loop ----------
function tick(dt) {
  G.dt = dt; G.t += dt;
  const c = G.c, s = G.scene; G.btns = [];
  if (G.tr) {
    const T = G.tr; T.p += dt / 0.42;
    if (!T.half && T.p >= 1) { T.half = true; const d = T; enter(d.name, d.data); G.tr = T; T.p = 1; T.x = G.W / 2; T.y = G.H / 2; }
    if (T.p >= 2) G.tr = null;
  }
  // moving between buttons with the arrow keys or Tab, only on screens with buttons to choose
  const nb = G.btnsLast.filter((b) => !b.nofocus);
  if (nb.length && (G.paused || !s.canPause || s.over)) {
    const f = pressed('ArrowRight', 'ArrowDown', 'Tab') ? 1 : pressed('ArrowLeft', 'ArrowUp') ? -1 : 0;
    if (f) { G.focus = G.focus < 0 ? (f > 0 ? 0 : nb.length - 1) : (G.focus + f + nb.length) % nb.length; Snd.play('tick'); }
    else if (G.focus < 0 && G.mode === 'keys' && pressed('Enter')) { G.focus = 0; }
  }
  const cur = G.scene, frozen = G.paused || (G.tr && !G.tr.half) || G.upright;
  if (!frozen) { if (cur.update) cur.update(dt); Bits.step(dt); }
  G.shake = Math.max(0, G.shake - dt * 28);
  c.setTransform(G.k * G.dpr, 0, 0, G.k * G.dpr, 0, 0); c.globalAlpha = 1; c.clearRect(0, 0, G.W, G.H);
  c.save(); if (G.shake > 0.2) c.translate(rnd(-G.shake, G.shake), rnd(-G.shake, G.shake));
  G.scene.draw(c, frozen ? 0 : dt); c.restore();
  if (G.paused) pauseCard(c);
  if (G.tr) {
    const T = G.tr, q = T.half ? ease.io(T.p - 1) : 1 - ease.io(T.p), R = Math.hypot(G.W, G.H) * 0.72 * q;
    c.fillStyle = C.ink; c.beginPath(); c.rect(-5, -5, G.W + 10, G.H + 10); c.arc(T.x, T.y, Math.max(0, R), 0, TAU, true); c.fill('evenodd');
  }
  if (G.upright) drawTurn(c);
  G.btnsLast = G.btns; G.hit.clear(); G.taps = [];
}
function drawTurn(c) {
  c.fillStyle = C.ink; c.fillRect(0, 0, G.W, G.H); Snow.draw(c, G.dt);
  const x = G.W / 2, y = 250; c.save(); c.translate(x, y); c.rotate(-Math.PI / 2 * ease.io((G.t % 2.4) / 1.2)); box(c, -60, -105, 120, 210, 18, C.snow); box(c, -48, -88, 96, 176, 6, C.dusk); c.restore();
  txt(c, 'Turn your screen sideways', x, 460, 62, C.snow); txt(c, 'The sleigh needs more room to fly.', x, 530, 36, C.ice);
}
let _last = 0, _slow = 0, _seen = 0;
function frame(now) {
  const raw = now - _last, dt = Math.min(0.05, raw / 1000 || 0.016); _last = now; tick(dt);
  // too slow for a while: draw the 3D picture a little smaller, until it runs smoothly
  if (raw < 200 && ++_seen > 90) { _slow = _slow * 0.96 + raw * 0.04; if (_slow > 23 && R.q > 0.5) { R.q = Math.max(0.5, R.q - 0.12); _seen = 0; _slow = 16; size3D(); } }
  requestAnimationFrame(frame);
}
