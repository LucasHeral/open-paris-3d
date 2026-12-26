// The great parks: groves, basins, statues and follies.
import * as THREE from 'three';
import { worldly } from './world.js';
import { Chantier, stone, pieces, rng, lathe, join, block, limb } from './monkit.js';
import { tuileries } from './parcplan.js';
const PI = Math.PI, TAU = PI * 2; let OWN = null;
const own = () => OWN ||= {
  teak: stone('teak', 0x7a5636, { rough: .8, glow: .2 }),
  yew: stone('yew', 0x24401f, { rough: 1, glow: .08 }), chair: stone('chair', 0x3f5a45, { rough: .6, metal: .3, glow: 0 }),
  spray: worldly(new THREE.MeshStandardMaterial({ color: 0xf4fafc, roughness: .5, transparent: true, opacity: .62, side: THREE.DoubleSide, depthWrite: false, emissive: 0xffffff, emissiveIntensity: .06 }), { key: 'parc-spray', vHead: 'varying vec2 vQ;', vert: 'vQ=uv;', fHead: 'varying vec2 vQ;', color: 'diffuseColor.a*=(.25+1.1*vn(vec2(vQ.x*9.,vQ.y*6.-uTime*4.)))*(1.-.8*smoothstep(.55,1.,vQ.y));' }),
};
pieces({
  yew: () => join([new THREE.ConeGeometry(.42, 1, 9).translate(0, .5, 0)]),
  // the iron armchair of the Tuileries
  chaise: () => join([block(.52, .035, .48, 0, .42, 0), block(.5, .4, .03, 0, .72, -.26), ...[-1, 1].flatMap(s => [limb([s * .25, 0, .24], [s * .25, .64, .2], .016, .016, 4), limb([s * .25, 0, -.28], [s * .25, .9, -.26], .016, .016, 4), limb([s * .25, .64, .2], [s * .25, .64, -.26], .02, .02, 4)])]),
  // a column of water one metre high that opens at the top
  jet: q => lathe([[.03, 0], [.05, .3], [.062, .6], [.055, .8], [.035, .93], [.005, 1]], q ? 5 : 8),
  canon: () => join([limb([0, 0, 0], [0, 1, 0], .16, .12, 8), block(.5, .3, .5, 0, 0, 0)]),
});
const circle = (x, z, r, n, a0 = 0, arc = TAU) => Array.from({ length: arc < TAU ? n + 1 : n }, (_, i) => { const a = a0 + arc * i / n; return [x + Math.cos(a) * r, z + Math.sin(a) * r]; });
// an arc of water from one point to another, h above the first
const spout = (c, a, b, h, r) => { const g = new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(...a), new THREE.Vector3((a[0] + b[0]) / 2, a[1] + h * 2, (a[2] + b[2]) / 2), new THREE.Vector3(...b)), c.lite ? 7 : 14, r, 5), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getY(i) * .3, u.getX(i) * .9); c.add(own().spray, g); };
const jet = (c, x, y, z, h, w = 1) => c.inst('jet', own().spray, x, y, z, [h * .55 * w, h, h * .55 * w]);
// water held by a stone rim along a closed plan; y: level of the water
const pool = (c, P, y, { rim = .7, lip = .32, foot = 3, m = c.m.pale } = {}) => { c.mould(m, P, y, [[rim, -foot], [rim, lip - .06], [rim - .05, lip], [.04, lip], [0, lip - .05], [0, -.8]]); c.cap(c.W.mat.water, P, y); };
const free = (c, x, z, r = .8) => [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]].every(([a, b]) => { const k = c.W.kind(...c.at(x + a, z + b)); return k && !(k & 6); });
// marble on a pedestal, looking towards ry
const statue = (c, x, z, k, ry, { h = 2.7, m = c.m.white, ped = 1.7 } = {}) => { if (!free(c, x, z)) return; const y = c.floor(x, z); c.inst('cube', c.m.pale, x, y + .12, z, [1.5, .34, 1.5], ry); c.inst('cube', c.m.pale, x, y + ped / 2, z, [1.1, ped, 1.1], ry); c.inst('cube', c.m.pale, x, y + ped, z, [1.36, .16, 1.36], ry); c.inst(k, m, x, y + ped + .08, z, h, ry); c.put(x, z, .7); };
const FIG = ['figA', 'figB', 'figC', 'figD', 'wingA'];
// chairs left about a basin, most of them turned to the water
const chairs = (c, x, z, r0, r1, n, seed) => { const r = rng(seed); for (let i = 0; i < (c.lite ? n / 3 : n); i++) { const a = r() * TAU, d = r0 + (r1 - r0) * r() ** 1.6, X = x + Math.sin(a) * d, Z = z + Math.cos(a) * d; if (!free(c, X, Z, .3)) continue; c.inst('chaise', own().chair, X, c.floor(X, Z), Z, 1, a + PI + (r() - .5) * 1.1); if (r() < .4) { const b = a + .8 / d; c.inst('chaise', own().chair, x + Math.sin(b) * d, c.floor(X, Z), z + Math.cos(b) * d, 1, b + PI + (r() - .5) * .8); } } };

