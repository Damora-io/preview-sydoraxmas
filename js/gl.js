'use strict';
// Our own small 3D engine (WebGL 2, no libraries). Soft film-style light: a key light with shadows, warm lamps,
// a cool rim, knit / fur / wood / snow surfaces drawn in the shader, glow, and a gentle colour finish.

// ---------- a transform pen: 3x4 rows [a b c x | d e f y | g h i z] ----------
const P = {
  st: Array.from({ length: 40 }, () => new Float32Array(12)), i: 0, m: null,
  reset() { this.i = 0; this.m = this.st[0]; this.m.fill(0); this.m[0] = this.m[5] = this.m[10] = 1; return this; },
  push() { const a = this.m; this.m = this.st[++this.i]; this.m.set(a); return this; },
  pop() { this.m = this.st[--this.i]; return this; },
  move(x, y, z) { const m = this.m; m[3] += m[0] * x + m[1] * y + m[2] * z; m[7] += m[4] * x + m[5] * y + m[6] * z; m[11] += m[8] * x + m[9] * y + m[10] * z; return this; },
  size(x, y = x, z = x) { const m = this.m; m[0] *= x; m[4] *= x; m[8] *= x; m[1] *= y; m[5] *= y; m[9] *= y; m[2] *= z; m[6] *= z; m[10] *= z; return this; },
  _r(a, i, j) { const m = this.m, c = Math.cos(a), s = Math.sin(a); for (let r = 0; r < 12; r += 4) { const p = m[r + i], q = m[r + j]; m[r + i] = p * c + q * s; m[r + j] = -p * s + q * c; } return this; },
  rx(a) { return this._r(a, 1, 2); }, ry(a) { return this._r(a, 2, 0); }, rz(a) { return this._r(a, 0, 1); },
  at(x, y, z) { const m = this.m; return [m[0] * x + m[1] * y + m[2] * z + m[3], m[4] * x + m[5] * y + m[6] * z + m[7], m[8] * x + m[9] * y + m[10] * z + m[11]]; },
};
P.reset();

// ---------- vectors and 4x4 (column major) ----------
const V = {
  sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], mul: (a, s) => [a[0] * s, a[1] * s, a[2] * s],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  norm: (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, mix: (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)],
};
const M4 = {
  mul(a, b) { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; },
  persp(fov, as, n, f) { const t = 1 / Math.tan(fov / 2), o = new Float32Array(16); o[0] = t / as; o[5] = t; o[10] = (f + n) / (n - f); o[11] = -1; o[14] = 2 * f * n / (n - f); return o; },
  ortho(r, n, f) { const o = new Float32Array(16); o[0] = 1 / r; o[5] = 1 / r; o[10] = -2 / (f - n); o[14] = -(f + n) / (f - n); o[15] = 1; return o; },
  look(e, t, up = [0, 1, 0]) { const z = V.norm(V.sub(e, t)), x = V.norm(V.cross(up, z)), y = V.cross(z, x); return { m: new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -V.dot(x, e), -V.dot(y, e), -V.dot(z, e), 1]), x, y, z }; },
};

