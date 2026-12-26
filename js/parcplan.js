// Corrections to the plan of the parks, applied to a tile as it arrives: ground of the groves, trees in rows, heights measured over a tent.
import { redone } from './trocaplan.js';
const SC = .06;
// Tuileries: u along the great alley from the octagonal basin to the Louvre, v across it towards the rue de Rivoli
const O = [2866, 725], A = [.8956, -.4449], uv = (x, n) => [(x - O[0]) * A[0] + (n - O[1]) * A[1], -(x - O[0]) * A[1] + (n - O[1]) * A[0]], xn = (u, v) => [O[0] + u * A[0] - v * A[1], O[1] + u * A[1] + v * A[0]];
const GROVE = [[24, 250, -100, 106], [62, 331, -128, -100], [250, 331, -100, 46]], ALLEY = [[-150, 522, -106, 110]];
// the ground there is no higher than this, whatever the survey caught (the great basin carried a captive balloon)
const LOW = [[2866, 725, 47, 3225]];
export const tuileries = { uv, xn };
const over = (r, x, y) => { let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (const [p, q] of [[x, y], [x + 260, y], [x, y + 260], [x + 260, y + 260]]) { const [u, v] = uv(p, q); a = Math.min(a, u); b = Math.max(b, u); c = Math.min(c, v); d = Math.max(d, v); } return a < r[1] && b > r[0] && c < r[3] && d > r[2]; };
// cuts the triangles of a layer along the sides of rectangle r: [what stays, what lies inside]
function carve(L, r, x0, y0) {
  const [P, I, h] = L, V = Array.from(P), H = h && Array.from(h), K = [], M = [], E = i => { const [u, v] = uv(x0 + V[i * 2] * SC, y0 + V[i * 2 + 1] * SC); return [u - r[0], r[1] - u, v - r[2], r[3] - v]; }, fan = (Q, o) => { for (let i = 2; i < Q.length; i++) o.push(Q[0], Q[i - 1], Q[i]); };
  for (let t = 0; t < I.length; t += 3) { let Q = [I[t], I[t + 1], I[t + 2]]; const e = Q.map(E); if ([0, 1, 2, 3].some(k => e.every(q => q[k] <= 0))) { K.push(...Q); continue; }
    for (let k = 0; k < 4 && Q.length > 2; k++) { const S = Q.map(i => E(i)[k]), a = [], b = []; Q.forEach((i, n) => { const m = (n + 1) % Q.length, j = Q[m], p = S[n], q = S[m]; if (p >= 0) a.push(i); if (p <= 0) b.push(i); if (p * q < 0) { const f = p / (p - q), c = V.length / 2; V.push(Math.round(V[i * 2] + (V[j * 2] - V[i * 2]) * f), Math.round(V[i * 2 + 1] + (V[j * 2 + 1] - V[i * 2 + 1]) * f)); if (H) H.push(Math.round(H[i] + (H[j] - H[i]) * f)); a.push(c); b.push(c); } }); if (b.length > 2 && S.some(q => q < 0)) fan(b, K); Q = S.some(q => q > 0) ? a : []; }
    if (Q.length > 2) fan(Q, M); }
  const p = Int16Array.from(V), hh = H && Uint16Array.from(H), pack = J => hh ? [p, Uint16Array.from(J), hh] : [p, Uint16Array.from(J)]; return [pack(K), pack(M)];
}
const inside = (P, I, x, y) => { for (let t = 0; t < I.length; t += 3) { const a = I[t] * 2, b = I[t + 1] * 2, c = I[t + 2] * 2, s = (i, j) => (P[j] - P[i]) * (y - P[i + 1]) - (P[j + 1] - P[i + 1]) * (x - P[i]), p = s(a, b), q = s(b, c), r = s(c, a); if ((p >= 0 && q >= 0 && r >= 0) || (p <= 0 && q <= 0 && r <= 0)) return true; } return false; };
const join = (a, b) => { if (!a) return b; const n = a[0].length / 2, two = (p, q, T, o = 0) => { const r = new T(p.length + q.length); r.set(p); for (let i = 0; i < q.length; i++) r[p.length + i] = q[i] + o; return r; }; if (!a[2] != !b[2]) return null; const r = [two(a[0], b[0], Int16Array), two(a[1], b[1], Uint16Array, n)]; if (a[2]) r.push(two(a[2], b[2], Uint16Array)); return r; };
// o: one tile beyond the first map, as unpacked; x0, y0: its south-west corner on the map
export function park(o, x0, y0) {
  for (const [x, n, r, top] of LOW) { if (x + r < x0 || x - r > x0 + 260 || n + r < y0 || n - r > y0 + 260) continue; const low = (a, i, X, Y) => { if (a[i] > top && Math.hypot(X - x, Y - n) < r) a[i] = top; };
    for (let i = 0; i < o.H.length; i++) low(o.H, i, x0 + i % 27 * 10, y0 + (i / 27 | 0) * 10); if (o.h) o.h[0].forEach((c, k) => { for (let m = 0; m < 121; m++) low(o.h[1], k * 121 + m, x0 + c % 26 * 10 + m % 11, y0 + (c / 26 | 0) * 10 + (m / 11 | 0)); });
    for (const L in o.g || {}) { const g = o.g[L]; if (Array.isArray(g) && g[2] && L != 'kerb') for (let i = 0; i < g[2].length; i++) low(g[2], i, x0 + g[0][i * 2] * SC, y0 + g[0][i * 2 + 1] * SC); } }
  if (!o.g) return; let grove = null;
  for (const [L, R] of [['grass', GROVE], ['pave', ALLEY]]) for (const r of R) { if (!o.g[L] || !over(r, x0, y0)) continue; const [k, m] = carve(o.g[L], r, x0, y0); if (!m[1].length) continue; const all = join(grove, m); if (!all) continue; grove = all; o.g[L] = k; if (L == 'grass') plant(o, m, r, x0, y0); }
  if (grove) o.g.grove = grove;
}
// chestnut trees, one every seven metres and a half in rows along the alley, clear of the paths
function plant(o, m, r, x0, y0) {
  const T = Array.from(o.t || []), old = []; for (let i = 0; i < T.length; i += 3) old.push([T[i] / 10, T[i + 1] / 10]); const D = 7.5;
  for (let i = Math.ceil(r[0] / D); i * D < r[1]; i++) for (let j = Math.ceil(r[2] / D); j * D < r[3]; j++) { if (Math.abs(j * D) < 12) continue; const [x, n] = xn(i * D, j * D); if (x < x0 || x >= x0 + 260 || n < y0 || n >= y0 + 260) continue; if (![[0, 0], [1.6, 0], [-1.6, 0], [0, 1.6], [0, -1.6]].every(([a, b]) => { const X = (x + a - x0) / SC, Y = (n + b - y0) / SC; return inside(m[0], m[1], X, Y); }) || old.some(q => Math.hypot(q[0] - x, q[1] - n) < 5)) continue; T.push(Math.round(x * 10), Math.round(n * 10), 68 + ((i * 31 + j * 17) % 9 + 9) % 9 * 2); }
  o.t = T;
}

