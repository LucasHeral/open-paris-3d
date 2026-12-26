// Fourth round, the heart of Paris: Notre-Dame, the Sainte-Chapelle, the Conciergerie and the Panthéon, on the footprints and heights of the city plan.
// The gothic pieces (pointed frames ogF/ogP/ogT, pinnacle, crocket) are those js/eglises.js adds to the kit.
import * as THREE from 'three';
import * as T from './tex.js';
import { worldly } from './world.js';
import { Chantier, inscription, pieces, stone, join, clean, limb, block, ball } from './monkit.js';
const PI = Math.PI, TAU = PI * 2;

export { HIDE } from './monplan4.js';

// ------------------------------------------------ pieces
pieces({
  // a small figure for tympanums, galleries and far statues
  n4man: () => join([new THREE.CylinderGeometry(.09, .19, .76, 6).translate(0, .4, 0), ball(0, .88, 0, .095, 1, 1.15, 1, 6, 4), block(.34, .1, .16, 0, .72, 0)]),
  // the chimera crouching on the balustrade, head towards +z
  n4chim: () => join([ball(0, .42, 0, .3, .8, 1, 1.25, 7, 5), ball(0, .78, .34, .19, 1, 1, 1.1, 6, 4), limb([0, .72, .46], [0, .66, .68], .09, .04, 4), ...[-1, 1].flatMap(s => [limb([s * .09, .88, .32], [s * .2, 1.08, .24], .05, .01, 4), limb([s * .16, .5, -.05], [s * .5, 1.0, -.3], .07, .015, 4), limb([s * .14, .4, .18], [s * .17, .02, .36], .07, .05, 4)])]),
});

// ------------------------------------------------ materials
// windows of coloured glass: cv painted once, dim by day and lit from inside at night
const glass = (key, w, h, paint, glow) => { const c = T.cv(w, h), x = c.getContext('2d'); paint(x, w, h); const t = T.tex(c, true, 8); return worldly(new THREE.MeshStandardMaterial({ map: t, roughness: .22, metalness: .15, side: THREE.DoubleSide }), { key: 'n4-' + key, emis: `totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.82,.6)*uNight*${glow.toFixed(2)};` }); };
const GLASS = ['#22356e', '#2c4a8c', '#5a1f2e', '#3a2a66', '#1d3a52', '#6e2a24', '#27564a', '#8a6a2a'];
// a rose: petals in two rings around an eye
const paintRose = (x, w) => { const R = w / 2; x.fillStyle = '#15161c'; x.fillRect(0, 0, w, w); x.translate(R, R); for (const [r0, r1, n] of [[.64, .98, 32], [.27, .62, 16], [0, .25, 8]]) for (let i = 0; i < n; i++) { const a = i / n * TAU; for (let j = 0; j < 4; j++) { const p = r0 + (r1 - r0) * j / 4, q = r0 + (r1 - r0) * (j + 1) / 4; x.fillStyle = GLASS[(i % 2 * 3 + j + n) % GLASS.length]; x.beginPath(); x.arc(0, 0, q * R - 2, a + .012, a + TAU / n - .012); x.arc(0, 0, p * R + 2, a + TAU / n - .012, a + .012, true); x.fill(); } } };
// a tall window: medallions on a ground of small panes (uv of the piece ogP: -.5…+.5 by 0…2)
const paintLancet = (x, w, h) => { x.fillStyle = '#1a2038'; x.fillRect(0, 0, w, h); for (let j = 0; j < 40; j++) for (let i = 0; i < 8; i++) { x.fillStyle = GLASS[(i * 5 + j * 3 + (i * j) % 7) % 5]; x.fillRect(i * w / 8 + 1.5, j * h / 40 + 1.5, w / 8 - 3, h / 40 - 3); } for (let j = 0; j < 7; j++) for (const i of [0, 1]) { const cx = w * (.27 + .46 * i), cy = h * (j + .7) / 7.4; x.fillStyle = '#12131c'; x.beginPath(); x.arc(cx, cy, w * .2, 0, 7); x.fill(); x.fillStyle = GLASS[(j + i) % 2 ? 5 : 7]; x.beginPath(); x.arc(cx, cy, w * .17, 0, 7); x.fill(); x.fillStyle = GLASS[(j + i) % 2 ? 1 : 2]; x.beginPath(); x.arc(cx, cy, w * .09, 0, 7); x.fill(); } x.fillStyle = '#10121a'; x.fillRect(w / 2 - 3, 0, 6, h); for (let j = 0; j < 10; j++) x.fillRect(0, j * h / 10, w, 4); };
let own = null; const mine = () => own ||= {
  nd: stone('n4-nd', 0xc2b492, { joint: [.55, 1.3, .22] }), ndp: stone('n4-ndp', 0xd0c3a3), ndd: stone('n4-ndd', 0x8f836a),
  roof: stone('n4-roof', 0x7b858e, { rough: .5, metal: .3, glow: .1, joint: [.9, .65, .22] }), fleche: stone('n4-fleche', 0x66727a, { rough: .5, metal: .4, glow: .3 }),
  sc: stone('n4-sc', 0xd4c7a6, { joint: [.5, 1.2, .2] }), ardoise: stone('n4-ardoise', 0x454e5b, { rough: .55, glow: .08, joint: [.34, .34, .25] }),
  conc: stone('n4-conc', 0xbcac88, { joint: [.5, 1.1, .28] }), socle: stone('n4-socle', 0x97896d, { joint: [.7, 1.6, .4] }),
  pan: stone('n4-pan', 0xc9bd9f, { joint: [.6, 1.7, .2] }),
  rose: (() => { const g = glass('rose', 512, 512, paintRose, 2.2); return g; })(),
  vitrail: (() => { const g = glass('lancet', 256, 1024, paintLancet, 1.8); g.map.offset.set(.5, 0); g.map.repeat.set(1, .5); return g; })(),
  porte: glass('porte', 256, 512, paintDoor, .12),
  cadran: (() => { const c = T.cv(512, 512), x = c.getContext('2d'); x.fillStyle = '#c9a23c'; x.fillRect(0, 0, 512, 512); x.fillStyle = '#1c2f7a'; x.fillRect(20, 20, 472, 472); x.fillStyle = '#d8b14a'; for (let j = 0; j < 9; j++) for (let i = 0; i < 9; i++) if (Math.hypot(i - 4, j - 4) > 3.6) { const px = 56 + i * 50, py = 56 + j * 50; x.beginPath(); x.ellipse(px, py, 6, 15, 0, 0, 7); x.fill(); x.fillRect(px - 13, py + 3, 26, 5); } x.beginPath(); x.arc(256, 256, 180, 0, 7); x.fill(); x.fillStyle = '#233a8c'; x.beginPath(); x.arc(256, 256, 164, 0, 7); x.fill(); x.fillStyle = '#f3e3ae'; x.font = '700 34px Georgia,serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((t, i) => { x.save(); x.translate(256, 256); x.rotate(i * PI / 6); x.fillText(t, 0, -135); x.restore(); }); x.strokeStyle = '#e8c35a'; x.lineCap = 'round'; x.lineWidth = 6; for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; x.beginPath(); x.moveTo(256 + Math.sin(a) * 40, 256 - Math.cos(a) * 40); x.lineTo(256 + Math.sin(a) * (i % 2 ? 80 : 104), 256 - Math.cos(a) * (i % 2 ? 80 : 104)); x.stroke(); } for (const [a, l, w] of [[-1.05, 100, 13], [1.0, 150, 8]]) { x.lineWidth = w; x.beginPath(); x.moveTo(256, 256); x.lineTo(256 + Math.sin(a) * l, 256 - Math.cos(a) * l); x.stroke(); } return worldly(new THREE.MeshStandardMaterial({ map: T.tex(c, true, 8), roughness: .4, metalness: .2 }), { key: 'n4-cadran', emis: 'totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.8,.5)*uNight*.8;' }); })(),
};

// a leaf of the west doors: dark planks under the scrolls of their wrought iron strap hinges
const paintDoor = (x, w, h) => { x.fillStyle = '#4a1f17'; x.fillRect(0, 0, w, h); for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? 'rgba(0,0,0,.18)' : 'rgba(255,190,150,.06)'; x.fillRect(i * w / 8, 0, w / 8, h); x.fillStyle = 'rgba(0,0,0,.45)'; x.fillRect(i * w / 8, 0, 2, h); } x.strokeStyle = '#131214'; x.lineCap = 'round';
  const line = (width, f) => { x.lineWidth = width; x.beginPath(); f(); x.stroke(); };
  for (const y of [h * .17, h * .5, h * .83]) { line(13, () => { x.moveTo(0, y); x.lineTo(w * .82, y); }); for (const [a, r] of [[.24, 40], [.52, 34], [.8, 27]]) for (const e of [-1, 1]) { line(6, () => { for (let t = 0; t <= 24; t++) { const q = t / 24 * 4.6, d = r * (1 - t / 34), X = w * a + Math.sin(q) * d * .8, Y = y + e * (r - Math.cos(q) * d); t ? x.lineTo(X, Y) : x.moveTo(X, Y); } }); } }
  line(10, () => x.rect(5, 5, w - 10, h - 10)); x.fillStyle = '#2a282c'; for (let i = 0; i < 9; i++) for (const y of [14, h - 14]) { x.beginPath(); x.arc(16 + i * (w - 32) / 8, y, 4, 0, 7); x.fill(); } };
// ------------------------------------------------ gothic tools
// draws f in a frame of its own, set down at x, z and turned by ry
function turned(c, x, z, ry, f) {
  const L0 = c.L, I0 = c.I; c.L = new Map(); c.I = new Map(); f(); const L = c.L, I = c.I; c.L = L0; c.I = I0; const M = new THREE.Matrix4().makeRotationY(ry).setPosition(x, 0, z), A = new THREE.Matrix4();
  for (const [m, G] of L) for (const g of G) { g.applyMatrix4(M); if (!L0.has(m)) L0.set(m, []); L0.get(m).push(g); }
  for (const [id, o] of I) { if (!I0.has(id)) I0.set(id, { k: o.k, m: o.m, L: [] }); const T0 = I0.get(id).L; for (let i = 0; i < o.L.length; i += 16) { A.fromArray(o.L, i).premultiply(M); T0.push(...A.elements); } }
}
// pointed arch from the left springing to the right one; k: radius of the two arcs in half widths (1: round)
const arc = (x, r, ys, k = 1.5, n = 8) => { const R = k * r, a = Math.acos((R - r) / R), P = []; for (let i = 0; i <= n; i++) { const t = PI - a * i / n; P.push([x - r + R + Math.cos(t) * R, ys + Math.sin(t) * R]); } for (let i = n - 1; i >= 0; i--) { const t = a * i / n; P.push([x + r - R + Math.cos(t) * R, ys + Math.sin(t) * R]); } return P; };
const bay = (x, r, y0, ys, k) => [[x - r, y0], ...arc(x, r, ys, k), [x + r, y0]];
const apex = (r, k = 1.5) => r * Math.sqrt(2 * k - 1);
// moulded pointed arch, from r - 0 to r + w
const vault = (c, m, x, ys, r, w, z0, z1, k = 1.5) => c.ext(m, [...arc(x, r + w, ys, k), ...arc(x, r, ys, k).reverse()], z0, z1);
// a window with its frame and tracery, on any wall: heading ry, sill at y, w by h
const lancet = (c, x, y, z, w, h, ry = 0, { d = .4, m = c.m.pale, g = mine().vitrail, t = 1 } = {}) => { const s = Math.sin(ry), k = Math.cos(ry); c.inst('ogF', m, x - s * .05, y, z - k * .05, [w, h / 2, d], ry); c.inst('ogP', g, x + s * .06, y, z + k * .06, [w, h / 2, 1], ry); if (t) c.inst('ogT', m, x + s * .12, y, z + k * .12, [w, h / 2, .18], ry); };
const pin = (c, x, y, z, w, h, m = c.m.pale, ry = 0) => c.inst('pin', m, x, y, z, [w, h, w], ry);
// openwork parapet along a path (open paths: the outside is on the right hand, seen from above)
const para = (c, m, P, y, h = 1, closed = false, d = .8) => { c.mould(m, P, y, [[-.3, 0], [.08, 0], [.08, .2], [-.3, .2]], closed); c.mould(m, P, y + h - .18, [[-.3, 0], [.08, 0], [.08, .18], [-.3, .18], [-.3, 0]], closed); c.along(P, c.lite ? d * 1.8 : d, (x, z, a) => c.inst('cube', m, x - Math.sin(a) * .12, y + h / 2, z - Math.cos(a) * .12, [.18, h, .2], a), closed); };
const cornice = (c, m, P, y, o = .3, closed = true) => c.mould(m, P, y, [[0, 0], [o * .5, .12], [o, .32], [o, .48], [-.05, .66]], closed);
const wall = (c, m, P, y0, y1, closed = true) => c.mould(m, P, y0, [[0, 0], [0, y1 - y0]], closed);
// gable roof: centre, length of its ridge, half span; ry 0: the ridge runs along z
const toit = (c, m, x, z, len, hw, y, top, ry = 0) => { const g = new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(-hw, y), new THREE.Vector2(hw, y), new THREE.Vector2(0, top)]), { depth: len, bevelEnabled: false }).translate(0, 0, -len / 2).rotateY(ry).translate(x, 0, z); c.add(m, c.metric(g)); };
// steep stone gable with a round light, crockets and a finial, standing at z, faces +z
const gable = (c, x, y, w, h, z, { d = .4, m = c.m.lime, p = c.m.pale, hole = .18, crest = 1, light = mine().vitrail } = {}) => { const r = h * hole, H = []; if (r) { for (let i = 0; i < 10; i++) H.push([x + Math.cos(i * TAU / 10) * r, y + h * .34 + Math.sin(i * TAU / 10) * r]); c.box(c.m.hollow, x - r, x + r, y + h * .34 - r, y + h * .34 + r, z - d * .95, z - d * .8); c.add(p, new THREE.TorusGeometry(r, r * .17, 4, 12).translate(x, y + h * .34, z)); } c.ext(m, [[x - w, y], [x + w, y], [x, y + h]], z - d, z, r ? [H] : []); const l = Math.hypot(w, h), a = Math.atan2(h, w); for (const s of [-1, 1]) { c.inst('cube', p, x + s * w / 2, y + h / 2 + .1, z - d / 2, [l + .2, .26, d + .3], 0, 0, -s * a); const n = Math.max(2, Math.round(l / (c.lite ? 2 : 1))); for (let i = 1; i < n; i++) c.inst('croc', p, x + s * w * (1 - i / n), y + h * i / n + .34, z - d / 2, .42); } if (crest) pin(c, x, y + h - .3, z - d / 2, .55, 1.9, p); };
// needle of n sides with crockets on its ribs
const needle = (c, m, x, z, r, y, h, { n = 8, p = m, k = 1, t = .12 } = {}) => { const P = Array.from({ length: n }, (_, i) => [x + Math.sin((i + .5) * TAU / n) * r, z + Math.cos((i + .5) * TAU / n) * r]); c.mould(m, P, y, [[0, 0], [-r * Math.cos(PI / n) * .99, h]]); for (const [px, pz] of P) { c.add(p, limb([px, y, pz], [x, y + h, z], t, t * .35, 4)); if (k) { const q = Math.round(h / (c.lite ? 3 : 1.5)); for (let i = 1; i < q; i++) { const u = i / q; c.inst('croc', p, x + (px - x) * (1 - u) * 1.08, y + h * u, z + (pz - z) * (1 - u) * 1.08, .5 * (1 - u * .5)); } } } };
const ngon = (x, z, r, n = 8, a0 = PI / n) => Array.from({ length: n }, (_, i) => [x + Math.sin(a0 + i * TAU / n) * r, z + Math.cos(a0 + i * TAU / n) * r]);
// a flying buttress: from x, z on the wall it holds, `len` out along ry, its head at yi, its foot at yo
const flyer = (c, m, x, z, ry, len, yi, yo, t = .55) => { const S = new THREE.Shape(); S.moveTo(0, yi); S.lineTo(len, yo); S.lineTo(len, yo - 4.5); S.quadraticCurveTo(len * .68, yi - 2.6, 0, yi - 1.9); const g = new THREE.ExtrudeGeometry(S, { depth: t, bevelEnabled: false, curveSegments: c.lite ? 5 : 9 }).translate(0, 0, -t / 2).rotateY(ry - PI / 2).translate(x, 0, z); c.add(m, c.metric(g)); c.add(c.m.pale, limb([x, yi + .1, z], [x + Math.sin(ry) * len, yo + .1, z + Math.cos(ry) * len], .3, .3, 4)); };
// a buttress pier: face turned to ry
const pier = (c, x, z, ry, w, d, y0, y1, m, { p = c.m.pale, top = 4.5 } = {}) => { const s = Math.sin(ry), k = Math.cos(ry), I = (o, a, b, dd, ww, mm) => c.inst('cube', mm, x + s * o, (a + b) / 2, z + k * o, [ww, b - a, dd], ry); I(0, y0, y0 + (y1 - y0) * .55, d, w, m); I(-d * .08, y0 + (y1 - y0) * .55, y1, d * .84, w * .92, m); I(d * .05, y0 + (y1 - y0) * .55 - .15, y0 + (y1 - y0) * .55 + .1, d + .2, w + .25, p); I(-d * .03, y1 - .15, y1 + .15, d + .1, w + .2, p); if (top) pin(c, x, y1, z, w * .95, top, p, ry); };
const cross = (c, m, x, y, z, h, w = .14) => { c.box(m, x - w / 2, x + w / 2, y, y + h, z - w / 2, z + w / 2); c.box(m, x - h * .27, x + h * .27, y + h * .62, y + h * .62 + w, z - w / 2, z + w / 2); };
// a rose window: painted glass under its stone tracery
const rose = (c, x, y, z, R, n = 12, p = c.m.pale) => { const S = c.lite ? 20 : 36, t = R * .026; c.add(mine().rose, new THREE.CircleGeometry(R, S).translate(x, y, z + .04)); for (const [r, k] of [[R * 1.04, 3.2], [R * .63, 1.3], [R * .26, 1.5]]) c.add(p, new THREE.TorusGeometry(r, t * k, 5, S).translate(x, y, z + .14)); for (let i = 0; i < n; i++) { const a = i * TAU / n, b = a + PI / n, at = (q, v) => [x + Math.cos(v) * R * q, y + Math.sin(v) * R * q, z + .14]; c.add(p, limb(at(.26, a), at(.63, a), t * 1.2, t * 1.2, 4)); c.add(p, limb(at(.63, b), at(1, b), t, t, 4)); c.add(p, limb(at(.63, a), at(1, a), t, t, 4)); if (!c.lite) { c.add(p, new THREE.TorusGeometry(R * .105, t * .8, 4, 8).translate(x + Math.cos(b) * R * .5, y + Math.sin(b) * R * .5, z + .14)); c.add(p, new THREE.TorusGeometry(R * .09, t * .7, 3, 8).translate(x + Math.cos(a + PI / n / 2) * R * .86, y + Math.sin(a + PI / n / 2) * R * .86, z + .14)); c.add(p, new THREE.TorusGeometry(R * .09, t * .7, 3, 8).translate(x + Math.cos(b + PI / n / 2) * R * .86, y + Math.sin(b + PI / n / 2) * R * .86, z + .14)); } } };
const foot = (c, pts) => { let y = 0; for (const [x, z] of pts) { const f = c.floor(x, z); if (f > -8) y = Math.min(y, f); } return y - .8; };

