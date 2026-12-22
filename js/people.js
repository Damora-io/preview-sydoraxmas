'use strict';
// The cast: Santa, elves, kids, reindeer, cat, dog, parrot. Built from soft round shapes, big heads, rosy noses, chunky knits.
// Everyone stands at 0,0,0 and looks toward +z.

const TYPE = {
  plain: {}, cloth: { p: 'felt', f: 0.75, g: 0.03 }, knit: { p: 'knit', f: 0.85, g: 0.02 }, skin: { f: 0.8, g: 0.16 }, fur: { p: 'fur', f: 1, g: 0.02 }, shine: { g: 0.8, f: 0.3 },
  wood: { p: 'grain', g: 0.2 }, metal: { g: 0.62, f: 0.7 }, snow: { p: 'snow', f: 0.55, g: 0.04 }, glow: { e: 1.5, ns: 1, f: 0 }, lamp: { e: 0.85, ns: 1, f: 0 }, matte: { g: 0, f: 0.2 },
};
const _mt = {};
const mt = (c, t = 'plain', x) => { const k = x ? c + t + x.p + x.s + x.c2 + x.g + x.e + x.w : c + t; return _mt[k] || (_mt[k] = m(c, Object.assign({}, TYPE[t], x))); };

const EYE = { white: mt('#fdfcf8', 'shine', { g: 0.55 }), pupil: mt('#120d10', 'shine', { g: 0.9 }), glint: mt('#ffffff', 'glow'), lash: mt('#3a2620', 'matte') };
const SMILE = () => Geo.tube('smile', [[-1, 0.5, -0.3, 0.07], [-0.62, 0.04, -0.02, 0.12], [0, -0.16, 0.08, 0.13], [0.62, 0.04, -0.02, 0.12], [1, 0.5, -0.3, 0.07]], 4, 8);
const ARC = () => Geo.tube('arc', [[-1, 0.3, -0.12, 0.1], [-0.5, -0.02, 0.06, 0.16], [0, -0.12, 0.1, 0.17], [0.5, -0.02, 0.06, 0.16], [1, 0.3, -0.12, 0.1]], 4, 8);
// a blink every few seconds, at a different time for everyone
function blink(id = 0) { const t = (G.t + id * 1.37) % 3.7; return t < 0.13 ? 1 : 0; }

// o: sp half gap, y, z, r, look [x,y], lid 0..1, skin, iris, brow colour, lift, tilt (+ worried, - cross)
function eyes(o) {
  const r = o.r, lid = Math.max(o.lid || 0, o.id !== undefined ? blink(o.id) : 0), lx = (o.look ? o.look[0] : 0), ly = (o.look ? o.look[1] : 0), iris = mt(o.iris || '#5b3a22', 'shine', { g: 0.75 });
  for (const s of [-1, 1]) {
    const x = s * o.sp, y = o.y, z = o.z;
    if (lid < 0.97) {
      blob(EYE.white, x, y, z, r * 0.94, r * 1.14, r * 0.62); const ix = x + lx * r * 0.34 - s * r * 0.08, iy = y + ly * r * 0.36;
      blob(iris, ix, iy, z + r * 0.34, r * 0.6, r * 0.7, r * 0.34); blob(EYE.pupil, ix, iy, z + r * 0.5, r * 0.37, r * 0.44, r * 0.22);
      blob(EYE.glint, ix + r * 0.2, iy + r * 0.28, z + r * 0.68, r * 0.14); blob(EYE.glint, ix - r * 0.18, iy - r * 0.24, z + r * 0.68, r * 0.07);
    } else put(ARC(), EYE.lash, x, y - r * 0.12, z + r * 0.66, r * 0.86, r * 0.8, r * 0.5);
    P.push(); P.move(x, y, z); P.size(r * 1.03, r * 1.24, r * 0.74); P.rx(lerp(-0.95, 1.52, lid)); R.put(Geo.lid(), o.skin); P.pop();
    if (o.brow) { const up = (o.lift || 0) * r * 0.7, t = (o.tilt || 0) * r * 0.8; limb(o.brow, [x - s * r * 0.75, y + r * 1.62 + up + t, z + r * 0.42], [x + s * r * 0.8, y + r * 1.5 + up - t, z + r * 0.12], r * (o.bw || 0.24), r * (o.bw || 0.24) * 0.7); }
  }
}
function mouth(o) { // kind: smile, open, o, flat, sad
  const k = o.k || 'smile', w = o.w, dk = mt('#5a1f22', 'matte');
  if (k === 'smile') put(SMILE(), dk, 0, o.y, o.z, w, w, w); else if (k === 'sad') { P.push(); P.move(0, o.y - w * 0.2, o.z); P.rz(Math.PI); P.size(w * 0.8); R.put(SMILE(), dk); P.pop(); }
  else if (k === 'open') { blob(dk, 0, o.y, o.z - w * 0.16, w * 0.95, w * 0.62, w * 0.4); blob(mt('#e8787a', 'skin'), 0, o.y - w * 0.26, o.z + w * 0.04, w * 0.55, w * 0.26, w * 0.24); blob(mt('#fffaf2', 'shine'), 0, o.y + w * 0.36, o.z + w * 0.05, w * 0.62, w * 0.16, w * 0.2); }
  else if (k === 'o') blob(dk, 0, o.y, o.z - w * 0.1, w * 0.42, w * 0.52, w * 0.3); else limb(dk, [-w * 0.5, o.y, o.z], [w * 0.5, o.y, o.z], w * 0.1);
}
// shoulder to hand with an elbow that bends out and back
function arm(sl, sh, hd, r0, r1, side, bend = 0.12) { const e = V.mix(sh, hd, 0.5); e[0] += side * bend; e[1] -= bend * 0.45; e[2] -= bend * 0.35; limb(sl, sh, e, r0, (r0 + r1) / 2); limb(sl, e, hd, (r0 + r1) / 2, r1); return e; }
function mitten(c, h, r, side) { blob(c, h[0], h[1], h[2], r, r * 1.08, r); blob(c, h[0] - side * r * 0.62, h[1] + r * 0.4, h[2] + r * 0.55, r * 0.42); }

