// The Eiffel tower: four lattice legs, the arches, the three floors, the top; a full version for close by and a light one for the rest of the city.
import * as THREE from 'three';
import * as T from './tex.js';
const V3 = THREE.Vector3, PI = Math.PI, Q4 = [0, 1, 2, 3], LEG = [[1, 1], [1, -1], [-1, -1], [-1, 1]];
// the 72 scholars, side by side: École militaire, La Bourdonnais, Trocadéro, Grenelle
const NAMES = ['CAUCHY BELGRAND REGNAULT FRESNEL DE_PRONY VICAT EBELMEN COULOMB POINSOT FOUCAULT DELAUNAY MORIN HAUY COMBES THENARD ARAGO POISSON MONGE', 'PETIT DAGUERRE WURTZ LE_VERRIER PERDONNET DELAMBRE MALUS BREGUET POLONCEAU DUMAS CLAPEYRON BORDA FOURIER BICHAT SAUVAGE PELOUZE CARNOT LAME', 'SEGUIN LALANDE TRESCA PONCELET BRESSE LAGRANGE BELANGER CUVIER LAPLACE DULONG CHASLES LAVOISIER AMPERE CHEVREUL FLACHAT NAVIER LEGENDRE CHAPTAL', 'JAMIN GAY-LUSSAC FIZEAU SCHNEIDER LE_CHATELIER BERTHIER BARRAL DE_DION GOUIN JOUSSELIN BROCA BECQUEREL CORIOLIS CAIL TRIGER GIFFARD PERRIER STURM'];
// height, half width of the tower, width of a leg
const PROF = [[0, 62.4, 25.8], [14, 53.6, 23.4], [28, 46.2, 21], [42, 40.2, 18.8], [57, 35.3, 16.6], [75, 28.6, 14], [95, 23, 11.9], [116, 18.9, 10.2], [140, 14.9, 8], [165, 11.7, 6.4], [190, 9.4, 5], [220, 7.4, 3.75], [250, 5.9, 3], [276, 5, 2.5]];
const prof = (h, k) => { let i = 0; while (i < PROF.length - 2 && PROF[i + 1][0] < h) i++; const a = PROF[i], b = PROF[i + 1], t = (h - a[0]) / (b[0] - a[0]); return a[k] + (b[k] - a[k]) * t; };
const LOW = [.104, .066, .043], MID = [.137, .088, .058], TOP = [.172, .115, .077];
const tone = h => { const a = h < 57 ? LOW : MID, b = h < 57 ? MID : TOP, t = h < 57 ? h / 57 : Math.min(1, (h - 57) / 200); return a.map((v, i) => v + (b[i] - v) * t); };