// ------------------------------------------------ Trocadéro: the Warsaw fountain
function* varsovie(W, lite) {
  const c = new Chantier(W, [362.3, 350.3], [363.7, 351.7], 39.9, lite), m = c.m, o = own(), w = 12.5, z0 = -38, z1 = 47, Y = .55;
  const P = [[-w, z0], [w, z0], ...circle(0, z1, w, lite ? 10 : 20, 0, PI)]; pool(c, P, Y, { rim: 1.5, foot: 4 });
  // the lower basin that receives the overflow, on the side of the river
  { const n = lite ? 10 : 20, Q = [...circle(0, z1, 20.5, n, -.12, PI + .24), ...circle(0, z1, 14, n, -.12, PI + .24).reverse()]; pool(c, Q, -1.7, { rim: .8, foot: 2 }); for (let i = 0; i < 9; i++) { const a = PI * (i + .5) / 9; spout(c, [Math.cos(a) * 14, .3, z1 + Math.sin(a) * 14], [Math.cos(a) * 17.6, -1.7, z1 + Math.sin(a) * 17.6], .5, .09); } } yield;
  // the battery of twenty water cannons that fire towards the river
  c.box(m.lime, -w - 1.5, w + 1.5, -3, 1.5, z0 - 7, z0); c.mould(m.pale, c.rect(-w - 1.5, w + 1.5, z0 - 7, z0), 1.5, [[0, 0], [.2, .06], [.2, .3], [-.5, .34]]); c.lid(m.pale, c.rect(-w - 1.5, w + 1.5, z0 - 7, z0), 1.84);
  for (let j = 0; j < 2; j++) for (let i = 0; i < 10; i++) { const x = (i - 4.5) * 2.45, z = z0 - 1.6 - j * 2.8, a = .82; c.inst('canon', m.bronze, x, 1.9, z, [1.1, 1.7, 1.1], 0, a); const y = 1.9 + Math.cos(a) * 1.7, Z = z + Math.sin(a) * 1.7; spout(c, [x, y, Z], [x * 1.04, Y, Z + (j ? 41 : 30)], j ? 11 : 7.5, j ? .2 : .16); }
  // columns of water down both sides, lower ones between them
  for (let i = 0; i < 12; i++) { const z = -26 + i * 6.4; for (const s of [-1, 1]) { jet(c, s * 9.6, Y, z, 7 - Math.abs(i - 5.5) * .25, .8); jet(c, s * 5.2, Y, z + 3.2, 3.4); c.inst('cube', m.bronze, s * 9.6, Y + .05, z, [.3, .3, .3]); } } for (const r of [4, 8.5]) for (let i = 0; i < 9; i++) { const a = PI * i / 8; jet(c, Math.cos(a) * r, Y, z1 + Math.sin(a) * r, r > 5 ? 3 : 5); } jet(c, 0, Y, z1 + .5, 9, .7); yield;
  // the two square basins of the upper terrace
  for (const s of [-1, 1]) { const x = s * 17.7, z = -63, y = Math.max(c.floor(x, z), c.floor(x, z - 7), c.floor(x, z + 7)) + .3, Q = c.rect(x - 5.2, x + 5.2, z - 5.2, z + 5.2); pool(c, Q, y, { rim: .7, foot: 2.4 }); jet(c, x, y, z, 6); for (const [a, b] of [[-3, -3], [3, -3], [3, 3], [-3, 3]]) jet(c, x + a, y, z + b, 3); c.hedge(x - 5.4, z - 5.4, x + 5.4, z - 5.4, .7); c.hedge(x + 5.4, z - 5.4, x + 5.4, z + 5.4, .7); c.hedge(x + 5.4, z + 5.4, x - 5.4, z + 5.4, .7); c.hedge(x - 5.4, z + 5.4, x - 5.4, z - 5.4, .7);
    // gilded bronzes: the bull and deer, the horses and dog; and the stone groups of Youth and Joy
    { const X = s * 23.5, Z = -46, f = c.floor(X, Z); c.box(m.lime, X - 2.1, X + 2.1, f - 1, f + 1.5, Z - 1.2, Z + 1.2); c.box(m.pale, X - 2.3, X + 2.3, f + 1.5, f + 1.7, Z - 1.4, Z + 1.4); c.inst('horse', m.gold, X, f + 1.7, Z, [2.1, 1.9, 2.3], s > 0 ? PI : 0); c.inst(s > 0 ? 'horse' : 'figD', m.gold, X + s * .4, f + 1.7, Z + .75, s > 0 ? 1.3 : 2.1, s > 0 ? PI : 0); c.put(X, Z, 2); }
    { const X = s * 36, Z = -72, f = c.floor(X, Z); if (free(c, X, Z, 2)) { c.box(m.lime, X - 2.4, X + 2.4, f - 1, f + 1.9, Z - 1.3, Z + 1.3); c.box(m.pale, X - 2.6, X + 2.6, f + 1.9, f + 2.1, Z - 1.5, Z + 1.5); for (const e of [-1, 0, 1]) c.inst(['figD', 'figB', 'seat'][e + 1], m.white, X + e * 1.3, f + 2.1, Z, e ? 3.6 : 4.2, e * .4); c.put(X, Z, 2.2); } } }
  // clipped yews along the lawns
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const x = s * 17.2, z = -26 + i * 8.4, h = 3; if (W.kind(...c.at(x, z)) & 2) continue; c.inst('yew', o.yew, x, c.floor(x, z) - .1, z, h); c.put(x, z, .9); }
  c.hedge(-w - .8, z0, -w - .8, z1, .7); c.hedge(w + .8, z0, w + .8, z1, .7); c.hedge(-w - 1, z0 - 7, w + 1, z0 - 7, .7); for (const [x, z] of circle(0, z1, 20.8, 48, 0, PI)) c.put(x, z, .7);
  yield* c.finish(W.sceneM); return c.g;
}

