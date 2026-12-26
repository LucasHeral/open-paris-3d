// The edge of the Trocadéro esplanade, levels: the survey is blurred there and knows no stairs.
// s: metres towards the river from the front of the palace, t: metres to the north-east of its axis.
export const O = [241.1, 471], Q = Math.SQRT1_2, TOP = 58.65, MID = 53.7, LOW = 47.3, F = 49, D = 13;   // levels; line of the wall; width of a flight
export const A1 = 21, A2 = 44, B1 = 41, B2 = 51, END = 56;   // lower flight, upper flight, end of the landing
const st = (x, n) => [(x - O[0] - n + O[1]) * Q, (x - O[0] + n - O[1]) * Q], clamp = v => Math.max(0, Math.min(1, v)), mix = (a, b, k) => a + (b - a) * k;
const far = (x, n) => x < 215 || x > 345 || n < 370 || n > 505;
// level of the stairs, or null beside them
const stair = (s, a) => s >= F && s <= F + D && a >= A1 && a <= END ? mix(LOW, MID, clamp((a - A1) / (A2 - A1))) : s >= F - D && s < F && a > B1 && a <= END ? mix(TOP, MID, clamp((a - B1) / (B2 - B1))) : null;
// the survey put right: h is what it gives at that point; mesh: for a corner of the ground as drawn, kept under the steps
export function grade(x, n, h, mesh) {
  if (far(x, n)) return h; const [s, t] = st(x, n), a = Math.abs(t); if (s < 20 || s > F + D + 4 || a > END) return h;
  const k = stair(s, a); if (k != null) return mesh ? k - 1.4 : k;
  if (a <= B1 && s < F - (mesh ? 1.1 : 0)) return mix(h, TOP, clamp((s - 20) / 8)) - (mesh && s > 30 && a < B1 - .5 ? .3 : 0); if (mesh && a <= B1 && s < F) return LOW;   // the drawn ground stops under the paving of the terrace
  if (s >= F && a < A1 + 1) return Math.min(h, LOW); return s > F + D && a < 48 ? Math.min(h, LOW) : h;
}
// walls and railings of the plan that these ones replace
export const redone = (x, n) => { if (far(x, n)) return false; const [s, t] = st(x, n), a = Math.abs(t); return s > 28 && s < F + D + 3 && a < END + 5; };
