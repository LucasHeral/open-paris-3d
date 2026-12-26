// Roland-Garros: Philippe-Chatrier and its folding roof, Suzanne-Lenglen, Court 14, Simonne-Mathieu among its greenhouses, the outer courts,
// the Serres d'Auteuil and the gates on the avenue Gordon-Bennett. Where they stand: the city plan and the courts surveyed in it; the shapes: from memory of the place.
import * as THREE from 'three';
import * as T from './tex.js';
import { Chantier, inscription, stone, rng } from './monkit.js';
const V3 = THREE.Vector3, PI = Math.PI;
// all the courts lie on the same axis: x of a frame across them (towards the avenue), z along them, towards the south-south-west
const EX = [.932, -.362];
const site = (W, x, n, lite, y) => new Chantier(W, [x - EX[0], n - EX[1]], [x + EX[0], n + EX[1]], y ?? ground(W, x, n, 0) + .17, lite);
const ground = (W, x, n, R) => { let y = -1e9; for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) y = Math.max(y, W.H(x + a * R, -n - b * R)); return y; };
let MT = null;
function mats() {
  if (MT) return MT; const S = THREE.DoubleSide, tex = (w, h, draw) => { const c = T.cv(w, h), x = c.getContext('2d'), r = rng(7); draw(x, r); return T.tex(c, true, 8); }, m = o => new THREE.MeshStandardMaterial({ side: S, roughness: .85, ...o });
  // seats: eight metres of a row, fourteen chairs and the aisle
  const chairs = (shell, gap) => tex(256, 32, (x, r) => { x.fillStyle = gap; x.fillRect(0, 0, 256, 32); for (let i = 0; i < 14; i++) { x.fillStyle = shell; x.fillRect(i * 16.5 + 2, 3, 13, 22); x.fillStyle = `rgba(0,0,0,${.08 + r() * .2})`; x.fillRect(i * 16.5 + 2, 3, 13, 7); } x.fillStyle = '#bdb8ad'; x.fillRect(233, 0, 23, 32); x.fillStyle = '#8f8a80'; x.fillRect(233, 14, 23, 3); });
  const clay = tex(256, 256, (x, r) => { x.fillStyle = '#b8582f'; x.fillRect(0, 0, 256, 256); for (let i = 0; i < 5000; i++) { x.fillStyle = r() > .5 ? 'rgba(232,140,90,.22)' : 'rgba(110,40,20,.18)'; x.fillRect(r() * 256, r() * 256, 1 + r() * 3, 1 + r() * 2); } });
  clay.repeat.set(1 / 6, 1 / 6);
  return MT = { conc: stone('rg-conc', 0xd8d2c4, { joint: [1.2, 3.1, .14], dirt: .35 }), white: stone('rg-white', 0xc4c6c4, { dirt: .2, rough: .7, glow: .12 }), green: stone('rg-green', 0x17432f, { dirt: .3, glow: .1 }), clay: m({ map: clay, roughness: .95 }),
    wood: m({ map: chairs('#c79a62', '#6e5a42') }), seat: m({ map: chairs('#1f5c40', '#53564e') }), cloth: m({ color: 0xcfccc2, roughness: .85 }), line: m({ color: 0xf4f1ea }),
    water: m({ color: 0x3d6f7a, roughness: .12, metalness: .3 }),
    net: m({ color: 0x111512, transparent: true, opacity: .55, depthWrite: false }) };
}
// a ring of the same number of points as another: the farthest crossing of each ray from the middle with the outline
const ray = (P, t) => { const dx = Math.cos(t), dz = Math.sin(t); let best = 0; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], ex = b[0] - a[0], ez = b[1] - a[1], d = dx * ez - dz * ex; if (Math.abs(d) < 1e-9) continue; const s = (a[0] * ez - a[1] * ex) / d, u = (a[0] * dz - a[1] * dx) / d; if (s > best && u >= -1e-6 && u <= 1 + 1e-6) best = s; } return [dx * best, dz * best]; };
const rings = (A, B) => { const t = [...new Set([...A, ...B].map(p => Math.round(Math.atan2(p[1], p[0]) * 1e3) / 1e3))].sort((a, b) => a - b); return [t.map(a => ray(A, a)), t.map(a => ray(B, a))]; };
const oct = (a, b, k) => [[-a + k, -b], [a - k, -b], [a, -b + k], [a, b - k], [a - k, b], [-a + k, b], [-a, b - k], [-a, -b + k]];
// one face of four corners, turned so that it looks along n
function quad(c, mat, a, b, d, e, n, uv = [0, 0, 1, 0, 1, 1, 0, 1]) {
  const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]], flip = (u[1] * v[2] - u[2] * v[1]) * n[0] + (u[2] * v[0] - u[0] * v[2]) * n[1] + (u[0] * v[1] - u[1] * v[0]) * n[2] < 0, P = [a, b, d, e], p = [], nn = [], t = [];
  for (const i of flip ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]) { p.push(...P[i]); nn.push(...n); t.push(uv[i * 2], uv[i * 2 + 1]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(t, 2)); c.add(mat, g);
}
// raked rows from the edge of the court (In, height y0) to the outer wall (Out, y1), round the whole court
function bowl(c, In, Out, y0, y1, rows, seat) {
  const M = mats(), n = In.length, at = (i, f, y) => { const a = In[i % n], b = Out[i % n]; return [a[0] + (b[0] - a[0]) * f, y, a[1] + (b[1] - a[1]) * f]; }, len = [0];
  for (let i = 0; i < n; i++) { const p = at(i, .5, 0), q = at(i + 1, .5, 0); len.push(len[i] + Math.hypot(q[0] - p[0], q[2] - p[2]) / 8); }
  for (let i = 0; i < n; i++) { const p = at(i, 0, 0), q = at(i + 1, 0, 0), l = Math.hypot(q[0] - p[0], q[2] - p[2]) || 1; let nx = (q[2] - p[2]) / l, nz = -(q[0] - p[0]) / l; if (nx * p[0] + nz * p[2] > 0) { nx = -nx; nz = -nz; }
    for (let r = 0; r < rows; r++) { const f = r / rows, g = (r + 1) / rows, ya = r ? y0 + (y1 - y0) * f : 0, yb = y0 + (y1 - y0) * g;
      quad(c, r ? M.conc : M.green, at(i, f, ya), at(i + 1, f, ya), at(i + 1, f, yb), at(i, f, yb), [nx, 0, nz]); quad(c, seat, at(i, f, yb), at(i + 1, f, yb), at(i + 1, g, yb), at(i, g, yb), [0, 1, 0], [len[i], 0, len[i + 1], 0, len[i + 1], 1, len[i], 1]); } }
}
// the lines of a court and its net, for those the plan does not mark
function court(c, y) {
  const M = mats(), L = (x0, x1, z0, z1) => c.box(M.line, x0, x1, y, y + .012, z0, z1), a = 5.485, b = 11.885, s = 4.115, q = 6.4;
  for (const x of [-a, -s, s, a]) L(x - .04, x + .04, -b, b); for (const z of [-b, b]) L(-a, a, z - .06, z + .06); for (const z of [-q, q]) L(-s, s, z - .04, z + .04); L(-.04, .04, -q, q);
  c.box(M.net, -6.4, 6.4, y + .02, y + .92, -.01, .01); c.box(M.line, -6.4, 6.4, y + .92, y + 1, -.025, .025); for (const x of [-6.45, 6.45]) c.box(c.m.iron, x - .06, x + .06, y, y + 1.07, -.06, .06);
  c.box(M.green, 7.4, 8.4, y + 1.5, y + 1.65, -.5, .5); for (const x of [7.45, 8.35]) for (const z of [-.45, .45]) c.box(M.line, x - .04, x + .04, y, y + 2.2, z - .04, z + .04); c.box(M.green, 7.4, 8.4, y + 2, y + 2.5, .4, .5);   // the umpire's chair
}
// a sign on a wall that looks along ry
const sign = (c, text, x, y, z, w, h, ry, bg = '#0e3b2c', fg = '#f4ead4') => c.add(inscription(text, w, h, bg, fg, .45), new THREE.PlaneGeometry(w, h).rotateY(ry).translate(x, y, z));
const posts = (c, P) => P.forEach((p, i) => { const q = P[(i + 1) % P.length]; c.hedge(p[0], p[1], q[0], q[1], .9); });

