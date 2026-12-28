import { exhibitChecks } from "../check-types";
import cases from "./evensexes.json";

const BALANCE = { tex: "x^*", key: "evensexes_balance" };
const COST = { tex: "k", key: "evensexes_k" };

export const CHECKS = exhibitChecks(cases, {
  half: { tex: String.raw`x^* = \frac{1}{1 + k} = \frac{1}{2}`, symbols: [BALANCE, COST] },
  harem: {
    tex: String.raw`\begin{aligned} s &= f\,\frac{s}{f} + (1 - f) \cdot 0 \\ x^* &= \tfrac{1}{2} \end{aligned}`,
    symbols: [{ tex: "s", key: "evensexes_s" }, { tex: "f", key: "evensexes_f" }, BALANCE],
  },
  cost: { tex: String.raw`x^* = \frac{1}{1 + k} = \frac{1}{1 + 2}`, symbols: [BALANCE, COST] },
  prospects: {
    tex: String.raw`\frac{s}{d} = \frac{100 / 20}{100 / 80}`,
    symbols: [
      { tex: "s", key: "evensexes_s" },
      { tex: "d", key: "evensexes_d" },
    ],
  },
  herd: {
    tex: String.raw`g = \frac{1 - x}{1 - x^*} = \frac{80}{50}`,
    symbols: [{ tex: "g", key: "evensexes_g" }, { tex: "x", key: "evensexes_x" }, BALANCE],
  },
  fig: {
    tex: String.raw`\begin{aligned} x^* &= \frac{n - 1}{2n} \cdot \frac{4n - 2}{4n - 1} \\ &= \frac{3}{14} \end{aligned}`,
    symbols: [BALANCE, { tex: "n", key: "evensexes_n" }],
  },
});
