// Rigid bodies: cars that are thrown and roll over, posts that fall, café chairs that fly. Impulse solver on contact points.
import * as THREE from 'three';
const V3 = THREE.Vector3, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), D = 1 / 120, G = 9.81;
const a = new V3(), b = new V3(), c = new V3(), u = new V3(), n = new V3(), t = new V3(), qi = new THREE.Quaternion(), dq = new THREE.Quaternion();
export class Body {
  // pts: contact points relative to the centre of mass [x, y, z, wheel?]; half sizes give the inertia
  constructor(m, hx, hy, hz, pts, o = {}) { this.m = m; this.im = 1 / m; this.ii = new V3(3 / (m * (hy * hy + hz * hz)), 3 / (m * (hx * hx + hz * hz)), 3 / (m * (hx * hx + hy * hy))); this.pts = pts; this.p = new V3(); this.q = new THREE.Quaternion(); this.v = new V3(); this.w = new V3(); this.mu = o.mu ?? .55; this.e = o.e ?? .18; this.roll = o.roll ?? .25; this.rad = Math.hypot(hx, hy, hz); this.sleep = 0; this.hit = 0; this.acc = 0; this.g = pts.map(() => 0); }
  // inverse inertia times a world vector
  inv(v, out) { qi.copy(this.q).conjugate(); return out.copy(v).applyQuaternion(qi).multiply(this.ii).applyQuaternion(this.q); }
  at(r, out) { return out.crossVectors(this.w, r).add(this.v); }
  mass(r, d) { a.crossVectors(r, d); this.inv(a, b); return this.im + c.crossVectors(b, r).dot(d); }
  push(r, x, y, z) { this.v.x += x * this.im; this.v.y += y * this.im; this.v.z += z * this.im; a.set(r.y * z - r.z * y, r.z * x - r.x * z, r.x * y - r.y * x); this.w.add(this.inv(a, b)); this.sleep = 0; }
  // env: H(x,z) with kerbs, blocked(x,z), wallN(x,z) -> [nx,nz,depth] or null
  step(dt, env) { if (this.sleep > .7) return false; this.acc += Math.min(dt, .06); const L = this.L ||= this.pts.map(() => new V3()); while (this.acc >= D) { this.acc -= D; this.v.y -= G * D; this.w.multiplyScalar(1 - .35 * D); this.v.multiplyScalar(1 - .04 * D);
      for (let i = 0; i < this.pts.length; i++) L[i].set(...this.pts[i]).applyQuaternion(this.q);
      const up = 1 - 2 * (this.q.x * this.q.x + this.q.z * this.q.z), fast = Math.hypot(this.v.x, this.v.z) > .4; let low = 0; for (let it = 0; it < 3; it++) for (let i = 0; i < L.length; i++) { const r = L[i], x = this.p.x + r.x, y = this.p.y + r.y, z = this.p.z + r.z; if (!it) this.g[i] = env.H(x, z); const pen = this.g[i] - y; if (pen > -.12) low = 1; if (pen > 0) { const e = .6, H = env.H0; n.set(H(x - e, z) - H(x + e, z), 2 * e, H(x, z - e) - H(x, z + e)).normalize(); this.solve(r, n, pen, this.pts[i][3]); }
        if (fast && !it && y < this.g[i] + 6 && env.blocked(x, z)) { const w = env.wallN(x, z); if (w) { n.set(w[0], 0, w[1]); this.p.addScaledVector(n, Math.min(w[2], .4)); this.solve(r, n, 0, 0); } } }
      if (low && up < .7 && this.im < .002) { const k = Math.max(0, 1 - 4.2 * D / Math.max(.5, Math.hypot(this.v.x, this.v.z))); this.v.x *= k; this.v.z *= k; this.w.multiplyScalar(1 - 1.6 * D); }   // bodywork scraping on the road
      this.p.addScaledVector(this.v, D); const W = this.w; dq.set(W.x * D / 2, W.y * D / 2, W.z * D / 2, 0).multiply(this.q); this.q.set(this.q.x + dq.x, this.q.y + dq.y, this.q.z + dq.z, this.q.w + dq.w).normalize(); }
    const s = this.v.lengthSq() + this.w.lengthSq() * .3; this.sleep = s < .012 ? this.sleep + dt : 0; return true; }
  solve(r, nr, pen, wheel) { this.at(r, u); const vn = u.dot(nr), k = this.mass(r, nr), bounce = vn < -1.2 ? this.e : 0, j = Math.max(0, (-(1 + bounce) * vn + Math.max(0, pen - .008) * 14) / k); if (j <= 0) return; if (vn < -1.5) this.hit = Math.max(this.hit, -vn); this.push(r, nr.x * j, nr.y * j, nr.z * j);
    this.at(r, u); u.addScaledVector(nr, -u.dot(nr)); const lim = j; if (wheel) { t.set(0, 0, 1).applyQuaternion(this.q); const f = u.dot(t), up = Math.abs(t.set(0, 1, 0).applyQuaternion(this.q).dot(nr)); if (up > .5) { t.set(0, 0, 1).applyQuaternion(this.q); this.fric(r, t, f, this.roll * lim); t.set(1, 0, 0).applyQuaternion(this.q); this.at(r, u); this.fric(r, t, u.dot(t), .72 * lim); return; } } const l = u.length(); if (l > 1e-4) { t.copy(u).multiplyScalar(1 / l); this.fric(r, t, l, this.mu * lim); } }
  fric(r, d, v, lim) { const x = d.x, y = d.y, z = d.z, j = clamp(-v / this.mass(r, d), -lim, lim); this.push(r, x * j, y * j, z * j); }
}
// impulse along n (pointing to A) between two bodies at a world point; A may be a flat vehicle adapter
export function clash(A, B, x, y, z, nx, ny, nz, e, mu = .3) { const ra = rA.set(x - A.p.x, y - A.p.y, z - A.p.z), rb = rB.set(x - B.p.x, y - B.p.y, z - B.p.z), N = nN.set(nx, ny, nz); A.at(ra, vA); B.at(rb, vB); vA.sub(vB); const vn = vA.dot(N); if (vn >= 0) return 0; const j = -(1 + e) * vn / (A.mass(ra, N) + B.mass(rb, N)); vA.addScaledVector(N, -vn); const l = vA.length(), f = l > 1e-3 ? Math.min(mu * j, l / (A.im + B.im) * .5) / l : 0, jx = nx * j - vA.x * f, jy = ny * j - vA.y * f, jz = nz * j - vA.z * f; A.push(ra, jx, jy, jz); B.push(rb, -jx, -jy, -jz); return -vn; }
const rA = new V3(), rB = new V3(), vA = new V3(), vB = new V3(), nN = new V3();
// the player's car seen as a body moving in the plane
export class Flat {
  constructor(P) { this.P = P; this.p = new V3(); this.v = new V3(); }
  sync() { const P = this.P, s = Math.sin(P.h), k = Math.cos(P.h); this.p.set(P.x, P.y + .5, P.z); this.v.set(P.u * s + P.v * k, 0, P.u * k - P.v * s); this.w = P.w; this.im = 1 / (P.s.m * 1.35); this.ii = 1 / (P.Iz * 1.6); this.s = s; this.k = k; return this; }
  at(r, o) { return o.set(this.v.x + this.w * r.z, 0, this.v.z - this.w * r.x); }
  mass(r, d) { const m = r.z * d.x - r.x * d.z; return this.im * (d.x * d.x + d.z * d.z) + m * m * this.ii; }
  push(r, x, y, z) { this.v.x += x * this.im; this.v.z += z * this.im; this.w = clamp(this.w + (r.z * x - r.x * z) * this.ii, -5, 5); }
  done() { const P = this.P, { x, z } = this.v; P.u = x * this.s + z * this.k; P.v = x * this.k - z * this.s; P.w = this.w; }
}
export const boxPts = (hx, hy, hz, dy = 0) => { const o = []; for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) o.push([x * hx, y * hy + dy, z * hz]); return o; };
// a car: four wheels, the bumpers and the roof corners. Origin of the drawing is on the ground, com above it
export function carBody(sp, big) { const L = sp.L / 2, w = sp.w, h = big ? 1.1 : .56, top = Math.max(...sp.st.map(s => s[3])), P = []; for (const x of [-1, 1]) { for (const z of [-1, 1]) { P.push([x * w * .9, -h, z * sp.wb / 2 + (sp.zo || 0), 1]); P.push([x * w * .92, .28 - h, z * L * .97], [x * w, .95 - h, z * L * .9]); } P.push([x * w * .72, top - h, L * .06], [x * w * .72, top - h, -L * .5]); } const B = new Body(big ? 11000 : sp.white ? 1900 : 1300, w, (top - .2) / 2, L, P, { mu: .42, e: .22 }); B.ch = h; return B; }