// ------------------------------------------------ Philippe-Chatrier
function* chatrier(W, lite) {
  const c = site(W, -2620, -1203, lite, ground(W, -2620, -1203, 45) + .17), M = mats(), m = c.m, In = oct(13.5, 22.5, 4), Out = oct(46, 55, 15), [I, O] = rings(In, Out), H = 17;
  c.cap(M.clay, In, .05); court(c, .06); bowl(c, I, O, 1.6, H, lite ? 16 : 26, M.wood); yield;
  // the walls round the clay carry the name
  for (const s of [-1, 1]) { sign(c, 'ROLAND-GARROS', 0, .9, s * 22.42, 13, 1.1, s > 0 ? PI : 0); sign(c, 'ROLAND-GARROS', s * 13.42, .9, 0, 13, 1.1, -s * PI / 2); }
  // outside: glass at street level, pale concrete with its fins above, a gallery at the top
  c.mould(m.glass, Out, -3, [[-.25, 0], [-.25, 7.6]]); c.mould(M.conc, Out, -3, [[0, 0], [0, 3.2]]); c.mould(M.conc, Out, 4.6, [[-.3, 0], [.9, .15], [.9, .9], [0, 1.05], [0, 12.4], [.6, 12.7], [.6, 15.6], [-.4, 15.6], [-.4, 12.6]]); yield;
  c.along(Out, 5.5, (x, z, a) => c.inst('cube', M.conc, x, 2.1, z, [.5, 5, .7], a)); c.along(Out, lite ? 3.6 : 2.2, (x, z, a) => c.inst('cube', M.white, x + Math.sin(a) * .25, 11.4, z + Math.cos(a) * .25, [.22, 10.8, .7], a)); yield;
  for (const [x, z, ry] of [[46, 0, PI / 2], [-46, 0, -PI / 2], [0, 55, 0], [0, -55, PI]]) { const dx = Math.sin(ry), dz = Math.cos(ry);
    sign(c, 'ROLAND-GARROS', x + dx * .72, 18.7, z + dz * .72, 30, 2.7, ry); sign(c, 'COURT PHILIPPE-CHATRIER', x + dx * 1, 5.15, z + dz * 1, 18, .9, ry, '#9c4526');
    for (let k = -2; k <= 2; k++) c.inst('cube', m.hollow, x + dz * k * 3.4 - dx * .1, 1.7, z - dx * k * 3.4 - dz * .1, [2.6, 3.4, .1], ry); } yield;
  // the roof: two long beams on their columns, and the eleven wings folded together at the northern end
  for (const s of [-1, 1]) { c.box(M.white, s * 49 - .8, s * 49 + .8, 22.4, 24, -57, 57); for (const z of [-55, -37, -19, 0, 19, 37, 55]) { c.box(M.white, s * 49 - .45, s * 49 + .45, -3, 22.4, z - .7, z + .7); c.put(s * 49, z, .8); } }
  const top = x => 25.2 + 4.6 * (1 - (x / 49) ** 2), bar = (z, x0, y0, x1, y1, t) => { const l = Math.hypot(x1 - x0, y1 - y0); c.add(M.white, c.metric(new THREE.BoxGeometry(l, t, t).rotateZ(Math.atan2(y1 - y0, x1 - x0)).translate((x0 + x1) / 2, (y0 + y1) / 2, z))); };
  for (let k = 0; k < 11; k++) { const z = -56 + k * 3.5, n = 14; for (let i = 0; i < n; i++) { const x0 = -49 + i * 98 / n, x1 = x0 + 98 / n, a = top(x0), b = top(x1), nl = Math.hypot(x1 - x0, b - a);
      for (const w of [z, z + 2.6]) { bar(w, x0, 24.4, x1, 24.4, .35); bar(w, x0, a, x1, b, .4); if (i) bar(w, x0, 24.4, x0, a, .22); if (!lite && a - 24.4 > .5) bar(w, x0, i < n / 2 ? 24.4 : a, x1, i < n / 2 ? b : 24.4, .18); }
      quad(c, M.cloth, [x0, a + .22, z], [x1, b + .22, z], [x1, b + .22, z + 2.6], [x0, a + .22, z + 2.6], [(a - b) / nl, (x1 - x0) / nl, 0]); } if (k % 3 == 2) yield; }
  posts(c, Out);
  yield* c.finish(W.sceneM); return c.g;
}

