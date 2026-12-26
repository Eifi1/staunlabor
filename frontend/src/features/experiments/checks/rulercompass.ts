import { exhibitChecks } from "../check-types";
import cases from "./rulercompass.json";

const R = { tex: "r", key: "rulercompass_r", unit: "cm" };
const THETA = { tex: String.raw`\theta`, key: "rulercompass_theta", unit: "°" };
const D = { tex: "d", key: "rulercompass_d", unit: "cm" };
const C = { tex: "c", key: "rulercompass_c" };
const N = { tex: "N", key: "rulercompass_N" };
const G = { tex: "g", key: "rulercompass_g", unit: "cm" };
const X = { tex: "x", key: "rulercompass_x", unit: "cm" };
const Y = { tex: "y", key: "rulercompass_y", unit: "cm" };

export const CHECKS = exhibitChecks(cases, {
  ruler: { tex: "g = r", symbols: [G, R] },
  paper: { tex: String.raw`\tan\theta = \frac{y}{x}`, symbols: [THETA, X, Y] },
  series: {
    tex: String.raw`\theta\left(\tfrac12 - \tfrac14 + \tfrac18 - \tfrac1{16}\right)`,
    symbols: [THETA],
  },
  cubic: {
    tex: String.raw`\begin{gathered} 8c^3 - 6c - 1 = 0 \\ d = 2\,r\,c \end{gathered}`,
    symbols: [C, D, R],
  },
  which: { tex: String.raw`\theta = \frac{360^\circ}{N},\quad 3 \nmid N`, symbols: [THETA, N] },
});
