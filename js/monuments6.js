// The east: colonne de Juillet, Opéra Bastille, place de la République, place de la Nation and the barrière du Trône,
// gare de Lyon, the gate of the Père-Lachaise, the four towers of the BnF. Places and sizes come from the footprints of the city plan.
import * as THREE from 'three';
import * as T from './tex.js';
import { Chantier, inscription, stone, limb, ball } from './monkit.js';
const PI = Math.PI, TAU = PI * 2, V3 = THREE.Vector3;

let OWN = null; const own = () => OWN ||= {
  marble: stone('m6-marble', 0xdcd8ce, { rough: .4, glow: .25, dirt: .6 }), bronze: stone('m6-bronze', 0x3f5347, { rough: .42, metal: .45, glow: .2 }),
  brown: stone('m6-brown', 0x4a4a38, { rough: .4, metal: .55, glow: .2 }), granite: stone('m6-granite', 0x9a9a96, { joint: [.9, 1.8], rough: .6, glow: .18, dirt: .4 }),
  clad: stone('m6-clad', 0xb4b6b4, { joint: [1.8, 1.8, .4], rough: .45, metal: .25, glow: .14, dirt: .3 }), frame: stone('m6-frame', 0xd2d5d6, { rough: .35, metal: .5, glow: .2, dirt: .2 }),
  curtain: stone('m6-curtain', 0x50697a, { rough: .1, metal: .55, glow: .12, dirt: .15 }), bnf: stone('m6-bnf', 0x7f9aab, { rough: .08, metal: .6, glow: .1, dirt: .1 }),
  wood: stone('m6-wood', 0xb07c48, { rough: .5, glow: .4, dirt: .2 }),
  clock: (() => { const c = T.cv(256, 256), x = c.getContext('2d'); x.fillStyle = '#f3eedc'; x.fillRect(0, 0, 256, 256); x.strokeStyle = '#1d2a4a'; x.lineWidth = 9; for (const r of [120, 80]) { x.beginPath(); x.arc(128, 128, r, 0, 7); x.stroke(); }
    x.fillStyle = '#1d2a4a'; x.font = '700 24px Georgia,serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; 'XII I II III IV V VI VII VIII IX X XI'.split(' ').forEach((t, i) => x.fillText(t, 128 + Math.sin(i * PI / 6) * 100, 128 - Math.cos(i * PI / 6) * 100));
    x.lineWidth = 11; x.beginPath(); x.moveTo(128, 128); x.lineTo(84, 102); x.stroke(); x.lineWidth = 6; x.beginPath(); x.moveTo(128, 128); x.lineTo(175, 80); x.stroke(); return new THREE.MeshStandardMaterial({ map: T.tex(c, true, 8), roughness: .6, emissive: 0x6a5f40 }); })(),
};

// ------------------------------------------------ small helpers
// a building site at x, n on the map, its front turned towards (fe, fn); x of the frame to the right of who looks at it
const chantier = (W, lite, x, n, fe, fn, y) => { const l = Math.hypot(fe, fn); fe /= l; fn /= l; return new Chantier(W, [x + fn, n - fe], [x - fn, n + fe], y ?? W.H(x, -n) + .1, lite); };
const circle = (r, n, cx = 0, cz = 0, a0 = 0) => Array.from({ length: n }, (_, i) => [cx + Math.cos(a0 + i * TAU / n) * r, cz + Math.sin(a0 + i * TAU / n) * r]);
const sq = (c, m, r, y0, y1, x = 0, z = 0) => c.box(m, x - r, x + r, y0, y1, z - r, z + r);
const cyl = (c, m, x, y0, y1, z, r0, r1 = r0, n = 24) => c.add(m, c.metric(new THREE.CylinderGeometry(r1, r0, y1 - y0, c.lite ? Math.ceil(n * .65) : n, 1).translate(x, (y0 + y1) / 2, z)));
// a ring of collisions round a centre
const fence = (c, r, x = 0, z = 0) => { for (let i = 0, n = Math.ceil(TAU * r / 1.4); i < n; i++) c.put(x + Math.cos(i * TAU / n) * r, z + Math.sin(i * TAU / n) * r, .8); };
// a lion walking towards +z, 1 unit at the shoulder
function lion(c, m, x, y, z, s, ry = 0) {
  const g = [ball(0, .66, 0, .3, .85, .9, 1.7, 10, 7), ball(0, .76, .36, .3, 1, 1.05, 1, 10, 7), ball(0, 1.04, .56, .27, 1.05, 1.1, .8, 10, 7), ball(0, 1.02, .74, .17, .9, .95, 1.15, 8, 6), ball(0, .94, .9, .09, 1, .8, 1, 6, 4)];
  for (const e of [-1, 1]) g.push(limb([e * .18, .6, .4], [e * .2, .05, .52 + e * .12], .11, .07, 6), limb([e * .18, .62, -.36], [e * .2, .05, -.42 - e * .14], .13, .07, 6), ball(e * .2, .04, .56 + e * .12, .09, 1, .6, 1.4, 6, 4), ball(e * .13, 1.22, .62, .06, 1, 1.2, .7, 6, 4));
  g.push(limb([0, .7, -.5], [.1, .42, -.82], .05, .035, 5), limb([.1, .42, -.82], [.28, .66, -.98], .035, .03, 5), ball(.28, .68, -.99, .07, 1, 1.3, 1, 6, 4));
  for (const q of g) c.add(m, q.scale(s, s, s).rotateY(ry).translate(x, y, z));
}
const line = (c, m, a, b, r, r2 = r, n = 6) => c.add(m, limb(a, b, r, r2, n));