// ------------------------------------------------ Notre-Dame
function* notredame(W, lite) {
  const c = new Chantier(W, [4702.6, -507.2], [4684, -547], W.H(4690, 528) + .14, lite), m = c.m, o = mine(), S = o.nd, p = o.ndp, lead = o.roof;
  const lo = foot(c, [[-24, 0], [24, 0], [-24, -60], [24, -60], [-20, -125], [20, -125], [0, -135]]);
  const HW = 7.4, TA = 14.4, OA = 23.4, ZA = -111.5, ZN = -17, ZT0 = -62.8, ZT1 = -78;    // high vessel, inner aisle, outer wall; centre of the apse; end of the towers; the crossing
  // ---- west front: three portals
  const P = [[-14.3, 3.9, 5.6, 1.4], [0, 4.9, 6.2, 1.4], [14.3, 3.9, 5.6, 1.4]];
  c.steps(m.grey, -22.5, 22.5, 2.4, -.2, Math.min(-.15, c.floor(0, 2.6)), .02, .16);
  c.ext(S, [[-21.8, lo], [21.8, lo], [21.8, 13.6], [-21.8, 13.6]], -3.2, -1.6, P.map(([x, r, ys, k]) => bay(x, r, .02, ys, k))); c.box(S, -21.8, 21.8, lo, .02, -5, -1.6);
  c.box(S, -21.8, 21.8, lo, 35, ZN, -5.4);
  for (const s of [-1, 1]) c.box(S, s > 0 ? 18.6 : -21.8, s > 0 ? 21.8 : -18.6, lo, 13.6, -5.4, -3.2); for (const s of [-1, 1]) c.box(S, s > 0 ? 5.2 : -10, s > 0 ? 10 : -5.2, lo, 13.6, -5.4, -3.2); c.box(S, -21.8, 21.8, 13.2, 13.6, -5.4, -3.2);
  for (const [x, r, ys, k] of P) {
    for (let i = 0; i < 4; i++) { const q = r - i * .52, z = -1.7 - i * .8; vault(c, i % 2 ? o.ndd : p, x, ys, q - .5, .52, z - .85, z + .05, k); if (!lite || i < 2) arc(x, q - .28, ys, k, lite ? 5 : 11).forEach(([a, b], j) => c.inst('n4man', i % 2 ? p : o.ndd, a, b - .3, z + .12, [.6, .62, .5], 0, 0, (j / (lite ? 10 : 22) - .5) * -1.7)); for (const s of [-1, 1]) { c.box(o.ndd, x + s * q - (s > 0 ? .52 : 0), x + s * q + (s > 0 ? 0 : .52), 0, ys, z - .85, z); c.box(p, x + s * (q - .28) - .36, x + s * (q - .28) + .36, 0, 1.9, z - .6, z + .22); c.inst(i % 2 ? 'figC' : 'figA', p, x + s * (q - .3), 2.25, z + .05, 2.6, -s * .5); c.inst('cube', p, x + s * (q - .3), 1.95, z + .05, [.66, .3, .66]); gable(c, x + s * (q - .3), 4.95, .4, .9, z + .4, { d: .2, m: p, hole: 0, crest: 0 }); } }
    const q = r - 2.1, top = ys + apex(q, k); c.ext(o.ndd, bay(x, q + .05, ys - 1.7, ys, k), -5.4, -5.05);                  // the tympanum and its registers
    for (let j = 0; j < 3; j++) { const y = ys - 1.5 + j * 1.35, half = j < 2 ? q - .2 : q * (1 - (y - ys) / (top - ys)) * .95; c.box(p, x - half - .2, x + half + .2, y - .14, y, -5.1, -4.85); const n = Math.max(1, Math.floor(half * 2 / .62)); for (let i = 0; i < n; i++) c.inst('n4man', p, x + (i + .5 - n / 2) * .62, y, -4.9, [1.25, 1.25, 1]); }
    c.box(p, x - q * .4, x + q * .4, ys + 2.41, ys + 2.55, -5.1, -4.8); c.inst('seat', p, x, ys + 2.55, -4.9, 1.55); for (const s of [-1, 1]) c.inst('wingA', p, x + s * q * .28, ys + 2.55, -4.95, .9, -s * .5);
    c.box(m.door, x - q, x + q, 0, ys - 1.7, -5.45, -5.25); for (const s of [-1, 1]) { const g = new THREE.PlaneGeometry(q - .34, ys - 1.75); if (s > 0) { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setX(i, 1 - u.getX(i)); } c.add(o.porte, g.translate(x + s * (q + .3) / 2, (ys - 1.75) / 2, -5.23)); }
    c.box(p, x - .3, x + .3, 0, ys - 1.7, -5.3, -4.8); c.inst('figA', p, x, 1.3, -4.6, 2.7); c.box(p, x - .5, x + .5, 0, 1.3, -5.1, -4.45);
    vault(c, p, x, ys, r, .42, -1.75, -1.2, k);
  }
  yield;
  // the four great buttresses, niches and their statues
  for (const [x, w] of [[-20.4, 2.8], [-8.4, 2.6], [8.4, 2.6], [20.4, 2.8]]) { c.box(S, x - w / 2, x + w / 2, lo, 35, -1.8, 0); c.box(S, x - w / 2 + .18, x + w / 2 - .18, 35, 44, -1.8, -.35); for (const y of [13.6, 18.9, 34.6, 43.6]) c.box(p, x - w / 2 - .15, x + w / 2 + .15, y, y + .45, -1.8, .18); c.box(o.ndd, x - .62, x + .62, 5, 9.6, .0, .05); c.inst('figA', p, x, 5.3, .42, 3.1); c.box(p, x - .7, x + .7, 4.7, 5.3, 0, .7); gable(c, x, 9.1, .9, 2.4, .5, { d: .4, m: p, hole: 0 }); for (const e of [-1, 1]) c.inst('cube', p, x + e * .72, 7.2, .2, [.18, 3.9, .3]); }
  // ---- gallery of the kings: twenty-eight under their little arches
  c.box(p, -21.9, 21.9, 13.6, 14.3, -1.7, -.15); c.box(o.ndd, -21.6, 21.6, 14.3, 18.4, -1.62, -1.5);
  for (let i = 0; i < 28; i++) { const x = -21 + i * 42 / 27; c.inst(i % 3 ? 'figA' : 'figC', p, x, 14.35, -.85, [2.8, 2.95, 2.4], (i % 2 - .5) * .3); c.inst('drum', o.ndd, x, 17.22, -.82, [.17, .24, .17]); c.inst('drum', p, x - .78, 14.3, -.45, [.11, 2.7, .11]); c.inst('archF', p, x, 14.55, -.7, [1.22, 1.72, .55]); }
  c.inst('drum', p, 21.78, 14.3, -.45, [.11, 2.7, .11]); c.box(p, -21.9, 21.9, 18.4, 19.2, -1.7, -.05);
  para(c, p, [[21.8, .05], [-21.8, .05]], 19.2, 1.2, false, .6);
  // the Virgin between two angels before the rose, Adam and Eve on the sides
  c.inst('figB', p, 0, 19.2, -.6, 3.3); for (const s of [-1, 1]) { c.inst('wingA', p, s * 2.3, 19.2, -.7, 2.8); c.inst('figA', p, s * 14.3, 19.2, -.7, 2.9); } yield;
  // ---- the rose, between two pairs of windows
  c.box(S, -21.8, 21.8, 19.2, 35, -5.4, -1.6);
  c.add(o.ndd, new THREE.CircleGeometry(5.7, 40).translate(0, 26.8, -1.55)); rose(c, 0, 26.8, -1.5, 4.85, 12, p);
  vault(c, p, 0, 26.8, 5.45, .55, -1.7, -.6, 1.04); vault(c, o.ndd, 0, 26.8, 6.0, .45, -1.7, -1.0, 1.05); for (const s of [-1, 1]) for (const [d, z] of [[5.75, -.9], [6.25, -1.2]]) c.inst('drum', p, s * d, 20.3, z, [.2, 6.6, .2]);
  for (const s of [-1, 1]) { const x = s * 14.35; for (const e of [-1, 1]) lancet(c, x + e * 2.05, 21, -1.55, 3.4, 9.6, 0, { d: .7, m: p }); c.add(o.rose, new THREE.CircleGeometry(1.1, 20).translate(x, 31.2, -1.52)); c.add(p, new THREE.TorusGeometry(1.15, .18, 5, 20).translate(x, 31.2, -1.45)); vault(c, p, x, 27.8, 4.35, .5, -1.7, -.7, 1.3); vault(c, o.ndd, x, 27.8, 4.85, .35, -1.7, -1.1, 1.3); for (const e of [-1, 1]) c.inst('drum', p, x + e * 4.6, 20.4, -1.1, [.22, 7.4, .22]); }
  c.box(p, -21.9, 21.9, 34.4, 35.5, -5.4, -.6); c.along([[21.8, -.55], [-21.8, -.55]], 1.1, (x, z, a) => c.inst('croc', o.ndd, x, 34.75, z + .1, .5), false);
  // ---- the great gallery: thin colonnettes and their tracery, open to the sky between the towers
  for (const [a, b, z] of [[-19, -9.7, -.55], [-7.1, 7.1, -.9], [9.7, 19, -.55]]) { const n = Math.round((b - a) / 1.55), w = (b - a) / n; for (let i = 0; i < n; i++) { const x = a + (i + .5) * w; c.inst('ogF', p, x, 35.5, z - .35, [w * .86, 4.25, .35]); if (!lite) c.inst('ogT', p, x, 35.5, z - .2, [w * .86, 4.25, .2]); c.inst('drum', p, x - w / 2, 35.5, z, [.15, 6.4, .15]); c.inst('cube', p, x, 43.4, z - .25, [w, 1, .4]); } c.inst('drum', p, b, 35.5, z, [.15, 6.4, .15]); }
  c.box(p, -21.9, 21.9, 43.9, 44.5, -2.2, -.1); para(c, p, [[21.8, 0], [-21.8, 0]], 44.5, 1.3, false, .55); c.box(lead, -7.4, 7.4, 34.9, 35.1, -5.4, -1);
  for (const x of [-20.4, -17.5, -11.2, -8.4, -5, -2, 2, 5, 8.4, 11.2, 17.5, 20.4]) c.inst('n4chim', o.ndd, x, 45.75, -.15, 1.35, (x % 3) * .12);
  yield;
  // the flanks of the towers below the gallery
  for (const s of [-1, 1]) { const x = s * 21.8, L = s > 0 ? [[x, -1.8], [x, ZN]] : [[x, ZN], [x, -1.8]]; for (const y of [13.4, 19, 34.4]) cornice(c, p, L, y, .4, false); for (const z of [-6.2, -12.8]) { lancet(c, x, 2.4, z, 3.4, 8.6, s * PI / 2, { m: p }); lancet(c, x, 21, z, 3.4, 11.4, s * PI / 2, { m: p }); } for (const z of [-3, -9.5, -16]) pier(c, s * 22.2, z, s * PI / 2, 1.3, 1.1, lo, 34, S, { p, top: 0 }); }
  // ---- the two towers: two tall louvred bays a face, buttresses at the corners, 69 m
  for (const s of [-1, 1]) {
    const x = s * 14.35, z = -9.4, hx = 6.1, hz = 6.9; c.box(S, x - hx, x + hx, 35, 66, z - hz, z + hz);
    for (let f = 0; f < 4; f++) turned(c, x, z, f * PI / 2, () => { const u = f % 2 ? hz : hx, v = f % 2 ? hx : hz;
      for (const e of [-1, 1]) { const a = e * u * .43, r = u * .31; c.ext(m.hollow, bay(a, r, 47.5, 59.5, 1.7), v - .05, v + .06); for (let i = 0; i < 3; i++) vault(c, i % 2 ? o.ndd : p, a, 59.5, r + i * .28, .28, v - .1, v + .75 - i * .2, 1.7); for (const q of [-1, 1]) for (let i = 0; i < 2; i++) c.inst('drum', p, a + q * (r + .15 + i * .3), 47.5, v + .5 - i * .25, [.14, 12, .14]); const n = lite ? 6 : 11; for (let i = 0; i < n; i++) c.inst('cube', lead, a, 48.4 + i * 11.8 / n, v + .12, [r * 2, .16, .55], 0, .55); gable(c, a, 59.5 + apex(r, 1.7) - .7, r * .8, 2.6, v + .45, { d: .3, m: p, hole: 0, crest: 1 }); }
      c.box(p, -u, u, 46.2, 47.4, v - .1, v + .55); c.box(S, -.45, .45, 47.4, 62, v - .1, v + .7); pin(c, 0, 62, v + .45, .8, 3.4, p);
      for (const e of [-1, 1]) { c.box(S, e * u - .75, e * u + .75, 44, 61, v - .6, v + .7); c.box(S, e * u - .62, e * u + .62, 61, 65.8, v - .6, v + .5); c.box(p, e * u - .85, e * u + .85, 60.7, 61.2, v - .6, v + .85); if (!lite) for (let y = 48; y < 60; y += 1.3) c.inst('croc', p, e * u, y, v + .78, .42); }
      c.box(p, -u - .9, u + .9, 65.6, 66.6, v - .5, v + .85); c.along([[u + .7, v + .75], [-u - .7, v + .75]], 1.6, (a, b) => c.inst('croc', o.ndd, a, 65.45, b, .6), false); para(c, p, [[u + .7, v + .7], [-u - .7, v + .7]], 66.6, 2, false, .6);
    });
    c.lid(lead, c.rect(x - hx, x + hx, z - hz, z + hz), 66.7); for (const a of [-1, 1]) for (const b of [-1, 1]) pin(c, x + a * (hx + .5), 66.4, z + b * (hz + .5), 1.3, 4.4, p);
    for (const a of [-1, 1]) c.inst('n4chim', o.ndd, x + a * 3, 68.5, z + hz + .55, 1.1);
    yield;
  }
  // gable of the nave seen behind the great gallery, its angel
  c.ext(o.ndd, [[-HW - .2, 35], [HW + .2, 35], [0, 43.8]], ZN - 1.2, ZN - .6); c.inst('wingA', m.gold, 0, 43.8, ZN - .9, 2.6);
  // ---- the body: high nave, the tribunes over the inner aisles, the chapels between the buttresses
  const sides = (z0, z1, n) => { const b = (z0 - z1) / n;
    for (const s of [-1, 1]) {
      const ry = s * PI / 2, L = x => s > 0 ? [[x, z0], [x, z1]] : [[-x, z1], [-x, z0]];
      wall(c, S, L(HW), 20, 33, false); cornice(c, p, L(HW), 32.4, .45, false); para(c, p, L(HW + .3), 33, 1.1);
      wall(c, S, L(TA), 10, 21, false); cornice(c, p, L(TA), 20.4, .35, false); para(c, p, L(TA + .2), 21, .9);
      wall(c, S, L(OA), lo, 10.4, false); cornice(c, p, L(OA), 9.8, .4, false); para(c, p, L(OA + .25), 10.4, 1);
      { const roofs = (a, ya, bb, yb) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([s * a, ya, z0, s * bb, yb, z0, s * bb, yb, z1, s * a, ya, z0, s * bb, yb, z1, s * a, ya, z1], 3)); g.computeVertexNormals(); c.add(lead, c.metric(g)); }; roofs(HW, 23.6, TA, 21); roofs(TA, 12.6, OA, 10.5); }
      for (let i = 0; i < n; i++) { const z = z1 + b * (i + .5); lancet(c, s * HW, 23.8, z, b * .74, 8.6, ry, { m: p }); lancet(c, s * TA, 13.4, z, b * .6, 6.2, ry, { m: p }); lancet(c, s * OA, 1.8, z, b * .7, 7.6, ry, { m: p }); turned(c, s * OA, z, ry, () => gable(c, 0, 9.9, b * .34, 3.6, .3, { d: .25, m: p, hole: .16 })); }
      for (let i = 0; i <= n; i++) { const z = z1 + b * i; pier(c, s * (OA + .5), z, ry, 1.1, 2.2, lo, 18.6, S, { p, top: 6 }); flyer(c, S, s * HW, z, ry, OA - HW + .2, 30.6, 18.4); c.inst('cube', p, s * (HW + .25), 27, z, [.6, 12, .9]); pin(c, s * (HW + .3), 33, z, .7, 2.6, p, ry); if (!lite) c.inst('cube', o.ndd, s * (OA + 2.1), 15.6, z, [1.4, .24, .24], 0, 0, -s * .12); }
    }
  };
  // the roof and its crest
  const crest = (x0, z0, x1, z1) => { const l = Math.hypot(x1 - x0, z1 - z0), n = Math.round(l / (lite ? 2 : .9)); for (let i = 0; i < n; i++) c.inst('croc', o.fleche, x0 + (x1 - x0) * (i + .5) / n, 43.75, z0 + (z1 - z0) * (i + .5) / n, [.16, .75, .5]); c.add(o.fleche, limb([x0, 43.5, z0], [x1, 43.5, z1], .2, .2, 5)); };
  sides(ZN, ZT0, 8); yield; sides(ZT1, ZA, 6); yield;
  toit(c, lead, 0, (ZN + ZA) / 2, ZN - ZA, HW + .15, 32.9, 43.5); crest(0, ZN, 0, ZA);
  // ---- the transept: its arms, and on each end the portal, the great rose and the gable
  const ZC = (ZT0 + ZT1) / 2, hz = (ZT0 - ZT1) / 2, XT = 23.8;
  for (const s of [-1, 1]) {
    for (const z of [ZT0, ZT1]) { c.box(S, Math.min(s * HW, s * XT), Math.max(s * HW, s * XT), lo, 33, z - .5, z + .5); const L = [[s * XT, z + (z > ZC ? .5 : -.5)], [s * HW, z + (z > ZC ? .5 : -.5)]]; if ((z > ZC) != (s > 0)) L.reverse(); cornice(c, p, L, 32.4, .4, false); para(c, p, L, 33, 1.1); }
    toit(c, lead, s * (XT + HW) / 2 - s * 3.9, ZC, XT - HW + 7, hz + .1, 32.9, 43.5, PI / 2); crest(s * .2, ZC, s * (XT - .4), ZC);
    turned(c, s * XT, ZC, s * PI / 2, () => { const w = hz + .5;
      c.box(S, -w, w, lo, 33, -1.4, -.2);
      // portal under its gable, blind arches on either side
      c.ext(m.door, bay(0, 2.5, 0, 4.2, 1.4), -.22, .02); for (let i = 0; i < 4; i++) vault(c, i % 2 ? o.ndd : p, 0, 4.2, 2.5 + i * .42, .42, -.3, .35 + i * .26, 1.4); for (const q of [-1, 1]) { for (let i = 0; i < 4; i++) { c.box(p, q * (2.7 + i * .42) - .18, q * (2.7 + i * .42) + .18, 0, 4.2, -.2, .35 + i * .26); c.inst('figA', p, q * (2.75 + i * .42), 1.2, .55 + i * .26, 2.4); } const x = q * 5.9; lancet(c, x, 1.2, -.1, 2, 7.8, 0, { g: c.m.relief, m: p }); gable(c, x, 8.6, 1.3, 3.4, .35, { d: .3, m: p, hole: .14 }); }
      c.ext(p, bay(0, 2.3, 2.9, 4.2, 1.4), -.1, .06); for (let i = 0; i < 6; i++) c.inst('n4man', o.ndd, -1.5 + i * .6, 4.2, .15, 1.2); gable(c, 0, 6.4, 4.7, 8.6, 1.4, { d: .5, m: p, hole: .2 });
      cornice(c, p, [[w, -.2], [-w, -.2]], 12.3, .5, false);
      for (let i = 0; i < 6; i++) { const x = -w + 1.3 + i * (2 * w - 2.6) / 5; lancet(c, x, 13, -.15, 2.3, 5.2, 0, { m: p }); }
      cornice(c, p, [[w, -.2], [-w, -.2]], 18.3, .5, false); para(c, p, [[w, .2], [-w, .2]], 18.9, .9);
      // the rose, 13 m across
      c.add(o.ndd, new THREE.CircleGeometry(6.7, 40).translate(0, 25.6, -.14)); rose(c, 0, 25.6, -.1, 6.2, 16, p); vault(c, p, 0, 25.6, 6.6, .5, -.3, .55, 1.02); for (const q of [-1, 1]) { c.inst('drum', p, q * 6.9, 19, .2, [.24, 6.6, .24]); }
      cornice(c, p, [[w, -.2], [-w, -.2]], 32.4, .5, false); para(c, p, [[w, .3], [-w, .3]], 33, 1.1);
      gable(c, 0, 33, w - 1.4, 13, -.2, { d: .6, m: S, p, hole: 0 }); c.add(o.rose, new THREE.CircleGeometry(2.2, 24).translate(0, 37.6, -.16)); c.add(p, new THREE.TorusGeometry(2.25, .3, 5, 24).translate(0, 37.6, -.1)); for (let i = 0; i < 6; i++) c.add(p, limb([0, 37.6, -.08], [Math.cos(i * PI / 3) * 2.2, 37.6 + Math.sin(i * PI / 3) * 2.2, -.08], .09, .09, 4)); cross(c, m.iron, 0, 46.3, -.5, 2.2);
      // turrets at the corners
      for (const q of [-1, 1]) { const x = q * (w - .2); c.box(S, x - .95, x + .95, lo, 34, -1.4, .5); for (const y of [12.3, 18.3, 26, 32.4]) c.box(p, x - 1.1, x + 1.1, y, y + .45, -1.4, .65); const O = ngon(x, -.45, 1.1); wall(c, S, O, 33.8, 38); cornice(c, p, O, 37.6, .25); needle(c, S, x, -.45, 1.15, 38, 7, { p, k: !lite, t: .09 }); for (const y of [13.5, 20.5]) c.inst('figA', p, x, y, .8, 2.6); }
    }); yield;
  }
  // ---- the apse: three tiers around the half circle, and the famous long flyers
  { const half = (r, n) => Array.from({ length: n + 1 }, (_, i) => { const a = -PI / 2 - i / n * PI; return [Math.sin(a) * r, ZA + Math.cos(a) * r]; });   // from the north side round to the south, outside on the right
    const ring = (r, n, y0, y1, o2 = .35, ph = 1) => { const L = half(r, n); wall(c, S, L, y0, y1, false); cornice(c, p, L, y1 - .6, o2, false); if (ph) para(c, p, half(r + .2, n), y1, ph); };
    ring(HW, 5, 20, 33, .45, 1.1); ring(TA, 10, 10, 21, .35, .9); ring(OA, 15, lo, 10.4, .4, 1);
    const cone = (ri, yi, ro, yo, n) => c.add(lead, c.metric(new THREE.LatheGeometry([new THREE.Vector2(ro, yo), new THREE.Vector2(Math.max(.01, ri), yi)], n, PI / 2, PI).translate(0, 0, ZA)));
    cone(0, 43.5, HW + .15, 32.9, 5); cone(HW, 23.6, TA, 21, 10); cone(TA, 12.6, OA, 10.5, 15);
    const faces = (r, n, f) => { for (let i = 0; i < n; i++) { const a = -PI / 2 - (i + .5) / n * PI, q = r * Math.cos(PI / n / 2); f(Math.sin(a) * q, ZA + Math.cos(a) * q, a, 2 * r * Math.sin(PI / n / 2)); } };
    faces(HW, 5, (x, z, a, w) => lancet(c, x, 23.8, z, w * .72, 8.6, a, { m: p })); faces(TA, 10, (x, z, a, w) => lancet(c, x, 13.4, z, w * .6, 6.2, a, { m: p }));
    faces(OA, 15, (x, z, a, w) => { lancet(c, x, 1.8, z, w * .62, 7.4, a, { m: p }); turned(c, x, z, a, () => gable(c, 0, 9.9, w * .36, 4.6, .35, { d: .25, m: p, hole: .16 })); });
    for (let i = 1; i < 15; i++) { const a = -PI / 2 - i / 15 * PI, s = Math.sin(a), k = Math.cos(a); pier(c, s * (OA + .6), ZA + k * (OA + .6), a, 1, 2.3, lo, 16.6, S, { p, top: 6.5 }); }
    for (let i = 0; i <= 10; i++) { const a = -PI / 2 - i / 10 * PI, s = Math.sin(a), k = Math.cos(a), q = i % 2 ? Math.cos(PI / 10) : 1; if (i % 10) { flyer(c, S, s * HW * q, ZA + k * HW * q, a, OA + .8 - HW * q, 30.6, 16.4, .42); pier(c, s * TA, ZA + k * TA, a, .7, 1, 18, 24.5, S, { p, top: 3 }); } pin(c, s * (HW + .3) * q, 33, ZA + k * (HW + .3) * q, .7, 2.6, p, a); }
  }
  // the gilded cross at the eastern end of the ridge
  c.inst('croc', m.gold, 0, 44, ZA, .9); cross(c, m.gold, 0, 44.2, ZA, 3.2, .2); yield;
  // ---- the spire, rebuilt in 2024: two open octagons, a needle with its crockets, the rooster at 96 m
  { const F = o.fleche, z = ZC; c.lathe(F, [[4.4, 40], [4.4, 44], [3.9, 44.4], [3.6, 45.4]], 0, 0, z, 8);
    for (const [r, y0, y1, gh] of [[3.1, 45, 52.5, 3.4], [2.35, 54, 60.5, 3.0]]) { const O = ngon(0, z, r, 8, 0); c.lathe(F, [[r + .5, y0], [r + .5, y0 + .5], [r, y0 + .6]], 0, 0, z, 8); for (const [x, zz] of O) { c.add(F, limb([x, y0, zz], [x, y1, zz], .24, .2, 6)); pin(c, x * 1.2, y1 - 1, z + (zz - z) * 1.2, .55, 3.8, F); if (!lite) { c.add(F, limb([x * 1.22, y0, z + (zz - z) * 1.22], [x, y0 + 3, zz], .1, .1, 4)); pin(c, x * 1.22, y0, z + (zz - z) * 1.22, .42, 2.6, F); } }
        for (let i = 0; i < 8; i++) { const a = (i + .5) * PI / 4, q = r * Math.cos(PI / 8), x = Math.sin(a) * q, zz = z + Math.cos(a) * q; c.inst('ogF', F, x, y0 + .5, zz, [r * .72, (y1 - y0 - .6) / 2, .28], a); c.inst('ogT', F, x, y0 + .5, zz, [r * .72, (y1 - y0 - .6) / 2, .16], a); turned(c, x, zz, a, () => gable(c, 0, y1, r * .38, gh, .15, { d: .2, m: F, p: F, hole: 0, crest: 1 })); }
        c.lathe(F, [[r, y1 - .2], [r + .35, y1 + .1], [r + .35, y1 + .4], [r - .6, y1 + 1.6]], 0, 0, z, 8); }
    c.add(F, limb([0, 45, z], [0, 62, z], 1.1, .8, 8)); needle(c, F, 0, z, 1.75, 61.5, 31, { p: F, t: .1 });
    for (const y of [72, 82]) c.add(m.gold, new THREE.TorusGeometry(.55 * (1 - (y - 61.5) / 40) + .18, .09, 4, 10).rotateX(PI / 2).translate(0, y, z));
    c.add(m.gold, new THREE.SphereGeometry(.42, 10, 8).translate(0, 92.8, z)); cross(c, m.gold, 0, 93, z, 2.2, .14);
    c.add(m.gold, join([ball(0, 95.7, z, .34, 1.3, .9, .6, 7, 5), ball(.35, 96.05, z, .15, 1, 1, 1, 5, 4), limb([-.3, 95.7, z], [-.75, 96.15, z], .17, .03, 4)]));
    // the twelve apostles and the four evangelists' beasts, green, down the valleys of the roof
    for (const a of [-1, 1]) for (const b of [-1, 1]) { for (let i = 0; i < 3; i++) { const d = 3.6 + i * 1.35, y = 43.5 - d * 1.43; c.inst('cube', F, a * d, y + .2, z + b * d, [.9, .9, .9], PI / 4); c.inst(i % 2 ? 'figC' : 'figA', m.verdi, a * d, y + .65, z + b * d, 2.5, Math.atan2(a, b)); } c.inst('wingA', m.verdi, a * 2.5, 40.5, z + b * 2.5, 2.3, Math.atan2(a, b)); } }
  yield;
  // ---- the sacristy and its cloister on the south side
  { const x0 = 34, x1 = 52, z0 = -89, z1 = -112, P2 = c.rect(x0, x1, z1, z0); wall(c, S, P2, lo, 10.5); cornice(c, p, P2, 10, .4); toit(c, m.slate, (x0 + x1) / 2, (z0 + z1) / 2, z0 - z1 - .2, (x1 - x0) / 2 + .1, 10.55, 18.5); for (const z of [z0, z1]) turned(c, (x0 + x1) / 2, z, z == z0 ? 0 : PI, () => { gable(c, 0, 10.5, 9, 8.3, .15, { d: .5, m: S, p, hole: .13 }); for (const e of [-4.5, 0, 4.5]) lancet(c, e, 2, 0, 3, 7, 0, { m: p }); });
    for (let i = 0; i < 5; i++) { const z = z1 + 2.3 + i * 4.6; for (const [x, ry] of [[x0, -PI / 2], [x1, PI / 2]]) lancet(c, x, 2.4, z, 2.4, 6.4, ry, { m: p }); } for (let i = 0; i <= 5; i++) for (const [x, ry] of [[x0, -PI / 2], [x1, PI / 2]]) pier(c, x, z1 + i * 4.6, ry, .8, 1.2, lo, 11, S, { p, top: 2.6 });
    const G = c.rect(OA - .2, x0 + .2, -99, -91); wall(c, S, G, lo, 7); cornice(c, p, G, 6.5, .3); toit(c, m.slate, (OA + x0) / 2, -95, x0 - OA, 4.1, 7, 10.5, PI / 2); for (let i = 0; i < 3; i++) for (const [z, ry] of [[-91, 0], [-99, PI]]) lancet(c, OA + 1.9 + i * 3.4, 1.2, z, 2.1, 4.8, ry, { m: p }); }
  // ---- Charlemagne and his two paladins, on the parvis towards the river
  { const [x, z] = c.to(4628, 552); if (!(W.kind(...c.at(x, z)) & 2)) { const g = c.floor(x, z); turned(c, x, z, -Math.PI / 2, () => { c.box(o.ndd, -2.6, 2.6, g - .6, g + .7, -3.8, 3.8); c.box(S, -1.7, 1.7, g + .7, g + 5, -2.8, 2.8); c.box(p, -1.95, 1.95, g + 5, g + 5.45, -3.05, 3.05); c.inst('horse', m.bronze, 0, g + 5.45, 0, 2.9, -PI / 2); c.inst('figB', m.bronze, 0, g + 8, -.1, [2.7, 2.9, 2.7]); c.inst('croc', m.gold, 0, g + 10.95, -.1, [.4, .5, .4]); for (const e of [-1, 1]) c.inst('figC', m.bronze, e * 1.35, g + 5.45, .9, 3, e * .3); }); c.hedge(x - 2.5, z - 2.5, x + 2.5, z + 2.5, 1.6); } }
  yield* c.finish(W.sceneM); return c.g;
}

