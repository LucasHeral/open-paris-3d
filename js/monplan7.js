// What the monuments of the north take the place of in the city plan (js/monuments7.js draws them). No imports: js/monplan.js reads this first.
const span = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
// s: still solid, but no longer drawn; x: gone altogether (the arches and the temple have their own walls)
export const HIDE = {
  // Sacré-Cœur; gare du Nord; gare de l'Est; porte Saint-Martin
  t2164: { s: span(31, 53) }, t1954: { s: [23] }, t1885: { s: [14] }, t1600: { x: span(97, 102) },
  // la Géode; Grande Halle; temple de la Sibylle
  t2390: { s: [3] }, t2319: { s: [4] }, t2033: { x: [25, 26] },
};
