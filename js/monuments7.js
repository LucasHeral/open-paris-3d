// The north: Sacré-Cœur, gare du Nord and gare de l'Est, portes Saint-Denis and Saint-Martin, la Villette (Géode, Grande Halle), temple de la Sibylle.
// Places, sizes and headings come from the footprints of the city plan (OpenStreetMap); the ground is that of the map (IGN).
import * as THREE from 'three';
import { Chantier, inscription, pieces, stone, rng, limb } from './monkit.js';
const PI = Math.PI, TAU = PI * 2, V2 = THREE.Vector2;

let OWN = null; const own = () => OWN ||= {
  white: stone('m7-white', 0xd3cfc0, { joint: [.55, 1.3, .3], glow: .4, dirt: .55 }), trim: stone('m7-trim', 0xdbd7ca, { glow: .4, dirt: .45 }),
  scale: stone('m7-scale', 0xcdc9bb, { joint: [.42, .7, .4], rough: .75, glow: .4, dirt: .55 }),
  glazing: stone('m7-glazing', 0x4a6272, { rough: .1, metal: .55, glow: .12, dirt: .3 }), frame: stone('m7-frame', 0x8f9a98, { rough: .5, metal: .4, glow: .15, dirt: .2 }),
  cream: stone('m7-cream', 0xcfc3a4, { joint: [.55, 1.4], dirt: .7 }), rough: stone('m7-rough', 0xbfae8a, { joint: [.5, 1.1, .6] }),
  zinc: stone('m7-zinc', 0x8d979c, { rough: .45, metal: .5, glow: .1, dirt: .4 }), castiron: stone('m7-castiron', 0x5d4c3f, { rough: .5, metal: .45, glow: .2, dirt: .3 }),
  patina: stone('m7-patina', 0x6f9c87, { rough: .5, metal: .3, glow: .3 }), rock: stone('m7-rock', 0x8a8271, { dirt: 1, rough: 1 }),
  pool: new THREE.MeshStandardMaterial({ color: 0x3d5560, roughness: .06, metalness: .7 }),
  mirror: new THREE.MeshStandardMaterial({ color: 0xe6edf4, roughness: .07, metalness: 1, envMapIntensity: 1.6, vertexColors: true, flatShading: true }),
};
pieces({
  // a pinnacle one high and one wide: little octagonal shaft under its pointed cap
  m7pin: () => new THREE.LatheGeometry([[.42, 0], [.42, .08], [.3, .1], [.3, .42], [.42, .46], [.4, .52], [.3, .6], [.16, .8], [.04, .94], [.07, .97], [0, 1]].map(p => new V2(...p)), 8),
  // a cast iron post: radius one, one high
  m7post: () => new THREE.CylinderGeometry(.8, 1, 1, 7).translate(0, .5, 0),
});

// ------------------------------------------------ helpers
// a wall of thickness z0..z1 pierced by round-headed openings [x, half width, sill, springing]
const wall = (c, m, x0, x1, y0, y1, z0, z1, A = []) => c.ext(m, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], z0, z1, A.map(([x, r, s, sp]) => c.arch(x, r, s, sp)));
// glazing of such an opening at depth z: pane, moulded ring, glazing bars
const glaze = (c, x, r, y0, ys, z, { m = c.m.pale, w = .4, bars = 3, g = own().glazing, iron = own().frame } = {}) => {
  c.add(g, c.metric(new THREE.ShapeGeometry(new THREE.Shape(c.arch(x, r, y0, ys).map(p => new V2(...p)))).translate(0, 0, z)));
  c.ring(m, x, ys, r, w, z - .1, z + .75);
  for (let i = 1; i < bars; i++) { const u = x - r + 2 * r * i / bars; c.box(iron, u - .06, u + .06, y0, ys + Math.sqrt(Math.max(0, r * r - (u - x) ** 2)), z + .02, z + .1); }
  for (let y = y0 + 2.2; y < ys; y += 2.6) c.box(iron, x - r, x + r, y - .05, y + .05, z + .02, z + .09);
  c.box(iron, x - r, x + r, ys - .09, ys + .09, z + .02, z + .12);
  if (r > 3) { for (let i = 1; i < 8; i++) { const a = i * PI / 8; c.add(iron, limb([x, ys, z + .06], [x + Math.cos(a) * r, ys + Math.sin(a) * r, z + .06], .05, .05, 4)); } c.ring(iron, x, ys, r * .5, .12, z + .02, z + .12); }
};
// a half or whole drum of wall, with its cornice; returns the angles of its bays
const round = (c, m, x, z, r, y0, y1, { a0 = 0, a1 = TAU, seg = 24, corn = c.m.pale } = {}) => {
  const n = Math.max(6, Math.round(seg * (a1 - a0) / TAU)), shell = (mm, q, ya, yb) => c.add(mm, c.metric(new THREE.CylinderGeometry(q, q, yb - ya, n, 1, true, a0, a1 - a0).translate(x, (ya + yb) / 2, z)));
  shell(m, r, y0, y1); shell(corn, r + .45, y1 - .7, y1 + .1); c.lathe(corn, [[r, y1 - .7], [r + .45, y1 - .7]], x, 0, z, n); c.lathe(corn, [[r + .45, y1 + .1], [0, y1 + .1]], x, 0, z, n);
};
// a tall pointed dome with its ribs, from radius r at y, h high
const ogive = (c, m, x, y, z, r, h, ribs, rib, w) => {
  const P = []; for (let i = 0; i <= 14; i++) { const t = i / 14 * .93; P.push([r * Math.pow(Math.cos(t * PI / 2), .72), h * Math.sin(t * PI / 2) / Math.sin(.93 * PI / 2)]); }
  c.lathe(m, P, x, y, z, ribs * 3);
  for (let i = 0; i < ribs; i++) { const a = i * TAU / ribs; c.tube(rib, P.map(([q, v]) => [x + Math.sin(a) * (q + w * .4), y + v, z + Math.cos(a) * (q + w * .4)]), w, 14); }
  return P[P.length - 1][0];
};
// the lantern that crowns a dome: ring of colonnettes, little pointed cap, cross
const lantern = (c, m, x, y, z, r, h) => {
  c.lathe(m, [[r * 1.35, 0], [r * 1.35, h * .12], [r, h * .14], [0, h * .14]], x, y, z, 16);
  c.lathe(c.m.hollow, [[r * .55, h * .14], [r * .55, h * .55]], x, y, z, 10);
  for (let i = 0; i < 8; i++) { const a = i * TAU / 8; c.inst('drum', m, x + Math.sin(a) * r * .9, y + h * .12, z + Math.cos(a) * r * .9, [r * .14, h * .42, r * .14]); }
  c.lathe(m, [[r * 1.15, h * .52], [r * 1.15, h * .6], [r * .9, h * .62], [r * .82, h * .72], [r * .6, h * .84], [r * .3, h * .93], [.08, h], [0, h]], x, y, z, 16);
  c.box(c.m.pale, x - .12, x + .12, y + h - .1, y + h + h * .2, z - .12, z + .12); c.box(c.m.pale, x - h * .07, x + h * .07, y + h * 1.09, y + h * 1.09 + .22, z - .11, z + .11);
};
// a horseman of bronze on his block: head towards the angle ry from +z
const rider = (c, m, x, y, z, s, ry, man) => {
  c.inst('horse', m, x, y, z, s, ry - PI / 2); c.inst('figA', m, x, y + s * .82, z, [s * .95, s * .95, s * .95], ry);
  c.inst(man, m, x, y + s * .9, z, [s * .9, s * .92, s * .9], ry);
  for (const e of [-1, 1]) c.add(m, limb([x + Math.cos(ry) * e * s * .12, y + s * 1.05, z - Math.sin(ry) * e * s * .12], [x + Math.cos(ry) * e * s * .3, y + s * .5, z - Math.sin(ry) * e * s * .3], s * .07, s * .04, 5));
};

