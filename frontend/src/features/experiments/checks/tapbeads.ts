import { exhibitChecks } from "../check-types";
import cases from "./tapbeads.json";

const LAMBDA = { tex: String.raw`\lambda`, key: "tapbeads_lambda", unit: "m" };
const A = { tex: "a", key: "tapbeads_a", unit: "m" };
const RHO = { tex: String.raw`\rho`, key: "tapbeads_rho", unit: "kg/m³" };
const SIGMA = { tex: String.raw`\sigma`, key: "tapbeads_sigma", unit: "N/m" };

export const CHECKS = exhibitChecks(cases, {
  fastest: {
    tex: String.raw`\frac{\lambda}{a} = 9.02`,
    symbols: [LAMBDA, A],
  },
  shortest: {
    tex: String.raw`\frac{\lambda}{2a} = 3.13 \ldots 3.18`,
    symbols: [LAMBDA, A],
  },
  efold: {
    tex: String.raw`t = 2.91\,\sqrt{\frac{\rho a^3}{\sigma}}`,
    symbols: [{ tex: "t", key: "tapbeads_t", unit: "s" }, RHO, A, SIGMA],
  },
  whole: {
    tex: String.raw`\begin{gathered} t = \sqrt{\frac{\rho D^3}{\sigma}}\;\ln\frac{D}{2\delta_0}\,(1 + 3Z), \\ \delta_0 = 0.5\ \text{Å} \end{gathered}`,
    symbols: [
      { tex: "t", key: "tapbeads_whole", unit: "s" },
      { tex: "D", key: "tapbeads_D", unit: "m" },
      { tex: String.raw`\delta_0`, key: "tapbeads_delta", unit: "m" },
      { tex: "Z", key: "tapbeads_Z" },
      RHO,
      SIGMA,
    ],
  },
  drop: {
    tex: String.raw`d = 2 \cdot 2a`,
    symbols: [{ tex: "d", key: "tapbeads_d", unit: "m" }, A],
  },
  stretched: {
    tex: String.raw`\frac{\mathrm{d}^2 s}{\mathrm{d}t^2} + \frac{2g}{v}\,\frac{\mathrm{d}s}{\mathrm{d}t} = \omega^2 s`,
    symbols: [
      { tex: "s", key: "tapbeads_s" },
      { tex: "g", key: "tapbeads_g", unit: "m/s²" },
      { tex: "v", key: "tapbeads_v", unit: "m/s" },
      { tex: String.raw`\omega`, key: "tapbeads_omega", unit: "1/s" },
    ],
  },
});
