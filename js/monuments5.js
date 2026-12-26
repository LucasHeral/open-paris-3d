// The centre: Hôtel de Ville, Centre Pompidou, place des Vosges, tour Saint-Jacques, fontaine Saint-Michel, Henri IV on the Pont Neuf.
// Sizes and headings come from the footprints of the city plan. The piazza of Beaubourg already slopes in the ground of the map.
import * as THREE from 'three';
import * as T from './tex.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Chantier, inscription, pieces, stone, join, limb, block, ball } from './monkit.js';
const PI = Math.PI, TAU = PI * 2, V3 = THREE.Vector3;

pieces({
  // a small figure one unit tall for the niches and ridges: there are hundreds of them
  m5man: () => join([new THREE.CylinderGeometry(.1, .19, .62, 6).translate(0, .31, 0), new THREE.CylinderGeometry(.13, .11, .2, 6).translate(0, .71, 0), ball(0, .9, 0, .085, 1, 1.15, 1, 6, 4), limb([-.13, .76, 0], [-.19, .46, .07], .04, .028, 4), limb([.13, .76, 0], [.2, .55, .12], .04, .028, 4)]),
  // a gable: one wide, one high, one deep, standing on y = 0
  m5tri: () => new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(-.5, 0), new THREE.Vector2(.5, 0), new THREE.Vector2(0, 1)]), { depth: 1, bevelEnabled: false }).translate(0, 0, -.5),
  m5cyl: () => new THREE.CylinderGeometry(.5, .5, 1, 8).translate(0, .5, 0),
  m5rib: () => new THREE.TorusGeometry(1, .06, 3, 12),
  // a light finial, one high
  m5urn: () => new THREE.LatheGeometry([[.2, 0], [.07, .16], [.3, .42], [.32, .62], [.12, .9], [.02, 1]].map(p => new THREE.Vector2(...p)), 6),
});