// ------------------------------------------------ colonne de Juillet: white marble drum, bronze column, the Génie de la Liberté in gilt
function* juillet(W, lite) {
  const o = own(), c = chantier(W, lite, 6162.4, -537.4, -1, .18), m = c.m, W0 = o.marble, B = o.brown;
  cyl(c, m.grey, 0, -1.5, .7, 0, 9.3, 9.1, 36); cyl(c, W0, 0, .7, 3.4, 0, 8.6, 8.6, 36); cyl(c, W0, 0, 3.4, 4, 0, 9.1, 9.1, 36); c.lid(W0, circle(9.1, lite ? 24 : 36), 4);
  for (let i = 0; i < 16; i++) { const a = i * TAU / 16; c.inst('mask', m.gold, Math.sin(a) * 8.62, 1.7, Math.cos(a) * 8.62, [.7, .8, .5], a); c.inst('cube', W0, Math.sin(a + .196) * 8.65, 2.05, Math.cos(a + .196) * 8.65, [.5, 2.7, .25], a + .196); }
  for (let i = 0, n = lite ? 36 : 72; i < n; i++) { const a = i * TAU / n; c.bar(m.iron, Math.sin(a) * 8.9, 4, 5.1, Math.cos(a) * 8.9, .05); } c.add(m.iron, new THREE.TorusGeometry(8.9, .07, 4, 48).rotateX(PI / 2).translate(0, 5.1, 0));
  // square plinth of white marble, then the bronze pedestal with its lion
  sq(c, W0, 3.7, 4, 5); sq(c, W0, 3.35, 5, 8.2); c.mould(W0, c.rect(-3.35, 3.35, -3.35, 3.35), 8.2, [[0, 0], [.45, .2], [.45, .55], [-.2, .75]]); c.lid(W0, c.rect(-3.3, 3.3, -3.3, 3.3), 8.9);
  sq(c, B, 2.55, 8.9, 14.2); c.mould(B, c.rect(-2.55, 2.55, -2.55, 2.55), 9, [[.35, 0], [.35, .4], [0, .7]]); c.mould(B, c.rect(-2.55, 2.55, -2.55, 2.55), 13.6, [[0, 0], [.4, .25], [.4, .55], [-.2, .7]]); c.lid(B, c.rect(-2.5, 2.5, -2.5, 2.5), 14.3);
  lion(c, m.gold, 0, 9.9, 2.75, 1.7, PI / 2); c.card(inscription('27 · 28 · 29  JUILLET  1830', 4.6, .6, '#2f3b31', '#e8bd55'), 0, 12.9, 4.6, .6, 2.6);
  for (const a of [PI / 2, PI, -PI / 2]) { const s = Math.sin(a), k = Math.cos(a); c.inst('wreath', m.gold, s * 2.62, 11.5, k * 2.62, [1.3, 1.3, .6], a); c.inst('swag', m.gold, s * 2.66, 13.2, k * 2.66, [3.6, 2.2, 1], a); }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const x = sx * 2.75, z = sz * 2.75, ry = Math.atan2(sx, sz); c.add(B, ball(x, 9.75, z, .36, .9, 1, 1.2)); line(c, B, [x, 9.9, z], [x + sx * .28, 10.55, z + sz * .28], .17, .1); c.add(B, ball(x + sx * .3, 10.65, z + sz * .3, .14)); line(c, B, [x, 9.85, z], [x - sx * .5, 10.5, z - sz * .5], .16, .02); c.inst('cube', B, x, 9.3, z, [.45, .5, .45], ry); } yield;
  // the shaft: three lengths parted by collars, the names of the dead in gilt letters, lions' heads on the collars
  cyl(c, B, 0, 14.3, 15.2, 0, 2.45, 2.0); cyl(c, B, 0, 15.2, 39, 0, 1.85, 1.6, 32);
  const R = y => 1.85 - .25 * (y - 15.2) / 23.8;
  for (const y of [15.3, 22.8, 30.6, 38.4]) { cyl(c, B, 0, y, y + .75, 0, R(y) + .28); c.add(m.gold, new THREE.TorusGeometry(R(y) + .28, .09, 4, 28).rotateX(PI / 2).translate(0, y + .75, 0)); if (y < 38) for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 4; c.inst('mask', m.gold, Math.sin(a) * (R(y) + .3), y - .05, Math.cos(a) * (R(y) + .3), [.55, .65, .7], a); } }
  for (const [y0, y1] of [[16.5, 22.4], [24, 30.2], [31.8, 38]]) for (let y = y0; y < y1; y += lite ? .7 : .36) for (let i = 0; i < 16; i++) { if (i % 4 == 3) continue; const a = i * TAU / 16 + .2, r = R(y) + .01; c.inst('cube', m.gold, Math.sin(a) * r, y, Math.cos(a) * r, [.34 + (i * 7 + (y * 9 | 0)) % 3 * .08, .11, .04], a); }
  c.inst('cor', m.gold, 0, 39, 0, 1.75); sq(c, B, 2.55, 42.4, 42.9); c.mould(m.gold, c.rect(-2.55, 2.55, -2.55, 2.55), 42.9, [[0, 0], [.18, .1], [.18, .3], [-.3, .4]]); c.lid(B, c.rect(-2.5, 2.5, -2.5, 2.5), 43.3);
  for (let i = -3; i <= 3; i++) for (const s of [-1, 1]) { c.inst('bal', m.gold, i * .78, 43.3, s * 2.4, [.9, .9, .9]); c.inst('bal', m.gold, s * 2.4, 43.3, i * .78, [.9, .9, .9]); }
  for (const s of [-1, 1]) { c.box(m.gold, -2.55, 2.55, 44.2, 44.34, s * 2.4 - .08, s * 2.4 + .08); c.box(m.gold, s * 2.4 - .08, s * 2.4 + .08, 44.2, 44.34, -2.55, 2.55); }
  cyl(c, B, 0, 43.3, 45.2, 0, 1.3, 1.15, 16); c.lathe(m.gold, [[1.45, 45.2], [1.3, 45.6], [.7, 45.95], [.35, 46.1]], 0, 0, 0, 20); c.add(m.gold, ball(0, 46.55, 0, .62, 1, 1, 1, 14, 10));
  // the Génie: on one foot, wings spread, the torch of civilisation in one hand, the broken chains in the other
  const gy = 46.95, gs = 4.1; c.inst('wingA', m.gold, 0, gy, 0, gs);
  line(c, m.gold, [-.205 * gs, gy + 1.0 * gs, .05 * gs], [-.21 * gs, gy + 1.17 * gs, .05 * gs], .08, .14); c.add(m.lamp, new THREE.ConeGeometry(.22, .7, 8).translate(-.21 * gs, gy + 1.25 * gs, .05 * gs));
  for (let i = 0; i < 6; i++) c.add(m.gold, new THREE.TorusGeometry(.13, .035, 4, 8).rotateY(i % 2 * PI / 2).translate(.385 * gs, gy + .8 * gs - i * .2, .13 * gs));
  fence(c, 9.4);
  yield* c.finish(W.sceneM);
}

