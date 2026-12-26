// The south: tour Montparnasse, Lion de Belfort and the pavilions of Ledoux, the Observatoire, the fountain of the Observatoire, Val-de-Grâce,
// palais du Luxembourg and the Medici fountain. Outlines and heights are those of the city plan (metres of the map: x east, n north).
import * as THREE from 'three';
import { worldly } from './world.js';
import { Chantier, inscription, pieces, stone, join, limb, ball, chain, offset } from './monkit.js';
const PI = Math.PI, TAU = PI * 2, V3 = THREE.Vector3;

pieces({
  // the lion of Bartholdi, lying, head up, towards +x; in metres, standing on y = 0
  m8lion: q => { const n = q ? 6 : 10, B = (x, y, z, r, sx = 1, sy = 1, sz = 1) => ball(x, y, z, r, sx, sy, sz, n + 2, n), L = [
      B(-.8, 1.25, 0, 1.25, 2.1, .95, .95), B(.9, 1.85, 0, 1.35, 1.1, 1.15, .95), B(1.7, 2.7, 0, 1.0, 1, 1.25, .9), ...chain([[1.6, 2.6, 0], [2.4, 3.7, 0]], [1.0, .75], n)];
    for (const s of [-1, 1]) L.push(B(-2.6, 1.15, s * .75, 1.1, 1.15, 1, .7), ...chain([[-2.7, 1.3, s * 1.0], [-1.3, .55, s * 1.3], [-2.9, .3, s * 1.35], [-1.5, .22, s * 1.45]], [.55, .4, .28, .26], n),
      ...chain([[1.5, 1.9, s * .8], [1.9, .6, s * .95], [3.9, .32, s * .85]], [.6, .38, .3], n), B(4.05, .28, s * .85, .34, 1.4, .8, 1), B(2.65, 4.85, s * .55, .24, .7, 1.2, .8));
    L.push(...chain([[-3.3, 1.2, .2], [-4.1, .45, .7], [-3.4, .25, 1.7], [-2.2, .25, 1.95]], [.2, .15, .14, .22], n));
    // the mane: a thick collar, then locks that fall back and down, leaving the face bare
    L.push(B(1.95, 3.45, 0, 1.1, .95, 1.3, 1.0));
    for (let i = 0, N = q ? 46 : 90; i < N; i++) { const y = 1 - (i + .5) / N * 2, r = Math.sqrt(1 - y * y), a = i * 2.39996, d = new V3(r * Math.cos(a), y, r * Math.sin(a)); if (d.x > .55) continue;
      const p = [1.95 + d.x * 1.0, 3.45 + d.y * 1.4, d.z * 1.05], t = [p[0] + d.x * .25 - .5, p[1] + d.y * .2 - .45, p[2] + d.z * .25]; L.push(limb(p, t, q ? .42 : .36, .14, 5)); }
    L.push(B(2.9, 4.25, 0, .72, 1, .95, .9), B(3.5, 4.0, 0, .42, 1.25, .8, .95), B(3.45, 3.6, 0, .28, 1.3, .6, .9), B(3.3, 4.48, 0, .3, 1.3, .55, 1.6), B(3.98, 4.08, 0, .16));
    return join(L); },
});

let OWN = null; const own = () => OWN ||= {
  glass: worldly(new THREE.MeshStandardMaterial({ color: 0x3a332c, roughness: .16, metalness: .55, side: THREE.DoubleSide }), { key: 'mon-m8glass', vHead: 'varying vec2 vQ;', vert: 'vQ=uv;', fHead: 'varying vec2 vQ;',
    color: 'vec2 gq=vec2(vQ.x/1.55,vQ.y/3.45),gf=fract(gq);float slab=step(.74,gf.y),mull=step(.86,gf.x);diffuseColor.rgb*=.75+.5*h1(floor(gq));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.045,.036,.03),slab);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.2,.17,.13),mull*(1.-slab));',
    emis: 'totalEmissiveRadiance+=vec3(1.,.82,.55)*uNight*step(.74,h1(floor(gq)+vec2(floor(gq.x/5.),7.)))*(1.-slab)*(1.-mull)*.75;' }),
  dark: stone('m8-dark', 0x2a251f, { rough: .4, metal: .5, glow: .15, dirt: .3 }), rib: stone('m8-rib', 0x6b6052, { rough: .35, metal: .65, glow: .2, dirt: .2 }),
  lion: stone('m8-lion', 0x55705c, { rough: .55, metal: .35, glow: .3, dirt: 1 }), bronze: stone('m8-bronze', 0x46604f, { rough: .45, metal: .45, glow: .25 }),
  dome: stone('m8-dome', 0xd4d6d2, { rough: .38, metal: .45, glow: .25, dirt: .5 }), warm: stone('m8-warm', 0xcbb791, { joint: [.55, 1.5, .5] }), band: stone('m8-band', 0xc4b08a, { joint: [.6, 2.1, .38] }),
  marble: stone('m8-marble', 0xe6e2d8, { rough: .4, glow: .3, dirt: .4 }),
};

// a frame whose front faces (hx, hn), centred on (x, n), w metres wide
const frame = (W, lite, x, n, hx, hn, w, y) => { const l = Math.hypot(hx, hn); hx /= l; hn /= l; const a = [x + hn * w / 2, n - hx * w / 2], b = [x - hn * w / 2, n + hx * w / 2]; return new Chantier(W, a, b, y ?? W.H(x, -n) + .1, lite); };
const circle = (x, z, r, n = 24, a0 = 0) => Array.from({ length: n }, (_, i) => [x + Math.cos(a0 + i * TAU / n) * r, z + Math.sin(a0 + i * TAU / n) * r]);
const centre = P => P.reduce((s, p) => [s[0] + p[0] / P.length, s[1] + p[1] / P.length], [0, 0]);
// a flat list [x, n, …] of the map as path of the frame
const flat = (c, L) => c.poly(L);
const solid = (c, x0, z0, x1, z1) => c.hedge(x0, z0, x1, z1, 1);

