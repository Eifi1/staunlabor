import { exhibitChecks } from "../check-types";
import cases from "./melting.json";

const T = { tex: "T", key: "melting_T", unit: "K" };
const K = { tex: "k", key: "melting_k", unit: "J/K" };
const EPS = { tex: String.raw`\varepsilon`, key: "melting_eps", unit: "J" };

export const CHECKS = exhibitChecks(cases, {
  spacing: {
    tex: String.raw`\begin{gathered} r_{\min} = 2^{1/6}\,\sigma \\ \sigma = 0.34\ \text{nm} \end{gathered}`,
    symbols: [
      { tex: String.raw`r_{\min}`, key: "melting_rmin", unit: "nm" },
      { tex: String.raw`\sigma`, key: "melting_sigma", unit: "nm" },
    ],
  },
  melts: {
    tex: String.raw`\begin{gathered} T = 0.40815\,\frac{\varepsilon}{k} \\ \frac{\varepsilon}{k} = 120\ \text{K} \end{gathered}`,
    symbols: [T, EPS, K],
  },
  layer: { tex: String.raw`T = 49.7\ \text{K}`, symbols: [T] },
  half: {
    tex: String.raw`\begin{gathered} T = \tfrac{1}{2}\,T_0 \\ T_0 = 20\ \text{K} \end{gathered}`,
    symbols: [T, { tex: "T_0", key: "melting_T0", unit: "K" }],
  },
  tremble: {
    tex: String.raw`\begin{gathered} \frac{\delta}{a} = \frac{1}{a}\sqrt{\frac{2kT}{3c}} \\ c = V''(a), \quad T = 10\ \text{K} \end{gathered}`,
    symbols: [
      { tex: String.raw`\delta`, key: "melting_delta", unit: "m" },
      { tex: "a", key: "melting_a", unit: "m" },
      { tex: "c", key: "melting_c", unit: "N/m" },
      { tex: "V", key: "melting_V", unit: "J" },
      K,
      T,
    ],
  },
  stored: {
    tex: String.raw`\begin{gathered} U = Q - R\,(T - T_1) \\ Q = 1.36\ \text{kJ/mol} \end{gathered}`,
    symbols: [
      { tex: "U", key: "melting_U", unit: "kJ/mol" },
      { tex: "Q", key: "melting_Q", unit: "kJ/mol" },
      { tex: "R", key: "melting_R", unit: "J/(mol·K)" },
      T,
      { tex: "T_1", key: "melting_T1", unit: "K" },
    ],
  },
});