// the footprint i of the plan's tile that holds (x, n), in the frame of c, with its height above c's floor
function plan(W, c, x, n, i) { const r = W.chunks[W.key(x, -n)]?.b?.[i]; if (!r) return null; const R = r[4], P = []; for (let k = 0; k < R.length; k += 2) P.push(c.to(R[k] / 10, -R[k + 1] / 10)); return { P, top: (r[3] + r[1]) / 10 - c.y }; }

// ------------------------------------------------ Opéra Bastille: the curved front of glass on its granite base, the square arch before it, the grey blocks behind
function* opera(W, lite) {
  const o = own(), c = chantier(W, lite, 6247, -627, -.695, .719, W.H(6216, 596) + .1), m = c.m, R = 39.5, n = lite ? 18 : 30, a0 = -.82, a1 = 1.1;
  const P = (a, r) => [Math.sin(a) * r, Math.cos(a) * r], arc = (r0, r1, y0, y1, mat, top) => { for (let i = 0; i < n; i++) { const a = a0 + (a1 - a0) * i / n, b = a0 + (a1 - a0) * (i + 1) / n, Q = [P(a, r1), P(b, r1), P(b, r0), P(a, r0)]; c.prism(mat, Q, y0, y1); if (top) c.cap(top, Q, y1); } };
  arc(30, R, -2, 4.2, o.granite, o.granite); arc(30, R - .5, 4.2, 22, o.curtain); arc(30, R + .1, 22, 23.2, o.clad, o.clad); arc(26, R - 4, 23.2, 29, o.curtain); arc(26, R - 3.6, 29, 30.4, o.clad, o.clad);
  for (const y of [7.7, 11.3, 14.9, 18.5]) arc(R - .7, R - .3, y, y + .28, o.frame, o.frame);
  for (let i = 0; i <= n * 3; i++) { const a = a0 + (a1 - a0) * i / (n * 3), [x, z] = P(a, R - .45); c.inst('cube', o.frame, x, 13.1, z, [.12, 17.8, .16], a); if (i % 2 == 0) { const [u, v] = P(a, R - 3.95); c.inst('cube', o.frame, u, 26.1, v, [.14, 5.8, .14], a); } if (i % 6 == 3) { const [u, v] = P(a, R + .03); c.inst('cube', m.hollow, u, 1.4, v, [2.4, 2.8, .1], a); } } yield;
  // the ends of the drum
  for (const a of [a0, a1]) { const [x, z] = P(a, 34.7); c.inst('cube', o.clad, x, 13, z, [.6, 26, 9.8], a); }
  // the steps up to the first floor, on the axis of the column
  const am = .1, [X, Z] = c.at(...P(am, R)), [X1, Z1] = c.at(...P(am, R + 1)), A = chantier(W, lite, X, -Z, X1 - X, Z - Z1, c.y);
  for (let i = 0; i < 24; i++) A.box(o.granite, -11, 11, -1.5, 4.2 * (24 - i) / 24, i * .34, (i + 1) * .34);
  A.box(m.hollow, -8, 8, 4.2, 8.6, -.1, .15); for (let x = -8; x <= 8; x += 2) A.box(o.frame, x - .08, x + .08, 4.2, 8.6, .1, .25);
  // the granite arch, standing free before the glass
  for (const s of [-1, 1]) A.box(o.granite, s * 7.2 - 1.4, s * 7.2 + 1.4, -1, 17, 2, 4.6); A.box(o.granite, -8.6, 8.6, 17, 20, 2, 4.6); A.box(o.clad, -8.6, 8.6, 20, 20.35, 1.9, 4.7);
  A.card(inscription('OPÉRA BASTILLE', 11, 1.3, '#96968f', '#2a2c30'), 0, 18.5, 11, 1.3, 4.66);
  for (const s of [-1, 1]) A.hedge(s * 7.2 - .8, 3.3, s * 7.2 + .8, 3.3, 1.2); A.hedge(-11, 8, 11, 8, 1);
  for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n, [x, z] = P(a, R + .3); c.put(x, z, 1.6); } yield* A.finish(W.sceneM);
  // the great blocks of the stage, the workshops and the wings: grey cladding, strips of glass
  for (const i of [33, 34, 35, 54, 55, 56, 57, 58, 59, 60, 61, 62, 63, 64, 71, 72]) { const q = plan(W, c, 6247, -627, i); if (!q) continue; const { P: Q, top } = q; c.prism(o.clad, Q, -2, top); c.cap(m.lead, Q, top);
    if (top > 10) for (const k of [.28, .72]) c.mould(o.curtain, Q, top * k, [[.04, 0], [.04, 2.2]]); c.mould(o.frame, Q, top - .5, [[0, 0], [.25, .1], [.25, .6], [-.2, .7]]); }
  yield* c.finish(W.sceneM);
}

