import { exhibitChecks, type CheckSymbol } from "../check-types";
import cases from "./pelton.json";

const CAUGHT: CheckSymbol = { tex: String.raw`\eta`, key: "pelton_eta" };
const BUCKET: CheckSymbol = { tex: "u", key: "pelton_u", unit: "m/s" };
const JET: CheckSymbol = { tex: "v", key: "pelton_v", unit: "m/s" };

export const CHECKS = exhibitChecks(cases, {
  quarter: {
    tex: String.raw`\eta = \frac{4\,u\,(v - u)}{v^2}, \qquad u = \frac{v}{4}`,
    symbols: [CAUGHT, BUCKET, JET],
  },
  usual: {
    tex: String.raw`\begin{gathered} \eta = \frac{2\,u\,(v - u)\,(1 - \cos\theta)}{v^2} \\ u = \frac{v}{2} \end{gathered}`,
    symbols: [CAUGHT, BUCKET, JET, { tex: String.raw`\theta`, key: "pelton_theta", unit: "°" }],
  },
  jet: {
    tex: String.raw`v = \sqrt{2\,g\,H}`,
    symbols: [JET, { tex: "g", key: "pelton_g", unit: "m/s²" }, { tex: "H", key: "pelton_H", unit: "m" }],
  },
  brings: {
    tex: String.raw`P_0 = \frac{\rho\,Q\,v^2}{2}, \qquad Q = 5\ \text{m}^3/\text{s}`,
    symbols: [
      { tex: "P_0", key: "pelton_P0", unit: "W" },
      { tex: String.raw`\rho`, key: "pelton_rho", unit: "kg/m³" },
      { tex: "Q", key: "pelton_Q", unit: "m³/s" },
      JET,
    ],
  },
  free: {
    tex: String.raw`\begin{gathered} \frac{v}{u} = \frac{1}{0.46} = 2.17 \\ \frac{800}{428.6} = 1.87 \end{gathered}`,
    symbols: [JET, BUCKET],
  },
  board: {
    tex: String.raw`\begin{gathered} \eta = 1 - \frac{w^2}{v^2} \\ w^2 = \left(\frac{v}{2}\right)^2 + \left(\frac{v}{2}\right)^2 \end{gathered}`,
    symbols: [CAUGHT, { tex: "w", key: "pelton_w", unit: "m/s" }, JET],
  },
});
