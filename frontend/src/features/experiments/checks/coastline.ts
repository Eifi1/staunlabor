import { exhibitChecks } from "../check-types";
import cases from "./coastline.json";

const L = { tex: "L", key: "coastline_L", unit: "km" };
const G = { tex: "G", key: "coastline_G", unit: "km" };
const N = { tex: "n", key: "coastline_n" };
const D = { tex: "D", key: "coastline_D" };
const F = { tex: "F", key: "coastline_F", unit: "km" };
const S = { tex: "s", key: "coastline_s", unit: "km" };
const K = { tex: "k", key: "coastline_k" };
const R = { tex: "R", key: "coastline_R", unit: "km" };

export const CHECKS = exhibitChecks(cases, {
  hexagon: { tex: String.raw`L = 6\,R`, symbols: [L, R] },
  koch: { tex: String.raw`L = 3\,s\left(\frac{4}{3}\right)^{k}`, symbols: [L, S, K] },
  dimension: { tex: String.raw`D = \frac{\ln 4}{\ln 3}`, symbols: [D] },
  fifty: { tex: String.raw`L = n\,G`, symbols: [L, N, G] },
  hundred: { tex: String.raw`L = n\,G`, symbols: [L, N, G] },
  west: { tex: String.raw`L(G) = F\,G^{\,1 - D}`, symbols: [L, G, F, D] },
});
