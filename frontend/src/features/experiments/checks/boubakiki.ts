import { exhibitChecks } from "../check-types";
import cases from "./boubakiki.json";

const SHARE = { tex: "P", key: "boubakiki_P" };
const HALVES = [SHARE, { tex: String.raw`\tbinom{n}{i}`, key: "boubakiki_ways" }];

export const CHECKS = exhibitChecks(cases, {
  coin: {
    tex: String.raw`\begin{aligned} P &= \frac{1}{2^{20}}\sum_{i=14}^{20}\binom{20}{i} \\ &= \frac{60\,460}{1\,048\,576} \end{aligned}`,
    symbols: HALVES,
  },
  apart: {
    tex: String.raw`P = \tfrac12\cdot\tfrac12 = \tfrac14`,
    symbols: [SHARE],
  },
  lowest: {
    tex: String.raw`a = \frac{k}{n} = \frac{12}{33}`,
    symbols: [
      { tex: "a", key: "boubakiki_a" },
      { tex: "k", key: "boubakiki_k" },
      { tex: "n", key: "boubakiki_n" },
    ],
  },
  limit: {
    tex: String.raw`\begin{aligned} P_{14} &= \frac{60\,460}{2^{20}} > 0.05 \\ P_{15} &= \frac{21\,700}{2^{20}} \le 0.05 \end{aligned}`,
    symbols: [{ tex: "P_k", key: "boubakiki_Pk" }],
  },
  seven: {
    tex: String.raw`P = \frac{\binom{8}{7} + \binom{8}{8}}{2^8} = \frac{9}{256}`,
    symbols: HALVES,
  },
  three: {
    tex: String.raw`P = \left(\tfrac14\right)^3 = \frac{1}{64}`,
    symbols: [SHARE],
  },
});
