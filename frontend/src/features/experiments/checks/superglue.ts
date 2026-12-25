import { exhibitChecks } from "../check-types";
import cases from "./superglue.json";

const F = { tex: "F", key: "superglue_F", unit: "N" };
const FACE = { tex: "S", key: "superglue_S", unit: "m²" };
const D = { tex: "D", key: "superglue_D", unit: "m" };

export const CHECKS = exhibitChecks(cases, {
  film: {
    tex: String.raw`F = \frac{2\,\gamma}{D}\,S, \qquad D = 0.01\ \text{mm}`,
    symbols: [F, { tex: String.raw`\gamma`, key: "superglue_gamma", unit: "N/m" }, D, FACE],
  },
  near: {
    tex: String.raw`F = \frac{A}{6\pi\,D^3}\,S, \qquad D = 1\ \text{nm}`,
    symbols: [F, { tex: "A", key: "superglue_A", unit: "J" }, D, FACE],
  },
  far: {
    tex: String.raw`F = \frac{B}{D^4}\,S, \qquad D = 350\ \text{nm}`,
    symbols: [F, { tex: "B", key: "superglue_B", unit: "J·m" }, D, FACE],
  },
  bare: {
    tex: String.raw`\begin{gathered} D^3 + \frac{D^4}{D_0} = \frac{A\,S}{6\pi\,F} \\[4pt] F = 1.005\ \text{N} \end{gathered}`,
    symbols: [D, { tex: "D_0", key: "superglue_D0", unit: "m" }, { tex: "A", key: "superglue_A", unit: "J" }, FACE, F],
  },
  glue: {
    tex: String.raw`m = \frac{\sigma\,S}{g}, \qquad \sigma = 12\ \text{N/mm}^2`,
    symbols: [
      { tex: "m", key: "superglue_m", unit: "kg" },
      { tex: String.raw`\sigma`, key: "superglue_sigma", unit: "Pa" },
      FACE,
      { tex: "g", key: "superglue_g", unit: "m/s²" },
    ],
  },
});
