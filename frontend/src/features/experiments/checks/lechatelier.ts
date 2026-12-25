import { exhibitChecks } from "../check-types";
import cases from "./lechatelier.json";

export const CHECKS = exhibitChecks(cases, {
  nist: {
    tex: String.raw`\begin{aligned} K &= p^\circ \cdot 10^{\,2L_1 - L_2} \\ &= 10^{\,2\cdot(-8.980) + 17.132}\ \text{bar} \end{aligned}`,
    symbols: [
      { tex: "K", key: "lechatelier_K", unit: "bar" },
      { tex: "L_1, L_2", key: "lechatelier_logs" },
      { tex: String.raw`p^\circ`, key: "lechatelier_p0", unit: "bar" },
    ],
  },
  hot: {
    tex: String.raw`\begin{aligned} K &= p^\circ \cdot 10^{\,2L_1 - L_2} \\ &= 10^{\,2\cdot(-8.125) + 16.902}\ \text{bar} \end{aligned}`,
    symbols: [
      { tex: "K", key: "lechatelier_K", unit: "bar" },
      { tex: "L_1, L_2", key: "lechatelier_logs" },
      { tex: String.raw`p^\circ`, key: "lechatelier_p0", unit: "bar" },
    ],
  },
  textbook: {
    tex: String.raw`K = \frac{1}{K'} = \frac{1}{0.0694\ \text{kPa}^{-1}}`,
    symbols: [
      { tex: "K", key: "lechatelier_K", unit: "bar" },
      { tex: "K'", key: "lechatelier_back", unit: "1/kPa" },
    ],
  },
  settled: {
    tex: String.raw`\begin{aligned} p^2 &= K\,(0.2\ \text{bar} - p) \\ q + \frac{2q^2}{K} &= 2a, \quad \frac{q}{p} = 1.52 \end{aligned}`,
    symbols: [
      { tex: "p", key: "lechatelier_p", unit: "bar" },
      { tex: "q", key: "lechatelier_q", unit: "bar" },
      { tex: "a", key: "lechatelier_a", unit: "bar" },
      { tex: "K", key: "lechatelier_K", unit: "bar" },
    ],
  },
  green: {
    tex: String.raw`\frac{I}{I_0} = e^{-\sigma\,n\,\ell}, \qquad \ell = 3\ \text{cm}`,
    symbols: [
      { tex: "I/I_0", key: "lechatelier_share" },
      { tex: String.raw`\sigma`, key: "lechatelier_sigma", unit: "cm²" },
      { tex: "n", key: "lechatelier_n", unit: "1/cm³" },
      { tex: String.raw`\ell`, key: "lechatelier_l", unit: "cm" },
    ],
  },
  soon: {
    tex: String.raw`\begin{aligned} \tau &= \frac{1}{4\,k\,n + k\,K_n} \\ k &= \frac{k_0 M}{1 + k_0 M/k_\infty} \end{aligned}`,
    symbols: [
      { tex: String.raw`\tau`, key: "lechatelier_tau", unit: "s" },
      { tex: "k", key: "lechatelier_k", unit: "cm³/s" },
      { tex: String.raw`k_0, k_\infty`, key: "lechatelier_limits", unit: "cm⁶/s, cm³/s" },
      { tex: "M", key: "lechatelier_M", unit: "1/cm³" },
      { tex: "n", key: "lechatelier_n", unit: "1/cm³" },
      { tex: "K_n", key: "lechatelier_Kn", unit: "1/cm³" },
    ],
  },
});