// ------------------------------------------------ tour Montparnasse: 209 m of smoked glass, two bellied faces and notched ends
const TOUR = [2734.6, -1758.6, 2737.7, -1750.8, 2727.3, -1746.7, 2726.4, -1747.1, 2723.6, -1744.9, 2724, -1744.1, 2717.9, -1734.6, 2710.8, -1739.2, 2710, -1738.3, 2706.2, -1741.3, 2700.8, -1746.1, 2693.4, -1754.2, 2686.4, -1763.8, 2684.1, -1767.9, 2681, -1774.3, 2682.1, -1774.9, 2679.1, -1782.7, 2689.1, -1786.4, 2690.4, -1786, 2693, -1788.2, 2693, -1789.3, 2698.8, -1798.8, 2705.9, -1794.2, 2706.7, -1795.2, 2716.2, -1787.2, 2720, -1783.1, 2727.2, -1774.1, 2735.6, -1759.1];
const ANNEX = [2685.2, -1762.6, 2686.4, -1763.8, 2693.4, -1754.2, 2700.8, -1746.1, 2699.7, -1744.9, 2691.5, -1754.1];
function* tour(W, lite) {
  const o = own(), c = frame(W, lite, 2708, -1766, -1, 1, 40), m = c.m, Y = 49.3 + 209.5 - c.y, P = flat(c, TOUR), A = flat(c, ANNEX), G = 7.5;
  // the lobby: clear glass behind pale columns, under a deep canopy
  c.mould(m.glass, offset(P, -.6), -3, [[0, 0], [0, 3 + G]]); c.mould(m.white, P, G - .6, [[-1, 0], [1.6, 0], [1.6, .8], [-1, .9]]);
  c.along(P, 5.5, (x, z, r) => c.box(m.white, x - .35, x + .35, -3, G - .5, z - .35, z + .35));
  c.mould(o.glass, P, G, [[0, 0], [0, Y - 9 - G]]); c.mould(o.glass, A, G, [[0, 0], [0, 142 - G]]); c.lid(o.dark, A, 142); c.mould(o.rib, A, 141, [[0, 0], [.3, 0], [.3, 1.4], [0, 1.5]]); yield;
  // the ribs that run up the faces, and the technical floors
  c.along(P, lite ? 9.3 : 4.65, (x, z, r) => c.inst('cube', o.rib, x + Math.sin(r) * .12, (G + Y - 9) / 2, z + Math.cos(r) * .12, [.24, Y - 9 - G, .3], r));
  for (const y of [G, 80, 142]) c.mould(o.dark, P, y, [[0, 0], [.28, 0], [.28, 3.2], [0, 3.3]]);
  c.mould(o.dark, P, Y - 9, [[0, 0], [.5, .2], [.5, 3], [0, 3.2]]); c.mould(o.glass, P, Y - 5.8, [[0, 0], [0, 4.6]]); c.mould(o.rib, P, Y - 1.2, [[0, 0], [.6, 0], [.6, 1.2], [-.4, 1.3]]); c.lid(o.dark, P, Y);
  // the roof: parapet of glass, the machine floor, the masts
  c.mould(m.pane, offset(P, -.8), Y, [[0, 0], [0, 2]]); const R = offset(P, -8); c.mould(o.dark, R, Y, [[0, 0], [0, 4]]); c.lid(o.rib, R, Y + 4);
  const [cx, cz] = centre(P); for (const [dx, h, r] of [[-9, 14, .25], [-3, 9, .18], [8, 18, .3], [13, 6, .15]]) c.add(o.rib, limb([cx + dx, Y + 4, cz + (dx % 4)], [cx + dx, Y + 4 + h, cz + (dx % 4)], r, r * .4, 5));
  c.lathe(o.rib, [[0, 0], [1.6, .1], [1.5, .5], [0, .7]], cx + 2, Y + 4, cz - 3, 10); yield;
  for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; solid(c, a[0], a[1], b[0], b[1]); }
  yield* c.finish(W.sceneM);
}

// ------------------------------------------------ the Lion de Belfort on its pedestal, its back to the north-east
function* lion(W, lite) {
  const o = own(), c = frame(W, lite, 3476.4, -2631.9, -.87, .49, 11.4), m = c.m;
  c.box(m.grey, -6.6, 6.6, -1, .45, -4, 4); c.box(m.grey, -6, 6, .45, .9, -3.4, 3.4);
  const P = c.rect(-5.4, 5.4, -2.7, 2.7); c.mould(o.warm, P, .9, [[.35, 0], [.35, .5], [0, .8], [0, 2.9], [.2, 3.05], [.55, 3.2], [.55, 3.55], [0, 3.6]]); c.lid(o.warm, c.rect(-5.5, 5.5, -2.8, 2.8), 4.45);
  c.card(inscription('À LA DÉFENSE NATIONALE', 8.4, .75, '#cbb791', '#3a3226'), 0, 2.85, 8.4, .75, 2.74); c.card(inscription('1870 – 1871', 3.6, .55, '#cbb791', '#3a3226'), 0, 1.95, 3.6, .55, 2.74);
  c.box(o.lion, -5, 5, 4.4, 4.9, -2.1, 2.1); c.inst('m8lion', o.lion, -.1, 4.85, 0, 1.12);
  // the arrow under its paw, and the low railing of the island
  c.add(o.lion, limb([2.6, 5.05, 1.9], [5.2, 5.05, -.4], .07, .07, 5));
  for (const e of [-1, 1]) { for (let x = -7.5; x <= 7.5; x += .75) c.bar(m.iron, x, -.3, 1, e * 5, .035); for (let z = -5; z <= 5; z += .75) c.bar(m.iron, e * 7.5, -.3, 1, z, .035); c.box(m.iron, -7.5, 7.5, .86, .92, e * 5 - .03, e * 5 + .03); c.box(m.iron, e * 7.5 - .03, e * 7.5 + .03, .86, .92, -5, 5); }
  for (let x = -5.4; x <= 5.4; x += 1) { c.put(x, -2.6, .7); c.put(x, 2.6, .7); }
  yield* c.finish(W.sceneM);
}