let OWN = null; const own = () => OWN ||= {
  white: stone('m5-white', 0xdfe0dc, { rough: .45, metal: .35, glow: .4, dirt: .25 }), steel: stone('m5-steel', 0x9aa0a4, { rough: .4, metal: .6, glow: .25, dirt: .3 }),
  blue: stone('m5-blue', 0x1557b0, { rough: .45, metal: .2, glow: .35, dirt: .2 }), green: stone('m5-green', 0x1f8f4c, { rough: .45, metal: .2, glow: .35, dirt: .2 }),
  yellow: stone('m5-yellow', 0xf0bc14, { rough: .45, metal: .2, glow: .35, dirt: .2 }), red: stone('m5-red', 0xc9261c, { rough: .45, metal: .15, glow: .4, dirt: .2 }),
  curtain: stone('m5-curtain', 0x6f93a8, { rough: .12, metal: .5, glow: .3, dirt: .2 }),
  brick: stone('m5-brick', 0xa9513a, { joint: [.14, .46, .22], glow: .25, dirt: .6 }), tour: stone('m5-tour', 0xc9bb98, { joint: [.45, 1.1, .3], dirt: 1 }),
  bronze: stone('m5-bronze', 0x3b4c40, { rough: .42, metal: .45, glow: .18 }), marble: stone('m5-marble', 0xe4e0d6, { rough: .4, glow: .25, dirt: .5 }),
  glazing: stone('m5-glazing', 0x3c4a56, { rough: .12, metal: .45, glow: 0, dirt: .2 }),
  clock: (() => { const c = T.cv(256, 256), x = c.getContext('2d'); x.fillStyle = '#f1ebda'; x.beginPath(); x.arc(128, 128, 128, 0, 7); x.fill(); x.strokeStyle = '#2a2620'; x.lineWidth = 6; for (const r of [122, 86]) { x.beginPath(); x.arc(128, 128, r, 0, 7); x.stroke(); } x.fillStyle = '#1f1c18'; x.font = '700 28px Georgia,serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((t, i) => { x.save(); x.translate(128, 128); x.rotate(i * PI / 6); x.fillText(t, 0, -104); x.restore(); }); x.lineCap = 'round'; for (const [a, l, w] of [[-1.05, 58, 10], [1.05, 90, 6]]) { x.lineWidth = w; x.beginPath(); x.moveTo(128, 128); x.lineTo(128 + Math.sin(a) * l, 128 - Math.cos(a) * l); x.stroke(); } return new THREE.MeshStandardMaterial({ map: T.tex(c, true, 8), roughness: .6, emissive: 0x3a352a }); })(),
};

// ------------------------------------------------ small helpers
const quads = (c, m, Q) => { const p = [], uv = []; for (const [a, b, d, e] of Q) for (const v of [a, b, d, a, d, e]) { p.push(...v); uv.push(v[0] + v[2], v[1]); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); c.add(m, g); };
// a steep roof on a rectangle: h high, drawn in by dx at the ends and dz at the sides, closed by a flat of lead with its crest
function hip(c, m, x0, x1, z0, z1, y, h, dx, dz, crest = c.m.lead) {
  const A = [x0, y, z1], B = [x1, y, z1], C = [x1, y, z0], D = [x0, y, z0], a = [x0 + dx, y + h, z1 - dz], b = [x1 - dx, y + h, z1 - dz], d = [x1 - dx, y + h, z0 + dz], e = [x0 + dx, y + h, z0 + dz];
  quads(c, m, [[A, B, b, a], [B, C, d, b], [C, D, e, d], [D, A, a, e], [a, b, d, e]]);
  for (const [p, q] of [[a, b], [b, d], [d, e], [e, a]]) c.add(crest, limb(p, q, .14, .14, 4));
}
// stepping round the frame: heading ry, the middle of a face at (x, z); returns a function (u along the face, out from it) -> [x, z]
const face = (x, z, ry) => (u, o = 0) => [x + u * Math.cos(ry) + o * Math.sin(ry), z - u * Math.sin(ry) + o * Math.cos(ry)];
const flag = (c, x, y, z) => { c.add(c.m.white, new THREE.CylinderGeometry(.04, .05, 3.4, 5).translate(x, y + 1.7, z + .5)); [c.m.blue, c.m.blanc, c.m.rouge].forEach((m, i) => c.box(m, x + i * .55, x + (i + 1) * .55, y + 2.1, y + 3.3, z + .49, z + .53)); };

// ------------------------------------------------ Hôtel de Ville: x from north to south along the parvis, z towards it
function* hotel(W, lite) {
  const o = own(), c0 = new Chantier(W, [4971, -107.5], [4921, -242.6], 0, lite), g = Math.max(...[-60, -30, 0, 30, 60].map(x => W.H(...c0.at(x, 47)))) + .1;
  const c = new Chantier(W, [4971, -107.5], [4921, -242.6], g, lite), m = c.m, y0 = -5;
  const S = m.lime, P = m.pale;
  // one face of a body: three floors of windows between pilasters, statues in their niches, string courses
  const dress = (x, z, ry, w, H, rich) => {
    const F = face(x, z, ry), n = Math.max(1, Math.round(w / 4.1)), b = w / n, s = Math.sin(ry), k = Math.cos(ry), slab = (m2, u, y, ww, h, d, out = 0) => { const [X, Z] = F(u, out + d / 2 - .05); c.inst('cube', m2, X, y + h / 2, Z, [ww, h, d], ry); };
    for (const y of [6.3, 13.6]) slab(P, 0, y, w + .5, .5, .55);
    slab(m.rust, 0, y0, w + .1, 1 - y0, .25);
    for (let i = 0; i <= n; i++) { const u = -w / 2 + i * b, e = i == 0 ? .45 : i == n ? -.45 : 0;
      slab(P, u + e, 0, .85, H - 1.8, .3);
      if (rich) { for (const t of [-.36, .36]) { const [X, Z] = F(u + e + t, .55); c.inst('m5cyl', P, X, 7, Z, [.3, 6.2, .3]); } slab(m.carve, u + e, 13, 1.25, .6, .8);
        const [X, Z] = F(u + e, .5); if (i % 1 == 0) { slab(P, u + e, 8.2, .9, .25, .75); slab(m.shade, u + e, 8.45, .7, 2.6, .06, .32); c.inst('m5man', m.white, X + s * .28, 8.45, Z + k * .28, [1.9, 2.3, 1.5], ry); } if (i % 2 == 0) { slab(P, u + e, 1.7, 1, .25, .6); c.inst('m5man', m.carve, X, 1.95, Z, [1.8, 2.1, 1.4], ry); } } }
    for (let i = 0; i < n; i++) { const u = -w / 2 + (i + .5) * b, [X, Z] = F(u);
      c.open(X, 1.2, Z, Math.min(2.2, b * .55), 4.3, ry, { m: P, g: o.glazing, d: .3 });
      c.open(X, 7.5, Z, Math.min(2.1, b * .52), 5.4, ry, { m: P, g: o.glazing, d: .35 }); if (rich) slab(m.carve, u, 12.9, .5, .5, .5);
      if (H > 17.5) c.open(X, 14.6, Z, Math.min(1.7, b * .42), Math.min(3.2, H - 17), ry, { head: 0, m: P, g: o.glazing, d: .25 });
    }
  };
  // a body: walls, cornice, steep slate roof with its dormers; F, B, L, R: which faces look outwards (2: the rich ones)
  const body = (x0, x1, z0, z1, H, rh, { F = 0, B = 0, L = 0, R = 0, dx, dz, dormer = 1, chim = 1 } = {}) => {
    const w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2; c.box(S, x0, x1, y0, H, z0, z1);
    c.entab(c.rect(x0, x1, z0, z1), H - 1.7, 1.7, { mods: 0, dent: 0 });
    dx ??= Math.min(w * .32, rh * .42); dz ??= Math.min(d * .32, rh * .42);
    hip(c, m.slate, x0 + .15, x1 - .15, z0 + .15, z1 - .15, H - .05, rh, dx, dz);
    for (const [on, x, z, ry, len, run] of [[F, cx, z1, 0, w, dz], [B, cx, z0, PI, w, dz], [L, x0, cz, -PI / 2, d, dx], [R, x1, cz, PI / 2, d, dx]]) {
      if (!on) continue; dress(x, z, ry, len, H, on == 2); if (!dormer) continue;
      const n = Math.max(1, Math.round(len / 4.1)), b = len / n, A = face(x, z, ry);
      for (let i = 0; i < n; i++) { const u = -len / 2 + (i + .5) * b; if (i == 0 && n > 2 || i == n - 1 && n > 2) continue;
        const [X, Z] = A(u, -.35); c.inst('cube', P, X, H + 1.15, Z, [1.6, 2.3, .8], ry); c.inst('m5tri', P, X, H + 2.3, Z, [2, 1.1, .9], ry); const [a, e] = A(u, .07); c.inst('cube', m.glass, a, H + 1.15, e, [.9, 1.6, .06], ry); c.inst('m5urn', P, X, H + 3.35, Z, [.6, 1, .6]);
        if (rh > 9 && i % 2) { const t = .5, [p, q] = A(u, -run * t + .15); c.inst('cube', m.lead, p, H + rh * t, q, [.9, 1.1, .7], ry); c.inst('m5tri', m.lead, p, H + rh * t + .55, q, [1.2, .6, .8], ry); } }
    }
    if (chim) for (const sx of [-1, 1]) for (const k of [.5]) { const x = cx + sx * (w / 2 - dx * .7), z = z0 + d * k; c.box(S, x - .45, x + .45, H, H + rh + 1.6, z - 1.2, z + 1.2); c.box(P, x - .55, x + .55, H + rh + 1.6, H + rh + 1.95, z - 1.3, z + 1.3); }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) c.inst('m5urn', m.gold, cx + sx * (w / 2 - dx), H + rh, cz + sz * (d / 2 - dz), [.9, 2.2, .9]);
  };
  // the front on the parvis: corner pavilions, wings, pavilions, short wings, the clock in the middle
  for (const s of [-1, 1]) {
    const X = (a, b) => s > 0 ? [a, b] : [-b, -a], out = s > 0 ? { R: 2 } : { L: 2 }, inn = s > 0 ? { L: 1 } : { R: 1 };
    body(...X(56.5, 72), 18, 43.5, 23, 17, { F: 2, ...out, ...inn, B: 1 }); yield;
    body(...X(40, 56.6), 24, 39, 19.5, 9, { F: 2, B: 1 });
    body(...X(22, 40.1), 21, 43, 22, 14, { F: 2, ...out, ...inn, B: 1 }); yield;
    body(...X(13.9, 22.1), 24, 40.5, 20.5, 9, { F: 2, B: 1 });
    // the back, towards the rue Lobau, and the two ends
    body(...X(56.5, 72), -44.5, -20, 22, 16, { B: 2, ...out, ...inn, F: 1 });
    body(...X(42, 56.6), -43, -28, 19.5, 8, { B: 1, F: 1 });
    body(...X(24, 42.1), -44.5, -26, 22, 13, { B: 2, ...out, ...inn, F: 1 }); yield;
  }
  body(-24.1, 24.1, -43, -24.5, 21, 10, { B: 2, F: 1 });
  body(56, 71.6, -20.1, 18.1, 19.5, 8, { R: 2, L: 1, chim: 0 });   // end towards the Seine
  body(-70.8, -59, -20.1, 18.1, 15.5, 4, { L: 2, R: 1, chim: 0, dormer: 0 });   // the low gallery on the rue de Rivoli
  for (const s of [-1, 1]) body(s > 0 ? 18 : -30, s > 0 ? 30 : -18, -24.6, 21.1, 18.5, 7, { R: 1, L: 1, dormer: 0, chim: 0 }); yield;
  body(-18.1, 18.1, -24.6, -5, 19, 7, { F: 1, B: 1, dormer: 0, chim: 0 }); for (const s of [-1, 1]) body(s > 0 ? 8.2 : -18.1, s > 0 ? 18.1 : -8.2, -5.1, 21.1, 18.5, 6, { L: s > 0 ? 1 : 0, R: s < 0 ? 1 : 0, dormer: 0, chim: 0 });
  c.box(m.lime, -8.3, 8.3, y0, 14, -5.1, 21.1); hip(c, m.pane, -8.2, 8.2, -5, 21, 14, 3.5, 4, 5, m.lead);
  // the central pavilion
  const H = 25, Z = 44.6; body(-14, 14, 20, Z, H, 12, { F: 0, L: 1, R: 1, B: 1, dz: 7, chim: 1 });
  dress(0, Z, 0, 28, 14.2, 0);
  for (const x of [-9, 0, 9]) { c.box(m.hollow, x - 2, x + 2, .3, 4.4, Z + .26, Z + .3); c.add(m.hollow, new THREE.CircleGeometry(2, 16, 0, PI).translate(x, 4.4, Z + .31)); c.ring(P, x, 4.4, 2, .55, Z, Z + .55); c.inst('mask', m.carve, x, 6.5, Z + .6, [1, 1.1, .8]); c.box(m.door, x - 1.6, x + 1.6, .3, 4, Z + .3, Z + .36); }
  c.steps(m.grey, -13, 13, Z + 2.4, Z + .2, c.floor(0, Z + 2.5), .45, .15);
  c.box(P, -11.5, 11.5, 6.4, 6.9, Z, Z + 1.7); c.rail([[11.5, Z + 1.7], [-11.5, Z + 1.7]], 6.9, { closed: false, h: 1, d: .42, post: 4.6 }); for (const x of [-7, -1, 5]) flag(c, x, 8, Z + 1);
  for (const x of [-13.4, -9.4, -4.6, 4.6, 9.4, 13.4]) { c.column(x, 14.4, Z + .85, H - 1.7 - 14.4, .42); c.box(P, x - .7, x + .7, 13.6, 14.4, Z, Z + 1.4); }
  for (const x of [-7, 7]) { c.open(x, 15.2, Z, 2.6, 6.2, 0, { m: P, d: .4 }); c.inst('wreath', m.carve, x, 22.2, Z + .3, [.8, .8, .8]); c.inst('seat', m.white, x, H, Z + .2, 3.6); }
  c.card(inscription('LIBERTÉ · ÉGALITÉ · FRATERNITÉ', 17, .9, '#cfc2a2', '#3b342a'), 0, 13.95, 17, .9, Z + 1.5);
  c.entab(c.rect(-14.1, 14.1, 19.9, Z + .2), H - 1.7, 1.7, { mods: !lite });
  // the clock in its frame, the gable over it, the city of Paris on top
  c.box(P, -4.2, 4.2, 14.4, H + 2.6, Z - 1, Z + .5); c.add(o.clock, new THREE.CircleGeometry(2.3, 28).translate(0, 20.6, Z + .56)); c.add(m.gold, new THREE.TorusGeometry(2.5, .24, 6, 32).translate(0, 20.6, Z + .56)); c.open(0, 14.7, Z + .5, 2.6, 3.3, 0, { m: P, d: .25 });
  for (const s of [-1, 1]) { c.inst('seat', m.carve, s * 3.1, H + .2, Z + .4, 3, -s * .4); c.column(s * 3.6, 14.4, Z + .75, H - 1.7 - 14.4, .38); }
  c.pediment(4.6, H + 2.6, 2.4, Z + .5, { d: .5, mods: 0 }); c.inst('figC', m.gold, 0, H + 5.1, Z - .2, 3.6);
  for (const x of [-12.6, 12.6]) c.inst('m5man', m.gold, x, H, Z + .1, [2.6, 3.4, 2]);
  // the campanile
  { const z = 32, Y = H + 11.9; c.box(P, -4, 4, Y, Y + 1.6, z - 4, z + 4); const R = 2.9; for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + PI / 8; c.inst('drum', P, Math.sin(a) * R, Y + 1.6, z + Math.cos(a) * R, [.34, 5.2, .34]); c.inst('m5urn', m.gold, Math.sin(a) * (R + .4), Y + 7.4, z + Math.cos(a) * (R + .4), [.8, 1.6, .8]); }
    c.lathe(m.hollow, [[1.6, 0], [1.6, 5.2]], 0, Y + 1.6, z, 10); c.lathe(P, [[3.4, 0], [3.5, .5], [3.1, .7], [2.6, .8]], 0, Y + 6.8, z, 16); c.dome(m.slate, 0, Y + 7.6, z, 2.7, 2.8, { n: 8, rib: m.gold, w: .09, seg: 16 }); c.lathe(m.lead, [[.9, 0], [.9, 1.4], [1.1, 1.6], [.35, 2.6], [.12, 3.2], [.03, 5]], 0, Y + 10.2, z, 8); c.box(m.gold, -.06, .06, Y + 15.2, Y + 16.6, z - .06, z + .06); c.box(m.gold, -.6, .6, Y + 16, Y + 16.12, z - .06, z + .06);
    for (const s of [-1, 1]) c.add(o.clock, new THREE.CircleGeometry(.8, 16).rotateY(s > 0 ? 0 : PI).translate(0, Y + .8, z + s * 4.05)); }
  // the knights with their standards along the ridges
  for (const x of [-64, -48, -31, 31, 48, 64]) { const y = Math.abs(x) > 56 ? 40 : Math.abs(x) > 40 ? 28.5 : 36, z = Math.abs(x) > 56 ? 30.7 : 31.7; c.inst('m5man', m.gold, x, y, z, [2.2, 2.8, 2]); c.add(m.gold, limb([x + .5, y, z], [x + .5, y + 4, z], .04, .03, 4)); c.box(m.gold, x + .52, x + 1.6, y + 3.1, y + 3.9, z - .03, z + .03); }
  yield* c.finish(W.sceneM);
}

