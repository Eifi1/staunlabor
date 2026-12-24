import { exhibitChecks } from "../check-types";
import cases from "./moth.json";

export const CHECKS = exhibitChecks(cases, {
  year: {
    tex: String.raw`\begin{gathered} q_1 = \frac{(1 + s)\,q_0}{1 + s\,q_0\,(2 - q_0)}, \\ D_1 = 1 - (1 - q_1)^2 \end{gathered}`,
    symbols: [
      { tex: "q_0", key: "moth_q0" },
      { tex: "q_1", key: "moth_q1" },
      { tex: "s", key: "moth_s" },
      { tex: "D_1", key: "moth_D1" },
    ],
  },
  fifty: {
    tex: String.raw`D_n \ge 0.99`,
    symbols: [
      { tex: "D_n", key: "moth_Dn" },
      { tex: "n", key: "moth_n" },
    ],
  },
  hidden: {
    tex: String.raw`h = \frac{2\,p}{1 + p}, \quad p = \sqrt{1 - 0.942}`,
    symbols: [
      { tex: "h", key: "moth_h" },
      { tex: "p", key: "moth_p" },
    ],
  },
  floor: {
    tex: String.raw`p_\mathrm{R}^2 = \frac{m\,w}{w - 1} = \frac{0.03 \cdot 1.5}{0.5}`,
    symbols: [
      { tex: String.raw`p_\mathrm{R}^2`, key: "moth_pR" },
      { tex: "m", key: "moth_m" },
      { tex: "w", key: "moth_w" },
    ],
  },
  half: {
    tex: String.raw`Z = \frac{189 + 271}{189 + 271 + 144 + 256}`,
    symbols: [{ tex: "Z", key: "moth_Z" }],
  },
  quarter: {
    tex: String.raw`Z = 25.8\,\%`,
    symbols: [{ tex: "Z", key: "moth_Z" }],
  },
});