class Iron {      // square bars and plates gathered in one geometry
  constructor() { this.p = []; this.n = []; this.c = []; }
  quad(a, b, c, d, n, k) { for (const v of [a, b, c, a, c, d]) { this.p.push(v[0], v[1], v[2]); this.n.push(n[0], n[1], n[2]); this.c.push(k[0], k[1], k[2]); } }
  bar(a, b, w, col, w2 = w) {
    const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], l = Math.hypot(dx, dy, dz); if (l < 1e-3) return; const d = [dx / l, dy / l, dz / l], r = Math.abs(d[1]) > .93 ? [1, 0, 0] : [0, 1, 0];
    let s = [d[1] * r[2] - d[2] * r[1], d[2] * r[0] - d[0] * r[2], d[0] * r[1] - d[1] * r[0]]; const m = Math.hypot(...s); s = s.map(v => v / m); const u = [s[1] * d[2] - s[2] * d[1], s[2] * d[0] - s[0] * d[2], s[0] * d[1] - s[1] * d[0]], h = w / 2, g = w2 / 2;
    const P = (e, i, j) => [e[0] + s[0] * i * h + u[0] * j * g, e[1] + s[1] * i * h + u[1] * j * g, e[2] + s[2] * i * h + u[2] * j * g], C = [[1, 1], [-1, 1], [-1, -1], [1, -1]], k = col || tone((a[1] + b[1]) / 2);
    for (let i = 0; i < 4; i++) { const p = C[i], q = C[(i + 1) % 4], n = [0, 1, 2].map(t => (s[t] * (p[0] + q[0]) + u[t] * (p[1] + q[1])) / 2); this.quad(P(a, ...p), P(b, ...p), P(b, ...q), P(a, ...q), n, k); }
  }
  // flat lattice girder: two rails w apart, lying in the plane whose normal is n, laced in zigzag
  lace(a, b, n, w, t, step, col) {
    const d = [0, 1, 2].map(i => b[i] - a[i]), l = Math.hypot(...d); let s = [d[1] * n[2] - d[2] * n[1], d[2] * n[0] - d[0] * n[2], d[0] * n[1] - d[1] * n[0]]; const m = Math.hypot(...s) || 1; s = s.map(v => v / m * w / 2);
    const at = (f, e) => [0, 1, 2].map(i => a[i] + d[i] * f + s[i] * e); this.bar(at(0, 1), at(1, 1), t, col); this.bar(at(0, -1), at(1, -1), t, col); const c = Math.max(2, Math.round(l / step)); for (let i = 0; i < c; i++) this.bar(at(i / c, i % 2 ? 1 : -1), at((i + 1) / c, i % 2 ? -1 : 1), t * .62, col);
  }
  box(x0, x1, y0, y1, z0, z1, R, col) { const k = col || tone((y0 + y1) / 2), P = (x, y, z) => R(x, y, z), o = R(0, 0, 0), N = (x, y, z) => { const v = R(x, y, z); return [v[0] - o[0], v[1] - o[1], v[2] - o[2]]; };
    this.quad(P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1), N(0, 0, 1), k); this.quad(P(x1, y0, z0), P(x0, y0, z0), P(x0, y1, z0), P(x1, y1, z0), N(0, 0, -1), k); this.quad(P(x1, y0, z1), P(x1, y0, z0), P(x1, y1, z0), P(x1, y1, z1), N(1, 0, 0), k); this.quad(P(x0, y0, z0), P(x0, y0, z1), P(x0, y1, z1), P(x0, y1, z0), N(-1, 0, 0), k); this.quad(P(x0, y1, z1), P(x1, y1, z1), P(x1, y1, z0), P(x0, y1, z0), N(0, 1, 0), k); this.quad(P(x0, y0, z0), P(x1, y0, z0), P(x1, y0, z1), P(x0, y0, z1), N(0, -1, 0), k); }
  mesh(m) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); this.p = this.n = this.c = null; const o = new THREE.Mesh(g, m); o.receiveShadow = false; return o; }
}
const turn = f => { const c = Math.round(Math.cos(f * PI / 2)), s = Math.round(Math.sin(f * PI / 2)); return (x, y, z) => [x * c + z * s, y, -x * s + z * c]; };