const RED = mt('#c9202f', 'cloth'), REDK = mt('#c9202f', 'knit'), REDD = mt('#8f1523', 'cloth'), TRIM = mt('#fff8ee', 'fur'), BEARD = mt('#fbf6ee', 'fur', { s: 0.7 }), BOOT = mt('#2a2226', 'shine', { g: 0.45 }), GOLD = mt('#f2b13a', 'metal'), GREENK = mt('#1f7d52', 'knit'), GREEN = mt('#1f7d52', 'cloth');
const SKIN = ['#f3c3a2', '#c98a5e', '#8a5536', '#e8b088', '#6b3f28', '#f6cfb3'];

const HATG = () => Geo.tube('hat', [[0, 0.03, 0, 0.19], [0, 0.06, 0, 0.255], [0, 0.15, -0.01, 0.235], [0.02, 0.27, -0.04, 0.175], [0.1, 0.38, -0.07, 0.115], [0.23, 0.39, -0.07, 0.075], [0.31, 0.3, -0.05, 0.045]], 5, 22);

// ---------- Santa ----------
// o: ph walk phase, amp 0..1, sneak 0..1, pose '', look, mood, wave, carry, sack, crouch
function santa(o = {}) {
  const ph = o.ph || 0, a = o.amp || 0, sn = o.sneak || 0, cr = o.crouch || 0, br = Math.sin(G.t * 2.1) * 0.012, SK = mt('#f2bd9c', 'skin'), ROSE = mt('#ee8877', 'skin');
  P.push(); P.move(0, Math.abs(Math.sin(ph)) * 0.05 * a - sn * 0.05 - cr * 0.3, 0); P.rz(Math.sin(ph) * 0.055 * a); if (o.scale) P.size(o.scale);
  if (!o.nolegs) for (const s of [-1, 1]) {
    const q = Math.sin(ph + (s > 0 ? 0 : Math.PI)), up = Math.max(0, Math.cos(ph + (s > 0 ? 0 : Math.PI))) * (0.1 + sn * 0.14) * a, z = q * (0.24 - sn * 0.04) * a, y0 = cr * 0.3;
    limb(REDD, [s * 0.17, 0.5, 0], [s * 0.185, 0.24 + up + y0, z], 0.16, 0.14); put(Geo.ring(0.3), TRIM, s * 0.185, 0.23 + up + y0, z, 0.115, 0.13, 0.115); limb(BOOT, [s * 0.185, 0.2 + up + y0, z], [s * 0.185, 0.1 + up + y0, z], 0.115, 0.115); blob(BOOT, s * 0.19, 0.085 + up + y0, z + 0.07, 0.125, 0.085, 0.19);
  }
  P.push(); P.move(0, 0.3, 0); P.rx(sn * 0.24 + a * 0.05 + (o.lean || 0));
  if (o.sack) { const K = mt('#a8763f', 'knit', { s: 1.4 }); blob(K, 0.02, 0.42, -0.56, 0.36, 0.42, 0.32); blob(K, 0.04, 0.84, -0.42, 0.15, 0.14, 0.13); put(Geo.ring(0.3), GOLD, 0.04, 0.76, -0.45, 0.1, 0.1, 0.1); }
  put(Geo.lathe('coat', [[0.0, 0.0], [0.38, 0.0], [0.47, 0.05], [0.505, 0.2], [0.475, 0.42], [0.385, 0.62], [0.25, 0.77], [0.1, 0.83], [0, 0.84]]), RED, 0, 0, 0, 1 + br, 1, 0.92 + br);
  put(Geo.ring(0.19), TRIM, 0, 0.035, 0, 0.455, 0.46, 0.42); put(Geo.ring(0.05), BOOT, 0, 0.27, 0, 0.485 + br, 1.1, 0.45 + br);
  block(GOLD, 0, 0.27, 0.485, 0.17, 0.14, 0.05, 0.025); block(BOOT, 0, 0.27, 0.5, 0.09, 0.065, 0.045, 0.012);
  limb(TRIM, [0, 0.37, 0.45], [0, 0.6, 0.35], 0.05, 0.045);
  // arms
  const w = Math.sin(ph), LH = [], sw = a * (1 - sn);
  for (const s of [-1, 1]) {
    let h = [s * 0.56, 0.2 + br, 0.12 - s * w * 0.28 * sw]; if (sn) h = V.mix(h, [s * 0.3, 0.62 + Math.sin(ph + s) * 0.05, 0.46], sn);
    if (o.carry) h = [s * 0.25, 0.36, 0.52]; if (o.hold) h = [s * 0.2, 0.55, 0.42]; if (s > 0 && o.sack && !o.carry) h = [0.2, 0.78, 0.3];
    if (o.wave && s < 0) h = [-0.62 + Math.sin(G.t * 9) * 0.09, 0.98, 0.16]; if (o.cheer) h = [s * (0.56 + Math.sin(G.t * 8) * 0.04), 1.06, 0.1]; if (o.shush && s > 0) h = [0.06, 0.8, 0.5]; if (o.hands) h = o.hands[s < 0 ? 0 : 1];
    const e = arm(REDK, [s * 0.36, 0.6, 0.02], h, 0.145, 0.115, s, 0.1); const d = V.norm(V.sub(h, e)); blob(TRIM, h[0] - d[0] * 0.03, h[1] - d[1] * 0.03, h[2] - d[2] * 0.03, 0.135, 0.12, 0.135); mitten(GREENK, V.add(h, V.mul(d, 0.11)), 0.112, s); LH.push(h);
  }
  put(Geo.ring(0.34), GREENK, 0, 0.75, 0.01, 0.235, 0.3, 0.225); P.push(); P.move(0.17, 0.68, 0.27); P.rx(-0.2); P.rz(0.2); block(GREENK, 0, -0.13, 0, 0.14, 0.3, 0.07, 0.035); for (let i = -1; i < 2; i++) limb(mt('#fff1d0', 'cloth'), [i * 0.045, -0.28, 0], [i * 0.05, -0.36, 0], 0.017); P.pop();
  // head
  P.push(); P.move(0, 1.02, 0.05); P.ry((o.turn || 0)); P.rx((o.nod || 0) - sn * 0.12); P.rz(Math.sin(ph) * -0.04 * a + (o.tip || 0));
  blob(SK, 0, 0, 0, 0.3, 0.29, 0.275); for (const s of [-1, 1]) { blob(SK, s * 0.29, -0.02, -0.01, 0.06, 0.085, 0.05); blob(ROSE, s * 0.165, -0.075, 0.2, 0.082, 0.062, 0.055); }
  eyes({ sp: 0.112, y: 0.06, z: 0.225, r: 0.076, look: o.look, lid: o.lid, id: 0, skin: SK, iris: '#3f6f9a', brow: BEARD, bw: 0.34, lift: o.lift || (sn ? 0.4 : 0), tilt: o.tilt || 0 });
  blob(ROSE, 0, -0.045, 0.3, 0.09, 0.08, 0.08);
  blob(BEARD, 0, -0.27, 0.13, 0.27, 0.25, 0.17); blob(BEARD, 0, -0.44, 0.17, 0.16, 0.15, 0.11); blob(BEARD, 0.05, -0.55, 0.19, 0.07, 0.07, 0.06);
  for (const s of [-1, 1]) { blob(BEARD, s * 0.225, -0.13, 0.1, 0.095, 0.17, 0.12); blob(BEARD, s * 0.17, -0.33, 0.15, 0.13, 0.16, 0.12); P.push(); P.move(s * 0.105, -0.13, 0.295); P.rz(-s * 0.42); blob(BEARD, 0, 0, 0, 0.125, 0.055, 0.062); P.pop(); blob(BEARD, s * 0.215, -0.175, 0.27, 0.04); }
  if (o.mood === 'o') mouth({ k: 'o', y: -0.2, z: 0.3, w: 0.09 }); else if (o.mood === 'open') { blob(mt('#5a1f22', 'matte'), 0, -0.2, 0.27, 0.11, 0.1, 0.045); blob(mt('#e8787a', 'skin'), 0, -0.245, 0.295, 0.066, 0.042, 0.024); } else { blob(mt('#5a1f22', 'matte'), 0, -0.175, 0.27, 0.085, 0.06, 0.04); blob(mt('#e8787a', 'skin'), 0, -0.205, 0.292, 0.05, 0.028, 0.022); }
  blob(BEARD, 0, -0.06, -0.09, 0.29, 0.26, 0.22); P.push(); P.move(0, 0.19, -0.03); P.rx(-0.2); P.rz(-0.05); put(Geo.ring(0.25), TRIM, 0, 0, 0, 0.258, 0.25, 0.248);
  P.push(); P.rz(Math.sin(ph) * 0.06 * a + Math.sin(G.t * 1.7) * 0.02); put(HATG(), REDK); blob(TRIM, 0.33, 0.25, -0.045, 0.088); P.pop(); P.pop(); P.pop();
  if (o.carry) for (let i = 0; i < o.carry; i++) { P.push(); P.move(Math.sin(G.t * 5 + i) * 0.012 * i, 0.28 + i * 0.3, 0.68 + i * 0.012); P.ry(0.2 * (i % 2 ? 1 : -1)); gift({ i: (o.gifts && o.gifts[i]) || i, s: 0.34 }); P.pop(); }
  P.pop(); P.pop();
}