// ------------------------------------------------ Sacré-Cœur: front to the south, x east, z south; the dome 25 m behind the porch
function* sacre(W, lite) {
  const o = own(), a = [4232.3, 3161.2], b = [4272.0, 3164.5], c0 = new Chantier(W, a, b, 0, lite);
  const g = Math.max(...[-8, 0, 8].map(x => W.H(...c0.at(x, 11)))) + .8;
  const c = new Chantier(W, a, b, g, lite), m = c.m, S = o.white, T = o.trim, y0 = -14, seg = lite ? 20 : 32;
  const win = (x, y, z, w, h, ry, hood = 0) => c.open(x, y, z, w, h, ry, { m: T, d: .35, sash: 0, hood });
  // a cornice and a little arcaded frieze round a block
  const crown = (x0, x1, z0, z1, y) => { c.mould(T, c.rect(x0, x1, z0, z1), y - .9, [[0, 0], [.2, .15], [.2, .45], [.55, .65], [.55, 1], [0, 1.1]]); c.along(c.rect(x0, x1, z0, z1), lite ? 2.2 : 1.4, (x, z, r) => c.inst('cube', T, x + Math.sin(r) * .08, y - 1.25, z + Math.cos(r) * .08, [.4, .7, .4], r)); c.lid(S, c.rect(x0, x1, z0, z1), y + .08); };
  const body = (x0, x1, z0, z1, H) => { c.box(S, x0, x1, y0, H, z0, z1); crown(x0, x1, z0, z1, H); };
  // the narthex behind the front, the transept, the choir
  body(-20, 20, -15, -1, 22); body(-23, 23, -38, -15, 24); body(-18, 18, -55, -38, 21); yield;
  for (const s of [-1, 1]) {
    round(c, S, s * 23, -26, 8, y0, 21, { a0: s > 0 ? 0 : PI, a1: s > 0 ? PI : TAU, seg });
    for (let i = 0; i < 5; i++) { const q = s * (PI / 2 + (i - 2) * .5); win(s * 23 + Math.sin(q) * 8, 11, -26 + Math.cos(q) * 8, 1.5, 5, q); win(s * 23 + Math.sin(q) * 8, 3, -26 + Math.cos(q) * 8, 1, 3, q); }
    for (const z of [-8, -46]) for (const e of [-3, 3]) { const x = s * (z == -8 ? 20 : 18); win(x, 10, z + e, 2, 6, s * PI / 2, 1); win(x, 2, z + e, 1.4, 4, s * PI / 2); }
  }
  // the apse and its chapels
  round(c, S, 0, -55, 17, y0, 21, { a0: PI / 2, a1: PI * 1.5, seg });
  for (let i = 0; i < 5; i++) { const q = PI + (i - 2) * .55, x = Math.sin(q) * 17, z = -55 + Math.cos(q) * 17; round(c, S, x, z, 4.6, y0, 12, { a0: q - PI / 2, a1: q + PI / 2, seg }); c.lathe(o.scale, [[4.9, 12], [3.2, 14.2], [.1, 15.6]], x, 0, z, 16); for (const e of [-.7, 0, .7]) win(x + Math.sin(q + e) * 4.6, 4, z + Math.cos(q + e) * 4.6, .9, 4.5, q + e); }
  for (let i = 0; i < 9; i++) { const q = PI + (i - 4) * .33; win(Math.sin(q) * 17, 15, -55 + Math.cos(q) * 17, 1.3, 3.6, q); } yield;
  // the high vessel above, with its clerestory and roof
  c.box(S, -10.5, 10.5, 20, 34, -55, -8); crown(-10.5, 10.5, -55, -8, 34); round(c, S, 0, -55, 10.5, 20, 34, { a0: PI / 2, a1: PI * 1.5, seg }); c.lathe(o.scale, [[10.9, 34], [7, 37.5], [.1, 40]], 0, 0, -55, seg);
  c.ext(o.scale, [[-10.5, 34], [10.5, 34], [0, 40]], -55, -8.6);
  for (const s of [-1, 1]) for (const z of [-50, -45, -12]) win(s * 10.5, 25, z, 1.8, 6, s * PI / 2);
  for (let i = 0; i < 7; i++) { const q = PI + (i - 3) * .42; win(Math.sin(q) * 10.5, 25, -55 + Math.cos(q) * 10.5, 1.4, 5.5, q); }
  c.inst('wingA', o.patina, 0, 40, -65, 6, PI); yield;
  // the great central dome: square base, drum of arcades, pointed dome, lantern, 83 m over the parvis
  const Z = -26.5; c.box(S, -12.5, 12.5, 23, 41, Z - 12.5, Z + 12.5); crown(-12.5, 12.5, Z - 12.5, Z + 12.5, 41);
  for (let f = 0; f < 4; f++) { const ry = f * PI / 2, s = Math.sin(ry), k = Math.cos(ry); for (const u of [-5.5, 0, 5.5]) win(u * k + 12.5 * s, 29, Z - u * s + 12.5 * k, 3, u ? 7 : 9, ry); }
  round(c, S, 0, Z, 10.4, 41, 55, { seg });
  for (let i = 0; i < 16; i++) { const q = i * TAU / 16; win(Math.sin(q) * 10.4, 43.5, Z + Math.cos(q) * 10.4, 2.1, 8.2, q); const p = q + TAU / 32, x = Math.sin(p) * 11.2, z = Z + Math.cos(p) * 11.2; c.column(x, 42.5, z, 10, .5, { m: T, cap: T, ry: p, shaft: 'drum' }); c.inst('m7pin', T, x, 55.2, z, [.9, 2.6, .9]); }
  c.lathe(T, [[10.4, 41.2], [11.8, 41.5], [11.8, 42.5], [10.4, 42.5]], 0, 0, Z, seg); c.lathe(T, [[10.4, 53], [11.7, 53.6], [11.9, 55], [10.3, 55.4], [10.2, 56.4], [9.6, 56.6]], 0, 0, Z, seg);
  { const top = ogive(c, o.scale, 0, 56.4, Z, 10, 18.6, lite ? 12 : 16, T, .22); lantern(c, T, 0, 74.8, Z, top * .95, 9); } yield;
  // the four turrets about it, and their lesser domes
  for (const x of [-15.5, 15.5]) for (const z of [-8.5, -44]) {
    round(c, S, x, z, 5, 20, 31.5, { seg }); for (let i = 0; i < 8; i++) { const q = i * TAU / 8 + PI / 8; win(x + Math.sin(q) * 5, 23.5, z + Math.cos(q) * 5, 1.3, 5.4, q); c.inst('drum', T, x + Math.sin(q + PI / 8) * 5.15, 22.6, z + Math.cos(q + PI / 8) * 5.15, [.3, 7.6, .3]); }
    const top = ogive(c, o.scale, x, 31.6, z, 5, 10.4, 8, T, .16); lantern(c, T, x, 41.8, z, Math.max(1.4, top), 5.2);
  }
  yield;
  // the front: the tall gable of the Christ, its loggia and great window, between two bays
  wall(c, S, -9, 9, y0, 34, -2, .6, [[0, 3.8, 18.5, 26]]); glaze(c, 0, 3.8, 18.5, 26, -.9, { m: T, w: .7 });
  c.ext(S, [[-9, 34], [9, 34], [0, 44]], -2, .6); for (const s of [-1, 1]) c.add(T, limb([s * 9.3, 34, .5], [0, 44.3, .5], .45, .45, 4)); c.box(T, -9.3, 9.3, 33.3, 34.1, -2.2, 1.1);
  c.box(c.m.shade, -1.5, 1.5, 34.6, 39.4, .55, .66); c.ring(T, 0, 39.4, 1.5, .4, .4, 1.2); c.inst('figB', T, 0, 34.7, 1, 4.8); c.box(T, -2, 2, 34.1, 34.7, .4, 1.6);
  c.box(T, -.2, .2, 44.2, 46.6, -.1, .3); c.box(T, -.8, .8, 45.4, 45.8, -.1, .3);
  for (let i = -3; i <= 3; i++) win(i * 2.3, 30.8, .6, 1.1, 2.1, 0);
  for (const s of [-1, 1]) {
    for (const u of [11.8, 16.6]) { win(s * u, 8, -1, 2.4, 6.5, 0, 1); win(s * u, 17, -1, 1.8, 3.8, 0); }
    c.pilaster(s * 9.6, 0, .2, 33, 1.4, .6, T); c.pilaster(s * 20, 0, -1, 21, 1.3, .5, T);
    c.inst('m7pin', T, s * 9.6, 33, .3, [1.6, 5, 1.6]); c.inst('m7pin', T, s * 20, 22, -1.3, [1.3, 3.6, 1.3]);
  }
  yield;
  // the porch: three arches, the terrace and the two horsemen, Saint Louis and Joan of Arc
  wall(c, S, -11.5, 11.5, 0, 14.6, 7.4, 9, [[0, 3, 0.01, 8.2], [-7.6, 2.3, .01, 7.2], [7.6, 2.3, .01, 7.2]]);
  for (const [x, r, s] of [[0, 3, 8.2], [-7.6, 2.3, 7.2], [7.6, 2.3, 7.2]]) { c.ring(T, x, s, r, .55, 8.9, 9.4); for (const e of [-1, 1]) { c.column(x + e * (r - .28), 0, 8.6, s, .3, { m: T, cap: m.carve }); } c.box(m.door, x - r * .6, x + r * .6, 0, s - 1, -1, -.9); c.ring(T, x, s - 1, r * .6, .35, -1, -.5); }
  for (const s of [-1, 1]) { wall(c, S, s > 0 ? 9.9 : -11.5, s > 0 ? 11.5 : -9.9, 0, 14.6, -1, 7.4); c.column(s * 4.1, 0, 9.35, 12.4, .42, { m: T, cap: T }); c.column(s * 10.9, 0, 9.35, 12.4, .42, { m: T, cap: T }); }
  c.box(S, -11.5, 11.5, 11.8, 14.6, -1, 7.4); c.box(c.m.shade, -9.9, 9.9, 11.6, 11.8, -1, 7.4); c.box(m.hollow, -9.9, 9.9, 0, 11.6, -1.2, -1.05);
  c.mould(T, c.rect(-11.5, 11.5, -1, 9), 13.7, [[0, 0], [.3, .2], [.6, .5], [.6, .9], [0, 1.05]]); c.lid(T, c.rect(-11.5, 11.5, -1, 9), 14.75);
  c.pediment(4.2, 14.7, 2.6, 9.1, { d: .45, mods: 0, m: T, back: S });
  c.rail([[-11.3, 1], [-11.3, 8.8], [-4.6, 8.8]], 14.75, { closed: false, h: 1.1, m: T, d: lite ? .7 : .4 }); c.rail([[4.6, 8.8], [11.3, 8.8], [11.3, 1]], 14.75, { closed: false, h: 1.1, m: T, d: lite ? .7 : .4 });
  for (const [x, man] of [[-7.8, 'figB'], [7.8, 'figC']]) { c.box(T, x - 1.2, x + 1.2, 14.7, 17, 4, 8.2); c.box(T, x - 1.45, x + 1.45, 17, 17.35, 3.8, 8.4); rider(c, o.patina, x, 17.3, 6, 2.9, 0, man); }
  yield;
  // the flight of steps down to the parvis, with its walls
  { const z1 = 9, z0 = 19, yb = Math.min(0, c.floor(0, z0)); c.box(S, -11.5, 11.5, y0, 0, -1, z1); c.steps(m.grey, -10, 10, z0, z1, yb, 0, .18); for (const s of [-1, 1]) { c.box(S, s * 10 - (s < 0 ? 2 : 0), s * 10 + (s > 0 ? 2 : 0), y0, .9, z1 - .2, z0 - 1); } }
  // the campanile of the Savoyarde, behind the apse: square shaft, belfry, pointed cap
  { const x = .4, z = -80, P = c.rect(x - 6, x + 6, z - 6, z + 6); c.box(S, x - 6, x + 6, y0, 42, z - 6, z + 6); c.box(S, x - 3, x + 3, y0, 19, z + 5, z + 9);
    for (const y of [20, 30, 41]) c.mould(T, P, y, [[0, 0], [.45, .4], [.45, .8], [0, 1]]);
    for (let f = 0; f < 4; f++) { const ry = f * PI / 2, s = Math.sin(ry), k = Math.cos(ry); for (const [u, y, w, h] of [[-2.2, 32, 1.6, 7], [2.2, 32, 1.6, 7], [0, 22.5, 1.6, 6], [0, 9, 1.4, 5]]) win(x + u * k + 6 * s, y, z - u * s + 6 * k, w, h, ry); }
    round(c, S, x, z, 4.6, 42, 45.5, { seg: 8 }); c.lathe(m.hollow, [[2.6, 45.5], [2.6, 58]], x, 0, z, 8);
    for (let i = 0; i < 8; i++) { const q = i * TAU / 8 + PI / 8; c.column(x + Math.sin(q) * 4.3, 45.5, z + Math.cos(q) * 4.3, 11, .55, { m: T, cap: T, shaft: 'drum' }); const e = q + PI / 8; c.inst('archF', T, x + Math.sin(e) * 4, 52.4, z + Math.cos(e) * 4, [2.5, 2, .6], e); }
    round(c, S, x, z, 4.8, 56.5, 60, { seg: 8 }); for (let i = 0; i < 4; i++) { const q = i * PI / 2 + PI / 4; c.inst('m7pin', T, x + Math.sin(q) * 7.6, 42, z + Math.cos(q) * 7.6, [2.2, 8, 2.2]); }
    const top = ogive(c, o.scale, x, 60, z, 4.6, 16, 8, T, .2); lantern(c, T, x, 75.6, z, Math.max(1.3, top), 7); }
  c.hedge(-23, -1, -12, -1, 1); c.hedge(12, -1, 23, -1, 1); c.hedge(-11, 8, -6, 8, 1); c.hedge(6, 8, 11, 8, 1); c.hedge(-23, -1, -23, -55, 1.5); c.hedge(23, -1, 23, -55, 1.5);
  yield* c.finish(W.sceneM);
}

