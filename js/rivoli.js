// Rue de Rivoli, from the Concorde to the rue de Rohan: the uniform fronts of Percier and Fontaine. A walkable gallery
// under round arches with its lanterns and shops, three floors with their balconies, a rounded zinc roof with dormers.
import { materials } from './monkit.js';
import { shopfront } from './shops.js';
export const DEPTH = 3.6;                                  // from the front of the piers to the shop windows
const PIER = .82, THICK = .7, BAY = 3.3, ROOF = 2.8, TOP = 21;
// the line of the north side, on the map (x, north): the houses that front it face south
const A = [2839, 952], B = [3940, 415], LEN = Math.hypot(B[0] - A[0], B[1] - A[1]), T = [(B[0] - A[0]) / LEN, (B[1] - A[1]) / LEN], N = [-T[1], T[0]];
const onRivoli = (x1, n1, x2, n2) => {
  const l = Math.hypot(x2 - x1, n2 - n1); if (l < 4) return false;
  const mx = (x1 + x2) / 2 - A[0], mn = (n1 + n2) / 2 - A[1], s = mx * T[0] + mn * T[1], o = mx * N[0] + mn * N[1];
  // outward normal of an edge, on the map: (n2 - n1, x1 - x2)
  return s > -10 && s < 1040 && o > -8 && o < 1 && ((n2 - n1) * N[0] + (x1 - x2) * N[1]) / l < -.95;
};
// Marks the arcaded houses of a tile: rec.arc[edge] is 1 for a front on the street, 2 for the end of a gallery (a side of the
// house, cut at the depth of the gallery). Shop fronts and doors follow the new numbering of the edges.
export function arcades(L) {
  for (const r of L) {
    if (r.arc || r[0] == 9 || r[0] == 11) continue;
    const R = r[4], n = R.length / 2, pt = i => [R[(i % n) * 2] / 10, R[(i % n) * 2 + 1] / 10], party = i => r[5][i] == '1';
    const front = Array.from({ length: n }, (_, i) => !party(i) && onRivoli(...pt(i), ...pt(i + 1)));
    if (!front.includes(true)) continue;
    const pts = [], pw = [], arc = [], map = [];          // map[old edge]: new index and the distance cut off its start
    for (let i = 0; i < n; i++) {
      const [x1, y1] = pt(i), [x2, y2] = pt(i + 1), l = Math.hypot(x2 - x1, y2 - y1), add = (x, y, a) => { pts.push(Math.round(x * 10), Math.round(y * 10)); pw.push(r[5][i]); arc.push(a); };
      const at = d => [x1 + (x2 - x1) * d / l, y1 + (y2 - y1) * d / l];
      let head = !front[i] && front[(i + n - 1) % n] && l > 1.5, tail = !front[i] && front[(i + 1) % n] && l > 1.5;
      if (front[i]) { map[i] = [arc.length, 0, l]; add(x1, y1, 1); continue; }
      const h = head ? Math.min(DEPTH, tail ? l / 2 : l) : 0, t = tail ? Math.min(DEPTH, l - h) : 0;
      if (h) add(x1, y1, 2);
      if (l - h - t > .2) { map[i] = [arc.length, h, l - h - t]; add(...at(h), 0); }
      if (t) add(...at(l - t), 2);
    }
    const moved = (e, a, b) => { const m = map[e]; if (!m) return null; const u = Math.max(0, a - m[1] * 10), v = Math.min(m[2] * 10, b - m[1] * 10); return v > u ? [m[0], u, v] : null; };
    if (r.fr) r.fr = r.fr.flatMap(f => { const m = moved(f[1], f[2], f[3]); return m ? [[f[0], ...m, f[4], f[5]]] : []; });
    if (r[8]) { const d = []; for (let i = 0; i + 3 < r[8].length; i += 4) { const m = moved(r[8][i], r[8][i + 1], r[8][i + 2]); if (m) d.push(...m, r[8][i + 3]); } r[8] = d; }
    r[4] = pts; r[5] = pw.join(''); r.arc = arc; r[0] = 0; r[1] = r[2] + TOP * 10;   // one height for the whole street
  }
}
// for the map under the player's feet: the gallery is open ground, the piers are solid
export function gallery(r, i) {
  const R = r[4], n = R.length / 2, j = (i + 1) % n, x1 = R[i * 2] / 10, z1 = -R[i * 2 + 1] / 10, x2 = R[j * 2] / 10, z2 = -R[j * 2 + 1] / 10;
  const l = Math.hypot(x2 - x1, z2 - z1) || 1, tx = (x2 - x1) / l, tz = (z2 - z1) / l, nx = -tz, nz = tx, P = (t, o) => [x1 + tx * t + nx * o, z1 + tz * t + nz * o];
  const bays = Math.max(1, Math.round(l / BAY)), w = l / bays, front = r.arc[i] == 1;
  const piers = []; for (let k = 0; k <= bays; k++) { const a = Math.max(0, k * w - PIER / 2), b = Math.min(l, k * w + PIER / 2); piers.push([P(a, 0), P(b, 0), P(b, -THICK), P(a, -THICK)]); }
  return { piers, floor: front ? [P(0, .2), P(l, .2), P(l, -DEPTH), P(0, -DEPTH)] : null, back: front ? [...P(0, -DEPTH), ...P(l, -DEPTH)] : null };
}