// ------------------------------------------------ place de la République: Marianne on her column of stone, the three virtues, the bronze reliefs, the lion and the urn
function* republique(W, lite) {
  const o = own(), c = chantier(W, lite, 5773.5, 1056.8, -.5, -.87), m = c.m, S = m.lime, B = o.bronze, n = lite ? 24 : 40;
  for (const [r, y] of [[9, .22], [8.3, .44], [7.6, .66]]) { cyl(c, m.grey, 0, -1, y, 0, r, r, 40); c.lid(m.grey, circle(r, n), y); }
  // the drum of the reliefs
  cyl(c, S, 0, .6, 1.5, 0, 6.3, 6.1); cyl(c, S, 0, 1.5, 4.2, 0, 5.6); cyl(c, m.pale, 0, 4.2, 4.6, 0, 5.8, 6.1); cyl(c, m.pale, 0, 4.6, 5, 0, 6.1); c.lid(m.pale, circle(6.1, n), 5);
  for (let i = 0; i < 12; i++) { const a = (i + .5) * TAU / 12, s = Math.sin(a), k = Math.cos(a); c.inst('cube', B, s * 5.62, 2.85, k * 5.62, [2.4, 2.2, .12], a); for (let j = 0; j < 6; j++) c.inst(['figA', 'figC', 'figB', 'figD'][(i + j * 3) % 4], B, s * 5.73 + k * (j - 2.5) * .36, 1.85, k * 5.73 - s * (j - 2.5) * .36, [1.3, 1.5 + (i + j) % 3 * .2, .6], a); } yield;
  // the second drum and the three seated statues: Liberté, Égalité, Fraternité
  cyl(c, S, 0, 5, 6.2, 0, 4.4, 4.2); cyl(c, S, 0, 6.2, 9.4, 0, 3.1); cyl(c, m.pale, 0, 9.4, 10.1, 0, 3.4, 3.6);
  for (const a of [0, TAU / 3, -TAU / 3]) { const s = Math.sin(a), k = Math.cos(a); c.inst('cube', m.pale, s * 3.5, 5.6, k * 3.5, [2.6, 1.2, 2.2], a); c.inst('seat', m.white, s * 3.55, 6.2, k * 3.55, [4.2, 4.1, 3.6], a); }
  for (const [i, t] of ['LIBERTÉ', 'ÉGALITÉ', 'FRATERNITÉ'].entries()) { const a = [-TAU / 3, TAU / 3, 0][i]; c.add(inscription(t, 2.4, .5, '#cdc0a3', '#4a4030'), new THREE.PlaneGeometry(2.4, .5).translate(0, 5.6, 4.62).rotateY(a)); }
  // the pedestal that bears the Republic, garlanded, its dedication in front
  cyl(c, S, 0, 10.1, 10.8, 0, 2.7, 2.5); cyl(c, S, 0, 10.8, 14.4, 0, 2.15, 1.85); cyl(c, m.pale, 0, 14.4, 15, 0, 2.1, 2.3); cyl(c, m.pale, 0, 15, 15.5, 0, 2.3, 2.0); c.lid(m.pale, circle(2.3, n), 15);
  for (let i = 0; i < 6; i++) { const a = i * TAU / 6; c.inst('swag', m.carve, Math.sin(a) * 2.08, 14, Math.cos(a) * 2.08, [2, 1.8, 1], a); c.inst('wreath', m.carve, Math.sin(a) * 2.13, 12, Math.cos(a) * 2.13, [.7, .7, .5], a); }
  c.add(inscription('À LA GLOIRE DE LA RÉPUBLIQUE', 3.2, .42, '#cdc0a3', '#4a4030'), new THREE.PlaneGeometry(3.2, .42).translate(0, 11.3, 2.3)); yield;
  // Marianne, nine metres and a half of bronze: the olive branch raised, the tables of the Rights of Man, the sword at her side, the Phrygian cap
  const s = 8.6, y = 15.5; c.inst('figC', B, 0, y, 0, s);
  const hx = -.205 * s, hy = y + 1.055 * s, hz = .05 * s; line(c, B, [hx, hy - .3, hz], [hx - .5, hy + 1.3, hz], .07, .04); for (let i = 0; i < 12; i++) c.add(B, ball(hx - .08 * i * .6 + (i % 2 ? .24 : -.24), hy + .2 + i * .09, hz, .14, .5, 1.6, .4, 6, 4));
  c.box(B, 1.1, 2.3, y + 4.6, y + 6.3, .9, 1.15); c.card(inscription('DROITS', 1, .34, '#3f5347', '#cfd8c4'), 1.7, y + 5.85, 1, .34, 1.16); c.card(inscription('DE L’HOMME', 1.1, .3, '#3f5347', '#cfd8c4'), 1.7, y + 5.35, 1.1, .3, 1.16);
  line(c, B, [1.0, y + 4.8, .2], [2.0, y + 1.6, -.2], .12, .06); c.add(B, ball(0, y + .99 * s, -.02 * s, .075 * s, 1, .9, 1.1)); c.add(B, ball(0, y + 1.04 * s, .02 * s, .035 * s));
  // the lion guarding the urn of universal suffrage
  c.box(m.pale, -1.7, 1.7, .6, 2.1, 5.4, 8); c.mould(m.pale, c.rect(-1.7, 1.7, 5.4, 8), 2.1, [[0, 0], [.18, .08], [.18, .28], [-.2, .36]]); c.lid(m.pale, c.rect(-1.65, 1.65, 5.45, 7.95), 2.45);
  lion(c, B, .25, 2.45, 6.7, 2.1, PI / 2); c.box(B, -1.55, -.85, 2.45, 3.9, 6.3, 7); c.card(inscription('SUFFRAGE UNIVERSEL', .7, .2, '#3f5347', '#e8bd55'), -1.2, 3.5, .7, .2, 7.01);
  fence(c, 9.2);
  yield* c.finish(W.sceneM);
}

