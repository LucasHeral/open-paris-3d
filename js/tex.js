// Procedural textures: everything is drawn here, no image downloads.
import * as THREE from 'three';
export const rnd = (s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = (t + Math.imul(t ^ t >>> 7, 61 | t)) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; })(1616);
const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
// On a phone the drawing is given back once the graphics card has its copy (set by main.js).
export const LIGHT = { on: false, q: [], flush(R) { for (const t of this.q.splice(0)) R.initTexture(t); } }; 
// phone: a shape that never changes lives on the graphics card only, its copy in memory goes once it is sent
function gone() { this.array = null; }
// phone: pictures are decoded one after the other, sent to the card at once, then let go. An <img> would keep its pixels as long as the page lives
let file = Promise.resolve(); export const photo = (b, z, set) => file = file.then(async () => {
  let i; try { const s = atob(b), u = new Uint8Array(s.length); for (let k = 0; k < s.length; k++) u[k] = s.charCodeAt(k); i = await createImageBitmap(new Blob([u], { type: 'image/webp' })); } catch { i = new Image(); i.src = 'data:image/webp;base64,' + b; await i.decode(); }
  const m = LIGHT.R.capabilities.maxTextureSize, f = Math.min(z, m / i.width, m / i.height), c = cv(Math.max(1, Math.floor(i.width * f)), Math.max(1, Math.floor(i.height * f))), x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(i, 0, 0, c.width, c.height); i.close ? i.close() : i.src = ''; const t = new THREE.Texture(c); set(t); t.needsUpdate = true; LIGHT.R.initTexture(t); c.width = c.height = 1; return t; });
export const donne = g => { if (!LIGHT.on || g.userData.vif) return; const A = [...Object.values(g.attributes), g.index].filter(a => a?.array && a.isBufferAttribute && !a.isInstancedBufferAttribute); if (!A.length || !g.attributes.position?.array) return; if (!g.boundingSphere) g.computeBoundingSphere(); for (const a of A) a.onUpload(gone); };
const wait = new WeakMap(), give = t => { const c = t.image, n = wait.get(c) - 1; wait.set(c, n); if (!n) c.width = c.height = 1; };
const tex = (c, srgb, an = 8) => { const t = new THREE.CanvasTexture(c); if (LIGHT.on) { LIGHT.q.push(t); wait.set(c, (wait.get(c) || 0) + 1); let done = 0; t.onUpdate = () => { if (!done++) give(t); }; } t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = an; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };

// Tileable value noise
export function noise(n, cells, oct = 4, seed = 1) {
  const out = new Float32Array(n * n); let amp = 1, tot = 0;
  for (let o = 0; o < oct; o++, cells *= 2, amp *= .5) {
    const g = new Float32Array(cells * cells); let s = seed * 7919 + o * 104729;
    for (let i = 0; i < g.length; i++) { s = (s * 1103515245 + 12345) & 0x7fffffff; g[i] = (s >> 8 & 0xffff) / 65535; }
    const f = cells / n;
    for (let y = 0; y < n; y++) { const fy = y * f, y0 = fy | 0, ty = fy - y0, sy = ty * ty * (3 - 2 * ty), r0 = (y0 % cells) * cells, r1 = ((y0 + 1) % cells) * cells;
      for (let x = 0; x < n; x++) { const fx = x * f, x0 = fx | 0, tx = fx - x0, sx = tx * tx * (3 - 2 * tx), a = x0 % cells, b = (x0 + 1) % cells;
        out[y * n + x] += amp * ((g[r0 + a] * (1 - sx) + g[r0 + b] * sx) * (1 - sy) + (g[r1 + a] * (1 - sx) + g[r1 + b] * sx) * sy); } }
    tot += amp;
  }
  for (let i = 0; i < out.length; i++) out[i] /= tot; return out;
}
function normalFrom(h, w, hh, k) {
  const c = cv(w, hh), x = c.getContext('2d'), im = x.createImageData(w, hh), d = im.data;
  for (let y = 0; y < hh; y++) for (let i = 0; i < w; i++) {
    const l = h[y * w + (i + w - 1) % w], r = h[y * w + (i + 1) % w], u = h[((y + hh - 1) % hh) * w + i], b = h[((y + 1) % hh) * w + i];
    let nx = (l - r) * k, ny = (b - u) * k, q = 1 / Math.hypot(nx, ny, 1), o = (y * w + i) * 4;
    d[o] = (nx * q * .5 + .5) * 255; d[o + 1] = (ny * q * .5 + .5) * 255; d[o + 2] = (q * .5 + .5) * 255; d[o + 3] = 255; }
  x.putImageData(im, 0, 0); return c;
}
const paint = (n, fn) => { const c = cv(n, n), x = c.getContext('2d'), im = x.createImageData(n, n); for (let i = 0; i < n * n; i++) { const v = fn(i, i % n, i / n | 0); im.data[i * 4] = v[0]; im.data[i * 4 + 1] = v[1]; im.data[i * 4 + 2] = v[2]; im.data[i * 4 + 3] = v[3] ?? 255; } x.putImageData(im, 0, 0); return c; };

