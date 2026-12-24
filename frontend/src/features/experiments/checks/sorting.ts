import { exhibitChecks } from "../check-types";
import cases from "./sorting.json";

export const CHECKS = exhibitChecks(cases, {
  reversed: {
    tex: String.raw`C_{\max} = \frac{n\,(n-1)}{2}, \qquad n = 20:\ C_{\max} = \frac{20 \cdot 19}{2} = 190`,
    symbols: [
      { tex: String.raw`C_{\max}`, key: "sorting_Cmax" },
      { tex: "n", key: "sorting_n" },
    ],
  },
  sorted: {
    tex: String.raw`C = (n-1) + (n-2) + \dots + 1 = \frac{n\,(n-1)}{2}, \qquad n = 20:\ C = 190`,
    symbols: [
      { tex: "C", key: "sorting_C" },
      { tex: "n", key: "sorting_n" },
    ],
  },
  merge_mean: {
    tex: String.raw`V_\varnothing(l_0, l_0) = \frac{2\,l_0^2}{l_0 + 1}, \qquad S_\varnothing(16) = 2\,S_\varnothing(8) + \frac{2 \cdot 8^2}{9} = 45.68889`,
    symbols: [
      { tex: String.raw`V_\varnothing`, key: "sorting_V" },
      { tex: "l_0", key: "sorting_l0" },
      { tex: String.raw`S_\varnothing`, key: "sorting_S" },
    ],
  },
  quick_mean: {
    tex: String.raw`C(n) = n - 1 + \frac{2}{n} \sum_{i=0}^{n-1} C(i), \qquad C(20) = 71.105066`,
    symbols: [
      { tex: "C(n)", key: "sorting_Cn" },
      { tex: "i", key: "sorting_i" },
    ],
  },
  twenty: {
    tex: String.raw`2^{f(n)} \ge n! \ \Rightarrow\ f(n) \ge \lceil \log_2 20! \rceil = 62`,
    symbols: [
      { tex: "f(n)", key: "sorting_f" },
      { tex: "n", key: "sorting_n" },
    ],
  },
  million: {
    tex: String.raw`f(n) \ge \lceil \log_2 (10^6)! \rceil = 18\,488\,885`,
    symbols: [
      { tex: "f(n)", key: "sorting_f" },
      { tex: "n", key: "sorting_n" },
    ],
  },
});