// ------------------------------------------------ Dalou's Triomphe de la République: she stands on a globe on a car drawn by two lions, in the middle of its basin
function* nation(W, lite) {
  const o = own(), c = chantier(W, lite, 8124, -1069, -1, .27), m = c.m, B = o.bronze, n = lite ? 32 : 56;
  // the basin
  const ring = r => circle(r, n); c.mould(m.pale, ring(17), 0, [[.5, -.8], [.5, .5], [.3, .72], [-.4, .72], [-.6, .5], [-.6, -.2]]); c.cap(W.mat.water, ring(16.5), .45); c.cap(m.shade, ring(16.5), .15);
  cyl(c, m.grey, 0, -.5, .9, 0, 8.2, 7.6, 32); c.lid(m.grey, circle(7.6, 32), .9); cyl(c, m.lime, 0, .9, 1.9, 0, 6.6, 6.2, 32); c.lid(m.lime, circle(6.2, 32), 1.9);
  for (let i = 0; i < 12; i++) { const a = i * TAU / 12, s = Math.sin(a), k = Math.cos(a); c.add(m.water, new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new V3(s * 14.5, .5, k * 14.5), new V3(s * 11.5, 3.6, k * 11.5), new V3(s * 8.8, .5, k * 8.8)), 10, .08, 4)); } yield;
  // the car and its wheels
  const y = 1.9; c.box(B, -1.9, 1.9, y + 1, y + 2.2, -3.4, 1); c.box(B, -1.5, 1.5, y + 2.2, y + 2.8, -3, .4);
  for (const s of [-1, 1]) { const x = s * 2.15; c.add(B, new THREE.TorusGeometry(1.45, .2, 6, 20).rotateY(PI / 2).translate(x, y + 1.45, -1.4)); for (let i = 0; i < 4; i++) c.add(B, new THREE.BoxGeometry(.14, 2.8, .14).rotateX(i * PI / 4).translate(x, y + 1.45, -1.4)); c.add(B, ball(x, y + 1.45, -1.4, .3)); c.inst('wreath', B, s * 1.93, y + 1.7, .2, [.6, .6, .4], s * PI / 2); }
  // the globe and the Republic, the fasces at her side
  c.add(B, ball(0, y + 4.0, -1.3, 1.25, 1, 1, 1, 18, 12)); c.add(B, new THREE.TorusGeometry(1.27, .07, 4, 32).rotateX(PI / 2).translate(0, y + 4, -1.3));
  const gy = y + 5.2; c.inst('figB', B, 0, gy, -1.3, 4.6); c.add(B, ball(0, gy + 4.55, -1.35, .36, 1, .9, 1.1)); line(c, B, [.9, gy, -1], [.75, gy + 2.6, -1], .2, .2, 8); c.add(B, ball(.75, gy + 2.7, -1, .24));
  // the lions abreast, the genius of Liberty between them with the torch, reins
  for (const s of [-1, 1]) { lion(c, B, s * 1.55, y, 3.6, 2.25); line(c, B, [s * 1.4, y + 2.1, 4.6], [s * .3, y + 3.2, .4], .05); }
  c.inst('wingA', B, 0, y + 1.9, 2.1, 2.9); c.add(m.gold, new THREE.ConeGeometry(.17, .55, 7).translate(-.6, y + 5.25, 2.25)); line(c, B, [0, y, 2.1], [0, y + 2, 2.1], .25, .2);
  // Labour, the blacksmith with his hammer, and Justice push at the wheels; Peace follows, scattering; children about them
  c.inst('figD', B, -3.2, y, -.6, 3.7, .25); line(c, B, [-3.7, y + 2, -.2], [-3.9, y + 3.6, -.6], .08); c.box(B, -4.3, -3.5, y + 3.5, y + 3.95, -.85, -.35);
  c.inst('figA', B, 3.2, y, -.6, 3.7, -.25); line(c, B, [3.6, y + 2.2, .1], [3.6, y + 4.2, .1], .06);
  c.inst('figB', B, 0, y, -4.6, 3.6, PI); c.inst('figA', B, -1.3, y, -4.2, 2, PI * .8); c.inst('figC', B, 1.3, y, -4.2, 1.9, -PI * .8); c.inst('figD', B, -3.6, y, -2.2, 1.7, -.6); c.inst('figD', B, 3.5, y, -2.2, 1.7, .6);
  for (let i = 0; i < 16; i++) c.add(B, ball(Math.sin(i * 2.3) * 2, y + .15, -3.6 + Math.cos(i * 1.7) * .9, .24, 1.3, .7, 1.3, 6, 4));
  fence(c, 17.6);
  yield* c.finish(W.sceneM);
}

// ------------------------------------------------ barrière du Trône: two columns of thirty metres, Philippe Auguste to the north, Saint Louis to the south
function* trone(W, lite, x, n, who) {
  const o = own(), c = chantier(W, lite, x, n, -.99, .14), m = c.m, S = m.lime;
  // the base: a cross of stone with a door in each arm
  c.box(S, -5.4, 5.4, -1, 5, -2.8, 2.8); c.box(S, -2.8, 2.8, -1, 5, -5.4, 5.4);
  for (const [a, x0, z0] of [[0, 0, 5.4], [PI, 0, -5.4], [PI / 2, 5.4, 0], [-PI / 2, -5.4, 0]]) { c.open(x0, .1, z0, 1.7, 3.4, a, { m: m.pale, g: m.door, sash: 0 }); c.inst('cube', m.pale, x0, 5.45, z0 - Math.sign(z0) * .25, [Math.abs(z0) ? 6 : .7, .5, Math.abs(z0) ? .7 : 6]); }
  for (const P of [c.rect(-5.4, 5.4, -2.8, 2.8), c.rect(-2.8, 2.8, -5.4, 5.4)]) { c.mould(m.pale, P, 4.5, [[0, 0], [.3, .2], [.3, .5], [-.3, .7]]); c.lid(m.pale, P, 5.2); }
  sq(c, S, 2.7, 5.2, 6.2); sq(c, S, 2.15, 6.2, 9.6); c.mould(m.pale, c.rect(-2.15, 2.15, -2.15, 2.15), 9.6, [[0, 0], [.35, .2], [.35, .5], [-.2, .7]]); c.lid(m.pale, c.rect(-2.1, 2.1, -2.1, 2.1), 10.3);
  for (const [a, x0, z0] of [[0, 0, 1], [PI, 0, -1], [PI / 2, 1, 0], [-PI / 2, -1, 0]]) { c.inst('wingA', m.relief, x0 * 2.18, 6.5, z0 * 2.18, [2.4, 2.8, .6], a); c.inst('wreath', m.carve, x0 * 2.2, 8.9, z0 * 2.2, [.5, .5, .4], a); }
  // the column: fluted, ringed with carved bands, Victories halfway up
  c.inst('base', m.pale, 0, 10.3, 0, 1.55); c.inst('shaft', S, 0, 11.8, 0, [1.55, 15.4, 1.55]);
  for (const y of [12.8, 18.2]) cyl(c, m.carve, 0, y, y + .8, 0, 1.72); for (let i = 0; i < 4; i++) { const a = i * PI / 2; c.inst('figA', m.relief, Math.sin(a) * 1.62, 13.6, Math.cos(a) * 1.62, [2.6, 3.6, .7], a); }
  c.inst('cor', m.carve, 0, 27.2, 0, 1.45); sq(c, m.pale, 1.95, 30.1, 30.55); cyl(c, m.pale, 0, 30.55, 31.2, 0, 1.3, 1.1);
  // the king in bronze-green, crowned: Philippe Auguste holds a sword, Saint Louis the hand of justice
  c.inst(who ? 'figC' : 'figB', o.bronze, 0, 31.2, 0, 3.8); c.add(o.bronze, new THREE.CylinderGeometry(.3, .24, .28, 8, 1, true).translate(0, 31.2 + 3.95, 0));
  c.add(o.bronze, limb([0, 33.8, -.3], [0, 31.3, -.9], .5, .85, 8)); line(c, o.bronze, who ? [-.8, 35.2, .2] : [.6, 33.6, .5], who ? [-.85, 36.4, .2] : [.6, 31.2, .7], .06);
  fence(c, 5.6);
  yield* c.finish(W.sceneM);
}

