import { exhibitChecks } from "../check-types";
import cases from "./easter.json";

const E = { tex: "E", key: "easter_E", unit: "d" };
const D = { tex: "d", key: "easter_d", unit: "d" };
const W = { tex: "w", key: "easter_w" };

const SUNDAY = "E = d + 7 - w";
const sunday = (day: number, weekday: number) => ({
  tex: String.raw`\begin{gathered} ${SUNDAY} \\ d = ${day},\ w = ${weekday} \end{gathered}`,
  symbols: [E, D, W],
});

export const CHECKS = exhibitChecks(cases, {
  // 30 March 2010 was a Tuesday.
  worked: sunday(9, 2),
  moon: {
    tex: String.raw`t_V = t_0 + S\,N + \dots`,
    symbols: [
      { tex: "t_V", key: "easter_tV", unit: "h" },
      { tex: "t_0", key: "easter_t0", unit: "d" },
      { tex: "S", key: "easter_S", unit: "d" },
      { tex: "N", key: "easter_N" },
    ],
  },
  apart: {
    tex: String.raw`n = \frac{E - E_H}{7\ \text{d}}`,
    symbols: [{ tex: "n", key: "easter_n" }, E, { tex: "E_H", key: "easter_EH", unit: "d" }],
  },
  // 18 April 2038 is a Sunday.
  latest: sunday(28, 0),
  commonest: {
    tex: String.raw`p = \frac{h}{5\,700\,000}`,
    symbols: [
      { tex: "p", key: "easter_p" },
      { tex: "h", key: "easter_h" },
    ],
  },
  again: {
    tex: String.raw`\begin{gathered} d = (19\,a + M) \bmod 30 \\ a = 13,\ M = 24 \end{gathered}`,
    symbols: [D, { tex: "a", key: "easter_a" }, { tex: "M", key: "easter_M", unit: "d" }],
  },
});
