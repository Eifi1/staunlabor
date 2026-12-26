import { exhibitChecks } from "../check-types";
import cases from "./antenna.json";

const LENGTH = { tex: String.raw`\ell`, key: "antenna_l", unit: "m" };
const WAVE = { tex: String.raw`\lambda`, key: "antenna_lambda", unit: "m" };
const RADIATION = { tex: "R", key: "antenna_R", unit: "Ω" };
const SPACE = { tex: String.raw`\zeta_0`, key: "antenna_zeta", unit: "Ω" };

export const CHECKS = exhibitChecks(cases, {
  half: {
    tex: String.raw`\ell = \frac{c}{2f}, \quad f = 100\ \text{MHz}`,
    symbols: [LENGTH, { tex: "c", key: "antenna_c", unit: "m/s" }, { tex: "f", key: "antenna_f", unit: "Hz" }],
  },
  resistance: {
    tex: String.raw`R_0 = \frac{\zeta_0}{4\pi} \int_0^{2\pi} \frac{1 - \cos\theta}{\theta}\,d\theta`,
    symbols: [{ tex: "R_0", key: "antenna_R0", unit: "Ω" }, SPACE, { tex: String.raw`\theta`, key: "antenna_theta" }],
  },
  reactance: {
    tex: String.raw`X = 2\,X_{1/4}, \quad X_{1/4} = 21.25\ \Omega`,
    symbols: [
      { tex: "X", key: "antenna_X", unit: "Ω" },
      { tex: "X_{1/4}", key: "antenna_quarter", unit: "Ω" },
    ],
  },
  short: {
    tex: String.raw`R = 20\,\pi^2\left(\frac{\ell}{\lambda}\right)^{\!2}, \quad \frac{\ell}{\lambda} = 0.1`,
    symbols: [RADIATION, LENGTH, WAVE],
  },
  cut: {
    tex: String.raw`\ell = \frac{143}{f_\text{MHz}}, \quad f_\text{MHz} = 100`,
    symbols: [LENGTH, { tex: String.raw`f_\text{MHz}`, key: "antenna_fMHz", unit: "MHz" }],
  },
  coil: {
    tex: String.raw`\begin{gathered} h = \frac{R_c}{R + R_c}, \quad R_c = \frac{|X|}{Q} \\[4pt] |X| = \frac{120}{\pi\ell/\lambda}\left(\ln\frac{\ell}{d} - 1\right) \\[4pt] R = 1.97\ \Omega \\[4pt] \frac{\ell}{d} = 100, \quad Q = 100 \end{gathered}`,
    symbols: [
      { tex: "h", key: "antenna_h" },
      { tex: "R_c", key: "antenna_Rc", unit: "Ω" },
      RADIATION,
      { tex: "X", key: "antenna_X", unit: "Ω" },
      { tex: "Q", key: "antenna_Q" },
      LENGTH,
      WAVE,
      { tex: "d", key: "antenna_d", unit: "m" },
    ],
  },
});
