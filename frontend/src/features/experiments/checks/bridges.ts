import { exhibitChecks } from "../check-types";
import cases from "./bridges.json";

export const CHECKS = exhibitChecks(cases, {
  letters: {
    tex: String.raw`S = \tfrac{5+1}{2} + \tfrac{3+1}{2} + \tfrac{3+1}{2} + \tfrac{3+1}{2} = 9 > 7 + 1`,
    symbols: [{ tex: "S", key: "bridges_S" }],
  },
  fifteen: {
    tex: String.raw`\begin{gathered} S = \tfrac{8}{2} + \tfrac{4}{2} + \tfrac{4}{2} + \tfrac{3+1}{2} + \tfrac{5+1}{2} + \tfrac{6}{2} \\ {} = 16 = 15 + 1 \end{gathered}`,
    symbols: [{ tex: "S", key: "bridges_S" }],
  },
  house: {
    tex: String.raw`\begin{gathered} W = (4+2+2)(4+2+2) \\ {} - 4 \cdot 2 - 2 \cdot 2 - 2 \cdot 4 = 44 \end{gathered}`,
    symbols: [{ tex: "W", key: "bridges_corner" }],
  },
  star: {
    tex: String.raw`W = 264 \cdot 10 = 2640`,
    symbols: [{ tex: "W", key: "bridges_W" }],
  },
  today: {
    tex: String.raw`W = 2 \cdot 3 \cdot 2 \cdot 1 = 12`,
    symbols: [{ tex: "W", key: "bridges_W" }],
  },
  round: {
    tex: String.raw`N = 7 + \tfrac{4}{2} = 9`,
    symbols: [{ tex: "N", key: "bridges_N" }],
  },
});