// ---------- shapes ----------
const Geo = {
  all: [], cache: {},
  make(pos, nrm, idx) { for (let i = 0; i < idx.length; i += 3) { const [a, b, c] = [idx[i] * 3, idx[i + 1] * 3, idx[i + 2] * 3], ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2], vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2], d = (uy * vz - uz * vy) * (nrm[a] + nrm[b] + nrm[c]) + (uz * vx - ux * vz) * (nrm[a + 1] + nrm[b + 1] + nrm[c + 1]) + (ux * vy - uy * vx) * (nrm[a + 2] + nrm[b + 2] + nrm[c + 2]); if (d < 0) { const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; } }
    const g = { pos: new Float32Array(pos), nrm: new Float32Array(nrm), idx: new Uint16Array(idx), n: 0, buf: new Float32Array(24 * 8), vao: null, vbo: null }; this.all.push(g); return g; },
  get(k, f) { return this.cache[k] || (this.cache[k] = f()); },
  grid(nu, nv, f) { const p = [], n = [], ix = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const q = f(i / nu, j / nv); p.push(q[0], q[1], q[2]); n.push(q[3], q[4], q[5]); } const w = nu + 1; for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * w + i; ix.push(a, a + 1, a + w, a + 1, a + w + 1, a + w); } return this.make(p, n, ix); },
  ball() { return this.get('ball', () => this.grid(28, 18, (u, v) => { const a = u * TAU, b = v * Math.PI, s = Math.sin(b), x = Math.sin(a) * s, y = Math.cos(b), z = Math.cos(a) * s; return [x, y, z, x, y, z]; })); },
  // half a ball shell for eyelids: covers the top half
  lid() { return this.get('lid', () => this.grid(24, 9, (u, v) => { const a = u * TAU, b = v * Math.PI / 2, s = Math.sin(b), x = Math.sin(a) * s, y = Math.cos(b), z = Math.cos(a) * s; return [x, y, z, x, y, z]; })); },
  // a tube with radius 1 at y=0 and k at y=1
  cyl(k = 1) { k = Math.round(k * 20) / 20; return this.get('cyl' + k, () => { const p = [], n = [], ix = [], N = 22, ny = 1 - k, l = Math.hypot(1, ny); for (let j = 0; j < 2; j++) for (let i = 0; i <= N; i++) { const a = i / N * TAU, r = j ? k : 1; p.push(Math.sin(a) * r, j, Math.cos(a) * r); n.push(Math.sin(a) / l, ny / l, Math.cos(a) / l); } for (let i = 0; i < N; i++) ix.push(i, i + 1, i + N + 1, i + 1, i + N + 2, i + N + 1); for (const [y, r, d] of [[0, 1, -1], [1, k, 1]]) { const b = p.length / 3; p.push(0, y, 0); n.push(0, d, 0); for (let i = 0; i <= N; i++) { const a = i / N * TAU; p.push(Math.sin(a) * r, y, Math.cos(a) * r); n.push(0, d, 0); } for (let i = 0; i < N; i++) d > 0 ? ix.push(b, b + 1 + i, b + 2 + i) : ix.push(b, b + 2 + i, b + 1 + i); } return this.make(p, n, ix); }); },
  ring(t) { t = Math.round(t * 100) / 100; return this.get('ring' + t, () => this.grid(36, 12, (u, v) => { const a = u * TAU, b = -v * TAU, cx = Math.sin(a), cz = Math.cos(a), r = 1 + Math.cos(b) * t; return [cx * r, Math.sin(b) * t, cz * r, cx * Math.cos(b), Math.sin(b), cz * Math.cos(b)]; })); },
  // a soft box: real size, real corner radius
  box(w, h, d, r = 0.05) {
    r = Math.min(r, w / 2, h / 2, d / 2); return this.get('box' + [w, h, d, r].map((q) => q.toFixed(3)), () => {
      const H = [w / 2, h / 2, d / 2], ax = H.map((q) => [-q, -q + r * 0.42, -q + r, q - r, q - r * 0.42, q]), p = [], n = [], ix = [];
      for (const [a, b, c, s] of [[0, 1, 2, 1], [1, 0, 2, -1], [2, 0, 1, 1], [0, 2, 1, -1], [1, 2, 0, 1], [2, 1, 0, -1]]) { const o = p.length / 3; for (const v of ax[b]) for (const u of ax[a]) { const q = [0, 0, 0]; q[a] = u; q[b] = v; q[c] = s * H[c]; const inn = q.map((x, i) => clamp(x, -H[i] + r, H[i] - r)), nn = V.norm(V.sub(q, inn)); for (let i = 0; i < 3; i++) p.push(inn[i] + nn[i] * r); n.push(...nn); } for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) { const k = o + j * 6 + i; ix.push(k, k + 1, k + 6, k + 1, k + 7, k + 6); } }
      return this.make(p, n, ix); });
  },
  // smooth curve through points
  curve(pts, sub) { const o = [], n = pts.length; for (let i = 0; i < n - 1; i++) { const a = pts[Math.max(0, i - 1)], b = pts[i], c = pts[i + 1], d = pts[Math.min(n - 1, i + 2)]; for (let s = 0; s < sub; s++) { const t = s / sub, t2 = t * t, t3 = t2 * t; o.push(b.map((_, k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t2 + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t3))); } } o.push(pts[n - 1].slice()); return o; },
  // a turned shape: [radius, height] from bottom to top
  lathe(name, pts, sub = 5, seg = 32) { return this.get('lathe' + name, () => { const q = sub > 1 ? this.curve(pts, sub) : pts, n = q.length; const nn = q.map((_, i) => { const a = q[Math.max(0, i - 1)], b = q[Math.min(n - 1, i + 1)], dr = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dr, dy) || 1; return [dy / l, -dr / l]; }); return this.grid(seg, n - 1, (u, v) => { const a = u * TAU, i = Math.round(v * (n - 1)), r = Math.max(0, q[i][0]), s = Math.sin(a), k = Math.cos(a); return [s * r, q[i][1], k * r, s * nn[i][0], nn[i][1], k * nn[i][0]]; }); }); },
  // a bent tube: points [x,y,z,radius], round ends
  tube(name, pts, sub = 5, seg = 14) {
    return this.get('tube' + name, () => {
      const q = this.curve(pts, sub), n = q.length, fr = []; let up = [0, 0, 1];
      for (let i = 0; i < n; i++) { const t = V.norm(V.sub(q[Math.min(n - 1, i + 1)], q[Math.max(0, i - 1)])); let x = V.cross(up, t); if (Math.hypot(...x) < 0.05) x = V.cross([1, 0, 0], t); x = V.norm(x); up = V.norm(V.cross(t, x)); fr.push([t, x, up]); }
      const rows = []; const cap = 4;
      for (let i = 0; i < cap; i++) { const a = (1 - i / cap) * Math.PI / 2; rows.push([0, -Math.sin(a), Math.cos(a)]); }
      for (let i = 0; i < n; i++) rows.push([i, 0, 1]);
      for (let i = 1; i <= cap; i++) { const a = i / cap * Math.PI / 2; rows.push([n - 1, Math.sin(a), Math.cos(a)]); }
      return this.grid(seg, rows.length - 1, (u, v) => { const [i, off, k] = rows[Math.round(v * (rows.length - 1))], [t, x, y] = fr[i], r = q[i][3], a = -u * TAU, d = V.add(V.mul(x, Math.cos(a) * k), V.mul(y, Math.sin(a) * k)), nn = V.norm(V.add(d, V.mul(t, off))); return [q[i][0] + (d[0] + t[0] * off) * r, q[i][1] + (d[1] + t[1] * off) * r, q[i][2] + (d[2] + t[2] * off) * r, ...nn]; });
    });
  },
  // a flat outline [x,y,...] given thickness in z, soft side light
  slab(name, xy, d) {
    return this.get('slab' + name, () => {
      const pt = []; for (let i = 0; i < xy.length; i += 2) pt.push([xy[i], xy[i + 1]]);
      let ar = 0; pt.forEach((a, i) => { const b = pt[(i + 1) % pt.length]; ar += a[0] * b[1] - b[0] * a[1]; }); if (ar < 0) pt.reverse();
      const p = [], n = [], ix = [], N = pt.length, tri = []; const id = pt.map((_, i) => i), cr = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
      let guard = 0; while (id.length > 3 && guard++ < 4000) { for (let i = 0; i < id.length; i++) { const a = id[(i + id.length - 1) % id.length], b = id[i], c = id[(i + 1) % id.length]; if (cr(pt[a], pt[b], pt[c]) <= 1e-9) continue; if (id.some((k) => k !== a && k !== b && k !== c && cr(pt[a], pt[b], pt[k]) >= 0 && cr(pt[b], pt[c], pt[k]) >= 0 && cr(pt[c], pt[a], pt[k]) >= 0)) continue; tri.push(a, b, c); id.splice(i, 1); break; } } tri.push(...id);
      for (const s of [1, -1]) { const o = p.length / 3; for (const a of pt) { p.push(a[0], a[1], s * d / 2); n.push(0, 0, s); } for (let i = 0; i < tri.length; i += 3) s > 0 ? ix.push(o + tri[i], o + tri[i + 1], o + tri[i + 2]) : ix.push(o + tri[i], o + tri[i + 2], o + tri[i + 1]); }
      for (let i = 0; i < N; i++) { const a = pt[i], b = pt[(i + 1) % N], q = V.norm([b[1] - a[1], a[0] - b[0], 0]), o = p.length / 3; for (const [v, z] of [[a, d / 2], [b, d / 2], [b, -d / 2], [a, -d / 2]]) { p.push(v[0], v[1], z); n.push(q[0], q[1], 0); } ix.push(o, o + 2, o + 1, o, o + 3, o + 2); }
      return this.make(p, n, ix); });
  },
  star() { return this.get('star', () => { const p = [], n = [], ix = []; for (const s of [1, -1]) for (let i = 0; i < 10; i++) { const f = (k) => { const a = Math.PI / 2 + k * Math.PI / 5, r = k % 2 ? 0.46 : 1; return [Math.cos(a) * r, Math.sin(a) * r, 0]; }, a = f(i), b = f(i + 1), t = [0, 0, 0.34 * s], q = s > 0 ? [a, b, t] : [b, a, t], nn = V.norm(V.cross(V.sub(q[1], q[0]), V.sub(q[2], q[0]))), o = p.length / 3; for (const v of q) { p.push(...v); n.push(...nn); } ix.push(o, o + 1, o + 2); } return this.make(p, n, ix); }); },
  land(name, w, d, nx, nz, f) { return this.get('land' + name, () => this.grid(nx, nz, (u, v) => { const x = (u - 0.5) * w, z = (v - 0.5) * d, e = 0.05, y = f(x, z), n = V.norm([-(f(x + e, z) - y) / e, 1, -(f(x, z + e) - y) / e]); return [x, y, z, ...n]; })); },
};
// ---------- surfaces ----------
const PAT = { none: 0, knit: 1, stripe: 2, dot: 3, check: 4, plank: 5, brick: 6, fur: 7, snow: 8, paper: 9, candy: 10, rug: 11, stars: 12, grain: 13, windows: 14, felt: 15, book: 16 };
const _lin = {};
const lin = (h) => _lin[h] || (_lin[h] = rgb(h).map((v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }));
// m('#colour', {e: glow, g: shine, f: soft rim, p: pattern, s: pattern size, c2: second colour, ns: casts no shadow})
function m(c, o = {}) { const a = lin(c), b = lin(o.c2 || c); return new Float32Array([a[0], a[1], a[2], o.e || 0, b[0], b[1], b[2], o.g === undefined ? 0.12 : o.g, PAT[o.p || 'none'], o.s || 1, o.f === undefined ? 0.5 : o.f, o.w || (o.ns ? 1 : 0)]); }

