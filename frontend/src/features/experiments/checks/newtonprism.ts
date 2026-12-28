import { exhibitChecks } from "../check-types";
import cases from "./newtonprism.json";

const n = { tex: "n", key: "newtonprism_n" };
const lambda = { tex: String.raw`\lambda`, key: "newtonprism_lambda", unit: "µm" };
const A = { tex: "A", key: "newtonprism_A", unit: "°" };
const delta = { tex: String.raw`\delta`, key: "newtonprism_delta", unit: "°" };
const i = { tex: "i", key: "newtonprism_i", unit: "°" };
const turn = String.raw`\begin{aligned} \sin i &= n \sin r \\ \sin i' &= n \sin(A - r) \\ \delta &= i + i' - A \end{aligned}`;
const angles = [
  i,
  n,
  { tex: "r", key: "newtonprism_r", unit: "°" },
  { tex: "i'", key: "newtonprism_out", unit: "°" },
  A,
  delta,
];
const L = { tex: "L", key: "newtonprism_L", unit: "mm" };
const b = { tex: "b", key: "newtonprism_b", unit: "mm" };

export const CHECKS = exhibitChecks(cases, {
  glass: {
    tex: String.raw`n^2 = 1 + \sum_{k=1}^{3} \frac{B_k\,\lambda^2}{\lambda^2 - C_k}`,
    symbols: [n, lambda, { tex: "B_k", key: "newtonprism_B" }, { tex: "C_k", key: "newtonprism_C", unit: "µm²" }],
  },
  abbe: {
    tex: String.raw`V = \frac{n_d - 1}{n_F - n_C}`,
    symbols: [
      { tex: "V", key: "newtonprism_V" },
      { tex: "n_d", key: "newtonprism_nd" },
      { tex: "n_F", key: "newtonprism_nF" },
      { tex: "n_C", key: "newtonprism_nC" },
    ],
  },
  newton: {
    tex: String.raw`\sin\frac{A + \delta}{2} = n \sin\frac{A}{2}`,
    symbols: [A, delta, n],
  },
  spread: { tex: turn, symbols: angles },
  fan: {
    tex: String.raw`\begin{aligned} x &= L \tan(\delta - \delta_m) \\ F &= x_{400} - x_{700} + b \end{aligned}`,
    symbols: [
      { tex: "x", key: "newtonprism_x", unit: "mm" },
      L,
      delta,
      { tex: String.raw`\delta_m`, key: "newtonprism_dm", unit: "°" },
      { tex: "F", key: "newtonprism_F", unit: "mm" },
      b,
    ],
  },
  again: {
    tex: String.raw`W = s + y_\text{v} - y_\text{r}`,
    symbols: [
      { tex: "W", key: "newtonprism_W", unit: "mm" },
      { tex: "s", key: "newtonprism_s", unit: "mm" },
      { tex: String.raw`y_\text{v}`, key: "newtonprism_yv", unit: "mm" },
      { tex: String.raw`y_\text{r}`, key: "newtonprism_yr", unit: "mm" },
    ],
  },
});