// ------------------------------------------------ the two stations: what stands behind the front, on its plan (map metres x, n)
function rear(c, L, H, lite) {
  const o = own(), m = c.m, P = c.poly(L);
  c.palace(P, -4, H, lite ? 8 : 6, { m: o.cream, F: [{ y: 1, h: 4.4, w: 2.4 }, { y: 8, h: 5, w: 2.2 }], C: [6.6], top: 1.8 });
  c.roof(o.zinc, P, H - .1, 2.4, 3, { crest: o.zinc });
}
const levelOf = (W, c, L, z) => Math.max(...[-.45, -.2, 0, .2, .45].map(k => W.H(...c.at(k * L, z)))) + .1;

// ------------------------------------------------ gare du Nord: Hittorff's front, the cities of the line standing on it
function* nord(W, lite) {
  const o = own(), a = [5040, 2482.6], b = [5193.6, 2435.6], c0 = new Chantier(W, a, b, 0, lite), L = c0.len, g = levelOf(W, c0, L, 4);
  const c = new Chantier(W, a, b, g, lite), m = c.m, S = o.cream, P = m.pale, h = L / 2, y0 = -5, D = -18;
  const city = (x, y, z, s, i) => { c.box(P, x - s * .22, x + s * .22, y, y + .8, z - .6, z + .6); c.inst(i % 3 == 2 ? 'figC' : i % 2 ? 'figB' : 'figA', m.white, x, y + .8, z, s); c.inst('wreath', m.carve, x, y + .8 + s * 1.02, z, [s * .09, s * .06, s * .09], 0, PI / 2); };
  const ionic = (x, y, z, hh, r) => c.column(x, y, z, hh, r, { o: 'ion', m: P, cap: m.carve });
  // the central pavilion: a triumphal arch of glass under the gable of the great hall
  const A = [[0, 9.2, 7, 18.5], [-15.2, 4.2, 7, 16], [15.2, 4.2, 7, 16]];
  wall(c, S, -22.5, 22.5, 6.99, 29, -1.6, 0, A); for (const [x, r, y, s] of A) glaze(c, x, r, y, s, -1.1, { m: P, w: .8, bars: r > 5 ? 8 : 4 });
  c.ext(S, [[-22.5, 29], [22.5, 29], [11.5, 34.5], [0, 38], [-11.5, 34.5]], -1.6, 0); c.box(m.lead, -22.5, 22.5, y0, 29, D, -16);
  for (const s of [-1, 1]) { c.add(P, limb([s * 23, 29.2, -.4], [s * 11.5, 34.7, -.4], .65, .65, 4)); c.add(P, limb([s * 11.5, 34.7, -.4], [0, 38.3, -.4], .65, .65, 4)); c.ext(o.zinc, [[s * 22.5, 28.8], [s * 11.5, 34], [0, 37.6], [0, 28.8]], D, -1.7); }
  for (const x of [-21.5, -10.9, 10.9, 21.5]) { c.box(S, x - 1.3, x + 1.3, 0, 7, -.2, 1.5); ionic(x, 7, .75, 18, .95); c.box(P, x - 1.5, x + 1.5, 25, 27.4, -.2, 1.6); }
  c.mould(P, c.rect(-23, 23, D, .2), 27.2, [[0, 0], [.3, .2], [.3, .7], [.9, 1.1], [1.1, 1.8], [0, 1.9]]);
  c.add(m.carve, new THREE.CircleGeometry(2, 24).translate(0, 32.4, .06)); c.add(m.blanc, new THREE.CircleGeometry(1.55, 24).translate(0, 32.4, .1)); c.add(m.gold, new THREE.TorusGeometry(1.75, .18, 5, 28).translate(0, 32.4, .15)); c.box(m.iron, -.07, .07, 32.4, 33.7, .12, .16); c.box(m.iron, 0, 1, 32.34, 32.46, .12, .16);
  // Paris at the top, and about her the capitals the trains reach
  city(0, 38.2, -.5, 5.6, 1); [[-21.5, 29.1], [-16, 31.8], [-10.9, 34.9], [-5.5, 36.6], [5.5, 36.6], [10.9, 34.9], [16, 31.8], [21.5, 29.1]].forEach(([x, y], i) => city(x, y, -.4, 4.1, i)); yield;
  // the ground floor of the whole front: round-headed doors under a canopy of stone
  const doors = []; for (let x = -h + 4.2; x <= h - 4; x += 5.4) doors.push(x);
  wall(c, o.rough, -h, h, y0, 7, -.9, .3, doors.map(x => [x, 1.8, .02, 4.3]));
  for (const x of doors) { c.ring(P, x, 4.3, 1.8, .4, .25, .55); c.inst('mask', m.carve, x, 5.9, .4, [.6, .6, .6]); c.box(m.glass, x - 1.8, x + 1.8, 0, 6.2, -.8, -.75); c.box(m.iron, x - .06, x + .06, 0, 4.3, -.74, -.68); c.box(m.iron, x - 1.8, x + 1.8, 3.1, 3.25, -.74, -.68); }
  c.mould(P, [[-h, 0], [h, 0]].map(([x]) => [x, .3]), 6.6, [[0, 0], [.4, .25], [.6, .5], [.6, .8], [-.4, .85]], false); yield;
  // the two galleries: tall arches between pilasters, a French town of the line over each pier
  let k = 0;
  for (const s of [-1, 1]) {
    const x0 = s > 0 ? 22.5 : -62, x1 = s > 0 ? 62 : -22.5, n = 7, w = (x1 - x0) / n, H = Array.from({ length: n }, (_, i) => [x0 + w * (i + .5), 1.85, 8, 13.2]);
    wall(c, S, x0, x1, 6.99, 17.8, -1.2, -.1, H); for (const [x, r, y, sp] of H) glaze(c, x, r, y, sp, -.9, { m: P, w: .4, bars: 3 });
    for (let i = 0; i <= n; i++) { const x = x0 + w * i; c.pilaster(x, 7, -.1, 9.2, 1, .45, P); if (i > 0 && i < n) city(x, 18.6, -.5, 3.2, k++); }
    c.entab(c.rect(x0, x1, D, 0), 16.2, 1.9, { mods: 0, dent: !lite }); c.box(S, x0, x1, y0, 16.3, D, -2.4); c.box(S, x0, x1, 18, 18.7, -1.4, -.1);
    c.roof(o.zinc, c.rect(x0, x1, D, -1.4), 18.05, 2.6, 4, { crest: o.zinc });
    // the end pavilions
    const u0 = s > 0 ? 62 : -h, u1 = s > 0 ? h : -62, x = (u0 + u1) / 2, hw = (u1 - u0) / 2;
    wall(c, S, u0, u1, 6.99, 20, -1, .5, [[x, 5, 8, 14]]); glaze(c, x, 5, 8, 14, -.6, { m: P, w: .7, bars: 4 }); c.box(S, u0, u1, y0, 20, D, -2.6);
    for (const e of [-1, 1]) { c.box(S, x + e * (hw - 2) - 1.1, x + e * (hw - 2) + 1.1, 0, 7, 0, 1.3); ionic(x + e * (hw - 2), 7, .9, 12.8, .72); ionic(x + e * (hw - 5.4), 7, .9, 12.8, .72); }
    c.entab(c.rect(u0, u1, D, .8), 19.8, 2.4, { mods: !lite }); c.pediment(hw + .3, 22.2, 4.2, 1.1, { x, d: .55, back: S }); c.ext(o.zinc, [[u0, 22.2], [u1, 22.2], [x, 26.2]], D, -1.6);
    c.inst('seat', m.white, x, 26.3, .2, 3.2); c.inst('wreath', m.carve, x, 23.8, .3, [1, 1, 1]); c.box(m.lead, u0, u1, 22, 22.2, D, -1);
  }
  yield;
  c.card(inscription('GARE DU NORD', 13, 1.3, '#cfc3a4', '#3a3228'), 0, 5.95, 13, 1.3, .66); c.box(m.iron, -12, 12, 7, 7.25, .2, 3.4);
  rear(c, [5045, 2496, 5066, 2498.5, 5117.5, 2662, 5096, 2666], 18, lite); yield; rear(c, [5196.5, 2458, 5197.5, 2447.5, 5242.4, 2434.3, 5266, 2508.9, 5242.4, 2516.5, 5234, 2488, 5216, 2496, 5233, 2520, 5216.3, 2525], 17, lite);
  c.hedge(-h, -.6, h, -.6, .8);
  yield* c.finish(W.sceneM);
}

