import { exhibitChecks } from "../check-types";
import cases from "./splittune.json";

const GAP = { tex: "T", key: "splittune_T", unit: "ms" };
const PAIR = [
  { tex: "a_i", key: "splittune_a" },
  { tex: "b_i", key: "splittune_b" },
];

export const CHECKS = exhibitChecks(cases, {
  rate: {
    tex: String.raw`n = \frac{1000}{T}`,
    symbols: [{ tex: "n", key: "splittune_n", unit: "1/s" }, GAP],
  },
  sharp: {
    tex: String.raw`f = 440 \cdot 2^{(6 - 9)/12}`,
    symbols: [{ tex: "f", key: "splittune_f", unit: "Hz" }],
  },
  apart: {
    tex: String.raw`\begin{gathered} d = k + b_\mathrm{min} - a_\mathrm{max} \\ = 8 + 0 - 7 \end{gathered}`,
    symbols: [
      { tex: "d", key: "splittune_d" },
      { tex: "k", key: "splittune_k" },
      { tex: String.raw`b_\mathrm{min}`, key: "splittune_bmin" },
      { tex: String.raw`a_\mathrm{max}`, key: "splittune_amax" },
    ],
  },
  line: {
    tex: String.raw`\begin{aligned} I_c &= 0.15\,(T - 100) \\ &= 0.15 \cdot 25 \end{aligned}`,
    symbols: [{ tex: "I_c", key: "splittune_Ic" }, GAP],
  },
  lamb: {
    tex: String.raw`\begin{aligned} k &= \max_i\,(a_i - b_i) + 1 \\ &= 7 - 2 + 1 \end{aligned}`,
    symbols: [{ tex: "k", key: "splittune_k" }, ...PAIR],
  },
  leaps: {
    tex: String.raw`\begin{gathered} o_i = \max(a_i,\,b_i) \\ u_i = \min(a_i,\,b_i) \\[4pt] L = \frac{1}{30} \sum_{i=1}^{15} \bigl( |o_{i+1} - o_i| \\ {} + |u_{i+1} - u_i| \bigr) \end{gathered}`,
    symbols: [
      { tex: "L", key: "splittune_L" },
      { tex: "o_i", key: "splittune_o" },
      { tex: "u_i", key: "splittune_u" },
      ...PAIR,
    ],
  },
});
