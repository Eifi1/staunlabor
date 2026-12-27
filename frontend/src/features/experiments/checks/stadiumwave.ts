import { exhibitChecks } from "../check-types";
import cases from "./stadiumwave.json";

const SPEED = { tex: "v", key: "stadiumwave_v", unit: "1/s" };
const LAP = { tex: "T", key: "stadiumwave_T", unit: "s" };

export const CHECKS = exhibitChecks(cases, {
  pace: {
    tex: String.raw`v = \frac{12\ \text{m/s}}{0.6\ \text{m}} = 20\ \text{s}^{-1}`,
    symbols: [SPEED],
  },
  width: {
    tex: String.raw`b \approx 15`,
    symbols: [{ tex: "b", key: "stadiumwave_b" }],
  },
  even: {
    tex: String.raw`\begin{gathered} v = \frac{k}{\tau} \\[4pt] S(3) = 0.237 > 0.23 > S(4) \\[4pt] k = 3, \quad \tau = 0.2\ \text{s} \end{gathered}`,
    symbols: [
      SPEED,
      { tex: "k", key: "stadiumwave_k" },
      { tex: String.raw`\tau`, key: "stadiumwave_tau", unit: "s" },
      { tex: "S(k)", key: "stadiumwave_S" },
    ],
  },
  again: {
    tex: String.raw`T = \frac{U}{v} = \frac{400}{20\ \text{s}^{-1}}`,
    symbols: [LAP, { tex: "U", key: "stadiumwave_U" }, SPEED],
  },
  stopped: {
    tex: String.raw`\begin{gathered} T_{\text{rest}} = 30\ \text{s} > T = 20\ \text{s} \\ \Rightarrow\; n = 0 \end{gathered}`,
    symbols: [
      { tex: String.raw`T_{\text{rest}}`, key: "stadiumwave_Trest", unit: "s" },
      LAP,
      { tex: "n", key: "stadiumwave_n" },
    ],
  },
  meeting: {
    tex: String.raw`m = 1`,
    symbols: [{ tex: "m", key: "stadiumwave_m" }],
  },
});
