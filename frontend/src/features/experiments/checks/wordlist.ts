import { exhibitChecks } from "../check-types";
import cases from "./wordlist.json";

const RECALL = String.raw`\begin{aligned} p &= \sum_{j} w_j\,g(\theta\,t\,j) \\ r &= 4,\ R = 34 \\ \theta &= 0.04 \end{aligned}`;
const RECALLED = [
  { tex: "p", key: "wordlist_p" },
  { tex: "j", key: "wordlist_j" },
  { tex: "w_j", key: "wordlist_w" },
  { tex: "g", key: "wordlist_g" },
  { tex: String.raw`\theta`, key: "wordlist_theta", unit: "1/s" },
  { tex: "t", key: "wordlist_t", unit: "s" },
  { tex: "r", key: "wordlist_r" },
  { tex: "R", key: "wordlist_R" },
];

export const CHECKS = exhibitChecks(cases, {
  first: { tex: RECALL, symbols: RECALLED },
  middle: { tex: RECALL, symbols: RECALLED },
  gone: { tex: RECALL, symbols: RECALLED },
  total: {
    tex: String.raw`M = \sum_{i=1}^{15} p_i`,
    symbols: [
      { tex: "M", key: "wordlist_M" },
      { tex: "p_i", key: "wordlist_p" },
      { tex: "i", key: "wordlist_i" },
    ],
  },
  kept: {
    tex: String.raw`b = \left(1 - \frac{1}{r}\right)^{5} = \left(\frac{3}{4}\right)^{5}`,
    symbols: [
      { tex: "b", key: "wordlist_b" },
      { tex: "r", key: "wordlist_r" },
    ],
  },
  going: {
    tex: String.raw`T = 2 \cdot \left[4 + 3\left(1 - \left(\tfrac{3}{4}\right)^{26}\right)\right]`,
    symbols: [{ tex: "T", key: "wordlist_T", unit: "s" }],
  },
});
