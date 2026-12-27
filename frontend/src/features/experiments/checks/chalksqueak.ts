import { exhibitChecks } from "../check-types";
import cases from "./chalksqueak.json";

const TONE = { tex: "f", key: "chalksqueak_f", unit: "Hz" };
const FREE = { tex: "L", key: "chalksqueak_L", unit: "m" };
const DROP = { tex: String.raw`\Delta F`, key: "chalksqueak_dF", unit: "N" };
const SPRING = { tex: "k", key: "chalksqueak_k", unit: "N/m" };
const MASS = { tex: "m", key: "chalksqueak_m", unit: "kg" };
const SPEED = { tex: "v", key: "chalksqueak_v", unit: "m/s" };
const STICKS = { tex: "t_1", key: "chalksqueak_t1", unit: "s" };
const SLIPS = { tex: "t_2", key: "chalksqueak_t2", unit: "s" };

export const CHECKS = exhibitChecks(cases, {
  recorded: {
    tex: String.raw`f \approx 2\ \text{kHz}`,
    symbols: [TONE],
  },
  own: {
    tex: String.raw`f_0 = \frac{3.5160}{2\pi L^2}\sqrt{\frac{E I}{\lambda}}`,
    symbols: [
      { tex: "f_0", key: "chalksqueak_f0", unit: "Hz" },
      FREE,
      { tex: "E", key: "chalksqueak_E", unit: "Pa" },
      { tex: "I", key: "chalksqueak_I", unit: "m⁴" },
      { tex: String.raw`\lambda`, key: "chalksqueak_lambda", unit: "kg/m" },
    ],
  },
  limit: {
    tex: String.raw`\begin{gathered} v_c = \frac{\Delta F}{\sqrt{2\pi\,\gamma\sqrt{k\,m}}} \\[4pt] \gamma = 2\zeta\sqrt{k\,m} \end{gathered}`,
    symbols: [
      { tex: "v_c", key: "chalksqueak_vc", unit: "m/s" },
      DROP,
      { tex: String.raw`\gamma`, key: "chalksqueak_gamma", unit: "kg/s" },
      { tex: String.raw`\zeta`, key: "chalksqueak_zeta" },
      SPRING,
      MASS,
    ],
  },
  slow: {
    tex: String.raw`\begin{gathered} f = \frac{1}{t_1 + t_2}, \quad t_1 = \frac{2\,\Delta F}{k\,v} \\[4pt] t_2 = 2\,\sqrt{\frac{m}{k}}\,\Big(\pi \\ {} - \arctan\frac{\Delta F}{v\sqrt{k\,m}}\Big) \end{gathered}`,
    symbols: [TONE, STICKS, SLIPS, DROP, SPEED, SPRING, MASS],
  },
  line: {
    tex: "n = 1",
    symbols: [{ tex: "n", key: "chalksqueak_n" }],
  },
  wedge: {
    tex: String.raw`\alpha_w = 90^\circ - \arctan\mu_s`,
    symbols: [
      { tex: String.raw`\alpha_w`, key: "chalksqueak_alphaw", unit: "°" },
      { tex: String.raw`\mu_s`, key: "chalksqueak_mus" },
    ],
  },
});