const VS = `#version 300 es
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec4 m0; layout(location=3) in vec4 m1; layout(location=4) in vec4 m2; layout(location=5) in vec4 iA; layout(location=6) in vec4 iB; layout(location=7) in vec4 iC;
uniform mat4 uVP; out vec3 vW,vN,vO,vL; flat out vec4 vA,vB,vC;
void main(){ vec4 p=vec4(aP,1.); vW=vec3(dot(m0,p),dot(m1,p),dot(m2,p)); vec3 s2=vec3(m0.x*m0.x+m1.x*m1.x+m2.x*m2.x, m0.y*m0.y+m1.y*m1.y+m2.y*m2.y, m0.z*m0.z+m1.z*m1.z+m2.z*m2.z); vec3 n=aN/max(s2,vec3(1e-8));
 vN=vec3(dot(m0.xyz,n),dot(m1.xyz,n),dot(m2.xyz,n)); vO=aP*sqrt(s2); vL=aN; vA=iA; vB=iB; vC=iC; gl_Position=uVP*vec4(vW,1.); }`;
const VS_SH = `#version 300 es
layout(location=0) in vec3 aP; layout(location=2) in vec4 m0; layout(location=3) in vec4 m1; layout(location=4) in vec4 m2; layout(location=7) in vec4 iC; uniform mat4 uVP;
void main(){ vec4 p=vec4(aP,1.); gl_Position = iC.w>.5 ? vec4(2.,2.,2.,1.) : uVP*vec4(dot(m0,p),dot(m1,p),dot(m2,p),1.); }`;
const FS_SH = `#version 300 es
precision mediump float; void main(){}`;
const NP = 10;
const FS = `#version 300 es
precision highp float; precision highp sampler2DShadow;
in vec3 vW,vN,vO,vL; flat in vec4 vA,vB,vC; out vec4 o;
uniform vec3 uCam,uKD,uKey,uSky,uGnd,uFog,uRim; uniform float uFD,uT,uSoft; uniform int uN; uniform vec4 uPP[${NP}]; uniform vec3 uPC[${NP}]; uniform mat4 uLVP; uniform sampler2DShadow uSM; uniform sampler2D uPM; uniform vec4 uPR; uniform int uPMode;
float h3(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
float vn(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
float edge(float a,float w){ float d=fwidth(a)+1e-4; return smoothstep(w-d,w+d,a); }
void main(){
 vec3 N=normalize(vN), Vw=uCam-vW; float D=length(Vw); Vw/=D; if(dot(N,Vw)<0.&&!gl_FrontFacing) N=-N;
 vec3 base=vA.rgb, c2=vB.rgb; float em=vA.w, gloss=vB.w, fz=vC.z, s=vC.y; int pt=int(vC.x+.5); float mask=0.; bool hand=vC.w<-.5; vec4 pnt=vec4(0.); float pm=1.; if(hand){ pnt=texture(uPM,vec2((vW.x-uPR.x)/uPR.z,1.-(vW.y-uPR.y)/uPR.w)); pm=pnt.a; }
 if(pt==1){ float u=atan(vO.x,vO.z)*7.*s, v=vO.y*15.*s; float a=abs(fract(u)-.5), y=fract(v+a*1.1), q=smoothstep(0.,.3,y)*smoothstep(1.,.7,y)*smoothstep(.5,.36,a)*smoothstep(0.,.1,a); float k=clamp(1.6-fwidth(v)*2.2,0.,1.); base*=mix(1.,.62+.5*q,k); N=normalize(N+vec3(0.,(y-.5)*.35*k,0.)); }
 else if(pt==2){ float q=fract(vO.y*s); base=mix(base,c2,edge(abs(q-.5)*2.,.5)); }
 else if(pt==3){ vec3 q=vO*s; vec3 an=abs(vL); vec2 u=an.x>an.y&&an.x>an.z?q.zy:an.y>an.z?q.xz:q.xy; u.x+=.5*mod(floor(u.y),2.); base=mix(c2,base,edge(length(fract(u)-.5),.27)); }
 else if(pt==4){ vec3 q=vO*s; float a=edge(abs(fract(q.x)-.5)*2.,.5),b=edge(abs(fract(q.y+q.z)-.5)*2.,.5); base=mix(base,c2,a*.5+b*.5); }
 else if(pt==5){ float r=floor(vW.z/.46*s), x=vW.x+h3(vec3(r,3.,1.))*7.; float c=floor(x/2.6); float t=h3(vec3(r,c,7.)); float g=vn(vec3(x*1.6,vW.z*22.*s,r)); base*=.80+.24*t+.14*g; float sz=abs(fract(vW.z/.46*s)-.5)*2., sx=abs(fract(x/2.6)-.5)*2.; base*=1.-.45*smoothstep(.93,.985,sz)-.4*smoothstep(.986,.996,sx); gloss=.22+.1*g; }
 else if(pt==6){ vec3 q=vO*s; vec2 u=abs(vL.x)>.6?q.zy:abs(vL.y)>.6?q.xz:q.xy; float r=floor(u.y*4.); u.x+=.5*mod(r,2.)*.55; vec2 f=vec2(fract(u.x/.55),fract(u.y*4.)); float mo=max(smoothstep(.90,.97,abs(f.x-.5)*2.),smoothstep(.80,.92,abs(f.y-.5)*2.)); float t=h3(vec3(floor(u.x/.55),r,2.)); base=mix(base*(.74+.45*t),c2,mo); }
 else if(pt==7){ vec3 k=vec3(vO.x,vO.y*.36,vO.z)*s; float n=vn(k*78.)*.55+vn(k*150.+3.)*.3+vn(vO*5.*s)*.15; float w=clamp(1.5-fwidth(vO.y)*60.,0.,1.)*(uPMode==0?pm:1.); base*=mix(1.,.72+.5*n,w); N=normalize(N+(vec3(vn(k*70.),vn(k*70.+9.),vn(k*70.+5.))-.5)*.3*w); }
 else if(pt==8){ float n=vn(vW*vec3(.7,.7,.7)*s); base*=.93+.1*n; float sp=h3(floor(vW*34.)); float tw=fract(sp*91.+dot(Vw,vec3(3.,5.,4.))); float cl=clamp(1.-D/40.,0.,1.); mask+=step(.988,sp)*smoothstep(.75,1.,tw)*cl*.7; em+=step(.988,sp)*smoothstep(.75,1.,tw)*cl*.6; }
 else if(pt==9){ vec3 q=vO*s; float u=abs(vL.x)>.6?q.z:q.x; float a=edge(abs(fract(u*1.1)-.5)*2.,.5); base=mix(base,c2,a*.32); vec2 f=vec2(fract(u*2.2)-.5,fract(q.y*1.5+.5*floor(mod(u*2.2,2.)))-.5); float st=abs(f.x*1.2)+abs(f.y); base=mix(c2,base,.35+.65*smoothstep(.06,.12,st)); }
 else if(pt==10){ float a=atan(vO.x,vO.z)/6.2831853; base=mix(base,c2,edge(abs(fract(vO.y*s+a)-.5)*2.,.5)); }
 else if(pt==11){ vec3 l=vL; vec2 u=vO.xz; float r=length(u*vec2(1.,1.))*s; float q=fract(r); base=mix(base,c2,edge(abs(q-.5)*2.,.55)*.8); base*=.86+.2*vn(vO*40.); }
 else if(pt==12){ vec3 q=vO*s; vec3 an=abs(vL); vec2 u=an.x>an.y&&an.x>an.z?q.zy:an.y>an.z?q.xz:q.xy; u.x+=.5*mod(floor(u.y),2.); vec2 f=fract(u)-.5; float a=atan(f.x,f.y), r=length(f)*(1.+.42*cos(a*5.+3.14159)); base=mix(c2,base,edge(r,.24)); }
 else if(pt==13){ float g=vn(vec3(vO.x*3.,vO.y*3.,vO.z*3.)*s*vec3(1.,7.,7.)); base*=.78+.36*g; }
 else if(pt==14){ bool sx=abs(vL.x)>.6; float u=(sx?vO.z:vO.x)*s, v=vO.y*s; if(abs(vL.y)<.5){ vec2 c=floor(vec2(u+.5,v+.5)), f=vec2(fract(u+.5),fract(v+.5))-.5; float in1=step(abs(f.x),.26)*step(abs(f.y),.32); float fr=step(abs(f.x),.33)*step(abs(f.y),.39); float mu=max(step(abs(f.x),.028),step(abs(f.y),.025)); float on=step(.3,h3(vec3(c,floor(vW.x*.13)+floor(vW.z*.07)+(sx?3.:0.)))); base=mix(base,vec3(.85),fr); base=mix(base,mix(vec3(.04,.07,.14),c2,on),in1*(1.-mu)); em+=in1*(1.-mu)*on*1.25; mask+=in1*(1.-mu)*on*.55; } }
 else if(pt==15){ base*=.86+.26*vn(vO*60.*s); }
 else if(pt==16){ float c=floor(vO.x*s*9.); float t=h3(vec3(c,floor(vO.y*2.),4.)); vec3 k=t<.25?vec3(.42,.05,.07):t<.5?vec3(.05,.2,.24):t<.72?vec3(.55,.34,.08):vec3(.1,.13,.3); base=k*(.7+.5*fract(t*9.)); base*=smoothstep(1.,.75,abs(fract(vO.x*s*9.)-.5)*2.); }
 if(hand){ if(uPMode==0){ vec3 k=pnt.rgb/max(pm,.001); bool lt=vC.w<-1.5; if(lt) k=mix(k,vec3(1.),.62); k=pow(k,vec3(2.2)); vec3 raw=(lt?vec3(.87,.72,.48):vec3(.77,.57,.34))*(.78+.36*vn(vec3(vO.x*3.,vO.y*3.,vO.z*3.)*2.*vec3(1.,7.,7.))); vec3 tex=pt==7?base/max(vA.rgb,vec3(.02)):vec3(1.); base=mix(raw,k*clamp(tex,.6,1.2),smoothstep(.25,.6,pm)); gloss=mix(.2,max(gloss,.62),pm); } else { float q=smoothstep(.25,.6,pm); base=mix(vA.rgb,base,q); gloss=mix(gloss,max(gloss,.6),q); } }
 // key light and its shadow
 float nl=dot(N,uKD), df=clamp((nl+.32)/1.32,0.,1.); df*=df*(1.6-.6*df); float sh=1.;
 vec4 lp=uLVP*vec4(vW+N*.035,1.); vec3 q=lp.xyz*.5+.5;
 if(q.x>.001&&q.x<.999&&q.y>.001&&q.y<.999&&q.z<1.){ float a=0., r=uSoft; q.z-=.0009; float an=h3(vec3(gl_FragCoord.xy,1.))*6.283; mat2 R=mat2(cos(an),-sin(an),sin(an),cos(an));
  a+=texture(uSM,vec3(q.xy+R*vec2(-.94,-.40)*r,q.z)); a+=texture(uSM,vec3(q.xy+R*vec2(.94,-.77)*r,q.z)); a+=texture(uSM,vec3(q.xy+R*vec2(-.09,-.93)*r,q.z)); a+=texture(uSM,vec3(q.xy+R*vec2(.34,.29)*r,q.z)); a+=texture(uSM,vec3(q.xy+R*vec2(-.81,.46)*r,q.z)); a+=texture(uSM,vec3(q.xy+R*vec2(.05,.99)*r,q.z)); sh=a/6.; }
 vec3 warm=mix(vec3(1.),vec3(1.12,.93,.86),fz*(1.-smoothstep(.0,.55,df)));
 vec3 L=uKey*df*mix(.12,1.,sh)*warm; L+=mix(uGnd,uSky,N.y*.5+.5);
 float nv=clamp(dot(N,Vw),0.,1.); vec3 H=normalize(uKD+Vw); float pw=mix(6.,180.,gloss); vec3 sp=uKey*pow(max(dot(N,H),0.),pw)*gloss*1.3*sh*step(0.,nl);
 for(int i=0;i<uN;i++){ vec3 d=uPP[i].xyz-vW; float l=length(d), a=clamp(1.-l*l/(uPP[i].w*uPP[i].w),0.,1.); if(a<=0.) continue; a*=a; d/=l; float n2=clamp((dot(N,d)+.4)/1.4,0.,1.); L+=uPC[i]*a*n2*n2; vec3 h=normalize(d+Vw); sp+=uPC[i]*a*pow(max(dot(N,h),0.),pw)*gloss; }
 float rim=pow(1.-nv,3.)*(.35+.65*clamp(N.y+.4,0.,1.))*fz;
 vec3 col=base*L+sp+uRim*rim*(.35+base*.9); col=mix(col,base*(1.+em*.6),clamp(em,0.,1.)); col+=base*max(em-1.,0.);
 mask+=clamp(em,0.,1.)*.75+clamp(dot(sp,vec3(.33))-.55,0.,.8);
 float f=1.-exp(-pow(D*uFD,2.)); col=mix(col,uFog,f); mask*=1.-f*.8;
 col=col*(1.+col*.16)/(1.+col*.72); col=pow(max(col,0.),vec3(1./2.2)); o=vec4(col,clamp(mask,0.,1.)); }`;
