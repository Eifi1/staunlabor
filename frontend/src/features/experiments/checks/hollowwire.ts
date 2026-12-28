import { exhibitChecks } from "../check-types";
import cases from "./hollowwire.json";

const R = { tex: "R", key: "hollowwire_R", unit: "Ω" };
const R0 = { tex: "R_0", key: "hollowwire_R0", unit: "Ω" };
const DELTA = { tex: String.raw`\delta`, key: "hollowwire_delta", unit: "m" };
const RHO = { tex: String.raw`\varrho`, key: "hollowwire_rho", unit: "Ω·m" };
const F = { tex: "f", key: "hollowwire_f", unit: "Hz" };
const D = { tex: "D", key: "hollowwire_D", unit: "m" };
const TAU = { tex: String.raw`\tau`, key: "hollowwire_tau", unit: "m" };
const MU = { tex: String.raw`\mu_0`, key: "hollowwire_mu", unit: "V·s/(A·m)" };

export const CHECKS = exhibitChecks(cases, {
  depth: {
    tex: String.raw`\delta = \sqrt{\frac{\varrho}{\pi\,f\,\mu_0}}`,
    symbols: [DELTA, RHO, F, MU],
  },
  solid: {
    tex: String.raw`\frac{R}{R_0} = g(x), \quad x = D\sqrt{\frac{\pi f \mu_0}{2\varrho}}`,
    symbols: [R, R0, { tex: "g", key: "hollowwire_g" }, { tex: "x", key: "hollowwire_x" }, D, MU, F, RHO],
  },
  bessel: {
    tex: String.raw`\begin{gathered} \frac{R}{R_0} = \operatorname{Re}\left(\frac{z\,J_0(z)}{2\,J_1(z)}\right) \\ z = (1 - i)\,\frac{D}{2\delta} \end{gathered}`,
    symbols: [
      R,
      R0,
      { tex: "z", key: "hollowwire_z" },
      { tex: "J_0,\\ J_1", key: "hollowwire_J01" },
      D,
      DELTA,
      { tex: "i", key: "hollowwire_i" },
    ],
  },
  thin_tube: {
    tex: String.raw`\begin{gathered} \frac{R}{R_0} = \beta\,\frac{\sinh 2\beta + \sin 2\beta}{\cosh 2\beta - \cos 2\beta} \\ \beta = \frac{\tau}{\delta} \end{gathered}`,
    symbols: [R, R0, { tex: String.raw`\beta`, key: "hollowwire_beta" }, TAU, DELTA],
  },
  best_wall: {
    tex: String.raw`\begin{gathered} \frac{R}{R_\infty} = \frac{\sinh 2\beta + \sin 2\beta}{\cosh 2\beta - \cos 2\beta} \\ \beta = \frac{\tau}{\delta} = \frac{\pi}{2} \end{gathered}`,
    symbols: [
      R,
      { tex: String.raw`R_\infty`, key: "hollowwire_Rinf", unit: "Ω" },
      { tex: String.raw`\beta`, key: "hollowwire_beta" },
      TAU,
      DELTA,
    ],
  },
  slow: {
    tex: String.raw`\frac{R}{R_V} = \frac{1}{1 - h^2}`,
    symbols: [R, { tex: "R_V", key: "hollowwire_RV", unit: "Ω" }, { tex: "h", key: "hollowwire_h" }],
  },
});
