import { exhibitChecks } from "../check-types";
import cases from "./oklo.json";

const K = { tex: "k", key: "oklo_k" };
const X = { tex: "x", key: "oklo_x" };
const F = { tex: "f", key: "oklo_f" };
const REST = { tex: "A", key: "oklo_A", unit: "b" };
const POISON = { tex: String.raw`\beta`, key: "oklo_beta", unit: "b" };
const MIXTURE = String.raw`k &= 2.47\,e^{-0.7031\,f^{-0.58}} \\ &\quad \cdot \frac{580\,x}{A + 0.33\,f} \\ A &= 690\,x + 2.7\,(1 - x) \\ &\quad + \beta`;

export const CHECKS = exhibitChecks(cases, {
  today: {
    tex: String.raw`\begin{gathered} k = 0.838 \\ f = 2 \cdot 2.43, \quad x = 0.711\ \% \end{gathered}`,
    symbols: [K, F, X],
  },
  ancient: {
    tex: String.raw`\begin{gathered} k \approx 1.3 \\ f = 2 \cdot 2.4, \quad x = 3.7\ \% \end{gathered}`,
    symbols: [K, F, X],
  },
  share: {
    tex: String.raw`\begin{aligned} x &= \frac{N_5}{N_5 + N_8} \\ N_5 &= 0.7202 \cdot 2^{\,T/704\ \text{Ma}} \\ N_8 &= 99.2744 \cdot 2^{\,T/4463\ \text{Ma}} \end{aligned}`,
    symbols: [
      X,
      { tex: "N_5", key: "oklo_N5" },
      { tex: "N_8", key: "oklo_N8" },
      { tex: "T", key: "oklo_T", unit: "Ma" },
    ],
  },
  start: {
    tex: String.raw`\begin{aligned} ${MIXTURE} \end{aligned}`,
    symbols: [K, F, X, REST, POISON],
  },
  least: {
    tex: String.raw`f_\mathrm{m} = \left(\frac{0.7031}{\ln\dfrac{2.47 \cdot 580\,x}{A + 0.33\,f_\mathrm{m}}}\right)^{1/0.58}`,
    symbols: [{ tex: String.raw`f_\mathrm{m}`, key: "oklo_fm" }, X, REST],
  },
  latest: {
    tex: String.raw`\begin{aligned} T &= \frac{1}{\lambda_{235} - \lambda_{238}}\,\ln\frac{137.88\,x}{1 - x} \\ A &= \frac{0.33\,f^{1.58}}{0.7031 \cdot 0.58} - 0.33\,f \\ k &= 1 \end{aligned}`,
    symbols: [
      { tex: "T", key: "oklo_T", unit: "Ma" },
      { tex: String.raw`\lambda_{235}, \lambda_{238}`, key: "oklo_lambda", unit: "1/Ma" },
      X,
      REST,
      F,
      K,
    ],
  },
});
