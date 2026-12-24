import { exhibitChecks } from "../check-types";
import cases from "./pipes.json";

export const CHECKS = exhibitChecks(cases, {
  tone: {
    tex: String.raw`\begin{gathered} f = \frac{v}{2L'}, \quad L' = l + M + 0.6133\,r, \\ M = \frac{0.6\,d^2}{\sqrt{w\,h}}, \quad v = 343.2\ \text{m/s} \end{gathered}`,
    symbols: [
      { tex: "f", key: "pipes_f", unit: "Hz" },
      { tex: "v", key: "pipes_v", unit: "m/s" },
      { tex: "L'", key: "pipes_L", unit: "m" },
      { tex: "l", key: "pipes_l", unit: "m" },
      { tex: "M", key: "pipes_M", unit: "m" },
      { tex: "r", key: "pipes_r", unit: "m" },
      { tex: "d", key: "pipes_d", unit: "m" },
      { tex: "w", key: "pipes_w", unit: "m" },
      { tex: "h", key: "pipes_h", unit: "m" },
    ],
  },
  stopped: {
    tex: String.raw`f = \frac{v}{4L'}, \quad L' = l + M, \quad v = 343.2\ \text{m/s}`,
    symbols: [
      { tex: "f", key: "pipes_f", unit: "Hz" },
      { tex: "v", key: "pipes_v", unit: "m/s" },
      { tex: "L'", key: "pipes_L", unit: "m" },
      { tex: "l", key: "pipes_l", unit: "m" },
      { tex: "M", key: "pipes_M", unit: "m" },
    ],
  },
  twelfth: {
    tex: String.raw`\begin{gathered} f_n = n\,\frac{v}{4L'}, \quad n = 1, 3, 5, \ldots \\ \frac{f_3}{f_1} = 3 \end{gathered}`,
    symbols: [
      { tex: "f_n", key: "pipes_fn", unit: "Hz" },
      { tex: "n", key: "pipes_n" },
      { tex: "v", key: "pipes_v", unit: "m/s" },
      { tex: "L'", key: "pipes_L", unit: "m" },
    ],
  },
  jet: {
    tex: String.raw`\begin{gathered} U = \sqrt{\frac{2p}{\rho}}, \quad p = 980.665\ \text{Pa}, \quad \rho = 1.2041\ \text{kg/m}^3 \\ U \approx 13\,\sqrt{p_{\text{cm}}}\ \text{m/s} \end{gathered}`,
    symbols: [
      { tex: "U", key: "pipes_U", unit: "m/s" },
      { tex: "p", key: "pipes_p", unit: "Pa" },
      { tex: String.raw`\rho`, key: "pipes_rho", unit: "kg/m³" },
      { tex: String.raw`p_{\text{cm}}`, key: "pipes_pcm", unit: "cm" },
    ],
  },
  jump: {
    tex: String.raw`\begin{gathered} h = \frac{U/2}{4 f_1} \;\Rightarrow\; U = 8\,h\,f_1, \\ p = \frac{\rho\,U^2}{2} \end{gathered}`,
    symbols: [
      { tex: "h", key: "pipes_h", unit: "m" },
      { tex: "U", key: "pipes_U", unit: "m/s" },
      { tex: "f_1", key: "pipes_f1", unit: "Hz" },
      { tex: "p", key: "pipes_p", unit: "Pa" },
      { tex: String.raw`\rho`, key: "pipes_rho", unit: "kg/m³" },
    ],
  },
  range: {
    tex: String.raw`\frac{p^{\text{to}}}{p^{\text{from}}} = \left(\frac{3/4}{1/4}\right)^2 = 9`,
    symbols: [{ tex: String.raw`p^{\text{to}} / p^{\text{from}}`, key: "pipes_ratio" }],
  },
});
