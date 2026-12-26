// What the monuments take the place of in the city plan (js/monuments.js draws them).
import { HIDE as H5, ROUND as R5 } from './monuments5.js';
import { HIDE as H4 } from './monplan4.js';
import { HIDE as H6 } from './monplan6.js';
import { HIDE as H7 } from './monplan7.js';
import { HIDE as H8, ROUND as R8 } from './monplan8.js';
import { HIDE as HRG } from './monplanrg.js';
const span = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
// Houses of the plan that the city no longer draws, by tile (m: first map, t: beyond). s: still solid, x: gone altogether, h: kept, but dressed as a stone building
const HIDE = {
  t1662: { s: span(62, 69) }, t1376: { s: [35, 65, 66, 67] }, t1735: { s: [29], h: [30, 32] }, t1734: { h: [37] }, t1664: { h: [32, 34, 35, 36, 43] },
  t1590: { h: [0, 4, 14] }, t1519: { h: [1] }, m300: { s: [46, 47, 48, 49, 50, 51, 52, 54], x: [53, 55] }, m301: { s: [50], x: [51, 52] }, m192: { x: [2, 3] },
};
const more = o => { for (const t in o) { const h = HIDE[t] ||= {}; for (const k in o[t]) h[k] = [...h[k] || [], ...o[t][k]]; } };
// the wings of the hôtel des Invalides and of the École militaire: stone, not offices
more({ m123: { h: [9] }, m140: { h: [48] }, m141: { h: [2] }, t1233: { h: [1] } });
// js/monuments2.js: Invalides, Grand et Petit Palais, École militaire, Chaillot
more({ m161: { s: span(11, 35) }, t1162: { s: [0, 1, 2, 3, 4, 24] }, t1517: { s: [0, 1, 2, 3, 4, 5] }, m251: { s: [25] }, m141: { s: span(21, 42) }, m208: { s: [21], x: [22] }, m227: { s: [47], x: [48] } });
// js/monuments3.js: Vendôme, Louvre, Carrousel, Orsay, Saint-Augustin, la Trinité, Moulin Rouge
more({ t1592: { s: [11], x: [12, 13], h: [4, 6, 9, 14, 15] }, t1521: { h: [25, 33, 34] }, t1593: { h: [0, 2] }, t1381: { s: [3], x: [2, 4, 5, 6, 7, 8] }, t1380: { x: [0, 1, 2, 3, 4, 5, 6, 7] }, t1378: { s: [5] }, t1802: { s: span(46, 53) }, t1873: { s: span(76, 85) }, t1877: { s: [64] } });
// js/ponts.js: pylons of the pont Alexandre III
more({ t1446: { s: [4, 5, 6, 7] } });
// js/parcs.js
more({ m209: { x: [4] }, m358: { x: [22, 23, 24, 25] }, m359: { x: [4] }, t1450: { x: [1, 2] }, m43: { s: [3, 4] } });
// js/eglises.js: Sainte-Clotilde, American Cathedral, Russian cathedrals, Notre-Dame-d'Auteuil, Saint-Sulpice
more({ t1305: { s: span(58, 86) }, m266: { s: [39] }, m212: { s: [1] }, m338: { s: [71] }, m95: { s: [13] }, t1096: { s: [211] } });
// js/monuments4.js: Notre-Dame, Sainte-Chapelle, Conciergerie, Panthéon
more(H4);
// the Moulin Rouge
more({ t2090: { s: [93] } });
// js/monuments5.js: Hôtel de Ville, Pompidou, tour Saint-Jacques, place des Vosges
more(H5);
// js/monuments6.js: Bastille, Opéra, barrière du Trône, gare de Lyon, BnF
more(H6);
// js/monuments7.js: Sacré-Cœur, the stations, the arches, la Villette, the Buttes-Chaumont
more(H7);
// js/monuments8.js: Montparnasse, Denfert-Rochereau, the Observatoire, Val-de-Grâce, the Luxembourg
more(H8);
// js/rolandgarros.js
more(HRG);
export function dress(tile, L) { const h = HIDE[tile]; if (!h) return; for (const i of h.s || []) if (L[i]) L[i][0] = 11; for (const i of h.x || []) if (L[i]) L[i][0] = 9; for (const i of h.h || []) if (L[i]) L[i][0] = 0; }
// the plain fountains of the plan that are modelled here, in metres on the map
export const GONE = [[2618.5, 773.9], [2673.8, 888.7]];
// round basins of the plan where the Louvre has its own around the pyramid
const ROUND = [[3717.3, 372], [3733, 357.6], [3747.3, 326.3], [3757.7, 350.1], [3739.4, 301.5], [3716.1, 312.3], [3694.7, 312.1]];
ROUND.push(...R5, ...R8);
// railings of the plan that stand inside what is modelled: [x, n, radius]
const BARE = [...GONE.map(g => [...g, 11]), [2645.6, 830.7, 11], [2470, 2040, 14], [4702.7, -510.2, 9], [-2505, -1261, 6]];   // across the portals of Notre-Dame, then the gates of Roland-Garros
export const modelled = o => o[0] == 'o' ? [...GONE, ...ROUND].some(g => Math.hypot(o[1] / 10 - g[0], o[2] / 10 - g[1]) < 3) : o[0] == 'f' && Array.isArray(o[5]) && near(o[5]);
const near = P => { let x = 0, n = 0, k = 0; for (let i = 0; i + 1 < P.length; i += 2) { x += P[i]; n += P[i + 1]; k++; } return BARE.some(b => Math.hypot(x / k / 10 - b[0], n / k / 10 - b[1]) < b[2]); };