// ------------------------------------------------ the Sainte-Chapelle
function* chapelle(W, lite) {
  const c = new Chantier(W, [4387.9, -276.9], [4380.1, -289.7], W.H(4382, 282) + .14, lite), m = c.m, o = mine(), S = o.sc, w = 5.7, Z1 = -27, R = w, lo = foot(c, [[-8, 5], [8, 5], [-8, -34], [8, -34]]);
  const half = (r, grow = 0) => [[-r, -.6], [-r, Z1], ...[1, 2, 3, 4, 5, 6].map(i => { const a = -PI / 2 - i / 7 * PI; return [Math.sin(a) * r, Z1 + Math.cos(a) * r]; }), [r, Z1], [r, -.6]];
  // ---- the two chapels one over the other: low windows, then walls of glass
  const P = half(w); wall(c, S, P, lo, 29, false); wall(c, S, [[w, -.6], [-w, -.6]], lo, 29, false);
  for (const y of [1, 8.4]) cornice(c, m.pale, P, y, .4, false); cornice(c, m.pale, P, 28.6, .5, false); para(c, m.pale, half(w + .35), 29.2, 1.2, false, .6);
  const F = []; for (let i = 0; i < 4; i++) for (const s of [-1, 1]) F.push([s * w, -.6 - (i + .5) * 6.6, s * PI / 2, 5.3]);
  for (let i = 0; i < 7; i++) { const a = -PI / 2 - (i + .5) / 7 * PI, q = R * Math.cos(PI / 14); F.push([Math.sin(a) * q, Z1 + Math.cos(a) * q, a, 2 * R * Math.sin(PI / 14)]); }
  for (const [x, z, a, b] of F) { lancet(c, x, 2.2, z, b * .7, 5.4, a, { d: .5 }); lancet(c, x, 10, z, b * .8, 18.2, a, { d: .55 }); const s = Math.sin(a), k = Math.cos(a); for (const e of [-.14, .14]) c.inst('drum', m.pale, x + k * e * b + s * .2, 10, z - s * e * b + k * .2, [.09, 13.6, .09]); turned(c, x, z, a, () => gable(c, 0, 27.2, b * .46, 8.8, .42, { d: .3, m: S, hole: .2 })); }
  yield;
  // buttresses between the windows, each with its two pinnacles
  { const B = []; for (let i = 0; i <= 4; i++) for (const s of [-1, 1]) B.push([s * w, -.6 - i * 6.6, s * PI / 2]); for (let i = 1; i < 7; i++) { const a = -PI / 2 - i / 7 * PI; B.push([Math.sin(a) * R, Z1 + Math.cos(a) * R, a]); }
    for (const [x, z, a] of B) { const s = Math.sin(a), k = Math.cos(a), d = z < Z1 - .1 ? 1.5 : 1.9; pier(c, x + s * d * .45, z + k * d * .45, a, .95, d, lo, 29.6, S, { top: 0 }); pin(c, x + s * .5, 29.4, z + k * .5, 1.1, 8.2, m.pale, a); pin(c, x + s * (d - .3), 29.4, z + k * (d - .3), .62, 3.6, m.pale, a); c.inst('cube', m.pale, x + s * (d + .25), 28.9, z + k * (d + .25), [.28, .28, .9], a); c.inst('figA', m.carve, x + s * .75, 30.2, z + k * .75, 1.7, a); } }
  // ---- the steep roof, its gilded crest and the angel over the apse
  toit(c, o.ardoise, 0, (Z1 - .9) / 2, -Z1 - .9, w + .1, 29.3, 42.5); c.add(o.ardoise, c.metric(new THREE.LatheGeometry([new THREE.Vector2(w + .1, 29.3), new THREE.Vector2(.01, 42.5)], 7, PI / 2, PI).translate(0, 0, Z1)));
  c.add(m.gold, limb([0, 42.5, -1], [0, 42.5, Z1], .14, .14, 5)); for (let i = 0; i < (lite ? 14 : 34); i++) c.inst('croc', m.gold, 0, 42.85, -1.2 - i * (-Z1 - 1.4) / (lite ? 14 : 34), [.14, .65, .34]);
  c.add(m.gold, limb([0, 42.5, Z1], [0, 45, Z1], .16, .12, 5)); c.inst('wingA', m.gold, 0, 45, Z1, 2.6, PI);
  yield;
  // ---- the spire: cedar under lead, two open stages, 75 m, gilded at every edge
  { const z = -20.5, F = o.fleche; c.box(F, -1.7, 1.7, 39, 43, z - 1.7, z + 1.7);
    for (const [r, y0, y1] of [[1.9, 43, 48.5], [1.45, 49.3, 54]]) { const O = ngon(0, z, r, 8, 0); c.lathe(F, [[r + .25, y0 - .3], [r + .25, y0]], 0, 0, z, 8); for (const [x, zz] of O) { c.add(F, limb([x, y0, zz], [x, y1, zz], .13, .11, 5)); pin(c, x * 1.16, y1 - .8, z + (zz - z) * 1.16, .36, 2.8, m.gold); } for (let i = 0; i < 8; i++) { const a = (i + .5) * PI / 4, q = r * Math.cos(PI / 8), x = Math.sin(a) * q, zz = z + Math.cos(a) * q; c.inst('ogF', F, x, y0, zz, [r * .72, (y1 - y0) / 2, .18], a); c.inst('ogT', F, x, y0, zz, [r * .72, (y1 - y0) / 2, .1], a); turned(c, x, zz, a, () => gable(c, 0, y1, r * .38, 2.4, .1, { d: .12, m: F, p: m.gold, hole: 0 })); } c.lathe(F, [[r + .2, y1], [r + .2, y1 + .3], [r - .5, y1 + .9]], 0, 0, z, 8); }
    c.add(F, limb([0, 43, z], [0, 56, z], .7, .55, 8)); needle(c, F, 0, z, 1.15, 54.6, 20, { p: m.gold, t: .065 }); c.add(m.gold, new THREE.SphereGeometry(.34, 8, 6).translate(0, 74.7, z)); cross(c, m.gold, 0, 74.8, z, 2.4, .12); }
  // ---- west front: porch of two storeys, the flamboyant rose, the gable, two turrets
  { c.box(S, -w, w, lo, 29, -1.4, -.55); rose(c, 0, 21.4, -.5, 4.3, 12); vault(c, m.pale, 0, 21.4, 4.55, .45, -.6, .2, 1.03);
    for (const [y0, ys, y1] of [[0, 4.2, 8.6], [8.6, 11.8, 15.6]]) { c.ext(S, [[-7.4, y0 ? y0 : lo], [7.4, y0 ? y0 : lo], [7.4, y1], [-7.4, y1]], 3.6, 4.6, [bay(-4.6, 1.75, y0 + .02, ys - .4, 1.5), bay(0, 2.3, y0 + .02, ys - .5, 1.5), bay(4.6, 1.75, y0 + .02, ys - .4, 1.5)]); for (const [x, r, y] of [[-4.6, 1.75, ys - .4], [0, 2.3, ys - .5], [4.6, 1.75, ys - .4]]) vault(c, m.pale, x, y, r, .3, 4.5, 4.9, 1.5); for (const x of [-7, -2.55, 2.55, 7]) { c.box(S, x - .4, x + .4, y0 ? y0 : lo, y1, -.6, 3.6); pin(c, x, y1, 4.6, .7, 2.8); } c.box(m.pale, -7.6, 7.6, y1 - .5, y1, -.6, 4.95); para(c, m.pale, [[7.5, 4.8], [-7.5, 4.8]], y1, 1, false, .5); }
    c.box(m.door, -1.5, 1.5, 0, 4.4, -.56, -.4); c.box(m.relief, -1.7, 1.7, 4.4, 6.4, -.56, -.45); c.inst('figB', m.pale, 0, .9, -.1, 2.3); c.ext(mine().vitrail, bay(0, 2, 9, 11.4, 1.5), -.55, -.45);
    cornice(c, m.pale, [[w, -.55], [-w, -.55]], 28.4, .5, false); para(c, m.pale, [[w, 0], [-w, 0]], 29, 1.3, false, .55);
    gable(c, 0, 29.2, w - .4, 13.6, -.55, { d: .5, m: S, hole: 0 }); c.add(o.rose, new THREE.CircleGeometry(1.7, 20).translate(0, 34.2, -.52)); c.add(m.pale, new THREE.TorusGeometry(1.75, .24, 5, 20).translate(0, 34.2, -.46)); cross(c, m.iron, 0, 43.8, -.8, 1.8);
    for (const s of [-1, 1]) { const x = s * (w + .55), O = ngon(x, -.6, 1.35); wall(c, S, O, lo, 34); for (const y of [8.4, 16, 28.6, 33.4]) cornice(c, m.pale, O, y, .2); const O2 = ngon(x, -.6, 1.1); for (const [px, pz] of O2) c.add(m.pale, limb([px, 34, pz], [px, 38.2, pz], .13, .13, 5)); wall(c, o.ndd, ngon(x, -.6, .7), 34, 38.2); cornice(c, m.pale, O2, 37.8, .3); needle(c, S, x, -.6, 1.2, 38.4, 8.6, { p: m.pale, t: .08 });
      // the crown of thorns and the royal crown round the spires
      c.add(m.gold, new THREE.TorusGeometry(.95, .11, 5, 14).rotateX(PI / 2).translate(x, 40.3, -.6)); for (let i = 0; i < 8; i++) c.inst('croc', m.gold, x + Math.sin(i * PI / 4) * .98, 40.6, -.6 + Math.cos(i * PI / 4) * .98, [.2, .6, .2]); cross(c, m.gold, x, 46.8, -.6, 1.2, .08); } }
  yield* c.finish(W.sceneM); return c.g;
}