// ------------------------------------------------ gare de Lyon: the long front of stone on the place Louis-Armand and the clock tower of 67 metres
function* lyon(W, lite) {
  const o = own(), a = [6490.2, -1415.4], b = [6441, -1475.7], g = Math.min(W.H(a[0], -a[1]), W.H(b[0], -b[1]), W.H(6466, 1446)) + .1, c = new Chantier(W, a, b, g, lite), m = c.m, S = m.lime, P = m.pale, L = c.len / 2, D = -16;
  c.box(S, -L, L, -2, 18, D, -.6); c.box(m.hollow, -L + .5, L - .5, .2, 6, -.6, -.55);
  // ground floor: banded stone pierced by arches
  const bays = 11, bw = 2 * L / bays, X = i => -L + bw * (i + .5);
  c.ext(m.rust, [[-L, -2], [L, -2], [L, 6.6], [-L, 6.6]], -.6, .25, Array.from({ length: bays }, (_, i) => c.arch(X(i), bw * .31, .1, 3.6)));
  for (let i = 0; i < bays; i++) { c.ring(P, X(i), 3.6, bw * .31, .32, .2, .42); c.inst('cube', m.glass, X(i), 2.6, -.4, [bw * .55, 5.2, .06]); c.inst('mask', m.carve, X(i), 5.3, .4, [.6, .7, .6]); }
  c.mould(P, [[-L, .25], [L, .25]], 6.4, [[0, 0], [.35, .15], [.35, .5], [0, .7]], false); yield;
  // the great round-headed windows of the first floor, columns between them
  c.ext(S, [[-L, 7.1], [L, 7.1], [L, 16.4], [-L, 16.4]], -.6, .1, Array.from({ length: bays }, (_, i) => c.arch(X(i), bw * .33, 8, 13.3)));
  for (let i = 0; i < bays; i++) { const r = bw * .33; c.inst('cube', m.glass, X(i), 11.8, -.5, [r * 2, 8, .06]); c.ring(P, X(i), 13.3, r, .35, .05, .35); c.inst('cube', m.carve, X(i), 16, .35, [.55, .85, .4]);
    for (const e of [-.34, .34]) c.inst('cube', m.blanc, X(i) + e * r * 2, 11.5, -.4, [.1, 7, .08]); for (const y of [10, 13.3]) c.inst('cube', m.blanc, X(i), y, -.4, [r * 2, .12, .08]); c.rail([[X(i) - r, .2], [X(i) + r, .2]], 7.15, { closed: false, h: 1, post: r * 2, d: lite ? .7 : .4 }); }
  for (let i = 0; i <= bays; i++) c.column(Math.max(-L + .6, Math.min(L - .6, -L + bw * i)), 7.1, .45, 9.3, .42);
  c.entab(c.rect(-L, L, D, .3), 16.4, 2, { mods: !lite, dent: 0 }); c.rail([[-L, .25], [L, .25]], 18.4, { closed: false, h: 1.2, post: bw, d: lite ? .8 : .45 }); yield;
  // roof of slate, pavilions at the ends and in the middle with their carved gables
  const roof = (x0, x1, h) => { const z0 = D + .5, z1 = -.8, k = 4; c.ext(m.slate, [[x0, 18.4], [x1, 18.4], [x1 - k * .7, 18.4 + h], [x0 + k * .7, 18.4 + h]], z0 + k, z1 - k * .6); c.ext(m.slate, [[x0, 18.4], [x1, 18.4], [x1 - .5, 18.4 + h * .45], [x0 + .5, 18.4 + h * .45]], z0, z1); c.box(m.lead, x0 + k * .7, x1 - k * .7, 18.4 + h, 18.4 + h + .4, z0 + k, z1 - k * .6); };
  roof(-L + .5, L - .5, 6);
  for (const x of [-L + bw / 2, 0, L - bw / 2]) { roof(x - bw * .6, x + bw * .6, 10); c.box(P, x - bw * .42, x + bw * .42, 18.4, 22.2, -1.2, .1); c.inst('cube', m.glass, x, 20.3, .12, [bw * .34, 2.4, .06]); c.pediment(bw * .52, 22.2, 2.4, .1, { x, d: .6, deep: 1.2 }); c.inst('wreath', m.carve, x, 23, .5, [.8, .8, .5]); for (const e of [-1, 1]) { c.inst('seat', m.carve, x + e * bw * .4, 22.6, .2, 2.6, -e * .3); c.inst('urn', P, x + e * bw * .55, 18.6, .1, [1, 2.4, 1]); } }
  for (let i = 1; i < bays - 1; i++) { if (i == 5) continue; const x = X(i); c.box(P, x - 1, x + 1, 19, 21.4, -2, -1); c.inst('cube', m.glass, x, 20.2, -.95, [1.3, 1.8, .06]); c.pediment(1.25, 21.4, .9, -1, { x, d: .25, deep: .8, mods: 0 }); }
  for (let x = -L; x <= L; x += 1.4) c.put(x, -.2, .9); yield;
  // the clock tower, square, a dial on each face, under its campanile
  { const [tx, tz] = c.to(6438.4, 1480.2), r = 4.55, t = chantier(W, lite, 6438.4, -1480.2, -.775, .632, g);
    sq(t, S, r, -2, 40); for (const [y, k] of [[6.4, .35], [16.4, .5], [30, .3], [40, .8]]) t.mould(P, t.rect(-r, r, -r, r), y, [[0, 0], [k, .25], [k, .7], [0, 1]]);
    for (let j = 0; j < 4; j++) { const q = j * PI / 2, s = Math.sin(q), k = Math.cos(q);
      for (const y of [19.5, 25, 33]) t.open(s * r, y, k * r, 1.6, y > 30 ? 4.6 : 3.4, q, { m: P });
      for (const e of [-1, 1]) t.inst('cube', P, s * (r + .1) + k * e * (r - .5), 24, k * (r + .1) - s * e * (r - .5), [1, 32, .3], q);
      t.add(o.clock, new THREE.CircleGeometry(3.2, lite ? 24 : 40).translate(0, 46, r + .16).rotateY(q)); t.add(m.gold, new THREE.TorusGeometry(3.35, .22, 6, 32).translate(0, 46, r + .2).rotateY(q));
      t.inst('mask', m.carve, s * (r + .2), 41.6, k * (r + .2), [1.3, 1.1, .8], q); t.inst('cube', P, s * r, 50.2, k * r, [7.2, .8, .9], q); t.inst('cube', P, s * r, 50.9, k * r, [3.4, .8, .8], q);
      t.open(s * 3.6, 52.2, k * 3.6, 2.6, 5, q, { m: P, g: m.hollow, sash: 0 }); for (const e of [-1, 1]) t.inst('urn', P, s * r + k * e * r * .93, 50.8, k * r - s * e * r * .93, [1.2, 3, 1.2]); }
    sq(t, S, r, 40, 50.6); sq(t, S, 3.55, 50.6, 58); t.mould(P, t.rect(-3.55, 3.55, -3.55, 3.55), 57.4, [[0, 0], [.6, .3], [.6, .8], [-.2, 1.1]]);
    t.lathe(m.slate, [[4.9, 58.4], [4.4, 59.6], [3.4, 61.4], [1.9, 62.6], [1.5, 62.9]], 0, 0, 0, 4); cyl(t, P, 0, 62.4, 64.6, 0, 1.25, 1.1, 8); t.lathe(m.lead, [[1.55, 64.6], [1.2, 65.4], [.4, 65.9], [.1, 66.2]], 0, 0, 0, 12); t.bar(m.gold, 0, 66, 68, 0, .08); t.add(m.gold, ball(0, 66.6, 0, .3));
    for (const e of [-1, 1]) for (const f of [-1, 1]) t.put(e * (r - .6), f * (r - .6), 1);
    yield* t.finish(W.sceneM); }
  yield* c.finish(W.sceneM);
}