// ------------------------------------------------ gare de l'Est: two gables with their half-moon windows, Strasbourg to the west, Verdun to the east
function* est(W, lite) {
  const o = own(), a = [5345, 2088.6], b = [5509.6, 2024], c0 = new Chantier(W, a, b, 0, lite), L = c0.len, g = levelOf(W, c0, L, 4);
  const c = new Chantier(W, a, b, g, lite), m = c.m, S = o.cream, P = m.pale, h = L / 2, y0 = -5, D = -20;
  // the arcade that runs the length of the front
  const bays = []; for (let x = -h + 3.4; x <= h - 3; x += 4.9) bays.push(x);
  wall(c, S, -h, h, y0, 9, -1, .4, bays.map(x => [x, 1.75, .02, 5.6])); for (const x of bays) glaze(c, x, 1.75, 0, 5.6, -.85, { m: P, w: .35, bars: 3 });
  c.mould(P, [[-h, .45], [h, .45]], 8.4, [[0, 0], [.3, .2], [.5, .45], [.5, .8], [-.4, .9]], false); yield;
  const block = (x0, x1, top, z1, windows = 1) => { const w = x1 - x0, n = Math.max(1, Math.round(w / 4.9)), b = w / n; c.box(S, x0, x1, 9, top - 1.4, D, z1 - .2); c.box(S, x0, x1, y0, 9, D, -2.4);
    if (windows) for (let i = 0; i < n; i++) c.open(x0 + b * (i + .5), 10.2, z1 - .2, 2.1, Math.min(4.6, top - 13), 0, { m: P, d: .3 }); c.entab(c.rect(x0, x1, D, z1), top - 1.6, 1.6, { mods: 0, dent: !lite }); };
  // the middle wing between the two halls, its balustrade and clock
  block(-27, 27, 17.6, -.4); c.rail([[-27, -.2], [27, -.2]], 17.6, { closed: false, h: 1.1, d: lite ? .8 : .45 }); c.roof(o.zinc, c.rect(-27, 27, D, -1.4), 17.6, 2.8, 4, { crest: o.zinc });
  c.box(S, -4, 4, 17.6, 22, -1.6, .3); c.add(m.blanc, new THREE.CircleGeometry(1.5, 24).translate(0, 20, .36)); c.add(m.gold, new THREE.TorusGeometry(1.7, .2, 5, 28).translate(0, 20, .38)); c.box(m.iron, -.07, .07, 20, 21.2, .38, .42); c.box(m.iron, 0, .95, 19.94, 20.06, .38, .42); c.pediment(4.4, 22, 2, .5, { d: .45, mods: 0 });
  c.card(inscription('GARE DE L’EST', 16, 1.3, '#cfc3a4', '#3a3228'), 0, 15.3, 16, 1.3, -.1);
  for (const e of [-1, 1]) c.inst('seat', m.white, e * 5.4, 17.7, -.6, 3.1); yield;
  for (const s of [-1, 1]) {
    const x = s * 47;
    wall(c, S, x - 20, x + 20, 8.99, 22, -1.6, .3, [[x, 12.4, 9.4, 11.6]]); c.ext(S, [[x - 20, 22], [x - 14, 22], [x, 29.5], [x + 14, 22], [x + 20, 22]], -1.6, .3);
    // the great half-moon window: its bars radiate
    c.ext(S, [[x - 14, 22], [x + 14, 22], [x + 1, 25], [x - 1, 25]], -2, -1.6); glaze(c, x, 12.4, 9.4, 11.6, -1.2, { m: P, w: 1.1, bars: 10 });
    for (let i = 1; i < 16; i++) { const q = i * PI / 16; c.add(m.pale, limb([x + Math.cos(q) * 6.2, 11.6 + Math.sin(q) * 6.2, -1.05], [x + Math.cos(q) * 12.3, 11.6 + Math.sin(q) * 12.3, -1.05], .11, .11, 4)); }
    for (const e of [-1, 1]) { c.add(P, limb([x + e * 14.6, 22.3, -.3], [x, 30, -.3], .6, .6, 4)); c.box(P, x + e * 17 - 3.4, x + e * 17 + 3.4, 21.4, 22.6, -1.8, .9); c.pilaster(x + e * 14.6, 9, .3, 12.4, 1.5, .7, P); c.pilaster(x + e * 19, 9, .3, 12.4, 1.5, .7, P); c.inst('urn', m.carve, x + e * 18.8, 22.6, -.3, 2.6); c.inst('seat', m.carve, x + e * 15.2, 22.6, -.2, 3, -e * .5); }
    c.ext(o.zinc, [[x - 19.6, 21], [x + 19.6, 21], [x, 28.8]], D - 14, -1.8); c.box(S, x - 20, x + 20, y0, 21.2, D, -2.4);
    c.add(m.blanc, new THREE.CircleGeometry(.95, 20).translate(x, 26.4, .36)); c.add(m.gold, new THREE.TorusGeometry(1.1, .14, 5, 24).translate(x, 26.4, .38));
    // Strasbourg (west) and Verdun (east)
    c.box(P, x - 1.5, x + 1.5, 29.2, 31, -1.4, .8); c.inst('seat', m.white, x, 31, -.2, s < 0 ? 5 : 4.4); c.inst(s < 0 ? 'figB' : 'figC', m.white, x, 32.4, -.4, s < 0 ? 3.6 : 4); c.inst('wreath', m.carve, x + 1.5, 32.5, .3, .7);
    // the end pavilions
    const u0 = s > 0 ? 67 : -h, u1 = s > 0 ? h : -67, u = (u0 + u1) / 2, w = (u1 - u0) / 2;
    block(u0, u1, 20, .6); c.pediment(w + .3, 20, 3.8, .9, { x: u, d: .5, back: S }); c.ext(o.zinc, [[u0, 20], [u1, 20], [u, 23.6]], D, -1.4); c.crowd(w - 2, 20.2, 2.6, .95, { x: u, n: 7, seed: 4 + s });
    yield;
  }
  rear(c, [5510.4, 2025.2, 5527.2, 2067.7, 5538.4, 2063.1, 5557, 2112, 5562, 2125.6, 5535.3, 2133.5, 5527, 2113, 5501.3, 2123.2, 5510.2, 2146.4, 5443, 2172.8, 5434, 2149.7, 5369.3, 2175.2, 5350, 2137.3, 5366, 2131, 5352.5, 2110, 5356, 2104, 5368, 2104, 5376, 2118, 5516, 2062, 5500, 2034], 15, lite);
  c.hedge(-h, -.6, h, -.6, .8);
  yield* c.finish(W.sceneM);
}