export const fresh = quadB => ({ rust: quadB(), stone: quadB(), pale: quadB(), shade: quadB(), glass: quadB(), lead: quadB(), iron: quadB(), rail: quadB(), floor: quadB(), lamp: quadB() });
// [builder, material, casts a shadow, small enough to be dropped far away]
export const meshes = (G, M) => { const m = materials(); return [[G.rust, m.rust, true], [G.stone, m.lime, true], [G.pale, m.pale, true], [G.shade, m.shade, false], [G.glass, m.glass, false], [G.lead, m.lead, true], [G.iron, m.iron, false, true], [G.rail, M.rail, false, true], [G.floor, M.pave, false], [G.lamp, M.lamp, false, true]]; };

// a flat piece turned towards n, whatever the order of its corners; uv in metres for the joints of the stone
const quad = (b, p, n) => {
  const [a, c, d] = p, ux = c[0] - a[0], uy = c[1] - a[1], uz = c[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
  if ((uy * vz - uz * vy) * n[0] + (uz * vx - ux * vz) * n[1] + (ux * vy - uy * vx) * n[2] < 0) p = [p[0], p[3], p[2], p[1]];
  const flat = Math.abs(n[1]) > .7, side = Math.abs(n[0]) > Math.abs(n[2]);
  b.q(...p, n, p.flatMap(q => flat ? [q[0], q[2]] : [side ? q[2] : q[0], q[1]]));
};

// the frame of one front: t along the street, y up, o out of the wall
function frame(x0, z0, tx, tz) {
  const nx = -tz, nz = tx, ry = Math.atan2(-tz, tx);
  const P = (t, y, o = 0) => [x0 + tx * t + nx * o, y, z0 + tz * t + nz * o];
  return { nx, nz, P, N: [nx, 0, nz], face: (b, t0, t1, y0, y1, o = 0) => { if (t1 - t0 > .01 && y1 - y0 > .01) quad(b, [P(t0, y0, o), P(t1, y0, o), P(t1, y1, o), P(t0, y1, o)], [nx, 0, nz]); },
    box: (b, t0, t1, y0, y1, o0, o1) => { const [x, , z] = P((t0 + t1) / 2, 0, (o0 + o1) / 2); b.box(x, y0, z, t1 - t0, y1 - y0, o1 - o0, ry); },
    lay: (b, t0, t1, y0, y1, o0, o1, up) => quad(b, [P(t0, y0, o0), P(t1, y0, o0), P(t1, y1, o1), P(t0, y1, o1)], [nx * (up < 0 ? 0 : .1), up, nz * (up < 0 ? 0 : .1)]) };
}

// a window in its stone surround, with its white woodwork
function window_(F, G, c, y, w, h, hood) {
  const a = c - w / 2, b = c + w / 2;
  F.face(G.glass, a, b, y, y + h, .02);
  F.box(G.pale, a - .16, a, y, y + h, 0, .1); F.box(G.pale, b, b + .16, y, y + h, 0, .1); F.box(G.pale, a - .2, b + .2, y + h, y + h + .18, 0, .14);
  if (hood) { F.box(G.pale, a - .28, b + .28, y + h + .34, y + h + .46, 0, .24); F.box(G.pale, c - .1, c + .1, y + h + .18, y + h + .34, 0, .16); }
  F.box(G.pale, c - .035, c + .035, y, y + h, 0, .06); for (const k of [.36, .7]) F.box(G.pale, a, b, y + h * k - .025, y + h * k + .025, 0, .05);
}

// e: the edge (i, j, l, tx, tz) from X, Z; kind 1 front, 2 end of gallery. fronts: the shops on this edge
export function arcade(G, C, W, e, X, Z, kind, base, wallTop, fronts, styles, seed, lite) {
  const H = W.H, F = frame(X[e.i], Z[e.i], e.tx, e.tz), L = e.l, bays = Math.max(1, Math.round(L / BAY)), w = L / bays, r = (w - PIER) / 2, seg = lite ? 6 : 12;
  const at = (t, o) => { const p = F.P(t, 0, o); return H(p[0], p[2]) + .14; };
  // all the arches of one house stand at the same height, even where the street slopes
  const g = Math.max(at(0, .3), at(L, .3), at(L / 2, .3)), spring = g + 4.25, G1 = g + 6.55, ceil = G1 - .45;
  // ---- piers and arches
  for (let k = 0; k <= bays; k++) {
    const c = k * w, a = Math.max(0, c - PIER / 2), b = Math.min(L, c + PIER / 2), foot = Math.min(at(a, .1), at(b, .1)) - 1.2;
    for (const o of [0, -THICK]) quad(G.rust, [F.P(a, foot, o), F.P(b, foot, o), F.P(b, spring, o), F.P(a, spring, o)], o ? [-F.nx, 0, -F.nz] : F.N);
    for (const [t, s] of [[a, -1], [b, 1]]) quad(G.rust, [F.P(t, foot, 0), F.P(t, foot, -THICK), F.P(t, spring, -THICK), F.P(t, spring, 0)], [e.tx * s, 0, e.tz * s]);
    F.box(G.pale, a - .06, b + .06, foot, at(c, .1) + .55, -THICK - .06, .08);      // plinth
    F.box(G.pale, a - .09, b + .09, spring - .16, spring + .06, -THICK - .08, .12); // impost
    for (const o of [0, -THICK]) F.face(G.rust, a, b, spring, G1, o);
  }
  for (let k = 0; k < bays; k++) {
    const c = (k + .5) * w, pt = (i, R) => { const q = Math.PI * (1 - i / seg); return [c + Math.cos(q) * R, spring + Math.sin(q) * R]; };
    for (let i = 0; i < seg; i++) {
      const [t0, y0] = pt(i, r), [t1, y1] = pt(i + 1, r), [u0, v0] = pt(i, r + .24), [u1, v1] = pt(i + 1, r + .24), qm = Math.PI * (1 - (i + .5) / seg), dx = -Math.cos(qm), dy = -Math.sin(qm);
      for (const o of [0, -THICK]) quad(G.rust, [F.P(t0, y0, o), F.P(t1, y1, o), F.P(t1, G1, o), F.P(t0, G1, o)], o ? [-F.nx, 0, -F.nz] : F.N);
      quad(G.pale, [F.P(t0, y0, 0), F.P(t1, y1, 0), F.P(t1, y1, -THICK), F.P(t0, y0, -THICK)], [e.tx * dx, dy, e.tz * dx]);           // under the arch
      quad(G.pale, [F.P(t0, y0, .07), F.P(t1, y1, .07), F.P(u1, v1, .07), F.P(u0, v0, .07)], F.N);                                  // moulded band round it
      quad(G.pale, [F.P(u0, v0, 0), F.P(u1, v1, 0), F.P(u1, v1, .07), F.P(u0, v0, .07)], [-e.tx * dx, -dy, -e.tz * dx]);
    }
    F.box(G.pale, c - .17, c + .17, spring + r - .06, spring + r + .46, 0, .16);    // keystone
    // the lantern hung in the arch
    F.box(G.iron, c - .012, c + .012, spring + .62, spring + r, -.36, -.34);
    F.box(G.lamp, c - .15, c + .15, spring + .18, spring + .56, -.49, -.21);
    F.box(G.iron, c - .2, c + .2, spring + .56, spring + .63, -.54, -.16); F.box(G.iron, c - .11, c + .11, spring + .12, spring + .18, -.45, -.25);
    for (const s of [-.15, .15]) for (const o of [-.49, -.21]) F.box(G.iron, c + s - .014, c + s + .014, spring + .18, spring + .56, o - .014, o + .014);
  }
  // ---- the gallery: paving, ceiling with its beams, shops and the windows of the entresol
  if (kind == 1) {
    for (let k = 0; k < bays; k++) { const a = k * w, b = a + w; quad(G.floor, [F.P(a, at(a, .25), .25), F.P(b, at(b, .25), .25), F.P(b, at(b, -DEPTH), -DEPTH), F.P(a, at(a, -DEPTH), -DEPTH)], [0, 1, 0]); }
    F.lay(G.shade, 0, L, ceil, ceil, -DEPTH, -THICK, -1); F.face(G.shade, 0, L, ceil, G1, -THICK - .01);
    for (let k = 0; k <= bays; k++) F.box(G.pale, Math.max(0, k * w - .18), Math.min(L, k * w + .18), ceil - .22, ceil, -DEPTH, -THICK);
    const back = F.P(0, 0, -DEPTH), V = { x0: back[0], z0: back[2], tx: e.tx, tz: e.tz, nx: F.nx, nz: F.nz };
    const low = Math.min(at(0, -DEPTH), at(L, -DEPTH), at(L / 2, -DEPTH)) - 1.2, shop = g + 3.75;
    let t = 0; const bare = (a, b) => {
      F.face(G.stone, a, b, low, shop, -DEPTH);
      const n = Math.floor((b - a) / 2.2); for (let i = 0; i < n; i++) { const c = a + (b - a) * (i + .5) / n, f = frame(V.x0, V.z0, e.tx, e.tz), y = at(c, -DEPTH); f.face(G.glass, c - .6, c + .6, y, y + 2.8, .03); for (const s of [-.66, 0, .66]) f.box(G.iron, c + s - .05, c + s + .05, y, y + 2.8, 0, .07); f.box(G.pale, c - .85, c + .85, y + 2.8, y + 3.05, 0, .14); }
    };
    for (const f of [...fronts || []].sort((p, q) => p[2] - q[2])) {
      const a = Math.max(t, f[2] / 10), b = Math.min(L, f[3] / 10); if (b - a < 1.8 || f[4] < 0) continue;
      bare(t, a); const y0 = Math.max(at(a, -DEPTH), at(b, -DEPTH)); F.face(G.stone, a, b, low, y0, -DEPTH); F.face(G.stone, a, b, y0 + 3.75, shop, -DEPTH);
      shopfront(C.shop, C.board, V, a, b, y0, y0 + 3.75, styles[f[4]], f[5], seed + f[2]); t = b;
    }
    bare(t, L);
    F.face(G.stone, 0, L, shop, ceil, -DEPTH); F.box(G.pale, 0, L, shop, shop + .14, -DEPTH, -DEPTH + .12);
    const B = frame(V.x0, V.z0, e.tx, e.tz);
    for (let k = 0; k < bays; k++) window_(B, G, (k + .5) * w, shop + .45, 1.7, ceil - shop - .9, false);
  }
  // ---- band, three floors, two long balconies, cornice
  F.face(G.stone, 0, L, G1, wallTop, 0);
  F.box(G.pale, 0, L, G1 - .1, G1 + .14, 0, .18);
  const span = wallTop - G1, floors = [[0, .39], [.39, .71], [.71, 1]].map(([a, b]) => [G1 + span * a, span * (b - a)]);
  floors.forEach(([y, h], f) => {
    for (let k = 0; k < bays; k++) window_(F, G, (k + .5) * w, y + (f == 0 ? .25 : .7), f == 2 ? 1.1 : 1.25, Math.min(h - (f == 0 ? .85 : 1.15), [2.75, 2.1, 1.75][f]), f < 2);
    if (f == 1) F.box(G.pale, 0, L, y - .06, y + .08, 0, .12);
    if (f == 0 || f == 2) {
      const d = f ? .55 : .8, yb = y + (f == 0 ? .25 : .7);
      F.box(G.pale, 0, L, yb - .18, yb, 0, d);
      for (let k = 0; k <= bays; k++) { const c = Math.max(.1, Math.min(L - .1, k * w)); F.box(G.pale, c - .09, c + .09, yb - .52, yb - .18, 0, d * .65); F.box(G.iron, c - .025, c + .025, yb, yb + 1.04, d - .09, d - .04); }
      const u = L / 1.9; G.rail.q(F.P(0, yb, d - .06), F.P(L, yb, d - .06), F.P(L, yb + .98, d - .06), F.P(0, yb + .98, d - .06), F.N, [0, 0, u, 0, u, 1, 0, 1]);
      F.box(G.iron, 0, L, yb + .98, yb + 1.03, d - .09, d - .03);
    }
  });
  F.box(G.pale, 0, L, wallTop - .42, wallTop - .2, 0, .28); F.box(G.pale, 0, L, wallTop - .2, wallTop + .08, 0, .46);
  for (let t = .25; !lite && t < L; t += .5) F.box(G.pale, t - .08, t + .08, wallTop - .58, wallTop - .42, 0, .2);
}

// the rounded zinc roof, from the cornice (a, b) to the edge of the flat part (c, d), with a dormer on every bay
export function roof(G, a, b, c, d, n, top, front, lite) {
  const seg = lite ? 3 : 6, y0 = a[1], h = top - y0, mix = (p, q, s) => { const k = 1 - Math.cos(s * Math.PI / 2); return [p[0] + (q[0] - p[0]) * k, y0 + h * Math.sin(s * Math.PI / 2), p[2] + (q[2] - p[2]) * k]; };
  for (let i = 0; i < seg; i++) { const s = (i + .5) / seg * Math.PI / 2, co = Math.cos(s), si = Math.sin(s) * .7, l = Math.hypot(co, si); G.lead.q(mix(a, d, i / seg), mix(b, c, i / seg), mix(b, c, (i + 1) / seg), mix(a, d, (i + 1) / seg), [n[0] * co / l, si / l, n[2] * co / l], [0, 0, 1, 0, 1, 1, 0, 1]); }
  const L = Math.hypot(b[0] - a[0], b[2] - a[2]); if (!front || L < 3) return;
  const F = frame(a[0], a[2], (b[0] - a[0]) / L, (b[2] - a[2]) / L), bays = Math.max(1, Math.round(L / BAY)), w = L / bays;
  for (let k = 0; k < bays; k++) {
    const m = (k + .5) * w, y = y0 + .45;
    F.box(G.pale, m - .62, m - .46, y, y + 1.35, -1.3, -.12); F.box(G.pale, m + .46, m + .62, y, y + 1.35, -1.3, -.12);
    F.face(G.glass, m - .46, m + .46, y + .1, y + 1.3, -.16);
    F.box(G.pale, m - .03, m + .03, y + .1, y + 1.3, -.18, -.12); F.box(G.pale, m - .62, m + .62, y, y + .1, -.3, -.08);
    F.box(G.pale, m - .7, m + .7, y + 1.3, y + 1.46, -1.5, -.04); F.box(G.lead, m - .46, m + .46, y + 1.46, y + 1.66, -1.5, -.1);
    if (k % 3 == 1) { F.box(G.stone, m + w / 2 - .5, m + w / 2 + .5, top - 1, top + 1.3, -ROOF - .9, -ROOF - .4); for (const s of [-.3, 0, .3]) F.box(G.shade, m + w / 2 + s - .09, m + w / 2 + s + .09, top + 1.3, top + 1.7, -ROOF - .75, -ROOF - .55); }
  }
}
export { ROOF };