const VS_BG = `#version 300 es
out vec2 u; void main(){ vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.); u=p; gl_Position=vec4(p,.9999,1.); }`;
const FS_BG = `#version 300 es
precision highp float; in vec2 u; out vec4 o; uniform vec3 uX,uY,uZ,uTop,uMid,uLow,uMoon; uniform vec2 uTan; uniform float uT,uStars,uAur;
float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5); }
float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
void main(){ vec3 d=normalize(uX*u.x*uTan.x+uY*u.y*uTan.y-uZ); float y=d.y; vec3 c=y>0.?mix(uMid,uTop,pow(clamp(y*1.9,0.,1.),.7)):mix(uMid,uLow,clamp(-y*5.,0.,1.)); float mk=0.;
 vec2 g=vec2(atan(d.x,-d.z)*36.,y*42.); vec2 id=floor(g); float r=h(id); vec2 f=fract(g)-.5-(vec2(h(id+3.),h(id+7.))-.5)*.6; float st=step(.86,r)*smoothstep(.09*fract(r*37.)+.02,.0,length(f))*clamp(y*6.,0.,1.); st*=.55+.45*sin(uT*(1.+r*2.)+r*50.); c+=st*uStars*vec3(.9,.95,1.); mk+=st*uStars*.5;
 if(uAur>0.){ float x=atan(d.x,-d.z)*2.2; float w=n(vec2(x*1.3+uT*.04,uT*.05)), b=smoothstep(.0,.12,y-.03-w*.2)*smoothstep(.6,.12,y-w*.2), ray=.5+.5*n(vec2(x*16.+uT*.25,3.)); vec3 a=mix(vec3(.10,.72,.48),vec3(.35,.22,.75),smoothstep(.2,.65,y)); c+=a*b*ray*uAur*.5; mk+=b*ray*uAur*.10; }
 if(length(uMoon)>0.){ float m=dot(d,normalize(uMoon)); float disc=smoothstep(.99775,.99805,m); float cr=n(d.xy*90.)*.12; c=mix(c,vec3(1.,.96,.84)-cr,disc); c+=vec3(.55,.62,.85)*pow(max(m,0.),260.)*.5+vec3(.3,.4,.7)*pow(max(m,0.),18.)*.2; mk+=disc*.4; }
 o=vec4(c,clamp(mk,0.,1.)); }`;
