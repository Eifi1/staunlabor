import { exhibitChecks } from "../check-types";
import cases from "./aluminium.json";

const F = { tex: "F", key: "aluminium_F", unit: "C/mol" };
const M = { tex: "M", key: "aluminium_M", unit: "g/mol" };
const ETA = { tex: String.raw`\eta`, key: "aluminium_eta" };
const VOLTS = { tex: "U", key: "aluminium_U", unit: "V" };

export const CHECKS = exhibitChecks(cases, {
  charge: {
    tex: String.raw`q = \frac{3\,F}{M} = 2980\ \mathrm{Ah/kg}`,
    symbols: [{ tex: "q", key: "aluminium_q", unit: "Ah/kg" }, F, M],
  },
  modern: {
    tex: String.raw`\begin{gathered} w = \frac{3\,F\,U}{\eta\,M} \\[4pt] U = 4.60\ \mathrm{V}, \quad \eta = 0.95 \end{gathered}`,
    symbols: [{ tex: "w", key: "aluminium_w", unit: "kWh/kg" }, F, VOLTS, ETA, M],
  },
  closer: {
    tex: String.raw`\begin{gathered} U = 2.85\ \mathrm{V} + 1.75\ \mathrm{V} \cdot \frac{d}{4.5\ \mathrm{cm}} \\[4pt] d = 3.5\ \mathrm{cm} \end{gathered}`,
    symbols: [VOLTS, { tex: "d", key: "aluminium_d", unit: "cm" }],
  },
  day: {
    tex: String.raw`\begin{gathered} m = \eta\,\frac{I\,t}{3\,F}\,M \\[4pt] I = 312.5\ \mathrm{kA}, \quad t = 24\ \mathrm{h} \end{gathered}`,
    symbols: [
      { tex: "m", key: "aluminium_m", unit: "kg" },
      ETA,
      { tex: "I", key: "aluminium_I", unit: "kA" },
      { tex: "t", key: "aluminium_t", unit: "h" },
      F,
      M,
    ],
  },
  gas: {
    tex: String.raw`r = \frac{3\,M_{\mathrm{CO_2}}}{4\,M}`,
    symbols: [
      { tex: "r", key: "aluminium_r", unit: "kg/kg" },
      { tex: String.raw`M_{\mathrm{CO_2}}`, key: "aluminium_MCO2", unit: "g/mol" },
      M,
    ],
  },
  best: {
    tex: String.raw`\begin{gathered} s = \frac{w_0}{w} \\[4pt] w_0 = 5.99\ \mathrm{kWh/kg} \\ w = 13.0\ \mathrm{kWh/kg} \end{gathered}`,
    symbols: [
      { tex: "s", key: "aluminium_s", unit: "%" },
      { tex: "w_0", key: "aluminium_w0", unit: "kWh/kg" },
      { tex: "w", key: "aluminium_w", unit: "kWh/kg" },
    ],
  },
});
