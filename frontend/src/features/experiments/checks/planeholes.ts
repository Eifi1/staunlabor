import { exhibitChecks } from "../check-types";
import cases from "./planeholes.json";

const Q = { tex: "q", key: "planeholes_q" };
const N = { tex: "N", key: "planeholes_N" };
const LAMBDA = { tex: String.raw`\lambda`, key: "planeholes_lambda" };
const PART = [
  { tex: "q_i", key: "planeholes_qi" },
  Q,
  { tex: String.raw`\delta_i`, key: "planeholes_delta" },
  { tex: String.raw`\gamma_i`, key: "planeholes_gamma" },
];

export const CHECKS = exhibitChecks(cases, {
  wald_plane: {
    tex: String.raw`\begin{gathered} \frac{68}{q} + \frac{29}{q^2} + \frac{12}{q^3} + \frac{10}{q^4} \\ = 400 - 240 \end{gathered}`,
    symbols: [Q],
  },
  wald_engines: {
    tex: String.raw`\begin{gathered} 1 - q_i = 1 - q\,\frac{\delta_i}{\gamma_i} \\ \delta_i = \tfrac{39}{202}, \quad \gamma_i = \tfrac{35}{130} \end{gathered}`,
    symbols: PART,
  },
  wald_fuselage: {
    tex: String.raw`\begin{gathered} q_i = q\,\frac{\delta_i}{\gamma_i} \\ \delta_i = \tfrac{78}{202}, \quad \gamma_i = \tfrac{45}{130} \end{gathered}`,
    symbols: PART,
  },
  back: {
    tex: String.raw`\begin{gathered} R = N \sum_{n \ge 0} \frac{\lambda^n e^{-\lambda}}{n!}\,q^n \\ N = 400, \quad \lambda = 1 \\ q = 0.85 \end{gathered}`,
    symbols: [{ tex: "R", key: "planeholes_R" }, N, LAMBDA, { tex: "n", key: "planeholes_n" }, Q],
  },
  engine_holes: {
    tex: String.raw`\begin{gathered} H = N \sum_{n \ge 1} \frac{\lambda^n e^{-\lambda}}{n!}\,n\,g\,q^{n-1} \\ g = \tfrac{35}{130} \cdot 0.61 \\ q = 0.85 \end{gathered}`,
    symbols: [
      { tex: "H", key: "planeholes_H" },
      N,
      LAMBDA,
      { tex: "n", key: "planeholes_n" },
      { tex: "g", key: "planeholes_g" },
      Q,
    ],
  },
  armour: {
    tex: String.raw`\begin{gathered} \Delta R = R(q') - R(q) \\ q' = q + \tfrac{35}{130} \cdot \tfrac{0.39}{2} \end{gathered}`,
    symbols: [
      { tex: String.raw`\Delta R`, key: "planeholes_dR" },
      { tex: "R", key: "planeholes_R" },
      { tex: "q'", key: "planeholes_qarm" },
      Q,
    ],
  },
});