const VS_BB = `#version 300 es
layout(location=0) in vec2 aQ; layout(location=1) in vec4 iP; layout(location=2) in vec4 iC; uniform mat4 uVP; uniform vec3 uX,uY; out vec2 q; out vec4 c; out float vD;
void main(){ q=aQ; c=iC; vec3 w=iP.xyz+(uX*aQ.x+uY*aQ.y)*iP.w; gl_Position=uVP*vec4(w,1.); vD=gl_Position.w; }`;
const FS_BB = `#version 300 es
precision mediump float; in vec2 q; in vec4 c; in float vD; out vec4 o; uniform float uAdd,uFD; uniform vec3 uFog;
void main(){ float r=length(q); if(r>1.) discard; float a=uAdd>.5?pow(1.-r,2.):smoothstep(1.,.45,r); float f=exp(-pow(vD*uFD,2.)); if(uAdd>.5) o=vec4(c.rgb*c.a*a*f,c.a*a*.25*f); else o=vec4(mix(uFog,c.rgb,f),c.a*a); }`;
const FS_BL = `#version 300 es
precision mediump float; in vec2 u; out vec4 o; uniform sampler2D uA; uniform vec2 uD; uniform float uK;
void main(){ vec2 t=u*.5+.5; if(uK>.5){ vec4 s=vec4(0.); for(int i=0;i<4;i++){ vec2 q=vec2(i%2==0?-1.:1.,i<2?-1.:1.); vec4 c=texture(uA,t+q*uD); s+=vec4(c.rgb*c.a,1.); } o=s/4.; } else { vec3 s=texture(uA,t).rgb*.204; s+=(texture(uA,t+uD*1.41).rgb+texture(uA,t-uD*1.41).rgb)*.304; s+=(texture(uA,t+uD*3.29).rgb+texture(uA,t-uD*3.29).rgb)*.094; o=vec4(s,1.); } }`;
const FS_PO = `#version 300 es
precision highp float; in vec2 u; out vec4 o; uniform sampler2D uA,uB,uC; uniform float uT,uVig; uniform vec3 uTint;
void main(){ vec2 t=u*.5+.5; vec3 c=texture(uA,t).rgb; vec3 b=texture(uB,t).rgb*.75+texture(uC,t).rgb*.9; c=1.-(1.-c)*(1.-clamp(b,0.,1.)); float l=dot(c,vec3(.3,.59,.11)); c=mix(vec3(l),c,1.12); c=mix(c,c*c*(3.-2.*c),.22); c*=uTint; float v=dot(u*vec2(.72,.8),u*vec2(.72,.8)); c*=1.-uVig*smoothstep(.35,1.5,v); c+=(fract(sin(dot(gl_FragCoord.xy+uT,vec2(12.98,78.2)))*43758.5)-.5)*.012; o=vec4(c,1.); }`;