// ------------------------------------------------ Suzanne-Lenglen: the plan's own outline, the white sail drawn back over one end
const LENGLEN = [-2789.7, -1158.6, -2829.9, -1143.2, -2846, -1151.5, -2854.2, -1161.7, -2861.9, -1179.3, -2863.7, -1196.1, -2862.4, -1206.4, -2865.6, -1213.3, -2816.1, -1232.3, -2808.5, -1227.6, -2797.5, -1217, -2789.1, -1204, -2784.1, -1186.5, -2785, -1166.5, -2782.5, -1159.8];
function* lenglen(W, lite) {
  const c = site(W, -2824, -1187, lite, ground(W, -2824, -1187, 36) + .17), M = mats(), m = c.m, P = c.poly(LENGLEN), [I, O] = rings(oct(12.5, 21, 6), P), H = 13;
  c.cap(M.clay, oct(12.5, 21, 6), .05); court(c, .06); bowl(c, I, O, 1.5, H, lite ? 13 : 20, M.seat); yield;
  for (const s of [-1, 1]) { sign(c, 'ROLAND-GARROS', 0, .85, s * 20.92, 11, 1, s > 0 ? PI : 0); sign(c, 'ROLAND-GARROS', s * 12.42, .85, 0, 11, 1, -s * PI / 2); }
  c.mould(M.conc, O, -3, [[0, 0], [0, 6.4], [.5, 6.6], [.5, 7.3], [0, 7.5], [0, H + 3.4], [.5, H + 3.6], [.5, H + 4.4], [-.4, H + 4.4], [-.4, H + 3]]); c.along(O, lite ? 3.4 : 2.1, (x, z, a) => c.inst('cube', M.white, x + Math.sin(a) * .2, 8.6, z + Math.cos(a) * .2, [.2, 8.4, .5], a)); yield;
  c.along(O, 7, (x, z, a, w) => { c.inst('cube', m.hollow, x + Math.sin(a) * .05, 1.6, z + Math.cos(a) * .05, [Math.min(3.6, w * .6), 3.2, .1], a); });
  for (const [t, ry] of [[0, PI / 2], [PI, -PI / 2], [PI / 2, 0], [-PI / 2, PI]]) { const [x, z] = ray(P, t), r = Math.hypot(x, z), k = (r + 1.3) / r; sign(c, 'ROLAND-GARROS', x * k, 11.6, z * k, 22, 2.1, ry); sign(c, 'COURT SUZANNE-LENGLEN', x * k, 4.6, z * k, 15, .9, ry, '#9c4526'); } yield;
  // the roof frame on slender columns, the folded canvas at the north
  const R = [...oct(42, 44, 14)], y = 23; for (let i = 0; i < R.length; i++) { const [x0, z0] = R[i], [x1, z1] = R[(i + 1) % R.length]; c.tube(M.white, [[x0, y, z0], [(x0 + x1) / 2, y + .02, (z0 + z1) / 2], [x1, y, z1]], .5, lite ? 2 : 4); c.tube(M.white, [[x0, -3, z0], [x0, y / 2, z0], [x0, y, z0]], .34, 2); c.put(x0, z0, .7); }
  const zs = -43, xw = 28; for (let i = 0; i < 8; i++) { const z0 = zs + i * 2, a = i % 2 ? 24.4 : 22.6, b = i % 2 ? 22.6 : 24.4, nl = Math.hypot(2, b - a); quad(c, M.cloth, [-xw, a, z0], [xw, a, z0], [xw, b, z0 + 2], [-xw, b, z0 + 2], [0, 2 / nl, (a - b) / nl]); }
  for (const x of [-xw, -9.3, 9.3, xw]) c.box(M.white, x - .15, x + .15, 22.3, 22.6, -44, -27);   // the canvas's runners
  posts(c, P);
  yield* c.finish(W.sceneM); return c.g;
}