export function asphalt(n = 1024) {
  const big = noise(n, 6, 4, 3), g = new Float32Array(n * n), h = new Float32Array(n * n);
  for (let i = 0; i < g.length; i++) g[i] = rnd();
  for (let k = 0; k < n * n / 14; k++) { const x = rnd() * n | 0, y = rnd() * n | 0, v = rnd(), r = 1 + rnd() * 1.6; for (let j = -2; j < 3; j++) for (let i = -2; i < 3; i++) if (i * i + j * j < r * r) h[((y + j + n) % n) * n + (x + i + n) % n] = v; }
  const c = paint(n, i => { const v = 84 + big[i] * 14 + (h[i] - .4) * 26 + (g[i] - .5) * 16; return [v * 1.01, v, v * .975]; });
  const x = c.getContext('2d'); x.strokeStyle = 'rgba(18,18,20,.55)'; x.lineCap = 'round';   // tar-sealed cracks
  for (let k = 0; k < 5; k++) { x.lineWidth = 1 + rnd() * 3; x.beginPath(); let a = rnd() * n, b = rnd() * n, d = rnd() * 6.3; x.moveTo(a, b); for (let j = 0; j < 14; j++) { d += (rnd() - .5) * 1.1; a += Math.cos(d) * 16; b += Math.sin(d) * 16; x.lineTo(a, b); } x.stroke(); }
  return { map: tex(c, true, 16), normalMap: tex(normalFrom(h, n, n, 1.1), false, 8), roughnessMap: tex(paint(n, i => { const v = 205 + (h[i] - .5) * 40 - big[i] * 30; return [v, v, 0]; }), false, 4) };
}
export function pavement(n = 512) {
  const b = noise(n, 5, 5, 9), h = new Float32Array(n * n);
  for (let i = 0; i < h.length; i++) h[i] = rnd() * .5 + b[i] * .3;
  return { map: tex(paint(n, i => { const v = 122 + b[i] * 26 + (h[i] - .3) * 20; return [v, v * .985, v * .95]; }), true, 8), normalMap: tex(normalFrom(h, n, n, .9), false, 4) };
}
export function grass(n = 512) {
  const b = noise(n, 8, 5, 21), c = noise(n, 3, 3, 5), h = new Float32Array(n * n); for (let i = 0; i < h.length; i++) h[i] = rnd();
  return { map: tex(paint(n, i => { const v = .55 + b[i] * .5 + (h[i] - .5) * .38, y = c[i]; return [58 * v + y * 26, 86 * v + y * 12, 30 * v]; }), true, 8), normalMap: tex(normalFrom(h, n, n, 1.4), false, 4) };
}
export function granite(n = 256) { const b = noise(n, 8, 3, 2); return tex(paint(n, i => { const v = 150 + b[i] * 40 + (rnd() - .5) * 46; return [v, v * .985, v * .96]; }), true); }
export function plaster(n = 512) { const b = noise(n, 4, 6, 33), s = noise(n, 24, 3, 8); return tex(paint(n, (i, x, y) => { const v = 176 + b[i] * 60 + s[i] * 16 - 20; return [v, v * .98, v * .94]; }), true); }
export function waterNormals(n = 512) { const a = noise(n, 8, 5, 40), b = noise(n, 14, 4, 41), h = new Float32Array(n * n); for (let i = 0; i < h.length; i++) h[i] = (1 - Math.abs(a[i] * 2 - 1)) * 3 + b[i] * 2; return tex(normalFrom(h, n, n, 3.2), false, 8); }

