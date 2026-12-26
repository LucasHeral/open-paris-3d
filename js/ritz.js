// The entrance of the Ritz, 15 place Vendôme, drawn after photographs: four white dome awnings over black and gilt
// iron gates, the second one open, two lanterns on scrolled brackets, clipped box in grey tubs, flags and blue roundels.
import * as THREE from 'three';
import * as T from './tex.js';
import { stone, ball } from './monkit.js';
const PI = Math.PI;
// the bays of the west front (of 26, from the left seen from the square): the four of the hotel, the open one, those lined with box
export const BAYS = [17, 18, 19, 20], DOOR = 18;
// the two ends of that front on the map (x east, n north), left first
export const FRONT = [[3174, 1043.3], [3231.3, 1133.4]];
// is this point of the map in front of the hotel?
export function atRitz(x, n) { const [a, b] = FRONT, l = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / l, un = (b[1] - a[1]) / l, s = (x - a[0]) * ux + (n - a[1]) * un, off = (x - a[0]) * un - (n - a[1]) * ux; return s > 62 && s < 106 && Math.abs(off) < 9; }
let own = null; const mine = () => own ||= (() => {
  const paint = (w, h, f, o = {}) => { const c = T.cv(w, h); f(c.getContext('2d'), w, h); return new THREE.MeshStandardMaterial({ map: T.tex(c, true, 8), roughness: .6, ...o }); };
  // the hotel's signature, from its logo
  const word = (() => { const c = document.createElement('canvas'); c.width = 512; c.height = 250; const x = c.getContext('2d'); x.fillStyle = '#6b5b40'; x.textAlign = 'center'; x.font = '150px serif'; x.fillText('RITZ', 256, 155); x.font = '44px serif'; x.fillText('P A R I S', 256, 228); return new THREE.CanvasTexture(c); })(); word.colorSpace = THREE.SRGBColorSpace; word.anisotropy = 8; const sign = new THREE.MeshStandardMaterial({ map: word, transparent: true, depthWrite: false, roughness: .7 });
  const number = paint(128, 96, (x, w, h) => { x.fillStyle = '#123a86'; x.fillRect(0, 0, w, h); x.strokeStyle = x.fillStyle = '#fff'; x.lineWidth = 5; x.strokeRect(7, 7, w - 14, h - 14); x.font = '800 56px Overpass,Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('15', w / 2, h / 2 + 4); });
  return { sign, number, awn: stone('ritz-awn', 0xe6e3da, { rough: .85, glow: .2, dirt: .15 }), box: stone('ritz-box', 0x3c5a27, { rough: .95, glow: .2 }), tub: stone('ritz-tub', 0x777a7b, { rough: .7 }), medal: stone('ritz-medal', 0x1d3f66, { rough: .4, glow: .4 }), hall: new THREE.MeshStandardMaterial({ color: 0x241a12, roughness: .8, emissive: 0x7a4a20, emissiveIntensity: .45 }), lit: new THREE.MeshStandardMaterial({ color: 0xf6e2b0, roughness: .5, emissive: 0xffc26a, emissiveIntensity: 1.2 }) };
})();
// a bushy sphere: a ball with its skin ruffled
const bush = (x, y, z, r, a = 1, b = 1, c = 1) => { const g = new THREE.IcosahedronGeometry(r, 3), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const X = p.getX(i), Y = p.getY(i), Z = p.getZ(i), k = 1 + .07 * Math.sin(X * 37 + Y * 23) * Math.sin(Z * 31 + Y * 17); p.setXYZ(i, X * k, Y * k, Z * k); } g.computeVertexNormals(); return g.scale(a, b, c).translate(x, y, z); };

// c is in the frame of the front; X gives the middle of a bay, w its width, z the face of the wall
export function ritz(c, X, w, z) {
  const m = c.m, o = mine(), ring = (mm, x, y, Z, r, t = .03) => c.add(mm, new THREE.TorusGeometry(r, t, 6, 20).translate(x, y, Z));
  for (const i of BAYS) { const x = X(i);
    // the awning: a quarter of a sphere, gathered like a shell, and its valance with the hotel's name
    const dome = new THREE.SphereGeometry(1, 42, 12, 0, PI, 0, PI / 2), p = dome.attributes.position; for (let k = 0; k < p.count; k++) { const a = Math.atan2(p.getZ(k), p.getX(k)), f = 1 - .045 * Math.abs(Math.sin(a * 7)) * (1 - p.getY(k)); p.setXYZ(k, p.getX(k) * f, p.getY(k), p.getZ(k) * f); } dome.computeVertexNormals(); c.add(o.awn, dome.scale(1.72, 1.4, 1.35).translate(x, 3.55, z));
    c.add(o.awn, new THREE.CylinderGeometry(1, 1, .62, 32, 1, true, -PI / 2, PI).scale(1.73, 1, 1.36).translate(x, 3.24, z));
    c.add(o.sign, new THREE.CylinderGeometry(1, 1, .57, 16, 1, true, -.36, .72).scale(1.75, 1, 1.38).translate(x, 3.24, z));
    for (const e of [-1, 1]) c.box(m.iron, x + e * 1.68 - .03, x + e * 1.68 + .03, 3.1, 3.55, z - .05, z + .06);
    const Z = z - .28;
    if (i != DOOR) { // black gates with gilt medallions
      for (let k = 0; k <= 14; k++) { const u = x - 1.42 + k * 2.84 / 14; c.box(m.iron, u - .022, u + .022, 0, 3.45, Z - .02, Z + .02); }
      for (const y of [.12, .75, 1.55, 2.75, 3.38]) c.box(m.iron, x - 1.45, x + 1.45, y, y + .07, Z - .03, Z + .03);
      c.box(m.iron, x - .06, x + .06, 0, 3.45, Z - .04, Z + .05);
      for (const s of [-1, 1]) { ring(m.gold, x + s * .66, 2.15, Z + .05, .24, .045); c.add(m.gold, ball(x + s * .66, 2.15, Z + .05, .09)); ring(m.gold, x + s * .4, 1.15, Z + .05, .14); ring(m.gold, x + s * .92, 1.15, Z + .05, .14); c.box(m.gold, x + s * .66 - .45, x + s * .66 + .45, 2.8, 2.86, Z + .03, Z + .06); }
    } else { // the open door: the warm hall behind, gilt frame, both leaves swung in
      c.box(o.hall, x - 1.45, x + 1.45, 0, 4.9, z - .6, z - .58);
      for (const s of [-1, 1]) { c.box(m.gold, x + s * 1.38 - .05, x + s * 1.38 + .05, 0, 3.4, Z, Z + .1); c.box(m.iron, x + s * 1.22 - .08, x + s * 1.22 + .08, 0, 3.3, z - .55, Z); c.add(m.gold, ball(x + s * 1.13, 1.2, Z, .06)); }
      c.box(m.gold, x - 1.43, x + 1.43, 3.38, 3.48, Z, Z + .1);
      for (const u of [-.75, 0, .75]) c.box(m.gold, x + u - .02, x + u + .02, 0, 2.5, z - .57, z - .53);
      for (const y of [.9, 2.5]) c.box(m.gold, x - .75, x + .75, y, y + .04, z - .57, z - .53);
      c.add(o.lit, ball(x, 2.95, z - .45, .16)); for (let k = 0; k < 7; k++) c.add(o.lit, ball(x + Math.cos(k * PI / 3.5) * .34, 2.82, z - .45 + Math.sin(k * PI / 3.5) * .08, .055));
      c.box(m.blue, x - 1.3, x + 1.3, .005, .03, z - .3, z + 1.4);
    }
  }
  // lanterns on scrolls, between the first two awnings and between the last two
  for (const i of [BAYS[0], BAYS[2]]) { const x = X(i) + w / 2, Z = z + .55;
    c.tube(m.iron, [[x, 3.1, z], [x, 3.9, z + .12], [x, 4.3, z + .4], [x, 4.25, Z + .12], [x, 3.95, Z + .05], [x, 3.8, Z]], .045, 30); c.scroll(m.iron, x, 3.6, .25, PI / 2, 1.3, .03, z + .06);
    c.box(m.iron, x - .03, x + .03, 3.55, 3.82, Z - .03, Z + .03);
    c.add(m.lamp, new THREE.CylinderGeometry(.3, .2, .55, 8).translate(x, 3.2, Z)); for (const [y, r] of [[3.49, .34], [2.93, .22]]) c.add(m.gold, new THREE.CylinderGeometry(r, r, .07, 8).translate(x, y, Z)); c.add(m.iron, new THREE.ConeGeometry(.32, .2, 8).translate(x, 3.62, Z)); c.add(m.gold, ball(x, 2.82, Z, .08));
  }
  // clipped box in grey tubs, between the awnings and on along the arches to the right
  for (let i = BAYS[0]; i < BAYS[3] + 5; i++) { const x = X(i) + w / 2, Z = z + .65, y = c.ground(x, Z);
    c.box(o.tub, x - .7, x + .7, y - .5, y + .55, Z - .42, Z + .42); c.box(o.tub, x - .75, x + .75, y + .55, y + .63, Z - .47, Z + .47); c.add(o.box, bush(x, y + .82, Z, .34, 1.9, .8, 1.05)); c.add(m.iron, new THREE.CylinderGeometry(.045, .055, .6, 8).translate(x, y + 1.25, Z)); c.add(o.box, bush(x, y + 1.85, Z, .52));
  }
  // first floor: gilt on the balconies, blue roundels on the piers, two flags over the door
  for (let i = BAYS[0] - 1; i <= BAYS[3] + 1; i++) { ring(m.gold, X(i), 7.45, z + .38, .26, .045); c.add(m.gold, ball(X(i), 7.45, z + .38, .1)); for (const s of [-.62, .62]) ring(m.gold, X(i) + s, 7.45, z + .38, .13); }
  for (let i = BAYS[0]; i <= BAYS[3] + 1; i++) { const x = X(i) - w / 2; c.add(o.medal, new THREE.CylinderGeometry(.44, .44, .08, 24).rotateX(PI / 2).translate(x, 7.3, z + .42)); ring(m.gold, x, 7.3, z + .47, .44, .035); ring(m.gold, x, 7.3, z + .47, .2, .025); }
  for (const s of [-1, 1]) { const x = X(BAYS[2]) + w / 2 + s * .35, tip = [x + s * .75, 8.9, z + 1.5];
    c.tube(m.iron, [[x, 7, z + .4], tip], .03, 1);
    [m.blue, m.blanc, m.rouge].forEach((mm, k) => { const g = new THREE.PlaneGeometry(.36, .95).translate(.18 + k * .36, -.5, 0); c.add(mm, g.rotateY(s < 0 ? PI : 0).translate(tip[0], tip[1], tip[2])); });
  }
  c.card(o.number, X(BAYS[1]) + w / 2, 2.55, .42, .32, z + .03);
}