// ------------------------------------------------ the two arches of Louis XIV on the grands boulevards; x east, z to the south
function* denis(W, lite) {
  const a = [4933.5, 1283.6], b = [4956.9, 1276], c0 = new Chantier(W, a, b, 0, lite), g = W.H(...c0.at(0, 0)) + .02, c = new Chantier(W, a, b, g, lite), o = own(), m = c.m, S = o.cream, w = 12.3, d = 2.5, r = 4.1, sp = 11.2, H = 24.4;
  c.ext(S, [[-w, -1.5], [-r, -1.5], [-r, sp], ...c.arch(0, r, 0, sp).slice(3, -1).reverse(), [r, sp], [r, -1.5], [w, -1.5], [w, H], [-w, H]], -d, d); yield;
  for (const s of [-1, 1]) { const x0 = s > 0 ? r : -w, x1 = s > 0 ? w : -r, P = c.rect(x0, x1, -d, d); c.mould(m.pale, P, 0, [[.5, 0], [.5, 1], [.2, 1.3], [0, 1.6]]); c.mould(m.pale, P, sp - .4, [[0, 0], [.2, .15], [.35, .5], [0, .65]]); c.hedge(s * (r + .7), 0, s * (w - .6), 0, 1.6); }
  const P = c.rect(-w, w, -d, d); c.entab(P, 18.4, 2.2, { mods: !lite, m: m.pale, frieze: S }); c.mould(m.pale, P, H - .8, [[0, 0], [.25, .2], [.5, .5], [.5, .8], [-.8, 1]]); c.lid(m.pale, P, H + .15);
  for (const f of [1, -1]) {
    const z = f * d, ry = f > 0 ? 0 : PI;
    c.ring(m.pale, 0, sp, r, .6, Math.min(z, z + f * .3), Math.max(z, z + f * .3)); c.inst('mask', m.carve, 0, sp + r + .1, z + f * .35, [1, 1.1, 1], ry);
    // the two obelisks carved on the piers, hung with trophies, lions and the beaten rivers at their feet
    for (const e of [-1, 1]) { const x = e * 8.3; c.box(m.pale, x - 2.7, x + 2.7, 4, 5.2, Math.min(z, z + f * .9), Math.max(z, z + f * .9));
      c.ext(m.pale, [[x - 1.75, 5.2], [x + 1.75, 5.2], [x + .55, 17], [x - .55, 17]], Math.min(z, z + f * .25), Math.max(z, z + f * .25)); c.inst('urn', m.carve, x, 17, z + f * .2, [.8, 1.2, .5], ry);
      for (let i = 0; i < 4; i++) c.inst('trophy', m.carve, x, 6.6 + i * 2.5, z + f * .42, [2.1 - i * .34, 2.1 - i * .2, 1.4], ry);
      c.inst('seat', m.carve, x - .9, 5.2, z + f * .75, 3, ry + .4); c.inst('seatB', m.carve, x + .9, 5.2, z + f * .75, 2.8, ry - .4);
      c.box(m.door, x - .9, x + .9, 0, 3.2, Math.min(z, z + f * .06), Math.max(z, z + f * .06)); c.box(m.pale, x - 1.2, x + 1.2, 3.2, 3.55, Math.min(z, z + f * .25), Math.max(z, z + f * .25));
      c.inst('wingA', m.carve, e * 3.3, 14.2, z + f * .3, [3.4, 3.2, 1.4], ry, 0, f * e * -.85); }
    c.box(m.relief, -4.4, 4.4, 15.7, 17.9, Math.min(z, z + f * .1), Math.max(z, z + f * .1)); for (let i = 0; i < 17; i++) c.inst(['figA', 'figB', 'rear', 'figC'][i * 3 % 4], m.carve, -4 + i * .5, 15.75, z + f * .22, i * 3 % 4 == 2 ? [1.3, 1.2, .6] : [1.8, 1.8, .8], ry + (i % 3 - 1) * .6);
    c.card(inscription('LUDOVICO MAGNO', 17, 1.7, '#cfc3a4', '#b8892e', .5), 0, 22.1, f * 17, 1.7, z + f * .06);
  }
  yield; yield* c.finish(W.sceneM);
}
function* martin(W, lite) {
  const a = [5166.1, 1242.5], b = [5183.1, 1236.4], c0 = new Chantier(W, a, b, 0, lite), g = W.H(...c0.at(0, 0)) + .02, c = new Chantier(W, a, b, g, lite), o = own(), m = c.m, S = o.rough, w = 9, d = 2.35, r = 2.5, sp = 9.3, H = 17.6, x = 5.8, s2 = 1.55, sp2 = 5;
  const cut = (x, r, sp) => [[x - r, -1.5], [x - r, sp], ...c.arch(x, r, 0, sp).slice(3, -1).reverse(), [x + r, sp], [x + r, -1.5]];
  c.ext(S, [[-w, -1.5], ...cut(-x, s2, sp2), ...cut(0, r, sp), ...cut(x, s2, sp2), [w, -1.5], [w, H], [-w, H]], -d, d); yield;
  const P = c.rect(-w, w, -d, d); c.entab(P, 12.6, 2, { mods: !lite, m: m.pale, frieze: o.cream }); c.mould(m.pale, P, 14.7, [[.04, 0], [.04, 2.4]]); c.mould(m.pale, P, H - .6, [[0, 0], [.2, .2], [.45, .5], [.45, .75], [-.7, .9]]); c.lid(m.pale, P, H + .15);
  for (const [a0, a1] of [[-w, -x - s2], [-x + s2, -r], [r, x - s2], [x + s2, w]]) { c.mould(m.pale, c.rect(a0, a1, -d, d), 0, [[.3, 0], [.3, .9], [0, 1.2]]); c.hedge((a0 + a1) / 2, -1.6, (a0 + a1) / 2, 1.6, .7); }
  for (const f of [1, -1]) {
    const z = f * d, ry = f > 0 ? 0 : PI, lo = v => Math.min(z, z + f * v), hi = v => Math.max(z, z + f * v);
    c.ring(m.pale, 0, sp, r, .5, lo(.25), hi(.25)); c.inst('mask', m.carve, 0, sp + r + .2, z + f * .3, [.8, .9, .8], ry);
    for (const e of [-1, 1]) { c.ring(m.pale, e * x, sp2, s2, .35, lo(.2), hi(.2));
      // the reliefs of the spandrels: the king's victories
      c.box(m.relief, e * x - 2.3, e * x + 2.3, 8, 12.3, lo(.1), hi(.1)); c.inst('seat', m.carve, e * x, 8.1, z + f * .3, [3, 2.8, 1.2], ry); c.inst('wingA', m.carve, e * (x - 1.2), 8.8, z + f * .3, [2.8, 2.8, 1], ry, 0, f * e * .3); c.inst('figD', m.carve, e * (x + 1.3), 8.2, z + f * .3, [2.6, 3, 1.1], ry); c.inst('figB', m.carve, e * 2.9, 10.3, z + f * .25, [2.2, 2.1, .9], ry, 0, f * e * -.8); }
    c.card(inscription('LUDOVICO MAGNO', 11, 1.3, '#cdc0a3', '#3a3228'), 0, 15.9, f * 11, 1.3, z + f * .1);
  }
  yield; yield* c.finish(W.sceneM);
}

