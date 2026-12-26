// Parked cars always stand along the kerb, in the direction of the street, as they do in Paris. The survey also holds bays drawn across the
// pavement: their cars are turned, brought to the kerb and spread out, since fewer of them fit.
// Bays in the middle of a square or of a central strip, away from any kerb, stay empty.
import * as THREE from 'three';
const LG = 5.3, CELL = 24, near = (m, k, v) => { let a = m.get(k); if (!a) m.set(k, a = []); a.push(v); }, key = (x, z) => Math.floor(x / CELL) * 7919 + Math.floor(z / CELL);
export function rangeur(E) {
  const seg = new Map(), taken = new Map(); for (const e of E) if (e.lev < 2 && !e.tu) for (let j = 0; j < e.n - 1; j++) { const n = Math.ceil((e.s[j + 1] - e.s[j]) / CELL) || 1, K = new Set(); for (let i = 0; i <= n; i++) K.add(key(e.x[j] + (e.x[j + 1] - e.x[j]) * i / n, e.z[j] + (e.z[j + 1] - e.z[j]) * i / n)); for (const k of K) near(seg, k, [e, j]); }
  // the street a bay belongs to: near a corner the one whose kerb it lies along, otherwise the closest one
  const street = (x, z, h) => { let b = null, bd = 26, a = null, ad = 1.5; const s = Math.sin(h), c = Math.cos(h); for (let i = -1; i <= 1; i++) for (let k = -1; k <= 1; k++) for (const [e, j] of seg.get(key(x + i * CELL, z + k * CELL)) || []) { const dx = e.x[j + 1] - e.x[j], dz = e.z[j + 1] - e.z[j], l = Math.hypot(dx, dz) || 1e-6, u = ((x - e.x[j]) * dx + (z - e.z[j]) * dz) / l, t = Math.max(0, Math.min(1, u / l)), px = e.x[j] + dx * t, pz = e.z[j] + dz * t, d = Math.hypot(x - px, z - pz); const o = () => ({ e, j, t, tx: dx / l, tz: dz / l, px, pz }); if (d < bd) { bd = d; b = o(); }
    if (u > -3 && u < l + 3 && Math.abs(s * dx + c * dz) / l > .9) { const K = (x - px) * dz - (z - pz) * dx > 0 ? e.kl : e.kr, g = Math.abs(d - Math.abs(K[j] + (K[j + 1] - K[j]) * t) + .9); if (g < ad) { ad = g; a = o(); } } } return a || b; };
  const free = (x, z) => { for (let i = -1; i <= 1; i++) for (let k = -1; k <= 1; k++) { const L = taken.get(key(x + i * CELL, z + k * CELL)); if (L) for (let q = 0; q < L.length; q += 2) if (Math.hypot(L[q] - x, L[q + 1] - z) < LG) return false; } return true; };
  const take = (x, z) => { near(taken, key(x, z), x); near(taken, key(x, z), z); };
  // where a bay of the survey lies: point of the street, way along it, way out to the kerb, distance to that kerb
  const lieu = (x, z) => { const b = street(x, z, NaN); if (!b) return; const nx = b.tz, nz = -b.tx, lat = (x - b.px) * nx + (z - b.pz) * nz, sd = Math.sign(lat) || 1, K = sd > 0 ? b.e.kl : b.e.kr, d = Math.abs(K[b.j] + (K[b.j + 1] - K[b.j]) * b.t); return Math.abs(lat) > d + 4 ? null : { x: b.px, z: b.pz, tx: b.tx, tz: b.tz, ox: nx * sd, oz: nz * sd, d }; };
  // P: x, north, degrees by threes in tenths of a metre. Returns [x, z, heading, on the race track] for each car that stays, with its rank
  const ranger = P => { const out = [], turn = []; for (let i = 0; i < P.length; i += 3) { const x = P[i] / 10, z = -P[i + 1] / 10, h = Math.PI / 2 + (P[i + 2] % 1000) * Math.PI / 180, b = street(x, z, h); if (!b) continue; const c = Math.sin(h) * b.tx + Math.cos(h) * b.tz, o = { i, x, z, h, b, c, track: P[i + 2] >= 1000 }; if (Math.abs(c) > .9) { if (b.e.ow && c * b.e.ow < 0) o.h += Math.PI; out.push(o); take(x, z); } else turn.push(o); }
    for (const o of turn) { const { b, c } = o, e = b.e, nx = b.tz, nz = -b.tx, lat = (o.x - b.px) * nx + (o.z - b.pz) * nz, sd = Math.sign(lat) || 1, K = sd > 0 ? e.kl : e.kr, kerb = Math.abs(K[b.j] + (K[b.j + 1] - K[b.j]) * b.t), F = sd > 0 ? e.l : e.r, lane = Math.abs(F[b.j] + (F[b.j + 1] - F[b.j]) * b.t), w = Math.max(kerb - .95, lane + .95); if (Math.abs(lat) > kerb + 3.5) continue;
      // two-way street: traffic keeps right
      const d = e.ow || (sd > 0 ? -1 : 1); o.x += nx * (sd * w - lat); o.z += nz * (sd * w - lat); if (!free(o.x, o.z)) continue; take(o.x, o.z); o.h = Math.atan2(b.tx * d, b.tz * d); o.turned = 1; out.push(o); }
    return out; };
  ranger.lieu = lieu; return ranger;
}