// ---------- elves and kids share a small body ----------
// o: skin, hair, hairKind, look...; kind 'elf' or 'kid'
function small(o = {}) {
  const elf = o.kind !== 'kid', ph = o.ph || 0, a = o.amp || 0, SK = mt(o.skin || SKIN[0], 'skin'), RS = mt(mixHex(o.skin || SKIN[0], '#e4573d', 0.42), 'skin'), top = elf ? mt(o.top || '#2a8f5d', 'knit') : mt(o.top || '#5b8fd6', 'cloth', { p: o.pat || 'stripe', s: o.ps || 9, c2: o.top2 || '#ffffff' });
  const leg = elf ? mt('#fff3e0', 'cloth', { p: 'stripe', s: 11, c2: '#c9202f' }) : top, shoe = elf ? mt('#a33a2a', 'cloth') : SK, br = Math.sin(G.t * 2.4 + (o.id || 0)) * 0.008;
  P.push(); if (o.scale) P.size(o.scale); P.move(0, Math.abs(Math.sin(ph)) * 0.04 * a + (o.hop || 0), 0); P.rz(Math.sin(ph) * 0.05 * a);
  if (!o.nolegs) for (const s of [-1, 1]) {
    const q = Math.sin(ph + (s > 0 ? 0 : Math.PI)), up = Math.max(0, Math.cos(ph + (s > 0 ? 0 : Math.PI))) * 0.09 * a, z = o.sit ? 0.32 : q * 0.18 * a, y = o.sit ? 0.12 : 0.07 + up;
    limb(leg, [s * 0.09, 0.38, 0], [s * 0.1, y + 0.03, z], 0.066, 0.055); blob(shoe, s * 0.1, y, z + 0.05, 0.07, 0.058, 0.115); if (elf) { limb(shoe, [s * 0.1, y, z + 0.13], [s * 0.1, y + 0.08, z + 0.2], 0.04, 0.02); blob(GOLD, s * 0.1, y + 0.1, z + 0.2, 0.028); }
  }
  P.push(); P.move(0, 0.3, 0); P.rx((o.lean || 0) + a * 0.06);
  put(Geo.lathe('kidbody', [[0, 0], [0.17, 0.0], [0.205, 0.04], [0.2, 0.16], [0.17, 0.3], [0.12, 0.4], [0.05, 0.44], [0, 0.445]]), top, 0, 0, 0, 1 + br, 1, 0.92 + br);
  if (elf) { put(Geo.ring(0.07), mt('#5a3520', 'shine'), 0, 0.13, 0, 0.197, 0.42, 0.185); block(GOLD, 0, 0.13, 0.19, 0.075, 0.065, 0.03, 0.012); for (let i = 0; i < 7; i++) { P.push(); P.ry(i / 7 * TAU); P.move(0, 0.375, 0.115); P.rx(2.25); put(Geo.cyl(0.05), mt('#c9202f', 'cloth'), 0, 0, 0, 0.062, 0.12, 0.03); P.pop(); } }
  else { for (let i = 0; i < 3; i++) blob(mt('#ffffff', 'shine'), 0, 0.12 + i * 0.1, 0.187 - i * i * 0.014, 0.018); }
  const w = Math.sin(ph);
  for (const s of [-1, 1]) {
    let h = [s * 0.27, 0.1 + br, 0.06 - s * w * 0.2 * a]; if (o.cheer) h = [s * (0.27 + Math.sin(G.t * 9 + s) * 0.03), 0.64, 0.06]; if (o.wave && s < 0) h = [-0.32 + Math.sin(G.t * 9) * 0.06, 0.56, 0.1]; if (o.carry) h = [s * 0.13, 0.22, 0.3]; if (o.point && s < 0) h = [-0.34, 0.36, 0.24]; if (o.torch && s < 0) h = [-0.14, 0.24, 0.3]; if (o.rub && s > 0) h = [0.11, 0.52 + Math.sin(G.t * 7) * 0.02, 0.26]; if (o.hands) h = o.hands[s < 0 ? 0 : 1];
    const e = arm(top, [s * 0.15, 0.34, 0], h, 0.062, 0.052, s, 0.05), d = V.norm(V.sub(h, e)); if (elf) { blob(TRIM, h[0], h[1], h[2], 0.062); mitten(mt('#c9202f', 'knit'), V.add(h, V.mul(d, 0.055)), 0.056, s); } else mitten(SK, V.add(h, V.mul(d, 0.035)), 0.05, s);
    if (o.torch && s < 0) { limb(mt('#d8402f', 'shine'), [h[0], h[1] + 0.04, h[2]], [h[0], h[1] + 0.05, h[2] + 0.2], 0.034, 0.04); blob(mt('#fff2b0', 'glow'), h[0], h[1] + 0.05, h[2] + 0.22, 0.045); }
  }
  // head
  P.push(); P.move(0, 0.66, 0.02); P.ry(o.turn || 0); P.rx(o.nod || 0); P.rz((o.tip || 0) + Math.sin(ph) * -0.05 * a);
  blob(SK, 0, 0, 0, 0.255, 0.245, 0.235); blob(SK, 0, -0.09, 0.05, 0.19, 0.14, 0.17);
  for (const s of [-1, 1]) { blob(RS, s * 0.145, -0.07, 0.165, 0.062, 0.045, 0.045); if (elf) { P.push(); P.move(s * 0.235, 0.0, -0.01); P.rz(-s * 1.08); P.size(1, 1, 0.6); put(Geo.tube('ear', [[0, -0.02, 0, 0.055], [0, 0.07, 0, 0.062], [0, 0.17, 0, 0.036], [0, 0.25, 0, 0.012]], 4, 10), SK); P.pop(); blob(RS, s * 0.33, 0.05, 0.02, 0.028); } else blob(SK, s * 0.25, -0.02, -0.01, 0.045, 0.06, 0.035); }
  eyes({ sp: 0.098, y: 0.03, z: 0.17, r: 0.082, look: o.look, lid: o.lid, id: (o.id || 1), skin: SK, iris: o.iris || '#4a2f1c', brow: mt(o.hair || '#5a3520', 'matte'), bw: 0.2, lift: o.lift || 0, tilt: o.tilt || 0 });
  blob(RS, 0, -0.045, 0.238, 0.043, 0.038, 0.04); mouth({ k: o.mood || 'smile', y: -0.12, z: 0.208, w: o.mood === 'open' ? 0.07 : 0.085 });
  if (elf || o.freckles) for (const s of [-1, 1]) for (let i = 0; i < 3; i++) blob(mt(mixHex(o.skin || SKIN[0], '#8a3a1a', 0.5), 'matte'), s * (0.105 + i * 0.026), -0.045 - (i % 2) * 0.018, 0.212 - i * 0.012, 0.0065);
  hair(o.hairKind || (elf ? 'fringe' : 'mop'), mt(o.hair || '#5a3520', 'fur', { s: 0.6 }));
  if (elf) { P.push(); P.move(0, 0.11, -0.02); P.rx(-0.2); put(Geo.ring(0.2), TRIM, 0, 0, 0, 0.232, 0.24, 0.222); P.rz(Math.sin(ph) * 0.08 * a + Math.sin(G.t * 1.9 + (o.id || 0)) * 0.03); put(Geo.tube('elfhat', [[0, 0.03, 0, 0.17], [0, 0.05, 0, 0.225], [0, 0.12, 0, 0.2], [-0.01, 0.23, -0.03, 0.14], [-0.06, 0.35, -0.07, 0.085], [-0.15, 0.42, -0.1, 0.045], [-0.25, 0.4, -0.1, 0.02]], 5, 20), mt(o.hat || '#c9202f', 'knit')); blob(GOLD, -0.27, 0.36, -0.1, 0.05); P.pop(); }
  P.pop();
  if (o.carry) { P.push(); P.move(0, 0.2, 0.42); gift({ i: o.carry, s: 0.26 }); P.pop(); }
  P.pop(); P.pop();
}
const elf = (o = {}) => small(Object.assign({ kind: 'elf' }, o));
const kid = (o = {}) => small(Object.assign({ kind: 'kid' }, o));
function hair(k, H) {
  if (k === 'fringe') { for (let i = -2; i <= 2; i++) { P.push(); P.move(i * 0.08, 0.13 - Math.abs(i) * 0.02, 0.2 - Math.abs(i) * 0.035); P.rz(i * 0.28 + 0.2); blob(H, 0, 0, 0, 0.055, 0.06, 0.04); P.pop(); } blob(H, 0, -0.01, -0.1, 0.24, 0.21, 0.17); return; }
  blob(H, 0, 0.07, -0.045, 0.268, 0.215, 0.235);
  if (k === 'mop') { for (let i = 0; i < 9; i++) { const a = -1.2 + i * 0.3; blob(H, Math.sin(a) * 0.2, 0.17 + (i % 2) * 0.03, Math.cos(a) * 0.17 - 0.01, 0.075, 0.06, 0.07); } blob(H, 0.03, 0.28, -0.02, 0.09, 0.06, 0.08); }
  else if (k === 'curls') { for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, q = i % 2; if (Math.cos(a) > 0.55 && !q) continue; blob(H, Math.sin(a) * (0.23 - q * 0.05), 0.11 + q * 0.12, Math.cos(a) * (0.17 - q * 0.04) - 0.03, 0.095); } blob(H, 0, 0.27, -0.02, 0.12); }
  else if (k === 'bunches') { for (let i = -2; i <= 2; i++) blob(H, i * 0.08, 0.16, 0.14 - Math.abs(i) * 0.03, 0.065, 0.05, 0.06); for (const s of [-1, 1]) { put(Geo.ring(0.35), mt('#ff6f8a', 'shine'), s * 0.265, 0.08, -0.04, 0.035); blob(H, s * 0.34, 0.03, -0.04, 0.085, 0.12, 0.085); blob(H, s * 0.36, -0.1, -0.03, 0.05, 0.08, 0.05); } }
  else if (k === 'long') { for (let i = -2; i <= 2; i++) blob(H, i * 0.08, 0.16, 0.14 - Math.abs(i) * 0.03, 0.065, 0.05, 0.06); for (const s of [-1, 1]) limb(H, [s * 0.215, 0.05, -0.03], [s * 0.225, -0.27, -0.02], 0.085, 0.06); blob(H, 0, -0.12, -0.13, 0.22, 0.24, 0.1); }
  else if (k === 'afro') { blob(H, 0, 0.13, -0.05, 0.34, 0.28, 0.29); for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; blob(H, Math.sin(a) * 0.27, 0.13 + (i % 3) * 0.07, Math.cos(a) * 0.2 - 0.06, 0.1); } }
}