// ------------------------------------------------ la Géode: 36 m of polished steel triangles on its mirror of water
function* geode(W, lite) {
  const x = 7592, n = 4066.6, c = new Chantier(W, [x - 1, n], [x + 1, n], W.H(x, -n) + .1, lite), o = own(), m = c.m, R = 18;
  const g = new THREE.IcosahedronGeometry(R, lite ? 9 : 15), r = rng(31), col = []; for (let i = 0; i < g.attributes.position.count; i += 3) { const k = .8 + .2 * r(); for (let j = 0; j < 3; j++) col.push(k, k, k * (1 + .03 * r())); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.translate(0, 14, 0); const e = new THREE.Mesh(g, o.mirror); e.castShadow = e.receiveShadow = true; c.g.add(e); yield;
  // the joints between the panels
  const E = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(R + .03, lite ? 9 : 15), 1), new THREE.LineBasicMaterial({ color: 0x59636c, transparent: true, opacity: .55 })); E.position.y = 14; c.g.add(E);
  c.lathe(m.grey, [[24.6, -1], [24.6, .55], [23.8, .65], [23.8, .2], [13, .2]], 0, 0, 0, 48); c.lathe(o.pool, [[23.8, .42], [.1, .42]], 0, 0, 0, 48); c.lathe(m.dark, [[13, -1], [12.4, 1.4], [11.5, 1.5]], 0, 0, 0, 32);
  for (let i = 0; i < 40; i++) c.put(Math.sin(i * TAU / 40) * 24, Math.cos(i * TAU / 40) * 24, 2);
  yield* c.finish(W.sceneM);
}

