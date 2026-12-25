import { exhibitChecks } from "../check-types";
import cases from "./pagerank.json";

const SHARE = String.raw`x_i = (1 - d)\,v_i + d \sum_{j \to i} \frac{x_j}{L_j}`;
const SHARE_SYMBOLS = [
  { tex: "x_i", key: "pagerank_x", unit: "%" },
  { tex: "d", key: "pagerank_d" },
  { tex: "v_i", key: "pagerank_v" },
  { tex: String.raw`j \to i`, key: "pagerank_j" },
  { tex: "L_j", key: "pagerank_L" },
];

export const CHECKS = exhibitChecks(cases, {
  one: { tex: SHARE, symbols: SHARE_SYMBOLS },
  pair: { tex: SHARE, symbols: SHARE_SYMBOLS },
  all: { tex: SHARE, symbols: SHARE_SYMBOLS },
  boost: {
    tex: String.raw`\frac{y}{x} = \frac{1}{1 - d^2}`,
    symbols: [
      { tex: "y", key: "pagerank_y" },
      { tex: "x", key: "pagerank_in" },
      { tex: "d", key: "pagerank_d" },
    ],
  },
  farm: {
    tex: String.raw`\begin{aligned} y ={} & \frac{1}{1 - d^2} \cdot \frac{1 - d}{N} \\ & + \frac{d}{1 + d} \cdot \frac{m}{N} \end{aligned}`,
    symbols: [
      { tex: "y", key: "pagerank_y", unit: "%" },
      { tex: "d", key: "pagerank_d" },
      { tex: "m", key: "pagerank_m" },
      { tex: "N", key: "pagerank_N" },
    ],
  },
  blend: {
    tex: String.raw`x_B^{\{C, G\}} = \tfrac12 \left( x_B^{(C)} + x_B^{(G)} \right)`,
    symbols: [
      { tex: String.raw`x_B^{\{C, G\}}`, key: "pagerank_both", unit: "%" },
      { tex: String.raw`x_B^{(C)},\ x_B^{(G)}`, key: "pagerank_single", unit: "%" },
    ],
  },
});