// ------------------------------------------------ Centre Pompidou: x from north to south along the piazza, z towards it
function* pompidou(W, lite) {
  const o = own(), c0 = new Chantier(W, [4940.4, 369.3], [4882, 212.9], 0, lite), g = Math.max(...[-60, 0, 60].map(x => W.H(...c0.at(x, 2)))) + .1;
  const c = new Chantier(W, [4940.4, 369.3], [4882, 212.9], g, lite), m = c.m, H = 42, n = 13, L = 83, bay = 2 * L / n, zf = -7.6, zb = -50, y0 = -5;
  const cyl = (mm, x, y, z, r, h, seg = 10) => c.add(mm, new THREE.CylinderGeometry(r, r, h, seg).translate(x, y + h / 2, z));
  const pipe = (mm, a, b, r, seg = 8) => c.add(mm, limb(a, b, r, r, seg));
  const bar = (mm, a, b, t) => { const d = new V3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), l = d.length(), q = new THREE.Quaternion().setFromUnitVectors(new V3(1, 0, 0), d.normalize()), e = new THREE.Euler().setFromQuaternion(q, 'YXZ'); c.inst('cube', mm, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, [l, t, t], e.y, e.x, e.z); };
  // the glass halls and their six floors
  c.box(o.curtain, -L, L, y0, H, zb, zf);
  for (let k = 0; k <= 6; k++) { const y = k * 7; c.box(o.white, -L - .3, L + .3, y - .45, y + .25, zb - .5, zf + .5); }
  for (let x = -L; x <= L + .1; x += bay / 4) for (const [z, s] of [[zf, 1], [zb, -1]]) c.inst('cube', o.white, x, H / 2, z + s * .08, [.12, H, .12]);
  for (const s of [-1, 1]) for (let z = zb; z <= zf; z += 3.5) c.inst('cube', o.white, s * (L + .08), H / 2, z, [.12, H, .12]);
  yield;
  // the steel skeleton on the piazza: columns, brackets (gerberettes), tie rods, floor trusses and crosses
  for (let i = 0; i <= n; i++) { const x = -L + i * bay;
    for (const [z, s] of [[zf + 1.1, 1], [zb - 1.1, -1]]) { cyl(o.white, x, y0, z, .43, H + 1.5 - y0); for (let k = 1; k <= 6; k++) { const y = k * 7; bar(o.white, [x, y - .1, z - s * .9], [x, y - .1, z + s * 1.2], .75); bar(o.white, [x, y - .1, z + s * 1.1], [x, y, z + s * 5.6], .34); c.inst('m5cyl', o.white, x, y - .35, z + s * 5.6, [.55, .7, .55]); } cyl(o.white, x, 0, z + s * 5.6, .11, H, 6); }
  }
  for (const [z, s] of [[zf + 6.7, 1], [zb - 6.7, -1]]) { for (let k = 1; k <= 6; k++) bar(o.white, [-L, k * 7, z], [L, k * 7, z], .14);
    for (let i = 0; i < n; i++) for (let k = i % 2; k < 6; k += 2) { const x = -L + i * bay; bar(o.steel, [x, k * 7, z], [x + bay, k * 7 + 7, z], .09); bar(o.steel, [x, k * 7 + 7, z], [x + bay, k * 7, z], .09); } } yield;
  for (let k = 1; k <= 6; k++) { const y = k * 7; bar(o.white, [-L, y - 1.1, zf + .7], [L, y - 1.1, zf + .7], .14); for (let x = -L; x < L - .1; x += bay / 6) { bar(o.white, [x, y - 1.1, zf + .7], [x + bay / 12, y - .3, zf + .7], .1); bar(o.white, [x + bay / 12, y - .3, zf + .7], [x + bay / 6, y - 1.1, zf + .7], .1); }
    c.box(o.steel, -L, L, y - .12, y + .02, zf + .5, zf + 3); bar(o.white, [-L, y + 1.1, zf + 2.9], [L, y + 1.1, zf + 2.9], .07); for (let x = -L; x <= L; x += bay / 5) c.inst('cube', o.white, x, y + .55, zf + 2.9, [.06, 1.1, .06]); }
  // the two ends: crosses over the glass
  for (const s of [-1, 1]) { for (const z of [zf + 1.1, -29, zb - 1.1]) cyl(o.white, s * (L + .9), y0, z, .3, H + 1 - y0, 8); for (let k = 0; k < 6; k++) for (const [a, b] of [[zf + 1.1, -29], [-29, zb - 1.1]]) { bar(o.white, [s * (L + .9), k * 7, a], [s * (L + .9), k * 7 + 7, b], .14); bar(o.white, [s * (L + .9), k * 7 + 7, a], [s * (L + .9), k * 7, b], .14); } } yield;
  // the escalator: a glass tube climbing floor after floor from the left to the right, then running along the top
  { const z = zf + 8.9, R = 1.9, P = [[-58, 2.1]]; let x = -52; P.push([x, 2.1]); for (let k = 1; k <= 6; k++) { x += 10.5; P.push([x, k * 7 + 2.1]); x += 4.2; P.push([x, k * 7 + 2.1]); } P.push([x + 14, 44.1]);
    for (let i = 0; i + 1 < P.length; i++) { const a = [P[i][0], P[i][1], z], b = [P[i + 1][0], P[i + 1][1], z], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy), t = Math.atan2(dy, dx);
      const tube = new THREE.CylinderGeometry(R, R, l, lite ? 10 : 14, 1, true).rotateZ(-PI / 2 + t).translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, z); c.add(m.pane, tube);
      c.add(m.pane, new THREE.SphereGeometry(R, 12, 8).translate(...b));
      bar(o.red, [a[0], a[1] - R + .25, z], [b[0], b[1] - R + .25, z], .7); bar(o.steel, [a[0], a[1] - 1, z], [b[0], b[1] - 1, z], .5);
      for (const e of [[0, R], [R, 0], [-R * .7, R * .7], [R * .7, R * .7]]) { const nx = -dy / l, ny = dx / l; pipe(o.white, [a[0] + nx * e[1], a[1] + ny * e[1], z + e[0]], [b[0] + nx * e[1], b[1] + ny * e[1], z + e[0]], .08, 4); }
      for (let d = 0; d <= l; d += 1.5) c.inst('m5rib', o.white, a[0] + dx * d / l, a[1] + dy * d / l, z, R + .04, PI / 2, -t);
      if (i && i % 2) { bar(o.white, [b[0], b[1] - R, z], [b[0], b[1] - R - .2, zf], .35); } }
    cyl(o.white, -58, 0, z, .3, 1.4); } yield;
  // the back on the rue du Renard: air in blue, water in green, electricity in yellow, what moves people in red
  for (let i = 0; i < n; i++) { const x = -L + i * bay, Z = zb - 2.4, k = i % 4;
    const riser = (mm, X, r, top, out = 0) => { cyl(mm, X, y0, Z - out, r, top - y0, 10); c.add(mm, ball(X, top, Z - out, r, 1, 1, 1, 10, 6)); pipe(mm, [X, top, Z - out], [X, top, zb + 7], r, 10); for (let y = 3.5; y < top; y += 7) c.add(mm, new THREE.CylinderGeometry(r * 1.16, r * 1.16, .3, 10).translate(X, y, Z - out)); };
    if (k == 0 || k == 2) { riser(o.blue, x + 2.6, 1.35, H + 2.4); riser(o.blue, x + 5.8, 1.35, H + 2.4); riser(o.green, x + 9, .55, H + 1); riser(o.green, x + 10.6, .55, H - 6); riser(o.yellow, x + 8.2, .35, 30, 1.2); }
    if (k == 1) { riser(o.green, x + 2, .6, H + 1.6); riser(o.green, x + 3.8, .6, H - 2); riser(o.yellow, x + 5.6, .45, H + 1); riser(o.yellow, x + 7, .45, 35); riser(o.white, x + 9.8, 1.25, H + 3.4); }
    if (k == 3) { c.box(o.red, x + 2, x + 5.4, y0, H + 3.5, Z - 1.6, Z + .6); c.box(o.red, x + 7.2, x + 10.6, y0, H + 3.5, Z - 1.6, Z + .6); for (let y = 2; y < H; y += 3.5) for (const e of [3.7, 8.9]) { c.inst('cube', m.glass, x + e, y + 1, Z - 1.63, [2, 2, .08]); c.inst('cube', o.white, x + e, y + 2.25, Z - 1.66, [3.5, .14, .08]); } riser(o.yellow, x + 6.3, .35, H + 1, 1); }
  }
  for (const [mm, y, r, zz] of [[o.blue, 6.2, .7, -.4], [o.green, 13.3, .3, -1.6], [o.yellow, 20.4, .25, -1.5], [o.green, 27.3, .35, -1.6], [o.blue, 34.4, .55, -.6]]) pipe(mm, [-L, y, zb - 2.4 + zz], [L, y, zb - 2.4 + zz], r);
  yield;
  // on the roof: ducts, cooling towers, plant
  for (const [mm, z, r, a, b] of [[o.blue, -12, .9, -70, 40], [o.blue, -20, 1.3, -30, 75], [o.white, -27, .8, -76, 10], [o.green, -33, .45, -60, 70], [o.blue, -40, 1.1, -78, -10], [o.yellow, -45, .35, -40, 60]]) { pipe(mm, [a, H + r + .4, z], [b, H + r + .4, z], r, 10); for (const x of [a, b]) { c.add(mm, ball(x, H + r + .4, z, r * 1.05, 1, 1, 1, 10, 6)); cyl(mm, x, H, z, r, r + .4); } }
  for (let i = 0; i < 9; i++) { const x = -68 + i * 16.5, z = -16 - (i * 13) % 27; c.box(i % 3 ? o.white : o.blue, x - 2.4, x + 2.4, H, H + 2.6 + i % 2, z - 1.8, z + 1.8); cyl(o.steel, x + 4.2, H, z, .9, 3.4); cyl(o.white, x + 4.2, H + 3.4, z, 1.15, .5); }
  // the doors, and the great white funnels that breathe on the piazza
  for (let x = -24; x <= 24; x += 4) { c.box(m.hollow, x - 1.5, x + 1.5, .05, 3.4, zf + .1, zf + .16); c.box(o.steel, x - 1.6, x + 1.6, 3.4, 3.7, zf, zf + .4); }
  c.card(inscription('Centre Pompidou', 12, 1.3, '#f4f4f0', '#111111'), -10, 5.2, 12, 1.3, zf + 3.05);
  for (const [x, z, h, ry] of [[52, 17, 6.2, -.6], [60, 23, 4.6, -.6], [-64, 20, 5, .5]]) { const f = c.floor(x, z), s = Math.sin(ry), k = Math.cos(ry); cyl(o.white, x, f - .5, z, 1.05, h + .5, 14); c.add(o.white, ball(x, f + h, z, 1.05, 1, 1, 1, 14, 9)); pipe(o.white, [x, f + h, z], [x + s * 2.2, f + h + .5, z + k * 2.2], 1.05, 14); c.add(m.hollow, new THREE.CircleGeometry(.9, 14).rotateY(ry).translate(x + s * 2.22, f + h + .5, z + k * 2.22)); c.add(o.blue, new THREE.TorusGeometry(1.02, .14, 6, 16).rotateY(ry).translate(x + s * 2.2, f + h + .5, z + k * 2.2)); c.put(x, z, 1.3); }
  yield* c.finish(W.sceneM);
}