// ------------------------------------------------ Grande Halle de la Villette: 241 m of cast iron and glass, x from north-west to south-east
function* halle(W, lite) {
  const a = [7679.7, 3757.4], b = [7821.3, 3562.2], c0 = new Chantier(W, a, b, 0, lite), L = c0.len, g = Math.max(...[-110, -55, 0, 55, 110].flatMap(x => [-40, 40].map(z => W.H(...c0.at(x, z))))) + .12;
  const c = new Chantier(W, a, b, g, lite), o = own(), m = c.m, I = o.castiron, h = L / 2, n = Math.round(L / 6.05), bay = L / n;
  c.box(m.grey, -h - 1, h + 1, -6, 0, -43.5, 43.5);
  const post = (x, z, y1, r) => { c.inst('m7post', I, x, 0, z, [r, y1, r]); c.inst('cube', I, x, y1 - .2, z, [r * 3.4, .4, r * 3.4]); };
  for (let i = 0; i <= n; i++) { const x = -h + i * bay; for (const s of [-1, 1]) { post(x, s * 43, 8.6, .26); post(x, s * 29.5, 11.4, .3); post(x, s * 15.5, 15.4, .34); c.put(x, s * 43, .5);
    // the brackets and arches between the posts, and the rafters
    for (const e of [-1, 1]) if ((i || e > 0) && (i < n || e < 0)) { c.add(I, limb([x, 6.6, s * 43], [x + e * 1.8, 8.4, s * 43], .09, .09, 4)); }
    c.add(I, limb([x, 8.9, s * 43.6], [x, 11.6, s * 29.5], .14, .14, 4)); c.add(I, limb([x, 8.4, s * 29.5], [x, 8.6, s * 43], .09, .09, 4)); c.add(I, limb([x, 15.6, s * 15.6], [x, 21.4, 0], .16, .16, 4)); }
    c.add(I, limb([x, 15.4, -15.5], [x, 15.4, 15.5], .12, .12, 4)); }
  yield;
  for (const s of [-1, 1]) {
    for (const [z, y] of [[43, 8.6], [29.5, 11.4], [15.5, 15.4]]) c.box(I, -h - .4, h + .4, y, y + .5, s * z - .22, s * z + .22);
    // zinc roofs: the low side, the aisle, the great nave
    const slope = (mat, z0, y0, z1, y1) => { const P = [[-h - .6, y0, s * z0], [h + .6, y0, s * z0], [h + .6, y1, s * z1], [-h - .6, y1, s * z1]], p = [], uv = []; for (const k of [0, 1, 2, 0, 2, 3]) { p.push(...P[k]); uv.push(P[k][0], P[k][2]); } const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); gg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); gg.computeVertexNormals(); c.add(mat, gg); };
    slope(o.zinc, 44.2, 8.9, 29.5, 12); slope(o.zinc, 30.2, 13.6, 15.5, 15.9); slope(o.zinc, 16.3, 17.2, 8, 20.3); slope(m.pane, 8, 20.3, 0, 22.4);
    // the glazed walls set back under the eaves and the clerestories
    for (const [z, y0, y1] of [[29.5, 0, 8.2], [29.5, 11.9, 13.4], [15.5, 15.9, 17.1]]) { c.box(y0 ? m.glass : m.pane, -h, h, y0, y1, s * z - .04, s * z + .04); for (let x = -h; x <= h + .1; x += bay / 3) c.inst('cube', I, x, (y0 + y1) / 2, s * z, [.1, y1 - y0, .16]); c.inst('cube', I, 0, y0 + (y1 - y0) * .72, s * z, [L, .1, .16]); }
    c.hedge(-h, s * 29.5, h, s * 29.5, 1);
  }
  c.box(I, -h - .6, h + .6, 22.3, 22.7, -.25, .25); yield;
  // the two gable ends, all glass
  for (const s of [-1, 1]) { const P = [[-29.5, .1], [29.5, .1], [29.5, 12], [15.5, 13.6], [15.5, 15.9], [8, 20.2], [0, 22.4], [-8, 20.2], [-15.5, 15.9], [-15.5, 13.6], [-29.5, 12]];
    c.add(m.pane, new THREE.ShapeGeometry(new THREE.Shape(P.map(p => new V2(...p)))).rotateY(PI / 2).translate(s * h, 0, 0));
    for (let z = -29.5; z <= 29.5; z += 59 / 16) { const q = Math.abs(z), y = q <= 8 ? 22.4 - q * .27 : q <= 15.5 ? 20.2 - (q - 8) * .57 : 13.4 - (q - 15.5) * .1; c.box(I, s * h - .1, s * h + .1, 0, y, z - .09, z + .09); }
    for (const y of [4.2, 8.4, 12]) c.box(I, s * h - .12, s * h + .12, y, y + .22, -29.5, 29.5);
    for (let i = 1; i < P.length; i++) c.add(I, limb([s * h, P[i][1], P[i][0]], [s * h, P[(i + 1) % P.length][1], P[(i + 1) % P.length][0]], .2, .2, 4));
    c.hedge(s * h, -29.5, s * h, 29.5, 1);
    c.add(inscription('GRANDE HALLE DE LA VILLETTE', 17, 1.1, '#3c2f27', '#efe6d0'), new THREE.PlaneGeometry(17, 1.1).rotateY(s * PI / 2).translate(s * (h + .16), 9, 0)); }
  yield* c.finish(W.sceneM);
}

