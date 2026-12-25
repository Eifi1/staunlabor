import { exhibitChecks } from "../check-types";
import cases from "./darkroom.json";

export const CHECKS = exhibitChecks(cases, {
  one_hit: {
    tex: String.raw`q = N\,(1 - e^{-m S}), \qquad m\,S = 1`,
    symbols: [
      { tex: "q", key: "darkroom_q" },
      { tex: "N", key: "darkroom_N" },
      { tex: "m", key: "darkroom_m" },
      { tex: "S", key: "darkroom_S" },
    ],
  },
  ninety_five: {
    tex: String.raw`\begin{aligned} P(k \ge 4) &= F_{\chi^2}(2\lambda;\,8) = 0.95 \\ 2\lambda &= 15.507 \end{aligned}`,
    symbols: [
      { tex: "P", key: "darkroom_P" },
      { tex: "k", key: "darkroom_k" },
      { tex: String.raw`F_{\chi^2}`, key: "darkroom_F" },
      { tex: String.raw`\lambda`, key: "darkroom_lambda" },
    ],
  },
  double_size: {
    tex: String.raw`\frac{H_1}{H_2} = \frac{a_2^2}{a_1^2} = 4, \qquad a_2 = 2\,a_1`,
    symbols: [
      { tex: "H_1, H_2", key: "darkroom_H", unit: "1/µm²" },
      { tex: "a_1, a_2", key: "darkroom_a", unit: "µm" },
    ],
  },
  stray: {
    tex: String.raw`P = e^{-\lambda}\left(\frac{\lambda^4}{4!} + \frac{\lambda^5}{5!} + \dots\right), \quad \lambda = 0.1`,
    symbols: [
      { tex: "P", key: "darkroom_P" },
      { tex: String.raw`\lambda`, key: "darkroom_lambda" },
    ],
  },
  gain: {
    tex: String.raw`V = \frac{\varrho\,a^3 N_A}{4\,M}, \qquad a = 1\ \text{µm}`,
    symbols: [
      { tex: "V", key: "darkroom_V" },
      { tex: String.raw`\varrho`, key: "darkroom_rho", unit: "g/cm³" },
      { tex: "a", key: "darkroom_a", unit: "µm" },
      { tex: "N_A", key: "darkroom_NA", unit: "1/mol" },
      { tex: "M", key: "darkroom_M", unit: "g/mol" },
    ],
  },
  blackest: {
    tex: String.raw`T = e^{-c}, \qquad D = -\log_{10} T = \frac{c}{\ln 10}, \qquad c = 3`,
    symbols: [
      { tex: "T", key: "darkroom_T" },
      { tex: "D", key: "darkroom_D" },
      { tex: "c", key: "darkroom_c" },
    ],
  },
});
