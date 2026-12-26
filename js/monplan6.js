// What js/monuments6.js takes the place of in the city plan. Without imports: js/monplan.js reads it while the modules are still loading.
export const HIDE = {
  // colonne de Juillet (x: drawn anew, with its own walls)
  t1177: { x: [1, 2, 3] },
  // Opéra Bastille: the curved front and the great blocks behind it
  t1107: { s: [5, 6, 7, 8, 13, 14, 15, 16, 18, 19, 20, 21, 22, 25, 26, 31, 32, 33, 34, 35, 54, 55, 56, 57, 58, 59, 60, 61, 62, 63, 64, 71, 72] },
  // gare de Lyon: the front on the place Louis-Armand and its clock tower
  t894: { s: [9, 10, 36] },
  // the four towers of the Bibliothèque nationale
  t611: { s: [0] }, t540: { s: [1, 6] }, t541: { s: [1] },
  // the columns of the barrière du Trône and their two pavilions, kept and dressed in stone
  t1043: { x: [4, 5, 6, 7, 85], h: [8, 77] },
  // Père-Lachaise: the hut before the gate goes, the two lodges are of stone
  t1325: { x: [97], h: [21, 99] },
};