// ------------------------------------------------ the two pavilions of Ledoux, barrière d'Enfer: rusticated arches and a frieze of dancers
const PAV = [[3462, -2692.2, 3472.7, -2698.3, 3481.1, -2683.5, 3482, -2684, 3483.6, -2681.3, 3472.9, -2675.1, 3471.1, -2677.9, 3470.3, -2677.4], [3397.9, -2664, 3417.8, -2675.4, 3421.2, -2669.5, 3431.8, -2675.7, 3440.9, -2659.7, 3440.2, -2659.3, 3443.5, -2653.5, 3428.6, -2645.1, 3418.6, -2644.1, 3410.6, -2640.9]];
function* enfer(W, lite) {
  const o = own(), c = frame(W, lite, 3448, -2668, -.49, -.87, 20), m = c.m;
  for (const [k, F] of PAV.entries()) { const P = flat(c, F), [x, z] = centre(P), g = c.floor(x, z), H = k ? 9.6 : 11.2;
    c.palace(P, g - 1, g + H, 3.4, { m: o.band, F: [{ y: g + .4, h: 4.2, w: 1.9, head: 1, d: .5 }, { y: g + 6, h: 1.7, w: 1.1, head: 0 }], C: [g + 5.3], top: 1.5, mods: lite ? 0 : 1 });
    // the frieze of dancers under the cornice, then the shallow roof
    c.band(P, g + H - 3.1, 1.3, lite ? 3.4 : 1.1, m.carve, 7 + k); const Q = c.roof(m.lead, offset(P, -.6), g + H - .1, 1.6, 2.2); yield;
    for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; solid(c, a[0], a[1], b[0], b[1]); } }
  yield* c.finish(W.sceneM);
}

// ------------------------------------------------ the Observatoire: Perrault's block on the meridian, its octagonal towers, the domes
const OBS = [3821, -2404.9, 3820.4, -2402.3, 3817, -2402.3, 3817, -2400.2, 3800.9, -2400, 3800.9, -2402.4, 3798.4, -2402.4, 3794.7, -2398.3, 3789.2, -2398.2, 3789.1, -2381.5, 3779.8, -2381.4, 3779.8, -2373.3, 3767.5, -2373.3, 3767.5, -2381.4, 3758.3, -2381.5, 3758.4, -2398.1, 3752.8, -2398.1, 3748.9, -2402.2, 3745.5, -2402.1, 3745.5, -2399.6, 3729.9, -2399.7, 3727.2, -2401, 3725.7, -2404.2, 3725.9, -2405.9, 3727.4, -2407.8, 3730, -2408.4, 3730, -2418.5, 3747.3, -2418.4, 3747.8, -2406, 3749, -2406, 3748.9, -2407.1, 3752.9, -2411, 3758, -2411, 3761.1, -2407.9, 3785.9, -2408.1, 3789.4, -2411, 3794.8, -2411, 3797.8, -2407.1, 3799.3, -2407.1, 3799.9, -2419.2, 3817.3, -2419.4, 3817.3, -2414.4, 3804.7, -2414.3, 3804.7, -2409.5, 3817.4, -2409.5, 3819.2, -2408.1, 3820.4, -2406.8];
// a cupola: drum, ribbed half sphere, the shutter of the telescope
function cupola(c, o, x, y, z, r, a = 0) { const m = c.m; c.lathe(m.pale, [[r + .1, -1], [r + .1, 1.6], [r + .45, 1.75], [r + .45, 2.05], [r - .05, 2.1]], x, y, z, 28);
  c.dome(o.dome, x, y + 2, z, r, r * .95, { n: 20, w: .06, top: .06, seg: 36 }); const P = []; for (let i = 0; i <= 10; i++) { const t = -.15 + i / 10 * 1.55; P.push([x + Math.sin(a) * Math.cos(t) * (r + .12), y + 2 + Math.sin(t) * r * .95, z + Math.cos(a) * Math.cos(t) * (r + .12)]); } c.tube(o.dark, P.slice(1), r * .11, 16); c.inst('urn', o.dome, x, y + 2 + r * .93, z, [.7, 1, .7]); }
function* observatoire(W, lite) {
  const o = own(), c = frame(W, lite, 3773.6, -2396, 0, -1, 40), m = c.m, P = flat(c, OBS), g = -.1, H = 18.5;
  c.palace(P, g - 2, g + H, 4.4, { m: m.lime, F: [{ y: g + 1.2, h: 4.6, w: 2, head: 1 }, { y: g + 8.2, h: 5.4, w: 2.2, head: 1 }], C: [g + .9, g + 7.2, g + 14.6], top: 2, mods: lite ? 0 : 1, rail: 1.1 }); yield;
  // the trophies of the south front, and the steps up to the doors
  const front = c.to(3773.5, 2408.1); for (const x of [-9, -3, 3, 9]) c.inst('trophy', m.carve, front[0] + x, g + 15, front[1] + .3, [2.2, 2.2, 1]);
  c.card(inscription('OBSERVATOIRE DE PARIS', 12, .9, '#c6b795', '#3b342a'), front[0], g + 15.6, 12, .9, front[1] + .42);
  // the roof terrace: two cupolas on the towers, the great one over the east wing, a small one on the west
  for (const [x, n, r] of [[3792.1, -2405, 3.3], [3755.4, -2405, 3.3], [3809.5, -2405.5, 6.4], [3738.5, -2405, 4.2]]) { const [X, Z] = c.to(x, -n); if (r < 6 && r > 3.2 && x > 3750 && x < 3800) c.lathe(m.lime, [[4, -.5], [4, 1.6], [4.3, 1.8], [0, 1.9]], X, g + H, Z, 8); cupola(c, o, X, g + H + (x > 3750 && x < 3800 ? 1.8 : 0), Z, r, r > 5 ? .5 : -.4); yield; }
  const [mx, mz] = c.to(3773.5, 2392); c.box(m.lime, mx - 5, mx + 5, g + H - .2, g + H + 2.6, mz - 3.5, mz + 3.5); c.mould(m.pale, c.rect(mx - 5, mx + 5, mz - 3.5, mz + 3.5), g + H + 2.6, [[0, 0], [.4, .2], [.4, .5], [-.2, .6]]);
  c.add(o.rib, limb([mx, g + H + 3, mz], [mx, g + H + 9, mz], .08, .04, 5));
  for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; solid(c, a[0], a[1], b[0], b[1]); }
  yield* c.finish(W.sceneM);
}