// ------------------------------------------------ the Conciergerie, seen from the river
function* conciergerie(W, lite) {
  // x grows westwards: the clock tower at the left end, the twin towers in the middle, Bonbec at the right
  const c = new Chantier(W, [4482, -198.5], [4384, -150.5], W.H(4433, 172) + .14, lite), m = c.m, o = mine(), S = o.conc, p = m.pale;
  const lo = foot(c, [[-55, 6], [-30, 4], [0, 6], [30, 4], [55, 2]]) - 2;
  const cone = (x, z, r, y, h) => { c.lathe(o.ardoise, [[r + .35, y], [r * .82, y + h * .14], [.12, y + h]], x, 0, z, 24); c.add(m.lead, limb([x, y + h - .3, z], [x, y + h + 2.6, z], .2, .03, 6)); c.add(m.gold, new THREE.SphereGeometry(.22, 8, 6).translate(x, y + h + 1.2, z)); };
  const lucarne = (x, y, z, w, ry = 0) => turned(c, x, z, ry, () => { c.box(S, -w / 2, w / 2, y, y + w * 1.25, -1.4, 0); c.inst('cube', m.glass, 0, y + w * .68, .02, [w * .55, w * .85, .06]); gable(c, 0, y + w * 1.25, w * .62, w * 1.1, .08, { d: .25, m: S, p, hole: 0 }); toit(c, o.ardoise, 0, -1.2, 2, w * .55, y + w * 1.2, y + w * 2.1); });
  // ---- the buildings of the palace behind, on their footprints: walls, windows, a tall slate roof
  const block4 = (xy, y1, rise, { win = 1, skip } = {}) => { const P = c.poly(xy); wall(c, S, P, lo, y1); cornice(c, p, P, y1 - .6, .35); if (rise) c.roof(o.ardoise, P, y1, rise, Math.min(4.2, rise * .7)); else c.lid(m.lead, P, y1); if (win) c.along(P, 4.4, (x, z, r, wd) => { if (skip?.(x, z, r)) return; for (let y = 6; y + 3 < y1; y += 5.4) c.open(x, y, z, 1.7, 2.8, r, { head: 0, d: .25 }); }, true, .5); return P; };
  block4([4476.3, -196.5, 4436.1, -176.6, 4432, -184.9, 4444.4, -190.9, 4435.7, -208.5, 4444.2, -212.7, 4452.7, -195.3, 4472.3, -204.9], 19, 8, { skip: (x, z, r) => Math.cos(r) > .7 }); yield;
  block4([4416.8, -165.5, 4388.3, -154.2, 4384.7, -163.2, 4413.3, -174.9], 17, 7.5, { skip: (x, z, r) => Math.cos(r) > .7 });
  block4([4431.9, -175.4, 4417.5, -168.3, 4398.7, -207.3, 4413.2, -214.3], 19, 7, { win: 0 }); yield;
  // ---- the river front: rusticated base, great pointed windows between buttresses, a second storey, lucarnes
  const front = (x0, x1, z, n, { H = 18.5, ys = 9.4, roof = 11.5 } = {}) => {
    const b = (x1 - x0) / n, F = [[x1, z], [x0, z]];
    c.box(S, x0, x1, lo, H, z - 7, z); c.box(o.socle, x0, x1, lo, 4.6, z, z + .5); cornice(c, p, F, 4.3, .65, false); cornice(c, p, F, H - .7, .5, false); para(c, p, [[x1, z + .25], [x0, z + .25]], H, .9, false, .7);
    toit(c, o.ardoise, (x0 + x1) / 2, z - 5.4, x1 - x0, 5.6, H, H + roof, PI / 2); for (let i = 0; i < Math.round((x1 - x0) / 1.4); i++) c.inst('croc', m.lead, x0 + (i + .5) * 1.4, H + roof + .15, z - 5.4, [.6, .5, .14]);
    for (let i = 0; i < n; i++) { const x = x0 + (i + .5) * b, w = Math.min(4.6, b * .62);
      lancet(c, x, 5.2, z, w, ys - 1.6, 0, { d: .7, g: m.glass }); vault(c, p, x, 5.2 + (ys - 1.6) * .567, w * .66, .3, z - .1, z + .45, 1.0);
      for (const e of [-1, 1]) c.open(x + e * w * .25, H - 5.2, z, w * .34, 2.9, 0, { d: .3 });
      c.box(m.hollow, x - .5, x + .5, 1.2, 2.8, z + .45, z + .52); c.box(p, x - .7, x + .7, 2.8, 3.1, z + .4, z + .66);
      lucarne(x, H + .2, z - .25, 1.7); if (!lite) c.inst('cube', S, x + b * .25, H + roof * .72, z - 4.6, [.9, 3.4, 1.4]); }
    for (let i = 0; i <= n; i++) { const x = x0 + i * b; pier(c, x, z + .8, 0, 1.1, 1.8, lo, H - 2.2, S, { top: 0 }); c.inst('pin', p, x, H - 2.2, z + .7, [1, 4.6, 1]); }
  };
  front(-48.6, -4, .2, 7); yield; front(18.8, 48.4, 1.2, 5, { H: 16.5, ys: 8.4, roof: 10 }); yield;
  // the gate between the twin towers
  { const z = .4; c.ext(S, [[3.8, lo], [11.4, lo], [11.4, 20], [3.8, 20]], z - 1.2, z, [bay(7.6, 2.1, .1, 5.2, 1.5)]); c.box(S, 3.8, 11.4, lo, 20, z - 7, z - 2.6); c.box(m.door, 5.5, 9.7, 0, 8, z - 2.6, z - 2.5); for (let i = 0; i < 3; i++) vault(c, i % 2 ? m.carve : p, 7.6, 5.2, 2.1 + i * .35, .35, z - .1, z + .2 + i * .2, 1.5); for (const e of [-1, 1]) c.open(7.6 + e * 1.2, 12, z, 1.3, 3.4, 0, { d: .3 }); cornice(c, p, [[11.4, z], [3.8, z]], 19.2, .5, false); toit(c, o.ardoise, 7.6, z - 3.5, 7, 3.9, 20, 29); gable(c, 7.6, 19.8, 2.8, 6.6, z + .2, { d: .5, m: S, p, hole: .14 }); c.card(inscription('CONCIERGERIE', 5.4, .7, '#bcac88', '#3a3326'), 7.6, 10.6, 5.4, .7, z + .06); }
  // ---- the three round towers
  for (const [x, z, r, h, hr, cren] of [[.5, -1.5, 4.9, 24.5, 14, 0], [14.7, -.4, 4.9, 24.5, 14, 0], [52.3, -2.2, 4.7, 23, 12.5, 1]]) {
    const n = lite ? 16 : 28; c.lathe(o.socle, [[r + .9, lo], [r + .25, 4.4]], x, 0, z, n); c.lathe(S, [[r + .25, 4.4], [r, 4.8], [r, h - 1.6]], x, 0, z, n);
    for (const y of [4.6, 12.4]) c.lathe(p, [[r, y - .15], [r + .32, y + .05], [r + .32, y + .3], [r, y + .45]], x, 0, z, n);
    c.lathe(S, [[r, h - 1.6], [r + .65, h - .5], [r + .65, h + .5], [r + .1, h + .5]], x, 0, z, n);
    for (let i = 0; i < 22; i++) { const a = i / 22 * TAU; c.inst('cube', o.ndd, x + Math.sin(a) * (r + .28), h - 1.05, z + Math.cos(a) * (r + .28), [.42, .9, .7], a); if (cren && i % 2) c.inst('cube', S, x + Math.sin(a) * (r + .42), h + 1.15, z + Math.cos(a) * (r + .42), [.95, 1.3, .5], a); }
    for (const a of [-1.0, 0, 1.0]) for (const [y, hh] of [[7, 2.6], [14.6, 2.8], [19, 2]]) if (a || y > 10) c.open(x + Math.sin(a + (y > 15 ? .35 : 0)) * r, y, z + Math.cos(a + (y > 15 ? .35 : 0)) * r, 1, hh, a + (y > 15 ? .35 : 0), { d: .3, head: y > 10 });
    cone(x, z, cren ? r - .2 : r + .2, h + .5, hr); lucarne(x, h + 1.2, z + r * .86, 1.5); yield;
  }
  // ---- the Tour de l'Horloge: square, its gilded clock of 1371 on the boulevard, a steep roof and a campanile to 47 m
  { const x = -53.6, z = -3, q = 5; c.box(o.socle, x - q - .35, x + q + .35, lo, 4.6, z - q - .35, z + q + .35); c.box(S, x - q, x + q, 4.6, 31, z - q, z + q);
    const P = c.rect(x - q, x + q, z - q, z + q); for (const y of [4.3, 16.6, 24.6]) cornice(c, p, P, y, .4); cornice(c, p, P, 30.4, .7); c.along(P, 1.1, (a, b, r) => c.inst('cube', o.ndd, a + Math.sin(r) * .3, 30, b + Math.cos(r) * .3, [.4, .8, .7], r)); para(c, p, c.rect(x - q - .45, x + q + .45, z - q - .45, z + q + .45), 31, 1.3, true, .6);
    for (const a of [-1, 1]) for (const b of [-1, 1]) { c.box(S, x + a * q - .5, x + a * q + .5, lo, 31, z + b * q - .5, z + b * q + .5); pin(c, x + a * (q + .15), 31, z + b * (q + .15), 1.1, 4.6); }
    for (let f = 0; f < 4; f++) turned(c, x, z, f * PI / 2, () => { for (const e of [-1.7, 1.7]) { c.open(e, 18.2, q, 1.5, 4.8, 0, { d: .35 }); c.open(e, 26, q, 1.4, 3.4, 0, { d: .35 }); } if (f != 3) c.open(0, 8, q, 1.6, 4, 0, { d: .35 }); });
    // roof in two pitches, its crest, the lantern of the bell
    const Q = c.rect(x - q + .5, x + q - .5, z - q + .5, z + q - .5); c.mould(o.ardoise, Q, 31.2, [[0, 0], [-1.4, 3.4], [-3.4, 11.2]]); c.lid(m.lead, c.rect(x - 1.1, x + 1.1, z - 1.1, z + 1.1), 42.4);
    for (let f = 0; f < 4; f++) turned(c, x, z, f * PI / 2, () => lucarne(0, 32.6, q - 1.1, 1.5));
    for (const a of [-1, 1]) for (const b of [-1, 1]) c.add(m.lead, limb([x + a * .9, 42.4, z + b * .9], [x + a * .9, 45, z + b * .9], .12, .12, 5)); c.inst('urn', m.bronze, x, 42.9, z, [1.9, 1.5, 1.9]); needle(c, o.ardoise, x, z, 1.5, 45, 5, { n: 4, k: 0, p: m.gold }); c.add(m.gold, limb([x, 49.6, z], [x, 52, z], .09, .03, 5));
    // the clock: blue field and gold in its frame, Law and Justice on either side, a canopy over it
    turned(c, x - q, z, -PI / 2, () => { c.box(p, -2.5, 2.5, 9.4, 14.8, 0, .3); c.add(o.cadran, new THREE.PlaneGeometry(4.4, 4.4).translate(0, 12.1, .32)); for (const e of [-1, 1]) { c.box(m.gold, e * 2.35 - .12, e * 2.35 + .12, 9.6, 14.6, .25, .55); c.inst('figA', p, e * 3.25, 9.6, .55, 3.2, -e * .25); c.box(p, e * 3.25 - .6, e * 3.25 + .6, 8.9, 9.6, 0, .9); pin(c, e * 2.6, 14.8, .3, .6, 2.4, m.gold); } c.box(m.gold, -2.6, 2.6, 14.6, 14.85, .25, .6); c.box(p, -3.8, 3.8, 8.3, 8.9, 0, .7); gable(c, 0, 14.9, 3.4, 3.2, 1, { d: .25, m: o.ardoise, p: m.gold, hole: 0 }); toit(c, o.ardoise, 0, .5, 1, 3.4, 14.9, 18); c.box(m.relief, -1.4, 1.4, 5.6, 8, 0, .2); });
  }
  yield* c.finish(W.sceneM); return c.g;
}