// ---------- a reindeer ----------
// o: run phase, amp, nose colour, glow 0..1, scarf, look, mood, bust (only the front half, for the box)
const FUR = mt('#8d5a37', 'fur', { s: 0.75 }), FURD = mt('#6b4128', 'fur', { s: 0.75 }), CREAM = mt('#ecd3b2', 'fur', { s: 0.8 }), HOOF = mt('#2d2022', 'shine', { g: 0.4 }), ANT = mt('#d9b083', 'wood');
function antler(s) { P.push(); P.size(s, 1, 1); put(Geo.tube('ant1', [[0, 0, 0, 0.036], [0.1, 0.13, -0.05, 0.034], [0.2, 0.3, -0.06, 0.029], [0.21, 0.5, 0, 0.018]], 5, 10), ANT); put(Geo.tube('ant2', [[0.08, 0.11, -0.04, 0.028], [0.19, 0.15, 0.03, 0.024], [0.25, 0.25, 0.06, 0.016]], 4, 8), ANT); put(Geo.tube('ant3', [[0.19, 0.28, -0.06, 0.026], [0.31, 0.34, -0.05, 0.022], [0.37, 0.46, -0.02, 0.014]], 4, 8), ANT); P.pop(); }
function deerHead(o = {}) {
  const N = mt(o.nose || '#e02b2b', 'shine', { g: 0.8, e: o.glow ? 0.55 : 0 });
  blob(FUR, 0, 0, 0, 0.215, 0.215, 0.23); blob(FUR, 0, 0.17, -0.02, 0.11, 0.07, 0.1); for (let i = 0; i < 4; i++) blob(CREAM, (i - 1.5) * 0.045, 0.2 + (i % 2) * 0.03, 0.09, 0.04, 0.055, 0.045);
  blob(CREAM, 0, -0.095, 0.19, 0.165, 0.135, 0.2); blob(CREAM, 0, -0.04, 0.2, 0.12, 0.1, 0.14);
  eyes({ sp: 0.118, y: 0.06, z: 0.15, r: 0.092, look: o.look, lid: o.lid, id: o.id || 2, skin: FUR, iris: '#3b2313', brow: FURD, bw: 0.2, lift: (o.lift || 0) - 0.35, tilt: o.tilt || 0 });
  blob(N, 0, -0.045, 0.385, 0.092, 0.08, 0.075); mouth({ k: o.mood || 'smile', y: -0.15, z: 0.362, w: 0.11 });
  for (const s of [-1, 1]) { P.push(); P.move(s * 0.2, 0.09, -0.06); P.rz(-s * (1.05 + Math.sin(G.t * 2.3 + s) * 0.06)); P.ry(s * 0.35); blob(FUR, 0, 0.11, 0, 0.062, 0.135, 0.034); blob(mt('#e8a795', 'skin'), 0, 0.11, 0.022, 0.038, 0.095, 0.02); P.pop(); P.push(); P.move(s * 0.09, 0.18, -0.06); antler(s); P.pop(); }
  if (o.glow) R.glow(0, -0.045, 0.45, 0.4 + 0.5 * o.glow, '#ff4a3a', 0.5 * o.glow);
}
function deer(o = {}) {
  const ph = o.run || 0, a = o.amp || 0, bob = Math.sin(ph * 1) * 0.07 * a, pitch = Math.cos(ph) * 0.07 * a;
  P.push(); if (o.scale) P.size(o.scale); P.move(0, bob, 0); P.push(); P.move(0, 0.95, 0); P.rx(-pitch); P.move(0, -0.95, 0);
  if (!o.bust) {
    for (const s of [-1, 1]) for (const f of [1, 0]) {
      const p = ph + (f ? 0 : 2.4) + s * 0.35, A = Math.sin(p) * 0.75 * a, K = (0.35 + 0.65 * Math.max(0, Math.cos(p))) * a; P.push(); P.move(s * 0.16, 0.78, f ? 0.42 : -0.46); P.rx(-A * (f ? 1 : 0.9)); limb(FUR, [0, 0.02, 0], [0, -0.34, f ? 0 : 0.03], f ? 0.105 : 0.13, 0.062); P.move(0, -0.34, f ? 0 : 0.03); P.rx(f ? K * 1.3 : K * 0.9); limb(FURD, [0, 0, 0], [0, -0.32, 0], 0.056, 0.044); limb(HOOF, [0, -0.34, 0.005], [0, -0.42, 0.015], 0.058, 0.066); P.pop();
    }
    blob(FUR, 0, 0.95, -0.42, 0.3, 0.31, 0.34); blob(FUR, 0, 0.94, -0.02, 0.285, 0.29, 0.5); blob(CREAM, 0, 1.02, -0.71, 0.13, 0.12, 0.09); P.push(); P.move(0, 1.1, -0.72); P.rx(-0.7 + Math.sin(G.t * 6) * 0.14); blob(CREAM, 0, 0.07, 0, 0.065, 0.12, 0.06); P.pop();
        P.push(); P.move(0, 0.95, 0.12); P.rx(Math.PI / 2); put(Geo.ring(0.1), mt('#b81c2c', 'shine', { g: 0.35 }), 0, 0, 0, 0.292, 0.7, 0.3); for (let i = 0; i < 7; i++) { const q = -1.5 + i * 0.5; blob(GOLD, Math.sin(q) * 0.315, 0, -Math.cos(q) * 0.325, 0.038); } P.pop();
  }
  blob(FUR, 0, 0.96, 0.38, 0.285, 0.32, 0.33); blob(CREAM, 0, 0.9, 0.55, 0.2, 0.25, 0.17);
  limb(FUR, [0, 1.05, 0.45], [0, 1.45, 0.66], 0.21, 0.15); blob(CREAM, 0, 1.2, 0.66, 0.13, 0.2, 0.1);
  if (o.scarf) { const S = mt(o.scarf, 'knit'); P.push(); P.move(0, 1.28, 0.58); P.rx(0.48); put(Geo.ring(0.34), S, 0, 0, 0, 0.175, 0.2, 0.18); P.pop(); P.push(); P.move(0.12, 1.24, 0.75); P.rx(-0.25 - a * 0.9); P.rz(0.25); block(S, 0, -0.14, 0, 0.12, 0.32, 0.055, 0.027); P.pop(); }
  P.push(); P.move(0, 1.56, 0.74); P.rx((o.nod || 0) + pitch * 1.5); P.ry(o.turn || 0); P.rz(o.tip || 0); deerHead(o); P.pop();
  P.pop(); P.pop();
}