const R = {
  gl: null, cv: null, ok: false, w: 0, h: 0, q: 1, add: [], alp: [], pts: [], cam: null, vp: null, ft: 0, fn: 0,
  init(cv) {
    this.cv = cv; const gl = this.gl = cv.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: G.test }); if (!gl) return false;
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
    const pr = (v, f) => { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, v)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, f)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i).name.replace('[0]', ''); u[a] = gl.getUniformLocation(p, a); } return { p, u }; };
    this.pM = pr(VS, FS); this.pS = pr(VS_SH, FS_SH); this.pB = pr(VS_BG, FS_BG); this.pQ = pr(VS_BB, FS_BB); this.pL = pr(VS_BG, FS_BL); this.pP = pr(VS_BG, FS_PO);
    this.none = gl.createVertexArray();
    // shadow map
    this.SM = 2048; this.smT = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.smT); gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, this.SM, this.SM, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    this.smF = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.smF); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, this.smT, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE);
    // the hand-painted picture
    this.pmT = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.pmT); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    // billboards
    this.bbV = gl.createVertexArray(); gl.bindVertexArray(this.bbV); const qb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, qb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.bbB = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.bbB); for (let i = 0; i < 2; i++) { gl.enableVertexAttribArray(1 + i); gl.vertexAttribPointer(1 + i, 4, gl.FLOAT, false, 32, i * 16); gl.vertexAttribDivisor(1 + i, 1); }
    gl.bindVertexArray(null); this.ok = true; return true;
  },
  target(w, h, ms) { const gl = this.gl, f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); if (ms) { const a = gl.createRenderbuffer(), d = gl.createRenderbuffer(), n = Math.min(4, gl.getParameter(gl.MAX_SAMPLES)); gl.bindRenderbuffer(gl.RENDERBUFFER, a); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, gl.RGBA8, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, a); gl.bindRenderbuffer(gl.RENDERBUFFER, d); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, gl.DEPTH_COMPONENT24, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, d); return { f, w, h, a, d }; } const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { f, w, h, t }; },
  drop(o) { if (!o) return; const gl = this.gl; gl.deleteFramebuffer(o.f); if (o.t) gl.deleteTexture(o.t); if (o.a) { gl.deleteRenderbuffer(o.a); gl.deleteRenderbuffer(o.d); } },
  resize(w, h) {
    w = Math.max(2, Math.round(w * this.q)); h = Math.max(2, Math.round(h * this.q)); if (w === this.w && h === this.h) return; this.w = this.cv.width = w; this.h = this.cv.height = h;
    ['ms', 'full', 'a1', 'a2', 'b1', 'b2'].forEach((k) => this.drop(this[k])); const f = (d) => [Math.max(2, Math.ceil(w / d)), Math.max(2, Math.ceil(h / d))];
    this.ms = this.target(w, h, true); this.full = this.target(w, h); this.a1 = this.target(...f(4)); this.a2 = this.target(...f(4)); this.b1 = this.target(...f(12)); this.b2 = this.target(...f(12));
  },
  // ---------- one frame ----------
  begin(cam) { for (const g of Geo.all) g.n = 0; this.add.length = this.alp.length = 0; this.pts.length = 0; P.reset(); this.cam = cam; const v = M4.look(cam.eye, cam.at, cam.up); this.view = v; const as = G.W / G.H, fov = cam.fov || 0.6; this.tan = [Math.tan(fov / 2) * as, Math.tan(fov / 2)]; this.vp = M4.mul(M4.persp(fov, as, cam.near || 0.2, cam.far || 300), v.m); },
  put(g, mt) { if (g.n * 24 + 24 > g.buf.length) { const b = new Float32Array(g.buf.length * 2); b.set(g.buf); g.buf = b; } const o = g.n++ * 24; g.buf.set(P.m, o); g.buf.set(mt, o + 12); },
  light(x, y, z, r, col, k = 1) { if (this.pts.length < NP) { const l = lin(col), p = P.at(x, y, z); this.pts.push([p[0], p[1], p[2], r, l[0] * k, l[1] * k, l[2] * k]); } },
  glow(x, y, z, r, col, a = 0.5) { const c = rgb(col), p = P.at(x, y, z); this.add.push(p[0], p[1], p[2], r, c[0] / 255, c[1] / 255, c[2] / 255, a); },
  puff(x, y, z, r, col, a = 0.5) { const c = rgb(col), p = P.at(x, y, z); this.alp.push(p[0], p[1], p[2], r, c[0] / 255, c[1] / 255, c[2] / 255, a); },
  project(x, y, z) { const v = this.vp, w = v[3] * x + v[7] * y + v[11] * z + v[15]; return [((v[0] * x + v[4] * y + v[8] * z + v[12]) / w * 0.5 + 0.5) * G.W, (0.5 - (v[1] * x + v[5] * y + v[9] * z + v[13]) / w * 0.5) * G.H, w]; },
  // where a finger on the screen touches the upright plane at depth z
  touch(px, py, z) { const v = this.view, a = (px / G.W * 2 - 1) * this.tan[0], b = (1 - py / G.H * 2) * this.tan[1], d = [0, 1, 2].map((i) => v.x[i] * a + v.y[i] * b - v.z[i]), t = (z - this.cam.eye[2]) / d[2]; return [this.cam.eye[0] + d[0] * t, this.cam.eye[1] + d[1] * t]; },
  // record a drawing once, stamp it many times
  bake(fn) { const keep = Geo.all.map((g) => g.n); P.push(); P.m.fill(0); P.m[0] = P.m[5] = P.m[10] = 1; const a = this.add, b = this.alp, l = this.pts; this.add = []; this.alp = []; this.pts = []; fn(); P.pop(); const out = { parts: [], add: this.add }; this.add = a; this.alp = b; this.pts = l; Geo.all.forEach((g, i) => { const k = keep[i] || 0; if (g.n > k) { out.parts.push({ g, d: g.buf.slice(k * 24, g.n * 24) }); g.n = k; } }); return out; },
  stamp(bk) { const M = P.m; for (const { g, d } of bk.parts) { const n = d.length / 24; while (g.n * 24 + d.length > g.buf.length) { const b = new Float32Array(g.buf.length * 2); b.set(g.buf); g.buf = b; } const B = g.buf; let o = g.n * 24; B.set(d, o); for (let i = 0; i < n; i++, o += 24) { const s = i * 24; for (let r = 0; r < 3; r++) { const a = M[r * 4], b = M[r * 4 + 1], c = M[r * 4 + 2]; for (let k = 0; k < 4; k++) B[o + r * 4 + k] = a * d[s + k] + b * d[s + 4 + k] + c * d[s + 8 + k] + (k === 3 ? M[r * 4 + 3] : 0); } } g.n += n; } const A = bk.add; for (let i = 0; i < A.length; i += 8) { const p = P.at(A[i], A[i + 1], A[i + 2]); this.add.push(p[0], p[1], p[2], A[i + 3], A[i + 4], A[i + 5], A[i + 6], A[i + 7]); } },
  up(g) {
    const gl = this.gl; if (!g.vao) {
      g.vao = gl.createVertexArray(); gl.bindVertexArray(g.vao); const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); const d = new Float32Array(g.pos.length * 2); for (let i = 0; i < g.pos.length / 3; i++) { d.set(g.pos.subarray(i * 3, i * 3 + 3), i * 6); d.set(g.nrm.subarray(i * 3, i * 3 + 3), i * 6 + 3); } gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);
      g.vbo = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, g.vbo); for (let i = 0; i < 6; i++) { gl.enableVertexAttribArray(2 + i); gl.vertexAttribPointer(2 + i, 4, gl.FLOAT, false, 96, i * 16); gl.vertexAttribDivisor(2 + i, 1); }
      const e = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, e); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, g.idx, gl.STATIC_DRAW); gl.bindVertexArray(null);
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, g.vbo); gl.bufferData(gl.ARRAY_BUFFER, g.buf.subarray(0, g.n * 24), gl.DYNAMIC_DRAW);
  },
  // L: the light of this scene
  end(L) {
    if (G.fast) return; // tests: play without drawing
    const gl = this.gl, cam = this.cam, live = Geo.all.filter((g) => g.n); for (const g of live) this.up(g);
    const kd = V.norm(L.dir || [0.4, 1, 0.5]), sc = L.at || cam.at, sr = L.r || 9, sv = M4.look(V.add(sc, V.mul(kd, sr * 2.4)), sc, Math.abs(kd[1]) > 0.98 ? [0, 0, 1] : [0, 1, 0]);
    const lvp = M4.mul(M4.ortho(sr, 0.1, sr * 5), sv.m), c3 = (u, h, k = 1) => { const q = lin(h); gl.uniform3f(u, q[0] * k, q[1] * k, q[2] * k); };
    gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.enable(gl.CULL_FACE);
    // shadow pass
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.smF); gl.viewport(0, 0, this.SM, this.SM); gl.clear(gl.DEPTH_BUFFER_BIT); gl.useProgram(this.pS.p); gl.uniformMatrix4fv(this.pS.u.uVP, false, lvp); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.6, 3); gl.disable(gl.CULL_FACE);
    for (const g of live) { gl.bindVertexArray(g.vao); gl.drawElementsInstanced(gl.TRIANGLES, g.idx.length, gl.UNSIGNED_SHORT, 0, g.n); } gl.disable(gl.POLYGON_OFFSET_FILL);
    // colour pass
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.ms.f); gl.viewport(0, 0, this.w, this.h); gl.clear(gl.DEPTH_BUFFER_BIT | gl.COLOR_BUFFER_BIT);
    const u = this.pM.u; gl.useProgram(this.pM.p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.smT); gl.uniform1i(u.uSM, 0); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.pmT); const PT = L.paint; if (PT) { gl.uniform4fv(u.uPR, PT.rect); gl.uniform1i(u.uPMode, PT.mode); if (PT.fresh) { gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, PT.cv); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); PT.fresh = false; } } gl.uniform1i(u.uPM, 1); gl.activeTexture(gl.TEXTURE0); gl.uniformMatrix4fv(u.uVP, false, this.vp); gl.uniformMatrix4fv(u.uLVP, false, lvp); gl.uniform3fv(u.uCam, cam.eye); gl.uniform3fv(u.uKD, kd);
    c3(u.uKey, L.key || '#ffffff', L.keyK === undefined ? 1.6 : L.keyK); c3(u.uSky, L.sky || '#6f8fd0', L.skyK === undefined ? 0.8 : L.skyK); c3(u.uGnd, L.gnd || '#40507a', L.gndK === undefined ? 0.6 : L.gndK); c3(u.uFog, L.fog || '#27488a'); c3(u.uRim, L.rim || '#9cc4ff', L.rimK === undefined ? 0.9 : L.rimK); gl.uniform1f(u.uFD, L.fogD || 0); if (u.uT) gl.uniform1f(u.uT, G.t); gl.uniform1f(u.uSoft, (L.soft || 2.2) / this.SM);
    const n = this.pts.length; gl.uniform1i(u.uN, n); if (n) { const a = new Float32Array(n * 4), b = new Float32Array(n * 3); this.pts.forEach((p, i) => { a.set(p.slice(0, 4), i * 4); b.set(p.slice(4), i * 3); }); gl.uniform4fv(u.uPP, a); gl.uniform3fv(u.uPC, b); }
    for (const g of live) { gl.bindVertexArray(g.vao); gl.drawElementsInstanced(gl.TRIANGLES, g.idx.length, gl.UNSIGNED_SHORT, 0, g.n); }
    // sky
    gl.depthFunc(gl.LEQUAL); gl.useProgram(this.pB.p); const b = this.pB.u, s3 = (q, h) => { const k = rgb(h); gl.uniform3f(q, k[0] / 255, k[1] / 255, k[2] / 255); }; gl.bindVertexArray(this.none); gl.uniform3fv(b.uX, this.view.x); gl.uniform3fv(b.uY, this.view.y); gl.uniform3fv(b.uZ, this.view.z); gl.uniform2fv(b.uTan, this.tan); s3(b.uTop, L.top || C.ink); s3(b.uMid, L.mid || C.dusk); s3(b.uLow, L.low || L.mid || C.dusk); gl.uniform3fv(b.uMoon, L.moon || [0, 0, 0]); gl.uniform1f(b.uT, G.t); gl.uniform1f(b.uStars, L.stars || 0); gl.uniform1f(b.uAur, L.aurora || 0); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.depthFunc(gl.LESS);
    // soft puffs, then glows
    gl.depthMask(false); gl.enable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.useProgram(this.pQ.p); const w = this.pQ.u; gl.uniformMatrix4fv(w.uVP, false, this.vp); gl.uniform3fv(w.uX, this.view.x); gl.uniform3fv(w.uY, this.view.y); gl.uniform1f(w.uFD, L.fogD || 0); s3(w.uFog, L.fog || '#27488a'); gl.bindVertexArray(this.bbV);
    for (const [list, add] of [[this.alp, 0], [this.add, 1]]) { if (!list.length) continue; if (add) gl.blendFunc(gl.ONE, gl.ONE); else gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE); gl.uniform1f(w.uAdd, add); gl.bindBuffer(gl.ARRAY_BUFFER, this.bbB); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(list), gl.DYNAMIC_DRAW); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, list.length / 8); }
    gl.disable(gl.BLEND); gl.depthMask(true); gl.disable(gl.DEPTH_TEST);
    // finish: glow and colour
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.ms.f); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, this.full.f); gl.blitFramebuffer(0, 0, this.w, this.h, 0, 0, this.w, this.h, gl.COLOR_BUFFER_BIT, gl.NEAREST); gl.bindVertexArray(this.none);
    const pass = (from, to, dx, dy, k) => { gl.bindFramebuffer(gl.FRAMEBUFFER, to.f); gl.viewport(0, 0, to.w, to.h); gl.bindTexture(gl.TEXTURE_2D, from.t); gl.uniform1i(this.pL.u.uA, 0); gl.uniform2f(this.pL.u.uD, dx / from.w, dy / from.h); gl.uniform1f(this.pL.u.uK, k); gl.drawArrays(gl.TRIANGLES, 0, 3); };
    gl.useProgram(this.pL.p); pass(this.full, this.a1, 1, 1, 1); pass(this.a1, this.a2, 1, 0, 0); pass(this.a2, this.a1, 0, 1, 0); pass(this.a1, this.b1, 1, 1, 0); pass(this.b1, this.b2, 1, 0, 0); pass(this.b2, this.b1, 0, 1, 0); pass(this.b1, this.b2, 1.8, 0, 0); pass(this.b2, this.b1, 0, 1.8, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, this.w, this.h); gl.useProgram(this.pP.p); const z = this.pP.u; [[this.full, z.uA], [this.a1, z.uB], [this.b1, z.uC]].forEach(([t, q], i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t.t); gl.uniform1i(q, i); }); gl.uniform1f(z.uT, G.t % 10); gl.uniform1f(z.uVig, L.vig === undefined ? 0.42 : L.vig); const ti = L.tint || [1, 1, 1]; gl.uniform3fv(z.uTint, ti); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.activeTexture(gl.TEXTURE0); gl.bindVertexArray(null);
  },
};