// ------------------------------------------------ temple de la Sibylle, on the rock above the lake of the Buttes-Chaumont
function* sibylle(W, lite) {
  const x = 7183, n = 2566, c0 = new Chantier(W, [x - 1, n], [x + 1, n], 0, lite), g = Math.max(...[[0, 0], [2, 2], [-2, 2], [2, -2], [-2, -2]].map(([u, v]) => W.H(...c0.at(u, v)))) + .3;
  const c = new Chantier(W, [x - 1, n], [x + 1, n], g, lite), o = own(), m = c.m, S = o.cream, R = 3.1, seg = lite ? 20 : 32;
  // the park's trees of the map that would grow through it
  for (const [u, v] of [[-10, -10], [10, -10], [-10, 10], [10, 10]]) { const k = W.chunks[W.key(x + u, -n + v)]; if (!k?.trees) continue; const keep = []; for (let i = 0; i < k.trees.length; i += 3) if (Math.hypot(k.trees[i] - x, k.trees[i + 1] + n) > 9) keep.push(k.trees[i], k.trees[i + 1], k.trees[i + 2]); if (keep.length < k.trees.length) { k.trees = keep; k.tA = null; } }
  c.lathe(o.rock, [[5.6, -9], [5, -3], [4.4, -.6], [4.1, -.4], [4.1, -.2], [3.85, -.2], [3.85, 0], [3.6, 0], [3.6, .2], [0, .2]], 0, 0, 0, 11);
  const r = rng(8); for (let i = 0; i < 26; i++) { const q = r() * TAU, d = 3.8 + r() * 3, y = -1.2 - (d - 3.8) * 2.2 - r(); c.add(o.rock, new THREE.DodecahedronGeometry(1 + r() * 1.5).scale(1, .7 + r() * .8, 1).rotateY(r() * 3).translate(Math.sin(q) * d, y, Math.cos(q) * d)); }
  for (let i = 0; i < 8; i++) { const q = i * TAU / 8 + PI / 8, X = Math.sin(q) * R, Z = Math.cos(q) * R; c.column(X, .2, Z, 5.4, .3, { m: S, cap: m.carve, ry: q }); c.put(X, Z, .45); }
  c.lathe(S, [[R - .45, 5.6], [R + .35, 5.6], [R + .35, 6.05], [R + .42, 6.1], [R + .42, 6.45], [R + .8, 6.7], [R + .8, 6.95], [R + .2, 7.05], [R + .2, 7.5], [R - .45, 7.5]], 0, 0, 0, seg);
  c.lathe(m.carve, [[R - .45, 5.6], [R - .45, 7.5]], 0, 0, 0, seg); for (let i = 0; i < 24; i++) { const q = i * TAU / 24; c.inst('wreath', m.carve, Math.sin(q) * (R + .4), 6.28, Math.cos(q) * (R + .4), .17, q); }
  c.lathe(o.zinc, [[R + .15, 7.5], [R - .1, 8.2], [R * .75, 9], [R * .45, 9.55], [.35, 9.9], [0, 9.9]], 0, 0, 0, seg); c.inst('urn', S, 0, 9.85, 0, [1, 1.3, 1]); c.lid(S, c.rect(-.1, .1, -.1, .1), 9.9);
  c.lathe(m.shade, [[0, 6.9], [R - .45, 6.9]], 0, 0, 0, seg);
  yield* c.finish(W.sceneM);
}

export const MORE = [
  { x: 4249, n: 3199, f: sacre, name: 'Sacré-Cœur', at: [4252, 3090], r: 50, e: 110 },
  { x: 5130, n: 2500, f: nord, name: 'Gare du Nord', at: [5095, 2420], r: 90, e: 150 }, { x: 5435, n: 2085, f: est, name: 'Gare de l’Est', at: [5405, 2010], r: 90, e: 130 },
  { x: 4945, n: 1280, f: denis, name: 'Porte Saint-Denis', at: [4935, 1250], e: 30 }, { x: 5175, n: 1239, f: martin, name: 'Porte Saint-Martin', at: [5165, 1215], e: 30 },
  { x: 7592, n: 4067, f: geode, name: 'La Géode', at: [7592, 4020], r: 25, e: 45 }, { x: 7750, n: 3660, f: halle, name: 'Grande Halle de la Villette', at: [7815, 3545], r: 100, e: 140 },
  { x: 7183, n: 2566, f: sibylle, name: 'Temple de la Sibylle', at: [7120, 2660], e: 20 },
];
