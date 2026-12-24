import { exhibitChecks } from "../check-types";
import cases from "./folding.json";

export const CHECKS = exhibitChecks(cases, {
  count: {
    tex: String.raw`N = \frac{c_{12} - 4}{8} + 1`,
    symbols: [
      { tex: "N", key: "folding_N" },
      { tex: "c_{12}", key: "folding_c12" },
    ],
  },
  eight: {
    tex: "K = 3",
    symbols: [{ tex: "K", key: "folding_K" }],
  },
  twenty: {
    tex: "K = 9",
    symbols: [{ tex: "K", key: "folding_K" }],
  },
  share: {
    tex: String.raw`P = \frac{8\,e^{1/T}}{8\,e^{1/T} + 28}`,
    symbols: [
      { tex: "P", key: "folding_P", unit: "%" },
      { tex: "T", key: "folding_T" },
    ],
  },
  hundred: {
    tex: String.raw`\begin{gathered} N = 3^{2n} \\ \lg N = 2n\,\lg 3 \end{gathered}`,
    symbols: [
      { tex: "N", key: "folding_N" },
      { tex: "n", key: "folding_n" },
    ],
  },
  universe: {
    tex: String.raw`3^{2n}\,\tau > t_0`,
    symbols: [
      { tex: "n", key: "folding_n" },
      { tex: String.raw`\tau`, key: "folding_tau", unit: "s" },
      { tex: "t_0", key: "folding_t0", unit: "s" },
    ],
  },
});
