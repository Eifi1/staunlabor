import { exhibitChecks } from "../check-types";
import cases from "./illusorytriangle.json";

const SUPPORT = { tex: "S", key: "illusorytriangle_S" };
const DISC = { tex: "d", key: "illusorytriangle_d", unit: "°" };
const APART = { tex: "L", key: "illusorytriangle_L", unit: "°" };
const DISC_CM = { tex: "d", key: "illusorytriangle_d", unit: "cm" };
const SIDE = { tex: "L", key: "illusorytriangle_L", unit: "cm" };
const LEAN = { tex: String.raw`\beta`, key: "illusorytriangle_beta" };

export const CHECKS = exhibitChecks(cases, {
  large: {
    tex: String.raw`S = \frac{d}{L} = \frac{1.40^\circ}{1.75^\circ} = 0.80`,
    symbols: [SUPPORT, DISC, APART],
  },
  small: {
    tex: String.raw`S = \frac{d}{L} = \frac{1.40^\circ}{7.00^\circ} = 0.20`,
    symbols: [SUPPORT, DISC, APART],
  },
  tolerance: {
    tex: String.raw`\begin{gathered} L\,\sin\varphi = D\,\tan 15' \\[4pt] L = 8\ \text{cm}, \quad D = 60\ \text{cm} \end{gathered}`,
    symbols: [
      SIDE,
      { tex: String.raw`\varphi`, key: "illusorytriangle_phi", unit: "°" },
      { tex: "D", key: "illusorytriangle_D", unit: "cm" },
    ],
  },
  leeway: {
    tex: String.raw`\begin{gathered} R\cos\theta = r \\[4pt] \theta = 2\beta = 40^\circ \end{gathered}`,
    symbols: [
      { tex: "R", key: "illusorytriangle_R", unit: "cm" },
      { tex: "r", key: "illusorytriangle_r", unit: "cm" },
      { tex: String.raw`\theta`, key: "illusorytriangle_theta", unit: "°" },
      LEAN,
    ],
  },
  widest: {
    tex: String.raw`2\beta = 150^\circ - 60^\circ = 90^\circ`,
    symbols: [LEAN],
  },
  bent: {
    tex: String.raw`\begin{gathered} S = \frac{d}{d + g}, \quad d = 4.8\ \text{cm} \\[4pt] g = 2\beta\,\frac{t}{\tan\beta}, \quad \beta = 20^\circ \\[4pt] t = \frac{L}{2\cos\beta} - \frac d2, \quad L = 8\ \text{cm} \end{gathered}`,
    symbols: [
      SUPPORT,
      DISC_CM,
      { tex: "g", key: "illusorytriangle_g", unit: "cm" },
      LEAN,
      { tex: "t", key: "illusorytriangle_t", unit: "cm" },
      SIDE,
    ],
  },
});