// ------------------------------------------------ place des Vosges
const VO = [5899, -264.7], TH = -14.5 * PI / 180, E1 = [Math.cos(TH), Math.sin(TH)], E2 = [-Math.sin(TH), Math.cos(TH)];
const vp = (u, v) => [VO[0] + u * E1[0] + v * E2[0], VO[1] + u * E1[1] + v * E2[1]];
// what stands of each lot of the plan behind the pavilions, in the frame of its side
const REAR = {
  n: ['-50.7,-17,-73.4,-16.2,-73.5,-36.9,-76.8,-36.8,-76.8,-37.5,-83.6,-37.1,-83,-23.6,-76.9,-23.7,-75.9,-11,-43.4,-11,-43.5,-13.5,-45.9,-13.4,-45.8,-11,-46.7,-11,-46.8,-14.9,-45.6,-14.9,-45.9,-34.4,-47.2,-35.4,-51.1,-35.3,-50.9,-32.9,-52.3,-32.9,-52.3,-31,-53.2,-30.5,-53.2,-28.9,-52.2,-28.3,-52.2,-26.2,-50.8,-26.3', '-43.7,-18.8,-43.5,-11,-31.6,-11,-31.6,-16.9,-41.8,-16.7,-41.9,-18.9', '30.6,-11,30.4,-20.5,27.2,-20.4,27.4,-16.1,22.5,-16,22.5,-16.8,15.2,-16.7,15.3,-15.9,9.9,-15.8,9.7,-20,6.5,-19.7,6.6,-12.2,-7.3,-12,-7.3,-11', '42.2,-40.9,42.2,-45,38.8,-44.9,38.9,-40,30.1,-39.7,30.6,-11,54,-11,53.8,-38.2,48.3,-37.9,48.1,-40.8'],
  e: ['-62,-18.9,-61.8,-11,-46.3,-11,-46.4,-30.7,-56.8,-30.4,-56.5,-21.9,-50.3,-21.9,-50.2,-12.8,-56.3,-12.7,-56.2,-19', '-31.5,-27.8,-35.4,-27.9,-35.6,-19.1,-37.1,-19.1,-37.3,-15.7,-42.1,-15.8,-42,-19.1,-43.4,-19.2,-43.5,-24.5,-46.3,-24.4,-46.2,-11,-31.7,-11', '-17.2,-11,-17.1,-30.3,-19.8,-30.4,-19.8,-28.5,-20.9,-16.5,-27.6,-16.7,-27.3,-22.5,-25.9,-23.2,-26,-34.1,-31.6,-33.9,-31.8,-11', '-2.7,-30.3,-2.7,-37.5,-13,-37.3,-13.1,-34.7,-17,-34.5,-17.2,-11,-2.8,-11,-2.8,-25.1,-6.1,-24.9,-6.1,-13.2,-12.3,-13.2,-12.2,-30.3', '41.1,-11,41.5,-66.9,19.3,-61.6,19.4,-52.3,34.2,-56,33.7,-11,22.7,-11,22.8,-14.9,19.3,-15.1,19.3,-11', '55.8,-11,55.8,-17.5,51.3,-17.6,50.7,-19,49.4,-19.1,49,-17.7,41.2,-17.8,41.1,-11', '55.7,-33.2,55.7,-11,70.8,-11,71,-33.1'],
  s: ['-55.2,-42.4,-123.4,-39,-123.6,-25.9,-119.5,-25.8,-119.5,-19.8,-123.5,-19.9,-123.4,-11,-54.9,-11,-54.5,-37.9', '-54.6,-15.6,-54.7,-11,-39.1,-11,-39,-15.5', '-36.7,-19.5,-39,-19.5,-39.1,-11,-23.3,-11,-23.2,-32.2,-25.9,-32.1,-25.5,-15.3,-36.7,-15.4', '-7,-12.3,-7,-15.6,-20,-15.6,-20,-19.7,-23.2,-19.7,-23.3,-11,-7.8,-11,-7.8,-12.3', '1.3,-11,1.3,-12.3,-2,-12.2,-1.9,-11.2,-3.1,-11.1,-4,-11,-4,-12.2,-7,-12.3,-7,-11', '23.7,-43.2,7.1,-43.6,7.2,-12.3,7.8,-12.4,7.8,-11,31,-11,31,-42', '37.4,-26.9,31.2,-27.1,31.1,-11,37.5,-11', '70.1,-11,70.2,-17,68.1,-17.1,68,-13.5,68.9,-12.1,66.2,-12,66.3,-13,62.1,-13,62.1,-12.1,54.8,-12.1,54.8,-11'],
  w: ['-42,-53.7,-49.6,-55.3,-49.4,-11,-41.8,-11', '-27.3,-18.4,-27.3,-11,1.3,-11,1.3,-18.5,-4,-18.4,-4,-11,-19.2,-11,-19.1,-18.5', '1.3,-20,1.3,-11,15.9,-11,16,-43.6,1,-46.2,1.2,-21.1,3.9,-21.1,3.7,-35.4,10.9,-35.4,10.9,-17.1,2.9,-17.1,2.7,-20', '23.6,-11,23.6,-27.6,21.4,-27.7,21.4,-31,15.9,-30.8,15.9,-11', '37.7,-13.4,37.7,-11,60,-11,60,-14.9,50.2,-14.9,50.2,-12.5,48.1,-12.5,48,-11,45,-11,45,-13.4'],
};
// each side seen from the garden: its two ends, the stretch built (the streets come in at three corners), the pavilion of the King or the Queen
const SIDES = { n: { a: [-70.5, 70.5], b: [70.5, 70.5], x0: -70.5, x1: 54, k: 8, roi: 4 }, e: { a: [70.5, 70.5], b: [70.5, -70.5], x0: -61, x1: 70.4, k: 8 }, s: { a: [70.5, -70.5], b: [-70.5, -70.5], x0: -70.5, x1: 70.5, k: 9, roi: 4 }, w: { a: [-70.5, -70.5], b: [-70.5, 70.5], x0: -70.4, x1: 60, k: 8 } };
function* side(W, lite, key) {
  const o = own(), D = SIDES[key], a = vp(...D.a), b = vp(...D.b), c0 = new Chantier(W, a, b, 0, lite), g = c0.W.H(...c0.at(0, 1)) + .14;
  const c = new Chantier(W, a, b, g, lite), m = c.m, S = m.pale, B = o.brick, w = (D.x1 - D.x0) / D.k;
  // alternate long and short blocks of stone up an edge
  const quoin = (x, y0, y1, z, s = 1) => { for (let y = y0, i = 0; y < y1 - .1; y += .46, i++) c.inst('cube', S, x, y + .22, z + .04, [(i % 2 ? .5 : .78) * s, .42, .12]); };
  const win = (x, y, ww, h) => { c.inst('cube', m.glass, x, y + h / 2, .03, [ww, h, .08]); c.inst('sash', m.blanc, x, y, .1, [ww, h, 1]); c.inst('cube', S, x, y + h + .2, .08, [ww + .7, .4, .24]); c.inst('cube', S, x, y - .12, .14, [ww + .6, .24, .36]); for (const e of [-1, 1]) quoin(x + e * (ww / 2 + .08), y, y + h, .02, .5); };
  for (let i = 0; i < D.k; i++) {
    const x0 = D.x0 + i * w, x1 = x0 + w, xm = (x0 + x1) / 2, roi = i === D.roi, H = roi ? 15.6 : 13.2, z0 = -11.2;
    const nb = roi ? 3 : 4, bw = (w - .5) / nb, bays = Array.from({ length: nb }, (_, j) => x0 + .25 + bw * (j + .5)), r = bw / 2 - .42, ys = roi ? 3.6 : 3.1;
    // the arcade of the ground floor, the gallery behind it, the wall with its doors and shop windows
    c.ext(S, [[x0, -3], [x1, -3], [x1, 5.5], [x0, 5.5]], -.85, .05, bays.map(x => c.arch(x, r, -2.9, ys)));
    for (const x of bays) { c.ring(B, x, ys, r, .34, -.02, .1); c.inst('cube', S, x, ys + r + .2, .13, [.36, .6, .16]); }
    for (let j = 0; j <= nb; j++) { const x = x0 + .25 + j * bw; c.inst('cube', S, x, ys, .06, [1.05, .3, .14]); c.inst('cube', m.grey, x, .25, .06, [1.05, .9, .14]); }
    c.box(m.lime, x0, x1, -3, 5.4, z0, -4.4); c.box(m.shade, x0, x1, 4.8, 5.45, -4.4, -.85); c.box(m.grey, x0, x1, -3, .08, -4.4, -.85);
    for (const [j, x] of bays.entries()) { c.box(j % 3 == 1 ? m.door : m.glass, x - r * .85, x + r * .85, .08, 3.4, -4.4, -4.33); c.inst('cube', m.lamp, x, 4.6, -2.5, [.24, .34, .24]); }
    // two floors of brick and stone
    c.box(B, x0 + .02, x1 - .02, 5.45, H, z0, 0);
    for (const y of [5.4, 10, H - .45]) c.box(S, x0, x1, y, y + (y > 11 ? .55 : .3), -.1, y > 11 ? .42 : .2);
    for (const x of bays) { win(x, 6.1, Math.min(1.7, bw * .46), 3.3); win(x, 10.65, Math.min(1.6, bw * .43), roi ? 3.6 : 1.9); }
    for (const x of [x0 + .42, x1 - .42]) quoin(x, 5.7, H - .5, 0, 1.1);
    // its own tall roof of slate, two dormers of stone and two small round ones above
    const rh = roi ? 10 : 8.4; hip(c, m.slate, x0 + .06, x1 - .06, z0, .4, H + .08, rh, roi ? 3.4 : 2.6, 4.2);
    for (const e of [-1, 1]) { const x = xm + e * w * .24; c.inst('cube', S, x, H + 1.3, -.35, [1.75, 2.4, .9]); c.inst('cube', m.glass, x, H + 1.25, .12, [1, 1.7, .06]); c.inst('sash', m.blanc, x, H + .4, .17, [1, 1.7, 1]); c.inst('m5tri', S, x, H + 2.5, -.35, [2.2, 1, 1]); c.inst('cube', m.slate, x, H + 2.5, -1.5, [1.7, .2, 1.8]);
      const xx = xm + e * w * .1; c.inst('cube', m.lead, xx, H + rh * .6, -2.3, [.8, 1, .8]); c.inst('m5tri', m.lead, xx, H + rh * .6 + .5, -2.3, [1.1, .6, .9]); c.inst('cube', m.hollow, xx, H + rh * .6, -1.88, [.45, .55, .05]);
      c.inst('urn', m.lead, xm + e * (w / 2 - (roi ? 3.4 : 2.6)), H + rh, -5.4, [.6, 1.8, .6]); }
    for (const x of [x0 + .5, x1 - .5]) { c.box(B, x - .38, x + .38, H, H + rh + 1.3, -7.8, -5.2); c.box(S, x - .46, x + .46, H + rh + 1.3, H + rh + 1.6, -7.9, -5.1); for (const z of [-7.3, -6.5, -5.7]) c.inst('m5cyl', m.rose, x, H + rh + 1.6, z, [.3, .5, .3]); }
    if (roi) { c.card(inscription(key == 's' ? 'PAVILLON DU ROI' : 'PAVILLON DE LA REINE', 8, .55, '#cdbfa0', '#3a332a'), xm, 5.95, 8, .55, .44); c.inst(key == 's' ? 'bust' : 'wreath', m.carve, xm, 14.6, .5, 1.1); }
    if (i % 3 == 2) yield;
  }
  // the rest of each house behind, plain
  for (const [n, s] of REAR[key].entries()) { const v = s.split(',').map(Number), P = []; for (let i = 0; i < v.length; i += 2) P.push([v[i], v[i + 1]]); const h = 11.6 + n % 3 * .9;
    c.mould(m.lime, P, -3, [[0, 0], [0, h + 3]]); c.cap(m.slate, P, h); c.mould(m.pale, P, h - .4, [[0, 0], [.25, .1], [.25, .4], [0, .45]]);
    c.along(P, 3.6, (x, z, r) => { if (z > -12) return; const s = Math.sin(r), k = Math.cos(r); for (const y of [1.6, 5, 8.4]) c.inst('cube', m.glass, x + s * .04, y + 1, z + k * .04, [1.2, 2, .06], r); }); }
  yield* c.finish(W.sceneM);
}

