import { exhibitChecks } from "../check-types";
import cases from "./clarinet.json";

export const CHECKS = exhibitChecks(cases, {
  lowest: {
    tex: String.raw`f_1 = \frac{c}{4L}`,
    symbols: [
      { tex: "f_1", key: "clarinet_f1", unit: "Hz" },
      { tex: "c", key: "clarinet_c", unit: "m/s" },
      { tex: "L", key: "clarinet_L", unit: "m" },
    ],
  },
  half: {
    tex: String.raw`f_1 = \frac{c}{4L} = \frac{c}{2L_\mathrm{F}}`,
    symbols: [
      { tex: "f_1", key: "clarinet_f1", unit: "Hz" },
      { tex: "c", key: "clarinet_c", unit: "m/s" },
      { tex: "L", key: "clarinet_L", unit: "m" },
      { tex: String.raw`L_\mathrm{F}`, key: "clarinet_LF", unit: "m" },
    ],
  },
  twelfth: {
    tex: String.raw`f_2 = \frac{3c}{4L}`,
    symbols: [
      { tex: "f_2", key: "clarinet_f2", unit: "Hz" },
      { tex: "c", key: "clarinet_c", unit: "m/s" },
      { tex: "L", key: "clarinet_L", unit: "m" },
    ],
  },
  least: {
    tex: String.raw`\begin{gathered} \gamma_0 = \tfrac{1}{9}\left(s + \sqrt{3 + s^2}\right)^2 \\ s = \frac{\tanh(\alpha L)}{\zeta} \end{gathered}`,
    symbols: [
      { tex: String.raw`\gamma_0`, key: "clarinet_gamma0" },
      { tex: "s", key: "clarinet_s" },
      { tex: String.raw`\alpha`, key: "clarinet_alpha", unit: "1/m" },
      { tex: "L", key: "clarinet_L", unit: "m" },
      { tex: String.raw`\zeta`, key: "clarinet_zeta" },
    ],
  },
  swing: {
    tex: String.raw`D = \gamma + \gamma\,\frac{1 - \beta}{\beta} = 2\gamma`,
    symbols: [
      { tex: "D", key: "clarinet_D" },
      { tex: String.raw`\gamma`, key: "clarinet_gamma" },
      { tex: String.raw`\beta`, key: "clarinet_beta" },
    ],
  },
  third: {
    tex: String.raw`\frac{a_3}{a_1} = \frac{1}{3}`,
    symbols: [
      { tex: "a_3", key: "clarinet_a3" },
      { tex: "a_1", key: "clarinet_a1" },
    ],
  },
});