// ------------------------------------------------ Court 14, its stands inside the plan's outline
const C14 = [-2980.5, -1189.5, -2960.9, -1138.1, -2998.3, -1123.3, -3005.8, -1131.6, -3018, -1163.3, -3018, -1175.1, -3010, -1178.3, -2986.5, -1187.2];
function* court14(W, lite) {
  const c = site(W, -2989.5, -1156.7, lite, ground(W, -2989.5, -1156.7, 20) + .17), M = mats(), P = c.poly(C14), In = oct(9.6, 18.5, 2), [I, O] = rings(In, P);
  c.cap(M.clay, In, .05); court(c, .06); bowl(c, I, O, 1.1, 6, lite ? 6 : 10, M.seat); c.mould(M.conc, O, -3, [[0, 0], [0, 9.6], [-.4, 9.6], [-.4, 9]]); c.mould(M.green, O, 5, [[.08, 0], [.08, 1.4]]); yield;
  const [x, z] = ray(P, 0); sign(c, 'ROLAND-GARROS · COURT 14', x + .25, 3.6, z, 18, 1.4, PI / 2); posts(c, P);
  yield* c.finish(W.sceneM); return c.g;
}

// ------------------------------------------------ the outer courts: a few rows on one side, green screens behind the baselines
function* annexes(W, lite, [cx, cn], list) {
  const c = site(W, cx, cn, lite), M = mats(), m = c.m;
  for (const [x, n] of list) { const [a, b] = c.to(x, -n), y = c.floor(a, b) + .03;
    for (let r = 0; r < 4; r++) { const x1 = a - 9.6 - r * .8, h = y + .55 + r * .42; c.box(M.conc, x1 - .8, x1, y - 1, h, b - 13, b + 13); quad(c, M.seat, [x1 - .75, h + .01, b - 13], [x1 - .75, h + .01, b + 13], [x1 - .15, h + .01, b + 13], [x1 - .15, h + .01, b - 13], [0, 1, 0], [0, 0, 3.25, 0, 3.25, 1, 0, 1]); }
    c.hedge(a - 11.2, b - 13, a - 11.2, b + 13, 1.2);
    for (const s of [-1, 1]) { c.box(M.green, a - 8.8, a + 8.8, y, y + 2.1, b + s * 18.9 - .05, b + s * 18.9 + .05); sign(c, 'ROLAND-GARROS', a, y + 1.4, b + s * 18.83, 9, .8, s > 0 ? PI : 0); c.hedge(a - 8.8, b + s * 18.9, a + 8.8, b + s * 18.9, .9); }
    c.box(M.green, a + 7.6, a + 8.4, y + 1.5, y + 1.65, b - .4, b + .4); for (const u of [7.65, 8.35]) for (const v of [-.35, .35]) c.box(M.line, a + u - .04, a + u + .04, y - .5, y + 2.2, b + v - .04, b + v + .04);
    for (const v of [-6.4, 6.4]) c.box(m.iron, a + v - .06, a + v + .06, y - .5, y + 1.07, b - .06, b + .06); yield; }
  yield* c.finish(W.sceneM); return c.g;
}

