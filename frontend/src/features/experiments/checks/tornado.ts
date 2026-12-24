import { exhibitChecks } from "../check-types";
import cases from "./tornado.json";
import { G } from "./symbols";

export const CHECKS = exhibitChecks(cases, {
  heskestad: {
    tex: String.raw`L = -1.02\,D + 0.235\,Q^{2/5}, \qquad D = \sqrt{4A/\pi}`,
    symbols: [
      { tex: "L", key: "tornado_L", unit: "m" },
      { tex: "Q", key: "tornado_Q", unit: "kW" },
      { tex: "D", key: "tornado_D", unit: "m" },
      { tex: "A", key: "tornado_A", unit: "m²" },
    ],
  },
  rankine: {
    tex: String.raw`v(r) = \frac{\Gamma}{2\pi}\begin{cases} r/a^2 & r \le a \\ 1/r & r > a \end{cases}, \qquad \Gamma = 2\pi R\,u\,\tan\alpha`,
    symbols: [
      { tex: "v", key: "tornado_v", unit: "m/s" },
      { tex: "r", key: "tornado_r", unit: "m" },
      { tex: "a", key: "tornado_a", unit: "m" },
      { tex: String.raw`\Gamma`, key: "tornado_Gamma", unit: "m²/s" },
      { tex: "R", key: "tornado_R", unit: "m" },
      { tex: "u", key: "tornado_u", unit: "m/s" },
      { tex: String.raw`\alpha`, key: "tornado_alpha", unit: "°" },
    ],
  },
  hartl: {
    tex: String.raw`\begin{gathered} \Gamma^* = 6.6\,x^{-0.65}, \qquad H^* = 8.7\,x^{-0.32} \;\Rightarrow\; H^* \approx 3.4\,\sqrt{\Gamma^*} \\ H^* = \frac{H}{D}, \qquad \Gamma^* = \frac{\Gamma}{D\sqrt{g D}} \end{gathered}`,
    symbols: [
      { tex: "H^*", key: "tornado_Hstar" },
      { tex: String.raw`\Gamma^*`, key: "tornado_Gstar" },
      { tex: "x", key: "tornado_x" },
      { tex: "H", key: "tornado_H", unit: "m" },
      { tex: "D", key: "tornado_D", unit: "m" },
      { tex: String.raw`\Gamma`, key: "tornado_Gamma", unit: "m²/s" },
      G,
    ],
  },
  rayleigh: {
    tex: String.raw`\Phi = \frac{1}{r^3}\frac{d}{dr}(r\,v)^2 \ge 0, \qquad \Phi = 4\Omega^2 \ (r \le a), \qquad \Omega = \frac{\Gamma}{2\pi a^2}`,
    symbols: [
      { tex: String.raw`\Phi`, key: "tornado_Phi", unit: "1/s²" },
      { tex: "r", key: "tornado_r", unit: "m" },
      { tex: "v", key: "tornado_v", unit: "m/s" },
      { tex: String.raw`\Omega`, key: "tornado_Omega", unit: "1/s" },
      { tex: "a", key: "tornado_a", unit: "m" },
      { tex: String.raw`\Gamma`, key: "tornado_Gamma", unit: "m²/s" },
    ],
  },
  ratio: {
    tex: String.raw`\frac{H}{L} = \frac{3.4\,D\,\sqrt{\Gamma^*}}{0.235\,Q^{2/5} - 1.02\,D}`,
    symbols: [
      { tex: "H", key: "tornado_H", unit: "m" },
      { tex: "L", key: "tornado_L", unit: "m" },
      { tex: "D", key: "tornado_D", unit: "m" },
      { tex: String.raw`\Gamma^*`, key: "tornado_Gstar" },
      { tex: "Q", key: "tornado_Q", unit: "kW" },
    ],
  },
});
