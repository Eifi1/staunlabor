import { exhibitChecks } from "../check-types";
import cases from "./matching.json";

export const CHECKS = exhibitChecks(cases, {
  three: {
    tex: String.raw`S = 3 \le 3! = 6`,
    symbols: [{ tex: "S", key: "matching_S" }],
  },
  turned: {
    tex: String.raw`\bar{p} = \frac{3 + 3 + 3}{3} = 3`,
    symbols: [{ tex: String.raw`\bar{p}`, key: "matching_p" }],
  },
  four: {
    tex: String.raw`A = 3 + 2 + 2 + 2 = 9`,
    symbols: [{ tex: "A", key: "matching_A" }],
  },
  doctors: {
    tex: String.raw`A = 3 + 2 = 5`,
    symbols: [{ tex: "A", key: "matching_A" }],
  },
  ten: {
    tex: String.raw`\begin{gathered} R = n^2 - 2n + 2 \\ {} = 16 - 8 + 2 = 10 \end{gathered}`,
    symbols: [
      { tex: "R", key: "matching_R" },
      { tex: "n", key: "matching_n" },
    ],
  },
  slowest: {
    tex: String.raw`\begin{gathered} A = n\,(n - 1) + 1 \\ {} = 5 \cdot 4 + 1 = 21 \end{gathered}`,
    symbols: [
      { tex: "A", key: "matching_A" },
      { tex: "n", key: "matching_n" },
    ],
  },
});