function iron(hi) {
  const I = new Iron(), F = Q4.map(turn), nrm = R => R(0, 0, 1);
  // ---------- legs, up to where they meet; each is a square tube of four main ribs
  const lv = []; for (let h = 3.2; h < 116;) { lv.push(h); h += (h < 50 ? 10.6 : h < 57 ? 9 : 9.8) * (hi ? 1 : 1.25); } while (116 - lv.at(-1) < 5) lv.pop(); lv.push(116); for (let h = 116; h < 274;) { h += (h < 190 ? 8 : 6.4) * (hi ? 1 : 1.45); if (h < 272) lv.push(h); } lv.push(276);
  const c = (h, [sx, sz], a, b) => { const o = prof(h, 1), m = Math.min(prof(h, 2), o); return [sx * (o - a * m), h, sz * (o - b * m)]; }, SQ = [[0, 0], [1, 0], [1, 1], [0, 1]], NN = [[0, 0, 1], [1, 0, 0], [0, 0, 1], [1, 0, 0]];
  for (let i = 0; i + 1 < lv.length; i++) { const h1 = lv[i], h2 = lv[i + 1], up = h1 >= 116, hm = (h1 + h2) / 2, rib = h1 < 57 ? .95 : h1 < 116 ? .8 : h1 < 190 ? .58 : .42, wide = prof(h1, 2);
    for (const L of LEG) for (let k = 0; k < 4; k++) { const a = SQ[k], b = SQ[(k + 1) % 4], n = NN[k], inner = k == 1 || k == 2, A = c(h1, L, ...a), B = c(h1, L, ...b), C = c(h2, L, ...b), D = c(h2, L, ...a); I.bar(A, D, rib);
      if (h1 > 200 && inner) continue;     // the four legs are one by now
      if (!hi) { const t = h1 < 57 ? .6 : h1 < 116 ? .5 : .34; if (inner && h1 > 116) continue; I.bar(A, C, t); I.bar(B, D, t); I.bar(D, C, t * 1.1); continue; }
      const w = h1 < 57 ? .8 : h1 < 116 ? .62 : .4, t = h1 < 57 ? .2 : h1 < 116 ? .17 : .15, st = h1 < 116 ? 1.35 : 1.1; if (h1 > 170) { I.bar(A, C, .24); I.bar(B, D, .24); I.bar(D, C, .3); } else { I.lace(A, C, n, w, t, st); I.lace(B, D, n, w, t, st); I.lace(D, C, n, w * 1.25, t * 1.2, st); }
      if (!up) { const m1 = c(h1, L, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2), m2 = c(h2, L, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2), e = c(hm, L, ...a), f = c(hm, L, ...b); if (!inner || h1 < 57) { I.bar(e, m2, .2); I.bar(m2, f, .2); I.bar(e, m1, .2); I.bar(m1, f, .2); I.bar(e, f, .24); } }
    }
    // struts across from leg to leg above the second floor, then the braced core
    if (up) for (const R of F) { const o = prof(h2, 1), g = o - prof(h2, 2); if (g > .5) { const a = R(-g, h2, o), b = R(g, h2, o); hi ? I.lace(a, b, nrm(R), .7, .16, 1) : I.bar(a, b, .4); if (h1 > 150) { const o1 = prof(h1, 1), g1 = o1 - prof(h1, 2); I.bar(R(-g1, h1, o1), b, hi ? .2 : .3); I.bar(R(g1, h1, o1), a, hi ? .2 : .3); } } }
  }
  // ---------- arches between the legs
  const z = y => prof(Math.max(0, Math.min(56, y)), 1) + .15, X0 = 37.4, Y0 = 2, R1 = 37.2, B0 = 4.6, n = hi ? 44 : 22, arch = (R, t, d, back = 0) => { const y = Y0 + Math.sin(t) * (R1 + d); return R(Math.cos(t) * (X0 + d * .72), y, z(y) - back); };
  for (const R of F) { let q = null; for (let i = 0; i <= n; i++) { const t = .04 + i / n * (PI - .08), a = arch(R, t, 0), b = arch(R, t, B0), a2 = arch(R, t, 0, 3.2), b2 = arch(R, t, B0, 3.2); if (q) { const m = hi ? .55 : .8; I.bar(q.a, a, m); I.bar(q.b, b, m); I.bar(q.a, b, hi ? .2 : .36); I.bar(q.b, a, hi ? .2 : .36);
        if (hi) { const e = arch(R, t, B0 * .5), f = arch(R, t, B0 * .82); I.bar(q.e, e, .2); I.bar(q.f, f, .16); I.bar(q.a2, a2, .5); I.bar(q.b2, b2, .4); I.bar(q.a, a2, .18); I.bar(a, a2, .22); I.bar(q.b, b2, .18); I.quad(q.a, a, a2, q.a2, [0, -1, 0], LOW); q.e = e; }
        // the little arcade that rides on the back of the arch
        const k = hi ? 6 : 0; let p = null; for (let j = 0; j <= k && k; j++) { const u = t - (PI - .08) / n * (1 - j / k), v = arch(R, u, B0 + Math.sin(j / k * PI) * 1.7 + .1); if (p) I.bar(p, v, .2); p = v; } }
      I.bar(a, b, hi ? .3 : .45); q = { a, b, a2, b2, e: arch(R, t, B0 * .5), f: arch(R, t, B0 * .82) }; }
    // spandrels: bars that fall from the girder onto the arch
    const ns = hi ? 34 : 12; for (let i = 1; i < ns; i++) { const x = -31 + 62 * i / ns, u = Math.acos(Math.min(1, Math.abs(x) / (X0 + B0 * .72))), y = Y0 + Math.sin(u) * (R1 + B0) + (hi ? 1.4 : 0); if (y < 47.4 && y > 33) { I.bar(R(x, y, z(y)), R(x, 48, 36.2), hi ? .2 : .32); if (hi) { const w = 62 / ns, c1 = 48 - w * .55; for (let j = 0; j < 6; j++) { const a = j / 6 * PI, b = (j + 1) / 6 * PI; for (const [e, m] of [[c1, .16], [Math.max(y + .3, c1 - 3), .13]]) if (e > y) I.bar(R(x + Math.cos(a) * w / 2, e + Math.sin(a) * w / 2, z(e)), R(x + Math.cos(b) * w / 2, e + Math.sin(b) * w / 2, z(e)), m); } } } }
  }
  // ---------- belts of lattice below the floors: half width, bottom, top, bars
  const belt = (o, y0, y1, d, t, dep = 0) => { for (const R of F) { const zz = o - dep, c0 = Math.max(4, Math.round(o * 2 / d)); I.bar(R(-o, y0, zz), R(o, y0, zz), t * 2); I.bar(R(-o, y1, zz), R(o, y1, zz), t * 2); for (let i = 0; i < c0; i++) { const a = -o + i * o * 2 / c0, b = a + o * 2 / c0; I.bar(R(a, y0, zz), R(b, y1, zz), t); I.bar(R(b, y0, zz), R(a, y1, zz), t); if (hi) I.bar(R(a, y0, zz), R(a, y1, zz), t); } } };
  // a floor with a void in its middle
  const ring = (o, i, y0, y1, col) => { for (const R of F) I.box(-o, o, y0, y1, i, o, (x, y, zz) => { const k = Math.abs(x) > zz ? Math.sign(x) * zz : x; return R(k, y, zz); }, col); };
  const arcade = (o, y0, h, d, t, roof) => { const c0 = Math.round(o * 2 / d); for (const R of F) { for (let i = 0; i <= c0; i++) { const x = -o + i * o * 2 / c0; I.bar(R(x, y0, o), R(x, y0 + h, o), t * 1.3); if (hi && i < c0) { const w = o * 2 / c0; let p = null; for (let j = 0; j <= 6; j++) { const a = PI - j / 6 * PI, v = R(x + w / 2 + Math.cos(a) * w / 2, y0 + h - w * .5 + Math.sin(a) * w * .5, o); if (p) I.bar(p, v, t); p = v; } } } I.bar(R(-o, y0 + 1.1, o), R(o, y0 + 1.1, o), t * 1.2); I.bar(R(-o, y0 + h, o), R(o, y0 + h, o), t * 2.6); if (hi) for (let x = -o + .4; x < o; x += .55) I.bar(R(x, y0, o), R(x, y0 + 1.1, o), .05); if (roof) I.box(-o, o, y0 + h, y0 + h + .3, o - roof, o + .3, (x, y, zz) => { const k = Math.abs(x) > zz ? Math.sign(x) * zz : x; return R(k, y, zz); }); } };
  const console_ = (o, y0, y1, out, d, t) => { const c0 = Math.round(o * 2 / d); for (const R of F) for (let i = 0; i <= c0; i++) { const x = -o + i * o * 2 / c0; let p = null; if (!hi) { I.bar(R(x, y0, o), R(x, y1, o + out), t * 1.4); continue; } for (let j = 0; j <= 4; j++) { const a = j / 4 * PI / 2, v = R(x, y0 + Math.sin(a) * (y1 - y0), o + (1 - Math.cos(a)) * out); if (p) I.bar(p, v, t); p = v; } I.bar(R(x, y0, o), R(x, y1, o), t); I.bar(R(x, y1, o), R(x, y1, o + out), t); } };
  // first floor
  belt(36.2, 47.6, 53.2, hi ? 2.8 : 5, hi ? .26 : .42); if (hi) belt(33.2, 47.6, 53.2, 5, .22); ring(36.7, 35.9, 53.3, 55.9); console_(36.7, 53.6, 57, 2.3, hi ? 73.4 / 18 : 73.4 / 9, .3); ring(39.2, 13, 57, 57.7); arcade(39, 57.7, 4.1, hi ? 2.05 : 4.1, hi ? .13 : .26, 3.6); for (const R of F) { I.bar(R(-13, 58.8, 13), R(13, 58.8, 13), .14); if (hi) for (let x = -13; x < 13; x += .8) I.bar(R(x, 57.7, 13), R(x, 58.8, 13), .06); }
  if (hi) for (const R of F) for (let x = -34; x <= 34; x += 4.25) { const a = Math.max(13, Math.abs(x)); if (a < 34.5) { I.lace(R(x, 56, a), R(x, 56, 35.8), R(1, 0, 0), 1.7, .22, 1.7, MID); } if (x > 0) I.lace(R(-Math.max(13, x), 56.2, Math.max(13, x)), R(Math.max(13, x), 56.2, Math.max(13, x)), nrm(R), 1.3, .2, 1.6, MID); }
  // second floor: glazed lower gallery, open deck above
  belt(19.6, 105.6, 110.4, hi ? 2.4 : 4.4, hi ? .22 : .36); ring(20, 19.4, 110.4, 112); console_(20, 110.2, 113.4, 1.6, hi ? 2.5 : 5, .24); ring(21.7, 4.5, 113.4, 114); arcade(21.4, 114, 3.6, hi ? 1.65 : 4.3, hi ? .11 : .24, 4); ring(18.6, 4.5, 117.6, 118.1); arcade(18.4, 118.1, 2.6, hi ? 1.5 : 3.7, hi ? .1 : .22, 0); I.box(-7, 7, 118.1, 121.4, -7, 7, F[0]); I.box(-7.8, 7.8, 121.4, 121.8, -7.8, 7.8, F[0]);
  // half way up, where one changed lifts
  ring(10.6, 3, 195.4, 196); if (hi) arcade(10.5, 196, 1.3, 1.5, .1, 0);
  // the top: brackets, glazed gallery, caged deck, laboratory, campanile, lantern, aerials
  console_(5.1, 267, 275.4, 3.2, hi ? 1.7 : 3.4, .22); ring(8.4, 0, 275.4, 276); for (const R of F) { I.box(-8.2, 8.2, 276, 277, 8, 8.25, R); I.box(-8.3, 8.3, 279, 279.6, 7.9, 8.4, R); for (let i = 0; i <= (hi ? 11 : 5); i++) { const x = -8.1 + 16.2 * i / (hi ? 11 : 5); I.bar(R(x, 277, 8.1), R(x, 279, 8.1), .18); } } ring(8.6, 0, 279.6, 280); arcade(8, 280, 2.9, hi ? .9 : 2.6, hi ? .07 : .2, 0); I.box(-5, 5, 280, 283.6, -5, 5, F[0]); I.box(-6, 6, 283.6, 284.2, -6, 6, F[0]);
  I.box(-3.6, 3.6, 284.2, 287.4, -3.6, 3.6, F[0]); I.box(-4.4, 4.4, 287.4, 287.9, -4.4, 4.4, F[0]); for (const R of F) { for (const s of [-1, 1]) { let p = null; for (let j = 0; j <= 7; j++) { const a = j / 7 * PI / 2, r = 1 + Math.cos(a) * 3, y = 287.9 + Math.sin(a) * 7.6, v = R(s * r, y, r); if (p && s > 0) I.bar(p, v, .3); p = v; } } if (hi) for (const x of [-2.4, 2.4]) I.bar(R(x, 287.9, 3.9), R(x * .6, 293.5, 2.4), .14); }
  const cyl = (r0, r1, y0, y1, k = 8, col) => { for (let i = 0; i < k; i++) { const a = i / k * PI * 2, b = (i + 1) / k * PI * 2, m = (a + b) / 2; I.quad([Math.sin(a) * r0, y0, Math.cos(a) * r0], [Math.sin(b) * r0, y0, Math.cos(b) * r0], [Math.sin(b) * r1, y1, Math.cos(b) * r1], [Math.sin(a) * r1, y1, Math.cos(a) * r1], [Math.sin(m), (r0 - r1) / (y1 - y0 + .01), Math.cos(m)], col || TOP); } };
  cyl(1.7, 1.7, 295.2, 296.2); cyl(1.4, 1.4, 296.2, 299.4); cyl(2, 1.8, 299.4, 299.9); cyl(1.8, .5, 299.9, 301.4); const G = [.3, .3, .3]; cyl(.62, .62, 301, 312, 6, G); cyl(.95, .95, 303, 309, 8, G); cyl(.42, .42, 312, 322, 6, G); cyl(.2, .06, 322, 330, 5, G);
  if (hi) for (const R of F) { for (let y = 303.5; y < 309; y += 1.3) I.box(-.5, .5, y, y + .9, .95, 1.25, R, G); for (let y = 312.5; y < 321; y += 1.7) I.bar(R(0, y, .3), R(0, y, 1.3), .12, G); for (const x of [-4.6, -2, 2.6, 4.8]) { I.bar(R(x, 283, 5.6), R(x, 287 + Math.abs(x), 5.6), .1, G); } }
  // ---------- lifts: inclined tracks in each leg, then the straight shaft to the top
  for (const L of LEG) for (const e of [.4, .6]) { let p = null; for (const h of [4, 14, 28, 42, 57, 75, 95, 113]) { const v = c(h, L, e, 1 - e); if (p) I.bar(p, v, hi ? .34 : .5); p = v; } } for (const [x, w] of hi ? [[1.5, .22], [.3, .16]] : [[1.2, .5]]) for (const [a, b] of LEG) I.bar([x * a, 118, x * b], [x * a, 276, x * b], w); if (hi) for (let h = 124; h < 274; h += 5) for (const R of F) I.bar(R(-1.5, h, 1.5), R(1.5, h, 1.5), .14);
  return I;
}

