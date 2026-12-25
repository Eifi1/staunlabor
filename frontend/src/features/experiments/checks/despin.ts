import { exhibitChecks } from "../check-types";
import cases from "./despin.json";

const I = { tex: "I", key: "despin_I", unit: "kg·m²" };
const M = { tex: "m", key: "despin_m", unit: "kg" };
const A = { tex: "a", key: "despin_a", unit: "m" };
const CORD = { tex: String.raw`\ell`, key: "despin_ell", unit: "m" };
const START = { tex: String.raw`\omega_0`, key: "despin_omega0", unit: "rad/s" };
const REACH = { tex: String.raw`\lambda`, key: "despin_lambda", unit: "m" };

export const CHECKS = exhibitChecks(cases, {
  stop_cord: {
    tex: String.raw`\ell = a\left(\frac{\frac{I}{m a^2} + 1}{\sqrt{\frac{I}{m a^2} + 1}} - 1\right)`,
    symbols: [CORD, A, I, M],
  },
  unwound: {
    tex: String.raw`\begin{gathered} \omega_1 = \omega_0\,\frac{1 - \ell^2/\lambda^2}{1 + \ell^2/\lambda^2} \\ \lambda^2 = \frac{I}{m} + a^2 \end{gathered}`,
    symbols: [{ tex: String.raw`\omega_1`, key: "despin_omega_end", unit: "rad/s" }, START, CORD, REACH, I, M, A],
  },
  s30: {
    tex: String.raw`\omega_\mathrm{f} = \frac{10\pi}{3}\ \text{rad/s}`,
    symbols: [{ tex: String.raw`\omega_\mathrm{f}`, key: "despin_omega_f", unit: "rad/s" }],
  },
  too_fast: {
    tex: String.raw`n_\mathrm{f}' = n_\mathrm{f} \cdot \frac{n'}{n} = 100 \cdot \frac{189}{150}`,
    symbols: [
      { tex: String.raw`n_\mathrm{f}'`, key: "despin_nr", unit: "1/min" },
      { tex: String.raw`n_\mathrm{f}`, key: "despin_nf", unit: "1/min" },
      { tex: "n'", key: "despin_n", unit: "1/min" },
      { tex: "n", key: "despin_n0", unit: "1/min" },
    ],
  },
  dawn: {
    tex: String.raw`T = \frac{\ell}{a\,\omega_0}`,
    symbols: [{ tex: "T", key: "despin_T", unit: "s" }, CORD, A, START],
  },
  speed: {
    tex: String.raw`v = \omega_0\,\sqrt{\frac{I + m a^2}{m}}`,
    symbols: [{ tex: "v", key: "despin_v", unit: "m/s" }, START, I, M, A],
  },
});
