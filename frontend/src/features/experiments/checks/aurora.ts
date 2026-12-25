import { exhibitChecks } from "../check-types";
import cases from "./aurora.json";

export const CHECKS = exhibitChecks(cases, {
  green_wait: {
    tex: String.raw`\tau = \frac{1}{A}, \qquad A = 1.336\ \text{s}^{-1}`,
    symbols: [
      { tex: String.raw`\tau`, key: "aurora_tau", unit: "s" },
      { tex: "A", key: "aurora_A", unit: "1/s" },
    ],
  },
  red_wait: {
    tex: String.raw`\begin{aligned} \tau &= \frac{1}{A} \\ A &= (5.63 + 0.0211 + 1.82 \\ &\quad + 0.00339 + 0.00086) \\ &\quad \cdot 10^{-3}\ \text{s}^{-1} \end{aligned}`,
    symbols: [
      { tex: String.raw`\tau`, key: "aurora_tau", unit: "s" },
      { tex: "A", key: "aurora_A", unit: "1/s" },
    ],
  },
  green_hit: {
    tex: String.raw`\begin{aligned} t &= \frac{1}{k_\mathrm{O}\,n_\mathrm{O} + k_\mathrm{O_2}\,n_\mathrm{O_2}} \\ k_\mathrm{O} &= 2\cdot10^{-14} \\ k_\mathrm{O_2} &= 4\cdot10^{-12}\,e^{-865/T} \end{aligned}`,
    symbols: [
      { tex: "t", key: "aurora_t", unit: "s" },
      { tex: "k", key: "aurora_k", unit: "cm³/s" },
      { tex: "n", key: "aurora_n", unit: "1/cm³" },
      { tex: "T", key: "aurora_T", unit: "K" },
    ],
  },
  red_hit: {
    tex: String.raw`\begin{aligned} \frac{1}{t} &= k_1 n_\mathrm{N_2} + k_2 n_\mathrm{O_2} + k_3 n_\mathrm{O} \\ k_1 &= 2\cdot10^{-11}\,e^{107.8/T} \\ k_2 &= 2.9\cdot10^{-11}\,e^{67.5/T} \\ k_3 &= (3.73 + 0.11965\sqrt{T} \\ &\ \ - 6.5898\cdot10^{-4}\,T)\cdot10^{-12} \end{aligned}`,
    symbols: [
      { tex: "t", key: "aurora_t", unit: "s" },
      { tex: "k", key: "aurora_k", unit: "cm³/s" },
      { tex: "n", key: "aurora_n", unit: "1/cm³" },
      { tex: "T", key: "aurora_T", unit: "K" },
    ],
  },
  warm: {
    tex: String.raw`\begin{aligned} T &= T_\infty - (T_\infty - T_{10})\,e^{-\lambda\xi} \\ \xi &= (Z - 120)\,\frac{r_0 + 120}{r_0 + Z} \end{aligned}`,
    symbols: [
      { tex: "T", key: "aurora_T", unit: "K" },
      { tex: String.raw`T_\infty`, key: "aurora_Tinf", unit: "K" },
      { tex: String.raw`T_{10}`, key: "aurora_T10", unit: "K" },
      { tex: String.raw`\lambda`, key: "aurora_lambda", unit: "1/km" },
      { tex: String.raw`\xi`, key: "aurora_xi", unit: "km" },
      { tex: "Z", key: "aurora_Z", unit: "km" },
      { tex: "r_0", key: "aurora_r0", unit: "km" },
    ],
  },
  pairs: {
    tex: String.raw`\begin{aligned} N &= \frac{E}{\varepsilon} \\ E &= 1000\ \text{eV}, \quad \varepsilon = 35\ \text{eV} \end{aligned}`,
    symbols: [
      { tex: "N", key: "aurora_N" },
      { tex: "E", key: "aurora_E", unit: "eV" },
      { tex: String.raw`\varepsilon`, key: "aurora_eps", unit: "eV" },
    ],
  },
});