// horse and rider of bronze or marble, one unit at the withers, head towards +x
function loft(P, n = 10) {
  const s = new V3(0, 0, 1), C = P.map(p => new V3(p[0], p[1], p[2])), v = [], ix = [], m = C.length;
  C.forEach((c, i) => { const t = new V3().subVectors(C[Math.min(m - 1, i + 1)], C[Math.max(0, i - 1)]).normalize(), u = new V3().crossVectors(s, t).normalize(), w = new V3().crossVectors(t, u); for (let j = 0; j < n; j++) { const a = j / n * TAU, p = c.clone().addScaledVector(w, Math.cos(a) * P[i][4]).addScaledVector(u, Math.sin(a) * P[i][3]); v.push(p.x, p.y, p.z); if (i) { const k = (j + 1) % n, A = (i - 1) * n; ix.push(A + j, A + k, A + n + k, A + j, A + n + k, A + n + j); } } });
  for (const [e, f] of [[0, 1], [m - 1, 0]]) { const q = v.length / 3; v.push(C[e].x, C[e].y, C[e].z); for (let j = 0; j < n; j++) { const a = e * n + j, b = e * n + (j + 1) % n; f ? ix.push(q, b, a) : ix.push(q, a, b); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(v.length / 3 * 2), 2)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
function equestrian({ armour } = {}) {
  const L = [loft([[-.66, .84, 0, .03, .03], [-.6, .81, 0, .17, .125], [-.46, .8, 0, .235, .195], [-.22, .755, 0, .215, .2], [.04, .735, 0, .222, .2], [.24, .77, 0, .235, .185], [.38, .83, 0, .2, .145], [.47, .87, 0, .11, .09], [.5, .88, 0, .02, .02]], 14),
    loft([[.18, .84, 0, .17, .13], [.36, .95, 0, .19, .11], [.52, 1.08, 0, .155, .082], [.65, 1.2, 0, .12, .066], [.71, 1.29, 0, .065, .052]]), loft([[.63, 1.29, 0, .03, .04], [.7, 1.265, 0, .098, .07], [.79, 1.16, 0, .09, .062], [.87, 1.05, 0, .06, .045], [.93, .97, 0, .056, .047], [.955, .935, 0, .02, .025]]),
    loft([[.12, 1.02, 0, .03, .02], [.3, 1.1, 0, .05, .03], [.46, 1.22, 0, .05, .03], [.61, 1.33, 0, .04, .026], [.71, 1.35, 0, .02, .015]], 7), ...[-1, 1].map(s => new THREE.ConeGeometry(.024, .11, 6).rotateZ(-.15).translate(.675, 1.38, s * .04)),
    loft([[-.6, .93, 0, .04, .035], [-.71, .85, 0, .05, .04], [-.77, .62, 0, .07, .055], [-.76, .34, 0, .055, .045], [-.73, .14, 0, .015, .012]], 8),
    // one foreleg raised, the other three on the ground
    loft([[.34, .78, .1, .1, .07], [.52, .66, .11, .066, .05], [.61, .58, .11, .05, .044], [.57, .42, .11, .031, .03], [.55, .32, .11, .036, .034], [.49, .23, .11, .05, .045]], 8), loft([[.34, .76, -.1, .11, .07], [.36, .52, -.1, .06, .05], [.36, .41, -.1, .046, .045], [.355, .2, -.1, .029, .029], [.39, .055, -.1, .036, .036], [.41, 0, -.1, .058, .05]], 8)];
  for (const s of [-1, 1]) { const d = s * .07; L.push(loft([[-.44, .8, s * .09, .17, .1], [-.42 + d, .56, s * .11, .095, .066], [-.5 + d, .43, s * .11, .054, .045], [-.56 + d, .36, s * .11, .046, .04], [-.52 + d, .17, s * .11, .031, .03], [-.47 + d, 0, s * .11, .058, .05]], 8)); }
  const X = -.06; L.push(loft([[X, .93, 0, .1, .13], [X, 1.08, 0, .082, .1], [X + .015, 1.24, 0, .1, .128], [X + .02, 1.35, 0, .086, .148], [X + .02, 1.41, 0, .05, .08], [X + .035, 1.49, 0, .034, .034]], 12), ball(X + .045, 1.545, 0, .06, 1.02, 1.25, .9, 10, 8), limb([X + .09, 1.54, 0], [X + .115, 1.525, 0], .012, .012, 5), ball(X + .02, 1.57, 0, .072, 1, 1, 1.05, 10, 7),
    loft([[X - .02, 1.3, 0, .06, .13], [X - .14, 1.12, 0, .05, .18], [X - .28, .96, 0, .035, .22], [X - .42, .84, 0, .015, .2]], 10));   // the cloak
  for (const s of [-1, 1]) { const S = [X + .02, 1.36, s * .135], e = s > 0 ? [X + .1, 1.22, s * .22] : [X + .1, 1.21, s * .18], h = s > 0 ? [X + .3, 1.28, .2] : [X + .24, 1.13, -.05];
    L.push(ball(...S, armour ? .075 : .052, 1, .85, 1, 8, 6), limb(S, e, .048, .036, 7), ball(...e, .038, 1, 1, 1, 7, 5), limb(e, h, .036, .026, 7), ball(...h, .032, 1, 1, 1, 7, 5));
    if (s > 0) L.push(limb([h[0] - .08, h[1] - .02, h[2]], [h[0] + .12, h[1] + .08, h[2]], .016, .016, 6));
    L.push(loft([[X + .02, 1.0, s * .08, .09, .08], [.12, .92, s * .19, .068, .062], [.17, .84, s * .215, .058, .054], [.12, .66, s * .215, .044, .042], [.085, .5, s * .21, .036, .034]], 9), loft([[.06, .475, s * .21, .025, .03], [.14, .47, s * .215, .026, .032], [.21, .475, s * .22, .012, .02]], 7)); }
  return mergeGeometries(L.map(g => { g = g.index ? g.toNonIndexed() : g; for (const k in g.attributes) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k); return g; }));
}

// ------------------------------------------------ the garden of the place des Vosges: Louis XIII and the four fountains
const BASINS = [[5879.6, -232.1], [5866.5, -283.9], [5931.4, -245.1], [5918.2, -297]];
function* garden(W, lite) {
  const o = own(), a = vp(-1, 0), b = vp(1, 0), y = W.H(VO[0], -VO[1]) + .14, c = new Chantier(W, a, b, y, lite), m = c.m;
  // the king in white marble on his horse, a stump under its belly, looking east
  const P = c.rect(-2.8, 2.8, -1.7, 1.7); c.box(m.grey, -3.6, 3.6, -.6, .22, -2.5, 2.5); c.box(m.grey, -3.2, 3.2, -.6, .42, -2.1, 2.1);
  c.mould(m.pale, P, .4, [[.2, 0], [.2, .4], [0, .55], [-.45, .7], [-.45, 3.1], [-.2, 3.3], [.1, 3.45], [.1, 3.65], [-.4, 3.7]]); c.lid(m.pale, c.rect(-2.45, 2.45, -1.35, 1.35), 4.1);
  const s = 2.5; c.add(o.marble, equestrian().scale(s, s, s).translate(0, 4.1, 0)); c.add(o.marble, limb([.1, 4.1, 0], [.0, 4.1 + .6 * s, 0], .26, .18, 9));
  for (const [z, ry] of [[1.26, 0], [-1.26, PI]]) c.add(inscription('LOUIS XIII', 3.2, .6, '#c9bc9f', '#2c2924'), new THREE.PlaneGeometry(3.2, .6).rotateY(ry).translate(0, 2.3, z));
  for (let i = -4; i <= 4; i++) for (const e of [-1, 1]) { c.bar(m.iron, i, 0, 1.1, e * 3.1, .03); c.bar(m.iron, e * 4, 0, 1.1, i * .72, .03); }
  for (const e of [-1, 1]) { c.box(m.iron, -4, 4, .95, 1.01, e * 3.1 - .03, e * 3.1 + .03); c.box(m.iron, e * 4 - .03, e * 4 + .03, .95, 1.01, -3.1, 3.1); }
  c.hedge(-3.5, -1.5, 3.5, -1.5, 1.6); c.hedge(-3.5, 1.5, 3.5, 1.5, 1.6); yield;
  // four round basins: a vasque on a stem in the middle that overflows, jets falling back from the lions of the rim
  for (const [bx, bn] of BASINS) { const [x, z] = c.to(bx, -bn), f = c.floor(x, z) - .1, R = 4.3, n = lite ? 20 : 32, ring = r => Array.from({ length: n }, (_, i) => [x + Math.cos(i * TAU / n) * r, z + Math.sin(i * TAU / n) * r]);
    c.lathe(m.pale, [[R + .15, -.6], [R + .15, .12], [R, .2], [R, .6], [R + .14, .66], [R + .14, .76], [R - .35, .76], [R - .35, .2]], x, f, z, n); c.cap(W.mat.water, ring(R - .34), f + .55);
    c.lathe(m.pale, [[1, 0], [.95, .7], [.42, 1], [.32, 1.7], [.55, 1.9], [1.7, 2.2], [1.85, 2.45], [1.65, 2.45], [.3, 2.25], [.22, 3], [.34, 3.15], [.85, 3.35], [.9, 3.5], [.75, 3.5], [.12, 3.4], [.1, 4], [.2, 4.15], [.02, 4.35]], x, f + .2, z, 20);
    for (const [r, h, k] of [[.86, 3.65, 8], [1.78, 2.6, 12]]) for (let i = 0; i < k; i++) { const t = i * TAU / k, X = Math.sin(t), Z = Math.cos(t), q = new THREE.QuadraticBezierCurve3(new V3(x + X * r, f + h, z + Z * r), new V3(x + X * (r + .55), f + h + .1, z + Z * (r + .55)), new V3(x + X * (r + .65), f + .6, z + Z * (r + .65))); c.add(m.water, new THREE.TubeGeometry(q, 8, .05, 4)); }
    for (let i = 0; i < 4; i++) { const t = i * PI / 2 + PI / 4, X = Math.sin(t), Z = Math.cos(t); c.inst('mask', m.carve, x + X * 1.02, f + .45, z + Z * 1.02, [.55, .6, .5], t); c.add(m.water, new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new V3(x + X * 1.25, f + .75, z + Z * 1.25), new V3(x + X * 1.9, f + .9, z + Z * 1.9), new V3(x + X * 2.5, f + .57, z + Z * 2.5)), 8, .05, 4)); }
    c.add(m.water, new THREE.CylinderGeometry(.02, .09, 1.3, 6).translate(x, f + 5.1, z)); c.put(x, z, R); }
  yield* c.finish(W.sceneM);
}
function* vosges(W, lite) { for (const k of ['s', 'n', 'e', 'w']) yield* side(W, lite, k); yield* garden(W, lite); }