// ------------------------------------------------ Père-Lachaise: the two great piers of the main gate and their doors, on the boulevard de Ménilmontant
function* lachaise(W, lite) {
  const c = chantier(W, lite, 7640.8, 222.8, -.95, -.31), m = c.m, S = m.lime, P = m.pale;
  for (const s of [-1, 1]) { const x = s * 4.5;
    c.box(m.grey, x - 1.9, x + 1.9, -1, .7, -1.5, 1.5); c.box(S, x - 1.6, x + 1.6, .7, 8.6, -1.2, 1.2); c.mould(P, c.rect(x - 1.6, x + 1.6, -1.2, 1.2), 8.6, [[0, 0], [.2, .15], [.2, .5], [.55, .75], [.55, 1.15], [-.2, 1.4]]); c.box(S, x - 1.25, x + 1.25, 9.9, 10.9, -.9, .9);
    c.pediment(1.4, 10.9, .8, .9, { x, d: .25, deep: 1.8, mods: 0 }); c.inst('urn', P, x, 11.6, 0, [1.5, 2.4, 1.5]);
    // the winged hourglass, the torches upside down, the inscriptions
    for (const z of [1.22]) { c.inst('cube', m.shade, x, 6.9, z, [.12, 1.1, .06]); for (const e of [-1, 1]) { c.add(m.carve, new THREE.ConeGeometry(.3, .55, 8).rotateX(e < 0 ? 0 : PI).translate(x, 6.9 + e * .3, z + .1)); c.inst('palm', m.carve, x + e * .75, 6.6, z + .05, [1.1, 1, .8], 0, 0, -e * 1.2); line(c, m.carve, [x + e * 1.15, 6.2, z], [x + e * 1.2, 3.6, z], .07, .13); c.add(m.carve, ball(x + e * 1.15, 3.3, z, .18, .8, 1.6, .5)); }
      c.inst('wreath', m.carve, x, 8, z, [.55, .55, .5]); c.card(inscription(s < 0 ? 'SPES ILLORUM' : 'QUI CREDIT IN ME', 2.1, .42, '#c8bb98', '#3b342a'), x, 5.4, 2.1, .42, z + .02); c.card(inscription(s < 0 ? 'IMMORTALITATE' : 'ETIAM SI MORTUUS', 2.1, .42, '#c8bb98', '#3b342a'), x, 4.85, 2.1, .42, z + .02); c.card(inscription(s < 0 ? 'PLENA EST' : 'FUERIT VIVET', 2.1, .42, '#c8bb98', '#3b342a'), x, 4.3, 2.1, .42, z + .02); }
    c.hedge(x - 1, 0, x + 1, 0, 1.3);
    // the low walls that turn from the piers to the boulevard wall
    c.box(S, Math.min(s * 6.1, s * 7.9), Math.max(s * 6.1, s * 7.9), -1, 4.4, -.6, .4); c.box(P, Math.min(s * 6.1, s * 8), Math.max(s * 6.1, s * 8), 4.4, 4.8, -.75, .55); c.inst('urn', P, s * 7.4, 4.8, -.1, [.9, 1.4, .9]); c.hedge(s * 6.4, -.1, s * 7.7, -.1, .6); }
  // the double door of iron, green, under no lintel
  for (const s of [-1, 1]) { const x0 = Math.min(0, s * 2.9), x1 = Math.max(0, s * 2.9); c.box(m.door, x0 + .03, x1 - .03, .1, 2.6, -.12, .02);
    for (let i = 0; i < 11; i++) { const x = x0 + .2 + i * .25; c.bar(m.door, x, 2.6, 5.2 + Math.sin(Math.abs(x) / 2.9 * PI / 2) * -.8 + .8, -.05, .045); c.tip(m.gold, x, 6 - .8 * Math.sin(Math.abs(x) / 2.9 * PI / 2), -.05, .3); }
    c.box(m.door, x0, x1, 4.6, 4.75, -.12, .02); c.inst('wreath', m.door, (x0 + x1) / 2, 1.4, .05, [.6, .6, .4]); c.hedge(x0 + .3, 0, x1 - .3, 0, .5); }
  yield* c.finish(W.sceneM);
}

