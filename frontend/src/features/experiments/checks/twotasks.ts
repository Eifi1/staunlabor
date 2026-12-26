import { exhibitChecks } from "../check-types";
import cases from "./twotasks.json";

export const CHECKS = exhibitChecks(cases, {
  mixing: {
    tex: String.raw`\begin{aligned} K_M &= m_{\text{g}} - m_{\text{a}} \\ &= 800\ \text{ms} - 733\ \text{ms} \end{aligned}`,
    symbols: [
      { tex: "K_M", key: "twotasks_KM", unit: "ms" },
      { tex: String.raw`m_{\text{g}}`, key: "twotasks_mg", unit: "ms" },
      { tex: String.raw`m_{\text{a}}`, key: "twotasks_ma", unit: "ms" },
    ],
  },
  change: {
    tex: String.raw`T_2(U) - T_2(0) = U = 81\ \text{ms}`,
    symbols: [
      { tex: "T_2", key: "twotasks_T2", unit: "ms" },
      { tex: "U", key: "twotasks_U", unit: "ms" },
    ],
  },
  slope: {
    tex: String.raw`\begin{aligned} &T_2(V_1) - T_2(V_2) \\ &= V_2 - V_1 \\ &= 300\ \text{ms} - 100\ \text{ms} \end{aligned}`,
    symbols: [
      { tex: "T_2", key: "twotasks_T2", unit: "ms" },
      { tex: "V_1", key: "twotasks_V1", unit: "ms" },
      { tex: "V_2", key: "twotasks_V2", unit: "ms" },
    ],
  },
  second: {
    tex: String.raw`\begin{aligned} T_2 &= S + E + U + E + D \\ &= (200 + 300 + 80 \\ &\quad + 300 + 200)\ \text{ms} \end{aligned}`,
    symbols: [
      { tex: "T_2", key: "twotasks_T2", unit: "ms" },
      { tex: "S", key: "twotasks_S", unit: "ms" },
      { tex: "E", key: "twotasks_E", unit: "ms" },
      { tex: "U", key: "twotasks_U", unit: "ms" },
      { tex: "D", key: "twotasks_D", unit: "ms" },
    ],
  },
  free: {
    tex: String.raw`\begin{aligned} V_0 &= E + U \\ &= 300\ \text{ms} + 80\ \text{ms} \end{aligned}`,
    symbols: [
      { tex: "V_0", key: "twotasks_V0", unit: "ms" },
      { tex: "E", key: "twotasks_E", unit: "ms" },
      { tex: "U", key: "twotasks_U", unit: "ms" },
    ],
  },
  runs: {
    tex: String.raw`q = \frac{n_{\text{n}}}{n} = \frac{16}{32}`,
    symbols: [
      { tex: "q", key: "twotasks_q", unit: "%" },
      { tex: String.raw`n_{\text{n}}`, key: "twotasks_nn" },
      { tex: "n", key: "twotasks_n" },
    ],
  },
});