// ------------------------------------------------ glasshouses: from p to q on the map, w wide, low wall, glass, a ridged glass roof and white ribs
function house(c, p, q, w, { eave = 3.6, rise = 2.6, base = .9 } = {}) {
  const M = mats(), m = c.m, A = c.to(p[0], -p[1]), B = c.to(q[0], -q[1]), L = Math.hypot(B[0] - A[0], B[1] - A[1]), u = [(B[0] - A[0]) / L, (B[1] - A[1]) / L], v = [-u[1], u[0]];
  const y = c.floor((A[0] + B[0]) / 2, (A[1] + B[1]) / 2), P = (s, t, h) => [A[0] + u[0] * s + v[0] * t, y + h, A[1] + u[1] * s + v[1] * t], sec = [[-w / 2, base], [-w / 2, eave], [-w * .34, eave + rise * .66], [0, eave + rise], [w * .34, eave + rise * .66], [w / 2, eave], [w / 2, base]];
  const nrm = (dt, dh) => { const l = Math.hypot(dt, dh); return [v[0] * -dh / l, dt / l, v[1] * -dh / l]; };
  for (const t of [-w / 2, w / 2]) quad(c, M.conc, P(0, t, -1), P(L, t, -1), P(L, t, base), P(0, t, base), [v[0] * Math.sign(t), 0, v[1] * Math.sign(t)], [0, 0, L, 0, L, 1, 0, 1]);
  for (let i = 0; i + 1 < sec.length; i++) { const [a, ha] = sec[i], [b, hb] = sec[i + 1]; quad(c, m.pane, P(0, a, ha), P(L, a, ha), P(L, b, hb), P(0, b, hb), nrm(b - a, hb - ha)); }
  for (const s of [0, L]) { const n = [u[0] * (s ? 1 : -1), 0, u[1] * (s ? 1 : -1)]; quad(c, M.conc, P(s, -w / 2, -1), P(s, w / 2, -1), P(s, w / 2, base), P(s, -w / 2, base), n); for (let i = 0; i < 3; i++) { const [a, ha] = sec[i], [b, hb] = sec[i + 1]; quad(c, m.pane, P(s, a, ha), P(s, -a, ha), P(s, -b, hb), P(s, b, hb), n); } }
  const k = Math.max(1, Math.round(L / (c.lite ? 4.5 : 2.4))), rib = (a, b, t) => { const d = new V3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), l = d.length(); c.add(M.white, c.metric(new THREE.BoxGeometry(l, t, t).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new V3(1, 0, 0), d.normalize())).translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2))); };
  for (let j = 0; j <= k; j++) for (let i = 0; i + 1 < sec.length; i++) rib(P(j * L / k, sec[i][0], sec[i][1]), P(j * L / k, sec[i + 1][0], sec[i + 1][1]), .13);
  for (const [t, h] of sec) rib(P(0, t, h), P(L, t, h), .16); rib(P(0, 0, eave + rise + .3), P(L, 0, eave + rise + .3), .1);
  for (const t of [-w / 2, w / 2]) c.hedge(P(0, t, 0)[0], P(0, t, 0)[2], P(L, t, 0)[0], P(L, t, 0)[2], .7);
}
// Simonne-Mathieu (its bowl is in the plan, js/places.js): a glasshouse against each side, open in the middle
function* mathieu(W, lite) {
  const c = site(W, -2303, -1336, lite), K = [[-2335, -1295], [-2270, -1299], [-2272.5, -1376], [-2337.7, -1374]];
  for (let i = 0; i < 4; i++) { const a = K[i], b = K[(i + 1) % 4], l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], o = [-u[1] * 4.6, u[0] * 4.6], P = s => [a[0] + u[0] * s + o[0], a[1] + u[1] * s + o[1]];
    for (const [s0, s1] of [[1, l / 2 - 6], [l / 2 + 6, l - 1]]) { house(c, P(s0), P(s1), 6.4, { eave: 3.8, rise: 2.2 }); yield; } }
  yield* c.finish(W.sceneM); return c.g;
}
// the long houses of the Serres d'Auteuil, side by side
function* serres(W, lite) {
  const c = site(W, -2402, -1236, lite);
  for (const x of [-2449, -2439.8, -2430.6]) { house(c, [x + 1.1, -1208], [x - 1.1, -1263], 8.6, { eave: 2.8 }); yield; }
  for (const x of [-2372.9, -2363.9, -2354.6]) { house(c, [x - 1.1, -1211], [x + 1.1, -1266], 8.6, { eave: 2.8 }); yield; }
  yield* c.finish(W.sceneM); return c.g;
}