// ------------------------------------------------ fontaine de l'Observatoire: the four parts of the world bear the sphere, eight horses in the basin
function* monde(W, lite) {
  const o = own(), c = frame(W, lite, 3794.9, -1880.5, 0, -1, 10), m = c.m;
  c.lathe(m.grey, [[3.3, -1], [3.3, .5], [3.1, .7], [2.6, .8]], 0, 0, 0, 24); c.lathe(m.pale, [[2.6, .7], [2.2, 1], [1.5, 1.2], [1.35, 2.6], [1.7, 2.8], [2, 3], [2, 3.25], [1.4, 3.35], [0, 3.4]], 0, 0, 0, 20);
  for (let i = 0; i < 8; i++) { const a = i * TAU / 8; c.inst('swag', m.carve, Math.sin(a) * 1.55, 2.5, Math.cos(a) * 1.55, [1.2, 1, 1], a); }
  // the four women of Carpeaux, turning, arms raised
  for (let i = 0; i < 4; i++) { const a = i * TAU / 4 + PI / 4; c.inst(i % 2 ? 'apollo' : 'figC', o.bronze, Math.sin(a) * .85, 3.35, Math.cos(a) * .85, [3.6, 3.8, 3.6], a + .35); c.add(o.bronze, limb([Math.sin(a) * .8, 6, Math.cos(a) * .8], [Math.sin(a) * 1.05, 7.2, Math.cos(a) * 1.05], .09, .07, 5)); }
  // the armillary sphere: its circles, the globe, the band of the zodiac
  const y = 8.2, ring = (r, t, rx, ry, rz = 0) => c.add(o.bronze, new THREE.TorusGeometry(r, t, lite ? 4 : 6, lite ? 24 : 40).applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ'))).translate(0, y, 0));
  ring(1.6, .06, PI / 2, 0); ring(1.6, .06, 0, 0); ring(1.6, .06, 0, PI / 2); ring(1.62, .14, PI / 2 - .4, .3); ring(1.05, .045, PI / 2, 0, 0);
  c.add(o.bronze, ball(0, y, 0, .55)); c.add(o.bronze, limb([-.7, y - 1.7, 0], [.7, y + 1.75, 0], .05, .05, 5)); yield;
  // the horses of Frémiet rear outwards from the pedestal, the turtles spout back
  for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + PI / 8, s = Math.sin(a), k = Math.cos(a); c.inst('rear', o.bronze, s * 4.5, .25, k * 4.5, 1.55, a - PI / 2); c.add(o.bronze, ball(s * 4.3, .2, k * 4.3, .5, 1, .5, 1));
    c.add(m.water, new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new V3(s * 5.6, 1.9, k * 5.6), new V3(s * 6.6, 2.3, k * 6.6), new V3(s * 7.4, .1, k * 7.4)), 8, .07, 4)); }
  for (let i = 0; i < 8; i++) { const a = i * TAU / 8, s = Math.sin(a), k = Math.cos(a); c.add(o.bronze, ball(s * 7.6, .35, k * 7.6, .42, 1, .55, 1)); c.add(o.bronze, ball(s * 7.15, .42, k * 7.15, .17));
    c.add(m.water, new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new V3(s * 7, .5, k * 7), new V3(s * 5.4, 2.6, k * 5.4), new V3(s * 3.4, .7, k * 3.4)), 10, .06, 4)); }
  for (const [x, z] of circle(0, 0, 2.8, 14)) c.put(x, z, .8);
  yield* c.finish(W.sceneM);
}

