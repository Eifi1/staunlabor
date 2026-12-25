import { exhibitChecks } from "../check-types";
import cases from "./queens.json";

export const CHECKS = exhibitChecks(cases, {
  ways: {
    tex: String.raw`A = \frac{64 \cdot 63 \cdot 62 \cdots 57}{8 \cdot 7 \cdot 6 \cdots 1}`,
    symbols: [{ tex: "A", key: "queens_A" }],
  },
  families: {
    tex: String.raw`L = 11 \cdot 8 + 1 \cdot 4 = 92`,
    symbols: [{ tex: "L", key: "queens_L" }],
  },
  four: {
    tex: String.raw`B = 1 + 4 + 6 + 4 + 2 = 17`,
    symbols: [{ tex: "B", key: "queens_B" }],
  },
  nodes: {
    tex: String.raw`\begin{gathered} B = 1 + 8 + 42 + 140 \\ {} + 344 + 568 + 550 \\ {} + 312 + 92 = 2057 \end{gathered}`,
    symbols: [{ tex: "B", key: "queens_B" }],
  },
  tests: {
    tex: String.raw`\begin{gathered} T = 8\,(B - L) \\ {} = 8 \cdot (2057 - 92) = 15\,720 \end{gathered}`,
    symbols: [
      { tex: "T", key: "queens_T" },
      { tex: "B", key: "queens_B" },
      { tex: "L", key: "queens_L" },
    ],
  },
  first: {
    tex: String.raw`T_1 = 876`,
    symbols: [{ tex: "T_1", key: "queens_T1" }],
  },
});