// ------------------------------------------------ Tuileries; x across the garden towards Rivoli, z along the great alley towards the Louvre
const T0 = tuileries.xn(0, -1), T1 = tuileries.xn(0, 1), garden = (W, lite) => new Chantier(W, T0, T1, 32.3, lite);
function basin(c, x, z, r, h, { oct, small = 0 } = {}) { const y = c.floor(x, z) + .12, P = oct ? Array.from({ length: 8 }, (_, i) => { const a = i * PI / 4, [X, N] = [2866 + Math.cos(a) * r, 725 + Math.sin(a) * r]; return c.to(X, -N); }) : circle(x, z, r, c.lite ? 24 : 48); pool(c, P, y, { rim: .75, lip: .3, foot: 1.2 }); jet(c, x, y, z, h, .6); for (let i = 0; i < small; i++) { const a = i * TAU / small; spout(c, [x + Math.sin(a) * r * .5, y, z + Math.cos(a) * r * .5], [x + Math.sin(a) * r * .15, y, z + Math.cos(a) * r * .15], h * .3, .06); } const n = Math.ceil(r * TAU / 1.6); if (oct) P.forEach((p, i) => { const q = P[(i + 1) % 8]; c.hedge(...p, ...q, .8); }); else for (const [X, Z] of circle(x, z, r + .3, n)) c.put(X, Z, .8); }
function* west(W, lite) {
  const c = garden(W, lite), m = c.m; basin(c, 0, 0, 33.5, 11, { oct: 1, small: 8 }); chairs(c, 0, 0, 37, 46, 70, 11); for (let i = 0; i < 8; i++) { const a = (i + .5) * PI / 4 + .1; statue(c, Math.sin(a) * 50, Math.cos(a) * 50, i % 2 ? 'seat' : FIG[i / 2 | 0], a + PI, { h: i % 2 ? 3.4 : 3 }); } yield;
  // Coysevox's winged horses on the two piers of the gate, and its gilded railings
  const z = -150; for (const s of [-1, 1]) { const x = s * 9; if (c.W.kind(...c.at(x, z)) & 2) continue; const y = c.floor(x, z), P = c.rect(x - 1.5, x + 1.5, z - 2.4, z + 2.4); c.mould(m.rust, P, y - .6, [[.25, 0], [.25, 1.2], [0, 1.4], [0, 4.6], [.25, 4.8], [.35, 5.2], [-1.4, 5.3]]); c.inst('pegasus', m.white, x, y + 4.7, z + .2, 2.7, PI / 2); c.inst('figB', m.white, x, y + 6.3, z, 2.7, PI); for (const e of [-1.4, 0, 1.4]) c.put(x, z + e, 1.6);
    for (let i = 0; i < 16; i++) { const X = s * (11 + i * .42), f = c.floor(X, z); c.bar(m.iron, X, f - .1, f + 3.3, z, .025); c.tip(m.gold, X, f + 3.3, z, .22); } for (const q of [.3, 2.9]) c.box(m.iron, Math.min(s * 10.5, s * 17.4), Math.max(s * 10.5, s * 17.4), c.floor(s * 14, z) + q, c.floor(s * 14, z) + q + .06, z - .03, z + .03); c.hedge(s * 11, z, s * 17.4, z, .5); }
  yield* c.finish(W.sceneM); return c.g;
}
function* alley(W, lite) {
  const c = garden(W, lite); for (let i = 0; i < 8; i++) for (const s of [-1, 1]) for (const d of [12, 14, 10, 16]) { const z = 64 + i * 34; if (!free(c, s * d, z, .9)) continue; statue(c, s * d, z, FIG[(i * 2 + (s > 0 ? 1 : 0)) % 4], -s * PI / 2); break; }
  const r = rng(5); for (let i = 0; i < (lite ? 20 : 70); i++) { const s = r() < .5 ? -1 : 1, x = s * (20 + r() * 60), z = 40 + r() * 200; if (free(c, x, z, .5)) c.inst('chaise', own().chair, x, c.floor(x, z), z, 1, r() * TAU); } yield;
  // the exedras: a half circle of marble seats behind a long basin
  for (const [X, N] of [[3113.1, 563.9], [3145.2, 631.1]]) { const [x, z] = c.to(X, -N), y = c.floor(x, z); jet(c, x, y + .2, z, 4); { const R = 6.2, Z = z - 10.5, n = 14; for (let i = 0; i < n; i++) { const a = PI + (i + .5) * PI / n - PI / 2, X = x + Math.sin(a) * R, zz = Z + Math.cos(a) * R; c.inst('cube', c.m.white, X, y + .55, zz, [1.45, 1.1, .3], a); c.inst('cube', c.m.white, X - Math.sin(a) * .4, y + .25, zz - Math.cos(a) * .4, [1.3, .5, .55], a); c.put(X, zz, .7); } statue(c, x, Z + 1.5, 'figD', 0, { h: 2.2, ped: 1.2 }); } for (const s of [-1, 1]) statue(c, x + s * 9.5, z - 6, s > 0 ? 'figC' : 'figD', PI, { h: 2.4, ped: 1.4 }); }
  yield* c.finish(W.sceneM); return c.g;
}
function* east(W, lite) {
  const c = garden(W, lite), at = (X, N) => c.to(X, -N), [x, z] = at(3244, 541.9); basin(c, x, z, 19.6, 13, { small: 10 }); chairs(c, x, z, 23, 31, 90, 23); for (let i = 0; i < 12; i++) { const a = (i + .5) * TAU / 12; statue(c, x + Math.sin(a) * 34, z + Math.cos(a) * 34, FIG[i % 4], a + PI, { h: 2.9 }); } yield;
  for (const [X, N, k] of [[3337.1, 568.3, 31], [3279.8, 449.3, 47]]) { const [u, v] = at(X, N); basin(c, u, v, 11.6, 7, { small: 6 }); chairs(c, u, v, 14.5, 19, 40, k); for (let i = 0; i < 4; i++) { const a = (i + .5) * PI / 2; statue(c, u + Math.sin(a) * 19, v + Math.cos(a) * 19, i % 2 ? 'seat' : 'figB', a + PI); } }
  yield* c.finish(W.sceneM); return c.g;
}

