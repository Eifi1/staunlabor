import { exhibitChecks } from "../check-types";
import cases from "./superheavy.json";

/** The atoms to be expected from a dose of ions, with everything it takes. */
const COUNT = {
  tex: String.raw`\begin{gathered} K = D\,n\,\sigma\,\varepsilon \\ n = \frac{d}{m} \end{gathered}`,
  symbols: [
    { tex: "K", key: "superheavy_K" },
    { tex: "D", key: "superheavy_D" },
    { tex: "n", key: "superheavy_n", unit: "1/cm²" },
    { tex: String.raw`\sigma`, key: "superheavy_sigma", unit: "cm²" },
    { tex: String.raw`\varepsilon`, key: "superheavy_epsilon" },
    { tex: "d", key: "superheavy_d", unit: "g/cm²" },
    { tex: "m", key: "superheavy_m", unit: "g" },
  ],
};

export const CHECKS = exhibitChecks(cases, {
  oganesson: COUNT,
  moscovium: COUNT,
  limit: COUNT,
  wait: {
    tex: String.raw`\tau = \frac{1}{j\,n\,\sigma\,\varepsilon}`,
    symbols: [
      { tex: String.raw`\tau`, key: "superheavy_tau", unit: "s" },
      { tex: "j", key: "superheavy_j", unit: "1/s" },
      { tex: "n", key: "superheavy_n", unit: "1/cm²" },
      { tex: String.raw`\sigma`, key: "superheavy_sigma", unit: "cm²" },
      { tex: String.raw`\varepsilon`, key: "superheavy_epsilon" },
    ],
  },
  none: {
    tex: String.raw`P_0 = e^{-K}`,
    symbols: [
      { tex: "P_0", key: "superheavy_P0" },
      { tex: "K", key: "superheavy_K" },
    ],
  },
});
