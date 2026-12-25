import { exhibitChecks } from "../check-types";
import cases from "./entropy.json";

export const CHECKS = exhibitChecks(cases, {
  four_letters: {
    tex: String.raw`L = \sum_i p_i\,\ell_i = \tfrac12 \cdot 1 + \tfrac14 \cdot 2 + \tfrac18 \cdot 3 + \tfrac18 \cdot 3 = \tfrac74`,
    symbols: [
      { tex: "L", key: "entropy_L", unit: "bit" },
      { tex: "p_i", key: "entropy_p" },
      { tex: String.raw`\ell_i`, key: "entropy_l", unit: "bit" },
    ],
  },
  huffman_1952: {
    tex: String.raw`L = \sum_{i=1}^{13} p_i\,\ell_i`,
    symbols: [
      { tex: "L", key: "entropy_L", unit: "bit" },
      { tex: "p_i", key: "entropy_p" },
      { tex: String.raw`\ell_i`, key: "entropy_l", unit: "bit" },
    ],
  },
  sentence: {
    tex: String.raw`B = \sum_i n_i\,\ell_i, \qquad \sum_i n_i = 36`,
    symbols: [
      { tex: "B", key: "entropy_B", unit: "bit" },
      { tex: "n_i", key: "entropy_n" },
      { tex: String.raw`\ell_i`, key: "entropy_l", unit: "bit" },
    ],
  },
  german: {
    tex: String.raw`H = \sum_{i=1}^{26} p_i \log_2 \frac{1}{p_i}`,
    symbols: [
      { tex: "H", key: "entropy_H", unit: "bit" },
      { tex: "p_i", key: "entropy_p" },
    ],
  },
  english: {
    tex: String.raw`L = \sum_{i=1}^{27} p_i\,\ell_i, \qquad H \le L < H + 1`,
    symbols: [
      { tex: "L", key: "entropy_L", unit: "bit" },
      { tex: "p_i", key: "entropy_p" },
      { tex: String.raw`\ell_i`, key: "entropy_l", unit: "bit" },
      { tex: "H", key: "entropy_H", unit: "bit" },
    ],
  },
  three_tosses: {
    tex: String.raw`L_3 = q^3 \cdot 1 + 3\,q^2(1-q) \cdot 3 + 3\,q(1-q)^2 \cdot 5 + (1-q)^3 \cdot 5, \qquad q = 0.9`,
    symbols: [
      { tex: "L_3", key: "entropy_L3", unit: "bit" },
      { tex: "q", key: "entropy_q" },
    ],
  },
});
