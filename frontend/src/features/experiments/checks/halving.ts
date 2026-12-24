import { exhibitChecks } from "../check-types";
import cases from "./halving.json";

export const CHECKS = exhibitChecks(cases, {
  million: {
    tex: String.raw`2^{19} < 10^6 \le 2^{q}, \quad q = 20`,
    symbols: [{ tex: "q", key: "halving_q" }],
  },
  average: {
    tex: String.raw`\begin{gathered} \bar q = 19 + 2 - \frac{2^{20}}{10^6} \\ {} = 19.951424 \end{gathered}`,
    symbols: [{ tex: String.raw`\bar q`, key: "halving_mean" }],
  },
  one: {
    tex: String.raw`\bar b = \frac{10^6 + 1}{2} = 500\,000.5`,
    symbols: [{ tex: String.raw`\bar b`, key: "halving_looks" }],
  },
  quarter: {
    tex: String.raw`\begin{gathered} \bar q \approx \frac{\log_2 10^6}{H(p)} = \frac{19.93}{0.811} \\ {} = 24.57 \end{gathered}`,
    symbols: [
      { tex: String.raw`\bar q`, key: "halving_mean" },
      { tex: "H(p)", key: "halving_bits" },
      { tex: "p", key: "halving_share" },
    ],
  },
  dodge: {
    tex: String.raw`2^{29} < 10^9 \le 2^{q}, \quad q = 30`,
    symbols: [{ tex: "q", key: "halving_q" }],
  },
  lie: {
    tex: String.raw`10^6 \le \frac{2^q}{q + 1}, \quad q = 25`,
    symbols: [{ tex: "q", key: "halving_q" }],
  },
});
