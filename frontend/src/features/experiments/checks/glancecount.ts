import { exhibitChecks } from "../check-types";
import cases from "./glancecount.json";

const G = { tex: "G", key: "glancecount_G" };
const I = { tex: "I", key: "glancecount_I" };
const Q = { tex: "Q(k|n)", key: "glancecount_Q" };
const P = { tex: "P(k)", key: "glancecount_P" };
const N = { tex: "n", key: "glancecount_n" };
const K = { tex: "k", key: "glancecount_k" };
const BETA = { tex: String.raw`\beta`, key: "glancecount_beta" };
const S = { tex: "s_n", key: "glancecount_s" };

/** The largest number still named right in nine glances of ten, with `bits` to spend. */
const largest = (bits: string) =>
  String.raw`\begin{gathered} G = \max\{n : Q(n|n) \ge 0.9\} \\ I = ${bits} \end{gathered}`;

export const CHECKS = exhibitChecks(cases, {
  group: { tex: largest("4.2"), symbols: [G, Q, I, N] },
  least: { tex: largest("2.8"), symbols: [G, Q, I, N] },
  four: { tex: String.raw`Q(4|4) = 1`, symbols: [Q] },
  seven: { tex: String.raw`\frac{P(1)}{P(7)} = 7^2`, symbols: [P] },
  spread: { tex: String.raw`\frac{1}{11}\sum_{n=5}^{15} \frac{s_n}{n} = 0.17`, symbols: [S, N] },
  by_hand: {
    tex: String.raw`\begin{gathered} Q(k|5) \propto P(k)\,e^{-\beta (5 - k)^2} \\ \sum_{k=1}^{100} Q(k|5)\,\log_2 \frac{Q(k|5)}{P(k)} = I \\ I = 4.2 \end{gathered}`,
    symbols: [Q, P, BETA, K, I],
  },
});