// kiosks and toy theatres whose height was taken from the trees above them: low sheds, by tile of the plan
const HUT = { m209: [3, 6, 7, 8, 9, 10, 11, 12, 13, 14], m191: [0], m158: [8, 11], m210: [4], m192: [2], t1449: [0], t1518: [2, 3], t1588: [2], t1589: [3, 4, 5, 6] };
export const huts = (t, L) => { for (const i of HUT[t] || []) if (L[i]) { L[i][0] = 2; L[i][1] = 32; L[i][2] = 0; } };
// tubs, railings and trees of the plan that stand in the basins modelled in js/parcs.js: [x, n, radius]
const TUB = [[363, 351, 75], [-603.8, -1971.2, 3]], RAIL = [[400, 316, 26], [1885, 2462, 28]], WET = [[1884, 2460, 11], [363, 351, 13], [345, 369, 13], [382, 332, 13], [398, 318, 21]], hit = (L, x, n) => L.some(c => Math.hypot(x - c[0], n - c[1]) < c[2]);
export const bare = (x, n) => hit(WET, x, n);
export const stray = o => { if (redone(o[1] / 10, o[2] / 10)) return true; if (o[0] == 'o') return hit(TUB, o[1] / 10, o[2] / 10); if (o[0] != 'f' || !o[5]?.length) return false; let x = 0, n = 0; const P = Array.isArray(o[5][0]) ? o[5].flat() : o[5]; for (let i = 0; i < P.length; i += 2) { x += P[i]; n += P[i + 1]; } if (o[3] == 1 && o[4] == 30 && Math.hypot(o[1] / 10 - 1720, o[2] / 10 - 2370) < 200) { o[3] = 0; o[4] = 5; } /* low hoops round the lawns of the parc Monceau, not wire netting */ if (o[3] == 2 && o[4] == 21 && Math.hypot(o[1] / 10 - 370, o[2] / 10 - 365) < 95) o[4] = 7; /* the terraces of the Trocadéro: low parapets, so the axis stays open from the Seine */ return hit(RAIL, x / P.length / 5, n / P.length / 5); };