// Delivery bays and disabled bays: the real ones, at their surveyed places (data/livraisons.json), always free. Marked as the city's own guide
// draws them (« Guide des signalisations verticale et horizontale à Paris », part 3): deliveries in yellow with a long cross, two unbroken lines when the
// bay is reserved day and night, the word to be read from the pavement; disabled bays in white, one large sign on the ground, two small ones, one on a post.
const CB = 128, UV = { y: [.02, .02, .05, .05], w: [.08, .02, .11, .05], g: [.14, .02, .17, .05], mot: [0, .75, 1, 1], pmr: [0, .1875, .2734, .7188], rond: [.293, .25, .7227, .7], sauf: [.7422, .375, .9961, .625] };
export class Marques {
  constructor(W, T, D, lieu, ch) {
    this.W = W; this.lieu = lieu; this.ch = ch; const m = this.m = new Map(); for (let i = 0; i < D.length; i += 4) near(m, Math.floor(D[i] / 10 / CB) + ',' + Math.floor(D[i + 1] / 10 / CB), D.slice(i, i + 4)); D = null;
    const cv = T.cv(1024, 128 * 4), x = cv.getContext('2d'), J = '#e6bd22', B = '#ecebe3'; x.fillStyle = J; x.textAlign = 'center'; x.textBaseline = 'middle'; x.save(); x.translate(512, 68); x.font = '700 122px Overpass,Arial'; { const L = [...'LIVRAISON']; L.forEach((c, i) => { x.save(); x.translate((i - 4) * 113, 0); x.scale(1.12, 1); x.fillText(c, 0, 0); x.restore(); }); } x.restore();
    const fauteuil = (cx, cy, k, col) => { x.save(); x.translate(cx, cy); x.scale(k, k); x.strokeStyle = x.fillStyle = col; x.lineCap = x.lineJoin = 'round'; x.lineWidth = 17; x.beginPath(); x.arc(-22, -96, 16, 0, 7); x.fill(); x.beginPath(); x.moveTo(-20, -66); x.lineTo(-14, 14); x.lineTo(40, 14); x.lineTo(62, 82); x.lineTo(84, 76); x.moveTo(-17, -30); x.lineTo(30, -30); x.stroke(); x.lineWidth = 14; x.beginPath(); x.arc(-16, 48, 58, -.05, 4.15); x.stroke(); x.restore(); };
    fauteuil(136, 280, 1.02, B); /* wheelchair */
    x.save(); x.translate(520, 269); x.fillStyle = '#c4122a'; x.beginPath(); x.arc(0, 0, 112, 0, 7); x.fill(); x.fillStyle = '#17479e'; x.beginPath(); x.arc(0, 0, 90, 0, 7); x.fill(); x.strokeStyle = '#c4122a'; x.lineWidth = 22; for (const s of [1, -1]) { x.beginPath(); x.moveTo(-62, -62 * s); x.lineTo(62, 62 * s); x.stroke(); } x.restore();
    x.fillStyle = '#f4f4f0'; x.fillRect(760, 192, 260, 128); x.fillStyle = '#111'; x.font = '700 58px Overpass,Arial'; x.fillText('SAUF', 836, 260); x.fillStyle = '#17479e'; x.fillRect(916, 204, 96, 104); fauteuil(958, 256, .4, '#fff');
    x.fillStyle = J; x.fillRect(0, 470, 62, 42); x.fillStyle = B; x.fillRect(70, 470, 56, 42); x.fillStyle = '#8d9094'; x.fillRect(134, 470, 56, 42);
    const map = T.tex(cv, true, 8); this.mat = new THREE.MeshStandardMaterial({ map, transparent: true, opacity: .9, depthWrite: false, roughness: .75, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }); this.post = new THREE.MeshStandardMaterial({ map, alphaTest: .5, roughness: .5 }); }
  // the bays of one tile, with the exact kerb found on the ground; the parked cars standing there are taken away
  libres(c, tous) {
    const W = this.W, out = [], R = []; for (let i = Math.floor(c.x / CB); i * CB < c.x + this.ch; i++) for (let j = Math.floor(c.y / CB); j * CB < c.y + this.ch; j++) for (const v of this.m.get(i + ',' + j) || []) if (v[0] >= c.x * 10 && v[0] < (c.x + this.ch) * 10 && v[1] >= c.y * 10 && v[1] < (c.y + this.ch) * 10) R.push(v);
    for (const [X, Y, l, k] of R) {
      const p = this.lieu(X / 10, -Y / 10); if (!p || W.onRing(X / 10, -Y / 10) || W.onLane(X / 10, -Y / 10)) continue; const { ox, oz } = p, road = (a, b) => W.kind(a, b) & 2; let d = Math.max(1.2, p.d - 2.2); const f = p.d + 2.2; if (!road(p.x + ox * d, p.z + oz * d)) continue; while (d < f && road(p.x + ox * d, p.z + oz * d)) d += .08; if (d >= f) continue; d -= .1;
      const n = k / 10 | 0, L = l / 10 / n; for (let i = 0; i < n; i++) { const s = (i - (n - 1) / 2) * L, o = { x: p.x + p.tx * s, z: p.z + p.tz * s, d, l: L, k: k % 10, ox, oz, rx: -oz, rz: ox }; o.cx = o.x + ox * (d - 1); o.cz = o.z + oz * (d - 1); if (!this.plat(o, road)) continue; out.push(o);
        for (const t of tous) for (const v of t.park) { const a = v.x - o.cx, b = v.z - o.cz; if (Math.abs(a * o.rx + b * o.rz) < L / 2 + 2.3 && Math.abs(a * ox + b * oz) < 2.4) v.kerb = false; } } }
    return out; }
  // no crossing, no traffic island and no bump under it
  plat(o, road) { const W = this.W, P = (u, v) => [o.x + o.rx * u + o.ox * (o.d - v), o.z + o.rz * u + o.oz * (o.d - v)]; for (let i = -6; i <= 6; i++) for (const v of [.35, 1, 1.9]) if (!road(...P(o.l * i / 12.2, v))) return false; for (let u = -o.l / 2; u <= o.l / 2; u += 1) { const h = u => W.H(...P(u, 1)); if (Math.abs(h(u - .8) + h(u + .8) - 2 * h(u)) > .05) return false; } return true; }
  // u: along the kerb, to the right of who looks at the pavement; v: distance from the kerb
  trace(b, S, o) {
    const W = this.W, P = (u, v) => { const x = o.x + o.rx * u + o.ox * (o.d - v), z = o.z + o.rz * u + o.oz * (o.d - v); return [x, W.H(x, z) + .024, z]; }, N = [0, 1, 0], E = .12, L = o.l / 2 - .1;
    // a rectangle seen from the roadway: left, right, near and far from the kerb; tour: read from the pavement instead
    const q = (u0, u1, v0, v1, k, tour) => { const [a, d, e, f] = UV[k], n = Math.ceil((u1 - u0) / 1.6); for (let i = 0; i < n; i++) { const s = i / n, t = (i + 1) / n, U = w => a + (e - a) * (tour ? 1 - w : w), [lo, hi] = tour ? [f, d] : [d, f]; b.q(P(u0 + (u1 - u0) * s, v1), P(u0 + (u1 - u0) * t, v1), P(u0 + (u1 - u0) * t, v0), P(u0 + (u1 - u0) * s, v0), N, [U(s), lo, U(t), lo, U(t), hi, U(s), hi]); } };
    const c = o.k == 2 ? 'w' : 'y', tirets = () => { const n = Math.max(3, Math.round(L * 2 - .5)), p = (2 * L - .5) / n; for (let i = 0; i <= n; i++) q(-L + i * p, -L + i * p + .5, 2 - E, 2, c); }, retours = (g, k) => { for (const s of [-1, 1]) for (const [v0, v1] of [[1.38, 1.98], [.35, .85]]) q(s * g - E / 2, s * g + E / 2, v0, v1, k); };
    retours(L, c); if (o.k == 1) { q(-L, L, 2 - E, 2, 'y'); q(-L, L, 2 - 2 * E - .06, 2 - E - .06, 'y'); } else tirets();
    if (o.k == 2) { q(-.5, .5, .45, 1.65, 'pmr'); for (const s of [-1, 1]) q(s * (L - .75) - .25, s * (L - .75) + .25, 2.12, 2.72, 'pmr'); return this.mat && this.panneau(S, o); }
    retours(L + .2, 'w'); const n = Math.ceil(L), lo = .3, hi = o.k == 1 ? 1.62 : 1.8, [a, d, e, f] = UV.y; for (const s of [1, -1]) for (let i = 0; i < n; i++) { const u0 = -L + 2 * L * i / n, u1 = -L + 2 * L * (i + 1) / n, V = u => s > 0 ? lo + (hi - lo) * (u + L) / (2 * L) : hi - (hi - lo) * (u + L) / (2 * L); b.q(P(u0, V(u0) + E / 2), P(u1, V(u1) + E / 2), P(u1, V(u1) - E / 2), P(u0, V(u0) - E / 2), N, [a, d, e, d, e, f, a, f]); }
    const w = Math.min(2.25, L - .3); q(-w, w, 2.2, 2.6, 'mot', 1); }
  // no stopping, except with the card: on its post, at the middle of the bay, turned to the traffic along the kerb
  panneau(b, o) {
    const W = this.W, x = o.x + o.ox * (o.d + .55), z = o.z + o.oz * (o.d + .55); if (W.kind(x, z) & 6) return; const y = W.H(x, z) + .1, r = .032, box = (hw, y0, y1, k, e, back) => { for (const s of [1, -1]) { const [a, d, g, f] = UV[s < 0 && back ? 'g' : k], nx = o.rx * s, nz = o.rz * s, ax = nz, az = -nx, px = x + nx * e, pz = z + nz * e; b.q([px - ax * hw, y + y0, pz - az * hw], [px + ax * hw, y + y0, pz + az * hw], [px + ax * hw, y + y1, pz + az * hw], [px - ax * hw, y + y1, pz - az * hw], [nx, 0, nz], [a, d, g, d, g, f, a, f]); } };
    box(r, 0, 2.75, 'g', r); for (const s of [1, -1]) { const nx = o.ox * s, nz = o.oz * s, ax = nz, az = -nx, [a, d, g, f] = UV.g; b.q([x + nx * r - ax * r, y, z + nz * r - az * r], [x + nx * r + ax * r, y, z + nz * r + az * r], [x + nx * r + ax * r, y + 2.75, z + nz * r + az * r], [x + nx * r - ax * r, y + 2.75, z + nz * r - az * r], [nx, 0, nz], [a, d, g, d, g, f, a, f]); }
    box(.225, 2.3, 2.75, 'rond', r + .012); box(.25, 2.02, 2.27, 'sauf', r + .012); }
}
