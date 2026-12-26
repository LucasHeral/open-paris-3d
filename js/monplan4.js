// What js/monuments4.js takes the place of in the city plan. Apart and without imports: js/monplan.js reads it while the modules are still loading.
const span = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
export const HIDE = {
  t1172: { s: [0], x: span(1, 9) }, t1101: { s: [89, 90, 92], x: [91, 93] },                                    // Notre-Dame
  t1242: { s: [33, 34, 7, 8, 9, 10, 12, 13, 14, 15, 16, 18, 19], x: [35, 36, 11, 20], h: [17, 22, 23, 24, 25, 26, 27, 28] }, // Sainte-Chapelle and Conciergerie
  t1241: { h: [0, 44, 46, 47, 52] }, t1170: { h: [6] },                                                        // the Palais de Justice around them: stone, not offices
  t887: { s: [0, 2, 3, 4], x: [1] }, t958: { s: [5, 6, 7, 9, 10, 11, 14, 16, 17, 24, 25, 26, 27, 28], x: [4, 8, 12, 13, 15, 18, 19, 20, 21, 22, 23, 29] }, // Panthéon
};