// ------------------------------------------------ tour Saint-Jacques
function* jacques(W, lite) {
  const o = own(), C = [4681.4, -.2], t = -21 * PI / 180, d = [Math.cos(t), Math.sin(t)], a = [C[0] - d[0], C[1] - d[1]], b = [C[0] + d[0], C[1] + d[1]], g = W.H(C[0], -C[1]) + .1;
  const c = new Chantier(W, a, b, g, lite), m = c.m, S = o.tour, R = 5.4;
  // a pointed arch: half width w, sill y0, springing ys
  const ogive = (x, w, y0, ys, n = lite ? 5 : 9) => { const P = [[x - w, y0], [x + w, y0]]; for (let i = 0; i <= n; i++) { const q = i / n * PI / 3; P.push([x - w + 2 * w * Math.cos(q), ys + 2 * w * Math.sin(q)]); } for (let i = n - 1; i >= 0; i--) { const q = i / n * PI / 3; P.push([x + w - 2 * w * Math.cos(q), ys + 2 * w * Math.sin(q)]); } return P; };
  // the open ground floor, where Pascal stands, and the shaft above
  for (let f = 0; f < 4; f++) { const ry = f * PI / 2, hole = ogive(0, 2.3, -.9, 4.2); const S0 = new THREE.Shape([[-R, -1], [R, -1], [R, 9.4], [-R, 9.4]].map(p => new THREE.Vector2(...p))); S0.holes.push(new THREE.Path(hole.map(p => new THREE.Vector2(...p)))); c.add(S, c.metric(new THREE.ExtrudeGeometry(S0, { depth: .9, bevelEnabled: false }).translate(0, 0, R - .9).rotateY(ry))); }
  c.box(m.grey, -R, R, -1, .15, -R, R); c.box(m.shade, -R + .9, R - .9, 8.8, 9.4, -R + .9, R - .9); c.box(S, -R + .05, R - .05, 9.4, 49.6, -R + .05, R - .05);
  c.box(m.pale, -1.1, 1.1, .15, 1.7, -1.1, 1.1); c.inst('figC', m.white, 0, 1.7, 0, 3.2); yield;
  // the four faces
  for (let f = 0; f < 4; f++) { const ry = f * PI / 2, F = face(0, 0, ry), at = (g2, m2, u, y, out) => c.add(m2, g2.translate(u, y, out).rotateY(ry));
    const lancet = (x, w, y0, ys, { z = R, fill = m.hollow, bars = 1, hood = 1, louvre } = {}) => { const P = ogive(x, w, y0, ys), Q = ogive(x, w + .3, y0 - .15, ys); const sh = new THREE.Shape(Q.map(p => new THREE.Vector2(...p))); sh.holes.push(new THREE.Path(P.map(p => new THREE.Vector2(...p)))); at(new THREE.ExtrudeGeometry(sh, { depth: .45, bevelEnabled: false }), m.pale, 0, 0, z - .1); at(new THREE.ShapeGeometry(new THREE.Shape(P.map(p => new THREE.Vector2(...p)))), fill, 0, 0, z + .03);
      const top = ys + w * 1.73; if (bars) { at(new THREE.BoxGeometry(.16, ys + w * .7 - y0, .14), m.pale, x, (y0 + ys + w * .7) / 2, z + .12); for (const e of [-1, 1]) at(new THREE.TorusGeometry(w * .42, .08, 4, 14), m.pale, x + e * w * .45, ys + w * .25, z + .12); at(new THREE.TorusGeometry(w * .3, .08, 4, 14), m.pale, x, ys + w * 1.05, z + .12); }
      if (louvre) for (let y = y0 + .5; y < ys + .4; y += .75) at(new THREE.BoxGeometry(w * 2 - .1, .12, .5).rotateX(.6), m.lead, x, y, z + .12);
      if (hood) { for (const e of [-1, 1]) c.add(m.pale, limb([...xyz(F(x + e * (w + .42), z + .25 - 0), ys + .3)], [...xyz(F(x, z + .25), top + 1.3)], .13, .09, 5)); const [p, q] = F(x, z + .25); c.inst('urn', m.pale, p, top + 1.2, q, [.5, 1.1, .5]); } };
    const xyz = ([x, z], y) => [x, y, z];
    lancet(0, 1.35, 11.5, 18.5); lancet(0, 1.55, 24.5, 31);
    for (const x of [-1.55, 1.55]) lancet(x, 1.05, 37.5, 45.3, { louvre: 1 });
    for (const x of [-3.1, -2.45, 2.45, 3.1]) { at(new THREE.BoxGeometry(.14, 25, .2), m.pale, x, 23, R + .08); }
    for (const y of [9.4, 22.3, 35.6, 49.3]) { at(new THREE.BoxGeometry(2 * R + .7, .45, .6), m.pale, 0, y, R); for (let i = -6; i <= 6; i++) { const [p, q] = F(i * .66, R + .28); c.inst('m5tri', m.pale, p, y - .2, q, [.5, -.55, .1], ry); } }
    // the pierced balustrade and the gargoyles
    at(new THREE.BoxGeometry(2 * R, .22, .3), m.pale, 0, 51.1, R - .1); for (let x = -R + .5; x < R; x += .62) { const [p, q] = F(x, R - .1); c.inst('bal', m.pale, p, 49.5, q, [1.1, 1.5, 1.1]); }
    for (const x of [-2.4, 0, 2.4]) { const [p, q] = F(x, R), [r, s] = F(x, R + 1.5); c.add(S, limb([p, 49.2, q], [r, 49.45, s], .22, .1, 5)); c.add(S, ball(r, 49.5, s, .18)); }
  }
  yield;
  // the stepped buttresses of the corners, their niches and pinnacles
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (const [y0, y1, r] of [[-1, 9.4, 1.45], [9.4, 22.3, 1.2], [22.3, 35.6, 1], [35.6, 49.6, .82]]) { const x = sx * R, z = sz * R; c.box(S, x - r, x + r, y0, y1, z - r, z + r); c.mould(m.pale, c.rect(x - r, x + r, z - r, z + r), y1 - .25, [[0, 0], [.22, .1], [.22, .35], [-.2, .55]]);
    for (const [dx, dz, ry] of [[sx, 0, sx * PI / 2], [0, sz, sz > 0 ? 0 : PI]]) { const X = x + dx * (r + .05), Z = z + dz * (r + .05), y = y0 < 0 ? 4 : y0 + (y1 - y0) * .42; c.inst('cube', m.shade, X, y + 1.3, Z, [r * .9, 3, .06], ry); c.inst('cube', m.pale, X + dx * .2, y - .2, Z + dz * .2, [r, .3, .55], ry); c.inst('m5man', m.pale, X + dx * .25, y - .05, Z + dz * .25, [1.7, 2.2, 1.2], ry); c.inst('m5tri', m.pale, X + dx * .22, y + 2.7, Z + dz * .22, [r * 1.1, 1.4, .5], ry);
      c.inst('urn', m.pale, x + dx * (r - .1), y1 + .2, z + dz * (r - .1), [.9, 2.4, .9]); } }
  c.lid(m.lead, c.rect(-R, R, -R, R), 49.6);
  // the stair turret of one corner carrying Saint Jacques, the beasts of the evangelists on the others
  { const x = -R + .3, z = -R + .3; c.lathe(S, [[1.45, 49.4], [1.45, 53.6], [1.8, 53.9], [1.8, 54.3], [1.2, 54.5], [.9, 55.2], [.6, 55.4]], x, 0, z, 8); for (let i = 0; i < 8; i++) c.inst('urn', m.pale, x + Math.sin(i * TAU / 8) * 1.7, 54.3, z + Math.cos(i * TAU / 8) * 1.7, [.4, 1.3, .4]); c.inst('figB', m.pale, x, 55.4, z, [4.6, 4.6, 4.2], -PI * .75); c.add(m.pale, limb([x + .9, 55.4, z - .2], [x + .9, 59.8, z - .2], .06, .05, 5)); }
  c.inst('horse', m.pale, R - .6, 50.3, R - .6, [1.5, 1.4, 1.6], -PI / 4); c.inst('horse', m.pale, -R + .6, 50.3, R - .6, [1.4, 1.2, 1.5], -PI * .75);
  c.add(m.pale, ball(R - .5, 51.2, -R + .5, .55, .8, 1.2, .8)); for (const s of [-1, 1]) c.add(m.pale, limb([R - .5, 51.3, -R + .5], [R - .5 + s * 1.3, 52.7, -R + .5 + s * 1.3], .18, .03, 4));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) if (!(sx < 0 && sz < 0)) c.inst('urn', m.pale, sx * (R + .3), 49.8, sz * (R + .3), [1.4, 4, 1.4]);
  c.hedge(-R, -R, R, -R, 1.2); c.hedge(-R, R, R, R, 1.2); c.hedge(-R, -R, -R, R, 1.2); c.hedge(R, -R, R, R, 1.2);
  yield* c.finish(W.sceneM);
}

