// The rest of the city, beyond the first map. Its plan (streets, river, bridges, parks, addresses) is small and known from the start; the streets
// themselves come in tiles of 260 m, sixteen to a file, read when one drives near them and put away behind. Written by tools/paris_pack.py.
const TY = [Uint16Array, Int16Array, Int32Array, Uint32Array, Uint8Array];
// a packed block: text, then arrays of small numbers (tools/pack.py); returns the text with its arrays in place
async function open(b64) {
  const s = atob(b64), z = new Uint8Array(s.length); for (let i = 0; i < z.length; i++) z[i] = s.charCodeAt(i);
  const u = new Uint8Array(await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer()), n = u[0] | u[1] << 8 | u[2] << 16 | u[3] << 24, J = JSON.parse(new TextDecoder().decode(u.subarray(4, 4 + n))); let q = 4 + n;
  const A = J.a.map(([t, len, step, mode]) => { const o = new TY[t](len); let top = -1; for (let i = 0; i < len; i++) { let v = 0, m = 1, b; do { b = u[q++]; v += (b & 127) * m; m *= 128; } while (b > 127); if (mode == 1) o[i] = (v % 2 ? -(v + 1) / 2 : v / 2) + (i < step ? 0 : o[i - step]); else if (mode == 2) { const w = top + 1 - v; o[i] = w; if (w > top) top = w; } else o[i] = v; } return o; });
  const put = v => { if (typeof v == 'string') return v[0] == '@' ? A[+v.slice(1)] : v; if (v && typeof v == 'object') for (const k in v) { const w = v[k]; if (typeof w == 'string' ? w[0] == '@' : typeof w == 'object') v[k] = put(w); } return v; };
  return put(J.d);
}
// plain lists: what builds the houses multiplies them by fractions, which a list of whole numbers would round
const cut = (len, a) => { let o = 0; return Array.from(len, n => Array.from(a.subarray(o, o += n))); };
const dec64 = (s, A) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new A(u.buffer); };
// one street plan, one river, one list of bridges and of addresses for both halves
export async function joinCity(D) {
  if (!D.paris || typeof DecompressionStream == 'undefined') return; const E = await open(D.paris[0]), S = D.streets, T = D.terrain, add = (a, b) => { for (const v of b) a.push(v); };
  add(S.names, E.names); add(S.nodes, E.nodes); add(S.ctl, E.ctl); add(D.shops.styles, E.styles);
  const [a, b, ow, cl, nm, n, p, f, nl, kb, lev] = E.e; let o = 0; for (let i = 0; i < a.length; i++) { const e = o + n[i] * 2; S.edges.push([a[i], b[i], ow[i], cl[i], nm[i], p.subarray(o, e), f.subarray(o, e), nl[i], kb.subarray(o, e), lev[i]]); o = e; }
  { const [n, xy, h] = E.quay; let o = 0; for (const c of n) { T.quay.push(Array.from(xy.subarray(o, o + c))); T.quayh.push(Array.from(h.subarray(o / 2, (o + c) / 2))); o += c; } }
  { const [L, xy] = E.a; let i = 0; for (const [s, k, ns] of L) D.addresses.push([s, k, ns.split(',').map(n => `${n}:${xy[i++]}:${xy[i++]}`).join()]); }
  const cat = (s, v, A, o) => { const x = dec64(s, A), r = new A(x.length + v.length); r.set(x); for (let i = 0; i < v.length; i++) r[x.length + i] = v[i] + o; return r; }, nr = atob(T.river.p).length / 8; T.river = { p: cat(T.river.p, E.river[0], Int32Array, 0), i: cat(T.river.i, E.river[1], Uint32Array, nr) };
  for (const d of E.decks) { d.w = Array.from(d.w); D.levels.decks.push(d); }
  const { x0, y0, nx, ny } = E, at = new Int32Array(nx * ny).fill(-1), k0 = T.cnx * T.cny, CH = T.ch; E.tiles.forEach((g, i) => { at[g] = k0 + i; });
  T.city = { x0, y0, nx, ny, sx: E.sx, sy: E.sy, h: E.h, tiles: E.tiles, parks: cut(E.parks[0], E.parks[1]).map(g => Float32Array.from(g, (v, i) => i % 2 ? -v : v)), key: (x, z) => { const i = Math.floor((x - x0) / CH), j = Math.floor((-z - y0) / CH); return i < 0 || j < 0 || i >= nx || j >= ny ? -1 : at[i + nx * j]; } };
}
// ground beyond the first map: every 52 m, every ten once a tile is there, and to the metre along quays and walls
export function cityGround(D) {
  const E = D.city, { h, x0, y0, sx, sy, nx } = E, W = D.x0, X = D.x0 + D.cnx * D.ch, S = D.y0, N = D.y0 + D.cny * D.ch, fine = [], grid = [];
  const flat = (A, B, C, F, s, t) => ((A * (1 - s) + B * s) * (1 - t) + (C * (1 - s) + F * s) * t) / 100, mix = (A, B, C, F, s, t) => Math.max(A, B, C, F) - Math.min(A, B, C, F) > 80 ? (t < .5 ? s < .5 ? A : B : s < .5 ? C : F) / 100 : flat(A, B, C, F, s, t);
  return { fine, grid, has: (x, z) => x > X || x < W || -z > N || -z < S, G(x, z) {
    const a = x - x0, b = -z - y0, I = Math.floor(a / 260), J = Math.floor(b / 260), g = I >= 0 && I < nx ? I + nx * J : -1, H = grid[g];
    if (H) { const u = (a - I * 260) / 10, v = (b - J * 260) / 10, i = Math.min(25, u | 0), j = Math.min(25, v | 0), s = u - i, t = v - j, f = fine[g]; if (f) { const c = f.m[i + 26 * j]; if (c >= 0) { const p = s * 10, q = t * 10, m = Math.min(9, p | 0), n = Math.min(9, q | 0), o = c * 121 + n * 11 + m, V = f.v; return mix(V[o], V[o + 1], V[o + 11], V[o + 12], p - m, q - n); } } const k = j * 27 + i; return flat(H[k], H[k + 1], H[k + 27], H[k + 28], s, t); }
    const u = Math.max(0, Math.min(sx - 1.001, a / 52)), v = Math.max(0, Math.min(sy - 1.001, b / 52)), i = u | 0, j = v | 0, k = j * sx + i; return flat(h[k], h[k + 1], h[k + sx], h[k + sx + 1], u - i, v - j); } };
}
// reads and puts away; K: what city.js knows how to build. A block is four tiles, a file four blocks
export class Tiles {
  constructor(W, E, C, base, K) {
    this.W = W; this.C = C; this.K = K; this.jobs = []; this.text = new Map(); this.R = W.q.lite ? 880 : Math.min(1700, W.q.far * .75); this.err = 0; const m = new Map();
    E.tiles.forEach((g, i) => { const a = g % E.nx >> 1, b = (g / E.nx | 0) >> 1, id = a + '-' + b, c = C[base + i]; let f = m.get(id); if (!f) m.set(id, f = { id, file: (a >> 1) + '-' + (b >> 1), c: [], st: 0, d: 1e9 }); f.c.push(c); c.file = f; c.ok = 0; }); this.F = [...m.values()]; W.parks = E.parks;
  }
  // which blocks are wanted from here; st 0 away, 1 on its way, 2 being built, 3 there
  aim(x, z, dist) {
    for (const f of this.F) { let d = 1e9; for (const c of f.c) d = Math.min(d, dist(c, x, z)); f.d = d; if (d < this.R && !f.st) this.read(f); else if (f.st == 3 && d > this.R + 350) this.away(f); }
    this.jobs.sort((a, b) => a.d - b.d); for (const k of this.text.keys()) if (!this.F.some(f => f.file == k && f.d < this.R + 350)) this.text.delete(k);
  }
  async read(f) {
    if (f.wait > performance.now()) return; f.st = 1;
    try { let t = this.text.get(f.file); if (!t) { t = fetch(`data/p-${f.file}.json`).then(r => { if (!r.ok) throw Error(r.status); return r.json(); }); this.text.set(f.file, t); } const D = await open((await t)[f.id]); if (f.d > this.R + 350) { f.st = 0; return; } f.st = 2; f.job = this.build(f, D); this.jobs.push(f); }
    catch (e) { f.st = 0; f.wait = performance.now() + 3000; this.text.delete(f.file); this.err++; this.why = e.message; }
  }
  *build(f, D) {
    const { K } = this, G = this.W.cityG;
    // heights first, for all four: a street or a house may stand across two of them
    for (const [g, o] of D) { const c = f.c.find(q => q.g == g); K.park(o, c.x, c.y); G.grid[g] = o.H; if (o.h) { const m = new Int16Array(676).fill(-1); o.h[0].forEach((v, i) => m[v] = i); G.fine[g] = { m, v: o.h[1] }; } }
    for (const [g, o] of D) { const c = f.c.find(q => q.g == g), first = !c.known;
      if (o.g) { if (o.g.kerb) o.g.kerb = cut(o.g.kerb[0], o.g.kerb[1]); yield* K.ground(c, o.g); } yield;
      if (o.b) { const [st, h, mh, zb, n, xy, pw, ho, tn, dr] = o.b, R = cut(n, xy), T = cut(tn[0], tn[1]), P = cut(dr[0], dr[1]); let q = 0; c.b = R.map((r, i) => [st[i], h[i], mh[i], zb[i], r, pw.slice(q, q += r.length / 2), ho[i] || [], T[i], P[i]]); if (o.s) { const [bi, e, a, b, sy, nm] = o.s; bi.forEach((i, k) => (c.b[i].fr ||= []).push([i, e[k], a[k], b[k], sy[k], nm[k]])); c.nf = bi.length; } K.dress('t' + g, c.b); K.far(c, c.b, f); yield; }
      c.wl = []; if (o.w) K.walls(o.w); if (first) { c.known = 1; K.light(c, o); yield; }
      c.ok = 1; }
    // a house may reach over into a tile that was finished before this one came
    for (const c of f.c) for (const q of c.over || []) if (q.ras && !f.c.includes(q)) { if (q.state) K.drop(q); q.ras = null; q.segs = null; }
  }
  work(ms) { const t = performance.now(); while (this.jobs.length) { const f = this.jobs[0]; let r; do r = f.job.next(); while (!r.done && performance.now() - t < ms); if (r.done) { f.st = 3; f.job = null; this.jobs.shift(); this.fresh = 1; } if (performance.now() - t >= ms) return; } }
  away(f) { const G = this.W.cityG; for (const c of f.c) { this.K.empty(c); for (const q of c.over || []) q.rb = q.rb.filter(r => r.g != f); c.over = null; c.b = []; c.rb = c.rb.filter(r => r.g != f); c.raw = null; c.kerb = []; c.ras = null; c.segs = null; c.wl = []; c.ok = 0; G.fine[c.g] = G.grid[c.g] = null; } f.st = 0; }
  ready(R) { return !this.F.some(f => f.d < R && f.st != 3 && this.err < 40); }
}