// ---------- pets. wake 0 asleep .. 1 awake ----------
function cat(o = {}) {
  const F = mt(o.c || '#e08a3c', 'fur'), D = mt(o.c2 || '#b9622a', 'fur'), W = mt('#fff3e2', 'fur'), aw = o.wake || 0, br = Math.sin(G.t * 2 + 1) * 0.015 * (1 - aw), I = mt('#f2a59a', 'skin');
  P.push(); if (o.scale) P.size(o.scale);
  if (aw < 0.5) { // curled up like a bun
    blob(F, 0, 0.17, 0, 0.36, 0.19 + br, 0.29); for (let i = 0; i < 4; i++) { P.push(); P.move(-0.02 + i * 0.09 - 0.1, 0.21, -0.02); blob(D, 0, 0.055 + br, 0, 0.025, 0.11, 0.21); P.pop(); }
    put(Geo.tube('cattail', [[0.3, 0.1, -0.1, 0.06], [0.38, 0.09, 0.12, 0.062], [0.24, 0.08, 0.31, 0.06], [0, 0.08, 0.36, 0.055], [-0.16, 0.09, 0.33, 0.045]], 5, 10), F); P.push(); P.move(-0.24, 0.17, 0.17); P.ry(-0.35); P.rx(0.25); P.rz(0.25); catHead(o, F, D, W, I, o.stir ? 0.55 + Math.sin(G.t * 9) * 0.2 : 1); P.pop();
  } else { // sitting up
    blob(F, 0, 0.25, -0.04, 0.23, 0.27, 0.22); blob(W, 0, 0.27, 0.13, 0.12, 0.19, 0.09); for (const s of [-1, 1]) { limb(F, [s * 0.09, 0.25, 0.13], [s * 0.09, 0.05, 0.2], 0.06, 0.05); blob(W, s * 0.09, 0.04, 0.23, 0.055, 0.04, 0.07); }
    P.push(); P.move(0.18, 0.08, -0.14); P.ry(-0.5); P.rz(Math.sin(G.t * 6) * 0.2); put(Geo.tube('cattail2', [[0, 0, 0, 0.055], [0.18, 0.05, -0.02, 0.055], [0.28, 0.2, 0, 0.05], [0.24, 0.38, 0.03, 0.035]], 5, 10), F); P.pop();
    P.push(); P.move(0, 0.6, 0.07); P.ry(Math.sin(G.t * 1.9) * 0.7 * (o.scan || 0)); catHead(o, F, D, W, I, 0); P.pop();
  }
  P.pop();
}
function catHead(o, F, D, W, I, lid) {
  blob(F, 0, 0, 0, 0.2, 0.17, 0.17); blob(W, 0, -0.06, 0.11, 0.1, 0.07, 0.08); for (let i = -1; i < 2; i++) blob(D, i * 0.05, 0.145, 0.04, 0.016, 0.03, 0.08);
  for (const s of [-1, 1]) { P.push(); P.move(s * 0.12, 0.1, 0); P.rz(-s * 0.3); put(Geo.cyl(0.05), F, 0, 0, 0, 0.075, 0.15, 0.045); put(Geo.cyl(0.05), I, 0, 0.01, 0.022, 0.045, 0.1, 0.03); P.pop(); for (let k = 0; k < 2; k++) limb(EYE.glint, [s * 0.1, -0.05 - k * 0.025, 0.15], [s * 0.24, -0.035 - k * 0.045, 0.13], 0.004); }
  eyes({ sp: 0.078, y: 0.02, z: 0.125, r: 0.052, lid, skin: F, iris: '#6fae3c', id: lid ? undefined : 3 }); blob(I, 0, -0.03, 0.18, 0.024, 0.018, 0.018); mouth({ k: o.mood || 'smile', y: -0.075, z: 0.175, w: 0.035 });
}
function dog(o = {}) {
  const F = mt(o.c || '#e9dcc6', 'fur'), D = mt(o.c2 || '#7a4a2c', 'fur'), aw = o.wake || 0, br = Math.sin(G.t * 1.7) * 0.018 * (1 - aw), N = mt('#2a1d1c', 'shine'), T = mt('#d64545', 'cloth');
  P.push(); if (o.scale) P.size(o.scale);
  if (aw < 0.5) { blob(F, 0.08, 0.2, -0.04, 0.42, 0.21 + br, 0.27); blob(D, 0.2, 0.28, -0.05, 0.22, 0.15 + br, 0.23); for (const s of [-1, 1]) { limb(F, [-0.2, 0.09, s * 0.12 + 0.04], [-0.46, 0.06, s * 0.13 + 0.09], 0.075, 0.065); blob(F, 0.36, 0.08, s * 0.2 + 0.03, 0.13, 0.08, 0.09); } limb(D, [0.46, 0.2, -0.05], [0.66, 0.1, 0.06], 0.06, 0.03); put(Geo.ring(0.26), T, -0.26, 0.21, 0.05, 0.16, 0.16, 0.16); P.push(); P.move(-0.38, 0.23, 0.1); P.ry(-0.75); P.rx(0.16); dogHead(o, F, D, N, o.stir ? 0.5 + Math.sin(G.t * 9) * 0.2 : 1); P.pop(); }
  else { blob(F, 0, 0.3, -0.06, 0.26, 0.31, 0.26); blob(D, 0.06, 0.38, -0.17, 0.23, 0.22, 0.17); for (const s of [-1, 1]) { limb(F, [s * 0.11, 0.32, 0.12], [s * 0.12, 0.06, 0.22], 0.075, 0.062); blob(F, s * 0.12, 0.05, 0.27, 0.075, 0.05, 0.1); blob(F, s * 0.24, 0.1, 0.02, 0.09, 0.1, 0.16); } P.push(); P.move(0, 0.12, -0.28); P.ry(Math.sin(G.t * 14) * 0.5); limb(D, [0, 0, 0], [0, 0.18, -0.24], 0.055, 0.025); P.pop(); put(Geo.ring(0.24), T, 0, 0.58, 0.02, 0.165, 0.18, 0.165); blob(GOLD, 0, 0.53, 0.2, 0.038); P.push(); P.move(0, 0.75, 0.08); P.ry(Math.sin(G.t * 1.7) * 0.7 * (o.scan || 0)); dogHead(o, F, D, N, 0); P.pop(); }
  P.pop();
}
function dogHead(o, F, D, N, lid) {
  blob(F, 0, 0, 0, 0.21, 0.19, 0.19); blob(D, 0.1, 0.06, 0.06, 0.12, 0.12, 0.12); blob(F, 0, -0.055, 0.17, 0.12, 0.095, 0.14); blob(N, 0, 0.0, 0.3, 0.052, 0.042, 0.04);
  for (const s of [-1, 1]) { P.push(); P.move(s * 0.17, 0.11, -0.02); P.rz(s * 0.42); blob(D, s * 0.03, -0.12, 0.02, 0.065, 0.16, 0.05); P.pop(); }
  eyes({ sp: 0.088, y: 0.045, z: 0.135, r: 0.05, lid, skin: F, iris: '#4a2f1c', id: lid ? undefined : 4 }); mouth({ k: o.mood || 'smile', y: -0.095, z: 0.275, w: 0.05 }); if (o.mood === 'open') blob(mt('#f0787c', 'skin'), 0, -0.14, 0.27, 0.04, 0.05, 0.02);
}
function parrot(o = {}) {
  const F = mt('#2fae62', 'fur'), Y = mt('#ffcc3d', 'fur'), B = mt('#e8553a', 'shine', { g: 0.4 }), L = mt('#3f7fd6', 'fur'), aw = o.wake || 0, W = mt('#8a5a34', 'wood');
  limb(W, [0, 0.03, 0], [0, 1.05, 0], 0.035); put(Geo.cyl(0.8), W, 0, 0, 0, 0.24, 0.05, 0.24); limb(W, [-0.3, 1.05, 0], [0.3, 1.05, 0], 0.03);
  P.push(); P.move(0, 1.1, 0); if (o.scale) P.size(o.scale); const f = aw > 0.5 ? 0.6 + Math.sin(G.t * 24) * 0.5 : 0;
  blob(F, 0, 0.17, 0, 0.145, 0.2, 0.14); blob(Y, 0, 0.15, 0.06, 0.1, 0.15, 0.09); for (const s of [-1, 1]) { P.push(); P.move(s * 0.12, 0.25, -0.01); P.rz(s * f); blob(F, s * 0.02, -0.1, 0, 0.045, 0.15, 0.1); blob(L, s * 0.025, -0.2, -0.02, 0.035, 0.11, 0.07); P.pop(); limb(B, [s * 0.05, 0.0, 0.03], [s * 0.05, -0.04, 0.04], 0.018); } P.push(); P.move(0, 0.05, -0.1); P.rx(0.5); blob(L, 0, -0.14, 0, 0.055, 0.2, 0.03); P.pop();
  P.push(); P.move(0, 0.4, 0.02); if (aw < 0.5) { P.rz(0.3); P.rx(0.35); } else P.ry(Math.sin(G.t * 2.2) * 0.7 * (o.scan || 0)); blob(F, 0, 0, 0, 0.135, 0.13, 0.13); for (let i = 0; i < 3; i++) { P.push(); P.move(0, 0.1, -0.02 - i * 0.03); P.rx(-0.3 - i * 0.3); blob(Y, 0, 0.06, 0, 0.022, 0.08, 0.02); P.pop(); } blob(B, 0, -0.01, 0.13, 0.045, 0.05, 0.065); blob(B, 0, -0.055, 0.155, 0.028, 0.04, 0.03); eyes({ sp: 0.066, y: 0.03, z: 0.09, r: 0.04, lid: aw < 0.5 ? (o.stir ? 0.5 + Math.sin(G.t * 9) * 0.2 : 1) : 0, skin: F, iris: '#2a1d1c' }); P.pop(); P.pop();
}

