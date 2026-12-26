// What js/monuments8.js takes the place of in the city plan. Apart and without imports: js/monplan.js reads it while the modules are still loading.
const span = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
export const HIDE = {
  t809: { s: [5, 6] },                                                                 // tour Montparnasse
  t599: { s: [0] },                                                                    // the pedestal of the Lion de Belfort
  t528: { s: [22, 33] },                                                               // the pavilions of the barrière d'Enfer
  t600: { s: [18] },                                                                   // the Observatoire
  t744: { s: [...span(28, 35), ...span(41, 44), 46, 48, 49, 50] },                     // the church of the Val-de-Grâce
  t955: { s: span(5, 19) }, t956: { s: [5, ...span(30, 34)] },                          // palais du Luxembourg; the Medici fountain
  t1026: { s: span(79, 92), x: [93] }, t1027: { s: span(0, 4) },                       // palais du Luxembourg, its north side
};
// the plain basins of the plan where the four parts of the world stand, and the tubs on the Medici canal
export const ROUND = [[3794.9, -1880.5], [3976.5, -1105.5], [3920.6, -1100.3]];
