import { exhibitChecks } from "../check-types";
import cases from "./badrandom.json";

const X = { tex: "x_n", key: "badrandom_x" };
const M = { tex: "m", key: "badrandom_m" };

export const CHECKS = exhibitChecks(cases, {
  sequence: {
    tex: String.raw`\begin{gathered} x_{n+1} = 65539\, x_n \bmod 2^{31} \\ x_1 = 1, \qquad x_{25} = ? \end{gathered}`,
    symbols: [X],
  },
  planes: {
    tex: String.raw`\begin{gathered} 9 u_n - 6 u_{n+1} + u_{n+2} = k \\ k = -5, \ldots, 9 \end{gathered}`,
    symbols: [
      { tex: "u_n", key: "badrandom_u" },
      { tex: "k", key: "badrandom_k" },
    ],
  },
  bound: {
    tex: String.raw`N \le \left\lfloor \sqrt[3]{6 \cdot 2^{31}} \right\rfloor`,
    symbols: [{ tex: "N", key: "badrandom_N" }],
  },
  round: {
    tex: String.raw`\begin{gathered} x_{n+1} = (37\, x_n + 1) \bmod m \\ P = m = 128 \end{gathered}`,
    symbols: [X, { tex: "P", key: "badrandom_P" }, M],
  },
  gap: {
    tex: String.raw`d = \frac{1}{\sqrt{9^2 + 6^2 + 1^2}}`,
    symbols: [{ tex: "d", key: "badrandom_d" }],
  },
  edge: {
    tex: String.raw`\begin{gathered} 9 \cos\varphi - 6 \sin\varphi = 0 \\ \tan\varphi = \tfrac{9}{6} \end{gathered}`,
    symbols: [{ tex: String.raw`\varphi`, key: "badrandom_phi" }],
  },
});