// ------------------------------------------------ parc Monceau
function* monceau(W, lite) {
  const at = (x, n) => W.H(x, -n);
  { // Ledoux's rotunda: a ring of Doric columns about a round house, under a leaded dome
    const c = new Chantier(W, [1763, 2475], [1765, 2475], at(1764, 2462) + .15, lite), m = c.m, n = lite ? 28 : 48, H = 6.4; c.lathe(m.grey, [[8, -1.5], [8, .2], [7.6, .22], [7.6, .45], [0, .46]], 0, 0, 0, n); for (let i = 0; i < 16; i++) { const a = (i + .5) * TAU / 16; c.column(Math.sin(a) * 6.7, .45, Math.cos(a) * 6.7, H, .46, { o: 'dor', shaft: 'drum', ry: a }); }
    c.lathe(m.lime, [[4.7, .4], [4.7, H + .5]], 0, 0, 0, n); const e = H + .45; c.lathe(m.pale, [[6.1, e], [7.2, e], [7.2, e + .5], [7.3, e + .55], [7.2, e + .6], [7.2, e + 1.1], [7.45, e + 1.2], [7.95, e + 1.4], [7.95, e + 1.65], [7.6, e + 1.75], [5.4, e + 2.1]], 0, 0, 0, n); for (let i = 0; i < 40; i++) { const a = i * TAU / 40; c.inst('mod', m.pale, Math.sin(a) * 7.2, e + 1.1, Math.cos(a) * 7.2, [.4, .26, .6], a); }
    c.lathe(m.lime, [[5.3, e + 1.8], [5.3, e + 4.2]], 0, 0, 0, n); c.lathe(m.pale, [[5.3, e + 4], [5.6, e + 4.15], [5.75, e + 4.5], [5.1, e + 4.6]], 0, 0, 0, n); for (let i = 0; i < 8; i++) { const a = i * TAU / 8, S = Math.sin(a), K = Math.cos(a); c.open(S * 5.3, e + 2.4, K * 5.3, .9, 1.1, a, { head: 0, d: .12, sash: 0 }); c.open(S * 4.7, i % 4 ? 2 : .5, K * 4.7, 1.2, i % 4 ? 2.2 : 3.6, a, { head: 0, d: .15, g: i % 4 ? m.glass : m.door, sash: 0 }); }
    c.dome(m.lead, 0, e + 4.5, 0, 5.15, 3.3, { n: 16, w: .06, seg: n }); c.lathe(m.lead, [[.7, e + 7.6], [.7, e + 8.1], [.25, e + 8.3], [.12, e + 9.6], [.02, e + 10.6]], 0, 0, 0, 10); for (const [x, z] of circle(0, 0, 7.4, 36)) c.put(x, z, .8); yield* c.finish(W.sceneM); }
  { // the Naumachia: a ruined Corinthian colonnade about the end of the oval pond
    const c = new Chantier(W, [1889, 2464], [1891, 2464], at(1890, 2462) + .1, lite), m = c.m, K = new THREE.CatmullRomCurve3([[1868, 2466.4], [1876, 2471.4], [1885, 2475.6], [1893, 2476.3], [1900, 2473.6], [1904.6, 2467.6], [1904.8, 2461.4], [1901, 2455.4], [1894.5, 2450.6]].map(([x, n]) => { const [a, b] = c.to(x, -n); return new THREE.Vector3(a, 0, b); })), n = 24, Q = K.getSpacedPoints(n), h = 5.4;
    const F = Q.map(q => c.floor(q.x, q.z)), y0 = Math.max(...F); Q.forEach((q, i) => { const broken = i > 15 && i < 19; c.inst('cube', m.grey, q.x, y0 - .7, q.z, [1.15, 1.7, 1.15], Math.atan2(q.x, q.z)); if (broken) { c.inst('base', m.pale, q.x, y0 + .15, q.z, .36); c.inst('shaft', m.pale, q.x, y0 + .5, q.z, [.36, [2.4, 1.2, 3.1][i - 16], .36]); } else c.column(q.x, y0 + .15, q.z, h, .36, { cap: m.carve, m: m.pale }); c.put(q.x, q.z, .6); });
    // the entablature that still stands: two lengths, seen from both sides
    for (const [a, b] of [[0, 15], [19, n]]) { const L = Q.slice(a, b + 1), off = d => L.map((q, i) => { const p = L[Math.max(0, i - 1)], r = L[Math.min(L.length - 1, i + 1)], l = Math.hypot(r.x - p.x, r.z - p.z); return [q.x + (r.z - p.z) / l * d, q.z - (r.x - p.x) / l * d]; }), y = y0 + .15 + h; const R = off(-.36), S = off(.36); c.entab(S, y, 1.1, { closed: false, mods: 0, dent: 0, out: .3 }); c.entab(R.slice().reverse(), y, 1.1, { closed: false, mods: 0, dent: 0, out: .3 }); for (const e of [0, L.length - 1]) { const q = L[e], p = L[e ? e - 1 : 1]; c.inst('cube', m.lime, q.x, y + .55, q.z, [.72, 1.08, .1], Math.atan2(p.x - q.x, p.z - q.z)); } }
    { const y = c.floor(-8, 2); c.inst('cube', m.grey, -8, y + .1, 2, [1.4, 1.2, 1.4]); c.inst('urn', m.grey, -8, y + .7, 2, 1.2); } yield* c.finish(W.sceneM); }
  { // the little pyramid, its courses left rough
    const c = new Chantier(W, [1861, 2356.6], [1863, 2355.4], at(1862, 2356) + .1, lite), m = c.m, n = lite ? 16 : 34, H = 7.6, r = rng(3); for (let i = 0; i < n; i++) { const w = 3.3 * (1 - i / n) + .1 + r() * .05; c.box(m.dark, -w, w, i ? H * i / n : -1.2, H * (i + 1) / n, -w, w); } c.box(m.grey, -1.35, -.6, -1, 2.3, 2, 3.8); c.box(m.grey, .6, 1.35, -1, 2.3, 2, 3.8); c.box(m.grey, -1.6, 1.6, 2.2, 2.75, 2, 4); c.box(m.hollow, -.6, .6, -.5, 2.2, 2.4, 3.2); for (const s of [-1, 1]) c.put(s * 1.6, 0, 2), c.put(0, s * 1.6, 2); yield* c.finish(W.sceneM); }
  { // the stone bridge over the stream
    const c = new Chantier(W, [1833.6, 2423], [1838.8, 2407], at(1836, 2415) + .1, lite), m = c.m, L = 7.4, N = 12, up = x => .55 + .5 * Math.cos(x / L * PI / 2); for (const s of [-1, 1]) { const P = [[-L, -1.6], [L, -1.6]]; for (let i = N; i >= 0; i--) { const x = -L + 2 * L * i / N; P.push([x, up(x)]); } const z = s * 1.75; c.ext(m.lime, P, z - .16, z + .16, [[...circle(0, -1.5, 2.6, 12, .001, PI - .002)]]); for (let i = 0; i < N; i++) { const x = -L + 2 * L * (i + .5) / N, d = Math.atan2(up(x + .3) - up(x - .3), .6); c.inst('cube', m.pale, x, up(x) + .06, z, [2 * L / N + .05, .16, .46], 0, 0, d); } for (const e of [-1, 1]) { c.inst('cube', m.pale, e * L, .3, z, [.6, 1.5, .6]); c.inst('urn', m.pale, e * L, 1.05, z, .8); } c.hedge(-L, z, L, z, .5); } yield* c.finish(W.sceneM); }
  return null;
}