// ---- Façade atlas: 4 bays wide (10.8 m), 8 storeys stacked. -------------------------------
export const SLOT = { shop: 0, door: 1, floor: 2, balcony: 3, top: 4, roof: 5, modern: 6, monument: 7, brick: 8, thirties: 9, glass: 10, plain: 11, villa: 12, plainG: 13, church: 14, gate: 15 };
export function facade(scale = 1) {
  scale = Math.min(1, scale); const W = 1024, H = 4096, BW = 256, FH = 256, mk = () => { const c = cv(W * scale, H * scale), x = c.getContext('2d', { willReadFrequently: true }); x.scale(scale, scale); return [c, x]; };
  const [C, c] = mk(), [D, h] = mk(), [R, r] = mk(), [E, e] = mk();   // colour, height, roughness(+metal), night glow
  c.fillStyle = '#d8cdb6'; c.fillRect(0, 0, W, H); h.fillStyle = '#808080'; h.fillRect(0, 0, W, H); r.fillStyle = 'rgb(0,215,0)'; r.fillRect(0, 0, W, H); e.fillStyle = '#000'; e.fillRect(0, 0, W, H);
  const box = (x, y, w, hh, col, z, ro) => { if (col) { c.fillStyle = col; c.fillRect(x, y, w, hh); } if (z != null) { h.fillStyle = `rgb(${z},${z},${z})`; h.fillRect(x, y, w, hh); } if (ro != null) { r.fillStyle = `rgb(0,${ro},0)`; r.fillRect(x, y, w, hh); } };
  const shade = (x, y, w, hh, a, b) => { const g = c.createLinearGradient(0, y, 0, y + hh); g.addColorStop(0, `rgba(20,16,10,${a})`); g.addColorStop(1, `rgba(20,16,10,${b})`); c.fillStyle = g; c.fillRect(x, y, w, hh); };
  const glass = (x, y, w, hh, lit = 1) => {
    const g = c.createLinearGradient(x, y, x + w * .3, y + hh), t = rnd(); g.addColorStop(0, '#2c3740'); g.addColorStop(.5, '#161c22'); g.addColorStop(1, '#0d1115'); c.fillStyle = g; c.fillRect(x, y, w, hh);
    if (t < .75) { c.fillStyle = `rgba(226,220,205,${.16 + rnd() * .3})`; const q = w * (.14 + rnd() * .2); c.fillRect(x, y, q, hh); c.fillRect(x + w - q, y, q, hh); for (let i = 0; i < 6; i++) { c.fillStyle = 'rgba(0,0,0,.12)'; c.fillRect(x + q * i / 6, y, 1, hh); c.fillRect(x + w - q + q * i / 6, y, 1, hh); } }
    box(x, y, w, hh, null, 40, 12);
    if (lit) { const g2 = e.createLinearGradient(x, y, x, y + hh), k = .6 + rnd() * .4; g2.addColorStop(0, `rgba(255,${200 + rnd() * 30 | 0},${130 + rnd() * 50 | 0},${k})`); g2.addColorStop(1, `rgba(200,130,70,${k * .7})`); e.fillStyle = g2; e.fillRect(x, y, w, hh); }
  };
  const windowFR = (x, y, w, hh, rows = 3) => {          // tall casement with moulded stone surround
    box(x - 13, y - 13, w + 26, hh + 13, '#e2d9c4', 160); box(x - 8, y - 8, w + 16, hh + 8, '#cfc4ab', 140); glass(x, y, w, hh);
    const f = '#ebe7dc'; box(x, y, 5, hh, f, 95, 120); box(x + w - 5, y, 5, hh, f, 95, 120); box(x, y, w, 5, f, 95, 120); box(x + w / 2 - 4, y, 8, hh, f, 105, 120);
    for (let i = 1; i < rows; i++) box(x, y + hh * i / rows - 2, w, 4, f, 90, 120); shade(x, y, w, 16, .55, 0);
    e.fillStyle = '#000'; e.fillRect(x + w / 2 - 4, y, 8, hh); for (let i = 1; i < rows; i++) e.fillRect(x, y + hh * i / rows - 2, w, 4);
  };
  const joints = (y, n, vert) => { for (let i = 1; i <= n; i++) box(0, y + FH * i / n - 1.5, W, 3, '#b5a98f', 92); if (vert) for (let i = 0; i < n; i++) for (let x = (i % 2) * 32; x < W; x += 64) box(x, y + FH * i / n, 2, FH / n, '#c4b89e', 108); };
  const rail = (x, y, w, hh) => { c.fillStyle = h.fillStyle = null; box(x, y, w, 5, '#17191b', 200, 110); box(x, y + hh - 5, w, 4, '#17191b', 200, 110); for (let i = x + 4; i < x + w; i += 11) { box(i, y, 2.4, hh, '#17191b', 190, 110); c.strokeStyle = '#17191b'; c.lineWidth = 2; c.beginPath(); c.arc(i + 5, y + hh * .35, 4.4, 0, 6.3); c.arc(i + 5, y + hh * .68, 4.4, 0, 6.3); c.stroke(); } };
  const Y = s => s * FH;
  { const y = Y(0);                                       // shops
    const cols = ['#20352c', '#4a1a1c', '#1c2738', '#2b2622'], aw = ['#7d1f24', '#1f3d31', '#d9d2c0', '#22324d'];
    for (let b = 0; b < 4; b++) { const x = b * BW; box(x, y, BW, FH, cols[b], 120, 120); box(x + 8, y + 6, BW - 16, 40, cols[b], 150, 110); c.fillStyle = 'rgba(232,214,160,.85)'; c.font = '600 22px Georgia,serif'; c.textAlign = 'center'; c.fillText(['Boulangerie', 'Café de Passy', 'Librairie', 'Fleuriste'][b], x + BW / 2, y + 34);
      glass(x + 16, y + 74, BW - 92, 142); glass(x + BW - 66, y + 74, 50, 166); box(x + 16, y + 216, BW - 92, 40, cols[b], 150); for (let i = 1; i < 3; i++) box(x + 16 + (BW - 92) * i / 3 - 2, y + 74, 4, 142, cols[b], 120);
      const st = 12; for (let i = 0; i < st; i++) { box(x + 8 + i * (BW - 16) / st, y + 50, (BW - 16) / st, 24, i % 2 && b != 2 ? '#e9e2d2' : aw[b], 215, 220); } shade(x + 8, y + 74, BW - 16, 34, .6, 0);
      for (let i = 0; i < 9; i++) { c.fillStyle = `hsla(${rnd() * 60 + 15},50%,${45 + rnd() * 25}%,.5)`; c.fillRect(x + 22 + rnd() * (BW - 110), y + 168 + rnd() * 26, 8 + rnd() * 12, 18); } } }
  { const y = Y(1); joints(y, 6, true);                   // rusticated ground floor, carriage door
    for (let b = 0; b < 4; b++) { const x = b * BW; { windowFR(x + 76, y + 58, 104, 156, 3); box(x + 66, y + 214, 124, 10, '#e6dcc7', 200); for (let i = 0; i < 9; i++) box(x + 80 + i * 12, y + 118, 3, 96, '#17191b', 150, 110); } } shade(0, y + 200, W, 56, 0, .28); }
  { const y = Y(2); joints(y, 9, false);                  // standard floor
    for (let b = 0; b < 4; b++) { const x = b * BW; windowFR(x + 78, y + 42, 100, 200, 4); rail(x + 72, y + 172, 112, 70); box(x + 64, y + 20, 128, 9, '#e8dfca', 205); shade(x + 64, y + 29, 128, 8, .35, 0); box(x + 62, y + 242, 132, 9, '#e6dcc7', 200); shade(x + 62, y + 251, 132, 5, .4, .1); } box(0, y, W, 7, '#e3d9c3', 175); }
  { const y = Y(3); joints(y, 9, false);                  // noble floor with pediments
    for (let b = 0; b < 4; b++) { const x = b * BW; windowFR(x + 76, y + 46, 104, 210, 4); c.fillStyle = '#e8dfca'; h.fillStyle = 'rgb(210,210,210)'; for (const q of [c, h]) { q.beginPath(); if (b % 2) { q.moveTo(x + 58, y + 32); q.lineTo(x + 128, y + 4); q.lineTo(x + 198, y + 32); } else { q.moveTo(x + 58, y + 32); q.quadraticCurveTo(x + 128, y - 10, x + 198, y + 32); } q.fill(); } shade(x + 58, y + 32, 140, 9, .4, 0); for (const s of [x + 58, x + 184]) { box(s, y + 32, 14, 34, '#ddd2ba', 190); } } }
  { const y = Y(4); joints(y, 9, false);
    for (let b = 0; b < 4; b++) { const x = b * BW; windowFR(x + 80, y + 66, 96, 172, 3); rail(x + 74, y + 176, 108, 62); box(x + 66, y + 238, 124, 9, '#e6dcc7', 200); } box(0, y, W, 20, '#e6dcc7', 220); for (let i = 0; i < 64; i++) box(i * 16 + 3, y + 20, 9, 12, '#ddd2bb', 200); shade(0, y + 32, W, 20, .4, 0); }
  { const y = Y(5);                                       // zinc / slate mansard with dormers
    box(0, y, W, FH, '#59616a', 110, 130); for (let j = 0; j < 16; j++) for (let i = 0; i < 40; i++) { const v = 78 + rnd() * 22; box(i * 25.6 + (j % 2) * 12.8, y + j * 16, 24.6, 15, `rgb(${v},${v + 7},${v + 15})`, 108 + rnd() * 14, 120 + rnd() * 50); }
    for (let b = 0; b < 4; b++) { const x = b * BW; box(x + 70, y + 44, 116, 196, '#d8cfba', 215); box(x + 62, y + 34, 132, 14, '#7a838c', 235, 120); glass(x + 86, y + 64, 84, 164); box(x + 124, y + 64, 7, 164, '#ebe7dc', 90); for (let i = 1; i < 3; i++) box(x + 86, y + 64 + i * 55, 84, 4, '#ebe7dc', 90); shade(x + 86, y + 64, 84, 14, .5, 0); rail(x + 82, y + 176, 92, 52); } box(0, y, W, 10, '#8b949c', 170, 110); box(0, y + 246, W, 10, '#8b949c', 170, 110); }
  { const y = Y(6);                                       // 60s-70s residence: bands + balconies
    box(0, y, W, FH, '#cfcabf', 128, 190); for (let b = 0; b < 4; b++) { const x = b * BW; glass(x + 10, y + 52, BW - 20, 148); for (let i = 1; i < 3; i++) box(x + 10 + (BW - 20) * i / 3 - 3, y + 52, 6, 148, '#b9bcbd', 110, 70); if (b == 2) { box(x + 10, y + 52, 78, 90, '#d9d3c4', 95, 210); for (let i = 0; i < 12; i++) box(x + 10, y + 52 + i * 7.5, 78, 1.5, '#a9a497', 80); e.fillStyle = '#000'; e.fillRect(x + 10, y + 52, 78, 90); } } box(0, y + 200, W, 56, '#ddd8cc', 175, 190); shade(0, y + 52, W, 22, .5, 0); box(0, y + 198, W, 4, '#8f8d86', 200); }
  { const y = Y(7);                                       // monumental stone: fluted pilasters, tall dark bays
    box(0, y, W, FH, '#dfd4bb', 128); for (let b = 0; b < 4; b++) { const x = b * BW; glass(x + 98, y + 14, 60, FH - 44, 1); for (let i = 1; i < 3; i++) box(x + 98 + i * 20, y + 14, 3, FH - 44, '#5d5544', 80, 90); for (let i = 1; i < 5; i++) box(x + 98, y + 14 + i * 42, 60, 3, '#5d5544', 90, 90); box(x + 90, y + FH - 30, 76, 10, '#eadfc8', 190); box(x + 20, y, 52, FH, '#e6dbc3', 205); box(x + 184, y, 52, FH, '#e6dbc3', 205); for (const s of [20, 184]) for (let i = 1; i < 5; i++) box(x + s + i * 10.4 - 2, y, 3, FH, '#c9bd9f', 170); } }
  const bricks = (y, cols, mort, hh = 8, ww = 20) => { box(0, y, W, FH, mort, 105, 215); for (let j = 0; j < FH / hh; j++) for (let i = -1; i < W / ww + 1; i++) { const X = i * ww + (j % 2) * ww / 2; box(Math.max(0, X), y + j * hh, ww - 1.6, hh - 1.6, cols[rnd() * cols.length | 0], 122 + rnd() * 16); } };
  const win = (x, y, w, hh, f = '#f0eee8', mull = 1) => { box(x - 5, y - 5, w + 10, hh + 10, null, 90); glass(x, y, w, hh); box(x, y, 5, hh, f, 100, 110); box(x + w - 5, y, 5, hh, f, 100, 110); box(x, y, w, 5, f, 100, 110); box(x, y + hh - 6, w, 6, f, 100, 110); for (let i = 1; i <= mull; i++) box(x + w * i / (mull + 1) - 3, y, 6, hh, f, 105, 110); shade(x, y, w, 14, .5, 0); };
  { const y = Y(8); bricks(y, ['#a5533d', '#99492f', '#b0604a', '#8d4433', '#a85a40'], '#b9a894'); for (let b = 0; b < 4; b++) { const x = b * BW; box(x + 68, y + 34, 120, 16, '#dfd3bb', 185); win(x + 78, y + 50, 100, 160); box(x + 66, y + 210, 124, 10, '#dfd3bb', 200); rail(x + 76, y + 162, 104, 48); } box(0, y, W, 12, '#d8cbb2', 175); }
  { const y = Y(9); box(0, y, W, FH, '#e9e2d2', 128, 205); for (let b = 0; b < 4; b++) { const x = b * BW; win(x + 40, y + 48, 176, 152, '#3a4146', 2); box(x + 30, y + 200, 196, 10, '#f3ecdc', 195); for (let i = 0; i < 4; i++) box(x + 34, y + 156 + i * 11, 188, 3.2, '#2a3034', 200, 100); } for (const q of [14, 24, 226, 236]) box(0, y + q, W, 4, '#d6cdb9', 105); shade(0, y + 46, W, 12, .2, 0); }
  { const y = Y(10); box(0, y, W, FH, '#33404a', 120, 60); for (let b = 0; b < 4; b++) for (let k = 0; k < 2; k++) { const x = b * BW + k * 128; glass(x + 4, y + 40, 120, 212, rnd() < .7 ? 1 : 0); c.fillStyle = `rgba(120,160,190,${.1 + rnd() * .16})`; c.fillRect(x + 4, y + 40, 120, 212); } for (let k = 0; k < 8; k++) box(k * 128 - 2, y, 5, FH, '#9aa3a8', 190, 80); box(0, y, W, 38, '#53626c', 135, 60); box(0, y + 36, W, 5, '#a9b2b6', 185, 80); }
  { const y = Y(11); box(0, y, W, FH, '#ddd5c4', 128, 220); for (let b = 0; b < 4; b++) { const x = b * BW, open = rnd() < .8; win(x + 82, y + 52, 92, 162); for (const q of [x + 34, x + 176]) if (open) { box(q, y + 50, 46, 166, '#cfcabd', 165, 170); for (let i = 0; i < 24; i++) box(q + 4, y + 55 + i * 6.6, 38, 2, '#a7a295', 135); } box(x + 74, y + 214, 108, 7, '#ebe4d5', 190); rail(x + 82, y + 176, 92, 38); } box(0, y, W, 5, '#e8e1d2', 160); }
  { const y = Y(12); box(0, y, W, FH, '#8f8069', 100, 225); for (let i = 0; i < 1500; i++) { const X = rnd() * W, Z = y + rnd() * (FH - 14), v = rnd(); c.fillStyle = h.fillStyle = null; box(X, Z, 12 + rnd() * 18, 8 + rnd() * 8, `rgb(${170 + v * 45 | 0},${138 + v * 42 | 0},${98 + v * 36 | 0})`, 125 + v * 45); } for (let b = 0; b < 4; b++) { const x = b * BW; for (let i = 0; i < 12; i++) box(x + 60 + (i % 2) * 6, y + 44 + i * 14, 136 - (i % 2) * 12, 13, i % 2 ? '#a4503a' : '#ddcfb4', 170); box(x + 58, y + 28, 140, 18, '#a4503a', 180); win(x + 82, y + 50, 92, 158); box(x + 68, y + 208, 120, 10, '#e3d8c1', 200); } }
  { const y = Y(13); box(0, y, W, FH, '#d3cab8', 128, 215); box(0, y + 196, W, 60, '#a89f8d', 150, 215); for (let b = 0; b < 4; b++) { const x = b * BW; win(x + 74, y + 62, 108, 132); for (let i = 0; i < 9; i++) box(x + 80 + i * 12, y + 66, 3, 126, '#23282b', 160, 110); } shade(0, y + 206, W, 50, 0, .3); }
  { const y = Y(14); joints(y, 8, true); for (let b = 0; b < 4; b++) { const x = b * BW; for (const q of [c, h, e]) { q.save(); q.beginPath(); q.moveTo(x + 88, y + FH - 26); q.lineTo(x + 88, y + 92); q.quadraticCurveTo(x + 92, y + 40, x + 128, y + 16); q.quadraticCurveTo(x + 164, y + 40, x + 168, y + 92); q.lineTo(x + 168, y + FH - 26); q.closePath(); q.clip(); } for (let i = 0; i < 6; i++) for (let j = 0; j < 14; j++) box(x + 88 + i * 13.4, y + 16 + j * 16, 12, 14.6, `hsl(${[215, 230, 350, 45, 140][rnd() * 5 | 0]},${35 + rnd() * 25 | 0}%,${12 + rnd() * 14 | 0}%)`, 60, 40); for (const q of [c, h, e]) q.restore(); box(x + 14, y, 40, FH, '#e4d9c2', 205); } }
  { const y = Y(15); box(0, y, W, FH, '#ddd2bb', 175);       // the doors themselves: two carriage doors, two entrances
    const leafs = (x, w, col, dk, top) => { box(x, y + 14, w, 242, col, 80, 90); for (let i = 0; i < 2; i++) for (let j = 0; j < 3; j++) { const X = x + 8 + i * w / 2, pw = w / 2 - 16, Yj = y + top + 8 + j * (242 - top + 6) / 3, ph = (242 - top + 6) / 3 - 12; box(X, Yj, pw, ph, dk, 105, 90); box(X + 6, Yj + 6, pw - 12, ph - 12, col, 88, 90); } box(x + w / 2 - 2, y + 14, 4, 242, '#0b0f0d', 40); box(x + w / 2 + 6, y + 150, 6, 14, '#c9a750', 200, 60); };
    leafs(22, 212, '#1d3a2c', '#152a20', 70); glass(30, y + 20, 196, 46); leafs(278, 212, '#4a2c1b', '#38200f', 70); glass(286, y + 20, 196, 46);
    for (const x of [512]) { glass(x + 40, y + 16, 176, 240); for (let i = 0; i < 15; i++) box(x + 40 + i * 12.4, y + 16, 3.4, 240, '#15191a', 200, 90); for (let j = 0; j < 6; j++) { box(x + 40, y + 16 + j * 48, 176, 4, '#15191a', 205, 90); } box(x + 124, y + 16, 8, 240, '#15191a', 210, 90); box(x + 134, y + 138, 6, 30, '#c9a750', 220, 60); }
    box(808, y + 14, 176, 242, '#2b3444', 85, 90); glass(822, y + 28, 148, 60); for (let j = 0; j < 2; j++) box(822, y + 100 + j * 76, 148, 64, '#222a38', 108, 90); box(956, y + 160, 7, 16, '#c9a750', 210, 60); }
  // weathering
  const g = noise(1024, 6, 6, 77), im = c.getImageData(0, 0, C.width, C.height), d = im.data, hd = h.getImageData(0, 0, C.width, C.height).data, hf = new Float32Array(C.width * C.height), CW = C.width;
  for (let y = 0; y < C.height; y++) for (let x = 0; x < CW; x++) { const o = y * CW + x, k = .84 + .32 * g[((y / scale | 0) % 1024) * 1024 + (x / scale | 0)] + (rnd() - .5) * .05; d[o * 4] *= k; d[o * 4 + 1] *= k; d[o * 4 + 2] *= k; hf[o] = hd[o * 4] / 255; }
  c.putImageData(im, 0, 0);
  return { map: tex(C, true, 16), normalMap: tex(normalFrom(hf, C.width, C.height, 3.2), false, 8), roughnessMap: tex(R, false, 4), emissiveMap: tex(E, true, 4) };
}
export function railing() { const c = cv(256, 128), x = c.getContext('2d'); x.strokeStyle = x.fillStyle = '#15171a'; x.fillRect(0, 2, 256, 9); x.fillRect(0, 112, 256, 9); x.lineWidth = 5; for (let i = 0; i < 8; i++) { const a = i * 32; x.fillRect(a, 2, 5, 118); x.beginPath(); x.arc(a + 18, 38, 10, 0, 6.3); x.stroke(); x.beginPath(); x.arc(a + 18, 84, 10, 0, 6.3); x.stroke(); x.fillRect(a + 16, 48, 4, 26); } return tex(c, true, 8); }
export function leaves(n = 512) {
  const c = cv(n, n), x = c.getContext('2d'); const leaf = (a, b, s, t, col) => { x.save(); x.translate(a, b); x.rotate(t); x.fillStyle = col; x.beginPath(); for (let i = 0; i <= 10; i++) { const an = i / 10 * Math.PI * 2, rr = s * (i % 2 ? .52 : 1); x.lineTo(Math.cos(an) * rr, Math.sin(an) * rr); } x.fill(); x.strokeStyle = 'rgba(200,210,120,.35)'; x.lineWidth = 1; x.beginPath(); x.moveTo(-s, 0); x.lineTo(s, 0); x.stroke(); x.restore(); };
  for (let i = 0; i < 900; i++) { const a = rnd() * 6.3, d = Math.pow(rnd(), .62) * n * .45, l = 15 + rnd() * 15 + i / 900 * 9; leaf(n / 2 + Math.cos(a) * d, n / 2 + Math.sin(a) * d, 9 + rnd() * 9, rnd() * 6.3, `hsl(${74 + rnd() * 22},${26 + rnd() * 12}%,${l}%)`); }
  return tex(c, true, 4);
}
export function bark() { const n = 256, b = noise(n, 5, 4, 60); return tex(paint(n, i => { const p = b[i] > .56 ? 1 : b[i] > .47 ? .8 : .62; return [168 * p, 158 * p, 128 * p]; }), true); }
export function trackWear() {   // u across the road, v along: rubber, seams, white edge lines
  const w = 512, hh = 1024, c = cv(w, hh), x = c.getContext('2d'); 
  for (const [p, s, a] of [[.36, .05, .3], [.5, .13, .16], [.64, .05, .3]]) { const g = x.createLinearGradient((p - s * 2) * w, 0, (p + s * 2) * w, 0); g.addColorStop(0, 'rgba(8,8,9,0)'); g.addColorStop(.5, `rgba(8,8,9,${a})`); g.addColorStop(1, 'rgba(8,8,9,0)'); x.fillStyle = g; x.fillRect(0, 0, w, hh); }
  for (let i = 0; i < 26; i++) { x.fillStyle = `rgba(6,6,7,${.05 + rnd() * .14})`; x.fillRect((.28 + rnd() * .44) * w, rnd() * hh, 5 + rnd() * 5, 120 + rnd() * 400); }
  const im = x.getImageData(0, 0, w, hh); for (let i = 3; i < im.data.length; i += 4) im.data[i] *= .7 + rnd() * .5; x.putImageData(im, 0, 0);
  x.fillStyle = 'rgba(226,224,214,.82)'; x.fillRect(12, 0, 7, hh); x.fillRect(w - 19, 0, 7, hh); return tex(c, true, 16);
}
export function soft(inner = 'rgba(255,255,255,1)', outer = 'rgba(255,255,255,0)') { const c = cv(128, 128), x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, inner); g.addColorStop(.4, inner.replace(/[\d.]+\)$/, '.38)')); g.addColorStop(1, outer); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return tex(c, true, 1); }
export function carShadow() { const c = cv(128, 256), x = c.getContext('2d'); x.filter = 'blur(10px)'; x.fillStyle = 'rgba(0,0,0,.95)'; x.fillRect(24, 26, 80, 204); return tex(c, true, 2); }
export { cv, tex };
