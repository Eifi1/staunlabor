import { exhibitChecks } from "../check-types";
import cases from "./slipstream.json";

const RIDERS = { tex: "n", key: "slipstream_n" };
const SHARE = { tex: "s_i", key: "slipstream_si" };
const MEAN = {
  tex: String.raw`\bar s = \frac{1}{n}\sum_{i=1}^{n} s_i`,
  symbols: [{ tex: String.raw`\bar s`, key: "slipstream_mean", unit: "%" }, RIDERS, SHARE],
};
const LONE = { tex: "P_0", key: "slipstream_P0", unit: "W" };

export const CHECKS = exhibitChecks(cases, {
  nine: MEAN,
  wide: MEAN,
  oxygen: {
    tex: String.raw`e = 1 - \frac{P_2}{P_0}`,
    symbols: [{ tex: "e", key: "slipstream_e", unit: "%" }, { tex: "P_2", key: "slipstream_P2", unit: "W" }, LONE],
  },
  track: {
    tex: String.raw`q = \frac{P_2}{P_1}`,
    symbols: [
      { tex: "q", key: "slipstream_q", unit: "%" },
      { tex: "P_1", key: "slipstream_P1", unit: "W" },
      { tex: "P_2", key: "slipstream_P2", unit: "W" },
    ],
  },
  team: {
    tex: String.raw`t = \frac{1}{n\,P_0}\sum_{i=1}^{n} P_i`,
    symbols: [
      { tex: "t", key: "slipstream_t", unit: "%" },
      RIDERS,
      { tex: "P_i", key: "slipstream_Pi", unit: "W" },
      LONE,
    ],
  },
  speed: {
    tex: String.raw`\begin{aligned} v &= \sqrt[3]{\tfrac{q}{2} + w} + \sqrt[3]{\tfrac{q}{2} - w} \\[4pt] w &= \sqrt{\tfrac{q^2}{4} + \tfrac{p^3}{27}} \\[4pt] p &= \frac{R}{a}, \quad q = \frac{P_0}{a} \end{aligned}`,
    symbols: [
      { tex: "v", key: "slipstream_v", unit: "m/s" },
      { tex: "R", key: "slipstream_R", unit: "N" },
      { tex: "a", key: "slipstream_a", unit: "kg/m" },
      LONE,
    ],
  },
});