// ------------------------------------------------ gardens of the Champs-Élysées: Hittorff's fountains
const HIT = [[2417.1, 1039.8, 2.8, 'figD'], [2489.9, 1105.8, 2.7, 'figB'], [2181.5, 1154.4, 3, 'figC'], [2232.4, 1195.8, 8.1, 'figB'], [2046.8, 1219, 2.8, 'figA'], [2096.9, 1002.6, 3.7, 'figD']];
function* hittorff(W, lite) {
  for (const [x, n, r, k] of HIT) { const c = new Chantier(W, [x - 1, n], [x + 1, n], W.H(x, -n) + .1, lite), m = c.m, R = Math.max(r + 1.1, 4), s = lite ? 20 : 36; c.lathe(m.pale, [[R + .15, -.5], [R + .15, .1], [R, .2], [R, .62], [R + .12, .68], [R + .12, .82], [R - .3, .84], [R - .3, .2]], 0, 0, 0, s); c.lathe(W.mat.water, [[.01, .62], [R - .28, .62]], 0, 0, 0, s);
    c.lathe(m.bronze, [[.95, .3], [.95, .8], [.55, 1], [.42, 1.6], [.6, 1.9], [1.5, 2.25], [1.85, 2.55], [1.8, 2.7], [.4, 2.6], [.36, 2.9], [0, 2.95]], 0, 0, 0, s); for (let i = 0; i < 8; i++) { const a = i * TAU / 8, S = Math.sin(a), K = Math.cos(a); c.inst('mask', m.gold, S * 1.72, 2.25, K * 1.72, .3, a); spout(c, [S * 1.85, 2.4, K * 1.85], [S * 2.9, .62, K * 2.9], .25, .05); } for (let i = 0; i < 4; i++) c.inst('figD', m.bronze, Math.sin(i * PI / 2) * .5, .85, Math.cos(i * PI / 2) * .5, 1.3, i * PI / 2); c.inst(k, m.bronze, 0, 2.9, 0, 1.9, .6); for (const [a, b] of circle(0, 0, R, 20)) c.put(a, b, .7); yield* c.finish(W.sceneM); }
  return null;
}

