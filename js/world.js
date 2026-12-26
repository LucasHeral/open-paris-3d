// Builds Paris from the prepared data: ground, streets, façades, trees, river, landmarks, light.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import * as T from './tex.js';
import { levels, drawLevels } from './levels.js';
import { buildCity } from './city.js';
import { eiffel } from './eiffel.js';
const { rnd, SLOT } = T;
export const dec = (s, A) => { if (typeof s != 'string') return new A(s); const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new A(u.buffer); };
const START = 1150;                      // metres along the raw centreline where the start line sits
const V3 = THREE.Vector3;

export class Track {
  constructor(raw, H) {
    const P = raw.pts, n = this.n = P.length, sh = START / raw.step | 0; this.step = raw.step; this.len = n * raw.step; this.names = raw.names;
    for (const k of ['x', 'y', 'z', 'nx', 'nz', 'hw', 'off', 'k', 'lx', 'lz', 'h']) this[k] = new Float32Array(n); this.st = new Uint8Array(n);
    for (let i = 0; i < n; i++) { const p = P[(i + sh) % n]; this.x[i] = p[0]; this.z[i] = -p[1]; this.hw[i] = p[2]; this.off[i] = p[3]; this.st[i] = p[4]; this.y[i] = H(p[0], -p[1]); }
    for (let i = 0; i < n; i++) { const a = (i + 1) % n, b = (i + n - 1) % n, tx = this.x[a] - this.x[b], tz = this.z[a] - this.z[b], l = Math.hypot(tx, tz); this.nx[i] = tz / l; this.nz[i] = -tx / l; this.h[i] = Math.atan2(tx, tz); this.lx[i] = this.x[i] + this.nx[i] * this.off[i]; this.lz[i] = this.z[i] + this.nz[i] * this.off[i]; }
    for (let i = 0; i < n; i++) { const a = (i + 3) % n, b = (i + n - 3) % n, X = this.lx, Z = this.lz, ax = (X[a] - X[b]) / 12, az = (Z[a] - Z[b]) / 12, bx = (X[a] - 2 * X[i] + X[b]) / 36, bz = (Z[a] - 2 * Z[i] + Z[b]) / 36; this.k[i] = (az * bx - ax * bz) / Math.pow(ax * ax + az * az, 1.5); }   // + = left
  }
  // nearest arc position; hint = last index
  locate(x, z, hint) {
    let b = 0, bd = 1e9; const n = this.n, t = i => { i = (i + n) % n; const d = (x - this.x[i]) ** 2 + (z - this.z[i]) ** 2; if (d < bd) bd = d, b = i; };
    if (hint == null) for (let i = 0; i < n; i++) t(i); else for (let i = -12; i <= 12; i++) t(hint + i);
    const dx = x - this.x[b], dz = z - this.z[b]; return { i: b, s: b * this.step + dx * -this.nz[b] + dz * this.nx[b], lat: dx * this.nx[b] + dz * this.nz[b] };
  }
  at(s, lat = 0, o = {}) { const n = this.n, f = ((s / this.step) % n + n) % n, i = f | 0, j = (i + 1) % n, t = f - i, L = (A) => A[i] + (A[j] - A[i]) * t; o.i = i; o.nx = L(this.nx); o.nz = L(this.nz); o.x = L(this.x) + o.nx * lat; o.z = L(this.z) + o.nz * lat; let d = this.h[j] - this.h[i]; d -= Math.round(d / 6.2831853) * 6.2831853; o.h = this.h[i] + d * t; o.hw = L(this.hw); o.off = L(this.off); o.k = L(this.k); return o; }
  // attainable speed along the racing line for given grip / braking / downforce
  profile(mu, brake, aero, vmax, ax) { const n = this.n, v = new Float32Array(n), g = 9.81; for (let i = 0; i < n; i++) { const k = Math.abs(this.k[i]) + 1e-5, d = k - mu * aero; v[i] = Math.min(vmax, d > 1e-5 ? Math.sqrt(mu * g / d) : vmax); }
    for (let r = 0; r < 2; r++) { for (let i = 2 * n; i-- > 0;) { const a = i % n, b = (i + 1) % n; v[a] = Math.min(v[a], Math.sqrt(v[b] ** 2 + 2 * brake * this.step * Math.max(.35, 1 - (Math.abs(this.k[a]) * v[b] ** 2 / (mu * g)) ** 2 * .7))); } } this.acc = ax; return v; }
}