// W: world; M: its materials; H: height of the ground; worldly: the shared shader dressing
export function eiffel(W, scene, M, H, { worldly, shared }) {
  const px = 696, pz = -40, gy = H(px, pz), dir = Math.atan2(644, 640), lite = !!W.q.lite, G = new THREE.Group(), cs = Math.cos(dir), sn = Math.sin(dir), at = (x, z) => [px + x * cs + z * sn, pz - x * sn + z * cs]; G.position.set(px, gy, pz); G.rotation.y = dir; scene.add(G);
  // at night: golden floods from within, and for a while every few minutes the twenty thousand flashes
  const glow = 'float ey=vW.y-' + gy.toFixed(1) + ';float ef=.34+.5*vn(vec2(vW.x+vW.z*.6,vW.y)*.16)+.3*smoothstep(.55,1.,vn(vec2(vW.x-vW.z,vW.y*1.3)*.5));ef*=.42+.68*abs(dot(normal,vec3(.48,.36,.8)));totalEmissiveRadiance*=uNight*ef;', flash = 'float fl=step(fract(uTime/150.),.2)*uNight;if(fl>0.){vec3 fc=floor(vW*.9);float ft=h1(fc.xz+fc.y*7.3+floor(uTime*9.)*.37);totalEmissiveRadiance+=vec3(1.,.96,.86)*step(.982,ft)*7.;}';
  M.tower = worldly(new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: .66, metalness: .25, emissive: 0xffaa4e, emissiveIntensity: .5 }), { key: 'twr', color: 'diffuseColor.rgb*=.9+.2*vn(vec2(vW.x+vW.z,vW.y)*.4);', emis: glow + flash });
  const far = iron(false).mesh(M.tower); G.add(far); let near = null, job = 0;
  // the band of names: gold letters between the brackets
  { const cv = T.cv(4096, 256), x = cv.getContext('2d'); x.fillStyle = '#5d4433'; x.fillRect(0, 0, 4096, 256); x.textAlign = 'center'; x.textBaseline = 'middle'; NAMES.forEach((L, f) => L.split(' ').forEach((t, i) => { x.font = '700 38px Arial,Helvetica,sans-serif'; const w = 4096 / 18; x.fillStyle = '#4a3527'; x.fillRect(i * w + 8, f * 64 + 7, w - 16, 50); x.fillStyle = '#d9a63e'; x.fillText(t.replace('_', ' '), (i + .5) * w, f * 64 + 34, w - 30); })); const p = [], u = [], n = [], ix = [], y0 = 53.6, y1 = 55.7, o = 36.78, c = [];
    Q4.forEach(f => { const R = turn(f), k = p.length / 3; p.push(...R(-o, y0, o), ...R(o, y0, o), ...R(o, y1, o), ...R(-o, y1, o)); const m = R(0, 0, 1); for (let i = 0; i < 4; i++) { n.push(...m); c.push(1, 1, 1); } const v = 1 - f / 4; u.push(0, v - .25, 1, v - .25, 1, v, 0, v); ix.push(k, k + 1, k + 2, k, k + 2, k + 3); }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix); const t = T.tex(cv, true, 8), m = worldly(new THREE.MeshStandardMaterial({ map: t, roughness: .6 }), { key: 'twr-n', emis: 'totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.7,.35)*uNight*1.1;' }); G.add(new THREE.Mesh(g, m)); }
  // glass: pavilions between the legs on the first floor, second floor and summit galleries; lift cabins
  { const I = new Iron(), D = [.05, .02, .018], K = [.02, .026, .032]; for (const f of [0, 1, 3]) { const R = turn(f), S = (x, y, z) => R(x, y, z + (y > 60 ? 1.6 : 0) * (z > 25 ? 1 : -.4)); I.box(-15.5, 15.5, 57.7, 63.6, 19, 32, S, D); } { const R = turn(2); I.box(-13, 13, 57.7, 61.8, 20, 31, R, K); } for (const f of Q4) { const R = turn(f); I.box(-15.8, 15.8, 114, 117, 15.6, 16, R, K); I.box(-8, 8, 277, 279, 7.9, 8, R, K); I.box(-3, 3, 118.9, 120.8, 7, 7.06, R, K); }
    const m = worldly(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .12, metalness: .4 }), { key: 'twr-g', color: 'float gb=step(.94,fract((vW.x-vW.z)*.42));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.1,.07),gb);', emis: 'totalEmissiveRadiance+=vec3(1.,.72,.4)*uNight*(1.-gb)*.7;' }); G.add(I.mesh(m)); }
  const cab = (() => { const I = new Iron(), Y = [.5, .33, .03], K = [.03, .035, .04]; I.box(-2.2, 2.2, 0, 2.4, -1.8, 1.8, turn(0), Y); I.box(-2.25, 2.25, .9, 1.9, -1.85, 1.85, turn(0), K); I.box(-2.2, 2.2, 2.5, 4.9, -1.8, 1.8, turn(0), Y); I.box(-2.25, 2.25, 3.4, 4.4, -1.85, 1.85, turn(0), K); return I.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .4 })); })(), cabs = [0, 1].map(i => { const o = i ? cab.clone() : cab; G.add(o); return o; });
  // masonry: four battered blocks under each leg, on a common plinth
  { const b = W.quadB(), S = [.66, .6, .49], S2 = [.55, .5, .41]; for (const [sx, sz] of LEG) { const o = 62.4 - 12.9; { const [x, z] = at(sx * o, sz * o); b.box(x, gy - 4, z, 30.5, 4.7, 30.5, dir, S2); } for (const u of [0, 1]) for (const v of [0, 1]) { const X = sx * (62.4 - u * 25.8), Z = sz * (62.4 - v * 25.8), [x, z] = at(X - sx * (u ? -.6 : .6), Z - sz * (v ? -.6 : .6)); b.box(x, gy, z, 7.4, 2.1, 7.4, dir, S); b.box(x, gy + 2.1, z, 7.8, .35, 7.8, dir, S2); b.box(x, gy + 2.45, z, 5.6, 1.5, 5.6, dir, S); b.box(x, gy + 3.95, z, 6, .3, 6, dir, S2); } }
    b.mesh(M.plain); }
  // the plinths stop cars and walkers
  if (W.put) for (const [sx, sz] of LEG) for (let i = 0; i < 9; i++) for (const [a, b] of [[i / 8, 0], [i / 8, 1], [0, i / 8], [1, i / 8]]) { const [x, z] = at(sx * (35.4 + 28 * a), sz * (35.4 + 28 * b)); W.put(x, z, [x, z, 2, 5]); }
  // the two beams of the beacon
  const beams = new THREE.Group(); { const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false, vertexShader: 'varying float k;varying vec3 n,v;void main(){k=uv.y;vec4 p=modelViewMatrix*vec4(position,1.);v=normalize(p.xyz);n=normalMatrix*normal;gl_Position=projectionMatrix*p;}', fragmentShader: 'varying float k;varying vec3 n,v;void main(){float e=pow(abs(dot(normalize(n),v)),2.);gl_FragColor=vec4(vec3(.75,.84,1.)*.2*e*k*k,1.);}' }); for (const s of [1, -1]) { const g = new THREE.CylinderGeometry(.9, 26, 1500, 20, 1, true).translate(0, -750, 0).rotateX(-s * PI / 2 + s * .03); beams.add(new THREE.Mesh(g, m)); } beams.position.y = 298; beams.frustumCulled = false; G.add(beams); beams.visible = false; }
  const cabin = (o, leg, t) => { const h = 6 + 47 * t, k = prof(h, 1) - prof(h, 2) / 2; o.position.set(LEG[leg][0] * k, h, LEG[leg][1] * k); };
  W.updaters.push((cam, force) => {
    const d = Math.hypot(cam.x - px, cam.z - pz), t = shared.time.value, nv = shared.night.value; if (!lite && !near && d < 520 && (force || ++job > 20)) { near = iron(true).mesh(M.tower); G.add(near); }
    if (near) { const on = d < (near.visible ? 470 : 430); near.visible = on; far.visible = !on; } beams.visible = nv > .5; if (beams.visible) beams.rotation.y = t * .16; if (d < 900) { cabin(cabs[0], 0, .5 - .5 * Math.cos(t * .05)); cabin(cabs[1], 2, .5 + .5 * Math.cos(t * .043)); }
  });
  return G;
}