// ------------------------------------------------ the way in, avenue Gordon-Bennett: stone piers, green railings, the name over the gates, a fountain behind
function* gates(W, lite) {
  const c = new Chantier(W, [-2495.5, -1275], [-2495.5, -1249], ground(W, -2495.5, -1262, 10) + .15, lite), M = mats(), m = c.m;
  const pier = (x, h) => { c.box(M.conc, x - .6, x + .6, -1.5, h, -.6, .6); c.box(M.white, x - .75, x + .75, h, h + .3, -.75, .75); c.inst('urn', M.white, x, h + .3, 0, 1); c.put(x, 0, .7); };
  for (const x of [-12.5, -7.5]) pier(x, 4.2); for (const x of [7.5, 12.5]) pier(x, 4.2); for (const x of [-4.2, 4.2]) pier(x, 5.6);
  const rail = (x0, x1, h) => { for (let x = x0; x <= x1 + .01; x += .24) { c.bar(m.iron, x, 0, h, 0, .025); c.tip(m.gold, x, h, 0, .16); } for (const y of [.35, h - .35]) c.box(m.iron, x0, x1, y, y + .07, -.04, .04); };
  for (const s of [-1, 1]) { rail(s < 0 ? -11.8 : 8.2, s < 0 ? -8.2 : 11.8, 2.9); c.hedge(s * 12, 0, s * 8, 0, .5); rail(s < 0 ? -6.8 : 4.9, s < 0 ? -4.9 : 6.8, 2.9);
    // the leaves of the great gate stand open
    for (let i = 0; i < 14; i++) { c.bar(m.iron, s * 3.55, 0, 3.3, -i * .25 - .2, .03); } for (const y of [.35, 2.9]) c.box(m.iron, s * 3.55 - .04, s * 3.55 + .04, y, y + .08, -3.6, -.2); }
  c.box(M.green, -4.8, 4.8, 5.9, 7.7, -.3, .3); c.box(m.gold, -4.9, 4.9, 7.7, 7.86, -.36, .36); sign(c, 'ROLAND-GARROS', 0, 6.8, .32, 9.2, .9, 0); sign(c, 'ROLAND-GARROS', 0, 6.8, -.32, 9.2, .9, PI); for (const x of [-4.2, 4.2]) c.box(M.green, x - .2, x + .2, 5.9, 6, -.3, .3);
  for (const x of [-10, 10]) { c.box(M.green, x - 1.6, x + 1.6, 3.3, 4.1, -.08, .08); sign(c, x < 0 ? 'PORTE DES MOUSQUETAIRES' : 'STADE ROLAND-GARROS', x, 3.7, .1, 3.1, .5, 0); } yield;
  // the fountain
  c.lathe(M.conc, [[3.6, -.5], [3.6, .55], [3.3, .6], [3.1, .5], [3.1, 0]], 0, 0, -18, 24); c.lathe(M.water, [[.01, .38], [3.15, .38]], 0, 0, -18, 24); c.lathe(M.white, [[.7, 0], [.45, .3], [.3, 1.3], [1.2, 1.55], [1.25, 1.7], [.25, 1.75], [.18, 2.5], [.55, 2.65], [.1, 2.75]], 0, 0, -18, 16); c.put(0, -18, 3.7);
  yield* c.finish(W.sceneM); return c.g;
}