// ------------------------------------------------ parc André-Citroën: the two great glasshouses, the dancing jets between them, the captive balloon
function* citroen(W, lite) {
  for (const [x, n] of [[-573.4, -1953.1], [-604, -2008]]) { const c = new Chantier(W, [x + .868, n - .496], [x - .868, n + .496], W.H(x + 16 * .496, -(n + 16 * .868)) + .1, lite), m = c.m, w = 20.6, d = 7.9, H = 15; c.box(m.grey, -w - 2, w + 2, -2.5, .5, -d - 2, d + 2); c.box(m.pane, -w, w, .5, H, -d, d);
    for (let i = 0; i <= 14; i++) for (const s of [-1, 1]) c.box(m.iron, -w + i * w / 7 - .035, -w + i * w / 7 + .035, .5, H, s * d - .06, s * d + .06); for (let i = 0; i <= 5; i++) for (const s of [-1, 1]) c.box(m.iron, s * w - .06, s * w + .06, .5, H, -d + i * d / 2.5 - .035, -d + i * d / 2.5 + .035); for (let y = .5; y <= H + .1; y += 2.9) { for (const s of [-1, 1]) { c.box(m.iron, -w, w, y - .05, y + .05, s * d - .07, s * d + .07); c.box(m.iron, s * w - .07, s * w + .07, y - .05, y + .05, -d, d); } }
    for (let i = 0; i <= 7; i++) c.box(m.iron, -w + i * w / 3.5 - .06, -w + i * w / 3.5 + .06, H - .5, H, -d, d); for (const a of [-1, -.36, .36, 1]) for (const s of [-1, 1]) { const X = a * (w - 1.2); c.lathe(own().teak, [[.55, .4], [.55, H + .3], [.7, H + .5], [0, H + .55]], X, 0, s * (d + 1.1), 12); } for (let i = 0; i < 12; i++) c.inst('yew', own().yew, -w + 3 + (i % 6) * 7, .5, i > 5 ? 3.4 : -3.4, [4.5, 5 + i * 5 % 4, 4.5]); yield* c.finish(W.sceneM); }
  { const x = -603.8, n = -1971.2, c = new Chantier(W, [x - .868, n + .496], [x + .868, n - .496], W.H(x, -n) + .16, lite); for (let i = 0; i < 12; i++) for (let j = 0; j < 7; j++) { const X = (i - 5.5) * 2.1, Z = (j - 3) * 1.9; jet(c, X, c.floor(X, Z) - .1, Z, 1.4 + 1.1 * Math.sin(i * .9) * Math.cos(j * .8), .6); } yield* c.finish(W.sceneM); }
  { const x = -703, n = -1893, c = new Chantier(W, [x - 1, n], [x + 1, n], W.H(x, -n) + .1, lite), m = c.m, Y = 34, R = 11.2, P = []; for (let i = 0; i <= 20; i++) { const a = -PI / 2 + PI * i / 20; P.push([Math.max(.01, Math.cos(a) * R * (a < 0 ? 1 - .12 * Math.sin(-a) : 1)), Y + Math.sin(a) * R * (a < 0 ? 1.12 : 1)]); } c.lathe(m.blanc, P, 0, 0, 0, lite ? 20 : 40); for (let i = 0; i < 12; i++) { const a = i * TAU / 12; c.tube(m.iron, [[Math.sin(a) * R * .98, Y - 2, Math.cos(a) * R * .98], [Math.sin(a) * R * .62, Y - 11, Math.cos(a) * R * .62], [Math.sin(a) * 2.9, Y - 19.5, Math.cos(a) * 2.9]], .035, 6); }
    c.lathe(m.iron, [[1.9, Y - 21], [3.1, Y - 21], [3.1, Y - 19.9], [3.02, Y - 19.9], [3.02, Y - 20.85], [1.95, Y - 20.85], [1.95, Y - 19.9], [1.9, Y - 19.9], [1.9, Y - 21]], 0, 0, 0, 24); c.bar(m.iron, 0, 0, Y - 21, 0, .05); for (let i = 0; i < 4; i++) { const a = i * PI / 2; c.tube(m.iron, [[0, Y - 21 + .4, 0], [Math.sin(a) * 2, Y - 20.9, Math.cos(a) * 2]], .04, 1); } c.lathe(m.grey, [[7.5, -.5], [7.5, .25], [0, .27]], 0, 0, 0, 32); yield* c.finish(W.sceneM); }
  return null;
}
const [WX, WN] = tuileries.xn(-40, 0), [AX, AN] = tuileries.xn(190, 0);
export const MORE = [
  { x: 363, n: 351, f: varsovie, name: 'Jardins du Trocadéro', at: [430, 283], e: 90 },
  { x: WX, n: WN, f: west, e: 110, r: 60 }, { x: AX, n: AN, f: alley, e: 130, r: 100 }, { x: 3270, n: 520, f: east, name: 'Jardin des Tuileries', at: [2722, 770], e: 110, r: 60 },
  { x: 1830, n: 2430, f: monceau, name: 'Parc Monceau', at: [1764, 2497], e: 110, r: 60 }, { x: 2270, n: 1120, f: hittorff, e: 240, r: 150 },
  { x: -640, n: -1950, f: citroen, name: 'Parc André-Citroën', at: [-575, -2040], e: 90, r: 60 },
];
