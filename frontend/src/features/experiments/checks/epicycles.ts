import { exhibitChecks } from "../check-types";
import cases from "./epicycles.json";

export const CHECKS = exhibitChecks(cases, {
  first: {
    tex: String.raw`r_1 = \frac{8}{\pi^2}`,
    symbols: [{ tex: "r_1", key: "epicycles_r1" }],
  },
  turns: {
    tex: String.raw`\begin{gathered} x \propto \textstyle\sum \frac{\cos n\alpha}{n^2} \\ y \propto \textstyle\sum \pm\frac{\sin n\alpha}{n^2} \\ n = 1, 3, 5, \dots \end{gathered}`,
    symbols: [
      { tex: String.raw`x,\ y`, key: "epicycles_xy" },
      { tex: "n", key: "epicycles_n" },
      { tex: String.raw`\alpha`, key: "epicycles_alpha", unit: "rad" },
    ],
  },
  corner: {
    tex: String.raw`\begin{gathered} f_5 = 1 - \frac{8}{\pi^2}\Big(1 + \frac19 + \frac1{25} \\ {} + \frac1{49} + \frac1{81}\Big) \end{gathered}`,
    symbols: [{ tex: "f_5", key: "epicycles_f5" }],
  },
  needed: {
    tex: String.raw`1 - \frac{8}{\pi^2}\sum_{j=1}^{k}\frac{1}{(2j-1)^2} \le \frac{1}{100}`,
    symbols: [
      { tex: "k", key: "epicycles_k" },
      { tex: "j", key: "epicycles_j" },
    ],
  },
  mean: {
    tex: String.raw`q_1 = \sqrt{\frac23 - \left(\frac{8}{\pi^2}\right)^2}`,
    symbols: [{ tex: "q_1", key: "epicycles_q1" }],
  },
  star: {
    tex: String.raw`r = \left|\int_0^1 z(t)\,e^{4\cdot 2\pi i t}\,\mathrm{d}t\right|`,
    symbols: [
      { tex: "r", key: "epicycles_r" },
      { tex: "z", key: "epicycles_z" },
      { tex: "t", key: "epicycles_t" },
      { tex: "i", key: "epicycles_i" },
    ],
  },
});