// ---------- short names used by the models ----------
const at = (x, y, z, f) => { P.push(); P.move(x, y, z); f(); P.pop(); };
function put(g, mt, x = 0, y = 0, z = 0, sx = 1, sy = sx, sz = sx) { P.push(); P.move(x, y, z); if (sx !== 1 || sy !== 1 || sz !== 1) P.size(sx, sy, sz); R.put(g, mt); P.pop(); }
const blob = (mt, x, y, z, rx, ry = rx, rz = rx) => put(Geo.ball(), mt, x, y, z, rx, ry, rz);
const block = (mt, x, y, z, w, h, d, r) => put(Geo.box(w, h, d, r), mt, x, y, z);
// a straight arm, leg or pole from a to b, radius ra to rb, round joints
function limb(mt, a, b, ra, rb = ra, ends = 3) {
  const d = V.sub(b, a), l = Math.hypot(d[0], d[1], d[2]) || 1e-4;
  P.push(); P.move(a[0], a[1], a[2]); P.ry(Math.atan2(d[0], d[2])); P.rx(Math.acos(clamp(d[1] / l, -1, 1))); P.push(); P.size(ra, l, ra); R.put(Geo.cyl(clamp(rb / ra, 0.05, 2)), mt); P.pop(); P.pop();
  if (ends & 1) blob(mt, a[0], a[1], a[2], ra); if (ends & 2) blob(mt, b[0], b[1], b[2], rb);
}
