import { exhibitChecks } from "../check-types";
import cases from "./changeblind.json";

export const CHECKS = exhibitChecks(cases, {
  marginal: {
    tex: String.raw`t = k\,T = 17.1 \cdot 0.64\ \text{s}`,
    symbols: [
      { tex: "t", key: "changeblind_t", unit: "s" },
      { tex: "k", key: "changeblind_k" },
      { tex: "T", key: "changeblind_T", unit: "s" },
    ],
  },
  central: {
    tex: String.raw`t = k\,T = 7.3 \cdot 0.64\ \text{s}`,
    symbols: [
      { tex: "t", key: "changeblind_t", unit: "s" },
      { tex: "k", key: "changeblind_k" },
      { tex: "T", key: "changeblind_T", unit: "s" },
    ],
  },
  rate: {
    tex: String.raw`\tau = \frac{T}{h} = \frac{640\ \text{ms}}{5}`,
    symbols: [
      { tex: String.raw`\tau`, key: "changeblind_tau", unit: "ms" },
      { tex: "T", key: "changeblind_T", unit: "ms" },
      { tex: "h", key: "changeblind_h" },
    ],
  },
  mean: {
    tex: String.raw`\bar k = \frac{5\,(1 + 2 + 3 + 4) + 4 \cdot 5}{24}`,
    symbols: [{ tex: String.raw`\bar k`, key: "changeblind_kbar" }],
  },
  forgets: {
    tex: String.raw`\begin{gathered} \bar k_z = \sum_{i=1}^{\infty} i\,p\,(1 - p)^{i - 1} = \frac{1}{p} \\ p = \frac{4}{48} \end{gathered}`,
    symbols: [
      { tex: String.raw`\bar k_z`, key: "changeblind_kz" },
      { tex: "p", key: "changeblind_p" },
      { tex: "i", key: "changeblind_i" },
    ],
  },
  blinks: {
    tex: String.raw`f = \frac{1}{T} = \frac{1}{0.64\ \text{s}}`,
    symbols: [
      { tex: "f", key: "changeblind_f", unit: "1/s" },
      { tex: "T", key: "changeblind_T", unit: "s" },
    ],
  },
});