// all but Simonne-Mathieu, the glasshouses and the gates stand beyond the first map
export const MORE = [
  { x: -2620, n: -1203, f: chatrier, e: 80, r: 50, name: 'Roland-Garros', at: [-2484, -1262] },
  { x: -2824, n: -1187, f: lenglen, e: 60, r: 40, city: true },
  { x: -2990, n: -1157, f: court14, e: 40, city: true },
  { x: -2910, n: -1165, e: 180, city: true, f: (W, l) => annexes(W, l, [-2910, -1165], [[-3050.6, -1143.1], [-3032, -1150.3], [-2941.7, -1168.7], [-2919.4, -1177.2], [-2889.3, -1188.7], [-2874.3, -1149.5]]) },
  { x: -2745, n: -1220, e: 70, city: true, f: (W, l) => annexes(W, l, [-2745, -1220], [[-2749.7, -1185.3], [-2720.5, -1196.5], [-2767.9, -1238], [-2738.8, -1249.1]]) },
  { x: -2568, n: -1319, e: 60, f: (W, l) => annexes(W, l, [-2568, -1319], [[-2609.4, -1303], [-2585.9, -1312.2], [-2551.1, -1325.7], [-2527.3, -1334.9]]) },
  { x: -2303, n: -1336, f: mathieu, e: 60, name: 'Court Simonne-Mathieu', at: [-2303, -1389] },
  { x: -2402, n: -1236, f: serres, e: 70 },
  { x: -2496, n: -1262, f: gates, e: 30 },
];
