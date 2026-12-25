import { exhibitChecks } from "../check-types";
import cases from "./choice.json";

export const CHECKS = exhibitChecks(cases, {
  young: {
    tex: String.raw`\begin{gathered} b = \frac{\sum_k (x_k - \bar x)(y_k - \bar y)}{\sum_k (x_k - \bar x)^2}, \\[0.4em] x_k = \log_2 n_k = 0,\,1,\,2,\,3,\,4 \end{gathered}`,
    symbols: [
      { tex: "b", key: "choice_b", unit: "ms/bit" },
      { tex: "x_k", key: "choice_x", unit: "bit" },
      { tex: "y_k", key: "choice_y", unit: "ms" },
      { tex: String.raw`\bar x, \bar y`, key: "choice_bar" },
      { tex: "n_k", key: "choice_n" },
    ],
  },
  short: {
    tex: String.raw`b = \frac{3\,(y_4 - y_1) + (y_3 - y_2)}{10}`,
    symbols: [
      { tex: "b", key: "choice_b", unit: "ms/bit" },
      { tex: String.raw`y_1 \ldots y_4`, key: "choice_four", unit: "ms" },
    ],
  },
  older: {
    tex: String.raw`a = \bar y - b\,\bar x, \qquad \bar x = 2\ \text{bit}`,
    symbols: [
      { tex: "a", key: "choice_a", unit: "ms" },
      { tex: String.raw`\bar x, \bar y`, key: "choice_bar" },
      { tex: "b", key: "choice_b", unit: "ms/bit" },
    ],
  },
  coin: {
    tex: String.raw`\begin{aligned} H = {} & -0.7\,\log_2 0.7 \\ & - 0.3\,\log_2 0.3 \end{aligned}`,
    symbols: [{ tex: "H", key: "choice_H", unit: "bit" }],
  },
  eight: {
    tex: String.raw`\begin{gathered} T = a + b\,\log_2 n \\[0.4em] = 300\ \text{ms} + 31\ \text{ms} \cdot 3 \end{gathered}`,
    symbols: [
      { tex: "T", key: "choice_T", unit: "ms" },
      { tex: "a", key: "choice_a", unit: "ms" },
      { tex: "b", key: "choice_b", unit: "ms/bit" },
      { tex: "n", key: "choice_n" },
    ],
  },
});