// ------------------------------------------------ fontaine Saint-Michel, against the gable of the first house of the boulevard
function* michel(W, lite) {
  const o = own(), a = [4305.4, -540.4], b = [4292.6, -531.9], c0 = new Chantier(W, a, b, 0, lite), g = c0.W.H(...c0.at(0, 3)) + .1, c = new Chantier(W, a, b, g, lite), m = c.m, S = m.lime, y0 = -3, w = 7.6;
  const front = .9, hole = c.arch(0, 2.9, 3.4, 11.4);
  c.ext(S, [[-w, y0], [w, y0], [w, 19], [-w, 19]], .2, front, [hole]); c.box(m.shade, -3, 3, 3.4, 14.4, .2, .68);
  for (const [r, t, d] of [[2.9, .5, 1.25], [3.4, .25, 1.05]]) c.ring(m.pale, 0, 11.4, r, t, front - .05, d);
  c.inst('mask', m.carve, 0, 14.3, 1.3, [1.3, 1.4, 1]);
  // the base and its inscribed panels
  for (const s of [-1, 1]) { c.box(m.pale, Math.min(s * 3, s * w), Math.max(s * 3, s * w), y0, 4.2, front, 1.9); c.mould(m.pale, c.rect(Math.min(s * 3, s * w), Math.max(s * 3, s * w), front, 1.9), 4, [[0, 0], [.2, .1], [.2, .35], [0, .4]]); }
  // four columns of red marble, each with a virtue of bronze above
  for (const x of [-6.6, -3.9, 3.9, 6.6]) { c.box(m.pale, x - .65, x + .65, 4.4, 5.6, front, 2.25); c.column(x, 5.6, 1.6, 8.8, .46, { shaft: 'drum', m: m.red, cap: m.pale }); c.box(S, x - .6, x + .6, 14.4, 15.9, front, 2.1); c.box(m.pale, x - .65, x + .65, 15.9, 16.3, front, 2.15); c.inst('figA', o.bronze, x, 16.3, 1.55, [3, 3.1, 2.6]); }
  for (const s of [-1, 1]) { c.box(m.rose, s * 5.25 - .75, s * 5.25 + .75, 6.2, 12.6, front, front + .1); c.inst('wreath', m.carve, s * 5.25, 13.4, front + .1, [.6, .6, .6]); c.box(m.green, s * 5.25 - .5, s * 5.25 + .5, 7, 11.8, front + .1, front + .14); }
  c.entab(c.rect(-w, w, .2, front + .35), 14.4, 1.5, { mods: 0 }); yield;
  // the attic: the dedication, the reliefs, the curved gable with the arms of the city
  c.box(S, -5, 5, 15.9, 20.4, .2, 1.15); c.box(m.rose, -2.9, 2.9, 17, 19.4, 1.15, 1.22); c.card(inscription('FONTAINE SAINT-MICHEL', 5.4, .75, '#d8cdb0', '#3b342a'), 0, 18.6, 5.4, .75, 1.25); c.card(inscription('SOUS LE RÈGNE DE NAPOLÉON III', 5.4, .5, '#d8cdb0', '#3b342a'), 0, 17.6, 5.4, .5, 1.25);
  for (const s of [-1, 1]) { c.inst('seat', m.carve, s * 4, 16.2, 1.4, 3.6, -s * .3); c.box(m.pale, s * 4.6 - .5, s * 4.6 + .5, 19, 20.4, .2, 1.45); }
  c.mould(m.pale, c.rect(-5.1, 5.1, .2, 1.2), 20.4, [[0, 0], [.35, .2], [.35, .55], [0, .6]]);
  c.ext(S, [[-4.4, 21], [4.4, 21], ...Array.from({ length: 9 }, (_, i) => [Math.cos(i * PI / 8) * 4.4, 21 + Math.sin(i * PI / 8) * 2.8])], .2, 1);
  c.add(m.pale, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 9 }, (_, i) => new V3(Math.cos(PI - i * PI / 8) * 4.5, 21 + Math.sin(i * PI / 8) * 2.9, 1.1))), 20, .24, 6));
  c.inst('wreath', m.carve, 0, 22.2, 1.15, [1.1, 1.3, 1]); for (const s of [-1, 1]) { c.inst('seat', m.carve, s * 2.6, 21, 1.1, 2.6, -s * .5); c.inst('figA', o.bronze, s * 5.8, 16.3, 1.0, 2.2); c.inst('urn', m.pale, s * 6.9, 19, .8, [1.2, 2, 1.2]); }
  c.box(S, -w, -5, 19, 19.6, .2, 1); c.box(S, 5, w, 19, 19.6, .2, 1); c.inst('urn', m.pale, 0, 23.9, .7, [1.4, 2.2, 1.4]); yield;
  // the archangel over the devil on his rock
  for (const [x, y, z, r, k] of [[0, 4.6, 1.2, 1.5, 0], [-1.3, 3.8, 1.5, 1.1, 1], [1.4, 3.9, 1.4, 1.2, 2], [.3, 5.5, 1, 1, 3], [-.7, 2.7, 2, 1, 4], [1, 2.6, 2.1, .9, 5]]) c.add(m.dark, new THREE.DodecahedronGeometry(r, 0).rotateY(k).scale(1, .75, .75).translate(x, y, z));
  c.inst('figD', o.bronze, 1.3, 6.3, 2.1, [3.6, 3.4, 3], .6, 0, 1.4);
  c.inst('wingA', o.bronze, .1, 6.2, 1.4, [5.4, 5.6, 5.4]); c.add(m.gold, limb([.55, 11.1, 1.6], [1.9, 13.1, 1.6], .08, .03, 5));
  // the water: from the rock it falls through three basins that widen
  c.box(m.pale, -3, 3, y0, 2.2, .2, 1.4);
  for (const [r, top, z] of [[2, 2.35, 1.3], [2.9, 1.6, 1.6], [4.2, .85, 1.9]]) { c.lathe(m.pale, [[r - .1, -1], [r - .1, top - .2], [r + .12, top - .1], [r + .12, top + .08], [r - .25, top + .08], [r - .25, top - .3]].map(([q, y]) => [q, y]), 0, 0, z, 28); c.cap(W.mat.water, Array.from({ length: 24 }, (_, i) => [Math.cos(i * TAU / 24) * (r - .24), z + Math.sin(i * TAU / 24) * (r - .24)]), top - .06);
    for (let i = -3; i <= 3; i++) { const t = i * .27, X = Math.sin(t), Z = Math.cos(t); c.add(m.water, new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new V3(X * r * .55, top + .7, z + Z * r * .55), new V3(X * r * .78, top + .75, z + Z * r * .78), new V3(X * r * .88, top - .05, z + Z * r * .88)), 6, .06, 4)); } }
  // the two winged lions that spout on either side
  for (const s of [-1, 1]) { const x = s * 5.9, z = 3, f = c.floor(x, z); c.box(m.pale, x - .85, x + .85, f - 1, 2, z - 1.2, z + 1.2); c.mould(m.pale, c.rect(x - .85, x + .85, z - 1.2, z + 1.2), 2, [[0, 0], [.15, .05], [.15, .25], [-.2, .3]]);
    c.add(o.bronze, ball(x, 2.9, z - .2, .55, .9, 1, 1.5)); c.add(o.bronze, limb([x, 3, z + .2], [x - s * .15, 4.2, z + .7], .38, .2, 8)); c.add(o.bronze, ball(x - s * .15, 4.3, z + .85, .32, 1, .95, 1.2)); for (const e of [-1, 1]) { c.add(o.bronze, limb([x + e * .3, 2.8, z + .4], [x + e * .35, 2.25, z + 1], .14, .1, 6)); c.add(o.bronze, limb([x + e * .25, 3.1, z - .3], [x + e * 1.1, 4.6, z - .8], .24, .03, 4)); c.add(o.bronze, limb([x + e * .5, 3.2, z - .5], [x + e * 1.2, 3.9, z - 1], .2, .03, 4)); }
    c.add(m.water, new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new V3(x - s * .2, 4.15, z + 1.15), new V3(x - s * 1.4, 3.8, z + 1.4), new V3(x - s * 2.6, .9, 2.6)), 10, .09, 5)); c.put(x, z, 1.2); }
  c.hedge(-4, 4.6, 4, 4.6, 1); c.hedge(-7.4, 1.4, 7.4, 1.4, 1);
  yield* c.finish(W.sceneM);
}

