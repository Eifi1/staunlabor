import { exhibitChecks } from "../check-types";
import cases from "./codon.json";

export const CHECKS = exhibitChecks(cases, {
  chain: {
    tex: String.raw`m = \sum_{k=1}^{20} [\,a_k = b_k\,]`,
    symbols: [
      { tex: "m", key: "codon_m" },
      { tex: "a_k", key: "codon_a" },
      { tex: "b_k", key: "codon_b" },
    ],
  },
  sickle: {
    tex: String.raw`k = \left\lceil \tfrac{20}{3} \right\rceil - 1`,
    symbols: [{ tex: "k", key: "codon_k" }],
  },
  third: {
    tex: String.raw`q_3 = \frac{126}{61 \cdot 3}`,
    symbols: [{ tex: "q_3", key: "codon_q" }],
  },
  silent: {
    tex: String.raw`N_{=} = 8 \cdot 4 \cdot 3 + 12 \cdot 2 + 3 \cdot 2 + 4 + 4`,
    symbols: [{ tex: "N_{=}", key: "codon_N" }],
  },
  cost: {
    tex: String.raw`\Delta^2 = \frac{\sum_{i,j} N_{ij}\,(x_i - x_j)^2}{\sum_{i,j} N_{ij}}`,
    symbols: [
      { tex: String.raw`\Delta^2`, key: "codon_D" },
      { tex: "x_i", key: "codon_x" },
      { tex: "N_{ij}", key: "codon_Nij" },
    ],
  },
  dealt: {
    tex: String.raw`\overline{\Delta^2} = \frac{392}{526} \cdot \frac{1}{20 \cdot 19} \sum_{a \ne b} (x_a - x_b)^2`,
    symbols: [
      { tex: String.raw`\overline{\Delta^2}`, key: "codon_D" },
      { tex: "x_a", key: "codon_x" },
    ],
  },
});
