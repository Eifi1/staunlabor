import { exhibitChecks } from "../check-types";
import cases from "./damper.json";

export const CHECKS = exhibitChecks(cases, {
  bare: {
    tex: String.raw`A = \frac{s}{2\zeta_1} = \frac{1\ \text{cm}}{2 \cdot 0.01}`,
    symbols: [
      { tex: "A", key: "damper_A", unit: "cm" },
      { tex: "s", key: "damper_s", unit: "cm" },
      { tex: String.raw`\zeta_1`, key: "damper_zeta1" },
    ],
  },
  ropes: {
    tex: String.raw`L = \frac{g}{(2\pi f_1 \beta)^2}, \qquad \beta = \frac{1}{1 + \mu} = \frac{1}{1.01}`,
    symbols: [
      { tex: "L", key: "damper_L", unit: "m" },
      { tex: "g", key: "damper_g", unit: "m/s²" },
      { tex: "f_1", key: "damper_f1", unit: "1/s" },
      { tex: String.raw`\beta`, key: "damper_beta" },
      { tex: String.raw`\mu`, key: "damper_mu" },
    ],
  },
  pistons: {
    tex: String.raw`\zeta_2 = \sqrt{\frac{3\mu}{8\,(1 + \mu)}}, \qquad \mu = 0.05`,
    symbols: [
      { tex: String.raw`\zeta_2`, key: "damper_zeta2" },
      { tex: String.raw`\mu`, key: "damper_mu" },
    ],
  },
  points: {
    tex: String.raw`h = s\,\sqrt{1 + \frac{2}{\mu}} = 1\ \text{cm} \cdot \sqrt{1 + 200}`,
    symbols: [
      { tex: "h", key: "damper_h", unit: "cm" },
      { tex: "s", key: "damper_s", unit: "cm" },
      { tex: String.raw`\mu`, key: "damper_mu" },
    ],
  },
  still: {
    tex: String.raw`A = \frac{s}{\mu} = \frac{1\ \text{cm}}{0.01}`,
    symbols: [
      { tex: "A", key: "damper_r", unit: "cm" },
      { tex: "s", key: "damper_s", unit: "cm" },
      { tex: String.raw`\mu`, key: "damper_mu" },
    ],
  },
  new_beat: {
    tex: String.raw`(1 - \Omega^2)(\beta^2 - \Omega^2) = \mu\,\beta^2\,\Omega^2, \qquad T = \frac{1}{\Omega f_1}`,
    symbols: [
      { tex: String.raw`\Omega`, key: "damper_Omega" },
      { tex: String.raw`\beta`, key: "damper_beta" },
      { tex: String.raw`\mu`, key: "damper_mu" },
      { tex: "T", key: "damper_T", unit: "s" },
      { tex: "f_1", key: "damper_f1", unit: "1/s" },
    ],
  },
});
