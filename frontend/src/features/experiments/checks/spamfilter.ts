import { exhibitChecks } from "../check-types";
import cases from "./spamfilter.json";

const CHANCE = { tex: "P", key: "spamfilter_P" };
const COMBINED = {
  tex: String.raw`P = \frac{\prod p_i}{\prod p_i + \prod (1 - p_i)}`,
  symbols: [CHANCE, { tex: "p_i", key: "spamfilter_p" }],
};
const MAIL = {
  tex: String.raw`\begin{gathered} R = \prod_i \frac{n_{S,i} + 1}{n_{G,i} + 1} \\ P = \frac{R}{1 + R} \end{gathered}`,
  symbols: [
    CHANCE,
    { tex: "R", key: "spamfilter_R" },
    { tex: "n_{S,i}", key: "spamfilter_nS" },
    { tex: "n_{G,i}", key: "spamfilter_nG" },
  ],
};

export const CHECKS = exhibitChecks(cases, {
  fifteen: COMBINED,
  two: COMBINED,
  unseen: {
    tex: String.raw`F = \frac{p_S}{p_G} = \frac{40 + 1}{0 + 1}`,
    symbols: [
      { tex: "F", key: "spamfilter_F" },
      { tex: "p_S", key: "spamfilter_pS" },
      { tex: "p_G", key: "spamfilter_pG" },
    ],
  },
  private: MAIL,
  bank: MAIL,
  lost: {
    tex: String.raw`L = \sum_{W > \ln 9}\ \prod_i q_i`,
    symbols: [
      { tex: "L", key: "spamfilter_L" },
      { tex: "W", key: "spamfilter_W" },
      { tex: "q_i", key: "spamfilter_q" },
    ],
  },
});