// ---------- presents ----------
const GIFTS = [['#c9202f', '#ffd76a'], ['#1f7d52', '#fff4dc'], ['#2f6fc4', '#ffffff'], ['#f0a92e', '#c9202f'], ['#7b4bb5', '#ffd76a'], ['#e85d86', '#ffffff'], ['#17858f', '#ffd76a'], ['#fff4dc', '#c9202f']];
const GPAT = ['felt', 'dot', 'stars', 'stripe', 'felt', 'dot', 'stripe', 'stars'];
const BOW = () => Geo.tube('bow', [[0, 0, 0, 0.05], [0.16, 0.13, 0, 0.055], [0.34, 0.13, 0, 0.06], [0.36, -0.01, 0, 0.055], [0.17, -0.02, 0, 0.05], [0.01, 0, 0, 0.045]], 5, 8);
function gift(o = {}) { // sits on y=0
  const [a, b] = GIFTS[(o.i || 0) % 8], s = o.s || 0.4, w = s * (o.w || 1), h = s * (o.h || 0.86), d = s * (o.d || 1), A = mt(a, 'plain', { p: GPAT[(o.i || 0) % 8], s: 3.1 / s * 0.9, c2: mixHex(a, '#ffffff', 0.45), g: 0.32 }), B = mt(b, 'shine', { g: 0.5 });
  block(A, 0, h / 2, 0, w, h, d, s * 0.06); block(B, 0, h / 2, 0, w * 0.2, h + s * 0.02, d + s * 0.02, s * 0.03); block(B, 0, h / 2, 0, w + s * 0.02, h + s * 0.02, d * 0.2, s * 0.03);
  for (const q of [0, Math.PI / 2, Math.PI, Math.PI * 1.5]) { P.push(); P.move(0, h, 0); P.ry(q + 0.4); P.size(s); R.put(BOW(), B); P.pop(); } blob(B, 0, h + s * 0.03, 0, s * 0.09);
}