const hash = `float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);} float vn(vec2 p){vec2 i=floor(p),f=p-i;i=mod(i,1031.);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}`;
export const shared = { night: { value: 0 }, time: { value: 0 }, wet: { value: 0 } };
// Adds world-space large-scale variation (hides tiling) and optional extras to a standard material
export function worldly(m, o = {}) {
  m.onBeforeCompile = s => { Object.assign(s.uniforms, { uNight: shared.night, uTime: shared.time, uWet: shared.wet }, o.uni);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;' + (o.vHead || '')).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + (o.vert || '')).replace('#include <project_vertex>', '#include <project_vertex>\nvec4 wq=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nwq=instanceMatrix*wq;\n#endif\nvW=(modelMatrix*wq).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;uniform float uNight,uTime,uWet;' + (o.fHead || '') + hash).replace('#include <map_fragment>', '#include <map_fragment>\n' + (o.color || '')).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + (o.rough || '')).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + (o.emis || '')).replace('#include <normal_fragment_maps>', (o.norm0 || '') + '#include <normal_fragment_maps>\n' + (o.norm || '')); };
  m.customProgramCacheKey = () => o.key || 'w' + (o.color || '').length + (o.emis || '').length; return m;
}

export async function buildWorld(scene, data, q, progress) {
  const D = data.terrain, W = { q, updaters: [], shared }, race = W.race = new THREE.Group(); scene.add(race); let root = scene; const tick = async (p, t) => { progress(p, t); await new Promise(r => setTimeout(r)); };
  const hh = dec(D.h, Uint16Array), { nx, ny, x0, y0, step } = D;
  levels(W, D, data.levels, dec); const H = W.H;
  const TR = W.track = new Track(data.track, H);

  // ---------------- ground -----------------
  await tick(.1, 'Rues et trottoirs');
  const SF = data.surfaces, dress = (t, srgb, rep) => { if (srgb) t.colorSpace = THREE.SRGBColorSpace; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = q.tex < 1024 ? 4 : 12; }, img = (b, srgb, rep = true) => T.LIGHT.on ? T.photo(b, 1, t => dress(t, srgb, rep)) : new Promise((ok, no) => { const i = new Image(); i.onload = () => { const t = new THREE.Texture(i); dress(t, srgb, rep); t.needsUpdate = true; ok(t); }; i.onerror = no; i.src = 'data:image/webp;base64,' + b; });
  const [cD, cN, rD, rN, wD, wN, mask] = await Promise.all([img(SF.cob[0], 1), img(SF.cob[1]), img(SF.road[0], 1), img(SF.road[1]), img(SF.walk[0], 1), img(SF.walk[1]), img(SF.mask, 0, false)]), tG = T.grass(), sett = { uCob: { value: cD }, uCobN: { value: cN }, uSett: { value: mask } };
  const macro = 'float mv=vn(vW.xz*.045)*.6+vn(vW.xz*.31)*.4;diffuseColor.rgb*=.78+.44*mv;';
  const M = W.mat = {
    // streets that are really paved with setts get them, the others get tarmac with a few old repairs
    road: worldly(new THREE.MeshStandardMaterial({ map: rD, normalMap: rN, roughness: .93, normalScale: new THREE.Vector2(.7, .7) }), { key: 'road', uni: sett, fHead: 'uniform sampler2D uCob,uCobN,uSett;', color: macro + 'float pt=smoothstep(.62,.64,vn(vW.xz*.09+7.));diffuseColor.rgb*=mix(1.,.8,pt);float pv=smoothstep(.3,.7,texture2D(uSett,vec2((vW.x+2640.)/4680.,(2640.-vW.z)/5200.)).r)*step(vW.x,2036.)*step(-2556.,vW.z);{vec2 cd=vec2(vW.x-2645.6,-vW.z-830.7),cq=vec2(dot(cd,vec2(.434,.901)),dot(cd,vec2(.901,-.434)));pv=max(pv,smoothstep(1.12,1.,max(abs(cq.x)/132.,abs(cq.y)/92.)));}if(pv>.01){vec3 cb=texture2D(uCob,vW.xz*.4).rgb*(.8+.4*mv);cb=mix(cb,vec3(.105),smoothstep(.7,.76,vn(vW.xz*.23+3.))*.75);diffuseColor.rgb=mix(diffuseColor.rgb,cb,pv);}', rough: 'roughnessFactor*=.86+.2*vn(vW.xz*.12);roughnessFactor=mix(roughnessFactor,.72,pv);', norm: 'if(pv>.01){vec3 cn=texture2D(uCobN,vW.xz*.4).xyz*2.-1.;normal=normalize(mix(normal,normalize(nonPerturbedNormal+(viewMatrix*vec4(cn.x,0.,cn.y,0.)).xyz*1.1),pv));}' }),
    pave: worldly(new THREE.MeshStandardMaterial({ map: wD, normalMap: wN, normalScale: new THREE.Vector2(.6, .6), roughness: .95 }), { key: 'pave', color: macro }),
    grass: worldly(new THREE.MeshStandardMaterial({ ...tG, roughness: 1 }), { key: 'grass', color: macro }),
  };
  M.wall = worldly(new THREE.MeshStandardMaterial({ map: T.plaster(), vertexColors: true, roughness: .93, side: THREE.DoubleSide }), { key: 'wall', color: 'float wv=vn(vec2(vW.x+vW.z,vW.y*2.)*.7);diffuseColor.rgb*=.72+.4*wv;float jy=fract(vW.y/.48),jx=fract((vW.x+vW.z)/1.05+floor(vW.y/.48)*.5);diffuseColor.rgb*=1.-.28*max(step(jy,.04),step(jx,.02));' });
  { const fine = 'float fg=vn(vW.xz*19.3+vW.zx*.7)*.5+vn(vW.xz*6.1)*.5;diffuseColor.rgb*=.8+.34*fg;', gm = (key, color, rough, extra = '') => worldly(new THREE.MeshStandardMaterial({ color, roughness: rough }), { key, color: macro + fine + extra });
    M.clay = gm('clay', 0xb0603c, 1); M.hard = gm('hard', 0x4f7463, .85); M.track = gm('track', 0x9c4432, .9); M.soft = gm('soft', 0x9a5a3c, .95, 'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.12,.25,.2)*(.8+.3*fg),smoothstep(.55,.57,vn(vW.xz*.22)));'); M.sand = gm('sand', 0xcbb48c, 1);
    M.turf = worldly(new THREE.MeshStandardMaterial({ map: tG.map, color: 0xb8e0a0, roughness: .95 }), { key: 'turf', color: macro }); M.bed = gm('bed', 0x3f5a2a, 1, 'float fl=vn(vW.xz*6.3);vec3 fc=mix(vec3(.75,.1,.14),vec3(.92,.72,.16),step(.5,vn(vW.xz*.6)));fc=mix(fc,vec3(.86,.8,.88),step(.66,vn(vW.xz*.9+5.)));diffuseColor.rgb=mix(diffuseColor.rgb,fc,smoothstep(.55,.66,fl));'); }

  // ---------------- generic strips --------------
  const quadB = () => { const p = [], n = [], u = [], c = [], ix = []; return { p, n, u, c, ix,
    q(a, b, cc, d, nm, uv, col) { const k = p.length / 3; p.push(...a, ...b, ...cc, ...d); for (let i = 0; i < 4; i++) n.push(...nm); u.push(...uv); if (col) for (let i = 0; i < 4; i++) c.push(...col); ix.push(k, k + 1, k + 2, k, k + 2, k + 3); },
    t(a, b, cc, nm, col, uv) { const k = p.length / 3; p.push(...a, ...b, ...cc); n.push(...nm, ...nm, ...nm); u.push(...(uv || [a[0] / 6, a[2] / 6, b[0] / 6, b[2] / 6, cc[0] / 6, cc[2] / 6])); if (col) c.push(...col, ...col, ...col); ix.push(k, k + 1, k + 2); },
    box(x, y, z, w, h, d, ry, col) { const s = Math.sin(ry), o = Math.cos(ry), f = (a, b, e) => [x + a * o + e * s, y + b, z - a * s + e * o]; w /= 2; d /= 2; const r = (a, b) => [a * o + b * s, 0, -a * s + b * o], U = [0, 0, 1, 0, 1, 1, 0, 1];
      this.q(f(-w, 0, d), f(w, 0, d), f(w, h, d), f(-w, h, d), r(0, 1), U, col); this.q(f(w, 0, -d), f(-w, 0, -d), f(-w, h, -d), f(w, h, -d), r(0, -1), U, col); this.q(f(w, 0, d), f(w, 0, -d), f(w, h, -d), f(w, h, d), r(1, 0), U, col); this.q(f(-w, 0, -d), f(-w, 0, d), f(-w, h, d), f(-w, h, -d), r(-1, 0), U, col); this.q(f(-w, h, d), f(w, h, d), f(w, h, -d), f(-w, h, -d), [0, 1, 0], U, col); },
    geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); if (c.length) g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(ix); return g; },
    mesh(m, cast = true, recv = true) { if (!p.length) return null; const o = new THREE.Mesh(this.geo(), m); o.castShadow = cast; o.receiveShadow = recv; root.add(o); return o; } }; };
  W.quadB = quadB;
  // quay walls, from the river bed to the edge of the bank they really hold
  { const b = quadB(), sc = [.8, .77, .7]; D.quay.forEach((L, q2) => { const h = D.quayh[q2]; let s = 0; for (let i = 0; i + 3 < L.length; i += 2) { const ax = L[i] / 10, az = -L[i + 1] / 10, bx = L[i + 2] / 10, bz = -L[i + 3] / 10, l = Math.hypot(bx - ax, bz - az); if (l < .05 || l > 60) continue; const n = [(bz - az) / l, 0, -(bx - ax) / l], a1 = h[i / 2] / 100, a2 = h[i / 2 + 1] / 100, up = Math.max(a1, a2) > 32.5 ? 1.05 : .34, lo = D.water - 1, w = .42, U = [s / 6, 0, (s + l) / 6, 0, (s + l) / 6, 1.2, s / 6, 1.2]; b.q([ax, lo, az], [bx, lo, bz], [bx, a2 + up, bz], [ax, a1 + up, az], n, U, sc); for (const sd of [1, -1]) { const ox = n[0] * w * sd, oz = n[2] * w * sd; b.q([ax, a1 + up, az], [bx, a2 + up, bz], [bx + ox, a2 + up, bz + oz], [ax + ox, a1 + up, az + oz], [0, 1, 0], U, sc); b.q([ax + ox, a1 - .3, az + oz], [bx + ox, a2 - .3, bz + oz], [bx + ox, a2 + up, bz + oz], [ax + ox, a1 + up, az + oz], [n[0] * sd, 0, n[2] * sd], U, sc); } s += l; } }); b.mesh(M.wall, false); }
  // Seine
  { const P = dec(D.river.p, Int32Array), I = dec(D.river.i, Uint32Array), p = []; for (let i = 0; i < P.length; i += 2) p.push(P[i] * D.sc, D.water, -P[i + 1] * D.sc); W.riverT = []; for (let i = 0; i < I.length; i += 3) W.riverT.push([0, 1, 2].flatMap(k => [P[I[i + k] * 2] * D.sc, -P[I[i + k] * 2 + 1] * D.sc])); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(p.map((_, i) => i % 3 == 1 ? 1 : 0), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(p.filter((_, i) => i % 3 != 1).map(v => v / 30), 2)); g.setIndex(new THREE.BufferAttribute(I, 1));
    const wn = T.waterNormals(), m = worldly(new THREE.MeshStandardMaterial({ color: 0x16261f, roughness: .16, metalness: 0, normalMap: wn }), { key: 'water', norm: 'vec3 w1=texture2D(normalMap,vW.xz*.021+uTime*vec2(.006,.004)).xyz*2.-1.,w2=texture2D(normalMap,vW.zx*.057-uTime*vec2(.009,.005)).xyz*2.-1.;float wf=.62/(1.+length(vViewPosition)*.0035);normal=normalize((viewMatrix*vec4(normalize(vec3((w1.x+w2.x)*wf,1.,(w1.y+w2.y)*wf)),0.)).xyz);' }); m.envMapIntensity = .75; const w = new THREE.Mesh(g, m); w.receiveShadow = true; scene.add(w); M.water = m; }

  drawLevels(W, scene, D, dec);
  root = scene;
  // façades, streets, trees and lamps stream in around the camera
  await buildCity(W, scene, data, q, tick);

  // ---------------- Eiffel tower, viaduct -----------------
  await tick(.82, 'Tour Eiffel');
  eiffel(W, scene, M, H, { worldly, shared });
  { const V = D.viaduct.map(p => new V3(p[0] / 10, 0, -p[1] / 10)), cur = new THREE.CatmullRomCurve3(V), L = cur.getLength(), n = L / 6 | 0, b = quadB(), P = cur.getSpacedPoints(n), S = [.36, .43, .44], sm = []; let ys = P.map(p => H(p.x, p.z)); ys = ys.map((_, i) => { let s = 0, c = 0; for (let k = -14; k <= 14; k++) { const q = ys[i + k]; if (q != null) { s += q; c++; } } return s / c; });
    for (let i = 0; i < n; i++) { const p = P[i], q2 = P[i + 1], dx = q2.x - p.x, dz = q2.z - p.z, l = Math.hypot(dx, dz), a = Math.atan2(dx, dz), y = ys[i] + 6.4, mx = (p.x + q2.x) / 2, mz = (p.z + q2.z) / 2, c = Math.cos(a), s = Math.sin(a), at = (o, yy, w, h, d) => b.box(mx + c * o, yy, mz - s * o, w, h, d, a, S); at(0, y, 7.6, .5, l + .1); for (const o of [-3.8, 3.8]) { at(o, y - .7, .3, 2.1, l + .1); } at(-1.6, y + .5, .1, .16, l); at(-.4, y + .5, .1, .16, l); at(.4, y + .5, .1, .16, l); at(1.6, y + .5, .1, .16, l);
      if (i % 3 == 0) for (const o of [-3, 3]) { const x = mx + c * o, z = mz - s * o, k = TR.locate(x, z), g = H(x, z); if (Math.abs(k.lat) < TR.hw[k.i] + 1.2 || Math.hypot(mx - 188, mz - 254) < 113 /* the colonnade of the pont de Bir-Hakeim */) continue; b.box(x, Math.min(g, y) - 6, z, .75, y - Math.min(g, y) + 5.4, .75, a, S); b.box(x, y - 1.3, z, 1.3, .6, 1.3, a, S); } } b.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .55, metalness: .5 })); }

  // ---------------- sky and light -----------------
  await tick(.9, 'Lumière');
  const sky = new THREE.Mesh(new THREE.SphereGeometry(3800, 48, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { sun: { value: new V3() }, zen: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sc: { value: new THREE.Color() }, night: shared.night, cl: { value: .5 }, t: shared.time, noSun: { value: 0 } },
    vertexShader: 'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p;}',
    fragmentShader: `varying vec3 d;uniform vec3 sun,zen,hor,sc;uniform float night,cl,t,noSun;${hash}float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<6;i++){s+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
    void main(){vec3 v=normalize(d);float y=max(v.y,0.),m=max(dot(v,sun),0.);vec3 c=mix(hor,zen,1.-exp(-y*3.6));c+=sc*(pow(m,6.)*.22+pow(m,40.)*.35)*(1.-night*.8);
    if(v.y>.015){vec2 p=v.xz/(v.y+.16)*1.25+t*.0025;float n=fb(p+fb(p*1.7)*.55),k=smoothstep(1.-cl,1.-cl+.34,n),l=fb(p+sun.xz*.12+fb(p*1.7)*.55);vec3 w=mix(sc*1.15+hor*.35,hor*.62+zen*.25,clamp((l-1.+cl)*2.6,0.,1.));w+=sc*pow(m,10.)*.7;c=mix(c,mix(w,w*.12,night),k*smoothstep(.015,.2,v.y)*.92);}
    if(night>.5){vec2 g=floor(v.xz/(v.y+.3)*240.);c+=step(.9975,h1(g))*h1(g+3.)*.5*smoothstep(.1,.5,v.y);}
    c+=sc*smoothstep(.99985,.99996,dot(v,sun))*60.*(1.-noSun)*(1.-night);gl_FragColor=vec4(c,1.);
    #include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`.replace('\\n', '\n') })); sky.renderOrder = -10; sky.frustumCulled = false; scene.add(sky); W.sky = sky;
  const sun = W.sun = new THREE.DirectionalLight(0xffffff, 3); sun.castShadow = q.shadow > 0; sun.shadow.mapSize.set(q.shadow || 512, q.shadow || 512); const sr = W.shadowR = q.shadowR; Object.assign(sun.shadow.camera, { left: -sr, right: sr, top: sr, bottom: -sr, near: 10, far: 900 }); sun.shadow.bias = -.0002; sun.shadow.normalBias = .06; scene.add(sun, sun.target);
  const hemi = W.hemi = new THREE.HemisphereLight(0xdde2ea, 0x9a8e78, .4); scene.add(hemi); scene.fog = new THREE.FogExp2(0xffffff, .0004);
  const TOD = { matin: { el: 19, az: 72, sun: 0xffd9a8, i: 5.2, zen: [.1, .25, .6], hor: [.72, .76, .8], sc: [1, .8, .55], cl: .46, fog: .00042, ex: .86, h: .7 }, midi: { el: 52, az: 165, sun: 0xfff3e2, i: 5.4, zen: [.1, .24, .56], hor: [.62, .72, .84], sc: [1, .97, .9], cl: .5, fog: .00032, ex: .9, h: .75 }, soir: { el: 9, az: 262, sun: 0xffa35c, i: 4.8, zen: [.16, .22, .44], hor: [1, .6, .34], sc: [1.1, .55, .24], cl: .55, fog: .0006, ex: 1.02, h: .35 }, nuit: { el: 40, az: 210, sun: 0x8fa8d8, i: .22, zen: [.006, .01, .026], hor: [.05, .043, .05], sc: [.12, .13, .18], cl: .42, fog: .0007, ex: 1.3, h: .5, night: 1 } };
  W.setTime = (k, renderer) => { const o = TOD[k], e = o.el * Math.PI / 180, a = o.az * Math.PI / 180, d = W.sunDir = new V3(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)), u = sky.material.uniforms; u.sun.value.copy(d); u.zen.value.setRGB(...o.zen); u.hor.value.setRGB(...o.hor); u.sc.value.setRGB(...o.sc); u.cl.value = o.cl; shared.night.value = o.night || 0; sun.color.set(o.sun); sun.intensity = o.i; hemi.intensity = o.h; scene.fog.color.setRGB(...o.hor).multiplyScalar(.92); scene.fog.density = o.fog; W.exposure = o.ex; W.night = !!o.night; M.lamp.emissiveIntensity = o.night ? 9 : 0; M.pool.opacity = o.night ? .13 : 0; W.pool.visible = !!o.night; W.relamp?.();
    const s2 = new THREE.Scene(), sk = sky.clone(); sk.material = sky.material.clone(); sk.material.uniforms.sun.value.copy(d); sk.material.uniforms.night.value = shared.night.value; sk.material.uniforms.noSun.value = 1; { const z = sk.material.uniforms.zen.value, g = z.r * .25 + z.g * .55 + z.b * .2; z.setRGB(z.r * .45 + g * .62, z.g * .45 + g * .6, z.b * .45 + g * .62); const e = sk.material.uniforms.hor.value, l = (e.r + e.g + e.b) / 3; if (!o.night) e.lerp(new THREE.Color(l * 1.03, l, l * .95), .5); } sk.scale.setScalar(.01); s2.add(sk); const gr = new THREE.Mesh(new THREE.CircleGeometry(37, 32).rotateX(-Math.PI / 2).translate(0, -1.5, 0), new THREE.MeshBasicMaterial({ color: new THREE.Color(...o.hor).multiplyScalar(.22) })); s2.add(gr); const pm = new THREE.PMREMGenerator(renderer), rt = pm.fromScene(s2, .01, .1, 100); W.env?.dispose(); W.env = rt; scene.environment = rt.texture; W.envI = scene.environmentIntensity = o.night ? 1.1 : k == 'soir' ? 1.35 : 1.05; pm.dispose(); };
  const lsX = new V3(), lsY = new V3(), tmp = new V3(); W.aimSun = (p, f) => { const c = tmp.set(p.x + f.x * sr * .62, H(p.x, p.z), p.z + f.z * sr * .62), d = W.sunDir; lsX.crossVectors(new V3(0, 1, 0), d).normalize(); lsY.crossVectors(d, lsX); const t = 2 * sr / sun.shadow.mapSize.x, a = Math.round(c.dot(lsX) / t) * t - c.dot(lsX), b = Math.round(c.dot(lsY) / t) * t - c.dot(lsY); c.addScaledVector(lsX, a).addScaledVector(lsY, b); sun.target.position.copy(c); sun.position.copy(c).addScaledVector(d, 450); };
  return W;
}
