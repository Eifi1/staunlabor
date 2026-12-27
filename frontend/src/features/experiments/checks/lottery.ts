import { exhibitChecks } from "../check-types";
import cases from "./lottery.json";

export const CHECKS = exhibitChecks(cases, {
  jackpot: {
    tex: String.raw`N = \binom{42}{6} \cdot 6`,
    symbols: [
      { tex: "N", key: "lottery_N" },
      { tex: String.raw`\tbinom{42}{6}`, key: "lottery_choose" },
    ],
  },
  five: {
    tex: String.raw`N_3 = \frac{\binom{42}{6} \cdot 6}{\binom{6}{5} \cdot \binom{36}{1}}`,
    symbols: [
      { tex: "N_3", key: "lottery_N3" },
      { tex: String.raw`\tbinom{42}{6}`, key: "lottery_choose" },
      { tex: String.raw`\tbinom{6}{5}`, key: "lottery_five" },
      { tex: String.raw`\tbinom{36}{1}`, key: "lottery_one" },
    ],
  },
  any: {
    tex: String.raw`\frac{1}{N_*} = \sum_{i = 1}^{8} \frac{1}{N_i}`,
    symbols: [
      { tex: "N_*", key: "lottery_Nany" },
      { tex: "N_i", key: "lottery_Ni" },
      { tex: "i", key: "lottery_i" },
    ],
  },
  back: {
    tex: String.raw`\frac{\bar{g}}{2.50} = \frac{1}{2.50} \sum_{i = 3}^{8} \frac{g_i}{N_i}`,
    symbols: [
      { tex: String.raw`\bar{g}`, key: "lottery_gmean", unit: "CHF" },
      { tex: "g_i", key: "lottery_gi", unit: "CHF" },
      { tex: "N_i", key: "lottery_Ni" },
      { tex: "i", key: "lottery_i" },
    ],
  },
  wait: {
    tex: String.raw`T = \frac{N}{2 \cdot 52}`,
    symbols: [
      { tex: "T", key: "lottery_T", unit: "a" },
      { tex: "N", key: "lottery_N" },
    ],
  },
  sixty: {
    tex: String.raw`\begin{gathered} P_n = \sum_{j = 0}^{n - 1} p\,(1 - p)^j \\ n = 60 \cdot 104, \quad p = \frac{1}{N} \end{gathered}`,
    symbols: [
      { tex: "P_n", key: "lottery_Pn" },
      { tex: "p", key: "lottery_p" },
      { tex: "n", key: "lottery_n" },
      { tex: "j", key: "lottery_j" },
      { tex: "N", key: "lottery_N" },
    ],
  },
});