// ------------------------------------------------ Val-de-Grâce: the two orders of the front, the volutes, the dome of Mansart and Lemercier
function* valdegrace(W, lite) {
  const o = own(), D = [4176.7, -1940], h = [-.917, .4], F = [D[0] + h[0] * 38.4, D[1] + h[1] * 38.4], c = frame(W, lite, F[0], F[1], h[0], h[1], 27), m = c.m, S = o.warm, zD = -38.4;
  // the steps, the body of the nave, its aisles and their roofs
  c.steps(m.grey, -11, 11, 4.6, .4, -1.4, 1.2); const g = 1.2;
  c.box(S, -6.6, 6.6, -2, 23, -27, -.6); c.mould(m.pale, c.rect(-6.6, 6.6, -27, -.6), 22.2, [[0, 0], [.5, .35], [.5, .75], [0, .8]]);
  c.ext(o.warm, [[-6.6, 23], [6.6, 23], [0, 27.6]], -1.4, -.6); for (const s of [-1, 1]) { const Q = [[s * 7, 22.9], [0, 28], [0, 27.7], [s * 7, 22.6]]; c.ext(m.slate, s > 0 ? Q.reverse() : Q, -27, -1.2); }
  for (const s of [-1, 1]) { const x0 = Math.min(s * 6.6, s * 13.4), x1 = Math.max(s * 6.6, s * 13.4); c.box(S, x0, x1, -2, 15.5, -26, -1.5); c.mould(m.pale, c.rect(x0, x1, -26, -1.5), 14.8, [[0, 0], [.4, .3], [.4, .7], [-.1, .75]]);
    const Q = [[s * 13.6, 15.5], [s * 6.6, 18.4], [s * 6.6, 15.5]]; c.ext(m.slate, s > 0 ? Q.reverse() : Q, -26, -1.6);
    for (let z = -5; z > -26; z -= 5) { c.open(s * 13.4, 3.5, z, 2, 6.5, s * PI / 2, { m: m.pale }); c.open(s * 6.6, 18.6, z, 1.6, 3, s * PI / 2, { m: m.pale }); c.pilaster(s * 10, g, -1.5, 13.6, 1, .3); }
    c.win(s * 10, g + 2.6, -1.48, 2.2, 5.6, { head: 1 }); }
  yield;
  // ---- the front: four Corinthian columns bear the pediment, statues in the niches between
  c.box(S, -8.4, 8.4, -2, 15.5, -1.5, 0); for (const s of [-1, 1]) { for (const x of [2.6, 4.4]) c.column(s * x, g, 1.5, 11.4, .5); c.pilaster(s * 7.4, g, 0, 11.4, 1.1, .35);
    c.box(m.shade, s * 6 - .75, s * 6 + .75, g + 2.2, g + 6.4, -.02, .06); c.ring(m.pale, s * 6, g + 6.4, .75, .25, 0, .3, PI); c.inst('figA', m.white, s * 6, g + 2.2, .35, [2.8, 3.8, 2]); }
  c.win(0, g, .02, 3.2, 7.4, { head: 1, g: m.door, cross: 0 }); c.inst('wreath', m.carve, 0, g + 9.6, .1, [1, 1.2, .7]);
  c.entab(c.rect(-5.3, 5.3, -.2, 2.2), g + 11.4, 2.2); c.entab(c.rect(-8.6, 8.6, -1.4, .5), g + 11.4, 2.2); c.pediment(5.4, g + 13.6, 3, 1.9, { deep: 1.9 }); c.crowd(4.2, g + 13.8, 2.6, 2.0, { seed: 9, n: 9, hero: 'seat' });
  c.card(inscription('JESU NASCENTI VIRGINIQUE MATRI', 9.6, .65, '#c6b795', '#3b342a'), 0, g + 12.55, 9.6, .65, 2.4); yield;
  // the upper order, narrower, between its two great consoles
  const y1 = 17.6; c.box(S, -6.8, 6.8, 15.4, y1 + 8.6, -1.6, -.2); c.box(m.pale, -7.2, 7.2, 15.4, y1, -1.6, .15);
  for (const s of [-1, 1]) { for (const x of [2.5, 4.2]) c.column(s * x, y1, .55, 7.8, .38); c.pilaster(s * 6, y1, -.2, 7.8, .8, .25);
    const P = []; for (let i = 0; i <= 14; i++) { const t = i / 14; P.push([s * (6.8 + 5.6 * t * t), 24.6 - 8.6 * Math.sin(t * PI / 2)]); }
    c.ext(S, s > 0 ? [[6.8, 15.6], ...P.slice().reverse()] : [[-6.8, 15.6], ...P], -1.2, -.5); c.tube(m.pale, P.map(([x, y]) => [x, y, -.6]), .38, 20);
    c.add(m.pale, new THREE.TorusGeometry(.85, .28, 5, 14).translate(s * 12, 16.8, -.55)); c.inst('urn', m.pale, s * 12.6, 17.4, -.8, [1.6, 2.8, 1.6]); c.inst('figB', m.white, s * 7.4, y1, .1, [2.6, 3.2, 1.8]); }
  c.win(0, y1 + .8, -.18, 3, 6, { head: 1 }); c.entab(c.rect(-6.9, 6.9, -1.6, .85), y1 + 7.8, 1.8);
  c.pediment(5, y1 + 9.6, 2.8, .8, { deep: 2.2 }); c.inst('wreath', m.carve, 0, y1 + 10.6, .9, [1, 1, .5]);
  c.box(m.pale, -.5, .5, y1 + 12.3, y1 + 13.1, -.4, .4); c.box(o.rib, -.1, .1, y1 + 13, y1 + 15.6, -.1, .1); c.box(o.rib, -.7, .7, y1 + 14.4, y1 + 14.62, -.1, .1);
  for (const s of [-1, 1]) c.inst('urn', m.pale, s * 5.2, y1 + 9.6, .2, [1.3, 2.4, 1.3]);
  solid(c, -13.4, 0, -13.4, -27); solid(c, 13.4, 0, 13.4, -27); solid(c, -13.4, -.5, 13.4, -.5); yield;
  // ---- the crossing, its chapels and the apse
  const X = c.rect(-13, 13, zD - 13, zD + 13); c.mould(S, X, -2, [[0, 0], [0, 26]]); c.entab(X, 22.4, 1.8); c.lid(m.slate, X, 24.1);
  for (const s of [-1, 1]) { for (const d of [-7, 0, 7]) c.open(s * 13, 6, zD + d, 2.2, 7, s * PI / 2); for (const e of [-1, 1]) { const x = s * 11, z = zD + e * 11; c.lathe(S, [[2.6, 23], [2.6, 28], [2.9, 28.2], [2.9, 28.6], [2.4, 28.7]], x, 0, z, 10); c.dome(m.lead, x, 28.7, z, 2.4, 2.6, { n: 8, w: .09 }); c.inst('urn', m.pale, x, 31.2, z, [1, 1.8, 1]); solid(c, s * 13, zD, s * 13, z + e * 2); } }
  c.lathe(S, [[5.2, -2], [5.2, 19], [5.7, 19.3], [5.7, 20], [5, 20.1]], 0, 0, zD - 18.3, 24); c.lathe(m.slate, [[5.2, 20], [3, 22.6], [0, 23.4]], 0, 0, zD - 18.3, 24); solid(c, -13, zD - 13, 13, zD - 13);
  // ---- the drum: sixteen buttresses with their paired pilasters, a window between each pair
  c.lathe(S, [[11.3, 23.5], [11.3, 26], [11.8, 26.3], [11.8, 27], [10.6, 27.2], [10.6, 39.6]], 0, 0, zD, 64);
  for (let i = 0; i < 16; i++) { const a = i * TAU / 16, s = Math.sin(a), k = Math.cos(a), b = a + PI / 16;
    c.inst('cube', S, Math.sin(b) * 11.3, 33.2, zD + Math.cos(b) * 11.3, [1.7, 12, 1.6], b);
    for (const e of [-.55, .55]) c.column(Math.sin(b) * 12.2 + Math.cos(b) * e, 27.2, zD + Math.cos(b) * 12.2 - Math.sin(b) * e, 11.4, .34, { ry: b });
    c.open(s * 10.62, 29.4, zD + k * 10.62, 2.1, 7.4, a); c.inst('urn', m.pale, Math.sin(b) * 12.1, 41, zD + Math.cos(b) * 12.1, [1.3, 2.4, 1.3]); }
  c.entab(circle(0, zD, 11.4, 64), 38.6, 2.4); yield;
  // the attic with its little windows, the dome of lead with gilded ribs, the lantern, the ball and the cross
  c.lathe(S, [[10.5, 40], [10.5, 44.6], [11, 44.9], [11, 45.4], [10.2, 45.5]], 0, 0, zD, 64);
  for (let i = 0; i < 16; i++) { const a = i * TAU / 16; c.open(Math.sin(a) * 10.52, 41.6, zD + Math.cos(a) * 10.52, 1.3, 2.4, a); c.inst('cube', m.pale, Math.sin(a + PI / 16) * 10.6, 43, zD + Math.cos(a + PI / 16) * 10.6, [.9, 4, .5], a + PI / 16); }
  c.dome(m.lead, 0, 45.4, zD, 10.2, 11.8, { n: 16, rib: m.gold, w: .16, top: .24, seg: 64 });
  for (let i = 0; i < 16; i++) { const a = (i + .5) * TAU / 16; c.inst('wreath', m.gold, Math.sin(a) * 9.35, 50.6, zD + Math.cos(a) * 9.35, [.55, .75, .5], a, -.45); }
  const yl = 57; c.lathe(m.pale, [[2.8, yl - .4], [2.8, yl + .5], [2.3, yl + .7], [1.7, yl + .8], [1.7, yl + 4.6]], 0, 0, zD, 24); c.rail(circle(0, zD, 2.8, 24), yl + .5, { m: m.gold, h: .9, post: 9 });
  for (let i = 0; i < 8; i++) { const a = i * TAU / 8; c.column(Math.sin(a) * 2.2, yl + .7, zD + Math.cos(a) * 2.2, 4, .2); c.open(Math.sin(a + PI / 8) * 1.72, yl + 1.4, zD + Math.cos(a + PI / 8) * 1.72, .7, 2.6, a + PI / 8, { sash: 0 }); }
  c.lathe(m.pale, [[2.5, yl + 4.7], [2.5, yl + 5.1], [1.6, yl + 5.2]], 0, 0, zD, 24); c.lathe(m.lead, [[1.6, yl + 5.1], [1.2, yl + 6], [.5, yl + 6.8], [.35, yl + 7.6]], 0, 0, zD, 16);
  c.add(m.gold, ball(0, yl + 8.1, zD, .65)); c.box(m.gold, -.09, .09, yl + 8.6, yl + 11.2, zD - .09, zD + .09); c.box(m.gold, -.75, .75, yl + 10, yl + 10.18, zD - .09, zD + .09);
  yield* c.finish(W.sceneM);
}

