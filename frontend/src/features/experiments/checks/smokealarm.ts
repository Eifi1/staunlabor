import { exhibitChecks } from "../check-types";
import cases from "./smokealarm.json";

const N = { tex: "N", key: "smokealarm_N", unit: "1/cm³" };
const D = { tex: "D", key: "smokealarm_D", unit: "cm" };

export const CHECKS = exhibitChecks(cases, {
  current: {
    tex: String.raw`\begin{gathered} \frac{I_0 - I}{I_0} = \frac{N D}{2\eta} + 1 \\ \qquad - \sqrt{\left(\frac{N D}{2\eta}\right)^2 + 1} \\[4pt] N D = \eta \end{gathered}`,
    symbols: [
      { tex: "I", key: "smokealarm_I", unit: "A" },
      { tex: "I_0", key: "smokealarm_I0", unit: "A" },
      N,
      D,
      { tex: String.raw`\eta`, key: "smokealarm_eta", unit: "1/cm²" },
    ],
  },
  size: {
    tex: String.raw`\begin{gathered} R \propto D^{k} \\ k_1 = 1.1, \quad k_2 = 0.81 \end{gathered}`,
    symbols: [{ tex: "R", key: "smokealarm_R" }, D, { tex: "k_1, k_2", key: "smokealarm_k" }],
  },
  sample: {
    tex: String.raw`\begin{gathered} \frac{S_{11}(18^\circ)}{S_{11}(0^\circ)} = 0.35688 \\[4pt] n = 1.55, \quad \frac{\pi D}{\lambda} = 5.213 \end{gathered}`,
    symbols: [
      { tex: "S_{11}", key: "smokealarm_S11" },
      { tex: "n", key: "smokealarm_n" },
      D,
      { tex: String.raw`\lambda`, key: "smokealarm_lambda", unit: "cm" },
    ],
  },
  blind: {
    tex: String.raw`\begin{gathered} \frac{S}{S_{\text{A}}} \approx 0 \\[4pt] D = 0.1\ \mu\text{m} \\ N = 3 \cdot 10^6\ \text{cm}^{-3} \end{gathered}`,
    symbols: [{ tex: "S", key: "smokealarm_S" }, { tex: String.raw`S_{\text{A}}`, key: "smokealarm_SA" }, D, N],
  },
  sixth: {
    tex: String.raw`\begin{gathered} S \propto N D^6, \quad N \propto \frac{m}{D^3} \\[4pt] \Rightarrow\ m \propto \frac{1}{D^3} \end{gathered}`,
    symbols: [{ tex: "S", key: "smokealarm_S" }, N, D, { tex: "m", key: "smokealarm_m", unit: "g/cm³" }],
  },
  foot: {
    tex: String.raw`\begin{gathered} 1 - 10^{-0.029\,L} \\ L = 0.3048\ \text{m} \end{gathered}`,
    symbols: [{ tex: "L", key: "smokealarm_L", unit: "m" }],
  },
});
