// The edge of the Trocadéro esplanade: a straight terrace wall over the gardens and, on each side, a great stair in two flights.
import * as THREE from 'three';
import { Chantier } from './monkit.js';
import { O, Q, TOP, MID, LOW, F, D, A1, A2, B1, B2, END } from './trocaplan.js';
function* terrace(W, lite) {
  const P = t => [O[0] + F * Q + t * Q, O[1] - F * Q + t * Q], c = new Chantier(W, P(-B1), P(B1), LOW, lite), m = c.m, T = TOP - LOW, N = MID - LOW, up = .1, wall = m.sun || m.lime;
  // the terrace: plinth, tall bays of the theatre between flat piers, cornice, balustrade
  c.box(wall, -B1, B1, -3, T, -1.2, 0); c.box(m.pale, -A1, A1, -3, 1, 0, .25); c.mould(m.pale, [[-B1, 0], [B1, 0]], T - .7, [[0, 0], [.3, .15], [.3, .5], [.42, .55], [.42, .86], [-1.4, .9]], false); c.rail([[-B1, .1], [B1, .1]], T + .2, { closed: false, h: 1.05 });
  for (let i = 0; i < 9; i++) { const x = (i - 4) * 4.4; c.win(x, 1, .02, 2.5, 7.6, { head: 0 }); } for (let i = 0; i < 10; i++) c.pilaster((i - 4.5) * 4.4, 1, 0, T - 1.7, .9, .3);
  { const n = 41, g = new THREE.PlaneGeometry(B1 * 2, 21, n, 1).rotateX(-Math.PI / 2).translate(0, T + .15, -10.5), p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) { const [x, z] = c.at(p.getX(i), p.getZ(i)); u.setXY(i, x / 3, z / 3); } c.add(W.mat.pave, g); } c.hedge(-B1, -.3, B1, -.3, .5); yield;
  for (const s of [-1, 1]) {
    const box = (M, a, b, y0, y1, z0, z1) => c.box(M, Math.min(s * a, s * b), Math.max(s * a, s * b), y0, y1, z0, z1), n1 = 38, n2 = 29;
    for (let i = 0; i < n1; i++) box(m.pale, A1 + (A2 - A1) * i / n1, A1 + (A2 - A1) * (i + 1) / n1 + .04, -2, N * (i + 1) / n1 + up, 0, D);
    for (let i = 0; i < n2; i++) box(m.pale, B1 + (B2 - B1) * i / n2, B1 + (B2 - B1) * (i + 1) / n2 + .04, -2, T - (T - N) * i / n2 + up, -D, 0);
    box(m.pale, A2, END, -2, N + up, 0, D); box(m.pale, B2, END, -2, N + up, -D, 0); yield;
    // parapets that follow the slope, with a coping
    const para = (L, z0, z1) => { c.ext(wall, [[s * L[0][0], -3], ...L.map(([a, y]) => [s * a, y + 1]), [s * L.at(-1)[0], -3]], z0, z1); c.ext(m.pale, [...L.map(([a, y]) => [s * a, y + 1]), ...L.slice().reverse().map(([a, y]) => [s * a, y + 1.2])], z0 - .1, z1 + .1); c.hedge(s * L[0][0], (z0 + z1) / 2, s * L.at(-1)[0], (z0 + z1) / 2, .5); };
    para([[A1, 0], [A2, N], [END + .5, N]], D, D + .5); para([[B1, T], [B2, N]], -.25, .25); para([[B1, T], [B2, N], [END + .5, N]], -D - .5, -D);
    box(wall, END, END + .5, -3, N + 1, -D - .5, D + .5); box(m.pale, END - .1, END + .6, N + 1, N + 1.2, -D - .6, D + .6); c.hedge(s * (END + .25), -D, s * (END + .25), D, .5);
    // end blocks: at the foot of the stair, at the turn, at the corner of the terrace
    for (const [a, z, y, h] of [[A1 - .3, D + .25, 0, 2], [END + .25, D + .25, N, 1.7], [B1, 0, T, 1.7], [B2, 0, N, 1.7]]) { box(m.pale, a - .6, a + .6, -2, y + h, z - .6, z + .6); box(m.pale, a - .75, a + .75, y + h, y + h + .2, z - .75, z + .75); c.put(s * a, z, .8); } yield;
  }
  yield* c.finish(W.sceneM); return c.g;
}
export const MORE = [{ x: 278, n: 435, f: terrace }];
