// Roland-Garros (js/rolandgarros.js): what it takes the place of in the city plan. No imports: js/monplan.js reads this.
const span = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
export const HIDE = {
  // the plan raises Lenglen as one 19 m block with its rows of seats as little towers, and roofs over the courts beside it
  t930: { x: [...span(16, 98), ...span(101, 176), ...span(179, 191)] }, t929: { x: [84] },
  // the long greenhouses of the jardin des serres d'Auteuil, drawn in glass instead of houses
  m90: { x: [8, 9, 11] }, m91: { x: [1, 3, 4] },
};
