import { exhibitChecks } from "../check-types";
import cases from "./butterflyeffect.json";

const SIGMA = { tex: String.raw`\sigma`, key: "butterflyeffect_sigma" };
const SHAPE = { tex: "b", key: "butterflyeffect_b" };
const HEAT = { tex: "r", key: "butterflyeffect_r" };
const RATE = { tex: String.raw`\lambda`, key: "butterflyeffect_lambda" };

export const CHECKS = exhibitChecks(cases, {
  table: {
    tex: String.raw`483 \le 10\,z_{45} < 484`,
    symbols: [{ tex: "z_{45}", key: "butterflyeffect_z45" }],
  },
  steady: {
    tex: String.raw`\begin{aligned} |x_0| &= \sqrt{b\,(r - 1)} \\ &= \sqrt{\tfrac{8}{3} \cdot 12} \end{aligned}`,
    symbols: [{ tex: "x_0", key: "butterflyeffect_x_steady" }, SHAPE, HEAT],
  },
  limit: {
    tex: String.raw`r_H = \frac{\sigma\,(\sigma + b + 3)}{\sigma - b - 1}`,
    symbols: [{ tex: "r_H", key: "butterflyeffect_r_limit" }, SIGMA, SHAPE],
  },
  growth: {
    tex: String.raw`\lambda = 0.906`,
    symbols: [RATE],
  },
  digit: {
    tex: String.raw`\Delta T = \frac{\ln 10}{\lambda}`,
    symbols: [{ tex: String.raw`\Delta T`, key: "butterflyeffect_gain" }, RATE],
  },
});
