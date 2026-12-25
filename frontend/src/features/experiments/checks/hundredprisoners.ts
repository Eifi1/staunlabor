import { exhibitChecks } from "../check-types";
import cases from "./hundredprisoners.json";

const P = { tex: "p", key: "hundredprisoners_p" };
const M = { tex: "m", key: "hundredprisoners_m" };
const N = { tex: "n", key: "hundredprisoners_n" };
const K = { tex: "k", key: "hundredprisoners_k" };

/** All find theirs by the numbers: no loop longer than half. */
const numbers = (people: number) => ({
  tex: String.raw`\begin{gathered} p = 1 - \sum_{k=m+1}^{n} \frac{1}{k} \\ n = ${people},\ m = ${people / 2} \end{gathered}`,
  symbols: [P, K, M, N],
});

export const CHECKS = exhibitChecks(cases, {
  hundred: numbers(100),
  ten: numbers(10),
  blind: {
    tex: String.raw`\begin{gathered} p = \left(\frac{m}{n}\right)^{n} \\ n = 10,\ m = 5 \end{gathered}`,
    symbols: [P, M, N],
  },
  six: {
    tex: String.raw`p_k = \frac{1}{k}, \quad k = 6`,
    symbols: [{ tex: "p_k", key: "hundredprisoners_pk" }, K],
  },
  swap: {
    tex: String.raw`100 = 50 + 50`,
    symbols: [
      { tex: "100", key: "hundredprisoners_whole" },
      { tex: "50", key: "hundredprisoners_half" },
    ],
  },
  average: {
    tex: String.raw`\begin{gathered} F = n \cdot \frac{m}{n} = m \\ n = 100,\ m = 30 \end{gathered}`,
    symbols: [{ tex: "F", key: "hundredprisoners_F" }, N, M],
  },
});