// ------------------------------------------------ palais du Luxembourg: the Senate. Banded stone, square pavilions under tall slate roofs
// [eave, height of the roof, outline] from the plan
const LUX = {
  pavilions: [
    [21, 9, [3784.6, -1092.2, 3804.9, -1093, 3805.6, -1072.6, 3785.3, -1071.8]], [21, 9, [3784.2, -1102.6, 3783.4, -1123.6, 3803.7, -1124.3, 3804.5, -1103.3]],
    [21, 9, [3852.3, -1126.1, 3872.8, -1126.8, 3873.6, -1105.6, 3853, -1104.9]], [21, 9, [3874.7, -1075.2, 3854.2, -1074.4, 3853.5, -1094.8, 3874, -1095.5]],
    [21, 9, [3786.4, -1042.1, 3785.7, -1062.3, 3805.9, -1063.1, 3806.7, -1042.8]], [21, 9, [3855.3, -1044.6, 3854.6, -1065, 3875, -1065.8, 3875.8, -1045.3]],
    [18, 7.5, [3788.9, -989, 3803.2, -989.6, 3803.8, -975.4, 3789.5, -974.8]], [18, 7.5, [3862.7, -992.4, 3877.7, -993, 3878.3, -977.8, 3863.4, -977.2]],
  ],
  wings: [
    [13.5, 6, [3791.8, -1042.3, 3801.7, -1042.6, 3803.9, -990, 3794, -989.6]], [13.5, 6, [3860.8, -1044.8, 3870.9, -1045.1, 3872.8, -992.8, 3862.7, -992.4]],
    [16.5, 7, [3870.5, -1063.3, 3790.2, -1060.4, 3789.7, -1074.2, 3870, -1077.1]],                                   // the corps de logis
    [9.5, 4, [3804.2, -981.8, 3803.9, -990, 3828.4, -991, 3828.7, -982.2]], [9.5, 4, [3838.1, -983, 3838.1, -991.4, 3862.7, -992.4, 3862.9, -984.3]], // the gallery on the rue de Vaugirard
    [13, 4, [3805.5, -1074.7, 3805.2, -1082.7, 3853.9, -1084.2, 3854.1, -1076.5]], [10, 3, [3804.4, -1104.1, 3804.1, -1112.2, 3852.7, -1113.9, 3853, -1105.8]],
    [16, 6, [3853.5, -1094.8, 3853.1, -1104.9, 3868.8, -1105.4, 3869.2, -1095.3]], [17, 5, [3789, -1092.4, 3788.7, -1102.8, 3804.4, -1103.2, 3804.9, -1093]],
  ],
  apse: [3814.7, -1083, 3844.7, -1083.9, 3844.6, -1088.9, 3843.2, -1093.6, 3840.4, -1097.5, 3836.5, -1100.4, 3831.8, -1101.8, 3827, -1101.7, 3822.4, -1100.1, 3818.6, -1097.1, 3815.8, -1092.8, 3814.7, -1087.9],
};
function* luxembourg(W, lite) {
  const o = own(), c = frame(W, lite, 3829, -1051, -.03, 1, 40), m = c.m;
  const block = (F, H, rh, pav) => { const P = flat(c, F), [x, z] = centre(P), g = Math.min(.3, c.floor(x, z)), e = H, top = g + e;
    const floors = [{ y: g + .8, h: Math.min(3.8, e * .27), w: 1.7, head: 1 }]; if (e > 11) floors.push({ y: g + 6.4, h: Math.min(4.2, e - 9), w: 1.7, head: 0, hood: 1 }); if (e > 17) floors.push({ y: g + 13.4, h: e - 16.4, w: 1.6, head: 0 });
    const C = []; for (const y of [5.4, 12.2]) if (y < e - 2) C.push(g + y);
    const bay = lite ? 5 : 4.1;                                              // phone: fewer, wider bays
    c.palace(P, g - 2.5, top, bay, { m: o.band, F: floors, C, top: 1.5, mods: lite ? 0 : pav ? 1 : 0, O: lite ? [] : floors.length > 1 ? [{ y: g + 6, h: Math.min(6, e - 7.6), w: .55 }] : [] });
    const Q = c.roof(m.slate, P, top, rh, Math.min(rh * .62, 4.6), { crest: m.lead });
    // dormers with their gables, and a chimney or two on the pavilions
    c.along(P, bay, (X, Z, r) => { const s = Math.sin(r), k = Math.cos(r), d = rh * .2; if (rh < 5) return; c.inst('cube', m.pale, X - s * d, top + 1.5, Z - k * d, [1.3, 1.9, .9], r); c.inst('cube', m.glass, X - s * (d - .46), top + 1.45, Z - k * (d - .46), [.75, 1.25, .05], r); c.inst('m5tri', m.pale, X - s * d, top + 2.45, Z - k * d, [1.7, .7, 1], r); }, true, 1.2);
    if (pav) for (const [a, b] of [[Q[0], Q[2]], [Q[1], Q[3]]]) { const X = a[0] * .82 + b[0] * .18, Z = a[1] * .82 + b[1] * .18; c.box(m.lime, X - .6, X + .6, top + rh - 1, top + rh + 2.2, Z - 1, Z + 1); c.inst('urn', m.lead, (a[0] + b[0]) / 2, top + rh, (a[1] + b[1]) / 2, [1, 1.8, 1]); }
    for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; solid(c, a[0], a[1], b[0], b[1]); } };
  for (const [e, rh, F] of LUX.pavilions) { block(F, e, rh, true); yield; }
  for (const [e, rh, F] of LUX.wings) { block(F, e, rh, false); yield; }
  block(LUX.apse, 17, 5, false); yield;
  // ---- the entrance pavilion on the rue de Vaugirard: the great door, two orders, the round dome
  const [x, z] = c.to(3833.2, 986.6), g = Math.min(.3, c.floor(x, z)), D = circle(x, z, 5.2, 16);
  c.box(o.band, x - 6.8, x + 6.8, g - 2, g + 12, z - 5.4, z + 5.4); c.entab(c.rect(x - 6.8, x + 6.8, z - 5.4, z + 5.4), g + 12, 1.6); c.lid(m.lead, c.rect(x - 6.8, x + 6.8, z - 5.4, z + 5.4), g + 13.5);
  // its front faces the street (+z in this frame)
  c.win(x, g, z + 5.44, 3.6, 6.8, { head: 1, g: m.door, cross: 0 }); for (const s of [-1, 1]) { for (const d of [2.8, 4.2]) c.column(x + s * d, g + .2, z + 5.9, 9.4, .42, { o: 'dor' }); c.win(x + s * 5.6, g + 2, z + 5.44, 1.2, 3.4, { head: 1 }); }
  c.entab(c.rect(x - 4.9, x + 4.9, z + 5.2, z + 6.5), g + 9.6, 1.4); c.pediment(4.9, g + 11, 2.2, z + 6.3, { x, deep: 1 });
  c.lathe(o.band, [[5.2, g + 13.4], [5.2, g + 18.6], [5.7, g + 18.9], [5.7, g + 19.4], [5, g + 19.5]], x, 0, z, 32);
  for (let i = 0; i < 8; i++) { const a = i * TAU / 8; c.open(x + Math.sin(a) * 5.2, g + 14.2, z + Math.cos(a) * 5.2, 1.7, 3.8, a); for (const e of [-.3, .3]) c.column(x + Math.sin(a + e) * 5.5, g + 13.5, z + Math.cos(a + e) * 5.5, 5.1, .26); c.inst('figA', m.carve, x + Math.sin(a + PI / 8) * 5.4, g + 19.4, z + Math.cos(a + PI / 8) * 5.4, 2); }
  c.dome(m.slate, x, g + 19.4, z, 4.8, 4.4, { n: 8, rib: m.lead, w: .14, top: .2 }); c.lathe(m.pale, [[1.3, g + 23.7], [1.3, g + 25.6], [1.6, g + 25.8], [.9, g + 26.2], [.2, g + 27.2]], x, 0, z, 10); c.inst('urn', m.lead, x, g + 27, z, [.8, 1.6, .8]);
  // ---- the garden front: the central pavilion with its clock, statues and the flag
  const [sx, sz] = c.to(3828.7, 1109.5), sg = Math.min(.3, c.floor(sx, sz));
  const S = c.rect(sx - 5.6, sx + 5.6, sz - 6.6, sz + 5); c.palace(S, sg - 2, sg + 17, 3.2, { m: o.band, F: [{ y: sg + .8, h: 3.8, w: 1.7, head: 1 }, { y: sg + 6.4, h: 4.2, w: 1.7, head: 1 }], C: [sg + 5.4], top: 1.6, mods: lite ? 0 : 1 });
  const zs = sz - 6.6; c.pediment(5.6, sg + 17, 2.4, zs - .1, { x: sx, deep: 1 }); for (const s of [-1, 1]) for (const d of [1.7, 4.3]) c.inst('figA', m.carve, sx + s * d, sg + 17, zs - .5, 2.6, PI);
  c.lathe(m.slate, [[5.4, sg + 17], [4.6, sg + 20], [2.6, sg + 22.6], [.6, sg + 23.6]], sx, 0, sz, lite ? 8 : 16); c.add(m.lead, limb([sx, sg + 23.4, sz], [sx, sg + 29, sz], .08, .05, 5));
  c.box(m.blue, sx, sx + .8, sg + 27.4, sg + 29, sz - .02, sz + .02); c.box(m.blanc, sx + .8, sx + 1.6, sg + 27.4, sg + 29, sz - .02, sz + .02); c.box(m.rouge, sx + 1.6, sx + 2.4, sg + 27.4, sg + 29, sz - .02, sz + .02);
  c.add(m.blanc, new THREE.CircleGeometry(.8, 20).rotateY(PI).translate(sx, sg + 14.2, zs - .45)); c.add(m.gold, new THREE.TorusGeometry(.95, .14, 5, 20).translate(sx, sg + 14.2, zs - .45));
  yield* c.finish(W.sceneM);
}

