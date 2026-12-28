import { exhibitChecks } from "../check-types";
import cases from "./percolate.json";

const A = { tex: "A", key: "percolate_A" };
const L = { tex: "L", key: "percolate_L" };
const P = { tex: "p", key: "percolate_p" };
const Q = { tex: "Q", key: "percolate_Q" };
const EMPTY = { tex: "Q_0", key: "percolate_Q0" };

export const CHECKS = exhibitChecks(cases, {
  mesh: {
    tex: String.raw`\begin{gathered} A = 1 - \pi x + \frac{\pi x^2}{2} \\ x = 1 - p = 0.1 \end{gathered}`,
    symbols: [A, { tex: "x", key: "percolate_x" }, P],
  },
  span: {
    tex: String.raw`\begin{gathered} R = 0.518070 \\ L = 16, \quad p = p_c \end{gathered}`,
    symbols: [{ tex: "R", key: "percolate_R" }, L, P, { tex: "p_c", key: "percolate_pc" }],
  },
  carrying: {
    tex: String.raw`\begin{gathered} N = 82.7607 \\ L = 16, \quad p = p_c \end{gathered}`,
    symbols: [{ tex: "N", key: "percolate_N" }, L, P, { tex: "p_c", key: "percolate_pc" }],
  },
  ring: {
    tex: String.raw`A = \frac{Q}{Q_0} = \frac{4/7}{3/4} = \frac{16}{21}`,
    symbols: [A, Q, EMPTY],
  },
  cross: {
    tex: String.raw`A = \frac{Q}{Q_0} = \frac{1/4}{3/4} = \frac{1}{3}`,
    symbols: [A, Q, EMPTY],
  },
});
