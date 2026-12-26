// Free camera over Paris: loads the data, builds the city and its monuments, and lets you fly around.
import * as THREE from 'three';
import { buildWorld } from './world.js';
import { joinCity } from './paris.js';
import { Monuments } from './monuments.js';
import { PLACES } from './lieux-connus.js';

const $ = s => document.querySelector(s), status = t => $('#load p').textContent = t;
const small = matchMedia('(pointer: coarse)').matches;
const q = small
  ? { lite: 1, near: 210, far: 1200, treeMid: 130, treeFar: 420, park: 120, props: .6, tex: 512, facade: 1, shadow: 1024, shadowR: 60, leaves: 90, treeDist: 38, pr: 1.5, cube: 0, ao: 0, msaa: 0 }
  : { near: 420, far: 2600, treeMid: 320, treeFar: 1000, park: 260, props: 1, tex: 1024, facade: 1, shadow: 4096, shadowR: 130, leaves: 190, treeDist: 70, pr: 1.5, cube: 0, ao: 0, msaa: 4 };

const R = new THREE.WebGLRenderer({ canvas: $('#gl'), antialias: true, powerPreference: 'high-performance' });
R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap; R.toneMapping = THREE.ACESFilmicToneMapping;
R.setPixelRatio(Math.min(devicePixelRatio || 1, q.pr));
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(58, 1, .3, 5200);
const resize = () => { R.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); };
addEventListener('resize', resize); resize();

const FILES = 'terrain buildings track levels places ground streets addresses shops surfaces livraisons paris'.split(' ');
const data = {};
let done = 0;
await Promise.all(FILES.map(async f => {
  const r = await fetch(`data/${f}.json`);
  if (!r.ok) { status(`data/${f}.json : erreur ${r.status}`); throw Error(f); }
  data[f] = await r.json();
  status(`Données ${++done} / ${FILES.length}`);
}));
await joinCity(data); data.paris = null;
const W = await buildWorld(scene, data, q, (p, t) => status(`${t} ${p * 100 | 0} %`));
new Monuments(scene, W);
W.setTime('midi', R);

// ---------- camera: position above the ground, heading and tilt ----------
let x = 0, z = 0, alt = 60, yaw = 0, pitch = -.25, busy = false;
async function go(px, pz, height = 60) {
  busy = true; $('#load').hidden = false; status('Construction du quartier');
  [x, z] = W.hold(px, pz); alt = height;
  place(); await W.ensure(x, z, Math.min(q.near, 330));
  W.updaters.forEach(u => u(cam.position, true));
  $('#load').hidden = true; busy = false;
}
function place() {
  cam.position.set(x, W.H(x, z) + alt, z);
  cam.rotation.set(pitch, yaw, 0, 'YXZ');
}

const list = $('#place');
list.replaceChildren(...PLACES.map((p, i) => new Option(p.name, i)).sort((a, b) => a.text.localeCompare(b.text, 'fr')));
list.onchange = () => { const p = PLACES[list.value]; go(p.x, p.z + 90, 45); list.blur(); };
$('#time').onchange = e => { W.setTime(e.target.value, R); e.target.blur(); };

const keys = new Set();
addEventListener('keydown', e => { if (e.target.tagName != 'SELECT') { keys.add(e.code); if (e.code == 'Space') e.preventDefault(); } });
addEventListener('keyup', e => keys.delete(e.code));
addEventListener('blur', () => keys.clear());
let drag = null;
const gl = $('#gl');
gl.onpointerdown = e => { drag = e; gl.setPointerCapture(e.pointerId); };
gl.onpointerup = gl.onpointercancel = () => drag = null;
gl.onpointermove = e => {
  if (!drag) return;
  yaw += (e.clientX - drag.clientX) * .004;
  pitch = Math.max(-1.5, Math.min(1.2, pitch + (e.clientY - drag.clientY) * .004));
  drag = e;
};
gl.onwheel = e => { alt = Math.max(1.7, Math.min(600, alt * (1 + Math.sign(e.deltaY) * .12))); };

const fwd = new THREE.Vector3(), eye = new THREE.Vector3();
let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(.05, (now - last) / 1000); last = now;
  W.shared.time.value += dt;
  if (!busy) {
    const down = (...k) => k.some(c => keys.has(c)) ? 1 : 0;
    // e.code names the physical key: KeyW is the Z of a French keyboard
    const f = down('KeyW', 'ArrowUp') - down('KeyS', 'ArrowDown'), s = down('KeyD', 'ArrowRight') - down('KeyA', 'ArrowLeft'), u = down('Space') - down('KeyC');
    const v = (down('ShiftLeft', 'ShiftRight') ? 90 : 22) * dt;
    [x, z] = W.hold(x + (-Math.sin(yaw) * f + Math.cos(yaw) * s) * v, z + (-Math.cos(yaw) * f - Math.sin(yaw) * s) * v);
    alt = Math.max(1.7, Math.min(600, alt + u * v));
    place();
  }
  cam.getWorldDirection(fwd); fwd.y = 0; fwd.normalize(); eye.copy(cam.position);
  if (!busy) W.updaters.forEach(u => u(eye));
  W.aimSun(eye, fwd);
  R.toneMappingExposure = W.exposure;
  R.render(scene, cam);
}
const start = PLACES.find(p => p.name == 'Trocadéro');
list.value = PLACES.indexOf(start); await go(start.x, start.z + 60, 50);
$('#bar').hidden = $('#help').hidden = false;
requestAnimationFrame(frame);
window.__paris = { go: (name) => { const p = PLACES.find(p => p.name == name); return p ? go(p.x, p.z + 90, 45) : null; }, places: () => PLACES.map(p => p.name), ready: true };
