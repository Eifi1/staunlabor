import { exhibitChecks } from "../check-types";
import cases from "./lighthouse.json";

const INDEX = { tex: "n", key: "lighthouse_n" };
const EDGE = { tex: "r_5", key: "lighthouse_r5", unit: "mm" };
const LEAN = { tex: String.raw`\delta`, key: "lighthouse_delta", unit: "°" };
const INSIDE = { tex: "v", key: "lighthouse_v", unit: "°" };
const ANGLE = { tex: "u", key: "lighthouse_u", unit: "°" };
const MASS = { tex: "m", key: "lighthouse_m", unit: "kg" };
const DENSITY = { tex: String.raw`\varrho`, key: "lighthouse_rho", unit: "kg/mm³" };
const OUT = { tex: "r", key: "lighthouse_r", unit: "mm" };
const DEPTH = { tex: "z", key: "lighthouse_z", unit: "mm" };

export const CHECKS = exhibitChecks(cases, {
  formula: {
    tex: String.raw`\begin{gathered} \sin\delta = \frac{n \sin v}{\sqrt{n^2 - 2 n \cos v + 1}} \\ \sin v = \frac{\sin u}{n} \end{gathered}`,
    symbols: [LEAN, INDEX, INSIDE, ANGLE],
  },
  ring_five: {
    tex: String.raw`\sin\delta = \frac{r_5 + y_5}{R_5}`,
    symbols: [
      LEAN,
      EDGE,
      { tex: "y_5", key: "lighthouse_y5", unit: "mm" },
      { tex: "R_5", key: "lighthouse_R5", unit: "mm" },
    ],
  },
  beam: {
    tex: String.raw`\sin\frac{\beta}{2} = \frac{s}{2f}`,
    symbols: [
      { tex: String.raw`\beta`, key: "lighthouse_beta", unit: "°" },
      { tex: "s", key: "lighthouse_s", unit: "mm" },
      { tex: "f", key: "lighthouse_f", unit: "mm" },
    ],
  },
  quotient: {
    tex: String.raw`g = \frac{A}{\pi s^2/4}`,
    symbols: [
      { tex: "g", key: "lighthouse_g" },
      { tex: "A", key: "lighthouse_A", unit: "mm²" },
      { tex: "s", key: "lighthouse_s", unit: "mm" },
    ],
  },
  eight_rings: {
    tex: String.raw`\begin{gathered} m = \varrho \sum_{k=1}^{8} \int 2\pi r\, z_k\, \mathrm{d}r \\ z_k = \sqrt{R_k^2 - (r + y_k)^2} - x_k \end{gathered}`,
    symbols: [
      MASS,
      DENSITY,
      OUT,
      { tex: "z_k", key: "lighthouse_zk", unit: "mm" },
      { tex: "R_k", key: "lighthouse_Rk", unit: "mm" },
      { tex: "x_k, y_k", key: "lighthouse_xy", unit: "mm" },
    ],
  },
  followed: {
    tex: String.raw`\begin{gathered} m = \varrho \int 2\pi r\, z\, \mathrm{d}r \\ \frac{\mathrm{d}z}{\mathrm{d}r} = -\tan\delta \end{gathered}`,
    symbols: [MASS, DENSITY, OUT, DEPTH, LEAN],
  },
});
