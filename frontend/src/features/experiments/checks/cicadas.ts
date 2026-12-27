import { exhibitChecks } from "../check-types";
import cases from "./cicadas.json";

const N = { tex: "n", key: "cicadas_n", unit: "a" };
const M = { tex: "m", key: "cicadas_m", unit: "a" };
const G = { tex: "g", key: "cicadas_g" };
const P = { tex: "p", key: "cicadas_p" };

const MOD = { tex: String.raw`\bmod`, key: "cicadas_mod" };

const share = (cycle: number, rival: number, divisor: number) => ({
  tex: String.raw`\begin{gathered} p = \frac{g}{m} \\ n = ${cycle},\ m = ${rival},\ g = ${divisor} \end{gathered}`,
  symbols: [P, G, M, N],
});

export const CHECKS = exhibitChecks(cases, {
  together: {
    tex: String.raw`T = \operatorname{lcm}(n, m)`,
    symbols: [
      { tex: "T", key: "cicadas_T", unit: "a" },
      { tex: String.raw`\operatorname{lcm}`, key: "cicadas_lcm" },
      N,
      M,
    ],
  },
  divides: share(16, 8, 8),
  neighbour: share(17, 8, 1),
  shared: share(15, 6, 3),
  // 1 divided by 2 leaves a remainder: no meeting.
  never: {
    tex: String.raw`\begin{gathered} p = 0,\ s \bmod g \neq 0 \\ g = 2,\ s = 1 \end{gathered}`,
    symbols: [P, { tex: "s", key: "cicadas_s", unit: "a" }, MOD, G],
  },
  average: {
    tex: String.raw`\bar p = \frac{1}{g} \cdot \frac{g}{m} = \frac{1}{m}`,
    symbols: [{ tex: String.raw`\bar p`, key: "cicadas_mean" }, G, M],
  },
});