// ------------------------------------------------ the Panthéon
function* pantheon(W, lite) {
  const c = new Chantier(W, [4428.4, -1274.4], [4414.8, -1316.2], Math.max(W.H(4420, 1296), W.H(4479, 1314)) + .5, lite), m = c.m, o = mine(), S = o.pan, p = m.pale;
  const lo = foot(c, [[-26, 6], [0, 8], [26, 6], [-44, -60], [44, -60], [-20, -112], [20, -112]]), F = 1.6, H = 19.6, A = F + H, E = 4.4, ZD = -60;
  // ---- the flight of steps and the portico: six columns in front, twenty-two in all
  const g0 = c.floor(0, 4); c.box(o.socle, -23, 23, lo, F, -15, -1.2); c.steps(m.grey, -20.5, 20.5, 3.6, -1.2, Math.min(F - .3, g0), F, .16);
  for (const s of [-1, 1]) { c.box(o.socle, Math.min(s * 20.5, s * 23), Math.max(s * 20.5, s * 23), lo, F + .1, -1.2, 3.8); c.box(o.socle, Math.min(s * 23, s * 24), Math.max(s * 23, s * 24), lo, F, -15, -5); }
  const X = [-16.6, -10.4, -3.9, 3.9, 10.4, 16.6];
  for (const x of X) c.column(x, F, -2.6, H, .98);
  for (const x of [-16.6, -10.4, 10.4, 16.6, -3.9, 3.9]) c.column(x, F, -8.2, H, .98);
  for (const s of [-1, 1]) { for (const [x, z] of [[20.6, -8.2], [20.6, -12.6]]) c.column(s * x, F, z, H, .98); for (const x of [16.6, 10.4]) c.column(s * x, F, -12.6, H, .98); }
  yield;
  // the wall behind, its three doors
  c.box(S, -17.5, 17.5, F, A, -16, -14.6); for (const x of [-9, 0, 9]) { const w = x ? 1.7 : 2.4, h = x ? 7.4 : 9.6; c.box(m.door, x - w, x + w, F, F + h, -14.6, -14.45); c.box(p, x - w - .45, x - w, F, F + h + .5, -14.6, -14.2); c.box(p, x + w, x + w + .45, F, F + h + .5, -14.6, -14.2); c.box(p, x - w - .7, x + w + .7, F + h + .5, F + h + 1.1, -14.6, -14); c.box(m.relief, x - w - .3, x + w + .3, F + 12, F + 15.6, -14.6, -14.45); for (let i = 0; i < 6; i++) c.inst('figA', m.carve, x - w + .2 + i * (2 * w - .4) / 5, F + 12.1, -14.35, [3, 3, 1.4]); }
  // entablature with its dedication, the pediment of David d'Angers
  const P0 = [[-17.7, -15], [-17.7, -1.55], [17.7, -1.55], [17.7, -15]]; c.entab(P0, A, E, { closed: false, out: .3 }); for (const s of [-1, 1]) c.entab(s > 0 ? [[17.6, -7.2], [21.7, -7.2], [21.7, -15]] : [[-21.7, -15], [-21.7, -7.2], [-17.6, -7.2]], A, E, { closed: false, out: .2 });
  c.box(m.shade, -17.5, 17.5, A + .2, A + .5, -15, -2); c.lid(m.lead, c.rect(-17.7, 17.7, -16, -1.8), A + E - .1); for (const s of [-1, 1]) c.lid(m.lead, c.rect(Math.min(s * 17.7, s * 21.7), Math.max(s * 17.7, s * 21.7), -15, -7.3), A + E - .1);
  c.card(inscription('AUX GRANDS HOMMES LA PATRIE RECONNAISSANTE', 33, 1.35, '#c4b89b', '#2e291f'), 0, A + E * .47, 33, 1.35, -1.45);
  { const y = A + E, w = 18.2, h = 7.6; c.pediment(w, y, h, -1.3, { d: 1 }); c.crowd(w - 1.2, y + .05, h - 1.4, -.95, { seed: 12, n: 23, hero: 'figC' }); toit(c, m.lead, 0, -9, 13.6, w - .2, y, y + h - .15); c.inst('wingA', m.carve, 0, y + h - .1, -1.2, 2.4); }
  yield;
  // ---- the Greek cross: blank walls, garlands under the cornice, pediments on the arms
  const C = [[-16.5, -15], [16.5, -15], [16.5, -44.5], [27, -44.5], [40, -45], [40, -75], [27, -75.5], [16.5, -75.5], [16.5, -108], [-16.5, -108], [-16.5, -75.5], [-27, -75.5], [-40, -75], [-40, -45], [-27, -44.5], [-16.5, -44.5]];
  wall(c, S, C, F, A); wall(c, o.socle, C, lo, F); cornice(c, p, C, F - .3, .7); cornice(c, p, C, F + 4.6, .25); c.entab(C, A, E, { out: .3 });
  c.along(C, 4.4, (x, z, r, w) => { if (z > -17 && Math.abs(x) < 16) return; if (lite) { c.inst('cube', m.carve, x + Math.sin(r) * .1, A - 1.6, z + Math.cos(r) * .1, [w * .7, 1.1, .2], r); c.inst('cube', m.relief, x + Math.sin(r) * .05, F + 9, z + Math.cos(r) * .05, [w * .66, 8.2, .12], r); return; } c.inst('swag', m.carve, x + Math.sin(r) * .25, A - 1.6, z + Math.cos(r) * .25, [w * .78, 3, 2.2], r); c.inst('wreath', m.carve, x + Math.sin(r) * .2, A - 1.3, z + Math.cos(r) * .2, [.55, .55, .8], r); c.inst('cube', m.relief, x + Math.sin(r) * .05, F + 9, z + Math.cos(r) * .05, [w * .66, 8.2, .12], r); }, true, .6);
  c.along(C, 14, (x, z, r) => c.inst('cube', p, x + Math.sin(r) * .1, F + H / 2, z + Math.cos(r) * .1, [1.6, H, .35], r), true, .9);
  // attic and roofs of lead
  c.mould(S, C, A + E, [[-.8, 0], [-.8, 1.6], [-.6, 1.8], [-1.4, 1.9]]);
  toit(c, m.lead, 0, -30, 30, 15.6, A + E, A + E + 5.6); toit(c, m.lead, 0, -92, 32, 15.6, A + E, A + E + 5.6); for (const s of [-1, 1]) toit(c, m.lead, s * 27.6, ZD, 24, 14.6, A + E, A + E + 5.6, PI / 2);
  for (const [x, z, ry, w] of [[40, ZD, PI / 2, 15.4], [-40, ZD, -PI / 2, 15.4], [0, -108, PI, 16.9]]) turned(c, x, z, ry, () => { c.pediment(w, A + E, 6.4, .7, { d: .8 }); c.crowd(w - 2, A + E + .05, 4.6, .9, { seed: 3, n: 13 }); for (const e of [-11, -6.6, 6.6, 11]) { c.pilaster(e, F, .1, H, 1.7, .4); } c.box(m.door, -1.8, 1.8, F, F + 6.6, -.05, .12); c.box(p, -2.6, 2.6, F + 6.8, F + 7.5, 0, .7); c.box(m.relief, -4.4, 4.4, F + 10, F + 15.5, 0, .12); });
  // the corner pavilions of the eastern arm
  for (const s of [-1, 1]) { const P = c.rect(Math.min(s * 16.4, s * 25), Math.max(s * 16.4, s * 25), -102, -94); wall(c, S, P, lo, F + H * .9); cornice(c, p, P, F + H * .9 - .6, .5); c.roof(m.lead, P, F + H * .9, 3, 2.6); }
  yield;
  // ---- square base, stylobate, then the ring of thirty-two columns
  const n = lite ? 32 : 56, turn = (mm, pr) => c.lathe(mm, pr, 0, 0, ZD, n);
  c.box(S, -17.6, 17.6, A, A + E + 6, ZD - 17.6, ZD + 17.6); cornice(c, p, c.rect(-17.6, 17.6, ZD - 17.6, ZD + 17.6), A + E + 5.4, .6);
  const B = A + E + 6; turn(S, [[18, B], [18, B + .6], [17.6, B + .9], [17.6, B + 3.4], [18.1, B + 3.6], [18.1, B + 4], [13, B + 4.05]]);
  const Y = B + 4, hc = 11.2;                                                                  // Y: floor of the colonnade
  turn(S, [[13.2, Y], [13.2, Y + hc]]); for (let i = 0; i < 32; i++) { const a = (i + .5) / 32 * TAU; c.column(Math.sin(a) * 16.6, Y, ZD + Math.cos(a) * 16.6, hc, .6, { ry: a }); }
  for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, x = Math.sin(a) * 13.2, z = ZD + Math.cos(a) * 13.2; c.open(x, Y + 2.2, z, 2.1, 6.6, a, { d: .4 }); c.inst('cube', p, Math.sin(a + PI / 16) * 13.3, Y + hc / 2, ZD + Math.cos(a + PI / 16) * 13.3, [.9, hc, .35], a + PI / 16); }
  turn(p, [[13.2, Y + hc - .1], [16, Y + hc], [17.3, Y + hc], [17.3, Y + hc + 1], [17.45, Y + hc + 1.1], [17.3, Y + hc + 1.2], [17.3, Y + hc + 1.9], [17.6, Y + hc + 2], [18.1, Y + hc + 2.4], [18.1, Y + hc + 2.7], [13.4, Y + hc + 2.9]]);
  for (let i = 0; i < (lite ? 48 : 96); i++) { const a = i / (lite ? 48 : 96) * TAU; c.inst('mod', p, Math.sin(a) * 17.3, Y + hc + 1.9, ZD + Math.cos(a) * 17.3, [.45, .4, .6], a); }
  const G = Y + hc + 2.8; { const N = 64, Q = ngon(0, ZD, 17.6, N, 0); c.rail(Q.slice().reverse(), G, { h: 1.3, d: lite ? 1.2 : .6, post: 30, closed: true }); }
  yield;
  // ---- attic drum with its arched windows, the dome of lead, the lantern and the cross
  turn(S, [[13.8, G], [13.8, G + 1.2], [13.4, G + 1.4], [13.4, G + 8.2], [13.9, G + 8.5], [14.1, G + 9], [14.1, G + 9.3], [12.6, G + 9.5]]);
  for (let i = 0; i < 16; i++) { const a = (i + .5) / 16 * TAU; c.open(Math.sin(a) * 13.42, G + 2.4, ZD + Math.cos(a) * 13.42, 2.2, 4.6, a, { d: .35, hood: 1 }); for (const e of [-.3, .3]) c.inst('cube', p, Math.sin(a + PI / 16 + e * .12) * 13.55, G + 4.8, ZD + Math.cos(a + PI / 16 + e * .12) * 13.55, [.6, 6.8, .4], a + PI / 16 + e * .12); c.inst('swag', m.carve, Math.sin(a) * 13.55, G + 8, ZD + Math.cos(a) * 13.55, [2.4, 1.4, 1.2], a); }
  const D = G + 9.4; turn(S, [[12.6, D], [12.6, D + .9], [12.2, D + 1]]);
  { const D0 = D + 1, r = 12.1, h = 13, P = []; for (let i = 0; i <= 14; i++) { const t = i / 14 * Math.acos(.3); P.push([Math.cos(t) * r, D0 + Math.sin(t) / Math.sin(Math.acos(.3)) * h]); } turn(m.lead, P); for (let i = 0; i < 32; i++) { const a = i / 32 * TAU; c.tube(i % 2 ? m.lead : p, P.map(([q, y]) => [Math.sin(a) * (q + .05), y + .04, ZD + Math.cos(a) * (q + .05)]), i % 2 ? .1 : .17, lite ? 8 : 14); }
    const T0 = D0 + h; turn(S, [[3.9, T0 - .2], [4.2, T0 + .2], [4.2, T0 + .8], [3.7, T0 + 1]]); c.rail(ngon(0, ZD, 4.1, 16, 0).reverse(), T0 + .9, { h: 1, d: .6, post: 9 });
    turn(S, [[2.1, T0 + .9], [2.1, T0 + 7]]); for (let i = 0; i < 8; i++) { const a = (i + .5) * PI / 4; c.column(Math.sin(a) * 2.9, T0 + 1, ZD + Math.cos(a) * 2.9, 5.6, .3, { ry: a }); c.open(Math.sin(i * PI / 4) * 2.1, T0 + 2.2, ZD + Math.cos(i * PI / 4) * 2.1, 1, 3.4, i * PI / 4, { d: .2 }); }
    turn(p, [[2.1, T0 + 6.5], [3.3, T0 + 6.7], [3.4, T0 + 7.4], [2.3, T0 + 7.6]]); turn(m.lead, [[2.3, T0 + 7.6], [2.1, T0 + 8.8], [1.4, T0 + 9.8], [.5, T0 + 10.4], [.45, T0 + 11.4]]);
    c.add(m.gold, new THREE.SphereGeometry(.65, 10, 8).translate(0, T0 + 11.9, ZD)); cross(c, m.gold, 0, T0 + 12.3, ZD, 3.6, .3); }
  yield;
  // ---- the square: Corneille and Rousseau on their pedestals, stone posts and lamps along the front
  for (const [s, k] of [[-1, 'seat'], [1, 'figB']]) { const x = s * 27, z = 10; if (W.kind(...c.at(x, z)) & 2) continue; const g = c.floor(x, z); c.box(o.socle, x - 1.3, x + 1.3, g - .5, g + .5, z - 1.3, z + 1.3); c.box(S, x - .9, x + .9, g + .5, g + 3.3, z - .9, z + .9); c.box(p, x - 1.05, x + 1.05, g + 3.3, g + 3.6, z - 1.05, z + 1.05); c.inst(k, m.bronze, x, g + 3.6, z, k == 'seat' ? 3.6 : 3.2); c.put(x, z, 1.3); }
  for (const x of [-22, -13, 13, 22]) { const z = 7.6; if (W.kind(...c.at(x, z)) & 2) continue; const g = c.floor(x, z); c.inst('cand', m.iron, x, g, z, 4.4); c.inst('candL', m.lamp, x, g, z, 4.4); c.inst('candT', m.iron, x, g, z, 4.4); c.put(x, z, .5); }
  yield* c.finish(W.sceneM); return c.g;
}

export const MORE = [
  { x: 4752, n: -550, f: notredame, name: 'Notre-Dame de Paris', at: [4640, -520], r: 65, e: 95 },
  { x: 4397, n: -290, f: chapelle, name: 'Sainte-Chapelle', at: [4432, -300], e: 50 },
  { x: 4433, n: -182, f: conciergerie, name: 'Conciergerie', at: [4440, -150], r: 40, e: 75 },
  { x: 4479, n: -1314, f: pantheon, name: 'Panthéon', at: [4385, -1284], r: 45, e: 75 },
];