// ------------------------------------------------ Henri IV on the terre-plein of the Pont Neuf, looking towards the place Dauphine
function* henri(W, lite) {
  const o = own(), X = 4113, N = -106, t = 101 * PI / 180, hx = Math.sin(t), hn = Math.cos(t), c = new Chantier(W, [X + hn, N - hx], [X - hn, N + hx], W.H(X, -N) + .1, lite), m = c.m;
  c.box(m.grey, -2.4, 2.4, -.8, .25, -3.8, 3.8); c.box(m.grey, -2, 2, -.8, .5, -3.4, 3.4);
  const P = c.rect(-1.35, 1.35, -2.6, 2.6); c.mould(o.marble, P, .5, [[.3, 0], [.3, .5], [.05, .7], [0, .8], [0, 3.9], [.15, 4.05], [.34, 4.2], [.34, 4.45], [-.1, 4.5]]); c.lid(o.marble, c.rect(-1.25, 1.25, -2.5, 2.5), 5);
  for (const s of [-1, 1]) { c.box(o.bronze, Math.min(s * 1.35, s * 1.42), Math.max(s * 1.35, s * 1.42), 1.7, 3.8, -1.9, 1.9); for (let i = 0; i < 9; i++) c.inst('m5man', o.bronze, s * 1.45, 1.85, -1.6 + i * .4, [1.2, 1.4 + i % 3 * .15, .7], s * PI / 2); }
  c.card(inscription('HENRICO MAGNO', 2.3, .4, '#d9d4c6', '#2c2924'), 0, 3.6, 2.3, .4, 2.62);
  const s = 2.75; c.box(o.bronze, -.65, .65, 5, 5.14, -2.3, 2); c.add(o.bronze, equestrian({ armour: 1 }).scale(s, s, s).rotateY(-PI / 2).translate(0, 5.14, 0));
  for (let i = -5; i <= 5; i++) for (const e of [-1, 1]) c.bar(m.iron, e * 2.9, -.3, 1.15, i * .86, .035);
  for (let i = -3; i <= 3; i++) for (const e of [-1, 1]) c.bar(m.iron, i * .96, -.3, 1.15, e * 4.3, .035);
  for (const e of [-1, 1]) { c.box(m.iron, e * 2.9 - .03, e * 2.9 + .03, 1, 1.06, -4.3, 4.3); c.box(m.iron, -2.9, 2.9, 1, 1.06, e * 4.3 - .03, e * 4.3 + .03); }
  c.hedge(0, -3, 0, 3, 2.2);
  yield* c.finish(W.sceneM);
}

export const MORE = [
  { x: 4946, n: -175, f: hotel, name: 'Hôtel de Ville', at: [4866, -150], r: 40, e: 90 }, { x: 4938, n: 291, f: pompidou, name: 'Centre Pompidou', at: [4862, 290], r: 50, e: 100 },
  { x: 5899, n: -265, f: vosges, name: 'Place des Vosges', at: [5899, -325], r: 55, e: 95 }, { x: 4681, n: 0, f: jacques, name: 'Tour Saint-Jacques', at: [4650, -15], e: 30 },
  { x: 4299, n: -536, f: michel, name: 'Fontaine Saint-Michel', at: [4308, -515], e: 30 }, { x: 4113, n: -106, f: henri, name: 'Henri IV, Pont Neuf', at: [4098, -100], e: 30 },
];

// What these take the place of in the plan: s still solid, but no longer drawn
export const HIDE = {
  // Hôtel de Ville; Centre Pompidou; tour Saint-Jacques
  t1244: { s: [20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33] }, t1386: { s: [44] }, t1314: { s: [98] },
  // the houses round the place des Vosges
  t1247: { s: [54, 55, 57, 58, 59, 83, 86, 87, 88, 89] }, t1248: { s: [19, 20, 25, 26, 27, 69] }, t1176: { s: [17, 115, 117, 118, 119, 120, 121, 122] }, t1177: { s: [71, 73, 74, 97] },
};
// the plain basins of the plan where the fountains of the place des Vosges and of Saint-Michel stand
export const ROUND = [...BASINS, [4302, -532]];
