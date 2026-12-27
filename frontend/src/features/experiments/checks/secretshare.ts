import { exhibitChecks } from "../check-types";
import cases from "./secretshare.json";

const N = { tex: "N", key: "secretshare_N" };

export const CHECKS = exhibitChecks(cases, {
  share: {
    tex: String.raw`\begin{gathered} y = (1234 + 166\,x + 94\,x^2) \\ \bmod 1613, \quad x = 2 \end{gathered}`,
    symbols: [
      { tex: "y", key: "secretshare_y" },
      { tex: "x", key: "secretshare_x" },
    ],
  },
  back: {
    tex: String.raw`S = \tfrac{10}{3}\,y_2 - 5\,y_4 + \tfrac{8}{3}\,y_5`,
    symbols: [
      { tex: "S", key: "secretshare_S" },
      { tex: "y_2, y_4, y_5", key: "secretshare_ys" },
    ],
  },
  every: {
    tex: String.raw`N = p`,
    symbols: [N, { tex: "p", key: "secretshare_p" }],
  },
  even: {
    tex: String.raw`\begin{gathered} S = 1942 - 2\,a_1 - 4\,a_2 \\ 0 \le S \le 1612 \end{gathered}`,
    symbols: [
      { tex: "S", key: "secretshare_S" },
      { tex: "a_1, a_2", key: "secretshare_a" },
    ],
  },
  twelve: {
    tex: String.raw`\begin{aligned} S &= 251 - 2\,a_1 - 4\,a_2 \\ S &= 609 - 4\,a_1 - 16\,a_2 \end{aligned}`,
    symbols: [
      { tex: "S", key: "secretshare_S" },
      { tex: "a_1, a_2", key: "secretshare_a" },
    ],
  },
  locks: {
    tex: String.raw`N = \binom{11}{5}`,
    symbols: [{ tex: "N", key: "secretshare_locks" }],
  },
});