// ------------------------------------------------ Bibliothèque nationale de France: a tower of glass shaped like an open book, its wooden shutters behind
function* bnf(W, lite, x, n, i) {
  const o = own(), c = chantier(W, lite, x, n, -.64, -.77, 0), m = c.m, q = plan(W, c, x, n, i); if (!q) return;
  const { P, top } = q, y0 = Math.min(...P.map(p => W.H(...c.at(...p)))), H = top - 4;
  c.prism(o.bnf, P, y0 - 2, H); c.cap(m.lead, P, H); c.mould(o.frame, P, H - .4, [[0, 0], [.2, .1], [.2, .5], [-.2, .6]]);
  // the floors, the mullions, the shutters standing at different angles behind the panes
  const fh = 3.9, nf = Math.floor((H - y0 - 2) / fh); for (let f = 1; f <= nf; f++) c.mould(o.frame, P, y0 + 2 + f * fh - .2, [[.05, 0], [.12, .02], [.12, .26], [.05, .28]]);
  let k = 0; P.forEach((a, e) => { const b = P[(e + 1) % P.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), cx = P.reduce((s, p) => s + p[0], 0) / P.length, cz = P.reduce((s, p) => s + p[1], 0) / P.length; let nx = b[1] - a[1], nz = a[0] - b[0];
    // the outside of this edge: away from the inside of the L
    const mx = (a[0] + b[0]) / 2 + nx / l * .5, mz = (a[1] + b[1]) / 2 + nz / l * .5; let inside = 0; P.forEach((p, j) => { const r = P[(j + 1) % P.length]; if (p[1] > mz != r[1] > mz && mx < p[0] + (r[0] - p[0]) * (mz - p[1]) / (r[1] - p[1])) inside = !inside; }); if (inside) { nx = -nx; nz = -nz; }
    const h = Math.atan2(nx, nz), cols = Math.max(1, Math.round(l / 1.8)), w = l / cols;
    for (let j = 0; j <= cols; j++) { const t = j / cols; c.inst('cube', o.frame, a[0] + (b[0] - a[0]) * t + nx / l * .06, (y0 + 2 + H) / 2, a[1] + (b[1] - a[1]) * t + nz / l * .06, [.09, H - y0 - 2, .1], h); }
    for (let j = 0; j < cols; j++) for (let f = 0; f < nf; f++) { if ((k = (k * 31 + 17 + f * 7 + j) % 101) > 34) continue; const t = (j + .5) / cols; c.inst('cube', o.wood, a[0] + (b[0] - a[0]) * t + nx / l * .02, y0 + 2 + f * fh + fh / 2, a[1] + (b[1] - a[1]) * t + nz / l * .02, [w * (k % 3 ? .85 : .45), fh - .5, .04], h); }
    for (let t = 0; t <= l; t += 1.6) c.put(a[0] + (b[0] - a[0]) * t / l, a[1] + (b[1] - a[1]) * t / l, 1); });
  // the crown, set back
  const cx = P.reduce((s, p) => s + p[0], 0) / P.length, cz = P.reduce((s, p) => s + p[1], 0) / P.length, Q = P.map(([u, v]) => [u + (cx - u) * .08, v + (cz - v) * .08]); c.prism(m.lead, Q, H, H + 4); c.cap(o.clad, Q, H + 4);
  yield* c.finish(W.sceneM);
}

const tower = (x, n, i) => ({ x, n, f: (W, lite) => bnf(W, lite, x, n, i), e: 45, r: 420 });
export const MORE = [
  { x: 6162, n: -537, f: juillet, name: 'Colonne de Juillet', at: [6135, -512], r: 90, e: 30 },
  { x: 6247, n: -627, f: opera, name: 'Opéra Bastille', at: [6178, -580], r: 40, e: 45 },
  { x: 5773, n: 1057, f: republique, name: 'Place de la République', at: [5745, 1027], e: 40 },
  { x: 8124, n: -1069, f: nation, name: 'Place de la Nation', at: [8068, -1069], e: 45 },
  { x: 8313, n: -1074, f: (W, lite) => trone(W, lite, 8313, -1074.4, 0), name: 'Barrière du Trône', at: [8270, -1095], r: 40, e: 20 },
  { x: 8307, n: -1116, f: (W, lite) => trone(W, lite, 8307, -1115.5, 1), r: 40, e: 20 },
  { x: 6465, n: -1446, f: lyon, name: 'Gare de Lyon', at: [6420, -1425], r: 45, e: 40 },
  { x: 7641, n: 223, f: lachaise, name: 'Père-Lachaise', at: [7610, 214], e: 18 },
  { ...tower(6610, -2588, 0), name: 'Bibliothèque François-Mitterrand', at: [6650, -2540] }, tower(6531, -2656, 1), tower(6690, -2838, 6), tower(6766, -2762, 1),
];
