import { exhibitChecks } from "../check-types";
import cases from "./starcover.json";

const T = { tex: "T", key: "starcover_T", unit: "s" };
const L = { tex: "L", key: "starcover_L", unit: "km" };
const V = { tex: "v", key: "starcover_v", unit: "km/s" };
const X = { tex: "x", key: "starcover_x", unit: "km" };
const U = { tex: "u", key: "starcover_u", unit: "s" };
const D = { tex: "d", key: "starcover_d", unit: "km" };
const A = { tex: "a", key: "starcover_a", unit: "km" };
const B = { tex: "b", key: "starcover_b", unit: "km" };
const N = { tex: "n", key: "starcover_n" };
const W = { tex: "w", key: "starcover_w", unit: "km" };
const LI = { tex: "L_i", key: "starcover_Li", unit: "km" };

export const CHECKS = exhibitChecks(cases, {
  diomedes: { tex: String.raw`T = \frac{L}{v}`, symbols: [T, L, V] },
  central: { tex: String.raw`T = \frac{L}{v}`, symbols: [T, L, V] },
  clock: { tex: String.raw`x = v\,u`, symbols: [X, V, U] },
  mathilde: { tex: String.raw`d = \sqrt{a\,b}`, symbols: [D, A, B] },
  band: { tex: String.raw`n\,w \approx d`, symbols: [N, W, D] },
  slid: { tex: String.raw`d = 2\sqrt{\frac{w}{\pi}\sum_i L_i}`, symbols: [D, W, LI] },
});
