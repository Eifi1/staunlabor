import { exhibitChecks } from "../check-types";
import cases from "./primes.json";

export const CHECKS = exhibitChecks(cases, {
  hundred: {
    tex: String.raw`\pi(100) = 99 - (49 + 16 + 6 + 3) = 25`,
    symbols: [{ tex: String.raw`\pi(x)`, key: "primes_count" }],
  },
  thousand: {
    tex: String.raw`\pi(1000) = 999 - (499 + 166 + 66 + \dots + 1) = 168`,
    symbols: [{ tex: String.raw`\pi(x)`, key: "primes_count" }],
  },
  twins: {
    tex: String.raw`\pi_2(1000) = 35`,
    symbols: [{ tex: String.raw`\pi_2(x)`, key: "primes_twins" }],
  },
  integral: {
    tex: String.raw`\operatorname{li}(1000) \approx \pi(1000) + 10 = 178`,
    symbols: [
      { tex: String.raw`\operatorname{li}(x)`, key: "primes_li" },
      { tex: String.raw`\pi(x)`, key: "primes_count" },
    ],
  },
  euclid: {
    tex: String.raw`\begin{aligned} q &= 2 \cdot 3 \cdot 5 \cdot 7 \cdot 11 \cdot 13 + 1 \\ &= 30\,031 = 59 \cdot 509 \end{aligned}`,
    symbols: [{ tex: "q", key: "primes_q" }],
  },
  mullin: {
    tex: String.raw`\begin{aligned} q &= 2 \cdot 3 \cdot 7 \cdot 43 \cdot 13 \cdot 53 \cdot 5 + 1 \\ &= 6\,221\,671 \end{aligned}`,
    symbols: [{ tex: "q", key: "primes_q" }],
  },
});