// ------------------------------------------------ the Medici fountain at the head of its canal, facing west
function* medicis(W, lite) {
  const o = own(), c = frame(W, lite, 3976, -1105.6, -1, .027, 11.4), m = c.m, S = o.warm, w = 5.7;
  // the wall and its three bays, between four banded columns
  c.box(S, -w, w, -1.5, 8.4, -4.6, -.7); c.box(m.shade, -1.6, 1.6, .9, 7, -.7, -.62); for (const s of [-1, 1]) c.box(m.shade, s * 3.75 - .9, s * 3.75 + .9, 1.6, 5.4, -.7, -.62);
  for (const x of [-5.1, -2.2, 2.2, 5.1]) { c.box(m.pale, x - .6, x + .6, -1, 1.2, -.7, .35); c.column(x, 1.2, -.15, 6.6, .42, { o: 'dor' }); for (let y = 2.2; y < 6.8; y += .9) c.lathe(m.carve, [[.45, y], [.52, y + .05], [.52, y + .4], [.45, y + .45]], x, 0, -.15, 12); }
  c.ring(m.pale, 0, 7, 1.6, .35, -.7, -.3); for (const s of [-1, 1]) { c.ring(m.pale, s * 3.75, 5.4, .9, .25, -.7, -.45); c.inst('mask', m.carve, s * 3.75, 6.7, -.6, [.6, .7, .5]); }
  c.entab(c.rect(-w - .1, w + .1, -4.6, .35), 7.8, 1.5);
  // the attic with the arms of Marie de Médicis under the curved pediment, the two rivers lying on the cornice
  c.box(S, -2.3, 2.3, 9.3, 11, -2.4, -.3); c.pediment(2.6, 11, 1.2, -.1, { deep: 2.2 }); c.inst('wreath', m.carve, 0, 10.1, -.25, [.8, .95, .5]); for (const s of [-1, 1]) c.inst('swag', m.carve, s * 1.5, 10.2, -.25, [1.4, 1.2, 1]);
  for (const s of [-1, 1]) { c.inst(s < 0 ? 'seat' : 'seatB', m.white, s * 3.6, 9.1, -.4, [2.2, 2.2, 2.2], -s * .7); c.inst('urn', m.pale, s * 5.1, 9.3, -.4, [1.1, 1.9, 1.1]); }
  // Polyphemus of bronze leaning over Acis and Galatea of white marble; Pan and Diana in the side bays
  c.add(m.dark, new THREE.DodecahedronGeometry(1.6, 0).scale(1, 1.1, .5).translate(0, 3.9, -.6)); c.inst('seatB', o.bronze, 0, 4.4, -.1, [3, 3, 2.6], 0, .35);
  c.add(m.dark, new THREE.DodecahedronGeometry(1.3, 0).scale(1.2, .6, .6).translate(0, 1.2, -.3)); c.inst('seat', o.marble, -.45, 1.9, .05, 2.4, .5); c.inst('figD', o.marble, .5, 2, .1, [2.3, 2.3, 2], -.6, 0, .9);
  for (const s of [-1, 1]) { c.box(m.pale, s * 3.75 - .8, s * 3.75 + .8, 1, 1.9, -.7, -.05); c.inst(s < 0 ? 'figB' : 'figC', o.marble, s * 3.75, 1.9, -.35, [2.6, 3, 2]); }
  // the basin's head, the thread of water, the vases that line the canal
  c.box(m.pale, -w, w, -1.5, .3, .1, .9); c.box(m.pale, -1.7, 1.7, .3, 1.1, -.7, .3); c.add(m.water, new THREE.PlaneGeometry(2.6, 1).translate(0, .6, .34));
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const z = 4 + i * 5.3, x = s * 5.9, f = c.floor(x, z); c.box(m.pale, x - .32, x + .32, f - .6, f + .75, z - .32, z + .32); c.inst('urn', m.pale, x, f + .75, z, [1.1, 1, 1.1]); c.put(x, z, .5); }
  for (let x = -w; x <= w; x += .9) { c.put(x, 0, .6); c.put(x, -4.4, .6); } solid(c, -w, -4.4, -w, 0); solid(c, w, -4.4, w, 0);
  yield* c.finish(W.sceneM);
}

export const MORE = [
  { x: 2708, n: -1766, f: tour, name: 'Tour Montparnasse', at: [2640, -1800], r: 150, e: 70 },
  { x: 3476, n: -2632, f: lion, name: 'Lion de Belfort', at: [3450, -2605], e: 30 }, { x: 3445, n: -2668, f: enfer, e: 55 },
  { x: 3773, n: -2398, f: observatoire, name: 'Observatoire de Paris', at: [3775, -2320], r: 40, e: 80 }, { x: 3795, n: -1880, f: monde, name: 'Fontaine de l’Observatoire', at: [3795, -1920], e: 30 },
  { x: 4165, n: -1935, f: valdegrace, name: 'Val-de-Grâce', at: [4105, -1915], r: 30, e: 70 }, { x: 3830, n: -1051, f: luxembourg, name: 'Palais du Luxembourg', at: [3830, -960], r: 60, e: 110 },
  { x: 3955, n: -1105, f: medicis, name: 'Fontaine Médicis', at: [4000, -1060], e: 40 },
];
