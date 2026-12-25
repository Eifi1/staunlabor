import { exhibitChecks } from "../check-types";
import cases from "./seats.json";

export const CHECKS = exhibitChecks(cases, {
  paradox: {
    tex: String.raw`\begin{gathered} q_C = \frac{2 \cdot 11}{14} = 1.571 \\ q_A = q_B = 4.714, \quad s_C = 1 \end{gathered}`,
    symbols: [
      { tex: "q", key: "seats_q" },
      { tex: "s_C", key: "seats_sC" },
    ],
  },
  alabama: {
    tex: String.raw`\begin{gathered} q_A = \frac{1\,262\,505 \cdot 300}{49\,371\,340} \\ {} = 7.671, \quad s_A = 7 \end{gathered}`,
    symbols: [
      { tex: "q_A", key: "seats_qA" },
      { tex: "s_A", key: "seats_sA" },
    ],
  },
  dhondt: {
    tex: String.raw`\begin{gathered} \frac{100}{1}, \frac{100}{2}, \frac{100}{3}, \frac{100}{4} \ge 25 \\ s_1 = 4 \end{gathered}`,
    symbols: [{ tex: "s_1", key: "seats_s1" }],
  },
  sainte: {
    tex: String.raw`\begin{gathered} \frac{100}{1}, \frac{100}{3}, \frac{100}{5} \ge 16 > \frac{100}{7} \\ s_1 = 3 \end{gathered}`,
    symbols: [{ tex: "s_1", key: "seats_s1" }],
  },
  zurich: {
    tex: String.raw`\begin{gathered} \frac{1\,553\,423}{43\,563} = 35.659 \\ s = 35 + 1 = 36 \end{gathered}`,
    symbols: [{ tex: "s", key: "seats_sZ" }],
  },
  bias: {
    tex: String.raw`\begin{gathered} b_1 = \frac{1}{2} \left( 1 + \frac12 + \frac13 + \frac14 - 1 \right) \\ {} = 0.542 \end{gathered}`,
    symbols: [{ tex: "b_1", key: "seats_b1" }],
  },
});
